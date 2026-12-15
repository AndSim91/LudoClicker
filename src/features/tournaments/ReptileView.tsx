import { useState } from "react";
import { Icon } from "../../components/common/Icon";
import { getGameMonthName, getSchoolYear } from "../../game/calendar";
import { GAME_CONFIG } from "../../game/config";
import { getAvailableSwords } from "../../game/equipment";
import { useGameSelector } from "../../game/GameStateContext";
import {
  REPTILE_SECTOR_LABELS,
  getReptileOutlook,
  getReptileQualityLabel,
  type ReptileBarOutlook,
  type ReptileOutlook,
} from "../../game/reptilePreparation";
import { ReptilePlanning, ReptileStaff } from "./ReptilePlanning";
import { ReptileDayRewards, ReptileHomeResults } from "./ReptileDayPodium";
import { ReptileMinigameCard } from "./ReptileMinigameCard";
import { getReptileWinner } from "../../game/reptileFlow";
import { ReptileHero } from "./ReptileHero";
import { OpenTournamentCrest } from "./OpenTournamentCrest";
import { ReptileAssignment, type AssignReptileStaff } from "./ReptileAssignment";
import { getReptileTournamentName, isSuperbaTournament } from "../../game/reptileUnlock";
import { currentSuperbaEdition, getReptileArchive } from "../../game/superbaHistory";
import { superbaTheme } from "./superbaTheme";
import type {
  GameState,
  ReptileActiveEdition,
  ReptileTournamentResult,
} from "../../game/types";
import {
  REPTILE_SECTOR_ICONS,
  REPTILE_SECTOR_ROLES,
  formatReptileEuros as formatCurrency,
  reptileTeamLabel,
} from "./reptileUi";

function monthLabel(month: number): string {
  return getGameMonthName(month).toLocaleLowerCase("it-IT");
}

/** «a gennaio» within the year, «tra 14 mesi» beyond it. */
function whenLabel(currentMonth: number, month: number): string {
  const months = month - currentMonth;
  return months > 11 ? `tra ${months} mesi` : `a ${monthLabel(month)}`;
}

function describePeople(entry: ReptileBarOutlook): string {
  if (entry.bar.completedAfterMs !== undefined) {
    return entry.rate.assigned > 0 ? "tornati al lavoro normale" : "completata";
  }
  if (entry.rate.assigned === 0) return "Nessuno assegnato";
  const { assigned, idle, helpers } = entry.rate;
  const parts = [];
  if (assigned > idle) parts.push(`${assigned - idle} a metà tempo`);
  if (idle) parts.push(`${idle} a tempo pieno`);
  if (helpers) parts.push(`${helpers} in aiuto`);
  return parts.join(" · ");
}

