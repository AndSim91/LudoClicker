import { useId, useState } from "react";
import { getNextTournamentLevel } from "../../content/tournaments";
import { getCircuitQualification } from "../../game/tournamentQualification";
import type { TournamentParticipant, TournamentPodiumEntry, TournamentQualifier, TournamentResult } from "../../game/types";
import { TournamentSeasonScores } from "./TournamentSeasonScores";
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

function qualificationReason(entry: TournamentQualifier, result: TournamentResult) {
  if ("arenaPosition" in entry) {
    if (entry.source === "combined") {
      return `Arena ${entry.arenaPosition}° + Stile ${entry.stylePosition}° = ${entry.arenaPosition + entry.stylePosition}`;
    }
    const points = result.seasonScores?.find((row) => row.participantId === entry.participantId)?.total;
    return points === undefined ? "Punti stagionali" : `${points.toLocaleString("it-IT")} punti stagionali`;
  }
  if (entry.source === "style" && entry.rankingPosition === 2 && result.arenaRanking[0] === result.styleRanking[0]) {
    return "2° in Stile · Doppio oro";
  }
  return `${entry.source === "arena" ? "Arena" : "Stile"} · ${entry.rankingPosition}°${entry.repechage ? " · Ripescaggio" : ""}`;
}

export function TournamentPodium({ result, participantById, onViewQualified }: {
  result: TournamentResult;
  participantById: ReadonlyMap<string, TournamentParticipant>;
  onViewQualified?: () => void;
}) {
  const [showQualifiers, setShowQualifiers] = useState(false);
  const listId = useId();
  const nextLevel = getNextTournamentLevel(result.level);
  const { qualifiers, qualificationAllocation, podiumInvites = [] } = result;
  const count = qualifiers.length + podiumInvites.length;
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
              {count} {count === 1 ? "qualificato" : "qualificati"} {qualificationDestination(nextLevel)}
            </strong>
            {count > 0 && (
              <span>{schoolCount === 0 ? "Nessuno" : schoolCount} della tua scuola</span>
            )}
            {qualificationAllocation && (
              <small>
                {qualificationAllocation.slotCount} posti ordinari con{" "}
                {qualificationAllocation.activeMembers} iscritti attivi al momento del torneo
              </small>
            )}
            {podiumInvites.length > 0 && (
              <span>+{podiumInvites.length} {podiumInvites.length === 1 ? "invito" : "inviti"} per i podi dell’anno scorso</span>
            )}
            {count > 0 && (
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
          {podiumInvites.map((athlete) => (
            <li key={athlete.id}>
              <TournamentParticipantIdentity participant={athlete} />
              <small>Invito personale · Podio della stagione {result.season - 1}</small>
            </li>
          ))}
          {qualifiers.map((entry) => (
            <li key={entry.participantId}>
              <TournamentParticipantIdentity participant={participantById.get(entry.participantId)} />
              <small>{qualificationReason(entry, result)}</small>
            </li>
          ))}
        </ul>
      )}
      {result.seasonScores && <TournamentSeasonScores result={result} participants={participantById} />}
    </section>
  );
}
