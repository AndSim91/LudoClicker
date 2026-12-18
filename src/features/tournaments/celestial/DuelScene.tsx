import { useId, type CSSProperties } from "react";
import { BoutPair } from "../../arena/BoutPair";
import { AthleteFigure } from "../../people/AthleteFigure";
import { AthleteLight } from "../../people/AthleteLights";
import { POSES } from "../../people/athletePoses";
import { ease } from "../../people/sceneMotion";
import { atTime, center, lights, wave, type Duel } from "./sequence";
import { Sparks } from "./Sparks";

function Salute({ time }: { time: number }) {
  const bow = wave(-.025, .65, time) ** 2;
  return center.profiles.map(({ form, uniform, gender }, i) => {
    const x = i ? center.stage.right : center.stage.left;
    const facing = i ? -1 : 1;
    const shape = POSES.stance(x, facing, "guard", { form });
    const bend = POSES.bowWithBlade(form, 0, bow).bend * .75 * facing;
    return (
      <AthleteFigure key={i} x={x} facing={facing} uniform={uniform} shape={shape} gender={gender}
        bend={bend} feet={POSES.fencingStep(0, 0)}>
        <AthleteLight shape={shape} color={i ? lights.b : lights.a} kind="long" />
      </AthleteFigure>
    );
  });
}

function FloorLight({ age, x }: { age: number; x: number }) {
  const wave = ease(0, .95, age);
  return (
    <g opacity={ease(-.16, 0, age) * (1 - ease(.02, .84, age))}>
      <ellipse cx={x} cy="-18" rx="248" ry="62" fill="url(#ck-gold)" />
      <use href="#ck-flare" transform={`translate(${x} -21) scale(.7 .49)`} opacity=".55" />
      <ellipse cy="-18" rx={84 + 483 * wave} ry={15 + 86 * wave} fill="none" stroke="#ffe7ae" strokeWidth="2" />
    </g>
  );
}

export function DuelScene({ duel, x, time, speed }: { duel: Duel; x: number; time: number; speed: number }) {
  const id = useId();
  const main = duel === center;
  const scale = main ? 4.91 : 1.68;
  const { pair, impact } = atTime(duel, time);
  const style = { "--gym-move": `${pair.view.moveMs / speed}ms` } as CSSProperties;
  return (
    <g transform={`translate(${x} ${main ? 541 : 357})`} className="celestial-duel">
      <use href={`#${id}`} transform="scale(1 -.6)" opacity={main ? .23 : .11} />
      {main && <>
        <ellipse rx="330" ry="40" fill="url(#ck-ice)" opacity=".19" />
        {impact && <FloorLight age={impact.age} x={impact.x * scale} />}
      </>}
      <g id={id} opacity={main ? 1 : .94 - .12 * ease(3.64, 4.47, time)}
        transform={`scale(${scale}) translate(0 -150)`} className="gym-pair is-sparring" style={style}>
        {main && time < .655 ? <Salute time={time} /> : <BoutPair {...pair} techniqueNames={false} />}
      </g>
      {impact && (
        <g transform={`translate(${impact.x * scale} ${(impact.y - 150) * scale}) scale(${main ? 1 : .34})`}>
          <Sparks {...impact} main={main} />
        </g>
      )}
    </g>
  );
}
