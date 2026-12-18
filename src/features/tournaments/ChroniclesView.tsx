import { venueArt } from "../arena/venueArt";
import type { ApplyAppearance } from "../../game/athleteAppearance";
import { getContactsById, getCollaboratorsByContactId } from "../../game/runtimeIndexes";
import { MemberPortrait } from "../people/MemberPortrait";
import { memberProfile } from "../people/memberProfile";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { preload } from "react-dom";
import { OfficialStatValue } from "../../components/common/OfficialStatValue";
import { TableSortResetButton } from "../../components/common/TableSortResetButton";
import { getOfficialStatsVisibilityTier } from "../../content/upgrades";
import { getHiddenStatsHint } from "../../game/athleteStats";
import { GAME_CONFIG } from "../../game/config";
import { useGameStateSlices } from "../../game/GameStateContext";
import { getAvailableChroniclesLegendaryIds } from "../../game/legendaryAvailability";
import type { Challenger } from "../../game/openRoster";
import type { GameState, TournamentResult } from "../../game/types";
import { usePersistentTableSort } from "../../shared/usePersistentTableSort";
import { ChroniclesGate } from "./ChroniclesGate";
import { ChroniclesKeyIcon } from "./ChroniclesIcons";
import { KEY_HINT } from "./chroniclesPresentation";
import { useOpenTeam, type OpenTeamDraft } from "./useOpenTeam";

const teamSize = GAME_CONFIG.chroniclesTeamSize;
const CHRONICLES_ATHLETES_PER_PAGE = 10;

type ChroniclesSort = {
  key: "arena" | "style";
  direction: "ascending" | "descending";
};
const CHRONICLES_SORT_KEYS = ["arena", "style"] as const;
const CHRONICLES_DEFAULT_SORT: ChroniclesSort = {
  key: "arena",
  direction: "descending",
};

function Athlete({ athlete, best, portrait }: {
  portrait?: ReactNode;
  athlete: Challenger;
  best?: Record<ChroniclesSort["key"], number>;
}) {
  return (
    <>
      <strong className={`rarity-name rarity-${athlete.rarity}`}>{portrait}{athlete.name}</strong>
      {CHRONICLES_SORT_KEYS.map((key) => {
        const leader = athlete.visible && best?.[key] === Math.round(athlete[key]);
        return (
          <span key={key} className="chronicles-stat" data-discipline={key}>
            {leader && (
              <span className="chronicles-star" role="img"
                aria-label={`Miglior valore visibile in ${key === "arena" ? "Arena" : "Stile"}`}>✦</span>
            )}
            {athlete.visible ? <OfficialStatValue value={athlete[key]} /> : "???"}
          </span>
        );
      })}
    </>
  );
}

