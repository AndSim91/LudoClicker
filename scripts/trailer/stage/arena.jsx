import { FinalArena } from "../../../src/features/tournaments/FinalArena";
import { getDuelScript, seededRoll } from "../../../src/features/tournaments/finalDuel";
import {
  applyEvent,
  startView,
  buildTimeline,
} from "../../../src/features/tournaments/finalDuelTimeline";
import { trainingBlade } from "../../../src/features/people/athleteEquipment";
import { profile, known } from "./profiles.js";

export function arena() {
  const profiles = [
    profile("double", "light", "legendary", 5),
    { ...profile("staff", "waves0", "rare", 4), gender: "female" },
  ];
  const [a, b] = profiles.map((p) => trainingBlade(p.uniform, p.rarity, p.id));
  const script = getDuelScript({
    match: {
      id: "final-champions",
      winnerId: "b",
      participantAId: "a",
      participantBId: "b",
      assaults: ["a", "b", "a", "b", "b"],
    },
    a: { id: "waveA", knownFormIds: known("double") },
    b: { id: "waveB", knownFormIds: known("staff") },
  });
  if (
    script.ending.winner !== "b" ||
    script.assaults.at(-1)?.winner !== "b" ||
    profiles[1].branch !== "Staffa" ||
    profiles[0].branch !== "Doppia spada corta"
  )
    throw Error("Finale inattesa: deve vincere il bastone");
  const { events } = buildTimeline(script, {}, seededRoll("champions-waves"));
  let view = startView({}),
    step = 0;
  const render = () => (
    <FinalArena level="champions" view={view} judges={4} sabers={{ a, b }} profiles={profiles} />
  );
  return {
    node: render(),
    check: () => view.score.b > view.score.a && view.history.at(-1) === "b",
    at(ms) {
      const before = step;
      while (step < events.length && events[step].t <= ms) {
        const event = events[step++];
        view = applyEvent(view, { ...event, startedAt: 100000 + event.t });
      }
      if (before !== step) return render();
    },
  };
}
