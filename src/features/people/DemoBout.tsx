import { useImperativeHandle, useState, type Ref } from "react";
import { BoutPair } from "../arena/BoutPair";
import { boutFrame } from "../arena/boutFrame";
import { applyBoutEvent, startBoutView } from "../arena/boutChoreography";
import { boutProfiles, crossing } from "../arena/boutGeometry";
import { trainingBlade } from "./athleteEquipment";
import { sectorStaff } from "./sectorStaff";
import { ease } from "./sceneMotion";

// La stessa dimostrazione dal vivo al porto e sugli schermi dei Social.
const profiles = sectorStaff.demo;
const sabers = {
  a: trainingBlade(profiles[0].uniform, "common", "chiara"),
  b: trainingBlade(profiles[1].uniform, "common", "martina"),
};
const stage = { left: -5, right: 81 };
// Le due riprese ripetono gli stessi scambi, anche quando si riavvolge il filmato.
const exchanges = {
  a: { attackRoll: Math.random(), parryRoll: Math.random() },
  b: { attackRoll: Math.random(), parryRoll: Math.random() },
};

function exchange(second: boolean, frame: number, live: boolean) {
  const attacker = second ? "b" : "a";
  const defender = second ? "a" : "b";
  const last = live ? 28 : 15;
  const progress = Math.min(frame / last, 1);
  // Al Porto la Forma segue l'atleta quando si invertono i ruoli. Anche la
  // quota iniziale deve coincidere: l'incrocio regola la distanza dei piedi.
  const rolls = live
    ? { attackRoll: exchanges[attacker].attackRoll, parryRoll: exchanges[defender].attackRoll }
    : exchanges[attacker];
  const startHeight = live ? 100 : 94;
  const height = startHeight + ((second ? 100 : 96) - startHeight) * progress;
  const view = applyBoutEvent(startBoutView(), {
    type: "move",
    t: 0,
    ms: 680,
    action: { kind: "cross", attacker, height, ...rolls },
    steps: second ? [2 * progress, -10 * progress] : [9 * progress, -2 * progress],
  });
  if (frame > last) return applyBoutEvent(view, { type: "effect", t: 680, effect: { kind: "clash" } });
  if (frame === last) return view;
  if (live) {
    // All'aperto entrambe le lame ripartono dalla stessa guardia fra un assalto e il successivo.
    const { angles } = crossing(stage, boutProfiles(profiles, view.techniques), view.steps, height);
    const guard = Math.min(1, progress * 1.6);
    const ready = -67;
    const windup = ready - 45 * Math.sin(progress * Math.PI);
    const parry = applyBoutEvent(view, {
      type: "pose", t: progress * 680, side: defender,
      pose: { pose: "attack", angle: ready + (angles[defender] - ready) * guard },
    });
    return applyBoutEvent(parry, {
      type: "pose", t: progress * 680, side: attacker,
      pose: { pose: "attack", angle: windup + (angles[attacker] - windup) * progress },
    });
  }
  const angle = -67 - 9 * Math.sin(progress * Math.PI) + (second ? 35 : 29) * progress;
  return applyBoutEvent(view, { type: "pose", t: progress * 680, side: attacker, pose: { pose: "attack", angle } });
}

// Ogni ripresa ripete le stesse pose. Calcoliamo la geometria solo al primo passaggio.
function sequence(live: boolean) {
  return [false, true].flatMap(second => Array.from({ length: live ? 30 : 17 }, (_, i) => {
    const view = exchange(second, i, live);
    let frame: ReturnType<typeof boutFrame> | undefined;
    return () => ({ view, frame: frame ??= boutFrame(stage, profiles, view) });
  }));
}

const shots = sequence(false);
const liveShots = sequence(true);

function liveFrame(t: number) {
  const lap = t % 3;
  const beat = lap % 1.5;
  const second = lap >= 1.5;
  const offset = second ? 30 : 0;
  if (beat < 0.96) return offset + Math.round(28 * ease(second ? 0.36 : 0.18, 0.96, beat));
  if (beat < 1.12) return offset + 29;
  return offset + Math.round(28 * (1 - ease(1.12, second ? 1.32 : 1.48, beat)));
}

function frameAt(t: number) {
  const lap = t % 2.4;
  const beat = (lap % 1.2) / 1.2;
  const offset = lap >= 1.2 ? 17 : 0;
  if (beat < 0.65) return offset + Math.round(15 * ease(0.08, 0.65, beat));
  if (beat < 0.8) return offset + 16;
  return offset + Math.round(15 * (1 - ease(0.8, 1, beat)));
}

export type ShowFrame = (time: number) => void;

export function DemoBout({ ref, live = false }: { ref: Ref<ShowFrame>; live?: boolean }) {
  const [index, setIndex] = useState(0);
  useImperativeHandle(ref, () => (t) => setIndex(live ? liveFrame(t) : frameAt(t)), [live]);
  const { view, frame } = (live ? liveShots : shots)[index]();
  return (
    <g className="demo-bout">
      <BoutPair demo view={view} frame={frame} stage={stage} profiles={profiles} sabers={sabers} techniqueNames={false} />
    </g>
  );
}
