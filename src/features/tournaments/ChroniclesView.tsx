import { venueArt } from "../arena/venueArt";
import { preload } from "react-dom";
import { GAME_CONFIG } from "../../game/config";
import { useGameStateSlices } from "../../game/GameStateContext";
import { getAvailableChroniclesLegendaryIds } from "../../game/legendaryAvailability";
import type { GameState, TournamentResult } from "../../game/types";
import type { ApplyAppearance } from "../../game/athleteAppearance";
import { ChroniclesGate } from "./ChroniclesGate";
import { ChroniclesKeyIcon } from "./ChroniclesIcons";
import { KEY_HINT } from "./chroniclesPresentation";
import { OpenTeamSelection } from "./OpenTeamSelection";
import { useOpenTeam, type OpenTeamDraft } from "./useOpenTeam";

const teamSize = GAME_CONFIG.chroniclesTeamSize;

export function ChroniclesView({
  state: override,
  selectedIds,
  onSelect,
  previousResult,
  onStartTournament,
  onApplyAppearance,
}: OpenTeamDraft & {
  state?: GameState;
  previousResult?: TournamentResult;
  onApplyAppearance?: ApplyAppearance;
  onStartTournament: (ids: string[]) => void;
}) {
  const state = useGameStateSlices(["contacts", "collaborators", "appearancePurchases", "upgrades", "network", "tournaments"], override);
  const { tournaments } = state;
  const { keys } = tournaments.chronicles;
  const canRecruit = getAvailableChroniclesLegendaryIds(state).length > 0;
  const teamDraft = useOpenTeam(state, { selectedIds, onSelect }, teamSize);
  const { byId, team: selected, activeIds } = teamDraft;
  if (keys && selected.length) {
    preload(venueArt.celestialHall, { as: "image" });
    preload(venueArt.celestialFloor, { as: "image" });
  }
  const previous = [
    ...new Set(
      previousResult?.participants.flatMap(({ ownedContactId }) =>
        ownedContactId && byId.has(ownedContactId) ? [ownedContactId] : [],
      ),
    ),
  ].slice(0, teamSize);

  return (
    <OpenTeamSelection
      tournament="chronicles"
      state={state}
      teamSize={teamSize}
      teamDraft={teamDraft}
      onSelect={onSelect}
      previous={previous}
      onApplyAppearance={onApplyAppearance}
      header={(profiles) => (
        <header className="chronicles-banner">
          <ChroniclesGate team={profiles} />
          <span className="chronicles-key-emblem">
            <ChroniclesKeyIcon />
          </span>
          <div>
            <h2>Chronicles of Ludosport</h2>
            <strong>
              <ChroniclesKeyIcon />
              {keys} {keys === 1 ? "chiave disponibile" : "chiavi disponibili"}
            </strong>
            <p>
              Schiera {teamSize} atleti.{" "}
              {canRecruit ? (
                <>
                  Ogni titolo in <b data-discipline="arena">Arena</b> o <b data-discipline="style">Stile</b> apre una
                  sfida per reclutare un Leggendario.
                </>
              ) : (
                "Puoi ancora vincere i titoli, ma non ci sono altri Leggendari da reclutare."
              )}
            </p>
            <p id="chronicles-key-info">{keys ? "L’avvio costa 1 chiave." : KEY_HINT}</p>
          </div>
        </header>
      )}
      launch={
        <button
          type="button"
          className="primary"
          aria-describedby="chronicles-key-info"
          disabled={!keys || selected.length !== teamSize}
          onClick={() => onStartTournament(activeIds)}
        >
          {keys ? (
            <>
              Avvia le Chronicles{" "}
              <span aria-hidden="true">
                1 <ChroniclesKeyIcon />
              </span>
            </>
          ) : (
            "Serve 1 chiave"
          )}
        </button>
      }
    />
  );
}
