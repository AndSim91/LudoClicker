import { useMemo, useState } from "react";
import { CTHULHU, getChallengers, monthsUntilChallenge, scoreTeam, type Challenger } from "../../game/cthulhu";
import { getSpendableEuros } from "../../game/debt";
import { useGameStateSlices } from "../../game/GameStateContext";
import { useGameTime } from "../../game/GameTimeContext";
import type { GameState } from "../../game/types";
import { formatBattleScore, getOmen } from "./cthulhuPresentation";
import { CthulhuArt } from "./CthulhuArt";

const pageSize = 8;
const { cost, teamSize, months } = CTHULHU;

function Front({ label, value, visible }: { label: string; value: number; visible: boolean }) {
  const omen = getOmen(value);
  return (
    <div className="abyss-front">
      <span>{label}</span>
      <b>{visible ? formatBattleScore(value) : "???"} <small>contro <strong>?????</strong></small></b>
      <div className="abyss-current" aria-hidden="true">
        {visible && value > 0 && <i style={{ left: `${omen.position}%` }} />}
      </div>
      <small>{!visible ? "Valore nascosto" : value ? omen.label : "Il mare tace"}</small>
    </div>
  );
}

function Roster({ athletes, team, toggle }: {
  athletes: Challenger[];
  team: Challenger[];
  toggle: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"arena" | "style" | "total">("total");
  const [page, setPage] = useState(0);
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("it-IT");
    const rank = (a: Challenger) => !a.visible ? -1 : sort === "total" ? a.arena + a.style : a[sort];
    return athletes.filter((a) => a.name.toLocaleLowerCase("it-IT").includes(term))
      .sort((a, b) => rank(b) - rank(a));
  }, [athletes, query, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const index = Math.min(page, pages - 1);
  return (
    <section className="abyss-roster" aria-label="Atleti disponibili">
      <div className="abyss-filter">
        <input type="search" aria-label="Cerca atleta" placeholder="Cerca atleta" value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
        <select aria-label="Ordina atleti" value={sort} onChange={(e) => { setSort(e.target.value as typeof sort); setPage(0); }}>
          <option value="total">Arena + Stile</option><option value="arena">Arena</option><option value="style">Stile</option>
        </select>
      </div>
      <div className="abyss-row abyss-head"><span>Atleta · {athletes.length}</span><span>Arena</span><span>Stile</span></div>
      {filtered.slice(index * pageSize, (index + 1) * pageSize).map((person) => {
        const picked = team.some((athlete) => athlete.id === person.id);
        return (
          <button type="button" className="abyss-row" key={person.id} aria-pressed={picked}
            disabled={!picked && team.length >= teamSize} onClick={() => toggle(person.id)}>
            <span>{person.name}</span>
            <b>{person.visible ? formatBattleScore(person.arena) : "???"}</b>
            <b>{person.visible ? formatBattleScore(person.style) : "???"}</b>
            <i aria-hidden="true">{picked ? "✓" : "+"}</i>
          </button>
        );
      })}
      {!filtered.length && <p>{query ? "Nessun atleta trovato." : "Completa la Forma 1 con i tuoi iscritti per poterli schierare."}</p>}
      {pages > 1 && <div className="abyss-pages">
        <button type="button" disabled={!index} onClick={() => setPage(index - 1)}>Indietro</button>
        <span>{index + 1} / {pages}</span>
        <button type="button" disabled={index >= pages - 1} onClick={() => setPage(index + 1)}>Avanti</button>
      </div>}
      {athletes.some((a) => !a.visible) && <small>Occhio del Maestro rivela i valori nascosti.</small>}
    </section>
  );
}

export function CthulhuView({ state: override, onChallenge }: {
  state?: GameState;
  onChallenge?: (ids: string[]) => void;
}) {
  const state = useGameStateSlices(["contacts", "collaborators", "upgrades", "network", "school", "debt", "finale"], override);
  const { contacts, collaborators, upgrades, network } = state;
  const athletes = useMemo(() => getChallengers({ contacts, collaborators, upgrades, network }),
    [contacts, collaborators, upgrades, network]);
  const [ids, setIds] = useState<string[]>([]);
  const team = ids.flatMap((id) => athletes.find((athlete) => athlete.id === id) ?? []);
  const toggle = (id: string) => {
    const active = team.map((person) => person.id);
    setIds(active.includes(id) ? active.filter((selected) => selected !== id) : [...active, id].slice(0, teamSize));
  };
  const last = state.finale?.cthulhu;
  const now = useGameTime(Boolean(last && last.retryAtMonth > state.school.currentMonth), 500);
  const remaining = monthsUntilChallenge(state, now);
  const waiting = Math.ceil(remaining - 1e-9);
  const scoreNow = scoreTeam(team);
  const visible = team.length === teamSize || team.every((person) => person.visible);
  const blocked = waiting > 0 ? `Riprova tra ${waiting} ${waiting === 1 ? "mese" : "mesi"}`
    : team.length < teamSize ? `Seleziona ${teamSize} atleti`
    : getSpendableEuros(state) < cost ? `Servono ${cost} € disponibili` : undefined;
  return (
    <section className="abyss" aria-labelledby="abyss-title">
      <div className="abyss-hero">
        <CthulhuArt mode="idle" />
        <div className="abyss-copy">
          <small>R’lyeh · Torneo segreto</small>
          <h2 id="abyss-title">Cthulhu</h2>
          <p>La costellazione si è chiusa. Il Grande Antico ha aperto gli occhi.</p>
          <p>Schiera sei atleti. Per respingere il Grande Antico, la squadra deve vincere sia in Arena sia in Stile.</p>
          <p className="abyss-hint">Più il segno si avvicina al verde, più la squadra è forte. Gli assalti e i voti dei giudici possono ancora cambiare l’esito.</p>
        </div>
      </div>
      <div className="abyss-columns">
        <Roster athletes={athletes} team={team} toggle={toggle} />
        <section className="abyss-team" aria-label="Squadra">
          <h3>I sei dell’Ordine <span>{team.length}/{teamSize}</span></h3>
          <div className="abyss-slots">
            {Array.from({ length: teamSize }, (_, index) => {
              const person = team[index];
              return person ? (
                <button key={person.id} type="button" onClick={() => toggle(person.id)} aria-label={`Rimuovi ${person.name}`}>
                  <span>{person.name}</span> ×
                </button>
              ) : <span key={index}>0{index + 1} · Posto libero</span>;
            })}
          </div>
          <div className="abyss-fronts" aria-live="polite">
            <Front label="Arena" value={scoreNow.arena} visible={visible} />
            <Front label="Stile" value={scoreNow.style} visible={visible} />
          </div>
          <p className="abyss-warning">Se perdi si rompono tutte le lame della scuola. Ogni tentativo costa {cost} €. Tra due sfide devono passare {months} mesi di gioco.</p>
          <button className="abyss-launch" type="button" disabled={!!blocked || !onChallenge}
            onClick={() => onChallenge?.(team.map((person) => person.id))}>
            {blocked ?? `Sfida Cthulhu · ${cost} €`}
          </button>
          {last && <p className="abyss-history">Sfide {last.attempts} · Vittorie {last.wins}<br />
            {last.last.won ? "Vittoria" : "Sconfitta"} · Arena {formatBattleScore(last.last.arena)} · Stile {formatBattleScore(last.last.style)}
          </p>}
        </section>
      </div>
    </section>
  );
}
