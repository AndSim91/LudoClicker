import { useMemo, useState, type ReactNode, type Ref } from "react";
import { OfficialStatValue } from "../../components/common/OfficialStatValue";
import { TableSortResetButton } from "../../components/common/TableSortResetButton";
import type { Challenger } from "../../game/openRoster";
import { usePersistentTableSort } from "../../shared/usePersistentTableSort";

const ATHLETES_PER_PAGE = 10;

type RosterSort = {
  key: "arena" | "style";
  direction: "ascending" | "descending";
};
const SORT_KEYS = ["arena", "style"] as const;
const DEFAULT_SORT: RosterSort = {
  key: "arena",
  direction: "descending",
};

export function TeamAthlete({
  athlete,
  best,
  portrait,
  compare,
  change,
}: {
  portrait?: ReactNode;
  change?: ReactNode;
  compare?: Compare;
  athlete: Challenger;
  best?: Record<RosterSort["key"], number>;
}) {
  return (
    <>
      <strong className={`rarity-name rarity-${athlete.rarity}`}>
        {portrait}
        {change ?? athlete.name}
      </strong>
      {SORT_KEYS.map((key) => {
        const leader = athlete.visible && best?.[key] === Math.round(athlete[key]);
        return (
          <span key={key} className="chronicles-stat" data-discipline={key}>
            {leader && (
              <span
                className="chronicles-star"
                role="img"
                aria-label={`Miglior valore visibile in ${key === "arena" ? "Arena" : "Stile"}`}
              >
                ✦
              </span>
            )}
            {athlete.visible ? <OfficialStatValue value={athlete[key]} /> : "???"}
            {compare?.(athlete, key)}
          </span>
        );
      })}
    </>
  );
}

type Compare = (candidate: Challenger, field: RosterSort["key"]) => ReactNode;

export function OpenTeamRoster({
  tournament,
  teamSize,
  athletes,
  selectedIds,
  hiddenHint,
  onToggle,
  compare,
  notice,
  rosterRef,
}: {
  tournament: "cthulhu" | "chronicles";
  teamSize: number;
  compare?: Compare;
  notice?: ReactNode;
  rosterRef: Ref<HTMLElement>;
  athletes: Challenger[];
  selectedIds: string[];
  hiddenHint: string;
  onToggle: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [requestedPage, setRequestedPage] = useState(0);
  const { sort, setSort, resetSort, isDefaultSort } = usePersistentTableSort<RosterSort>({
    storageId: `${tournament}-athletes`,
    allowedKeys: SORT_KEYS,
    defaultSort: DEFAULT_SORT,
  });
  const activeSort = sort ?? DEFAULT_SORT;
  const sortedEligible = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("it-IT");
    return athletes
      .filter((athlete) => athlete.name.toLocaleLowerCase("it-IT").includes(term))
      .sort((left, right) => {
        if (left.visible !== right.visible) return left.visible ? -1 : 1;
        const difference = left.visible ? left[activeSort.key] - right[activeSort.key] : 0;
        if (difference) return activeSort.direction === "ascending" ? difference : -difference;
        return left.name.localeCompare(right.name, "it", { sensitivity: "base" });
      });
  }, [activeSort, athletes, query]);
  const pageCount = Math.max(1, Math.ceil(sortedEligible.length / ATHLETES_PER_PAGE));
  const page = Math.min(requestedPage, pageCount - 1);
  const firstAthlete = page * ATHLETES_PER_PAGE;
  const visibleEligible = sortedEligible.slice(firstAthlete, firstAthlete + ATHLETES_PER_PAGE);

  const handleSort = (key: RosterSort["key"]) => {
    setRequestedPage(0);
    setSort((current) =>
      (current ?? DEFAULT_SORT).key === key
        ? {
            key,
            direction: (current ?? DEFAULT_SORT).direction === "ascending" ? "descending" : "ascending",
          }
        : { key, direction: "descending" },
    );
  };
  return (
    <section ref={rosterRef} className="chronicles-available" aria-labelledby="chronicles-available-title">
      <header>
        <h3 id="chronicles-available-title">Atleti disponibili</h3>
        <span>
          {sortedEligible.length} di {athletes.length}
        </span>
      </header>
      {notice}
      <div className="chronicles-sort-controls table-sort-controls">
        <input
          type="search"
          aria-label="Cerca atleta"
          placeholder="Cerca atleta"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setRequestedPage(0);
          }}
        />
        <TableSortResetButton
          disabled={isDefaultSort}
          label={tournament === "chronicles" ? "atleti delle Chronicles" : "atleti di Cthulhu"}
          onReset={() => {
            setRequestedPage(0);
            resetSort();
          }}
        />
      </div>
      <div className="chronicles-roster-head">
        <span>Atleta</span>
        {SORT_KEYS.map((key) => {
          const label = key === "arena" ? "Arena" : "Stile";
          const active = activeSort.key === key;
          return (
            <span
              key={key}
              data-discipline={key}
              role="columnheader"
              aria-sort={active ? activeSort.direction : "none"}
            >
              <button
                type="button"
                className={active ? "is-active" : ""}
                aria-label={`Ordina per ${label}`}
                onClick={() => handleSort(key)}
              >
                {label}
                <i aria-hidden="true">{active ? (activeSort.direction === "ascending" ? "↑" : "↓") : "↕"}</i>
              </button>
            </span>
          );
        })}
      </div>
      <div className="chronicles-roster-list">
        {visibleEligible.map((athlete) => {
          const checked = selectedIds.includes(athlete.id);
          const full = selectedIds.length >= teamSize && !checked;
          return (
            <label key={athlete.id} className={checked ? "is-selected" : full ? "is-disabled" : ""}>
              <input type="checkbox" checked={checked} disabled={full} onChange={() => onToggle(athlete.id)} />
              <TeamAthlete athlete={athlete} compare={compare} />
            </label>
          );
        })}
        {sortedEligible.length === 0 && (
          <p>{athletes.length ? "Nessun atleta trovato." : "Completa la Forma 1 per poter schierare gli atleti."}</p>
        )}
        {visibleEligible.some((athlete) => !athlete.visible) && <p>??? · {hiddenHint}</p>}
      </div>
      {pageCount > 1 ? (
        <nav className="chronicles-pagination list-pagination" aria-label="Pagine atleti disponibili">
          <button type="button" disabled={page === 0} onClick={() => setRequestedPage(page - 1)}>
            Precedente
          </button>
          <span>
            Pagina {page + 1} di {pageCount}
          </span>
          <button type="button" disabled={page === pageCount - 1} onClick={() => setRequestedPage(page + 1)}>
            Successiva
          </button>
        </nav>
      ) : null}
    </section>
  );
}
