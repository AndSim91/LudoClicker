import { useId, type KeyboardEvent, type Ref } from "react";
import { CTHULHU } from "../../game/cthulhu";
import { getSpendableEuros } from "../../game/debt";
import { useGameSelector, useGameStateSlices } from "../../game/GameStateContext";
import { getReptilePreparationSectors, isReptilePreparationComplete } from "../../game/reptilePreparation";
import { isReptileBarOpen, REPTILE_ROLE_BY_SECTOR, REPTILE_SECTORS } from "../../game/reptileSectors";
import { isSuperbaTournament } from "../../game/reptileUnlock";
import { currentSuperbaEdition } from "../../game/superbaHistory";
import { superbaTheme } from "./superbaTheme";
import type { ChroniclesProgress, GameState } from "../../game/types";
import { OpenTournamentCrest } from "./OpenTournamentCrest";
import { useCthulhuWait } from "./useCthulhuWait";
import "../../styles/open-tournament-tabs.css";

export type OpenTournamentTab = "reptile" | "chronicles" | "cthulhu";

const names = { reptile: "Reptile", superba: "Superba", chronicles: "Chronicles", cthulhu: "Cthulhu" };

function reptileStatus(state: GameState) {
  const { activeEdition, latestRecap } = state.tournaments.reptile;
  if (!activeEdition && latestRecap) return "Edizione conclusa";
  if (activeEdition && isReptilePreparationComplete(activeEdition)) return "Pronto per luglio";

  // A prenotazione avvenuta contano solo le barre ancora aperte di quell’edizione.
  const sectors = activeEdition
    ? REPTILE_SECTORS.filter((sector) => isReptileBarOpen(state, sector))
    : getReptilePreparationSectors(state);
  const missing = sectors.filter((sector) =>
    !state.collaborators.some((person) => person.assignment === REPTILE_ROLE_BY_SECTOR[sector]),
  ).length;
  if (missing) return missing === 1 ? "1 settore scoperto" : `${missing} settori scoperti`;
  return activeEdition ? "In preparazione" : "Da organizzare";
}

function chroniclesStatus({ activeChallenge, keys }: ChroniclesProgress) {
  if (!activeChallenge) {
    if (!keys) return "Nessuna chiave";
    return keys === 1 ? "1 chiave" : `${keys} chiavi`;
  }
  const { hands, playerWins, legendaryWins, queuedDisciplines } = activeChallenge;
  if (hands.length) return `Duello · ${playerWins}–${legendaryWins}`;
  return queuedDisciplines.length ? `${1 + queuedDisciplines.length} sfide` : "1 sfida";
}

function canPayForChallenge(state: GameState) {
  return getSpendableEuros(state) >= CTHULHU.cost;
}

function CthulhuStatus({ state: override }: { state?: GameState }) {
  const state = useGameSelector((game) => game, override, (a, b) =>
    a.finale?.cthulhu === b.finale?.cthulhu &&
    a.school.currentMonth === b.school.currentMonth &&
    a.school.nextFeeAt === b.school.nextFeeAt &&
    canPayForChallenge(a) === canPayForChallenge(b),
  );
  const waiting = useCthulhuWait(state);
  if (waiting > 0) return `Tra ${waiting} ${waiting === 1 ? "mese" : "mesi"}`;
  if (!canPayForChallenge(state)) return `Servono ${CTHULHU.cost} €`;
  const last = state.finale?.cthulhu?.last;
  return last && !last.won ? "Rivincita" : `Sfida · ${CTHULHU.cost} €`;
}

export function OpenTournamentTabs({ ref, state: override, available, active, onSelect }: {
  ref: Ref<HTMLDivElement>;
  state?: GameState;
  available: OpenTournamentTab[];
  active: OpenTournamentTab;
  onSelect: (tab: OpenTournamentTab) => void;
}) {
  const id = useId();
  const state = useGameStateSlices(["network", "tournaments", "collaborators", "unlocks"], override);
  const superba = useGameSelector((game) => isSuperbaTournament(game) ? currentSuperbaEdition(game) : undefined, override);
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const index = available.indexOf(active);
    const count = available.length;
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = (index + count - 1) % count; break;
      case "ArrowRight": next = (index + 1) % count; break;
      case "Home": next = 0; break;
      case "End": next = count - 1; break;
      default: return;
    }
    event.preventDefault();
    event.currentTarget.querySelectorAll("button")[next].focus();
    onSelect(available[next]);
  }
  return (
    <div ref={ref} className="open-tournament-tabs" role="tablist" aria-label="Tornei Open" onKeyDown={navigate}>
      {available.map((tab) => {
        const edition = tab === "reptile" ? superba : undefined;
        const theme = edition ? "superba" : tab;
        const label = `${id}-${tab}`;
        return (
          <button
            key={tab}
            type="button"
            className={`open-tournament-tab is-${theme}`}
            {...superbaTheme(edition)}
            role="tab"
            aria-selected={tab === active}
            aria-labelledby={label}
            aria-describedby={`${label}-status`}
            tabIndex={tab === active ? 0 : -1}
            onClick={() => onSelect(tab)}
          >
            <OpenTournamentCrest theme={edition ?? tab} />
            <span className="open-tab-copy">
              <strong className="game-title" id={label}>{names[theme]}</strong>
              <span id={`${label}-status`}>
                {tab === "reptile" ? reptileStatus(state)
                  : tab === "chronicles" ? chroniclesStatus(state.tournaments.chronicles)
                  : <CthulhuStatus state={override} />}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
