/**
 * Una partita del motore di test: il giocatore medio gioca dalla prima scuola
 * fino alla scuola n. `maxScuole`, e il registro annota tutto ciò che serve
 * alle domande (Project: claude/motore-domande.md). Il tempo è quello effettivo
 * del giocatore: un secondo di gioco vale 1/velocità secondi, le finestre che
 * fermano il gioco costano mezzo minuto a gioco fermo.
 */
import { getMaxGameSpeed, UPGRADE_DEFINITIONS } from "../content/upgrades";
import { getPrestigeReputationPreview } from "../game/reputation";
import { getSchoolYear } from "../game/calendar";
import { createInitialState } from "../game/initialState";
import { canFoundSchool } from "../game/progression";
import { misuraCthulhu } from "./cthulhu";
import type { GameState, TournamentParticipant, TournamentResult } from "../game/types";
import {
  act,
  chiudiFinestra,
  decidi,
  finestraAperta,
  fonda,
  REGOLE,
  vuoleFondare,
  type AnnoScolastico,
  type ModoReputazione,
} from "./giocatoreMedio";

export interface Evento {
  /** Minuti effettivi dall'inizio della partita. */
  t: number;
  scuola: number;
  anno: number;
  tipo: string;
  chiave?: string;
  valore?: number;
  dati?: Record<string, unknown>;
}

export interface RegistroPartita {
  seed: number;
  /** Come il giocatore spende la Reputazione (--reputation). */
  strategia: string;
  minutiTotali: number;
  scuoleRaggiunte: number;
  eventi: Evento[];
  errori: string[];
  msMotore: number;
  tick: number;
  /** Finestre chiuse per tipo: ognuna costa REGOLE.reazioneMs a gioco fermo. */
  finestre?: Record<string, number>;
  /** Perché la partita si è fermata prima della scuola obiettivo (tetto di ore, Ctrl+C, tempo massimo). */
  interrotta?: string;
}

export interface OpzioniPartita {
  seed: number;
  maxScuole: number;
  /** Tetto di sicurezza in ore effettive. */
  maxOre: number;
  /** Tetto di ore effettive in una sola scuola: oltre, la partita è bloccata e si ferma. */
  maxOreScuola?: number;
  /** Spesa della Reputazione: tutti i rami alla pari (regola di Andrea) o prima 5 punti in Genetica. */
  reputazione?: ModoReputazione;
  /** Passo minimo del motore (ms di gioco): 1.000 come il gioco senza animazioni; 250 per i controlli. */
  passoMinimoMs?: number;
  /** Rilevazione facoltativa, senza spendere fondi né modificare la partita. */
  osservaCthulhu?: boolean;
  /** Resta nell'ultima scuola finché squadra, Segreti e fondi sono pronti, anche con una costellazione incompleta. */
  preparaFinale?: boolean;
  /** Primo tratto della carriera in cui si fonda appena possibile. */
  fondazioniRapide?: number;
  /** Ogni quanti minuti effettivi avvisare il chiamante (avanzamento). */
  onAvanzamento?: (registro: RegistroPartita, state: GameState) => void;
  /** Chiamata a ogni passo: il lanciatore la usa per mettere in pausa la partita; `true` = fermati. */
  alPasso?: () => boolean | void;
}

const SOGLIE_ISCRITTI = [10, 100, 1_000, 10_000, 100_000];
const SOGLIE_COLLABORATORI = [1, 4, 8, 15, 50, 100];
const STEP_GIOCO_MS = 1_000;
const UPGRADE_VISIBILI = UPGRADE_DEFINITIONS.filter((definition) => !definition.hidden && !definition.optional);
const START_MS = 1_700_000_000_000;

/** Euros earned so far, by source and in total (statistics are career-long: the engine takes differences). */
function entrate(state: GameState): Record<string, number> {
  return { ...(state.statistics.incomeBySource ?? {}), totale: state.statistics.eurosEarned };
}

