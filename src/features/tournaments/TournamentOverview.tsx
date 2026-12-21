import { CalendarDays, Check, CircleHelp, Flag, LockKeyhole, Minus, Swords, Triangle } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { TOURNAMENT_DEFINITIONS } from "../../content/tournaments";
import { useGameSelector } from "../../game/GameStateContext";
import type { GameState, TournamentLevel, TournamentResult } from "../../game/types";
import { TournamentRecapPanel } from "./TournamentRecapPanel";
import { findUpcomingTournament, type UpcomingTournament } from "./tournamentPresentation";
import { getTournamentSeasonPath, stageDate, stageName, type SeasonStage } from "./tournamentSeason";
import { UpcomingTournamentPanel } from "./UpcomingTournamentPanel";

interface TournamentOverviewProps {
  state?: GameState;
  renderResults: (result: TournamentResult) => ReactNode;
}

function selectTournamentOverviewState(state: GameState): GameState {
  return state;
}

function haveSameTournamentOverviewState(left: GameState, right: GameState): boolean {
  return left.contacts === right.contacts &&
    left.tournaments === right.tournaments &&
    left.school.currentMonth === right.school.currentMonth &&
    left.school.nextFeeAt === right.school.nextFeeAt &&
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

export function TournamentOverview({ state: stateOverride, renderResults }: TournamentOverviewProps) {
  const state = useGameSelector(
    selectTournamentOverviewState,
    stateOverride,
    haveSameTournamentOverviewState,
  );
  const upcoming = findUpcomingTournament(state);
  const path = getTournamentSeasonPath(state, upcoming);
  return (
    <SeasonOverview
      state={state}
      path={path}
      upcoming={upcoming}
      renderResults={renderResults}
    />
  );
}

const stageIcons = {
  played: Check,
  next: CalendarDays,
  missed: Minus,
  blocked: LockKeyhole,
  pending: Flag,
  unknown: CircleHelp,
};

function SeasonOverview({ state, path, upcoming, renderResults }: {
  state: GameState;
  path: ReturnType<typeof getTournamentSeasonPath>;
  upcoming?: UpcomingTournament;
  renderResults: TournamentOverviewProps["renderResults"];
}) {
  const { season, stages, focus, summary } = path;
  const [selection, setSelection] = useState<TournamentLevel>();
  // Il calendario avanza, la gara aperta resta quella scelta anche al cambio stagione.
  const [detail, setDetail] = useState<{ kind: "recap" | "results"; stage: SeasonStage }>();
  const [teamOpen, setTeamOpen] = useState(false);
  const selected = detail?.stage ?? stages.find((stage) => stage.level === selection) ?? focus;
  const { result, previous } = selected;
  const openResult = detail?.kind === "results" ? result ?? previous : undefined;
  const openResultId = openResult?.id;
  const resultsId = useId();
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (openResultId) bar.current?.scrollIntoView?.({ block: "nearest" });
  }, [openResultId]);

  const toggleResults = () => setDetail(openResult ? undefined : { kind: "results", stage: selected });
  const select = (stage: SeasonStage) => {
    setSelection(stage.level);
    setDetail(stage.result && stage.result.id !== openResultId ? { kind: "results", stage } : undefined);
    setTeamOpen(stage.kind === "next");
  };

  return (
    <div className="tournament-overview">
      <section className="season-path" aria-labelledby="season-title">
        <h2 id="season-title">Stagione {season}</h2>
        <p>{summary}</p>
        <div className="season-stages">
          {stages.map((stage, index) => {
            const { kind, level, status, hint } = stage;
            const active = selected.level === level;
            const showingResults = !!stage.result && stage.result.id === openResultId;
            const Marker = active && kind === "played" ? Swords : stageIcons[kind];
            const connected = stages[index - 1]?.result && (kind === "played" || kind === "next");
            const label = TOURNAMENT_DEFINITIONS[level].label;
            return (
              <button
                key={level}
                type="button"
                className={`season-stage is-${kind}${connected ? " is-connected" : ""}`}
                aria-pressed={active}
                aria-expanded={stage.result ? showingResults : undefined}
                aria-controls={stage.result && showingResults ? resultsId : undefined}
                title={stage.result ? (showingResults ? "Chiudi risultati" : "Apri risultati") : undefined}
                aria-label={kind === "played" ? `Resoconto di ${label}, stagione ${season}`
                  : kind === "next" ? `Qualificati per ${label}` : `${stageDate(level)} · ${stageName(level)} · ${status}`}
                aria-describedby={kind === "played" || kind === "next" ? `stage-${level}-status` : undefined}
                onClick={() => select(stage)}
              >
                <span className="stage-date">{stageDate(level)}</span>
                <span className="stage-marker"><Marker aria-hidden="true" /></span>
                <strong>{stageName(level)}</strong>
                <span id={`stage-${level}-status`} className="stage-status">{status}</span>
                {hint && <em>{hint}</em>}
                {active && <Triangle className="stage-indicator" fill="currentColor" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </section>
      <div className={openResult ? "season-detail has-results" : "season-detail"}>
        <div ref={bar} className="season-detail-bar">
          {result ? (
            <TournamentRecapPanel
              result={result}
              expanded={detail?.kind === "recap"}
              onToggleRecap={() => setDetail(detail?.kind === "recap" ? undefined : { kind: "recap", stage: selected })}
              resultsId={openResult ? resultsId : undefined}
              onToggleResults={toggleResults}
            />
          ) : (
            <div className="stage-note">
              <strong>{stageName(selected.level)}</strong>
              <span>{selected.explanation}</span>
              {previous && (
                <button type="button" onClick={toggleResults} aria-expanded={Boolean(openResult)}
                  aria-controls={openResult ? resultsId : undefined}>
                  {openResult ? "Chiudi risultati" : `Risultati della stagione ${previous.season}`}
                </button>
              )}
            </div>
          )}
        </div>
        {openResult && (
          <section id={resultsId} className="season-results"
            aria-label={`Risultati di ${TOURNAMENT_DEFINITIONS[openResult.level].label}, stagione ${openResult.season}`}>
            {renderResults(openResult)}
          </section>
        )}
      </div>
      {upcoming && (
        <UpcomingTournamentPanel
          state={state}
          upcoming={upcoming}
          expanded={teamOpen}
          onToggle={() => setTeamOpen(!teamOpen)}
        />
      )}
    </div>
  );
}
