import { DirectedLight } from "../people/AthleteLights";
import type { CSSProperties } from "react";
import { Fighter } from "../people/GymPair";
import { POSES } from "../people/athletePoses";
import { ATHLETE_HEAD_R } from "../people/athleteShape";
import { WIN_BODIES } from "../people/fighterBodies";
import { BATTLE_FORMATION } from "./cthulhuPresentation";

const landings = [-6, 8, -9, 5, -4, 3];
const [handX, handY, tipX, tipY] = POSES.stance(0, -1, "guard").blade!;
const guardAngle = Math.atan2(tipY - handY, tipX - handX);

// Parte dalla mano in guardia, ma rimane sul posto quando l'atleta fugge.
function DroppedSaber({ color, tilt }: { color: string; tilt: number }) {
  return (
    <g className="abyss-drop" style={{
      "--guard": `${guardAngle}rad`, "--tilt": `${tilt}deg`,
      transformOrigin: `${handX}px ${handY}px`,
    } as CSSProperties}>
      <DirectedLight kind="long" line={[handX, handY, tipX, tipY]} color={color} held={false} />
    </g>
  );
}

// Il passo della palestra, accelerato e con il braccio libero alzato per la fuga.
function EscapePose() {
  const shape = POSES.escape();
  return (
    <g className="gym-fighter abyss-escape">
      <g className="abyss-stride">
        {shape.legs.map((d) => <path key={d} d={d} />)}
      </g>
      <g transform="rotate(15 0 128)">
        <circle cx={shape.head[0]} cy={shape.head[1]} r={ATHLETE_HEAD_R} />
        <path d={shape.d} />
      </g>
    </g>
  );
}

export function CthulhuTeam({ victory, resting }: { victory?: boolean; resting?: number }) {
  return BATTLE_FORMATION.map(({ saber, x, y, side, scale }, i) => {
    if (i === resting) return null;
    const supporting = resting !== undefined;
    const size = supporting ? .9 : scale;
    const pose = `scale(${side * size} ${size}) translate(0 -150)`;
    const slot = supporting ? `translate(${side * (163 + Math.abs(x) * .6)} ${y - 10})` : `translate(${x} ${y})`;
    return (
      <g key={saber} transform={slot} opacity={supporting ? .76 : 1}>
        <g className="abyss-brace" style={{ "--lean": `${side * 3}deg` } as CSSProperties}>
          <g className="abyss-runner" style={{ "--flight": `${side * 558}px`, "--i": i } as CSSProperties}>
            <ellipse rx="25" ry="5" fill="#030f20" />
            <g transform={pose}>
              <g className="abyss-guard">
                <Fighter x={0} facing={-1} saber={saber} pose="guard" />
              </g>
              {victory ? (
                <g className="abyss-salute">
                  <Fighter x={0} facing={1} saber={saber} body={WIN_BODIES[i % WIN_BODIES.length]} />
                </g>
              ) : victory === false && <EscapePose />}
            </g>
          </g>
          {victory === false && <g transform={pose}><DroppedSaber color={saber} tilt={landings[i]} /></g>}
        </g>
      </g>
    );
  });
}
