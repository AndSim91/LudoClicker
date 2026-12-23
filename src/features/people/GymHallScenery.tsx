import { memo } from "react";
import { PAIR_GAP, type GymLayout } from "./gymHall";
import { StandRow } from "./GymGrandstand";
import { watchGallery } from "./galleryCache";
import { vectorWithDefs } from "./staticSvgCache";
import { LedBand, SponsorBoards } from "./GymSponsors";
import { FloorCrest } from "./GymParquet";
import { OrderStandard } from "./GymRoom";
import { GymStandards } from "./GymStandards";
import { GymSkylight } from "./gymView/GymGlazing";
import { GymDome } from "./GymDome";
import { HallLighting, HallRoof } from "./GymRoof";

const banks = [-404, -160, 84, 328, 572, 816];
const surface = vectorWithDefs("gym-resin", "gym-mirror");

function Gallery({ seats, rows, y, scale }: {
  seats: number; rows: number; y: number; scale: number;
}) {
  const height = rows * 24 * scale;
  return (
    <g className="gym-gallery" transform={`translate(0 ${y})`}>
      <rect x="-410" y="-2" width="1460" height={height + 5} fill="#071125" />
      {banks.map((x, i) => (
        <g key={x} transform={`translate(${x} 0)`}>
          {Array.from({ length: rows }, (_, row) => (
            <StandRow key={row} x={-2 + row % 2 * 4} y={scale * (11 + row * 24)} width={224} scale={scale}
              seats={seats} offset={(i * 7 + row * 3) % 11} cheer={(row + i) % 2 === 1} />
          ))}
          <path d={`M227 0h15v${height}h-15Z`} fill="#16293a" />
          <path d={`M234 0v${height}`} stroke="#82929c" strokeWidth="12" strokeDasharray="1.2 4" />
          <path d={`M226 0v${height}M242 0v${height}`} stroke="#ffb965" strokeWidth="1.6" />
        </g>
      ))}
      <path d={`M-405 ${height}H1045`} stroke="#0a1422" strokeWidth="6" />
      <path d={`M-405 ${height}H1045`} stroke="#5993af" strokeWidth="1.3" />
    </g>
  );
}

function TVCamera({ x, side }: { x: number; side: 1 | -1 }) {
  return (
    <g className="gym-camera" transform={`translate(${x} 150) scale(${side} 1)`}>
      <ellipse rx="21" ry="3" fill="#030d17" opacity=".8" />
      <path d="M-14 0L-3 -33H2L14 0M0 -32V-1M-10 -10L0 -16L10 -10" fill="none" stroke="#799eba" strokeWidth="2" />
      <path d="M-14 -34V-47H8V-34Z M8 -43L17 -47V-34L8 -37Z" fill="#061120" stroke="#69899e" strokeWidth="1.2" />
      <path d="M-10 -47V-51H3V-47M-14 -41H-19V-37H-14" stroke="#adbfcc" strokeWidth="1.4" fill="none" />
      <path d="M16 -44V-37" stroke="#59e0fa" strokeWidth="2" />
      <circle cx="-9" cy="-42" r="1.8" fill="#ff6850" />
    </g>
  );
}

