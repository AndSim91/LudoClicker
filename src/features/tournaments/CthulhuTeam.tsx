import type { CSSProperties } from "react";
import { Fighter } from "../people/GymPair";
import { athletePose, athleteWalk, ATHLETE_HEAD_R } from "../people/athleteShape";
import { WIN_BODIES } from "../people/fighterBodies";
import { TEAM_COLORS } from "./cthulhuPresentation";

const landings = [-6, 8, -9, 5, -4, 3];
const [handX, handY, tipX, tipY] = athletePose(0, -1, "guard").blade!;
const guardAngle = Math.atan2(tipY - handY, tipX - handX);

// Parte dalla mano in guardia, ma rimane sul posto quando l'atleta fugge.
function DroppedSaber({ color, tilt }: { color: string; tilt: number }) {
  return (
    <g className="abyss-drop" style={{
      "--guard": `${guardAngle}rad`, "--tilt": `${tilt}deg`,
      transformOrigin: `${handX}px ${handY}px`,
    } as CSSProperties}>
      <line className="gym-saber" x1={handX} y1={handY} x2={tipX} y2={tipY} style={{ color }} />
    </g>
  );
}

// Il passo della palestra, accelerato e con il braccio libero alzato per la fuga.
function EscapePose() {
  const shape = athleteWalk(0, 1);
  return (
    <g className="gym-fighter abyss-escape">
      <g className="abyss-stride">
        {shape.legs.map((d) => <path key={d} d={d} />)}
      </g>
      <g transform="rotate(15 0 128)">
        <circle cx={shape.head[0]} cy={shape.head[1]} r={ATHLETE_HEAD_R} />
        <path d={shape.d + " M0 110 L-15 101 L-14 90 M12 119 L20 109"} />
      </g>
    </g>
  );
}

export function CthulhuTeam({ victory }: { victory: boolean }) {
  return TEAM_COLORS.map((saber, i) => {
    const side = i < 3 ? -1 : 1;
    const distance = Math.abs(i - 2.5);
    const pose = `scale(${side * .87} .87) translate(0 -150)`;
    return (
      <g key={saber} transform={`translate(${(i - 2.5) * 62} ${349 + distance * 7})`}>
        <g className="abyss-runner" style={{ "--flight": `${side * 420}px`, "--i": i } as CSSProperties}>
          <g transform={pose}>
            <g className="abyss-guard">
              <Fighter x={0} facing={-1} saber={saber} pose="guard" delay={i * .4} />
            </g>
            {victory ? (
              <g className="abyss-salute">
                <Fighter x={0} facing={1} saber={saber} body={WIN_BODIES[i % WIN_BODIES.length]} />
              </g>
            ) : <EscapePose />}
          </g>
        </g>
        {!victory && <g transform={pose}><DroppedSaber color={saber} tilt={landings[i]} /></g>}
      </g>
    );
  });
}