function ChroniclesRoster({ athletes, selectedIds, hiddenHint, onToggle }: {
  athletes: Challenger[];
  selectedIds: string[];
  hiddenHint: string;
  onToggle: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [requestedPage, setRequestedPage] = useState(0);
  const {
    sort,
    setSort,
    resetSort,
    isDefaultSort,
  } = usePersistentTableSort<ChroniclesSort>({
    storageId: "chronicles-athletes",
    allowedKeys: CHRONICLES_SORT_KEYS,
    defaultSort: CHRONICLES_DEFAULT_SORT,
  });
  const activeSort = sort ?? CHRONICLES_DEFAULT_SORT;
  const sortedEligible = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("it-IT");
    return athletes.filter((athlete) => athlete.name.toLocaleLowerCase("it-IT").includes(term))
      .sort((left, right) => {
        if (left.visible !== right.visible) return left.visible ? -1 : 1;
        const difference = left.visible ? left[activeSort.key] - right[activeSort.key] : 0;
        if (difference) return activeSort.direction === "ascending" ? difference : -difference;
        return left.name.localeCompare(right.name, "it", { sensitivity: "base" });
      });
  }, [activeSort, athletes, query]);
  const pageCount = Math.max(1, Math.ceil(sortedEligible.length / CHRONICLES_ATHLETES_PER_PAGE));
  const page = Math.min(requestedPage, pageCount - 1);
  const firstAthlete = page * CHRONICLES_ATHLETES_PER_PAGE;
  const visibleEligible = sortedEligible.slice(
    firstAthlete,
    firstAthlete + CHRONICLES_ATHLETES_PER_PAGE,
  );

  const handleSort = (key: ChroniclesSort["key"]) => {
    setRequestedPage(0);
    setSort((current) =>
      (current ?? CHRONICLES_DEFAULT_SORT).key === key
        ? {
            key,
            direction: (current ?? CHRONICLES_DEFAULT_SORT).direction === "ascending"
              ? "descending"
              : "ascending",
          }
        : { key, direction: "descending" },
    );
  };
  return (
    <section className="chronicles-available" aria-labelledby="chronicles-available-title">
      <header>
        <h3 id="chronicles-available-title">Atleti disponibili</h3>
        <span>{sortedEligible.length} di {athletes.length}</span>
      </header>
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
          label="atleti delle Chronicles"
          onReset={() => { setRequestedPage(0); resetSort(); }}
        />
      </div>
      <div className="chronicles-roster-head">
        <span>Atleta</span>
        {CHRONICLES_SORT_KEYS.map((key) => {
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
                <i aria-hidden="true">
                  {active ? (activeSort.direction === "ascending" ? "↑" : "↓") : "↕"}
                </i>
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
              <input
                type="checkbox"
                checked={checked}
                disabled={full}
                onChange={() => onToggle(athlete.id)}
              />
              <Athlete athlete={athlete} />
            </label>
          );
        })}
        {sortedEligible.length === 0 && (
          <p>{athletes.length ? "Nessun atleta trovato." : "Completa la Forma 1 per poter schierare gli atleti."}</p>
        )}
        {visibleEligible.some((athlete) => !athlete.visible) && <p>??? · {hiddenHint}</p>}
      </div>
      {pageCount > 1 ? (
        <nav
          className="chronicles-pagination list-pagination"
          aria-label="Pagine atleti disponibili"
        >
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setRequestedPage(page - 1)}
          >
            Precedente
          </button>
          <span>
            Pagina {page + 1} di {pageCount}
          </span>
          <button
            type="button"
            disabled={page === pageCount - 1}
            onClick={() => setRequestedPage(page + 1)}
          >
            Successiva
          </button>
        </nav>
      ) : null}
    </section>
  );
}

