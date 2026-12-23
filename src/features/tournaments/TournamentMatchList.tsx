import type { TournamentMatch, TournamentParticipant, TournamentPlayoff } from "../../game/types";
import { formatVote } from "../../shared/formatters";
import { participantName } from "./tournamentPresentation";

const reasons: Record<TournamentPlayoff, string> = {
  group: "Girone",
  seeding: "Teste di serie",
  arena: "Classifica Arena",
  style: "Classifica Stile",
};

interface MatchListProps {
  title: string;
  matches: readonly TournamentMatch[];
  participants: ReadonlyMap<string, TournamentParticipant>;
  onSelect: (match: TournamentMatch) => void;
}

export function TournamentMatchList({ title, matches, participants, onSelect }: MatchListProps) {
  if (!matches.length) return null;
  return (
    <details className="tournament-match-list">
      <summary>{title} ({matches.length})</summary>
      {matches[0].playoff && <p>Gli spareggi assegnano le posizioni senza cambiare punti e medie.</p>}
      <div>
        {matches.map((match) => {
          const a = participantName(participants.get(match.participantAId));
          const b = participantName(participants.get(match.participantBId));
          const style = match.playoff === "style";
          return (
            <button type="button" key={match.id} onClick={() => onSelect(match)}>
              <span>{a}</span>
              <b>{match.arenaScoreA}–{match.arenaScoreB}</b>
              <span>{b}</span>
              <small>
                {match.playoff && `${reasons[match.playoff]} · `}
                {style && `Stile ${formatVote(match.styleScoreA)}–${formatVote(match.styleScoreB)} · `}
                {match.winnerId ? `Vince ${match.winnerId === match.participantAId ? a : b}` : "Pareggio"}
                {match.doubleHits ? ` · Doppi OH ${match.doubleHits}` : ""}
              </small>
            </button>
          );
        })}
      </div>
    </details>
  );
}
