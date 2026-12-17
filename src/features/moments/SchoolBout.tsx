import { useEffect, useState, type CSSProperties } from "react";
import {
  STRIKES, addExchanges, applyBoutEvent, disarm, startBoutView,
  type AddBoutEvent, type BoutEvent,
} from "../arena/boutChoreography";
import { TournamentBout } from "../arena/TournamentBout";
import { playBout } from "../arena/playBout";
import { trainingBlade } from "../people/athleteEquipment";
import { NOVICE } from "../people/athleteMotion";
import { PAIR_GAP } from "../people/gymHall";
import { JudgeFigure } from "../people/JudgeFigure";
import { judgeShape } from "../people/judgeShape";
import { useJudgeReading } from "../people/useJudgeReading";

const STAGE = { left: 320 - PAIR_GAP / 2, right: 320 + PAIR_GAP / 2 };
const BLUE = trainingBlade(NOVICE.uniform, "common", "school");
const SABERS = { a: BLUE, b: BLUE };

// Uno o due scambi, poi il Disarmo. Al più tardi il punto arriva a 3,32 s.
// Si chiude con il saluto, senza il recupero della spada della finale completa.
function planBout() {
  const events: BoutEvent[] = [];
  const add: AddBoutEvent = (t, event) => events.push({ t: Math.round(t), ...event });
  const strike = STRIKES[Math.floor(Math.random() * STRIKES.length)];
  const at = addExchanges(add, 600, 1_000, Math.random);
  disarm(add, STAGE, at, { winner: "a", strike });
  const point = events.find((event) => event.type === "point")!.t;
  const kept = events.filter((event) => event.t <= point);
  kept.push(
    { t: point + 900, type: "pose", side: "a", pose: { pose: "guard", body: "win-sky" } },
    { t: point + 900, type: "pose", side: "b", pose: { pose: "guard", body: "lose-head" } },
  );
  return kept.sort((a, b) => a.t - b.t);
}

export function SchoolBout() {
  const [events] = useState(planBout);
  const [view, setView] = useState(startBoutView);
  const reading = useJudgeReading(Number(view.effects.some((effect) => effect.kind === "oh")));
  useEffect(() => playBout(events, event => setView(current => applyBoutEvent(current, event))), [events]);

  return (
    <g className="t1-match">
      {([-1, 1] as const).map((side) => (
        <g key={side} className="t1-judge" style={{ "--side": side } as CSSProperties}>
          <ellipse rx="15" ry="2" fill="#040a16" opacity=".7" />
          <g transform="scale(1.3) translate(0 -150)">
            <JudgeFigure shape={judgeShape("phone", "standing", 0, side === -1 ? 1 : -1, reading)} prefix="gym-judge" reading={reading} />
          </g>
        </g>
      ))}
      <g className="gym-pair is-sparring" transform="translate(320 255) scale(1.7) translate(-320 -150)"
        style={{ "--gym-move": `${view.moveMs}ms` } as CSSProperties}>
        <TournamentBout view={view} stage={STAGE} sabers={SABERS} techniqueNames={false} />
      </g>
    </g>
  );
}
