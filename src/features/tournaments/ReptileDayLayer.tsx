import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { SUPERBA_EDITIONS, type SuperbaEdition } from "../../content/superbaEditions";
import { superbaTheme } from "./superbaTheme";
import { getReptileQualityLabel, REPTILE_SECTOR_LABELS } from "../../game/reptilePreparation";
import type { ReptileSector, ReptileTournamentResult } from "../../game/types";
import { motionReduced } from "../../shared/motion";
import { notificationEvents } from "../feedback/notificationEvents";
import { KnockoutScene, SwissScene } from "./ReptileDayMatches";
import { ReptileDayPodium } from "./ReptileDayPodium";
import { dayFrames } from "./reptileDay";
import { formatReptileEuros as formatCurrency } from "./reptileUi";

const STAMP_SECTORS: readonly ReptileSector[] = ["social", "events", "equipment", "instructors", "gadget"];

function stampLine(sector: ReptileSector, result: ReptileTournamentResult): string {
  const quality = result.sectorQualities[sector] ?? 0;
  if (sector === "social") return `+${result.economy.followersGained} follower: la voce è girata`;
  if (sector === "events") return quality >= 60 ? "Accrediti scorrevoli, tribune piene" : "Qualche coda di troppo agli accrediti";
  if (sector === "equipment") {
    return result.economy.missingSwords > 0
      ? `${result.economy.usedSchoolSwords} spade nostre, ${result.economy.missingSwords} mancanti`
      : `${result.economy.usedSchoolSwords} spade cariche, arene col nastro nuovo`;
  }
  if (sector === "instructors") return quality >= 60 ? "Arbitri pronti, nessun ricorso serio" : "Arbitri presi all'ultimo momento";
  return `${formatCurrency(result.economy.gadgetEarned ?? result.economy.gadgetGross)} al banchetto`;
}

function Opening({ result, city }: { result: ReptileTournamentResult; city: string }) {
  const homeCount = result.teams.filter((team) => team.home).length;
  const sectors = STAMP_SECTORS.filter((sector) => result.sectorQualities[sector] !== undefined);
  return (
    <>
      <div className="reptile-round-heading">
        <h3>Palazzetto di {city}</h3>
        <span>{result.teamCount} coppie in gara · {homeCount} di casa</span>
      </div>
      <div className="reptile-day-stamps">
        {sectors.map((sector) => (
          <span key={sector} className="reptile-day-stamp">
            <b>{REPTILE_SECTOR_LABELS[sector]} · {getReptileQualityLabel(result.sectorQualities[sector] ?? 0)}</b>
            <small>{stampLine(sector, result)}</small>
          </span>
        ))}
        {result.minigameBonusPercent > 0 && (
          <span className="reptile-day-stamp is-gold">
            <b>Imprevisti +{result.minigameBonusPercent}%</b>
            <small>Il preside ha tenuto il palazzetto</small>
          </span>
        )}
      </div>
      <strong className="reptile-day-resa">
        {result.resa}<small>resa del torneo · {getReptileQualityLabel(result.resa)}</small>
      </strong>
    </>
  );
}

const SECTIONS = ["Apertura", "Gironi", "Finali", "Podio"] as const;

/** Only the replay cursor changes. Prizes were paid when the tournament ended. */
export function ReptileDayLayer({ result, superba = result.superba ? SUPERBA_EDITIONS[0] : undefined, city, onClose }: {
  result: ReptileTournamentResult;
  superba?: SuperbaEdition;
  city: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frames = useMemo(() => dayFrames(result.swissRounds), [result.swissRounds]);
  const teams = useMemo(() => new Map(result.teams.map((team) => [team.id, team])), [result.teams]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(motionReduced);
  const [homeOnly, setHomeOnly] = useState(false);
  const last = frames.length - 1;
  const frame = frames[index];
  const podium = index === last;
  const name = superba ? "Torneo della Superba" : "Torneo Reptile";
  const pause = () => setPaused(true);

  function seek(target: number) {
    setIndex(Math.max(0, Math.min(last, target)));
    pause();
  }

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    const onVisibility = () => { if (document.hidden) setPaused(true); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      element.close();
    };
  }, []);

  useEffect(() => {
    if (paused || podium) return;
    const timer = window.setTimeout(() => setIndex(index + 1), frame.ms);
    return () => window.clearTimeout(timer);
  }, [frame.ms, index, paused, podium]);

  return (
    <dialog
      {...notificationEvents}
      ref={dialog}
      className={`reptile-view reptile-day-layer${superba ? " is-superba" : ""}`}
      {...superbaTheme(superba)}
      aria-labelledby="reptile-day-title"
      onCancel={(event) => {
        event.preventDefault();
        if (podium) onClose();
        else seek(last);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        seek(index + (event.key === "ArrowRight" ? 1 : -1));
      }}
    >
      <div className="reptile-day-stage" data-paused={paused}>
        <header className="reptile-day-top">
          <div id="reptile-day-title">
            {superba && <img src={superba.logo} alt="" />}
            <Icon name="trophy" />
            <b>{name}{superba && ` ${superba.year}`}</b>
            <span>Luglio · Anno {result.schoolYear}</span>
          </div>
          {podium
            ? <button type="button" className="primary" onClick={onClose}>Torna al gioco</button>
            : <button type="button" className="secondary" onClick={() => seek(last)}>Salta <Icon name="fast-forward" /></button>}
        </header>
        <nav className="reptile-day-sections" aria-label="Fasi della giornata">
          {SECTIONS.map((section) => (
            <button type="button" key={section} aria-current={section === frame.section ? "step" : undefined}
              onClick={() => seek(frames.findIndex((entry) => entry.section === section))}>
              {section}
              <span aria-hidden="true">
                {frames.map((step, i) => step.section === section && <i key={i} className={i <= index ? "is-on" : ""} />)}
              </span>
            </button>
          ))}
        </nav>
        <div key={index} className="reptile-day-scene" onScrollCapture={pause}>
          {frame.section === "Apertura" && <Opening result={result} city={city} />}
          {frame.section === "Gironi" && (
            <SwissScene result={result} teams={teams} round={frame.round} homeOnly={homeOnly}
              onFilter={() => { pause(); setHomeOnly((value) => !value); }} />
          )}
          {frame.section === "Finali" && <KnockoutScene result={result} teams={teams} frame={frame} />}
          {frame.section === "Podio" && <ReptileDayPodium result={result} teams={teams} superba={superba} />}
        </div>
        <footer className="reptile-day-controls">
          <button type="button" className="text-button" disabled={index === 0} onClick={() => seek(index - 1)}>
            <Icon name="arrowRight" />Indietro
          </button>
          {podium ? (
            <button type="button" className="secondary" onClick={() => { setIndex(0); setPaused(false); }}>
              <Icon name="play" />Rivedi dall’inizio
            </button>
          ) : (
            <>
              <button type="button" className="secondary" onClick={() => setPaused((value) => !value)}>
                <Icon name={paused ? "play" : "pause"} />{paused ? "Riprendi" : "Pausa"}
              </button>
              <button type="button" className="text-button" onClick={() => seek(index + 1)}>
                Avanti<Icon name="arrowRight" />
              </button>
            </>
          )}
        </footer>
      </div>
    </dialog>
  );
}
