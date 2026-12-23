import { useCallback, useMemo, useRef, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { TOURNAMENT_DEFINITIONS } from "../../content/tournaments";
import type {
  TournamentMatch,
  TournamentParticipant,
  TournamentPodiumEntry,
  TournamentReward,
  TournamentResult,
  FormId,
} from "../../game/types";
import {
  describeTournamentRewardBonus,
  getTournamentRewardBonus,
  getTournamentRewardFollowers,
} from "../../game/tournamentRewardFlow";
import { formatCurrency, formatVote } from "../../shared/formatters";
import { formatStyleAverage, knockoutStageLabel, levelShortLabel, participantName } from "./tournamentPresentation";
import { SchoolPreliminaryResults } from "./SchoolPreliminaryResults";
import { FinalDuelLayer } from "./FinalDuelLayer";
import { getOwnedFinal } from "./finalDuel";
import { ChroniclesRecap, type ChroniclesActions } from "./ChroniclesRecap";
import { ChroniclesKeyIcon } from "./ChroniclesIcons";
import {
  TournamentParticipantIdentity,
  TournamentSchoolBadge,
} from "./TournamentAthleteIdentity";
import { tournamentSchoolDisplayName } from "./tournamentSchoolPresentation";
import { StyleJudgeSheet } from "./StyleJudgeSheet";
import { StyleCardMark } from "./StyleCardMark";
import { noTournamentRewardText } from "./tournamentRecap";
import { TournamentPodium } from "./TournamentPodium";
import { TournamentMatchList } from "./TournamentMatchList";
import { usesPositioningPools } from "../../game/tournamentScoring";
import { STORAGE_KEYS } from "../../shared/storageKeys";

function readSpotlight(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.tournamentSpotlight) === "on";
  } catch {
    return false;
  }
}

function storeSpotlight(on: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.tournamentSpotlight, on ? "on" : "off");
  } catch {
    // ponytail: a blocked storage only forgets the choice.
  }
}

const KNOCKOUT_STAGE_ORDER: TournamentMatch["stage"][] = [
  "round64",
  "round32",
  "round16",
  "quarterfinal",
  "semifinal",
  "final",
];

export interface TournamentResultsProps {
  result: TournamentResult;
  archive?: {
    results: readonly TournamentResult[];
    onSelectResult: (resultId: string) => void;
  };
  onBackToOverview?: () => void;
  onViewQualified?: () => void;
  knownFormsByContactId: ReadonlyMap<string, readonly FormId[]>;
  chronicles: ChroniclesActions;
}

function groupLetter(groupIndex: number): string {
  return String.fromCharCode(65 + groupIndex);
}

function MatchCompetitor({
  participant,
  score,
  styleScore,
  stylePenalty,
  stylePenaltyCount,
  winner,
}: {
  participant: TournamentParticipant | undefined;
  score: number;
  styleScore: number;
  stylePenalty?: TournamentMatch["stylePenaltyA"];
  stylePenaltyCount?: number;
  winner: boolean;
}) {
  return (
    <span
      className={[winner ? "is-winner" : "", participant?.ownedContactId ? "is-owned" : ""]
        .filter(Boolean)
        .join(" ")}
    >
      <TournamentParticipantIdentity participant={participant} />
      <b>{score}</b>
      <small>
        {formatVote(styleScore)}
        {stylePenalty ? <StyleCardMark reason={stylePenalty} count={stylePenaltyCount} /> : null}
      </small>
    </span>
  );
}

