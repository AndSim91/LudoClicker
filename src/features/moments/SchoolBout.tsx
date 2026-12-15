import { useEffect, useState, type ComponentProps, type CSSProperties } from "react";
import {
  STRIKES, addExchanges, applyBoutEvent, disarm, startBoutView,
  type AddBoutEvent, type BoutEvent,
} from "../arena/boutChoreography";
import { BoutPair } from "../arena/BoutPair";
import type { Fighter } from "../people/GymPair";
import { athletePose } from "../people/athleteShape";
import { SchoolSprite } from "./SchoolSprite";

const STAGE = { left: 278, right: 362 };
const SABERS = { a: "#ffb521", b: "#20acff" };

// Uno o due scambi, poi il Disarmo. Al più tardi il punto arriva a 3,32 s.
// Si chiude con il saluto, senza il recupero della spada della finale completa.
function planBout() {
  const events: BoutEvent[] = [];
  const add: AddBoutEvent = (t, event) => events.push({ t: Math.round(t), ...event });
  const strike = STRIKES[Math.floor(Math.random() * STRIKES.length)];
  const at = addExchanges(add, STAGE, 600, 1_000, Math.random);
  disarm(add, STAGE, at, { winner: "a", strike });
  const point = events.find((event) => event.type === "point")!.t;
  const kept = events.filter((event) => event.t <= point);
  kept.push(
    { t: point + 900, type: "pose", side: "a", pose: { pose: "guard", body: "win-sky" } },
    { t: point + 900, type: "pose", side: "b", pose: { pose: "guard", body: "lose-head" } },
  );
  return kept.sort((a, b) => a.t - b.t);
}

function SchoolFighter({ x, facing, pose = "attack", saber, tip, declare, unarmed, body }: ComponentProps<typeof Fighter>) {
  const [hand, y, tx, ty] = athletePose(x, facing, pose).blade!;
  // Le due pose dell'oro hanno la stessa presa, anche quando il piede arretra.
  const forward = tip && tip.x > hand + 9 && tip.y > 103;
  const end = tip ?? { x: tx, y: ty };
  const stance = body === "win-sky" ? " is-cheer" : body ? " is-sad" : "";
  return (
    <g transform={`translate(${x} 0)`}>
      <ellipse cy="150" rx="26" ry="3" fill="#060911" opacity=".72" />
      <g className={`gym-fighter${stance}`}>
        {body === "win-sky" ? <SchoolSprite part="first" x={-29} y={65} width={58} height={85} />
          : body ? <SchoolSprite part="bow" x={-20} y={92} width={39} height={58} />
          : declare ? <SchoolSprite part="handUp" x={-17} y={85} width={34} height={65} />
          : facing === -1 ? <SchoolSprite part="blue" x={-20} y={90} width={47} height={60} />
          : forward ? <SchoolSprite part="lunge" x={-39} y={94} width={58.6} height={56} />
          : <SchoolSprite part="gold" x={-26.5} y={90} width={47} height={60} />}
        {!unarmed && !body && (
          <g transform={`translate(${hand - x} ${y})`} color={saber}>
            <line className="gym-saber" x2={end.x - hand} y2={end.y - y} />
            <line stroke="#fffde9" strokeWidth="1.7" strokeLinecap="round" x2={end.x - hand} y2={end.y - y} />
          </g>
        )}
      </g>
    </g>
  );
}

export function SchoolBout() {
  const [events] = useState(planBout);
  const [view, setView] = useState(startBoutView);
  useEffect(() => {
    const timers = events.map((event) =>
      window.setTimeout(() => setView((current) => applyBoutEvent(current, event)), event.t));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [events]);

  return (
    <g className="t1-match">
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${320 + side * 177} 222) scale(${-side} 1)`}>
          <ellipse rx="15" ry="2" fill="#040a16" opacity=".7" />
          <SchoolSprite part="judge" x={-12} y={-62} width={25} height={62} />
        </g>
      ))}
      <g className="gym-pair is-sparring" transform="translate(320 255) scale(1.7) translate(-320 -150)"
        style={{ "--gym-move": `${view.moveMs}ms` } as CSSProperties}>
        <BoutPair view={view} stage={STAGE} sabers={SABERS} Fighter={SchoolFighter} techniqueNames={false} />
      </g>
    </g>
  );
}
