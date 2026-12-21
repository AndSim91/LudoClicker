import { WOLF_CUT } from "../../content/athleteLooks";
import { AthleteHead } from "../people/AthleteFigure";
import { AthleteHair } from "../people/AthleteHair";
import { AthleteLight, BladeScale } from "../people/AthleteLights";
import { memo, useState, type CSSProperties } from "react";
import { POSES } from "../people/athletePoses";
import { Sleeve, Trousers, Uniform } from "../people/instructorUniform";
import { TUNICS } from "../people/athleteUniform";

const BLADES = ["#298aff", "#37f080", "#ffe32e", "#ff283b", "#ff34cf"];
const guard = POSES.stance(0, 1, "guard");
const [handX, handY] = guard.blade;

// Un'estrazione per scogliera e per proiezione, indipendente dal caso della partita.
function drawBlades() {
  const colors = [...BLADES];
  for (let i = colors.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [colors[i], colors[j]] = [colors[j], colors[i]];
  }
  return colors;
}

function Lookout({ index, right, blade }: { index: number; right: boolean; blade: string }) {
  const stops = BLADES.length - index;
  const style = {
    color: blade,
    "--arrival": `calc(var(--harbor-start) + ${17 + index * 1.68 + (right ? .78 : 0)}s)`,
    "--route": stops / BLADES.length,
    "--steps": stops * 2,
  } as CSSProperties;
  const tunic = TUNICS[(index + (right ? 2 : 0)) % TUNICS.length];
  const hair = index % 2 === (right ? 0 : 1) ? WOLF_CUT : undefined;
  const scale = index % 2 ? 1.27 : 1.38;
  return (
    <g className="harbor-lookout" style={style}>
      <g className="harbor-rock-light" fill="currentColor">
        <path d="M-21 7L-8-2L18-4L29 8L12 3L-9 4Z M16 6L23 11L31 21Z" />
        <ellipse rx="22" ry="5" />
      </g>
      <ellipse rx="20" ry="3" fill="#000b1d" />
      <g className="harbor-athlete" transform={`scale(${scale}) translate(0 -151)`}>
        <g className="harbor-steps">
          <Trousers x={0} stance={guard.stance} />
          <Trousers x={0} closed />
        </g>
        <g className="harbor-torso">
          {hair && <AthleteHair gender="female" hair={hair} uniform={tunic} />}
          <Uniform x={0} f={1} color={tunic} />
          <AthleteHead at={guard.head} hair={hair} uniform={tunic} />
          <g className="harbor-guard">
            <Sleeve x={0} hand={[handX, handY]} />
            <BladeScale scale={scale} reference={1.32}>
              <AthleteLight kind="long" shape={guard} color={blade} />
            </BladeScale>
          </g>
        </g>
      </g>
    </g>
  );
}

export const HarborTeam = memo(function HarborTeam({ right = false }: { right?: boolean }) {
  const [blades] = useState(drawBlades);
  return (
    <g className={`harbor-team${right ? " is-right" : ""}`} transform={right ? "translate(1672 0) scale(-1 1)" : undefined}>
      {right && (
        // Completa il bordo dello scoglio dove la schiuma separa le ultime due rocce.
        <g transform="translate(215 898)" shapeRendering="crispEdges">
          <path fill="#030d21" d="M-46 17L-34 3L-25 3L-17-4L3-6L21-2L33 13L26 21L13 19L-2 28L-14 16Z" />
          <path fill="#11264a" d="M-36 8L-26 5L-19-2L4-5L22 1L12 9L-4 5L-16 12L-16 7Z" />
          <path fill="#254067" d="M-25 3L-15-5L5-6L22-2L29 7L13 1L6 3H-13ZM17 6L23 10L13 16Z" />
          <path fill="#53739a" d="M-20 1L-14-4H3L15-1H-9L-12 1ZM19-1L22-1L26 5Z" />
        </g>
      )}
      {blades.map((blade, index) => <Lookout key={blade} index={index} right={right} blade={blade} />)}
    </g>
  );
});
