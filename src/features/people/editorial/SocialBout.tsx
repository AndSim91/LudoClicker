import { useImperativeHandle, useState, type Ref } from "react";
import { BoutPair } from "../../arena/BoutPair";
import { applyBoutEvent, startBoutView } from "../../arena/boutChoreography";
import { trainingBlade } from "../athleteEquipment";
import { athleteProfile, type PairProfiles } from "../athleteMotion";
import { ease } from "./officeMotion";

// Un filmato dimostrativo, con le stesse due atlete su entrambi gli schermi.
const courses = ["form-1", "course-x", "form-2", "course-y", "form-3-long"] as const;
const profiles: PairProfiles = [
  athleteProfile(courses, "chiara"),
  athleteProfile([...courses, "form-4-long", "form-5-long"], "martina"),
];
const sabers = {
  a: trainingBlade(profiles[0].uniform, "common", "chiara"),
  b: trainingBlade(profiles[1].uniform, "common", "martina"),
};
const stage = { left: -5, right: 81 };

function exchange(second: boolean, frame: number) {
  const attacker = second ? "b" : "a";
  const progress = Math.min(frame / 15, 1);
  const height = 94 + (second ? 6 : 2) * progress;
  const view = applyBoutEvent(startBoutView(), {
    type: "move",
    t: 0,
    ms: 680,
    action: { kind: "cross", attacker, height },
    steps: second ? [2 * progress, -10 * progress] : [9 * progress, -2 * progress],
  });
  if (frame === 16) return applyBoutEvent(view, { type: "effect", t: 680, effect: { kind: "clash" } });
  if (frame === 15) return view;
  const angle = -67 - 9 * Math.sin(progress * Math.PI) + (second ? 35 : 29) * progress;
  return applyBoutEvent(view, { type: "pose", t: progress * 680, side: attacker, pose: { pose: "attack", angle } });
}

// Precalcoliamo solo le pose. Il DOM contiene una sola coppia, anche durante il replay.
const shots = [false, true].flatMap((second) => Array.from({ length: 17 }, (_, i) => exchange(second, i)));

function frameAt(t: number) {
  const lap = (t + 1.24) % 2.4;
  const beat = (lap % 1.2) / 1.2;
  const offset = lap >= 1.2 ? 17 : 0;
  if (beat < 0.65) return offset + Math.round(15 * ease(0.08, 0.65, beat));
  if (beat < 0.8) return offset + 16;
  return offset + Math.round(15 * (1 - ease(0.8, 1, beat)));
}

export type ShowFrame = (time: number) => void;

export function SocialBout({ ref }: { ref: Ref<ShowFrame> }) {
  const [index, setIndex] = useState(0);
  useImperativeHandle(ref, () => (t) => setIndex(frameAt(t)), []);
  return <BoutPair view={shots[index]} stage={stage} profiles={profiles} sabers={sabers} techniqueNames={false} />;
}