/** What came in between two readings; «altro» is what no source records (admin, refunds). */
function entrateTra(prima: Record<string, number>, dopo: Record<string, number>): Record<string, number> {
  const delta: Record<string, number> = {};
  let fonti = 0;
  for (const [fonte, valore] of Object.entries(dopo)) {
    if (fonte === "totale") continue;
    const diff = Math.max(0, valore - (prima[fonte] ?? 0));
    if (diff >= 1) delta[fonte] = Math.round(diff);
    fonti += diff;
  }
  const altro = Math.max(0, (dopo.totale ?? 0) - (prima.totale ?? 0) - fonti);
  if (altro >= 1) delta.altro = Math.round(altro);
  return delta;
}

function totaleLivelli(state: GameState): number {
  return Object.values(state.upgrades).reduce((total, level) => total + (level ?? 0), 0);
}

function migliorPosto(result: TournamentResult, ranking: string[]): number | undefined {
  const owned = new Set(result.participants.filter((p) => p.ownedContactId).map((p) => p.id));
  const index = ranking.findIndex((id) => owned.has(id));
  return index < 0 ? undefined : index + 1;
}

/** Controlli di salute: numeri rotti nello stato principale. */
function numeriRotti(state: GameState): string[] {
  const values: Record<string, number> = {
    euros: state.school.euros,
    fame: state.school.fame,
    activeMembers: state.school.activeMembers,
    totalSwords: state.equipment.totalSwords,
    reputation: state.network.reputation,
  };
  return Object.entries(values)
    .filter(([, value]) => !Number.isFinite(value) || value < 0)
    .map(([key, value]) => `${key}=${value}`);
}

