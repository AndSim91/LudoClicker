import { useMemo } from "react";
import type { ReptileMatch, ReptileTeam, ReptileTournamentResult } from "../../game/types";
import { homeResults, involves, spotlightMatch, swissStandings, type DayFrame, type DayTeams } from "./reptileDay";
import { reptileTeamLabel } from "./reptileUi";
import { ReptileBanner } from "./ReptileBanner";

interface RoundProps {
  result: ReptileTournamentResult;
  teams: DayTeams;
}

function Pair({ team, won }: { team: ReptileTeam; won: boolean }) {
  return (
    <div className={won ? "is-winner" : ""}>
      <ReptileBanner team={team} />
      <small>{team.home ? "Casa" : "Ospiti"}</small>
      <b>{reptileTeamLabel(team)}</b>
      <span>{team.schoolName}</span>
    </div>
  );
}

function Scoreboard({ match, teams, caption }: { match: ReptileMatch; teams: DayTeams; caption: string }) {
  const a = teams.get(match.teamAId)!;
  const b = teams.get(match.teamBId)!;
  return (
    <div className="reptile-scoreboard">
      <span className="reptile-section-kicker">{caption}</span>
      <div className="reptile-faceoff">
        <Pair team={a} won={match.winnerId === a.id} />
        <strong className="reptile-score">
          <span className={match.winnerId === a.id ? "is-winner" : ""}>{match.scoreA}</span>
          <i>–</i>
          <span className={match.winnerId === b.id ? "is-winner" : ""}>{match.scoreB}</span>
        </strong>
        <Pair team={b} won={match.winnerId === b.id} />
      </div>
    </div>
  );
}