function BracketMatch({
  className,
  match,
  participantById,
  position,
  positionOffset = 0,
  selected,
  onSelect,
}: {
  className?: string;
  match: TournamentMatch;
  participantById: ReadonlyMap<string, TournamentParticipant>;
  position: number;
  positionOffset?: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const a = participantById.get(match.participantAId);
  const b = participantById.get(match.participantBId);
  const schoolA = a
    ? tournamentSchoolDisplayName(a.schoolName, a.city)
    : "scuola non disponibile";
  const schoolB = b
    ? tournamentSchoolDisplayName(b.schoolName, b.city)
    : "scuola non disponibile";
  return (
    <button
      type="button"
      className={["bracket-match", className, selected ? "selected" : ""].filter(Boolean).join(" ")}
      style={{
        top: positionOffset === 0 ? `${position}%` : `calc(${position}% + ${positionOffset}px)`,
      }}
      onClick={onSelect}
      aria-label={`${participantName(a)}, ${schoolA}, ${match.arenaScoreA} a ${match.arenaScoreB}, ${participantName(b)}, ${schoolB}`}
    >
      <MatchCompetitor
        participant={a}
        score={match.arenaScoreA}
        styleScore={match.styleScoreA}
        stylePenalty={match.stylePenaltyA}
        stylePenaltyCount={match.stylePenaltyCountA}
        winner={match.winnerId === a?.id}
      />
      <MatchCompetitor
        participant={b}
        score={match.arenaScoreB}
        styleScore={match.styleScoreB}
        stylePenalty={match.stylePenaltyB}
        stylePenaltyCount={match.stylePenaltyCountB}
        winner={match.winnerId === b?.id}
      />
    </button>
  );
}

function orderKnockoutRounds(
  matches: readonly TournamentMatch[],
  stages: readonly TournamentMatch["stage"][],
): TournamentMatch[][] {
  const orderedRounds = new Map<TournamentMatch["stage"], TournamentMatch[]>();
  let nextRound: TournamentMatch[] | undefined;

  for (let stageIndex = stages.length - 1; stageIndex >= 0; stageIndex -= 1) {
    const stage = stages[stageIndex];
    const stageMatches = matches.filter((match) => match.stage === stage);
    if (nextRound) {
      const matchByWinnerId = new Map(stageMatches.map((match) => [match.winnerId, match]));
      const usedMatchIds = new Set<string>();
      const connectedMatches: TournamentMatch[] = [];
      for (const parentMatch of nextRound) {
        for (const participantId of [parentMatch.participantAId, parentMatch.participantBId]) {
          const sourceMatch = matchByWinnerId.get(participantId);
          if (sourceMatch && !usedMatchIds.has(sourceMatch.id)) {
            connectedMatches.push(sourceMatch);
            usedMatchIds.add(sourceMatch.id);
          }
        }
      }
      for (const match of stageMatches) {
        if (!usedMatchIds.has(match.id)) connectedMatches.push(match);
      }
      orderedRounds.set(stage, connectedMatches);
      nextRound = connectedMatches;
    } else {
      orderedRounds.set(stage, stageMatches);
      nextRound = stageMatches;
    }
  }

  return stages.map((stage) => orderedRounds.get(stage) ?? []);
}

function BracketConnectors({
  matches,
  nextMatches,
}: {
  matches: readonly TournamentMatch[];
  nextMatches: readonly TournamentMatch[];
}) {
  const sourceIndexByWinnerId = new Map(matches.map((match, index) => [match.winnerId, index]));
  return (
    <svg
      className="bracket-connectors"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {nextMatches.map((parentMatch, parentIndex) => {
        const sourceIndices = [parentMatch.participantAId, parentMatch.participantBId]
          .map((participantId) => sourceIndexByWinnerId.get(participantId))
          .filter((index) => index !== undefined);
        if (sourceIndices.length === 0) return null;
        const targetY = ((parentIndex + 0.5) / nextMatches.length) * 100;
        if (sourceIndices.length === 1) {
          const sourceY = ((sourceIndices[0] + 0.5) / matches.length) * 100;
          return <path key={parentMatch.id} d={`M 0 ${sourceY} H 50 V ${targetY} H 100`} />;
        }
        const firstY = ((sourceIndices[0] + 0.5) / matches.length) * 100;
        const secondY = ((sourceIndices[1] + 0.5) / matches.length) * 100;
        const joinY = (firstY + secondY) / 2;
        return (
          <path
            key={parentMatch.id}
            d={`M 0 ${firstY} H 50 V ${secondY} H 0 M 50 ${joinY} V ${targetY} H 100`}
          />
        );
      })}
    </svg>
  );
}

function TournamentRewards({
  result,
  participantById,
}: {
  result: TournamentResult;
  participantById: ReadonlyMap<string, TournamentParticipant>;
}) {
  const podiumByDiscipline: Record<
    TournamentReward["discipline"],
    readonly TournamentPodiumEntry[]
  > = {
    arena: result.arenaPodium,
    style: result.stylePodium,
  };
  const totalEuros = result.rewards.reduce((total, reward) => total + reward.euros, 0);
  const hasRewards = result.rewards.some((reward) =>
    reward.euros > 0 || getTournamentRewardFollowers(reward) > 0 || getTournamentRewardBonus(reward),
  );
  const totalFollowers = result.rewards.reduce(
    (total, reward) => total + getTournamentRewardFollowers(reward),
    0,
  );
  const totalRandomContacts = result.rewards.reduce((total, reward) => {
    const bonus = getTournamentRewardBonus(reward);
    return total + (bonus?.kind === "random-contacts" ? bonus.amount : 0);
  }, 0);

  return (
    <section className="tournament-rewards" aria-labelledby="tournament-rewards-title">
      <h2 id="tournament-rewards-title">{hasRewards ? "Premi ricevuti" : "Premi"}</h2>
      {hasRewards ? (
        <div>
          <div className="tournament-reward-summary">
            <span>
              <small>Totale premi</small>
              <strong>{formatCurrency(totalEuros)}</strong>
            </span>
            {totalFollowers > 0 ? (
              <span>
                <small>Follower</small>
                <strong>+{totalFollowers}</strong>
              </span>
            ) : null}
            {totalRandomContacts > 0 ? (
              <span>
                <small>Contatti casuali</small>
                <strong>+{totalRandomContacts}</strong>
              </span>
            ) : null}
          </div>
          <div className="tournament-reward-list">
            {result.rewards.map((reward) => {
              const podiumEntry = podiumByDiscipline[reward.discipline].find(
                (entry) => entry.position === reward.position,
              );
              const participant = podiumEntry
                ? participantById.get(podiumEntry.participantId)
                : undefined;
              return (
                <article key={`${reward.discipline}-${reward.position}`}>
                  <span>
                    <strong>{reward.discipline === "arena" ? "Arena" : "Stile"}</strong>
                    <small>{reward.position}° posto</small>
                  </span>
                  <TournamentParticipantIdentity participant={participant} />
                  <span className="tournament-reward-value">{formatCurrency(reward.euros)}</span>
                  <span className="tournament-reward-value">
                    {describeTournamentRewardBonus(reward)}
                  </span>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="empty-tournaments">
          {noTournamentRewardText(result.level)}
        </p>
      )}
    </section>
  );
}

export function TournamentResults({
  result,
  archive,
  onBackToOverview,
  onViewQualified,
  knownFormsByContactId,
  chronicles,
}: TournamentResultsProps) {
  const [selectedGroupIndex, setSelectedGroupIndex] = useState<number>();
  const [selectedMatchId, setSelectedMatchId] = useState<string>();
  const [showMatchDetail, setShowMatchDetail] = useState(false);
  const [preliminaryResultId, setPreliminaryResultId] = useState<string>();
  const [watchingFinal, setWatchingFinal] = useState(false);
  const [spotlight, setSpotlight] = useState(readSpotlight);
  const closeFinal = useCallback(() => setWatchingFinal(false), []);
  const ownedFinal = getOwnedFinal(result);
  const tournamentTabRef = useRef<HTMLButtonElement>(null);
  const preliminaryTabRef = useRef<HTMLButtonElement>(null);
  const participantById = useMemo(
    () => new Map(result.participants.map((participant) => [participant.id, participant])),
    [result.participants],
  );
  // Our athletes stand out (concept C «Riflettore», 13/10/2026), unless the field is all ours.
  const ownedCount = result.participants.filter((participant) => participant.ownedContactId).length;
  const highlightOwned = ownedCount > 0 && ownedCount < result.participants.length;
  const ownedGroupIndices = useMemo(() => new Set(result.groupStandings.flatMap((standing) =>
    participantById.get(standing.participantId)?.ownedContactId ? [standing.groupIndex] : [])), [participantById, result.groupStandings]);
  const groupIndices = useMemo(
    () =>
      [...new Set(result.groupStandings.map((standing) => standing.groupIndex))].sort(
        (a, b) => a - b,
      ),
    [result.groupStandings],
  );
  const homeGroup = result.level === "chronicles"
    ? groupIndices.find((index) => ownedGroupIndices.has(index))
    : undefined;
  const activeGroupIndex = selectedGroupIndex ?? homeGroup ?? groupIndices[0] ?? 0;
  const groupStandings = result.groupStandings.filter(
    (standing) => standing.groupIndex === activeGroupIndex,
  );
  const groupMatches = result.matches.filter(
    (match) => match.stage === "group" && match.groupIndex === activeGroupIndex,
  );
  const knockoutRounds = useMemo(() => {
    const stages = KNOCKOUT_STAGE_ORDER.filter((stage) =>
      result.matches.some((match) => match.stage === stage),
    );
    const orderedMatches = orderKnockoutRounds(result.matches, stages);
    return stages.map((stage, index) => ({ stage, matches: orderedMatches[index] }));
  }, [result.matches]);
  const bracketRoundCount = knockoutRounds.length;
  const firstRoundMatchCount = knockoutRounds[0]?.matches.length ?? 0;
  const bracketStyle =
    bracketRoundCount > 0
      ? {
          gridTemplateColumns: `repeat(${bracketRoundCount}, minmax(var(--bracket-round-width, 260px), 1fr))`,
          // Due righe per il nome e una per la scuola, per ciascuno dei due atleti.
          minHeight: `${Math.max(390, firstRoundMatchCount * 96 + 70)}px`,
        }
      : undefined;
  const defaultMatch =
    groupMatches.find(
      (match) =>
        participantById.get(match.participantAId)?.ownedContactId ||
        participantById.get(match.participantBId)?.ownedContactId,
    ) ??
    groupMatches[0] ??
    result.matches.find((match) => match.stage === "final");
  const selectedMatch =
    result.matches.find((match) => match.id === selectedMatchId) ?? defaultMatch;
  const selectedParticipantA = selectedMatch
    ? participantById.get(selectedMatch.participantAId)
    : undefined;
  const selectedParticipantB = selectedMatch
    ? participantById.get(selectedMatch.participantBId)
    : undefined;
  const finalMatch = result.matches.find((match) => match.stage === "final");
  const bronzeMatch = result.matches.find((match) => match.stage === "bronze");
  const champion = finalMatch?.winnerId ? participantById.get(finalMatch.winnerId) : undefined;
  const scoredPools = groupStandings[0]?.groupScore !== undefined;
  const selectMatch = (match: TournamentMatch) => {
    setSelectedMatchId(match.id);
    setShowMatchDetail(false);
  };
  const preliminary = result.schoolPreliminary;
  const showPreliminary = preliminaryResultId === result.id && Boolean(preliminary);
  const tournamentPanelId = `tournament-result-panel-${result.id}`;
  const preliminaryPanelId = `preliminary-result-panel-${result.id}`;
  const tournamentTabId = `tournament-result-tab-${result.id}`;
  const preliminaryTabId = `preliminary-result-tab-${result.id}`;

  const selectResultView = (view: "tournament" | "preliminary", focus = false) => {
    setPreliminaryResultId(view === "preliminary" ? result.id : undefined);
    if (focus) {
      const target = view === "preliminary" ? preliminaryTabRef : tournamentTabRef;
      requestAnimationFrame(() => target.current?.focus());
    }
  };

  return (
    <div
      className={[
        "tournament-results-view",
        result.level === "chronicles" ? "is-chronicles" : "",
        highlightOwned ? "highlights-owned" : "",
        highlightOwned && spotlight ? "is-spotlight" : "",
      ].filter(Boolean).join(" ")}
    >
      <section className="results-context">
        {onBackToOverview && (
          <button type="button" className="back-to-calendar" onClick={onBackToOverview}>
            <span aria-hidden="true">‹</span> Calendario
          </button>
        )}
        {result.level === "chronicles" ? (
          <span className="chronicles-results-emblem" aria-hidden="true">
            <ChroniclesKeyIcon />
          </span>
        ) : null}
        {onBackToOverview && <h2>{TOURNAMENT_DEFINITIONS[result.level].label}</h2>}
        <span>Stagione {result.season}</span>
        <i aria-hidden="true" />
        <span>{result.participants.length} partecipanti</span>
        <i aria-hidden="true" />
        {result.schoolPreliminary ? (
          <>
            <span>{result.schoolPreliminary.eligibleCount} idonei alle preliminari</span>
            <i aria-hidden="true" />
          </>
        ) : null}
        {result.vacantQualificationContactIds?.length ? (
          <>
            <span>
              {result.vacantQualificationContactIds.length}{" "}
              {result.vacantQualificationContactIds.length === 1
                ? "posto vacante (bye)"
                : "posti vacanti (bye)"}
            </span>
            <i aria-hidden="true" />
          </>
        ) : null}
        <strong>Completato</strong>
        {ownedFinal ? (
          <button
            type="button"
            className={result.level === "chronicles" ? "results-watch-final" : "results-watch-final watch-final"}
            data-tutorial-region="tournament-final"
            aria-haspopup="dialog"
            onClick={() => setWatchingFinal(true)}
          >
            <Icon name="play" fill="currentColor" />
            {result.level === "chronicles" ? "Rivedi la finale" : "Guarda la finale"}
          </button>
        ) : null}
        {highlightOwned ? (
          <label className="results-spotlight" title="Gli avversari restano visibili con colori attenuati.">
            <input
              type="checkbox"
              role="switch"
              checked={spotlight}
              onChange={(event) => {
                setSpotlight(event.target.checked);
                storeSpotlight(event.target.checked);
              }}
            />
            <span>Evidenzia la nostra scuola</span>
          </label>
        ) : null}
        {archive && (result.level !== "chronicles" || archive.results.length > 1) && (
          <label className="results-switcher">
            <span>Cambia torneo</span>
            <select
              aria-label="Cambia torneo"
              value={result.id}
              onChange={(event) => archive.onSelectResult(event.target.value)}
            >
              {[...archive.results].reverse().map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {levelShortLabel[entry.level]} · Stagione {entry.season}
                </option>
              ))}
            </select>
          </label>
        )}
        <b aria-hidden="true" />
      </section>

      {result.level === "chronicles" && (
        <ChroniclesRecap result={result} participantById={participantById} actions={chronicles} />
      )}

      {preliminary ? (
        <div className="result-view-tabs" role="tablist" aria-label="Visualizzazione del torneo">
          <button
            ref={tournamentTabRef}
            id={tournamentTabId}
            type="button"
            role="tab"
            aria-selected={!showPreliminary}
            aria-controls={tournamentPanelId}
            tabIndex={showPreliminary ? -1 : 0}
            onClick={() => selectResultView("tournament")}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "End") {
                event.preventDefault();
                selectResultView("preliminary", true);
              }
            }}
          >
            Torneo
          </button>
          <button
            ref={preliminaryTabRef}
            id={preliminaryTabId}
            type="button"
            role="tab"
            aria-label={`Preliminari, ${preliminary.eligibleCount} idonei`}
            aria-selected={showPreliminary}
            aria-controls={preliminaryPanelId}
            tabIndex={showPreliminary ? 0 : -1}
            onClick={() => selectResultView("preliminary")}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" || event.key === "Home") {
                event.preventDefault();
                selectResultView("tournament", true);
              }
            }}
          >
            Preliminari <span aria-hidden="true">{preliminary.eligibleCount}</span>
          </button>
        </div>
      ) : null}

      {showPreliminary && preliminary ? (
        <div
          id={preliminaryPanelId}
          role="tabpanel"
          aria-labelledby={preliminaryTabId}
          className="result-view-panel"
        >
          <SchoolPreliminaryResults
            preliminary={preliminary}
            participants={result.participants}
            knownFormsByContactId={knownFormsByContactId}
          />
        </div>
      ) : (
        <div
          id={preliminary ? tournamentPanelId : undefined}
          role={preliminary ? "tabpanel" : undefined}
          aria-labelledby={preliminary ? tournamentTabId : undefined}
          className="result-view-panel"
        >
          <div className="results-workspace">
            <section className="group-stage" aria-labelledby="group-stage-title" data-tutorial-region="tournament-groups">
              <h2 id="group-stage-title">Gironi</h2>
              <div className="group-selector" role="tablist" aria-label="Seleziona girone">
                {groupIndices.map((groupIndex) => (
                  <button
                    key={groupIndex}
                    type="button"
                    role="tab"
                    aria-selected={activeGroupIndex === groupIndex}
                    className={[
                      activeGroupIndex === groupIndex ? "active" : "",
                      ownedGroupIndices.has(groupIndex) ? "has-owned" : "",
                    ].filter(Boolean).join(" ")}
                    title={ownedGroupIndices.has(groupIndex) && highlightOwned
                      ? "Ci sono atleti della nostra scuola"
                      : undefined}
                    onClick={() => {
                      setSelectedGroupIndex(groupIndex);
                      setSelectedMatchId(undefined);
                    }}
                  >
                    {groupLetter(groupIndex)}
                  </button>
                ))}
              </div>
              <h3>Gruppo {groupLetter(activeGroupIndex)}</h3>
              {scoredPools && (
                <p className="tournament-pool-rule">
                  {usesPositioningPools(result.level)
                    ? "Tutti al tabellone. Il girone determina la testa di serie."
                    : "Passano i primi quattro di ogni girone."}
                  {" "}Punti = Arena + media Stile / 10.
                </p>
              )}
              <div className="group-table-wrap">
                <table className="group-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Atleta</th>
                      <th>{scoredPools ? "Arena" : "V"}</th>
                      <th>Punti</th>
                      <th>Stile</th>
                      <th>Esito</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupStandings.map((standing, index) => {
                      const participant = participantById.get(standing.participantId);
                      return (
                        <tr
                          key={standing.participantId}
                          className={[
                            standing.qualified ? "is-advanced" : "",
                            participant?.ownedContactId ? "is-owned" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          <td>{index + 1}</td>
                          <th scope="row">
                            <TournamentParticipantIdentity participant={participant} />
                          </th>
                          <td data-label={scoredPools ? "Arena" : "Vinte"}>
                            {scoredPools ? standing.assaultPoints : standing.wins}
                          </td>
                          <td>{standing.groupScore?.toFixed(4).replace(".", ",") ?? standing.assaultPoints}</td>
                          <td>{scoredPools ? formatStyleAverage(standing.styleAverage) : formatVote(standing.styleAverage)}</td>
                          <td title={standing.seed ? `Testa di serie n. ${standing.seed}` : undefined}>
                            {standing.seed ? `Avanza · ${standing.seed}°` : standing.qualified ? "Avanza" : "Eliminato"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {scoredPools && (
                <TournamentMatchList
                  title="Incontri del girone"
                  matches={groupMatches}
                  participants={participantById}
                  onSelect={selectMatch}
                />
              )}
              <TournamentMatchList
                title="Spareggi del torneo"
                matches={result.matches.filter((match) => match.stage === "playoff")}
                participants={participantById}
                onSelect={selectMatch}
              />
              {selectedMatch ? (
                <div className="selected-match-detail" aria-live="polite">
                  <span>
                    <TournamentParticipantIdentity
                      participant={selectedParticipantA}
                    />
                    <small>
                      Stile {formatVote(selectedMatch.styleScoreA)}
                      {selectedMatch.stylePenaltyA ? <StyleCardMark reason={selectedMatch.stylePenaltyA} count={selectedMatch.stylePenaltyCountA} /> : null}
                    </small>
                  </span>
                  <b>
                    {selectedMatch.arenaScoreA}
                    <i>–</i>
                    {selectedMatch.arenaScoreB}
                  </b>
                  <span>
                    <TournamentParticipantIdentity
                      participant={selectedParticipantB}
                    />
                    <small>
                      Stile {formatVote(selectedMatch.styleScoreB)}
                      {selectedMatch.stylePenaltyB ? <StyleCardMark reason={selectedMatch.stylePenaltyB} count={selectedMatch.stylePenaltyCountB} /> : null}
                    </small>
                  </span>
                  <button
                    type="button"
                    aria-expanded={showMatchDetail}
                    onClick={() => setShowMatchDetail((visible) => !visible)}
                  >
                    {showMatchDetail ? "Nascondi dettaglio" : "Dettaglio incontro"}
                  </button>
                  {showMatchDetail ? (
                    <div className="selected-match-expanded">
                      {selectedParticipantA ? (
                        <TournamentSchoolBadge
                          schoolName={selectedParticipantA.schoolName}
                          schoolCity={selectedParticipantA.city}
                          owned={Boolean(selectedParticipantA.ownedContactId)}
                        />
                      ) : <span>Scuola non disponibile</span>}
                      <strong>
                        {selectedMatch.stage === "group"
                          ? `Girone ${groupLetter(selectedMatch.groupIndex ?? 0)}`
                          : knockoutStageLabel[selectedMatch.stage]}
                        {selectedMatch.playoff === "style" ? " Stile" : ""}
                        {selectedMatch.doubleHits ? ` · Doppi OH ${selectedMatch.doubleHits}` : ""}
                      </strong>
                      {selectedParticipantB ? (
                        <TournamentSchoolBadge
                          schoolName={selectedParticipantB.schoolName}
                          schoolCity={selectedParticipantB.city}
                          owned={Boolean(selectedParticipantB.ownedContactId)}
                        />
                      ) : <span>Scuola non disponibile</span>}
                      <StyleJudgeSheet
                        match={selectedMatch}
                        a={selectedParticipantA}
                        b={selectedParticipantB}
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}
            </section>

            <section className="knockout-stage" aria-labelledby="knockout-stage-title">
              <h2 id="knockout-stage-title">Eliminazione diretta</h2>
              {knockoutRounds.length > 0 ? (
                <div className="tournament-bracket-scroll">
                  <div
                    className={`tournament-bracket rounds-${knockoutRounds.length}`}
                    style={bracketStyle}
                  >
                    {knockoutRounds.map(({ stage, matches }, roundIndex) => {
                      const nextMatches = knockoutRounds[roundIndex + 1]?.matches;
                      return (
                        <div key={stage} className={`bracket-round stage-${stage}`}>
                          <h3>{knockoutStageLabel[stage]}</h3>
                          <div className="bracket-round-matches">
                            {matches.map((match, matchIndex) => (
                              <BracketMatch
                                key={match.id}
                                match={match}
                                participantById={participantById}
                                position={((matchIndex + 0.5) / matches.length) * 100}
                                selected={selectedMatch?.id === match.id}
                                onSelect={() => {
                                  setSelectedMatchId(match.id);
                                  setShowMatchDetail(false);
                                }}
                              />
                            ))}
                            {nextMatches ? (
                              <BracketConnectors matches={matches} nextMatches={nextMatches} />
                            ) : null}
                            {!nextMatches && bronzeMatch ? (
                              <>
                                <h4 className="bronze-match-label">3° / 4° posto</h4>
                                <BracketMatch
                                  className="bronze-bracket-match"
                                  match={bronzeMatch}
                                  participantById={participantById}
                                  position={50}
                                  positionOffset={108}
                                  selected={selectedMatch?.id === bronzeMatch.id}
                                  onSelect={() => {
                                    setSelectedMatchId(bronzeMatch.id);
                                    setShowMatchDetail(false);
                                  }}
                                />
                              </>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                    {champion ? (
                      <p className="arena-champion">
                        <TournamentParticipantIdentity participant={champion} />
                        <span className="arena-champion-label">Campione Arena</span>
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : (
                <p className="empty-tournaments">
                  Nessuna fase a eliminazione diretta disponibile.
                </p>
              )}
            </section>
          </div>

          <TournamentPodium result={result} participantById={participantById} onViewQualified={onViewQualified} />

          {result.level !== "chronicles" && (
            <TournamentRewards result={result} participantById={participantById} />
          )}
        </div>
      )}
      {watchingFinal && ownedFinal ? (
        <FinalDuelLayer result={result} onClose={closeFinal} />
      ) : null}
    </div>
  );
}