function BarRow({ entry, currentMonth }: { entry: ReptileBarOutlook; currentMonth: number }) {
  const full = entry.bar.completedAfterMs !== undefined;
  const percent = Math.floor(entry.share * 100);
  const eta = full
    ? "piena"
    : entry.readyMonth === undefined
      ? "ferma"
      : `piena ${whenLabel(currentMonth, entry.readyMonth)}`;
  return (
    <div className={`reptile-bar-row${entry.stuck ? " is-stuck" : ""}${full ? " is-full" : ""}`}>
      <span className="reptile-bar-glyph"><Icon name={REPTILE_SECTOR_ICONS[entry.sector]} /></span>
      <b>{REPTILE_SECTOR_LABELS[entry.sector]}</b>
      <span className="reptile-bar-meta"><strong>{percent}%</strong>{eta}</span>
      <small>{REPTILE_SECTOR_ROLES[entry.sector]} · {describePeople(entry)}</small>
      <span />
      <span
        className="reptile-bar-track"
        role="progressbar"
        aria-label={`Barra ${REPTILE_SECTOR_LABELS[entry.sector]}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <i style={{ width: `${entry.share * 100}%` }} />
      </span>
    </div>
  );
}

function PreparationPanel({
  state,
  edition,
  outlook,
  onOpenSchool,
  onAssign,
  onCancel,
}: {
  state: GameState;
  edition: ReptileActiveEdition;
  outlook: ReptileOutlook;
  onOpenSchool?: () => void;
  onAssign?: AssignReptileStaff;
  onCancel: () => void;
}) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const stuck = outlook.bars.filter((entry) => entry.stuck);
  const requiredSwords = edition.teamCount * 2;
  const freeSwords = getAvailableSwords(state.equipment);
  const refund = GAME_CONFIG.reptileVenueCost * GAME_CONFIG.reptileCancelRefundShare;
  const julyNow = outlook.complete && outlook.tournamentMonth === state.school.currentMonth;
  return (
    <section className="reptile-panel" aria-labelledby="reptile-preparation-title" data-tutorial-region="reptile-preparation">
      <header className="reptile-panel-heading">
        <div>
          <span className="reptile-section-kicker">
            {outlook.complete ? "Preparazione completata" : `Preparazione · da ${monthLabel(edition.organizedMonth)}`}
          </span>
          <h3 id="reptile-preparation-title">{outlook.complete ? "Tutto pronto per luglio" : "Ancora al lavoro"}</h3>
        </div>
        {stuck.length > 0 ? (
          <span className="reptile-status-mark is-alert">In sospeso</span>
        ) : outlook.complete ? <span className="reptile-status-mark">Pronto</span> : null}
      </header>
      <div className="reptile-summary">
        <div>
          <small>{outlook.complete ? "Settori" : "Fine preparazione"}</small>
          <strong>
            {outlook.complete
              ? "tornati al lavoro normale"
              : outlook.readyMonth === undefined
                ? "settori scoperti"
                : whenLabel(state.school.currentMonth, outlook.readyMonth)}
          </strong>
        </div>
        <div>
          <small>Preparazione di base</small>
          <strong>{stuck.length ? "Da stimare" : `${Math.round(outlook.projectedResa)} · ${getReptileQualityLabel(outlook.projectedResa)}`}</strong>
        </div>
        <div>
          <small>Torneo</small>
          <strong>
            {outlook.tournamentMonth === undefined
              ? "in sospeso"
              : julyNow
                ? "questo mese"
                : `luglio, anno ${getSchoolYear(outlook.tournamentMonth)}`}
          </strong>
        </div>
      </div>
      <div className="reptile-bars">
        {outlook.bars.map((entry) => <BarRow key={entry.sector} entry={entry} currentMonth={state.school.currentMonth} />)}
      </div>
      {stuck.length > 0 && (
        <div className="reptile-alert is-bad">
          Settori scoperti · {stuck.map((entry) => REPTILE_SECTOR_LABELS[entry.sector]).join(", ")}.
          Assegna almeno un collaboratore a ciascuno per far avanzare la preparazione.
          <ReptileAssignment state={state} missing={stuck} onAssign={onAssign} onOpenSchool={onOpenSchool} />
        </div>
      )}
      {freeSwords < requiredSwords ? (
        <p className="reptile-alert">
          Il giorno del torneo servono {requiredSwords} spade libere, oggi ne hai {freeSwords}. Ogni spada che manca abbassa la resa, fino a metà.
        </p>
      ) : null}
      <footer className="reptile-panel-actions">
        {confirmCancel ? (
          <>
            <span className="reptile-action-note">Se annulli, recuperi {formatCurrency(refund)}. Confermi?</span>
            <button type="button" className="secondary" onClick={() => { setConfirmCancel(false); onCancel(); }}>Sì, annulla</button>
            <button type="button" className="text-button" onClick={() => setConfirmCancel(false)}>No</button>
          </>
        ) : (
          <button type="button" className="text-button" onClick={() => setConfirmCancel(true)}>
            Annulla il torneo · rimborso {formatCurrency(refund)}
          </button>
        )}
      </footer>
    </section>
  );
}

function RecapPanel({ result, logoYear, onReplay }: {
  result: ReptileTournamentResult;
  logoYear?: number;
  onReplay: () => void;
}) {
  const winner = getReptileWinner(result);
  const teamsById = new Map(result.teams.map((team) => [team.id, team]));
  return (
    <section className="reptile-panel" aria-labelledby="reptile-recap-title">
      <header className="reptile-panel-heading">
        <div>
          <span className="reptile-section-kicker">
            {logoYear ? `Superba ${logoYear}` : "Reptile"} · Anno {result.schoolYear} · Edizione conclusa
          </span>
          <h3 id="reptile-recap-title">Vince {winner.schoolName}</h3>
          <p className="reptile-podium-line">
            {result.podiumTeamIds.slice(0, 3).map((id, index) => {
              const team = teamsById.get(id);
              return (
                <span key={id} className={team?.home ? "is-home" : ""}>
                  {index + 1} · {reptileTeamLabel(team)}{team?.home ? "" : `, ${team?.schoolName}`}
                </span>
              );
            })}
          </p>
        </div>
      </header>
      <ReptileHomeResults result={result} />
      <ReptileDayRewards result={result} />
      {result.economy.missingSwords > 0 && <p>Spade mancanti · {result.economy.missingSwords}</p>}
      <footer className="reptile-panel-actions">
        <button type="button" className="secondary" onClick={onReplay}>Rivedi il giorno del torneo</button>
      </footer>
    </section>
  );
}

function HallPanel({ archive }: { archive: ReturnType<typeof getReptileArchive> }) {
  return (
    <section className="reptile-hall-panel" aria-labelledby="reptile-hall-title">
      <header className="reptile-panel-heading">
        <div><span className="reptile-section-kicker">Memoria del torneo</span><h3 id="reptile-hall-title">Albo d&apos;oro</h3></div>
        <span className="reptile-count-mark">{archive.length} {archive.length === 1 ? "edizione" : "edizioni"}</span>
      </header>
      <div className="reptile-hall-list">
        {archive.slice(-12).reverse().map(({ entry, home, edition }) => (
          <div key={`${entry.schoolYear}-${entry.teamId}`} className={home ? "is-home" : undefined}>
            <OpenTournamentCrest theme={edition ?? "reptile"} />
            <b>Anno {entry.schoolYear} · {edition ? `Superba ${edition.year}` : "Reptile"}</b>
            <span>{entry.athleteNames.join(" / ")}</span>
            <small>{home ? "Casa · " : ""}{entry.schoolName}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function selectReptileViewState(state: GameState): GameState {
  return state;
}

function haveSameReptileViewState(left: GameState, right: GameState): boolean {
  return left.tournaments.reptile === right.tournaments.reptile &&
    left.network.superbaTournament === right.network.superbaTournament &&
    left.statistics.career?.previousSuperbaWins === right.statistics.career?.previousSuperbaWins &&
    left.school.name === right.school.name &&
    left.school.city === right.school.city &&
    left.school.currentMonth === right.school.currentMonth &&
    left.school.nextFeeAt === right.school.nextFeeAt &&
    left.debt === right.debt &&
    left.school.euros === right.school.euros &&
    left.equipment === right.equipment &&
    left.collaborators === right.collaborators &&
    left.contacts === right.contacts &&
    left.collaboratorManagement === right.collaboratorManagement &&
    left.acquisitionEvents === right.acquisitionEvents &&
    left.emails === right.emails &&
    left.gadgets === right.gadgets &&
    left.upgrades === right.upgrades &&
    left.unlocks === right.unlocks;
}

export function ReptileView({
  state: stateOverride,
  onOrganize,
  onOpenSchool,
  onAssign,
  onCancel,
  onPlayMinigame,
  onOpenTutorial,
  onReplayDay,
}: {
  state?: GameState;
  onOrganize: () => void;
  onOpenSchool?: () => void;
  onAssign?: AssignReptileStaff;
  onCancel: () => void;
  onPlayMinigame: () => void;
  onOpenTutorial: () => void;
  onReplayDay: () => void;
}) {
  const state = useGameSelector(selectReptileViewState, stateOverride, haveSameReptileViewState);
  const reptile = state.tournaments.reptile;
  const edition = reptile.activeEdition;
  const outlook = getReptileOutlook(state);
  const superba = isSuperbaTournament(state) ? currentSuperbaEdition(state) : undefined;
  const archive = getReptileArchive(state);
  return (
    <div className={superba ? "reptile-view is-superba" : "reptile-view"} {...superbaTheme(superba)}>
      <ReptileHero state={state} outlook={outlook} superba={superba} />
      <div className="reptile-page">
        {!reptile.unlocked ? (
          <section className="reptile-step-locked">
            <Icon name="lock" />
            <div>
              <strong className="reptile-locked-label">{getReptileTournamentName(state)}</strong>
              <p>Vinci il Torneo Nazionale sia in Arena sia in Stile per sbloccare l&apos;organizzazione del primo Open della scuola.</p>
            </div>
          </section>
        ) : (
          <div className="reptile-page-grid">
            <div className="reptile-column">
              {!edition && reptile.latestRecap && (
                <RecapPanel result={reptile.latestRecap} logoYear={archive.at(-1)?.edition?.year} onReplay={onReplayDay} />
              )}
              {edition
                ? <PreparationPanel state={state} edition={edition} outlook={outlook} onOpenSchool={onOpenSchool} onAssign={onAssign} onCancel={onCancel} />
                : <ReptilePlanning state={state} outlook={outlook} onOrganize={onOrganize} onAssign={onAssign} onOpenSchool={onOpenSchool} />}
            </div>
            <div className="reptile-column">
              {edition
                ? <ReptileMinigameCard state={state} edition={edition} outlook={outlook} onPlay={onPlayMinigame} onTutorial={onOpenTutorial} />
                : <ReptileStaff outlook={outlook} />}
              {archive.length > 0 && <HallPanel archive={archive} />}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
