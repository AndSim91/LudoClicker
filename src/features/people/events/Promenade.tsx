import { ATHLETE_HEAD_R, ATHLETE_INK, visitorShape } from "../athleteShape";
import { visits } from "./visitorMotion";
import type { EventSetup } from "./eventSetup";

const { head } = visitorShape(0);

export function Promenade({ setup }: { setup: EventSetup }) {
  return visits.map(({ needs, shirt, shade, pack, hair, phone }, i) =>
    needs && !setup[needs] ? null : (
      <g key={i} data-visitor={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="11" rx="23" ry="3.4" fill="#53394a" opacity=".34" />
        <g className="body">
          {[1, -1].map((side) => (
            <g key={side}>
              <path className="leg" stroke="#0c243a" strokeWidth="7" />
              <path className="shoe" stroke="#efedd9" strokeWidth="3.1" />
            </g>
          ))}
          <g className="torso">
            <path className="far-arm" stroke="#10293a" strokeWidth="5" />
            {pack && (
              <>
                <rect
                  x="-13.5"
                  y="107"
                  width="9"
                  height="19"
                  fill={pack}
                  rx="3.4"
                  stroke="#122941"
                />
                <rect x="-14" y="116" width="7" height="9" fill={shade} rx="1.75" />
                <path d="M-13 117H-9" stroke="#ecb479" strokeWidth="1.3" />
              </>
            )}
            <path
              d="M-7 105Q0 101 7 105L8 128Q0 131 -8 128Z"
              fill={shirt}
              stroke={shade}
              strokeWidth="1.3"
            />
            <path d="M-7 106L-4 107L1 129L-8 128Z" fill={shade} />
            <path d="M-8 126L6 126" stroke={shade} strokeWidth="1.3" />
            {pack && <path d="M-5 105Q5 103 3 114L-6 119" stroke={pack} strokeWidth="2.4" />}
            <g className="head">
              <circle
                cx={head[0]}
                cy={head[1]}
                r={ATHLETE_HEAD_R}
                fill={ATHLETE_INK}
                stroke="#fae4b7"
                strokeWidth=".43"
              />
              {hair === "cap" && (
                <>
                  <path
                    d="M-7 95Q-6 87 2 88Q7 89 8 94L13 95L13 96L-6 95Z"
                    fill={pack}
                    stroke="#13293e"
                    strokeWidth=".6"
                  />
                  <path d="M-2 89Q4 89 6 94L1 94Z" fill={shirt} />
                </>
              )}
              {hair === "bun" && (
                <>
                  <circle cx="-5" cy="89" r="3.8" fill="#102840" />
                  <path d="M-8 91L-3 89" stroke={pack ?? shirt} strokeWidth="1.7" />
                </>
              )}
              {hair === "tail" && (
                <>
                  <path d="M-5 92Q-10 89 -9 100L-11 110" stroke="#082138" strokeWidth="4" />
                  <path d="M-8 91L-7 94" stroke={shirt} strokeWidth="1.6" />
                </>
              )}
            </g>
            <path className="near-arm" stroke="#0d2539" strokeWidth="5.2" />
            <path className="sleeve" stroke={shade} strokeWidth="7.3" />
            {!!phone && (
              <g className="phone">
                <rect
                  x="-3"
                  y="-9"
                  width="6.6"
                  height="11"
                  fill="#071927"
                  rx="1.4"
                  stroke="#f5f0d7"
                  strokeWidth=".79"
                />
                <rect x="-1.7" y="-7" width="4.2" height="7" fill="#52cbd2" rx=".5" />
                <circle cx="1.1" cy="-7.3" r=".74" fill="#eefeee" />
              </g>
            )}
          </g>
        </g>
      </g>
    ),
  );
}
