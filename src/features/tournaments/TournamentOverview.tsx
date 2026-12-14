import { getOfficialStatsVisibilityTier } from "../../content/upgrades";
import { useMemo, useState } from "react";
import { Icon } from "../../components/common/Icon";
import {
  TOURNAMENT_DEFINITIONS,
  TOURNAMENT_LEVEL_ORDER,
  getNextTournamentLevel,
} from "../../content/tournaments";
import {
  getContactPreparation,
  hasUnlockedOfficialStats,
} from "../../game/athleteStats";
import { GAME_CONFIG } from "../../game/config";
import { useGameSelector } from "../../game/GameStateContext";
import {
  getEligibleSchoolContactsFromRoster,
  getOwnedAthleteRating,
  selectSchoolTournamentEntrantsFromRoster,
} from "../../game/tournamentSimulation";
import { useGameTime } from "../../game/GameTimeContext";
import type { GameState, TournamentLevel, TournamentResult } from "../../game/types";
import { TournamentRecapPanel } from "./TournamentRecapPanel";
import {
  findUpcomingTournament,
  formatTournamentCountdown,
  getResultForLevelAndSeason,
  getUpcomingDelegationContactIds,
  monthShortLabel,
} from "./tournamentPresentation";
import { TournamentContactIdentity } from "./TournamentAthleteIdentity";
import { formatStat } from "../../shared/formatters";

interface TournamentOverviewProps {
  state?: GameState;
  onOpenResult: (result: TournamentResult) => void;
}

function selectTournamentOverviewState(state: GameState): GameState {
  return state;
}

function haveSameTournamentOverviewState(left: GameState, right: GameState): boolean {
  return left.contacts === right.contacts &&
    left.tournaments === right.tournaments &&
    left.school.currentMonth === right.school.currentMonth &&
    left.school.name === right.school.name &&
    left.school.city === right.school.city &&
    left.upgrades["talent-eye"] === right.upgrades["talent-eye"] &&
    left.upgrades["project-x"] === right.upgrades["project-x"] &&
    left.network.reputationUpgrades === right.network.reputationUpgrades &&
    left.collaborators.length === right.collaborators.length &&
    left.collaborators.every((collaborator, index) => {
      const current = right.collaborators[index];
      return collaborator.id === current.id &&
        collaborator.contactId === current.contactId &&
        collaborator.forms === current.forms;
    });
}

