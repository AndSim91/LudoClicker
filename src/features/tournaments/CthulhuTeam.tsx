import type { CSSProperties } from "react";
import { AthleteFigure } from "../people/AthleteFigure";
import { AthleteLight, SportLight } from "../people/AthleteLights";
import { specialty } from "../people/athleteEquipment";
import { Fighter } from "../people/GymPair";
import { AthleteSilhouette } from "../people/Athlete";
import { POSES } from "../people/athletePoses";
import { WIN_BODIES } from "../people/fighterBodies";
import type { CthulhuLineup } from "./cthulhuLineup";

type Slot = CthulhuLineup[number];
const landings = [-6, 8, -9, 5, -4, 3];
const escape = POSES.escape();

// Con la sconfitta le armi si staccano dalle mani. Ogni elsa ha un
// perno proprio, anche quando lo stesso atleta lascia cadere due lame.
function GuardLights({ slot, drop }: { slot: Slot; drop?: number }) {
  const { guard, profile } = slot;
  return guard.lights.map(({ kind, hand: [x, y], angle }, i) => {
    const falling = drop !== undefined;
    const style = falling
      ? ({
          "--guard": `${angle - 90}deg`,
          "--tilt": `${i ? 180 - drop : drop}deg`,
          "--ground": `${148 - y - i * 3}px`,
          transformOrigin: `${x}px ${y}px`,
        } as CSSProperties)
      : undefined;
    return (
      <g key={i} className={falling ? "abyss-drop" : undefined} style={style}>
        <SportLight
          kind={kind}
          x={x}
          y={y}
          angle={angle}
          color={profile.saber}
          hilt={profile.hilt}
          twoHands={guard.pose.joined}
          held={!falling}
        />
      </g>
    );
  });
}

// Le repliche precedenti agli identificativi mantengono le sagome anonime.
function EscapePose() {
  const shape = POSES.escape();
  return (
    <g className="gym-fighter abyss-escape">
      <g className="abyss-stride">
        {shape.legs.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g transform="rotate(15 0 128)">
        <AthleteSilhouette head={shape.head} d={shape.d} />
      </g>
    </g>
  );
}

function Celebration({ slot, index }: { slot: Slot; index: number }) {
  const { profile } = slot;
  const special = specialty(profile.branch);
  const body = special === "staff" ? "win-sky" : WIN_BODIES[index % WIN_BODIES.length];
  if (!slot.known)
    return (
      <g className="abyss-salute">
        <Fighter x={0} facing={1} saber={profile.saber} body={body} />
      </g>
    );
  const shape = POSES.result(body, 0, 1, special);
  return (
    <g className="abyss-salute">
      <AthleteFigure x={0} facing={1} shape={shape} body={body} {...profile}>
        <AthleteLight hilt={profile.hilt} shape={shape} kind={special ?? "long"} color={profile.saber} />
      </AthleteFigure>
    </g>
  );
}

export function CthulhuTeam({ team, victory, resting }: { team: CthulhuLineup; victory?: boolean; resting?: number }) {
  return team.map((slot, i) => {
    if (i === resting) return null;
    const { x, y, side, scale, profile, guard } = slot;
    const supporting = resting !== undefined;
    const size = supporting ? 0.9 : scale;
    const pose = `scale(${-side * size} ${size}) translate(0 -150)`;
    const place = supporting ? `translate(${side * (163 + Math.abs(x) * 0.6)} ${y - 10})` : `translate(${x} ${y})`;
    return (
      <g key={profile.id} data-athlete={profile.id} transform={place} opacity={supporting ? 0.76 : 1}>
        <g className="abyss-brace" style={{ "--lean": `${side * 3}deg` } as CSSProperties}>
          <g className="abyss-runner" style={{ "--flight": `${side * 558}px`, "--i": i } as CSSProperties}>
            <ellipse rx="25" ry="5" fill="#030f20" />
            <g transform={pose}>
              <g className="abyss-guard">
                {!slot.known ? (
                  <Fighter x={0} facing={1} saber={profile.saber} pose="guard" />
                ) : (
                  <AthleteFigure x={0} facing={1} shape={guard.pose} {...profile}>
                    {victory !== false && <GuardLights slot={slot} />}
                  </AthleteFigure>
                )}
              </g>
              {victory ? (
                <Celebration slot={slot} index={i} />
              ) : (
                victory === false && (
                  <g transform="scale(-1 1)">
                    {!slot.known ? (
                      <EscapePose />
                    ) : (
                      <g className="abyss-escape">
                        <AthleteFigure
                          x={0}
                          facing={1}
                          shape={escape}
                          {...profile}
                          bend={15}
                          feet={() => ({ shift: 0, lift: 0 })}
                        />
                      </g>
                    )}
                  </g>
                )
              )}
            </g>
          </g>
          {victory === false && (
            <g transform={pose}>
              <GuardLights slot={slot} drop={landings[i]} />
            </g>
          )}
        </g>
      </g>
    );
  });
}
