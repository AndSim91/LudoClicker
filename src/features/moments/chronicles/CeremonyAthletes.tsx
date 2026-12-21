import { useId } from "react";
import { AthleteFigure } from "../../people/AthleteFigure";
import { BladeScale, SportLight } from "../../people/AthleteLights";
import { HILT_FRONT, LIGHT_LENGTH } from "../../people/athleteEquipment";
import { POSES } from "../../people/athletePoses";
import type { FigurePose, Point } from "../../people/athleteShape";
import { ease, phase } from "../../people/sceneMotion";
import type { Footwork } from "../../people/WalkingTrousers";
import { bowAt, legend, wave, type ChroniclesChampion, type Guard } from "./ceremony";

function CeremonyAthlete({ profile, gender, pose, bend, hand, angle, lit, feet, flash = 0 }: {
  profile: ChroniclesChampion;
  gender: "male" | "female";
  pose: FigurePose;
  bend: number;
  hand: Point;
  angle: number;
  lit: number;
  feet?: Footwork;
  flash?: number;
}) {
  const id = useId();
  const extent = HILT_FRONT.long + (LIGHT_LENGTH.long - HILT_FRONT.long) * lit;
  return (
    <>
      <ellipse rx="21" ry="2.6" fill="#030616" opacity=".65" />
      <ellipse cx="16" rx="33" ry="5" fill={feet ? "url(#ck-ice)" : "url(#bow-red)"} opacity={.5 * lit} />
      <use href={`#${id}`} transform="scale(1 -.57)" opacity=".18" />
      <g id={id} transform="translate(0 -150)">
        <AthleteFigure x={0} facing={1} gender={profile.gender ?? gender} hair={profile.hair}
          uniform={profile.uniform} shape={pose} bend={bend} feet={feet}>
          <SportLight hilt={profile.hilt} kind="long" x={hand[0]} y={hand[1]} angle={angle} color={profile.color} off={!lit} extent={extent} gripBands />
          {!!lit && (
            <g transform={`translate(${hand}) rotate(${angle}) translate(0 ${-extent})`}>
              <use href="#ck-star" fill="#fffee6" opacity={lit} transform={`scale(${.23 + .34 * flash})`} />
              {flash > 0 && <use href="#ck-flare" transform={`rotate(${-angle}) scale(.16)`} opacity={flash} />}
            </g>
          )}
        </AthleteFigure>
      </g>
    </>
  );
}

export function BowingLegend({ time, guard }: { time: number; guard: Guard }) {
  const { x, y, side, row, size, start } = guard;
  const t = time - start;
  const { pose, hand, bend, angle } = bowAt(t);
  const lit = 1 - ease(.03, .46, t);
  const gender = (row + (side > 0 ? 1 : 0)) % 2 ? "female" : "male";
  return (
    <g className="bow-legend" transform={`translate(${x} ${y}) scale(${-side * size} ${size})`} opacity={.92 + .08 * lit}>
      <ellipse cx="6" cy="-39" rx="26" ry="42" fill="url(#bow-red)" opacity={.14 + .14 * lit} />
      <BladeScale scale={size} reference={3}>
        <CeremonyAthlete profile={legend} gender={gender} pose={pose} hand={hand} angle={angle} bend={bend} lit={lit} />
      </BladeScale>
    </g>
  );
}

const freeArm = POSES.standRelaxed().arms[0];

export function AdvancingChampion({ time, champion, pair, index }: {
  time: number; champion: ChroniclesChampion; pair: boolean; index: number;
}) {
  const side = pair && !index ? -1 : 1;
  const track = (distance: number) => {
    const d = .67 * distance + .33 * distance ** 2;
    return { x: pair ? 59 + 61 * d : 0, y: 390 + 151 * d, size: 2.44 + 2.63 * d };
  };
  const stride = POSES.walkForward(phase(.17, 2.77, time), track, 5, 1, 8.35);
  const { x, y, size, feet } = stride;
  const { pose, hand, angle } = POSES.raiseWalkingBlade(stride, champion.form, ease(2.77, 3.18, time), ease(3.13, 3.96, time), freeArm);
  const lit = ease(3.62, 4.02, time);
  const nod = 2.2 * wave(2.42, 3.38, time);
  const salute: FigurePose = { ...pose, head: [pose.head[0] + .52 * nod, pose.head[1] + nod] };
  return (
    <g className="bow-champion" transform={`translate(${640 + side * x} ${y}) scale(${side * size} ${size})`}>
      <ellipse cy="-34" rx="35" ry="49" fill="url(#ck-sun)" opacity={.32 * ease(1.3, 2.52, time)} />
      <ellipse cy="-49" rx="34" ry="35" fill="url(#ck-ice)" opacity={.45 * lit} />
      <CeremonyAthlete profile={champion} gender={index ? "male" : "female"} pose={salute} feet={feet}
        hand={hand} angle={angle + 20 * ease(3.88, 4.64, time) + .67 * Math.sin(time * 2.7)}
        bend={nod * 1.38} lit={lit} flash={wave(3.81, 4.28, time)} />
    </g>
  );
}
