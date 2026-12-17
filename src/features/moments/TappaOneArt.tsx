import type { CSSProperties } from "react";
import { seededRoll } from "../tournaments/finalDuel";
import { SchoolBout } from "./SchoolBout";
import { SchoolShowcase } from "./SchoolShowcase";
import { SchoolSprite } from "./SchoolSprite";
import { AthleteFigure } from "../people/AthleteFigure";
import { Fighter } from "../people/GymPair";
import { trainingBlade } from "../people/athleteEquipment";
import { NOVICE } from "../people/athleteMotion";
import { POSES } from "../people/athletePoses";
import "../../styles/school-tournament.css";

export const TAPPA_ONE_DURATION_MS = 8_000;
const schoolBlade = trainingBlade(NOVICE.uniform, "common", "school");

// Entrambi i gruppi guardano il podio. Il ritmo è in secondi per battito.
const applause = POSES.clap();
const audience = {
  left: [
    { x: 15, y: 24, scale: 2.04, gender: "male", beat: .39 },
    { x: 70, y: 58, scale: 1.77, gender: "female", beat: .32 },
  ],
  right: [
    { x: 12, y: 27, scale: 2.13, gender: "male", beat: .35 },
    { x: 70, y: 53, scale: 1.85, gender: "female", beat: .42 },
  ],
} as const;

function SchoolCrowd({ side }: { side: keyof typeof audience }) {
  return (
    <svg className={`t1-crowd is-${side}`} viewBox="0 0 105 100">
      <g transform={side === "right" ? "translate(105 0) scale(-1 1)" : undefined}>
        {audience[side].map(({ x, y, scale, gender, beat }) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${scale}) translate(0 -96)`}
            style={{ "--beat": `${beat}s` } as CSSProperties}>
            <AthleteFigure x={0} facing={1} shape={applause} uniform={NOVICE.uniform} gender={gender} />
          </g>
        ))}
      </g>
    </svg>
  );
}

// Il podio occupa gli ultimi tre secondi, indipendentemente dal numero di scambi.
const places = [
  { step: "silverStep", x: 233, height: 36, body: "win-v", facing: -1, medal: "#d0eafa", order: 1 },
  { step: "bronzeStep", x: 407, height: 29, body: "win-fist", facing: 1, medal: "#e3894d", order: 0 },
  { step: "goldStep", x: 320, height: 52, body: "win-sky", facing: 1, medal: "#ffd055", order: 2 },
] as const;

function Podium() {
  return (
    <>
      <ellipse className="t1-shadow" cx="320" cy="272" rx="151" ry="9" fill="#190c11" opacity=".7" />
      {places.map(({ step, body, facing, medal, x, height, order }) => (
        <g key={step} transform={`translate(${x} ${274 - height})`} style={{ "--order": order } as CSSProperties}>
          <g className="t1-step">
            <SchoolSprite part={step} x={-44} y={0} width={88} height={height} />
          </g>
          <g className="t1-land">
            <ellipse cy="4" rx="34" ry="2.5" fill="#431d0b" opacity=".75" />
            <g transform="translate(0 3) scale(1.36) translate(0 -150)">
              <Fighter x={0} facing={facing} profile={NOVICE} body={body} saber={schoolBlade} />
              <path d="M-4.2 104L0 113L4.2 104" fill="none" stroke="#be4d32" strokeWidth="1.55" />
              <circle cy="113" r="2.65" fill={medal} stroke="#713c1d" strokeWidth=".48" />
              <path d="M-1.6 112l1.1 -1" stroke="#fff6dd" strokeWidth=".57" />
            </g>
          </g>
        </g>
      ))}
    </>
  );
}

// Al momento dello scatto i coriandoli rimangono sospesi nella foto.
const roll = seededRoll("ander-games");
const confetti = [1.32, 1.06, .82].map((flight) => (
  <g key={flight} className="t1-confetti" style={{ "--flight": `${flight}s` } as CSSProperties}>
    {Array.from({ length: 28 }, (_, i) => {
      const x = 320 + (i % 2 ? -1 : 1) * (54 + Math.round(roll() * 145));
      const y = 55 + Math.round(roll() * 180);
      return (
        <path key={i} transform={`translate(${x} ${y}) rotate(${i * 73}) scale(${.55 + i % 6 * .16})`}
          d={i % 3 ? "M-1 -2h2v4h-2z" : "M-4 -1Q2 -4 1 1T5 2Q-1 6 -1 1T-4 -1"}
          fill={["#ffc03a", "#ffe4a0", "#dd8021", "#fff1bd"][Math.floor(roll() * 4)]} />
      );
    })}
  </g>
));

function SchoolHall({ still }: { still: boolean }) {
  return (
    <svg className="t1-hall" viewBox="0 0 640 300" preserveAspectRatio="xMidYMid slice">
      <g className="t1-camera">
        <image href="/assets/ander-games/palestra.webp" width="640" height="300" preserveAspectRatio="none" />
        <g className="t1-order">
          <SchoolSprite part="banner" x={271} y={2} width={98} height={99} />
          <image href="/assets/orders/onde.webp" x="296" y="10" width="48" height="64" />
        </g>
        <g className="t1-banner">
          <SchoolSprite part="banner" x={275} y={-9} width={90} height={80} />
          <image href="/assets/ordine-emblem.webp" x="300" y="4" width="40" height="52" />
        </g>
        {confetti}
        {!still && <SchoolBout saber={schoolBlade} />}
        <Podium />
      </g>
    </svg>
  );
}

export function TappaOneArt({ still }: { still: boolean }) {
  return (
    <div className="moment-art moment-tappa" aria-hidden="true">
      <SchoolShowcase />
      <div className="t1-print">
        <div className="t1-paper">
          <svg viewBox="0 0 640 36" fill="#ad7c3d">
            <path d="M45 17H136M504 17H595" stroke="#ad7c3d" strokeWidth="1.3" />
            <path d="M145 17l7 -4 7 4 -7 4ZM481 17l7 -4 7 4 -7 4Z" />
            <text x="320" y="26" textAnchor="middle" fill="#412627" fontFamily="Georgia, serif"
              fontSize="26" fontStyle="italic" fontWeight="bold">Il nostro primo podio</text>
          </svg>
        </div>
        <div className="t1-picture">
          <SchoolHall still={still} />
          <SchoolCrowd side="left" />
          <SchoolCrowd side="right" />
        </div>
        {["left", "right"].map((side) => (
          <svg key={side} className={`t1-tape is-${side}`} viewBox="0 0 100 29">
            <SchoolSprite part="tape" x={0} y={0} width={100} height={29} />
          </svg>
        ))}
      </div>
      <div className="t1-flash" />
    </div>
  );
}
