import { ChevronDown, Swords } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { TOURNAMENT_DEFINITIONS, getNextTournamentLevel } from "../../content/tournaments";
import type { TournamentResult } from "../../game/types";
import { formatCurrency } from "../../shared/formatters";
import { TournamentParticipantIdentity } from "./TournamentAthleteIdentity";
import { stageName } from "./tournamentSeason";
import { formatStyleAverage, participantName } from "./tournamentPresentation";
import { noTournamentRewardText, qualificationDestination, summarizeTournament, type OwnedBest } from "./tournamentRecap";

const MAX_QUALIFIER_PILLS = 4;

export function TournamentRecapPanel({
  result,
  expanded,
  onToggleRecap,
  resultsId,
  onToggleResults,
}: {
  result: TournamentResult;
  expanded: boolean;
  onToggleRecap: () => void;
  resultsId?: string;
  onToggleResults: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (expanded) panel.current?.scrollIntoView?.({ block: "nearest" });
  }, [expanded]);
  const summary = useMemo(() => summarizeTournament(result), [result]);
  const byId = useMemo(() => new Map(
    [...(result.podiumInvites ?? []), ...result.participants].map((p) => [p.id, p]),
  ), [result]);
  const definition = TOURNAMENT_DEFINITIONS[result.level];
  const team = summary.ownedCount === 0
    ? "Nessun nostro atleta in gara"
    : summary.allOwned
      ? `${summary.ownedCount} atleti, tutti della scuola`
      : [
          `${summary.ownedCount} in gara`,
          result.groupStandings.length > 0 ? `${summary.pastGroups} oltre i gironi` : "",
          `${summary.onPodium} sul podio`,
        ].filter(Boolean).join(" · ");
  const extraQualifiers = summary.ownedQualifierIds.length - MAX_QUALIFIER_PILLS;
  const winner = (discipline: string, id: string | undefined) => (
    <div>
      <dt>Oro {discipline}</dt>
      <dd><TournamentParticipantIdentity participant={id ? byId.get(id) : undefined} /></dd>
    </div>
  );
  const best = (title: string, entry: OwnedBest | undefined) => (
    <div>
      <span>{title}</span>
      <strong className={entry?.podium ? "is-podium" : ""}>{entry?.label ?? "—"}</strong>
      <small>
        {entry ? participantName(byId.get(entry.participantId)) : "Nessun nostro atleta"}
        {entry?.styleScore !== undefined ? ` · ${formatStyleAverage(entry.styleScore)}` : ""}
      </small>
    </div>
  );
  return (
    <section ref={panel} className="tournament-recap" aria-label={definition.label}>
      <div className="recap-bar">
        <button type="button" className="recap-toggle" aria-expanded={expanded}
          aria-label={`Resoconto completo · ${definition.label}`} onClick={onToggleRecap}>
          <Swords aria-hidden="true" />
          <strong>{stageName(result.level)}</strong>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
        <span>{summary.ownedCount} in gara</span>
        <span>Arena · <strong>{summary.arena?.label ?? "—"}</strong></span>
        <span>Stile · <strong>{summary.style?.label ?? "—"}</strong></span>
        <button type="button" className="recap-open" onClick={onToggleResults}
          aria-expanded={Boolean(resultsId)} aria-controls={resultsId}>
          {resultsId ? "Chiudi risultati" : "Apri risultati"}
        </button>
      </div>
      {expanded && (
        <>
          <header>
            <h3>{definition.label}</h3>
            <span>Stagione {result.season} · {result.participants.length} partecipanti</span>
          </header>
          <div className="tournament-recap-best">
            {best("I nostri · Arena", summary.arena)}
            {best("I nostri · Stile", summary.style)}
          </div>
          <dl className="tournament-recap-facts">
            <div><dt>Squadra</dt><dd>{team}</dd></div>
            {summary.arenaWinnerId && summary.arenaWinnerId === summary.styleWinnerId
              ? winner("Arena e Stile", summary.arenaWinnerId)
              : <>{winner("Arena", summary.arenaWinnerId)}{winner("Stile", summary.styleWinnerId)}</>}
            {summary.hasNextLevel ? (
              <div>
                <dt>Qualificati</dt>
                <dd>
                  <span>{summary.ownedQualifierIds.length} {qualificationDestination(getNextTournamentLevel(result.level))}</span>
                  {summary.ownedQualifierIds.length > 0 ? (
                    <span className="tournament-recap-pills">
                      {summary.ownedQualifierIds.slice(0, MAX_QUALIFIER_PILLS).map((id) => (
                        <i key={id}>{participantName(byId.get(id))}</i>
                      ))}
                      {extraQualifiers > 0 ? <i>+{extraQualifiers}</i> : null}
                    </span>
                  ) : null}
                </dd>
              </div>
            ) : null}
            <div>
              <dt>Premi</dt>
              <dd>
                {summary.euros > 0 || summary.followers > 0
                  ? [summary.euros > 0 ? `+${formatCurrency(summary.euros)}` : "", summary.followers > 0 ? `+${summary.followers} follower` : ""]
                      .filter(Boolean).join(" · ")
                  : noTournamentRewardText(result.level)}
              </dd>
            </div>
          </dl>
        </>
      )}
    </section>
  );
}