export function giocaPartita({
  seed,
  maxScuole,
  maxOre,
  maxOreScuola = Infinity,
  reputazione = "pari",
  passoMinimoMs = STEP_GIOCO_MS,
  osservaCthulhu = false,
  preparaFinale = false,
  fondazioniRapide = 0,
  onAvanzamento,
  alPasso,
}: OpzioniPartita): RegistroPartita {
  const startedAt = START_MS + seed * 100_000;
  let state = createInitialState(startedAt, `Motore ${seed}`);
  let now = startedAt;
  let effettivoMs = 0;
  let prossimaDecisione = 0;
  let inputAccumulati = 0;
  let prossimoAvviso = 0;
  const registro: RegistroPartita = {
    seed, strategia: reputazione, minutiTotali: 0, scuoleRaggiunte: 1, eventi: [], errori: [], msMotore: 0, tick: 0, finestre: {},
  };

  // Ciò che il registro ha già visto, per annotare solo le novità.
  let scuola = 1;
  let visti = new Set<string>();
  let risultatiVisti = new Set<string>();
  let reptileVisti = 0;
  let livelli = { ...state.upgrades } as Record<string, number>;
  let annoCorrente = getSchoolYear(state.school.currentMonth);
  let anno: AnnoScolastico = { iscrittiInizio: state.school.activeMembers, upgradeComprati: 0 };
  let livelliInizioAnno = totaleLivelli(state);
  let entrateInizioAnno = entrate(state);
  let ultimaPagella: number | undefined;
  const segretiVisti = new Map<string, string>();
  /** Mese in cui il giocatore fonderà: un anno dopo il muro. */
  let fondaAlMese: number | undefined;
  /** Iscritti e livelli di Upgrade a ogni cambio di mese, per confrontare con 12 mesi prima. */
  let mesi: { mese: number; iscritti: number; livelli: number }[] = [];
  let ultimoMese = state.school.currentMonth;
  let ultimoMeseOsservato = -1;
  let inizioScuolaMs = 0;
  const ferma = (motivo: string) => {
    registro.interrotta = motivo;
    registro.errori.push(`interrotta alla scuola ${scuola}: ${motivo}`);
  };

  const annota = (tipo: string, chiave?: string, valore?: number, dati?: Record<string, unknown>) => {
    registro.eventi.push({
      t: Math.round(effettivoMs / 600) / 100,
      scuola,
      anno: getSchoolYear(state.school.currentMonth),
      tipo,
      ...(chiave !== undefined ? { chiave } : {}),
      ...(valore !== undefined ? { valore } : {}),
      ...(dati ? { dati } : {}),
    });
  };
  const unaVolta = (tipo: string, chiave: string, condizione: boolean, valore?: number) => {
    const key = `${tipo}:${chiave}`;
    if (condizione && !visti.has(key)) {
      visti.add(key);
      annota(tipo, chiave, valore);
    }
  };

  const osserva = () => {
    const s = state;
    for (const soglia of SOGLIE_ISCRITTI) unaVolta("iscritti", String(soglia), s.school.peakActiveMembers >= soglia);
    for (const soglia of SOGLIE_COLLABORATORI) unaVolta("collaboratori", String(soglia), s.collaborators.length >= soglia);
    unaVolta("sblocco", "forme", s.unlocks.forms);
    unaVolta("sblocco", "tornei", s.unlocks.tournaments);
    unaVolta("sblocco", "consiglio", s.collaboratorManagement.aggregateViewUnlocked);
    unaVolta("sblocco", "gadget", s.unlocks.gadget);
    unaVolta("sblocco", "social", Boolean((s.unlocks as Record<string, unknown>).social));
    unaVolta("sblocco", "chronicles", s.tournaments.chronicles.unlocked);
    unaVolta("tappa", "primo-scolastico", s.tournaments.firstSchoolTournamentMonth !== undefined);
    unaVolta("titolo", "accademico", (s.tournaments.academyTitlesCurrentSchool ?? 0) > 0);
    unaVolta("titolo", "nazionale", (s.tournaments.nationalTitlesCurrentSchool ?? 0) > 0);
    unaVolta("titolo", "champions", s.tournaments.championsVictoryCurrentSchool);
    unaVolta("titolo", "chronicles", Boolean(s.tournaments.chroniclesVictoryCurrentSchool));
    unaVolta("titolo", "reptile", s.tournaments.reptile.hall.some((entry) => entry.schoolName === s.school.name));
    unaVolta("sblocco", "reptile", s.tournaments.reptile.unlocked);
    unaVolta("reptile", "organizzato", Boolean(s.tournaments.reptile.activeEdition));
    // Ogni edizione del Reptile finisce nell'albo: una riga «torneo reptile» per edizione.
    for (const entry of s.tournaments.reptile.hall.slice(reptileVisti)) {
      annota("torneo", "reptile", undefined, { vinto: entry.schoolName === s.school.name });
    }
    reptileVisti = s.tournaments.reptile.hall.length;
    unaVolta("velocita", String(getMaxGameSpeed(s.upgrades)), getMaxGameSpeed(s.upgrades) > 1);
    unaVolta("fondazione", "disponibile", canFoundSchool(s));
    unaVolta("upgrade-completi", "tutti", UPGRADE_VISIBILI.every((definition) =>
      (s.upgrades[definition.id] ?? 0) >= definition.maxLevel));

    for (const result of s.tournaments.results) {
      if (risultatiVisti.has(result.id)) continue;
      risultatiVisti.add(result.id);
      const arena = migliorPosto(result, result.arenaRanking);
      const stile = migliorPosto(result, result.styleRanking);
      // Forza dei nostri: la miglior Arena e il miglior Stile schierati.
      const nostri = result.participants.filter((p) => p.ownedContactId);
      const top = (pick: (p: TournamentParticipant) => number) =>
        nostri.length ? Math.round(Math.max(...nostri.map(pick))) : undefined;
      annota("torneo", result.level, undefined, {
        stagione: result.season, arena, stile,
        nostraArena: top((p) => p.arenaPreparation), nostroStile: top((p) => p.stylePreparation),
      });
    }
    for (const [id, level] of Object.entries(s.upgrades)) {
      const before = livelli[id] ?? 0;
      for (let reached = before + 1; reached <= (level ?? 0); reached += 1) annota("upgrade", id, reached);
    }
    livelli = { ...s.upgrades } as Record<string, number>;
    for (const id of s.legendaryCollaborators.enrolledProfileIds) unaVolta("leggendario", id, true);
    for (const [id, progress] of Object.entries(s.network.secretLegendaries)) {
      const status = `${progress?.status}:${progress?.defeats ?? 0}`;
      if (segretiVisti.get(id) === status) continue;
      segretiVisti.set(id, status);
      annota("segreto", id, progress?.defeats ?? 0, { stato: progress?.status });
    }
    const report = s.annual?.report;
    if (report && report.schoolYear !== ultimaPagella) {
      ultimaPagella = report.schoolYear;
      annota("pagella", String(report.schoolYear), undefined, {
        voti: Object.fromEntries(report.grades.map((row) => [row.subject, row.grade ?? null])),
        testi: Object.fromEntries(report.grades.map((row) => [row.subject, row.text])),
        iscritti: s.school.activeMembers,
      });
    }
    const rotti = numeriRotti(s);
    if (rotti.length > 0 && registro.errori.length < 20) {
      registro.errori.push(`scuola ${scuola}, mese ${s.school.currentMonth}: ${rotti.join(", ")}`);
    }
  };

  const limiteMs = maxOre * 3_600_000;
  const limiteScuolaMs = maxOreScuola * 3_600_000;
  while (true) {
    if (effettivoMs >= limiteMs) { ferma(`oltre il tetto di ${maxOre} ore di gioco`); break; }
    if (effettivoMs - inizioScuolaMs >= limiteScuolaMs) {
      ferma(`bloccata: più di ${maxOreScuola} ore di gioco nella stessa scuola`);
      break;
    }
    // 1. Finestre che fermano il gioco: mezzo minuto a gioco fermo ciascuna.
    const finestra = finestraAperta(state);
    if (finestra) {
      effettivoMs += REGOLE.reazioneMs;
      registro.finestre![finestra] = (registro.finestre![finestra] ?? 0) + 1;
      const rng = () => ((registro.tick * 2_654_435_761 + seed) % 1_000) / 1_000;
      const closed = chiudiFinestra(state, now, rng);
      if (closed === state) {
        registro.errori.push(`finestra «${finestra}» che non si chiude (scuola ${scuola}, mese ${state.school.currentMonth})`);
        break;
      }
      state = closed;
      continue;
    }

    // 2. Un secondo di gioco.
    const speed = Math.max(1, Math.min(state.automation.gameSpeed ?? 1, getMaxGameSpeed(state.upgrades)));
    now += STEP_GIOCO_MS;
    const t0 = performance.now();
    // Passo minimo di 1 s, come il gioco senza animazioni o da 2× in su (getGameStepMs):
    // con i 250 ms predefiniti il motore faceva fino a 4 passi per secondo di gioco.
    state = act(state, { type: "TICK", now, minStepMs: passoMinimoMs });
    registro.msMotore += performance.now() - t0;
    registro.tick += 1;
    if (alPasso?.()) { ferma("fermata dal lanciatore"); break; }
    effettivoMs += STEP_GIOCO_MS / speed;

    // 3. Scrittura a mano: 8 input per secondo reale.
    if (state.emails.some((email) => email.status === "writing")) {
      inputAccumulati += REGOLE.inputPerSecondo / speed;
      while (inputAccumulati >= 1) {
        inputAccumulati -= 1;
        state = act(state, { type: "WRITE", now });
      }
    }
    if (state.emails.some((email) => email.status === "readyToSend")) {
      state = act(state, { type: "SEND_EMAIL", now });
    }

    // 4. Gesti di routine e registro.
    if (effettivoMs >= prossimaDecisione) {
      prossimaDecisione = effettivoMs + REGOLE.routineMs;
      state = decidi(state, now);
      osserva();

      const nuovoAnno = getSchoolYear(state.school.currentMonth);
      if (nuovoAnno !== annoCorrente) {
        anno.upgradeComprati = totaleLivelli(state) - livelliInizioAnno;
        annota("anno", String(annoCorrente), state.school.activeMembers, {
          iscrittiInizio: anno.iscrittiInizio,
          upgradeComprati: anno.upgradeComprati,
          fondi: Math.round(state.school.euros),
          collaboratori: state.collaborators.length,
          fama: state.school.fame,
          formeCompletate: state.statistics.formsCompleted,
          // Andrea (15/10): le entrate dell'anno per fonte, per bilanciare le sezioni.
          entrate: entrateTra(entrateInizioAnno, entrate(state)),
        });
        annoCorrente = getSchoolYear(state.school.currentMonth);
        anno = { iscrittiInizio: state.school.activeMembers, upgradeComprati: 0 };
        livelliInizioAnno = totaleLivelli(state);
        entrateInizioAnno = entrate(state);
      }

      // Il muro (Andrea, 15/10): a ogni cambio di mese, il confronto con 12 mesi prima.
      if (state.school.currentMonth !== ultimoMese) {
        ultimoMese = state.school.currentMonth;
        const livelliOra = totaleLivelli(state);
        const unAnnoFa = [...mesi].reverse().find((m) => m.mese <= ultimoMese - 12);
        mesi = [...mesi.filter((m) => m.mese > ultimoMese - 14), { mese: ultimoMese, iscritti: state.school.activeMembers, livelli: livelliOra }];
        if (fondaAlMese === undefined && unAnnoFa && vuoleFondare(state, {
          iscrittiInizio: unAnnoFa.iscritti,
          upgradeComprati: livelliOra - unAnnoFa.livelli,
        })) {
          fondaAlMese = ultimoMese + REGOLE.mesiDopoIlMuro;
          annota("criterio-fondazione", String(scuola), REGOLE.mesiDopoIlMuro, {
            iscritti: state.school.activeMembers,
            iscrittiUnAnnoFa: unAnnoFa.iscritti,
            upgradeNeiDodiciMesi: livelliOra - unAnnoFa.livelli,
          });
        }
      }

      const ultima = preparaFinale && scuola >= maxScuole;
      const alMomentoGiusto = scuola <= fondazioniRapide ||
        (fondaAlMese !== undefined && state.school.currentMonth >= fondaAlMese);
      const fondazione = !ultima && alMomentoGiusto && canFoundSchool(state);
      if ((osservaCthulhu || preparaFinale) && (fondazione || state.school.currentMonth !== ultimoMeseOsservato)) {
        ultimoMeseOsservato = state.school.currentMonth;
        const dati = misuraCthulhu(state);
        annota("cthulhu", fondazione ? "fine-scuola" : "mese", undefined, dati);
        if (ultima && dati.pronta && dati.segretiCompleti && dati.fondi) {
          annota("fine", "squadra-e-segreti", undefined, { entrate: entrateTra(entrateInizioAnno, entrate(state)) });
          break;
        }
      }
      if (fondazione) {
        fondaAlMese = undefined;
        if (scuola >= maxScuole) {
          annota("fine", "scuola-completa", undefined, { entrate: entrateTra(entrateInizioAnno, entrate(state)) });
          break;
        }
        {
          const prima = state;
          const preview = getPrestigeReputationPreview(state);
          annota("fondazione", String(scuola + 1), preview.points, {
            iscritti: state.school.activeMembers,
            reputazioneDaSpendere: state.network.reputation + preview.points,
            voci: { ...preview },
            upgradeComprati: UPGRADE_VISIBILI.filter((definition) => (state.upgrades[definition.id] ?? 0) > 0).length,
            upgradeTotali: UPGRADE_VISIBILI.length,
            // L'anno lasciato a metà: le sue entrate non finiscono in nessun «anno».
            entrate: entrateTra(entrateInizioAnno, entrate(state)),
          });
          effettivoMs += REGOLE.reazioneMs;
          state = fonda(state, scuola + 1, now, reputazione);
          if (state !== prima) {
            scuola += 1;
            ultimoMeseOsservato = -1;
            registro.scuoleRaggiunte = scuola;
            inizioScuolaMs = effettivoMs;
            visti = new Set([...visti].filter((key) => key.startsWith("leggendario:")));
            risultatiVisti = new Set();
            livelli = { ...state.upgrades } as Record<string, number>;
            ultimaPagella = undefined;
            mesi = [];
            ultimoMese = state.school.currentMonth;
            annoCorrente = getSchoolYear(state.school.currentMonth);
            anno = { iscrittiInizio: state.school.activeMembers, upgradeComprati: 0 };
            livelliInizioAnno = totaleLivelli(state);
            entrateInizioAnno = entrate(state);
          }
        }
      }
      if (onAvanzamento && effettivoMs >= prossimoAvviso) {
        prossimoAvviso = effettivoMs + 10 * 60_000;
        registro.minutiTotali = effettivoMs / 60_000;
        onAvanzamento(registro, state);
      }
    }
  }
  registro.minutiTotali = effettivoMs / 60_000;
  return registro;
}
