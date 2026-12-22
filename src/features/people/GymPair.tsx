import type { CSSProperties } from "react";
import "../../styles/athlete-motion.css";
import { GymLayer } from "./GymLayers";
import { boxAround } from "./gymBox";
import { POSES } from "./athletePoses";
import { stancePath, type Point } from "./athleteShape";
import { AthleteSilhouette } from "./Athlete";
import { AthleteFigure } from "./AthleteFigure";
import { LongSwordFigure } from "./LongSwordFigure";
import type { SwordPose } from "./longSwordPose";
import { NOVICE, specialty, type Acrobatics, type AthleteProfile } from "./athleteMotion";
import { AthleteLight } from "./AthleteLights";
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
  sword,
  hand,
  guardWeight,
  feet,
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
  tip?: { x: number; y: number; projected?: boolean };
  sword?: SwordPose;
  hand?: Point;
  guardWeight?: number;
  feet?: ReturnType<typeof POSES.fencingStep>;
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
  const derived = guard.derived && stancePose === "guard" && !blade;
  if (profile && (sword || derived) && !body && !unarmed && !declare) {
    return (
      <g className="gym-fighter has-uniform" data-form={profile.form} data-guard={derived ? "derived" : undefined}
        style={{ "--actor-x": x, "--facing": facing, "--idle-delay": offset } as CSSProperties}>
        <LongSwordFigure pose={sword ?? POSES.derivedGuard()} profile={profile} color={saber} x={x} facing={facing} />
      </g>
    );
  }
  const result = body ? POSES.result(body, x, facing, special) : undefined;
  const shape = result ?? POSES.stanceGeometry(x, facing, stancePose, {
    form: profile?.form, special, tip: blade, hand, guardWeight, targetY, unarmed, declare, singleStaff,
  });
  const motion = profile?.form === 4 && !body && !unarmed && !declare && (!blade || hand) ? accent : undefined;
  const pair = special === "dual" && !body && !unarmed && !declare;
  const stance = body ? (shape.off ? " is-sad" : " is-cheer") : "";
  return (
    <g className={`gym-fighter${stance}${profile ? " has-uniform" : ""}`} data-form={profile?.form} data-motion={motion}
      data-guard={stancePose === "guard" && !body && !unarmed && !declare && !motion && !blade && !turning ? guard.weapon : undefined}
      style={{ ...guardStyle(guard), "--actor-x": x, "--facing": facing, "--idle-delay": offset, animationDelay: motion ? "0s" : offset } as CSSProperties}>
      {profile ? (
        <AthleteFigure x={x} facing={facing} shape={shape} uniform={profile.uniform} gender={profile.gender} hair={profile.hair} hilt={profile.hilt} body={body} rolling={motion === "roll"} feet={feet}
          alternate={pair ? guard.alternate : undefined} twinColor={special === "dual" && !unarmed ? saber : undefined} />
      ) : (
        <>
          <AthleteSilhouette head={shape.head} d={result?.d ?? stancePath(x, shape)} />
          {shape.fist && <circle className="gym-fist" cx={shape.fist[0]} cy={shape.fist[1]} r={2.6} />}
        </>
      )}
      {!unarmed && !pair && (
        <g className="guard-weapon">
          <AthleteLight hilt={profile?.hilt} kind={special ?? "long"} shape={shape} color={saber} held={body !== "lose-knee"}
            projected={blade?.projected}
            turns={body ? 0 : (turns ?? 0) * facing} turning={turning} />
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
  const motion = profile.form === 4 ? accent : undefined;
  if (guard.derived && pose === "guard") {
    return (
      <div className="gym-actor" data-form={profile.form} data-guard="derived"
        style={{ ...guardStyle(guard), "--step": step, "--actor-x": x, "--facing": facing, "--idle-delay": offset } as CSSProperties}>
        <div className="gym-breath" style={{ "--pivot-x": x, animationDelay: offset } as CSSProperties}>
          <GymLayer box={{ x: x - 48, y: 76, w: 96, h: 86 }} className="gym-body">
            <LongSwordFigure pose={POSES.derivedGuard()} profile={profile} color={saber} x={x} facing={facing} />
          </GymLayer>
        </div>
      </div>
    );
  }
  const shape = POSES.stanceGeometry(x, facing, pose, { form: profile.form, special });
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
        style={{ "--pivot-x": pivotX, animationDelay: motion ? "0s" : offset } as CSSProperties}
      >
        <GymLayer box={box} className="gym-body">
          <AthleteFigure x={x} facing={facing} shape={shape} uniform={profile.uniform} gender={profile.gender} hair={profile.hair} hilt={profile.hilt} rolling={motion === "roll"}
            alternate={guard.alternate} twinColor={special === "dual" ? saber : undefined} />
          {special !== "dual" && (
            <g className="guard-weapon"><AthleteLight hilt={profile.hilt} kind={special ?? "long"} shape={shape} color={saber} /></g>
          )}
        </GymLayer>
      </div>
    </div>
  );
}
