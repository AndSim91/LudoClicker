import { useMemo, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { CTHULHU, scoreTeam, type Challenger } from "../../game/cthulhu";
import { formatStat } from "../../shared/formatters";
import { Difference } from "./CthulhuStrength";
import { FRONTS, type Front } from "./cthulhuPresentation";

const pageSize = 8;

export function CthulhuRoster({ athletes, team, replace, cancel, toggle }: {
  athletes: Challenger[];
  team: Challenger[];
  replace?: Challenger;
  cancel: () => void;
  toggle: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"arena" | "style" | "total">("total");
  const [page, setPage] = useState(0);
  const before = replace?.visible ? scoreTeam(team) : undefined;
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("it-IT");
    const rank = (a: Challenger) => !a.visible ? -1 : sort === "total" ? a.arena + a.style : a[sort];
    return athletes.filter((a) => a.name.toLocaleLowerCase("it-IT").includes(term) &&
      (!replace || !team.some((person) => person.id === a.id)))
      .sort((a, b) => rank(b) - rank(a));
  }, [athletes, query, sort, replace, team]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const index = Math.min(page, pages - 1);
  return (
    <section className="abyss-roster" aria-label="Atleti disponibili">
      {replace && <div className="abyss-substitute">
        <span>Al posto di <b>{replace.name}</b><small>Variazione dei totali con il cambio</small></span>
        <button type="button" onClick={cancel}>Annulla</button>
      </div>}
      <div className="abyss-filter">
        <input type="search" aria-label="Cerca atleta" placeholder="Cerca atleta" value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
        <select aria-label="Ordina atleti" value={sort} onChange={(e) => { setSort(e.target.value as typeof sort); setPage(0); }}>
          <option value="total">Arena + Stile</option><option value="arena">Arena</option><option value="style">Stile</option>
        </select>
      </div>
      <div className="abyss-row abyss-head"><span>Atleti · {filtered.length}</span><span>Arena</span><span>Stile</span></div>
      {filtered.slice(index * pageSize, (index + 1) * pageSize).map((person) => {
        const picked = team.some((athlete) => athlete.id === person.id);
        const after = before && person.visible
          ? scoreTeam(team.map((current) => current.id === replace?.id ? person : current)) : undefined;
        return (
          <button type="button" className="abyss-row" key={person.id} aria-pressed={picked}
            disabled={!replace && !picked && team.length >= CTHULHU.teamSize} onClick={() => toggle(person.id)}>
            <span title={person.name}>{person.name}</span>
            {(Object.keys(FRONTS) as Front[]).map((front) => (
              <b key={front}>
                {person.visible ? formatStat(person[front]) : "???"}
                {after && before && <Difference value={after[front]} previous={before[front]} />}
              </b>
            ))}
            <Icon name={picked ? "check" : replace ? "arrowRight" : "plus"} />
          </button>
        );
      })}
      {!filtered.length && <p>{query ? "Nessun atleta trovato." : replace ? "Nessun sostituto disponibile." : "Completa la Forma 1 con i tuoi iscritti per poterli schierare."}</p>}
      {pages > 1 && <div className="abyss-pages">
        <button type="button" disabled={!index} onClick={() => setPage(index - 1)}>Indietro</button>
        <span>{index + 1} / {pages}</span>
        <button type="button" disabled={index >= pages - 1} onClick={() => setPage(index + 1)}>Avanti</button>
      </div>}
      {athletes.some((a) => !a.visible) && <small>Occhio del Maestro rivela i valori nascosti.</small>}
    </section>
  );
}