function HallCourt({ layout }: { layout: GymLayout }) {
  return (
    <g className="gym-mat">
      <defs>
        <linearGradient id="gym-resin" x2="0" y2="1">
          <stop stopColor="#0d2944" /><stop offset=".23" stopColor="#286f88" />
          <stop offset=".63" stopColor="#103752" /><stop offset="1" stopColor="#030e20" />
        </linearGradient>
        <radialGradient id="gym-canvas" r=".65">
          <stop stopColor="#3aafa7" /><stop offset=".6" stopColor="#126778" /><stop offset="1" stopColor="#07304d" />
        </radialGradient>
        <radialGradient id="gym-mirror">
          <stop stopColor="#b6ffff" stopOpacity=".65" /><stop offset="1" stopColor="#76d7f0" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* La lezione usa #gym-surface anche quando la cache nasconde i tracciati. */}
      <g id="gym-surface">
        <g ref={surface}>
          <rect x="-500" y="136" width="1640" height="90" fill="url(#gym-resin)" />
          {[-284, -146, 3, 140, 320, 500, 637, 786, 924].map((x) =>
            <ellipse key={x} cx={x} cy="148" rx="43" ry="66" fill="url(#gym-mirror)" opacity=".55" />)}
          {Array.from({ length: 19 }, (_, i) =>
            <path key={i} d={`M${320 + (i - 9) * 80} 137l${(i - 9) * 55} 75`} stroke="#8ad2dc" opacity=".2" />)}
        </g>
      </g>
      <path d="M-126 138H766L824 181V188H-184V181Z" fill="#020b18" />
      <path d="M-126 138H766L824 181H-184Z" stroke="#83e9e9" strokeWidth="1.6" fill="#0c253a" />
      <path d="M-180 185H820" stroke="#ffce7c" strokeWidth="2" strokeDasharray="40 6" />
      {layout.pairSpots.map((x) => (
        <g key={x} transform={`translate(${x + PAIR_GAP / 2} 154)`} className="gym-arena">
          <ellipse rx="78" ry="16" fill="url(#gym-canvas)" stroke="#eaca8c" strokeWidth="1.8" />
          <ellipse rx="72" ry="13" fill="none" stroke="#ddfff4" strokeWidth=".8" opacity=".7" />
          <path d="M-40 -5V5M40 -5V5" stroke="#f4e3ba" strokeWidth="2" />
        </g>
      ))}
      {layout.pairSpots.map((x) => <FloorCrest key={x} cx={x + PAIR_GAP / 2} dark />)}
      <path d="M-500 200H1140" stroke="#6692ad" opacity=".22" />
    </g>
  );
}

export const GymHall = memo(function GymHall({ layout, seats, contracts, formLogos }: {
  layout: GymLayout; seats: number; contracts: number; formLogos: string[];
}) {
  const full = layout.threshold >= 5_000;
  const open = layout.threshold >= 10_000;
  return (
    <g className={open ? "gym-palace has-dome" : "gym-palace"}>
      {open ? <GymDome /> : <HallRoof full={full} />}
      <rect x="-410" y={open ? 0 : -5} width="1460" height="145" fill="#06192e" />
      <g key={layout.threshold} ref={watchGallery}>
        {full ? <Gallery seats={seats} rows={4} y={open ? 0 : -4} scale={.57} /> : (
          <>
            <Gallery seats={seats} rows={2} y={4} scale={.77} />
            <path d="M-410 47H1050M-410 82H1050" stroke="#bf9258" strokeWidth="1.8" />
          </>
        )}
        <Gallery seats={seats} rows={2} y={88} scale={.92} />
      </g>
      <rect x="-410" y={open ? 0 : -5} width="1460" height="141" fill="#00091a" opacity=".53" />
      <g transform="translate(320 -24) scale(.78) translate(-320 0)">
        <OrderStandard />
      </g>
      <GymStandards logos={formLogos} hall />
      {!full && <g opacity=".83"><SponsorBoards contracts={contracts} y={62} /></g>}
      {[-366, 862].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <rect y="64" width="145" height="74" rx="2" fill="#071624" stroke="#4d7b91" strokeWidth="3" />
          <path d="M3 66H142M3 136H142" stroke="#f7be6d" strokeWidth="2" />
        </g>
      ))}
      <g transform="translate(935 103)" textAnchor="middle" fill="#ffdd9b" className="game-text">
        <image href="/assets/orders/onde.webp" x="-14" y="-32" width="28" height="34" />
        <text y="15" className="game-title" fontWeight="bold" fontSize="10" letterSpacing="1.6">ORDINE DELLE ONDE</text>
        <text y="26" fontSize="7" letterSpacing="3">GENOVA</text>
      </g>
      <HallCourt layout={layout} />
    </g>
  );
});

// Il tabellone resta vettoriale anche quando i fasci passano sul canvas.
export function HallDisplay({ contracts }: { contracts: number }) {
  return <g opacity=".83"><LedBand contracts={contracts} /></g>;
}

export function GymHallEffects({ threshold, contracts, showDisplay }: {
  threshold: number; contracts: number; showDisplay: boolean;
}) {
  const full = threshold >= 5_000;
  const open = threshold >= 10_000;
  return (
    <g className="gym-hall-effects">
      {!open && <GymSkylight full={full} />}
      {full && showDisplay && <HallDisplay contracts={contracts} />}
      <HallLighting full={full} open={open} />
      {full && <><TVCamera x={-199} side={1} /><TVCamera x={839} side={-1} /></>}
    </g>
  );
}
