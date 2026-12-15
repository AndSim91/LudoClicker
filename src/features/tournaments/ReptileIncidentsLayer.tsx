import { useCallback, useEffect, useRef, useState } from "react";
import { GAME_CONFIG } from "../../game/config";
import { useGameSelector } from "../../game/GameStateContext";
import { findIncidentSlot, INCIDENT_LOCATIONS, INCIDENT_SLOTS } from "./reptileIncidentSlots";
import { calculateReptileMinigameBonus, getReptileBaseResa, REPTILE_SECTOR_LABELS } from "../../game/reptilePreparation";
import type { ReptileSector } from "../../game/types";
import { storeIncidentsAttempt as storeAttempt } from "./reptileUi";
import { ReptileZoneArt } from "./ReptileZoneArt";
import type { SuperbaEdition } from "../../content/superbaEditions";
import { superbaTheme } from "./superbaTheme";

/*
 * «La giornata degli imprevisti»: the preside walks the palazzetto from 9 to 19
 * and clears the troubles the collaborators report. 30 seconds, one attempt per
 * tournament; the Tutorial is guided, repeatable and never counts.
 */

const DURATION_MS = 30_000;
const TUTORIAL_FREE_MS = 8_000;

type Kind = "normal" | "big" | "urgent" | "calm";

const TROUBLES: Record<ReptileSector, readonly string[]> = {
  social: ["La diretta si è bloccata", "Hashtag sbagliato sul maxischermo", "Il fotografo è sparito", "Foto del podio sfocata", "Commento acido sotto il post"],
  instructors: ["Arbitro senza fischietto", "Due arbitri sulla stessa arena", "Regolamento stampato vecchio", "Giudice di Stile in ritardo", "Cartellini finiti"],
  events: ["Coda agli accrediti", "Pubblico senza posto", "Il microfono fischia", "Tabellone stampato storto", "Pullman in doppia fila"],
  equipment: ["Spada scarica in arena 2", "Lama crepata", "Arena 3 senza nastro", "Sedie finite in tribuna", "Batterie agli sgoccioli"],
  gadget: ["Fila al banchetto", "Il POS non prende", "Magliette solo in XXL", "Trofeo senza targhetta", "Resto finito"],
};

const BIG_TROUBLES: Record<ReptileSector, string> = {
  social: "Influencer offeso in diretta",
  instructors: "Ricorso sul punteggio",
  events: "Prova dell'allarme antincendio",
  equipment: "Blackout in palazzetto",
  gadget: "Arriva un pullman di tifosi",
};

const CALM = ["Il pubblico applaude", "Foto ricordo con il sindaco", "Un genitore saluta", "Coro della curva", "Tutto in orario"];

const TUTORIAL_STEPS: readonly { kind: Kind; sector: ReptileSector; tip: string }[] = [
  { kind: "normal", sector: "events", tip: "Una segnalazione. Cliccala prima che l'anello si svuoti." },
  { kind: "big", sector: "equipment", tip: "Guaio grosso: servono tre clic." },
  { kind: "urgent", sector: "social", tip: "Urgente: pulsa e dura poco, ma vale doppio." },
  { kind: "calm", sector: "instructors", tip: "Tratteggiato: è tutto a posto. Lascialo stare." },
];

interface Incident {
  id: number;
  sector: ReptileSector;
  kind: Kind;
  label: string;
  who: string;
  slot: number;
  x: number;
  y: number;
  born: number;
  life: number;
  hp: number;
  value: number;
}

interface Burst {
  id: number;
  slot: number;
  text: string;
  tone: "good" | "bad";
  until: number;
}

interface Run {
  startedAt: number;
  pausedMs: number;
  pausedAt?: number;
  nextSpawnAt: number;
  items: Incident[];
  bursts: Burst[];
  combo: number;
  best: number;
  solved: number;
  missed: number;
  score: number;
  /** The perfect day's points so far: every resolved trouble as if solved in one series. */
  available: number;
  perfectCount: number;
  hurtSector?: ReptileSector;
  hurtUntil: number;
  /** Tutorial: guided step index, then free play from freeFrom. */
  step: number;
  waitFor?: number;
  freeFrom?: number;
  over: boolean;
}

function random(minimum: number, maximum: number): number {
  return minimum + Math.random() * (maximum - minimum);
}

function pick<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)];
}

function multiplier(combo: number): number {
  return Math.min(3, 1 + Math.floor(combo / 5) * 0.5);
}

function settle(run: Run, item: Incident): void {
  run.perfectCount += 1;
  run.available += item.value * multiplier(run.perfectCount);
}

