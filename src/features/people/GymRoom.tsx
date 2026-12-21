import { memo } from "react";
import { cacheVector } from "./staticSvgCache";
import { HarborWindow } from "../harbor/HarborWindow";
import { frameHarbor } from "../harbor/harborGeometry";
import { GymFloor } from "./GymCourt";
import { GymRenovation } from "./GymRenovation";
import { GymTapeRing } from "./GymTapeRing";
import { PAIR_GAP, type GymLayout } from "./gymHall";

const windowView = frameHarbor(566, 17, 137, { left: 596, bottom: 89 });

// Frame the original room from the introduction. Only stretches of bare wall
// expand to make room for three pairs. Door, radiator and window keep their scale.
function WallPanel({ start, end, x, width }: { start: number; end: number; x: number; width: number }) {
  return (
    <svg x={x} width={width} height="141" viewBox={`${start} 0 ${end - start} 152`} preserveAspectRatio="none" overflow="hidden">
      <image href="/assets/intro/sala.webp" width="410" height="152" preserveAspectRatio="none" />
    </svg>
  );
}

function Bench({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 126)`}>
      <ellipse cx="40" cy="16" rx="57" ry="3" fill="#020815" opacity=".8" />
      <path d="M5 4v11m74 0V4M6 10h73" fill="none" stroke="#010d18" strokeWidth="4" />
      <path d="M0 0h84v4H0Z" fill="#81472d" stroke="#281e1a" />
      <path d="M0 0h84M5 5v8m74-8v8" stroke="#e2aa66" />
      <path d="M16 -9q9-14 17 0" fill="none" stroke="#426981" strokeWidth="2" />
      <rect x="7" y="-11" width="35" height="11" rx="4" fill="#061525" stroke="#2f566d" />
      <path d="M13 -10v10m22-10v10" stroke="#244257" strokeWidth="2" />
      <path d="M17 -5h14" stroke="#e4aa59" />
      <path d="M55 -2h12l-1 10-10 1z" fill="#698ea5" />
      <path d="M57 6h9" stroke="#d4e4ee" />
      <rect x="72" y="-10" width="4" height="10" rx="1" fill="#6ba2af" />
      <rect x="73" y="-12" width="2" height="2" fill="#e2aa66" />
    </g>
  );
}

export const RoomBackdrop = memo(function RoomBackdrop({ stage, group }: { stage: number; group: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id="gym-wings">
          <stop stopColor="#020915" />
          <stop offset=".16" stopColor="#05162a" stopOpacity=".4" />
          <stop offset=".45" stopColor="#0d3a53" stopOpacity="0" />
          <stop offset=".77" stopColor="#053255" stopOpacity=".12" />
          <stop offset="1" stopColor="#020915" />
        </linearGradient>
        <radialGradient id="gym-glass">
          <stop stopColor="#58bfff" stopOpacity=".48" />
          <stop offset="1" stopColor="#3894e8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-1400" width="3440" height="141" fill="#020915" />
      <WallPanel start={100} end={290} x={-220} width={181} />
      <WallPanel start={0} end={96} x={-40} width={111} />
      <WallPanel start={96} end={294} x={70} width={501} />
      <WallPanel start={294} end={410} x={570} width={151} />
      <WallPanel start={86} end={304} x={720} width={140} />
      <HarborWindow view={windowView} lights="stars"
        glass="M596 22H645V51H596Z M651 22H698V51H651Z M596 56H645V89H596Z M651 56H698V89H651Z">
        <g className="gym-glint" fill="#ffdd91" transform={`translate(${windowView.lamp.x} ${windowView.lamp.y})`}>
          <ellipse rx="1.8" ry="1.2" />
          <path d="M-7 0H7" stroke="#ffe0a2" />
        </g>
      </HarborWindow>
      {stage >= 2 && <GymRenovation cooled={group} />}
      <rect x="-220" width="1080" height="141" fill="url(#gym-wings)" />
      <ellipse cx="651" cy="57" rx="109" ry="91" fill="url(#gym-glass)" />
      <path d="M595 20h48l-139 120h-93zM651 20h48L574 140h-64z" fill="#6fc8ff" opacity=".065" />
      <path d="M16 53H29" stroke="#6ffdba" strokeWidth="5" opacity=".22" className="gym-exit" />
      <g id="gym-surface"><GymFloor bare={stage >= 1} /></g>
    </>
  );
});

export function OrderStandard() {
  return (
    <g className="gym-banner">
      <defs>
        <linearGradient id="gym-black-cloth">
          <stop stopColor="#030407" />
          <stop offset=".13" stopColor="#16171a" />
          <stop offset=".25" stopColor="#050607" />
          <stop offset=".65" stopColor="#0d0e10" />
          <stop offset=".89" stopColor="#030406" />
          <stop offset="1" stopColor="#191a1c" />
        </linearGradient>
      </defs>
      <path d="M296 9H350V77L323 91L296 77Z" fill="#020812" opacity=".54" />
      <path d="M285 6H355" stroke="#688196" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M293 6H347V73L320 87L293 73Z" fill="url(#gym-black-cloth)" stroke="#010407" />
      <path d="M296 9V71L320 83L344 71V9" fill="none" stroke="#9eaaae" strokeWidth=".8" />
      <image href="/assets/orders/onde.webp" x="303" y="17" width="34" height="45" preserveAspectRatio="xMidYMid meet" />
    </g>
  );
}

export const RoomFront = memo(function RoomFront({ stage, judges, layout }: { stage: number; judges: boolean; layout: GymLayout }) {
  return (
    <>
      <g key={`${layout.threshold}-${stage}-${judges}`} ref={cacheVector}>
        {!judges && <Bench x={layout.pairSpots.length > 1 ? -150 : 76} />}
        {stage >= 1 && layout.pairSpots.map((x) => <GymTapeRing key={x} cx={x + PAIR_GAP / 2} />)}
      </g>
      {stage >= 2 && <OrderStandard />}
      {judges && layout.judgeXs[0].map((cx) => (
        <ellipse key={cx} cx={cx} cy="150" rx="16" ry="2.4" fill="#050917" opacity=".56" />
      ))}
    </>
  );
});
