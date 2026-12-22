import { Icon } from "../../components/common/Icon";
import { SUPERBA_EDITIONS, nextSuperbaEdition, type SuperbaEdition } from "../../content/superbaEditions";
import type { ReptileTournamentResult } from "../../game/types";
import { homeResults, type DayTeams } from "./reptileDay";
import { formatReptileEuros, reptileTeamLabel } from "./reptileUi";

function signed(value: number) {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toLocaleString("it-IT", { useGrouping: true })}`;
}

/** Keep the same account of the edition in the replay and its permanent recap. */
export function ReptileDayRewards({ result }: { result: ReptileTournamentResult }) {
  const { economy } = result;
  const earned = economy.gadgetEarned ?? economy.gadgetGross;
  const balance = Math.round(earned - economy.venueCost);
  const known = economy.gadgetEarned !== undefined;
  return (
    <div className="reptile-payout">
      <div className="reptile-tiles">
        <div><small>Resa</small><strong>{result.resa}</strong></div>
        <div><small>Fama torneo</small><strong>{signed(economy.fameAfter - economy.fameBefore)}</strong></div>
        <div><small>Follower</small><strong>+{economy.followersGained}</strong></div>
        <div><small>{known ? "Dopo l’affitto" : "Saldo di base"}</small><strong>{signed(balance)} €</strong></div>
      </div>
      <p>Banchetto {formatReptileEuros(earned)} · Affitto {formatReptileEuros(economy.venueCost)}
        {!known && " · Eventuali bonus sugli incassi esclusi"}
      </p>
    </div>
  );
}

export function ReptileHomeResults({ result }: { result: ReptileTournamentResult }) {
  const home = homeResults(result);
  const best = home[0];
  if (!best) return <p className="reptile-inline-note">La scuola ha ospitato il torneo senza schierare coppie.</p>;
  return (
    <section className="reptile-home-run" aria-label="Risultati della scuola">
      <span className="reptile-section-kicker">La migliore di casa · {best.place}</span>
      <strong>{reptileTeamLabel(best.team)}</strong>
      <p>{best.bonus > 0 ? `+${best.bonus} Arena e +${best.bonus} Stile a entrambi. ` : ""}
        +1 esperienza per ogni atleta di casa in gara.</p>
      {home.length > 1 && (
        <details>
          <summary>Tutte le coppie di casa ({home.length})</summary>
          <ul>
            {home.map(({ team, place, bonus }) => (
              <li key={team.id}>
                <span>{reptileTeamLabel(team)}<small>{place}</small></span>
                <span>{bonus ? `+${bonus} Arena · +${bonus} Stile` : "Solo esperienza"}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

export function ReptileDayPodium({ result, teams, superba }: {
  result: ReptileTournamentResult;
  teams: DayTeams;
  superba?: SuperbaEdition;
}) {
  const winner = teams.get(result.podiumTeamIds[0])!;
  const next = superba && winner.home && nextSuperbaEdition(superba);
  const final = result.matches.find((match) => match.phase === "final");
  return (
    <>
      <div className="reptile-round-heading">
        <h3>{winner.home ? "La tua scuola vince il torneo!" : `Vince ${winner.schoolName}`}</h3>
        {final && <span>Finale · {Math.max(final.scoreA, final.scoreB)}–{Math.min(final.scoreA, final.scoreB)}</span>}
      </div>
      <div className="reptile-podium-grid">
        <div className="reptile-day-podium">
          {[1, 0, 2].map((place) => {
            const team = teams.get(result.podiumTeamIds[place])!;
            return (
              <div key={team.id} className={team.home ? "is-home" : ""}>
                {place === 0 && <Icon name="trophy" aria-hidden="true" />}
                <b>{reptileTeamLabel(team)}</b>
                <small>{team.home ? "Casa" : team.schoolName}</small>
                <i>{place + 1}</i>
              </div>
            );
          })}
        </div>
        <ReptileHomeResults result={result} />
      </div>
      <ReptileDayRewards result={result} />
      {next && (
        <div className="reptile-inline-note superba-unlock">
          <img width="42" height="42" src={next.logo} alt="" />
          <div>
            <b>Nuovo logo sbloccato · {next.title} {next.year}</b>
            <span>Lo vedrai dalla prossima edizione.{superba === SUPERBA_EDITIONS[0] && " Dai un’occhiata agli Upgrade."}</span>
          </div>
        </div>
      )}
    </>
  );
}