function formatClock(share: number): string {
  const minutes = 9 * 60 + Math.floor(Math.min(1, Math.max(0, share)) * 600);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function ReptileIncidentsLayer({
  mode: requestedMode,
  superba,
  editionId,
  sectors,
  names,
  onFinish,
  onClose,
  onPlay,
}: {
  mode: "play" | "tutorial";
  superba?: SuperbaEdition;
  editionId: string;
  sectors: readonly ReptileSector[];
  /** Real collaborators per sector, for the reports. */
  names: Partial<Record<ReptileSector, string[]>>;
  onFinish: (score: number, available: number) => void;
  onClose: () => void;
  onPlay: () => void;
}) {
  // Training uses the tutorial pause and never opens or stores a scored attempt.
  const atCap = useGameSelector((state) => {
    const edition = state.tournaments.reptile.activeEdition;
    return edition?.id === editionId && getReptileBaseResa(edition) === 100;
  }, undefined, Object.is, () => false);
  const [guidedPractice, setGuidedPractice] = useState(false);
  const mode = requestedMode === "tutorial" && atCap && !guidedPractice ? "practice" : requestedMode;
  const runRef = useRef<Run | null>(null);
  const uidRef = useRef(0);
  const [view, setView] = useState<(Run & { now: number }) | null>(null);
  const publish = useCallback((now: number) => {
    const current = runRef.current;
    setView(current
      ? { ...current, items: current.items.map((item) => ({ ...item })), bursts: [...current.bursts], now }
      : null);
  }, []);
  const [stage, setStage] = useState<"intro" | "running" | "paused" | "over">(mode === "play" ? "running" : "intro");

  const createRun = useCallback((now: number): Run => {
    if (mode === "play") storeAttempt(editionId, 0, 0);
    return {
      startedAt: now,
      pausedMs: 0,
      nextSpawnAt: now + 600,
      items: [],
      bursts: [],
      combo: 0,
      best: 0,
      solved: 0,
      missed: 0,
      score: 0,
      available: 0,
      perfectCount: 0,
      hurtUntil: 0,
      step: mode === "tutorial" ? 0 : TUTORIAL_STEPS.length + 1,
      over: false,
    };
  }, [editionId, mode]);

  const start = useCallback(() => {
    const now = performance.now();
    runRef.current = createRun(now);
    publish(now);
    setStage("running");
  }, [createRun, publish]);

  const spawn = useCallback((run: Run, now: number, kind: Kind, sector: ReptileSector, endless = false) => {
    const share = Math.min(1, (now - run.startedAt - run.pausedMs) / DURATION_MS);
    const life = endless
      ? Infinity
      : (kind === "urgent" ? 0.6 : kind === "big" ? 1.6 : 1) * (2_600 - 1_100 * share);
    const value = kind === "big" ? 3 : kind === "urgent" ? 2 : 1;
    const slot = findIncidentSlot(sector, sectors, run.items);
    if (slot === undefined) return;
    const people = names[sector] ?? [];
    const incident: Incident = {
      id: ++uidRef.current,
      sector,
      kind,
      label: kind === "calm" ? pick(CALM) : kind === "big" ? BIG_TROUBLES[sector] : pick(TROUBLES[sector]),
      who: kind === "calm"
        ? "Nessun problema"
        : `${people.length > 0 ? pick(people) : "Staff"} · ${REPTILE_SECTOR_LABELS[sector]}`,
      slot,
      x: random(31, 69),
      y: random(34, 66),
      born: now,
      life,
      hp: kind === "big" ? 3 : 1,
      value,
    };
    run.items.push(incident);
    return incident;
  }, [names, sectors]);

  const burst = (run: Run, item: Incident, text: string, tone: Burst["tone"], now: number) => {
    run.bursts.push({ id: ++uidRef.current, slot: item.slot, text, tone, until: now + 800 });
  };

  const hit = useCallback((id: number) => {
    const run = runRef.current;
    if (!run || run.over || run.pausedAt !== undefined) return;
    const item = run.items.find((entry) => entry.id === id);
    if (!item) return;
    const now = performance.now();
    if (item.kind === "calm") {
      run.combo = 0;
      run.score = Math.max(0, run.score - 2);
      run.hurtSector = item.sector;
      run.hurtUntil = now + 400;
      burst(run, item, "Era tutto a posto", "bad", now);
    } else {
      item.hp -= 1;
      if (item.hp > 0) {
        publish(now);
        return;
      }
      settle(run, item);
      run.combo += 1;
      run.best = Math.max(run.best, run.combo);
      run.solved += 1;
      const points = item.value * multiplier(run.combo);
      run.score += points;
      burst(run, item, `+${points.toLocaleString("it-IT")}`, "good", now);
    }
    run.items = run.items.filter((entry) => entry.id !== id);
    if (run.waitFor === id) {
      run.waitFor = undefined;
      run.step += 1;
      run.combo = 0;
      run.nextSpawnAt = now + 500;
    }
    if (mode === "play") storeAttempt(editionId, run.score, run.available);
    publish(now);
  }, [editionId, mode, publish]);

  useEffect(() => {
    if (stage !== "running") return;
    let frame = 0;
    const loop = (now: number) => {
      // The real attempt starts on its own as soon as the layer opens.
      runRef.current ??= createRun(now);
      const run = runRef.current;
      if (run.over) return;
      frame = requestAnimationFrame(loop);
      run.bursts = run.bursts.filter((entry) => entry.until > now);
      const guided = mode === "tutorial" && run.step < TUTORIAL_STEPS.length;
      if (guided) {
        if (run.waitFor === undefined && now >= run.nextSpawnAt) {
          const step = TUTORIAL_STEPS[run.step];
          const incident = spawn(run, now, step.kind, step.sector, step.kind !== "calm");
          if (!incident) return;
          if (step.kind === "calm") incident.life = 2_600;
          run.waitFor = incident.id;
        }
        for (const item of [...run.items]) {
          if (item.kind === "calm" && now - item.born >= item.life) {
            run.items = run.items.filter((entry) => entry.id !== item.id);
            if (run.waitFor === item.id) {
              run.waitFor = undefined;
              run.step += 1;
              run.nextSpawnAt = now + 500;
            }
          }
        }
        publish(now);
        return;
      }
      if (mode === "tutorial" && run.step === TUTORIAL_STEPS.length) {
        // Free practice starts from the «Gironi», when every kind can appear.
        run.freeFrom = now;
        run.startedAt = now - DURATION_MS * 0.35;
        run.pausedMs = 0;
        run.score = 0;
        run.available = 0;
        run.perfectCount = 0;
        run.step += 1;
      }
      const elapsed = now - run.startedAt - run.pausedMs;
      const share = Math.min(1, elapsed / DURATION_MS);
      const end = mode === "tutorial"
        ? (run.freeFrom ?? now) + TUTORIAL_FREE_MS
        : run.startedAt + run.pausedMs + DURATION_MS;
      const maximumActive = 3 + Math.floor(4 * share);
      if (now >= run.nextSpawnAt && run.items.length < maximumActive && now < end - 1_200) {
        const roll = Math.random();
        const kind: Kind = elapsed > 9_000 && roll < 0.13
          ? "calm"
          : elapsed > 6_000 && roll < 0.25
            ? "big"
            : elapsed > 4_000 && roll < 0.34
              ? "urgent"
              : "normal";
        const incident = spawn(run, now, kind, pick(sectors));
        // Retry shortly rather than putting an unplayable target on the board.
        run.nextSpawnAt = now + (incident ? (900 - 480 * share) * random(0.7, 1.3) : 100);
      }
      for (const item of [...run.items]) {
        if (now - item.born < item.life) continue;
        run.items = run.items.filter((entry) => entry.id !== item.id);
        if (item.kind === "calm") continue;
        settle(run, item);
        run.combo = 0;
        run.missed += 1;
        run.hurtSector = item.sector;
        run.hurtUntil = now + 400;
        burst(run, item, "Lamentela", "bad", now);
      }
      if (now >= end && run.items.length === 0) {
        run.over = true;
        if (mode === "play") storeAttempt(editionId, run.score, run.available);
        publish(now);
        setStage("over");
        return;
      }
      publish(now);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [createRun, editionId, mode, publish, sectors, spawn, stage]);

  const pause = useCallback(() => {
    const run = runRef.current;
    if (!run || run.over || run.pausedAt !== undefined) return;
    run.pausedAt = performance.now();
    publish(run.pausedAt);
    setStage("paused");
  }, [publish]);

  const resume = useCallback(() => {
    const run = runRef.current;
    if (!run || run.pausedAt === undefined) return;
    const pausedFor = performance.now() - run.pausedAt;
    run.pausedMs += pausedFor;
    run.nextSpawnAt += pausedFor;
    if (run.freeFrom !== undefined) run.freeFrom += pausedFor;
    run.items.forEach((item) => { item.born += pausedFor; });
    run.pausedAt = undefined;
    setStage("running");
  }, []);

  useEffect(() => {
    const onVisibility = () => { if (document.visibilityState === "hidden") pause(); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (mode !== "play" && stage !== "running") onClose();
      else pause();
    };
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKey);
    };
  }, [mode, onClose, pause, stage]);

  const run = view;
  const now = view?.now ?? 0;
  const elapsed = run ? (run.pausedAt ?? now) - run.startedAt - run.pausedMs : 0;
  const share = run ? Math.min(1, Math.max(0, elapsed / DURATION_MS)) : 0;
  const timeShare = mode === "tutorial"
    ? run?.freeFrom !== undefined ? Math.min(1, ((run.pausedAt ?? now) - run.freeFrom) / TUTORIAL_FREE_MS) : 0
    : share;
  const bonus = run && mode === "play" ? calculateReptileMinigameBonus(run.score, run.available) : 0;
  const tip = run && mode === "tutorial" && run.step < TUTORIAL_STEPS.length
    ? run.items.find((item) => item.id === run.waitFor)
    : undefined;
  const phase = share < 0.2 ? "Accrediti" : share < 0.7 ? "Gironi" : "Fase finale";
  const verdict = bonus >= 22
    ? "Giornata da manuale"
    : bonus >= 15
      ? "Palazzetto in pugno"
      : bonus >= 8
        ? "Qualche lamentela, niente di grave"
        : "Una giornata difficile";

  return (
    <div
      className={`reptile-view reptile-incidents-layer${superba ? " is-superba" : ""}`}
      {...superbaTheme(superba)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reptile-incidents-title"
    >
      <div className="reptile-incidents-frame">
        <header className="reptile-incidents-hud">
          <div className="reptile-incidents-clock">
            <small id="reptile-incidents-title">{mode === "tutorial" ? "Tutorial" : mode === "practice" ? "Allenamento" : phase}</small>
            <strong>{formatClock(share)}</strong>
          </div>
          <div className={`reptile-incidents-middle${run && run.combo >= 5 ? " has-multiplier" : ""}`}>
            <span className="reptile-incidents-time"><i style={{ width: `${timeShare * 100}%` }} /></span>
            <span className="reptile-incidents-combo" aria-hidden="true">
              {Array.from({ length: 15 }, (_, index) => (
                <i
                  key={index}
                  className={run && (run.combo >= 15 || index < run.combo % 15)
                    ? run.combo >= 10 ? "is-on is-hot" : "is-on"
                    : ""}
                />
              ))}
            </span>
            <span className="reptile-incidents-combo-label" aria-live="polite">
              {run && run.combo >= 5
                ? `Serie ${run.combo} · punti ×${multiplier(run.combo).toLocaleString("it-IT")}`
                : run && run.combo > 0 ? `Serie ${run.combo}` : ""}
            </span>
          </div>
          <div className="reptile-incidents-bonus">
            <small>{mode === "play" ? "Bonus" : "Risolti"}</small>
            <strong>{mode === "play" ? `+${bonus}%` : run?.solved ?? 0}</strong>
          </div>
        </header>
        <div className={`reptile-incidents-floor${run && run.hurtUntil > now ? " is-shaking" : ""}`}>
          {INCIDENT_SLOTS.map((zone, slot) => {
            const sector = zone && sectors.includes(zone) ? zone : undefined;
            const item = run?.items.find((entry) => entry.slot === slot);
            const left = item && Number.isFinite(item.life) ? 1 - (now - item.born) / item.life : 1;
            const hurt = sector && run?.hurtSector === sector && run.hurtUntil > now;
            return (
              <div
                key={slot}
                className={`reptile-incidents-zone${item && item.kind !== "calm" ? " is-hot" : ""}${hurt ? " is-hurt" : ""}`}
              >
                {sector ? (
                  <>
                    <ReptileZoneArt sector={sector} />
                    <span>{REPTILE_SECTOR_LABELS[sector]}</span>
                    <em>{INCIDENT_LOCATIONS[sector]}</em>
                  </>
                ) : <i className="reptile-incidents-arena" aria-hidden="true" />}
                {item && (
                  <button
                    key={item.id}
                    type="button"
                    className={`reptile-incident is-${item.kind}${left < 0.3 && item.kind !== "calm" ? " is-low" : ""}`}
                    style={{ "--x": `${item.x}%`, "--y": `${item.y}%`, "--left": Math.max(0, left) } as React.CSSProperties}
                    onPointerDown={(event) => { event.preventDefault(); hit(item.id); }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); hit(item.id); }
                    }}
                  >
                    <span className="reptile-incident-ring">
                      <b>{item.kind === "big" ? item.hp : item.kind === "calm" ? "ok" : item.kind === "urgent" ? "!!" : "!"}</b>
                    </span>
                    <span>{item.label}<small>{item.who}</small></span>
                  </button>
                )}
                {!item && run?.bursts.filter((entry) => entry.slot === slot).slice(-1).map((entry) => (
                  <b key={entry.id} className={`reptile-incident-burst is-${entry.tone}`}>{entry.text}</b>
                ))}
              </div>
            );
          })}
          {tip && <span className="reptile-incident-tip">{TUTORIAL_STEPS[run!.step].tip}</span>}
          {stage === "intro" && mode === "practice" ? (
            <div className="reptile-incidents-overlay">
              <div>
                <span className="reptile-section-kicker">Preparazione al massimo</span>
                <h3>Allenamento libero</h3>
                <p>Hai 30 secondi per risolvere gli imprevisti. Puoi riprovare quante volte vuoi. La resa e il tentativo ufficiale restano invariati.</p>
                <div className="reptile-panel-actions">
                  <button type="button" className="text-button" onClick={onClose}>Chiudi</button>
                  <button type="button" className="secondary" onClick={() => setGuidedPractice(true)}>Tutorial</button>
                  <button type="button" className="primary" onClick={start}>Inizia allenamento</button>
                </div>
              </div>
            </div>
          ) : stage === "intro" ? (
            <div className="reptile-incidents-overlay">
              <div>
                <span className="reptile-section-kicker">Tutorial · non conta</span>
                <h3>La giornata degli imprevisti</h3>
                <p>Dalle 9 alle 19 i collaboratori ti segnalano i guai. Ti mostro un tipo alla volta, poi 8 secondi di prova libera.</p>
                <div className="reptile-panel-actions">
                  <button type="button" className="secondary" onClick={onClose}>Chiudi</button>
                  <button type="button" className="primary" onClick={start}>Inizia il tutorial</button>
                </div>
              </div>
            </div>
          ) : null}
          {stage === "paused" ? (
            <div className="reptile-incidents-overlay">
              <div>
                <h3>In pausa</h3>
                <p>La giornata si ferma quando cambi scheda o finestra.</p>
                <div className="reptile-panel-actions">
                  <button type="button" className="primary" onClick={resume}>Riprendi</button>
                </div>
              </div>
            </div>
          ) : null}
          {stage === "over" && run ? (
            <div className="reptile-incidents-overlay">
              {mode !== "tutorial" ? (
                <div>
                  <span className="reptile-section-kicker">Palazzetto chiuso · 19:00</span>
                  <h3>{mode === "practice" ? "Allenamento concluso" : verdict}</h3>
                  {mode === "play" && (
                    <>
                      <strong className="reptile-incidents-result">+{bonus}%</strong>
                      <p>Bonus sulla preparazione, fino a 100. Poi conta l’attrezzatura.</p>
                    </>
                  )}
                  <dl className="reptile-incidents-stats">
                    <div><dt>risolti</dt><dd>{run.solved}</dd></div>
                    <div><dt>lamentele</dt><dd>{run.missed}</dd></div>
                    <div><dt>serie migliore</dt><dd>{run.best}</dd></div>
                  </dl>
                  <div className="reptile-panel-actions">
                    {mode === "practice" ? (
                      <>
                        <button type="button" className="secondary" onClick={onClose}>Torna al torneo</button>
                        <button type="button" className="primary" onClick={start}>Allenati ancora</button>
                      </>
                    ) : (
                      <button type="button" className="primary" onClick={() => onFinish(run.score, run.available)}>Torna al torneo</button>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <span className="reptile-section-kicker">Tutorial finito</span>
                  <h3>{atCap ? "Pronto per allenarti?" : "Pronto per la giornata vera?"}</h3>
                  <p>{atCap ? "La preparazione è al massimo. Allenati quando vuoi, la resa resta invariata."
                    : `Hai 30 secondi e un solo tentativo. Il bonus può arrivare al +${GAME_CONFIG.reptileMinigameMaxBonusPercent}% sulla preparazione, fino a 100.`}</p>
                  <div className="reptile-panel-actions">
                    <button type="button" className="text-button" onClick={onClose}>Chiudi</button>
                    <button type="button" className="secondary" onClick={start}>Rifai il tutorial</button>
                    {atCap ? (
                      <button type="button" className="primary" onClick={() => { setGuidedPractice(false); setStage("intro"); }}>Allenati</button>
                    ) : <button type="button" className="primary" onClick={onPlay}>Gioca</button>}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
