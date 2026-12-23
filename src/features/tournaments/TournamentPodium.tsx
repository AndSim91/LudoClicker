import { useId, useState } from "react";
import { getNextTournamentLevel } from "../../content/tournaments";
import { getCircuitQualification } from "../../game/tournamentQualification";
import type { TournamentParticipant, TournamentPodiumEntry, TournamentResult } from "../../game/types";
import { formatStyleAverage } from "./tournamentPresentation";
import { TournamentParticipantIdentity } from "./TournamentAthleteIdentity";
import { qualificationDestination } from "./tournamentRecap";

function PodiumList({
  title,
  entries,
  participantById,
}: {
  title: string;
  entries: readonly TournamentPodiumEntry[];
  participantById: ReadonlyMap<string, TournamentParticipant>;
}) {
  return (
    <div className="results-podium-list">
      <strong>{title}</strong>
      <div>
        {entries.map((entry) => (
          <span
            key={`${entry.discipline}-${entry.position}`}
            className={participantById.get(entry.participantId)?.ownedContactId ? "is-owned" : ""}
          >
            <b>{entry.position}</b>
            <TournamentParticipantIdentity
              participant={participantById.get(entry.participantId)}
            />
            <small>{entry.discipline === "style" ? formatStyleAverage(entry.score) : "Arena"}</small>
          </span>
        ))}
      </div>
    </div>
  );
}

export function TournamentPodium({ result, participantById, onViewQualified }: {
  result: TournamentResult;
  participantById: ReadonlyMap<string, TournamentParticipant>;
  onViewQualified?: () => void;
}) {
  const [showQualifiers, setShowQualifiers] = useState(false);
  const listId = useId();
  const nextLevel = getNextTournamentLevel(result.level);
  const { qualifiers, qualificationAllocation } = result;
  const schoolCount = getCircuitQualification(result)?.contactIds.length ?? 0;
  return (
    <section
      className="podium-qualification-rail"
      data-tutorial-region="tournament-podium"
      aria-labelledby="podium-qualification-title"
    >
      <h2 id="podium-qualification-title">{nextLevel ? "Podio e qualificazioni" : "Podio"}</h2>
      <div>
        <PodiumList title="Arena" entries={result.arenaPodium} participantById={participantById} />
        <PodiumList title="Stile" entries={result.stylePodium} participantById={participantById} />
        {nextLevel && (
          <div className="result-qualifiers">
            <strong>
              {qualifiers.length} {qualifiers.length === 1 ? "qualificato" : "qualificati"} {qualificationDestination(nextLevel)}
            </strong>
            {qualifiers.length > 0 && (
              <span>{schoolCount === 0 ? "Nessuno" : schoolCount} della tua scuola</span>
            )}
            {qualificationAllocation && (
              <small>
                {qualificationAllocation.slotCount} posti disponibili con{" "}
                {qualificationAllocation.activeMembers} iscritti attivi al momento del torneo
              </small>
            )}
            {qualifiers.length > 0 && (
              <button type="button" onClick={onViewQualified ?? (() => setShowQualifiers(!showQualifiers))}
                aria-expanded={onViewQualified ? undefined : showQualifiers}
                aria-controls={showQualifiers ? listId : undefined}>
                {showQualifiers ? "Nascondi qualificati" : "Vedi qualificati"}
              </button>
            )}
          </div>
        )}
      </div>
      {showQualifiers && (
        <ul className="tournament-qualifier-list" id={listId} aria-label="Atleti qualificati">
          {qualifiers.map((entry) => (
            <li key={entry.participantId}>
              <TournamentParticipantIdentity participant={participantById.get(entry.participantId)} />
              <small>{entry.source === "arena" ? "Arena" : "Stile"} · {entry.rankingPosition}°{entry.repechage && " · Ripescaggio"}</small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