export function SwissScene({ result, teams, round, homeOnly, onFilter }: RoundProps & {
  round: number;
  homeOnly: boolean;
  onFilter: () => void;
}) {
  const standings = useMemo(() => swissStandings(result, teams, round), [result, teams, round]);
  const home = standings.filter((row) => teams.get(row.teamId)?.home);
  const lead = home[0] ?? standings[0];
  const match = result.matches.find((entry) => entry.phase === "swiss" && entry.round === round && involves(entry, lead.teamId));
  const last = round === result.swissRounds;
  const through = home.filter((row) => row.qualified).length;
  return (
    <>
      <div className="reptile-round-heading">
        <h3>Gironi · turno {round} di {result.swissRounds}</h3>
        <span>{home.length === 0 ? "Le prime 16 passano agli ottavi" : last
          ? `Coppie di casa agli ottavi · ${through} su ${home.length}`
          : `Coppie di casa tra le prime 16 · ${through} su ${home.length}`}</span>
      </div>
      <div className="reptile-round-grid">
        <div className="reptile-featured-match">
          {match && <Scoreboard match={match} teams={teams} caption={home.length ? "La migliore di casa" : "In testa ai gironi"} />}
          <p>
            <b>{reptileTeamLabel(teams.get(lead.teamId))}</b> · {lead.rank}ª {last ? "ai gironi" : "in classifica"}
            {last && (lead.qualified ? " · agli ottavi" : " · eliminata")}
          </p>
        </div>
        <div className="reptile-table-wrap">
          <div className="reptile-table-heading">
            <strong className="game-title">{last ? "Classifica finale" : "Classifica provvisoria"}</strong>
            {home.length > 0 && (
              <button type="button" aria-pressed={homeOnly} onClick={onFilter}>Solo casa</button>
            )}
          </div>
          <ol className="reptile-day-standings" key={String(homeOnly)} aria-label="Classifica dei gironi">
            {(homeOnly ? home : standings).map((row, i, rows) => {
              const team = teams.get(row.teamId)!;
              const cutoff = i > 0 && !row.qualified && rows[i - 1].qualified;
              return (
                <li key={team.id} className={team.home ? "is-home" : ""} data-cutoff={cutoff || undefined} value={row.rank}>
                  <b>{row.rank}</b>
                  <span>{reptileTeamLabel(team)}<small>{team.home ? "Casa" : team.schoolName}</small></span>
                  <strong aria-label={`${row.wins} vittorie, ${row.losses} sconfitte`}>{row.wins}–{row.losses}</strong>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </>
  );
}

function FinalPath({ result, teams, match }: RoundProps & { match: ReptileMatch }) {
  const ids = [match.teamAId, match.teamBId];
  const rounds = [["round16", "Ottavi"], ["quarterfinal", "Quarti"], ["semifinal", "Semifinale"]] as const;
  return (
    <table className="reptile-final-path">
      <caption>Il percorso delle finaliste</caption>
      <thead>
        <tr>
          <th scope="col">Fase</th>
          {ids.map((id) => <th key={id} scope="col">{reptileTeamLabel(teams.get(id))}</th>)}
        </tr>
      </thead>
      <tbody>
        {rounds.map(([phase, label]) => (
          <tr key={phase}>
            <th scope="row">{label}</th>
            {ids.map((id) => {
              const game = result.matches.find((entry) => entry.phase === phase && involves(entry, id));
              if (!game) return <td key={id}>—</td>;
              const first = game.teamAId === id;
              return (
                <td key={id}>
                  <b>{first ? game.scoreA : game.scoreB}–{first ? game.scoreB : game.scoreA}</b>{" "}
                  {reptileTeamLabel(teams.get(first ? game.teamBId : game.teamAId))}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

type FinalFrame = Extract<DayFrame, { section: "Finali" }>;

function matchNote(phase: FinalFrame["phase"], match: ReptileMatch, teams: DayTeams) {
  const winner = teams.get(match.winnerId)!;
  if (phase === "final") return winner.home ? "Il titolo resta a casa!" : "Vince il torneo";
  if (phase === "bronze") return winner.home ? "Bronzo per la tua scuola!" : "Conquista il bronzo";
  return { round16: "Ai quarti", quarterfinal: "In semifinale", semifinal: "In finale" }[phase];
}

export function KnockoutScene({ result, teams, frame }: RoundProps & { frame: FinalFrame }) {
  const matches = result.matches.filter((match) => match.phase === frame.phase);
  const featured = spotlightMatch(matches, teams, result.top16TeamIds);
  const homeWinners = matches.filter((match) => teams.get(match.winnerId)?.home).length;
  const homeMatch = teams.get(featured.teamAId)?.home || teams.get(featured.teamBId)?.home;
  const single = matches.length === 1;
  // Before the medal rounds, an all-away draw means every home result is already known.
  const eliminated = !single && !homeMatch ? homeResults(result)[0] : undefined;
  return (
    <>
      <div className="reptile-round-heading">
        <h3>{frame.title}</h3>
        {eliminated ? <span>La migliore di casa · {reptileTeamLabel(eliminated.team)} · {eliminated.place}</span>
          : !single && homeMatch && <span>Vittorie di casa · {homeWinners}</span>}
      </div>
      <div className={single ? "reptile-medal-match" : "reptile-round-grid"}>
        <div className="reptile-featured-match">
          <Scoreboard
            match={featured}
            teams={teams}
            caption={single ? (frame.phase === "final" ? "Per il titolo" : "Per il terzo posto")
              : homeMatch ? "La tua scuola" : "Sfida in primo piano"}
          />
          <p><b>{reptileTeamLabel(teams.get(featured.winnerId))}</b> · {matchNote(frame.phase, featured, teams)}</p>
        </div>
        {single ? <FinalPath result={result} teams={teams} match={featured} /> : (
          <div className="reptile-table-wrap">
            <div className="reptile-table-heading"><strong className="game-title">Tabellone · {matches.length} sfide</strong></div>
            <ol className="reptile-round-results" aria-label={frame.title}>
              {matches.map((match) => (
                <li key={match.id}>
                  {[match.teamAId, match.teamBId].map((id, side) => (
                    <span key={id} className={match.winnerId === id ? "is-winner" : ""}>
                      {side === 1 && <b>{match.scoreB}</b>}
                      <span>{reptileTeamLabel(teams.get(id))}{teams.get(id)?.home && <small>Casa</small>}</span>
                      {side === 0 && <b>{match.scoreA}</b>}
                    </span>
                  ))}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </>
  );
}