export function ChroniclesView({
  state: override, selectedIds, onSelect, previousResult, onStartTournament, onApplyAppearance,
}: OpenTeamDraft & {
  state?: GameState;
  previousResult?: TournamentResult;
  onApplyAppearance?: ApplyAppearance;
  onStartTournament: (ids: string[]) => void;
}) {
  const state = useGameStateSlices(
    ["contacts", "collaborators", "upgrades", "network", "tournaments"], override,
  );
  const { upgrades, tournaments } = state;
  const { keys } = tournaments.chronicles;
  const canRecruit = getAvailableChroniclesLegendaryIds(state).length > 0;
  const { athletes, byId, team: selected, activeIds, toggle } = useOpenTeam(
    state, { selectedIds, onSelect }, teamSize,
  );
  const contacts = getContactsById(state.contacts);
  const staff = getCollaboratorsByContactId(state.collaborators);
  const lineup = selected.map(athlete => {
    const contact = contacts.get(athlete.id)!;
    const student = staff.get(athlete.id) ?? contact;
    return { athlete, contact, student, profile: memberProfile(contact, student) };
  });
  if (keys && selected.length) {
    preload(venueArt.celestialHall, { as: "image" });
    preload(venueArt.celestialFloor, { as: "image" });
  }
  const previous = [...new Set(previousResult?.participants.flatMap(({ ownedContactId }) =>
    ownedContactId && byId.has(ownedContactId) ? [ownedContactId] : []
  ))].slice(0, teamSize);
  const teamRef = useRef<HTMLElement>(null);
  const known = selected.filter((person) => person.visible);
  const best = known.length > 1 ? {
    arena: Math.round(Math.max(...known.map((person) => person.arena))),
    style: Math.round(Math.max(...known.map((person) => person.style))),
  } : undefined;

  return (
    <div className="chronicles-lobby">
      <header className="chronicles-banner">
        <ChroniclesGate team={lineup.map(slot => slot.profile)} />
        <span className="chronicles-key-emblem"><ChroniclesKeyIcon /></span>
        <div>
          <h2>Chronicles of Ludosport</h2>
          <strong><ChroniclesKeyIcon />{keys} {keys === 1 ? "chiave disponibile" : "chiavi disponibili"}</strong>
          <p>
            Schiera {teamSize} atleti. {canRecruit ? (
              <>Ogni titolo in <b data-discipline="arena">Arena</b> o <b data-discipline="style">Stile</b> apre una sfida per reclutare un Leggendario.</>
            ) : "Puoi ancora vincere i titoli, ma non ci sono altri Leggendari da reclutare."}
          </p>
          <p id="chronicles-key-info">{keys ? "L’avvio costa 1 chiave." : KEY_HINT}</p>
        </div>
      </header>
      <div className="chronicles-selection">
        <ChroniclesRoster
          athletes={athletes}
          selectedIds={activeIds}
          hiddenHint={getHiddenStatsHint(getOfficialStatsVisibilityTier(upgrades))}
          onToggle={toggle}
        />
        <section className="chronicles-selected" ref={teamRef} aria-labelledby="chronicles-selected-title">
          <header>
            <h3 id="chronicles-selected-title">Squadra selezionata</h3>
            <button type="button" disabled={!selected.length} onClick={() => onSelect([])}>Svuota</button>
          </header>
          {previous.length > 0 && (
            <button
              type="button"
              className="chronicles-recall"
              disabled={previous.length === selected.length && previous.every((id) => activeIds.includes(id))}
              onClick={() => onSelect(previous)}
            >
              Richiama ultima squadra{previous.length < teamSize ? ` (${previous.length} su ${teamSize} disponibili)` : ""}
            </button>
          )}
          <div className="chronicles-selected-head">
            <span>Atleta</span><span data-discipline="arena">Arena</span><span data-discipline="style">Stile</span>
          </div>
          <ol>
            {lineup.map(({ athlete: person, contact, student }) => (
              <li key={person.id}>
                <Athlete athlete={person} best={best}
                  portrait={<MemberPortrait contact={contact} student={student} onApply={onApplyAppearance} />} />
                <button type="button" aria-label={`Rimuovi ${person.name}`} onClick={() => toggle(person.id)}>×</button>
              </li>
            ))}
            {Array.from({ length: teamSize - selected.length }, (_, index) => (
              <li className="chronicles-vacancy" key={index} aria-hidden="true">
                <span>Posto {selected.length + index + 1}</span>
              </li>
            ))}
          </ol>
          {best ? (
            <p><span aria-hidden="true">✦</span> Miglior valore {known.length < selected.length ? "visibile " : ""}della squadra per disciplina</p>
          ) : !selected.length && (
            <p>Seleziona un atleta per aggiungerlo. Tocca Arena o Stile per ordinare la lista.</p>
          )}
        </section>
        <div className="chronicles-launch">
          <button type="button" className="chronicles-review" onClick={() => teamRef.current?.scrollIntoView?.({ block: "start" })}>
            Squadra <strong aria-live="polite">{selected.length} / {teamSize}</strong>
          </button>
          <button
            type="button"
            className="primary"
            aria-describedby="chronicles-key-info"
            disabled={!keys || selected.length !== teamSize}
            onClick={() => onStartTournament(activeIds)}
          >
            {keys ? (
              <>Avvia le Chronicles <span aria-hidden="true">1 <ChroniclesKeyIcon /></span></>
            ) : "Serve 1 chiave"}
          </button>
        </div>
      </div>
    </div>
  );
}
