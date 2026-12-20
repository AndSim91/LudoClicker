import { useGameStateSlices } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";
import { isShortGoalActive } from "../../content/shortGoals";
import { ShortGoalCard } from "../day-panel/ShortGoalCard";

export function PhoneMission({ state: override, onOpenDay, onCompose, onOpenEvents }: {
  state?: GameState;
  onOpenDay: () => void;
  onCompose: () => void;
  onOpenEvents: (view: "events") => void;
}) {
  const state = useGameStateSlices(["shortGoal"], override);
  if (!isShortGoalActive(state)) return null;
  return (
    <section className="phone-mission">
      <ShortGoalCard state={override} />
      <div>
        {state.shortGoal.definitionId === "complete-event"
          ? <button type="button" onClick={() => onOpenEvents("events")}>Scegli evento</button>
          : <button type="button" onClick={onCompose}>Scrivi invito</button>}
        <button type="button" onClick={onOpenDay}>La mia giornata</button>
      </div>
    </section>
  );
}
