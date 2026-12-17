import type { CSSProperties } from "react";
import "../../styles/athlete-motion.css";
import { GymLayer, SaberLayers } from "./GymLayers";
import { boxAround } from "./gymBox";
import { POSES } from "./athletePoses";
import { ATHLETE_HEAD_R } from "./athleteShape";
import { AthleteFigure } from "./AthleteFigure";
import { NOVICE, specialty, type Acrobatics, type AthleteProfile } from "./athleteMotion";
import { SpecialtyLight } from "./AthleteLights";
import type { FighterBody } from "./fighterBodies";

type ReadyGuard = ReturnType<typeof POSES.readyGuard>;

function guardStyle({ wave }: ReadyGuard) {
  return wave && { "--guard-cycle": `${wave.ms}ms`, "--guard-angle": `${wave.angle}deg`, "--guard-lift": `${wave.lift}px` };
}

// The game's stick athlete (athleteShape.ts), animated: "guard" holds the blade
// upright, "attack" reaches a partner 62 units away, so two attacks cross in the middle.
export function Fighter({
  x,
  facing,
  saber,
  pose,
  delay = 0,
  tip: blade,
  targetY,
  declare = false,
  unarmed = false,
  body,
  profile,
  accent,
  guard = POSES.readyGuard(profile),
  singleStaff,
  turns,
  turning,
}: {
  x: number;
  facing: 1 | -1;
  saber: string;
  pose?: "guard" | "attack";
  /** Negative offset (s) of the idle loops, so no two athletes breathe in step. */
  delay?: number;
  /** Blade tip mid-cut (the Arena final); overrides the pose. */
  tip?: { x: number; y: number };
  targetY?: number;
  /** Free hand raised: the touched athlete calls «OH!». */
  declare?: boolean;
  /** Disarmed: no blade, the open hand held out. */
  unarmed?: boolean;
  /** End of the final: a celebration or a defeat stance; overrides everything else. */
  body?: FighterBody;
  /** Le scene in silhouette conservano la figura originale. */
  profile?: AthleteProfile;
  accent?: Acrobatics;
  guard?: ReadyGuard;
  singleStaff?: boolean;
  turns?: number;
  turning?: boolean;
}) {
  const offset = `${-delay}s`;
  const special = specialty(profile?.branch);
  const stancePose = pose ?? (guard.weapon && !blade ? "guard" : "attack");
  const shape = body ? POSES.result(body, x, facing) : POSES.stance(x, facing, stancePose, {
    form: profile?.form, special, tip: blade, targetY, unarmed, declare, singleStaff,
  });
  const motion = profile?.form === 4 && !body && !unarmed && !declare && !blade ? accent : undefined;
  const pair = special === "dual" && !body && !unarmed && !declare;
  const [handX, handY, tipX, tipY] = shape.blade;
  const stance = body ? (shape.off ? " is-sad" : " is-cheer") : "";
  return (
    <g className={`gym-fighter${stance}${profile ? " has-uniform" : ""}`} data-form={profile?.form} data-motion={motion}
      data-guard={stancePose === "guard" && !body && !unarmed && !declare && !motion && !blade && !turning ? guard.weapon : undefined}
      style={{ ...guardStyle(guard), "--actor-x": x, "--facing": facing, "--idle-delay": offset,
        "--light-origin": `${handX}px ${handY}px`, animationDelay: motion ? "0s" : offset } as CSSProperties}>
      {profile ? (
        <AthleteFigure x={x} facing={facing} shape={shape} uniform={profile.uniform} body={body} rolling={motion === "roll"}
          alternate={pair ? guard.alternate : undefined} twinColor={special === "dual" && !unarmed ? saber : undefined} />
      ) : (
        <>
          <circle cx={shape.head[0]} cy={shape.head[1]} r={ATHLETE_HEAD_R} />
          <path d={shape.d} />
          {shape.fist && <circle className="gym-fist" cx={shape.fist[0]} cy={shape.fist[1]} r={2.6} />}
        </>
      )}
      {!unarmed && !pair && (
        <g className="guard-weapon">
          {special ? <SpecialtyLight kind={special} shape={shape} color={saber} scripted={!!blade} finale={!!body}
            turns={body ? 0 : (turns ?? 0) * facing} turning={turning} /> : (
            <>
              <line className={shape.off ? "gym-saber is-off" : "gym-saber"} x1={handX} y1={handY} x2={tipX} y2={tipY}
                style={{ color: saber, animationDelay: motion === "roll" ? "0s" : offset }} />
              {profile && !shape.off && <line x1={handX} y1={handY} x2={tipX} y2={tipY} stroke="#fffde9" strokeWidth="1.45" strokeLinecap="round" />}
            </>
          )}
        </g>
      )}
    </g>
  );
}

/**
 * The gym's athlete (GymScene), built from layers: the same figure as Fighter in
 * guard or attack pose, but breathing, stepping and humming on the compositor.
 * Fighter stays a single SVG group for the Arena final.
 */
export function GymActor({
  x,
  facing,
  saber,
  pose = "guard",
  delay = 0,
  step = 0,
  profile = NOVICE,
  guard = POSES.readyGuard(profile),
  accent,
}: {
  x: number;
  facing: 1 | -1;
  saber: string;
  pose?: "guard" | "attack";
  delay?: number;
  /** Footwork of a bout, in scene units. */
  step?: number;
  profile?: AthleteProfile;
  guard?: ReadyGuard;
  accent?: Acrobatics;
}) {
  const offset = `${-delay}s`;
  const special = specialty(profile.branch);
  const shape = POSES.stance(x, facing, pose, { form: profile.form, special });
  const motion = profile.form === 4 ? accent : undefined;
  const [hand, handY, tipX, tipY] = shape.blade;
  const tip = { x: tipX, y: tipY };
  const geometry: Array<[number, number]> = [
    [x - 8, 150], [x + 9, 150], [x - 7, 89], [x + 7, 89], [hand, handY], [tip.x, tip.y],
  ];
  // The old breathing pivoted on the bottom centre of the figure's fill box.
  const fill = boxAround(geometry, 0);
  const pivotX = fill.x + fill.w / 2;
  const box = special ? { x: x - 54, y: 62, w: 108, h: 100 } : boxAround(geometry, 14);
  return (
    <div
      className="gym-actor"
      data-form={profile.form}
      data-guard={pose === "guard" && !motion ? guard.weapon : undefined}
      style={{ ...guardStyle(guard), "--step": step, "--actor-x": x, "--facing": facing, "--idle-delay": offset } as CSSProperties}
    >
      <div
        className="gym-breath"
        data-motion={motion}
        style={{ "--pivot-x": pivotX, animationDelay: motion ? "0s" : offset,
          "--light-origin": `${100 * (hand - box.x) / box.w}% ${100 * (handY - box.y) / box.h}%` } as CSSProperties}
      >
        <GymLayer box={box} className="gym-body">
          <AthleteFigure x={x} facing={facing} shape={shape} uniform={profile.uniform} rolling={motion === "roll"}
            alternate={guard.alternate} twinColor={special === "dual" ? saber : undefined} />
          {special === "staff" && <g className="guard-weapon"><SpecialtyLight kind={special} shape={shape} color={saber} /></g>}
        </GymLayer>
        {!special && <SaberLayers box={box} lines={[[...shape.blade, saber]]} delay={motion === "roll" ? "0s" : offset} />}
      </div>
    </div>
  );
}
