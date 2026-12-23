import { useState } from "react";
import type { TournamentEstimatedPlacements, TournamentParticipant, TournamentResult } from "../../game/types";
import { participantName } from "./tournamentPresentation";

function StagePoints({ points, estimate }: { points: number; estimate?: TournamentEstimatedPlacements }) {
  return (
    <td>
      {points.toLocaleString("it-IT")}{estimate && " *"}
      {estimate && <small>Arena {estimate.arena}° · Stile {estimate.style}°</small>}
    </td>
  );
}

export function TournamentSeasonScores({ result, participants }: {
  result: TournamentResult;
  participants: ReadonlyMap<string, TournamentParticipant>;
}) {
  const [open, setOpen] = useState(false);
  const qualified = new Map(result.qualifiers.map((q) => [q.participantId, q.source]));
  const invited = new Set(result.podiumInvites?.map((p) => p.id));
  const style = new Map(result.styleRanking.map((id, i) => [id, i]));
  const rows = open ? [...(result.seasonScores ?? [])].sort((a, b) =>
    b.total - a.total || style.get(a.participantId)! - style.get(b.participantId)!,
  ) : [];
  return (
    <details className="season-scores" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Punti stagionali per la Champion’s Arena</summary>
      <p>Passano i vincitori di Arena e Stile. In caso di doppio oro entra anche il secondo in Stile.
        I posti restanti vanno ai totali più alti. A parità prevale il miglior piazzamento in Stile al Nazionale.</p>
      {rows.some((row) => row.placements) && (
        <p>* Piazzamenti simulati per le gare senza storico. Per ogni avversario contano preparazione,
          specialità, esperienza e forma del giorno.</p>
      )}
      {rows.some((row) => row.estimated && !row.placements) && (
        <p>* In questa edizione le tappe senza storico valevano il punteggio mediano dei qualificati ordinari.</p>
      )}
      <div>
        <table aria-label="Punti stagionali dei partecipanti al Nazionale">
          <thead><tr>
            <th>Atleta</th><th>Scolastico</th><th>Accademico</th><th>Nazionale</th><th>Totale</th><th>Accesso</th>
          </tr></thead>
          <tbody>
            {rows.map((row) => {
              const athlete = participants.get(row.participantId);
              const reason = qualified.get(row.participantId);
              return (
                <tr key={row.participantId} className={athlete?.ownedContactId ? "is-owned" : ""}>
                  <th scope="row">{participantName(athlete)}{row.estimated && !row.placements && " *"}</th>
                  <StagePoints points={row.school} estimate={row.placements?.school} />
                  <StagePoints points={row.academy} estimate={row.placements?.academy} />
                  <td>{row.national.toLocaleString("it-IT")}</td>
                  <td><strong>{row.total.toLocaleString("it-IT")}</strong></td>
                  <td>{invited.has(row.participantId) ? "Podio precedente"
                    : reason === "arena" ? "Arena" : reason === "style" ? "Stile" : reason ? "Punti" : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}