export function TournamentOverview({ state: stateOverride, onOpenResult }: TournamentOverviewProps) {
  const state = useGameSelector(
    selectTournamentOverviewState,
    stateOverride,
    haveSameTournamentOverviewState,
  );
  const upcoming = findUpcomingTournament(state);
  const now = useGameTime(
    Boolean(upcoming),
    GAME_CONFIG.progressUpdateIntervalMs,
  );
  const upcomingDefinition = upcoming ? TOURNAMENT_DEFINITIONS[upcoming.level] : undefined;
  const qualification = state.tournaments.qualification;
  const delegationContactIds = getUpcomingDelegationContactIds(state, upcoming);
  const rating = getOwnedAthleteRating(state);
  const { courseXUnlocked: ratingCourseX, formBonusMultiplier: ratingFormBonus } = rating;
  const schoolTournamentEntry = useMemo(() => {
    const eligibleCount = getEligibleSchoolContactsFromRoster(
      state.contacts,
      state.collaborators,
    ).length;
    const selection = selectSchoolTournamentEntrantsFromRoster(
      state.contacts,
      state.collaborators,
      { courseXUnlocked: ratingCourseX, formBonusMultiplier: ratingFormBonus },
    );
    return { eligibleCount, selection };
  }, [ratingCourseX, ratingFormBonus, state.collaborators, state.contacts]);
  const collaboratorsByContactId = useMemo(
    () => new Map(state.collaborators.map((entry) => [entry.contactId, entry])),
    [state.collaborators],
  );
  const statsTier = getOfficialStatsVisibilityTier(state.upgrades);
  const teamEntryByContactId = useMemo(() => new Map(
    state.contacts.map((contact) => {
      const collaborator = collaboratorsByContactId.get(contact.id);
      const forms = collaborator?.forms ?? contact.forms;
      const preparation = getContactPreparation(contact, forms, ratingCourseX, collaborator, ratingFormBonus);
      const visible = hasUnlockedOfficialStats(forms, statsTier);
      return [contact.id, { contact, preparation, visible }] as const;
    }),
  ), [collaboratorsByContactId, ratingCourseX, ratingFormBonus, state.contacts, statsTier]);
  const delegation = delegationContactIds.flatMap((contactId) => {
    const entry = teamEntryByContactId.get(contactId);
    return entry?.contact.status === "enrolled" ? [entry] : [];
  });
  const officialQualified = useMemo(() => (qualification?.contactIds ?? []).flatMap((contactId) => {
    const entry = teamEntryByContactId.get(contactId);
    return entry?.contact.status === "enrolled" ? [entry] : [];
  }), [qualification, teamEntryByContactId]);
  const qualificationByeCount = Math.max(
    0,
    (qualification?.contactIds.length ?? 0) - officialQualified.length,
  );
  const latestResult = state.tournaments.results.at(-1);
  const scheduleRows = TOURNAMENT_LEVEL_ORDER.map((level) => {
    const definition = TOURNAMENT_DEFINITIONS[level];
    const completed = upcoming
      ? getResultForLevelAndSeason(state.tournaments.results, level, upcoming.season)
      : undefined;
    const missed = state.tournaments.missedTournaments
      .some((entry) => entry.level === level && entry.season === upcoming?.season);
    const isNext = upcoming?.level === level;
    const isQualified = qualification?.level === level && qualification.season === upcoming?.season;
    // Not played yet this season: the previous season's result stays visible (12/10/2026).
    const previous = upcoming && !completed && !missed && !isNext && !isQualified
      ? getResultForLevelAndSeason(state.tournaments.results, level, upcoming.season - 1)
      : undefined;
    const shown = completed ?? previous;
    const status = shown
      ? `Completato · stagione ${shown.season}`
      : missed
        ? "Non disputato"
        : isNext
          ? "Torneo in arrivo"
          : isQualified
            ? `${qualification.contactIds.length} qualificati`
            : "In attesa";
    return { level, definition, completed, previous, shown, isNext, status };
  });
  // Concept R1 (13/10/2026): the right panel follows the selected row; it opens on the
  // latest tournament played, the upcoming one shows the Qualificati as before.
  const [selectedLevel, setSelectedLevel] = useState<TournamentLevel>();
  const latestShown = scheduleRows
    .filter((row) => row.shown)
    .sort((a, b) => (b.shown?.completedAt ?? 0) - (a.shown?.completedAt ?? 0))[0];
  const selectedRow = scheduleRows.find((row) => row.level === selectedLevel && (row.shown || row.isNext)) ??
    latestShown ?? scheduleRows.find((row) => row.isNext);
  const qualificationTarget = qualification
    ? { level: qualification.level, season: qualification.season }
    : latestResult
      ? { level: getNextTournamentLevel(latestResult.level), season: latestResult.season }
      : undefined;
  const missingQualificationLabel = qualification && qualificationByeCount > 0
    ? `${qualificationByeCount === 1 ? "Il qualificato ha" : "I qualificati hanno"} lasciato la scuola.`
    : qualificationTarget?.level
      ? `Nessun atleta qualificato per il ${TOURNAMENT_DEFINITIONS[qualificationTarget.level].label} anno ${qualificationTarget.season}.`
      : "Nessuna qualificazione disponibile.";
  const participationCount = upcoming?.level === "school"
    ? schoolTournamentEntry.selection.selectedContacts.length
    : delegation.length;
  const participationLabel = upcoming?.level === "school"
    ? schoolTournamentEntry.selection.preliminary
      ? `${participationCount} convocati`
      : `${participationCount} iscritt${participationCount === 1 ? "o" : "i"}`
    : `${participationCount} qualificat${participationCount === 1 ? "o" : "i"}`;

  return (
    <div className="tournament-overview">
      <section className="next-tournament" aria-labelledby="next-tournament-title">
        <div className="next-tournament-name">
          <span className="next-tournament-icon"><Icon name="trophy" /></span>
          <span>
            <small>Prossimo evento</small>
            <strong id="next-tournament-title">{upcomingDefinition?.label ?? "Stagione completata"}</strong>
          </span>
        </div>
        <div className="next-tournament-countdown">
          <small>Inizia tra</small>
          <strong>{upcoming ? formatTournamentCountdown(upcoming.occursAt - now) : "—"}</strong>
          <span>{upcomingDefinition
            ? `${upcomingDefinition.calendarMonth.toString().padStart(2, "0")} ${monthShortLabel[upcomingDefinition.calendarMonth]} · STAGIONE ${upcoming?.season}`
            : "Nessun evento in programma"}</span>
        </div>
        <div className="next-tournament-participation">
          <span aria-hidden="true"><Icon name="people" /></span>
          <strong>{participationLabel}</strong>
          <small>{upcoming?.level === "school" && schoolTournamentEntry.selection.preliminary
            ? `su ${schoolTournamentEntry.eligibleCount} idonei · preliminari aggregate`
            : upcomingDefinition
              ? `al ${upcomingDefinition.label}${qualificationByeCount > 0
                  ? ` · ${qualificationByeCount} bye`
                  : ""}`
              : "al prossimo torneo"}</small>
        </div>
      </section>

      <div className="tournament-overview-grid">
        <section className="season-schedule" aria-labelledby="season-schedule-title">
          <h2 id="season-schedule-title">Calendario della stagione</h2>
          <div className="season-schedule-head" aria-hidden="true">
            <span>Mese</span><span>Torneo</span><span>Stato</span><span>Progresso stagione</span>
          </div>
          {scheduleRows.map(({ level, definition, completed, previous, shown, isNext, status }, levelIndex) => {
            const selectable = Boolean(shown) || isNext;
            const selected = selectedRow?.level === level;
            const rowClass = [
              "season-schedule-row",
              shown ? "is-completed" : "",
              selectable ? "is-clickable" : "",
              previous ? "is-previous" : "",
              isNext ? "is-next" : "",
              selected ? "is-selected" : "",
            ].filter(Boolean).join(" ");
            return (
              <button
                key={level}
                type="button"
                className={rowClass}
                disabled={!selectable}
                aria-pressed={selectable ? selected : undefined}
                onClick={() => setSelectedLevel(level)}
                aria-label={shown
                  ? `Resoconto di ${definition.label}, stagione ${shown.season}`
                  : isNext ? `Qualificati per ${definition.label}` : undefined}
              >
                <time><strong>{definition.calendarMonth.toString().padStart(2, "0")}</strong><small>{monthShortLabel[definition.calendarMonth]}</small></time>
                <span className="schedule-name"><strong>{definition.label}</strong></span>
                <span className="schedule-status"><i aria-hidden="true" />{status}</span>
                <span className="schedule-progress" aria-label={`Tappa ${levelIndex + 1} di ${TOURNAMENT_LEVEL_ORDER.length}`}>
                  {TOURNAMENT_LEVEL_ORDER.map((entry, index) => <i key={entry} className={index <= levelIndex && (completed || isNext) ? "active" : ""} />)}
                </span>
              </button>
            );
          })}
        </section>

        {selectedRow?.shown ? (
          <TournamentRecapPanel
            key={selectedRow.shown.id}
            result={selectedRow.shown}
            previousSeason={Boolean(selectedRow.previous)}
            onOpenDetails={() => selectedRow.shown && onOpenResult(selectedRow.shown)}
          />
        ) : (
        <section className="qualified-team" aria-labelledby="qualified-team-title">
          <header><h2 id="qualified-team-title">Qualificati</h2><span>{officialQualified.length} atlet{officialQualified.length === 1 ? "a" : "i"}{qualificationByeCount > 0 ? ` · ${qualificationByeCount} bye` : ""}</span></header>
          {officialQualified.length > 0 && qualification ? (
            <>
              <div className="qualified-team-head" aria-hidden="true"><span>#</span><span>Atleta</span><span>Arena</span><span>Stile</span></div>
              <div className="qualified-team-list">
                {officialQualified.map(({ contact, preparation, visible }, index) => (
                  <div key={contact.id}>
                    <b>{index + 1}</b>
                    <span>
                      <TournamentContactIdentity
                        contact={contact}
                        schoolName={state.school.name}
                        schoolCity={state.school.city}
                      />
                      <small>{TOURNAMENT_DEFINITIONS[qualification.level].label} · anno {qualification.season}</small>
                    </span>
                    <strong>{visible ? formatStat(preparation.arena) : "???"}</strong>
                    <strong>{visible ? formatStat(preparation.style) : "???"}</strong>
                  </div>
                ))}
              </div>
              <footer>
                <strong>Media squadra</strong>
                <span>{officialQualified.some((entry) => !entry.visible) ? "???" : formatStat(officialQualified.reduce((sum, entry) => sum + entry.preparation.arena, 0) / officialQualified.length)}</span>
                <span>{officialQualified.some((entry) => !entry.visible) ? "???" : formatStat(officialQualified.reduce((sum, entry) => sum + entry.preparation.style, 0) / officialQualified.length)}</span>
              </footer>
            </>
          ) : (
            <div className="qualified-team-empty">
              <span aria-hidden="true"><Icon name="trophy" /></span>
              <strong>{missingQualificationLabel}</strong>
              <p>{qualificationByeCount > 0
                ? "Il torneo verrà disputato mantenendo i relativi posti vacanti."
                : "In attesa del prossimo Torneo Scolastico."}</p>
            </div>
          )}
        </section>
        )}
      </div>
    </div>
  );
}
