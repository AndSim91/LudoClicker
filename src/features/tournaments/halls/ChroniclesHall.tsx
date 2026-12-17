import { AthleteFigure } from "../../people/AthleteFigure";
import { AthleteLight } from "../../people/AthleteLights";
import { POSES } from "../../people/athletePoses";
import { SALUTE_BLACK } from "../../people/athleteUniform";
import { seededRoll } from "../finalDuel";

function Guardian({ x, facing }: { x: number; facing: 1 | -1 }) {
  const shape = POSES.stance(0, facing, "guard", { form: 3 });
  return (
    <g className="fd-statue" transform={`translate(${x} 117)`}>
      <path d="M-21 0H21V18H28V23H-28V18H-21Z" fill="#08142b" stroke="#996837" />
      <path d="M-24 0H24M-23 17H23" stroke="#ddb879" strokeWidth="2" />
      <path d="M0 4L4 9L0 14L-4 9Z" fill="#ecbb74" />
      <g transform="scale(.97) translate(0 -150)">
        <g className="fd-bronze">
          <AthleteFigure x={0} facing={facing} shape={shape} uniform={SALUTE_BLACK} />
        </g>
        <AthleteLight shape={shape} kind="long" color={facing === 1 ? "#ff7057" : "#ffd063"} />
      </g>
    </g>
  );
}

function Brazier({ id, x }: { id: string; x: number }) {
  return (
    <g transform={`translate(${x} 136)`}>
      <path d="M-13 0H13L5 10H3V22H8V27H-8V22H-3V10H-5Z" fill="#382135" stroke="#bd894c" />
      <path d="M-15 0H15M-7 10H7M-10 23H10" stroke="#fcdc8e" strokeWidth="2" />
      <ellipse cy="-9" rx="39" ry="48" fill={`url(#${id}-light)`} />
      <g className="fd-brazier" style={{ animationDelay: x < 320 ? "0s" : "-.62s" }}>
        <path d="M-8 -1Q-13 -6 -8 -17Q-6 -12 -5 -11Q2 -19 -1 -31Q8 -24 6 -13L10 -18Q13 -6 8 -1Z" fill="#ffa53b" />
        <path d="M-6 -1Q-7 -7 -3 -12L-2 -8Q3 -13 3 -19Q9 -5 5 -1Z" fill="#fff5b4" />
      </g>
    </g>
  );
}

export function ChroniclesHall({ id }: { id: string }) {
  const roll = seededRoll("chronicles-constellations");
  return (
    <>
      <image href="/assets/chronicles-gate.svg" y="21" width="640" height="178" />
      <path d="M0 4H640V28H465L443 33H197L175 28H0Z" fill="#081730" stroke="#b48b55" strokeWidth="1.25" />
      <path d="M0 24H175L197 29H443L465 24H640" fill="none" stroke="#e6c17e" opacity=".8" />
      {[26, 142, 498, 614].map(x => (
        <path key={x} d={`M${x - 14} 29h28l-5 5h-18Z`} fill="#715138" stroke="#dfb267" strokeWidth=".8" />
      ))}
      <g transform="translate(320 108)" fill="none" stroke="#ffda91">
        <g className="fd-rune-ring">
          <circle r="71" strokeDasharray="1 3" />
          <circle r="64" strokeWidth="1.2" opacity=".62" />
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 22.5})`} strokeWidth="1.3"
              d={i % 2 ? "M-2 -66L0 -70L2 -66M0 -70V-73" : "M-3 -69L0 -74L3 -69L0 -65Z"} />
          ))}
        </g>
      </g>
      <g className="fd-stars">
        {Array.from({ length: 46 }, (_, i) => (
          <circle key={i} cx={roll() * 640} cy={22 + roll() * 116} r={.4 + roll() * .8}
            style={{ animationDelay: `${-roll() * 4}s` }} />
        ))}
      </g>
      <Guardian x={80} facing={1} />
      <Guardian x={560} facing={-1} />
      <Brazier id={id} x={183} />
      <Brazier id={id} x={457} />
    </>
  );
}
