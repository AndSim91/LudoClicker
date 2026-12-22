import { memo } from "react";
import { GenoaHarbor } from "../../harbor/GenoaHarbor";
import { frameHarbor } from "../../harbor/harborGeometry";
import { SportLight } from "../AthleteLights";
import { cacheVectorInFrame } from "../staticSvgCache";
import type { WorkshopSetup } from "./workshopModel";

// Posizione sul palco, dimensioni e origine del ritaglio in arredi.webp (scala 2x).
const parts = {
  supplier: [222, 19, 210, 249, 0, 0],
  hanging: [521, -3, 399, 243, 215, 0],
  finished: [171, 4, 914, 235, 0, 254],
  peg: [764, 24, 264, 162, 0, 494],
  sign: [824, 12, 151, 158, 269, 494],
  banner: [392, 142, 71, 146, 425, 494],
  jukebox: [1062, 67, 108, 133, 501, 494],
  table: [561, 187, 501, 129, 0, 661],
  log: [782, 91, 178, 128, 506, 661],
  front: [0, 188, 270, 128, 689, 661],
  list: [924, 34, 98, 118, 0, 795],
  kit: [100, 206, 214, 110, 103, 795],
  cabinets: [574, 225, 475, 91, 322, 795],
  storage: [573, 151, 284, 82, 0, 918],
  spools: [1069, 123, 98, 76, 289, 918],
  cartons: [1061, 196, 111, 76, 392, 918],
  tester: [719, 140, 75, 63, 508, 918],
  tea: [955, 161, 75, 52, 588, 918],
  dock: [221, 237, 210, 39, 668, 918],
  parts: [852, 278, 207, 38, 0, 1005],
  mat: [586, 190, 389, 35, 212, 1005],
} as const;

export const Part = memo(function Part({ name }: { name: keyof typeof parts }) {
  const [x, y, width, height, left, top] = parts[name];
  return (
    <svg
      data-part={name}
      x={x}
      y={y}
      width={width}
      height={height}
      viewBox={`${left} ${top} ${width} ${height}`}
      overflow="hidden"
    >
      <use href="#of-furniture" />
    </svg>
  );
});

const rack = [
  { kind: "long", x: 265, y: 209, color: "#139de9" },
  { kind: "long", x: 296, y: 209, color: "#4adca7" },
  { kind: "dual", x: 327, y: 193, color: "#f052a0" },
  { kind: "dual", x: 354, y: 193, color: "#f052a0" },
  { kind: "staff", x: 388, y: 141, color: "#31b8e4" },
] as const;

// Il ritaglio comprende i cinque posti e gli aloni anche con la staffa.
// La quantità cambia spesso, misurare il gruppo forzerebbe il layout a ogni consegna.
function cacheRack(group: SVGGElement | null) {
  if (group) return cacheVectorInFrame(group, { x: 220, y: 0, width: 220, height: 280 });
}

const SwordRack = memo(function SwordRack({ stock, supplier }: Pick<WorkshopSetup, "stock" | "supplier">) {
  return (
    <>
      {supplier && (
        <>
          <Part name="supplier" />
          <Part name="dock" />
          <Part name="cartons" />
        </>
      )}
      <g id="of-stock" key={stock} ref={stock ? cacheRack : undefined} strokeLinecap="round" strokeLinejoin="round">
        <style>{"#of-stock .sport-glow { filter: drop-shadow(0 0 2px currentColor) }"}</style>
        {rack.slice(0, stock).map(({ x, y, color, kind }) => (
          <g key={x} transform={`translate(${x} ${y}) scale(2.84)`}>
            <SportLight kind={kind} x={0} y={0} angle={0} color={color} held={false} />
          </g>
        ))}
      </g>
      {supplier && (
        <g id="of-indicators">
          {rack.map(({ x }, i) => (
            <rect
              key={x}
              x={x - 6}
              y="253"
              width="13"
              height="5"
              rx="2"
              fill={i < stock ? "#5afee4" : "#1c344b"}
            />
          ))}
        </g>
      )}
    </>
  );
});

function Jukebox() {
  return (
    <>
      <Part name="jukebox" />
      <g id="of-disc">
        <circle r="14" stroke="#324356" strokeWidth="1.8" fill="none" />
        <circle r="7" fill="#fa8b4e" />
        <path d="M-2 -17L-8 -9M6 9L13 12" stroke="#afebdf" strokeWidth="3" />
      </g>
      <g id="of-music">
        {Array.from({ length: 10 }, (_, i) => (
          <rect
            key={i}
            x={1090 + 5.1 * i}
            y="149"
            width="3.8"
            height="12"
            rx="1.6"
            fill={i % 3 ? "#ffbb6c" : "#54e6d6"}
          />
        ))}
      </g>
    </>
  );
}

const windowView = frameHarbor(-207, 3, 402, { left: 13, bottom: 218 });

const Window = memo(function Window() {
  return (
    <>
      <g clipPath="url(#of-window)">
        <GenoaHarbor {...windowView.frame} bounds={windowView.bounds} lights="stars" water={false} />
        <rect width="195" height="218" fill="url(#of-dusk)" />
        <g transform={`translate(${windowView.lamp.x} ${windowView.lamp.y})`}>
          <path id="of-beam" d="M0 0L131 -22V17Z" fill="#fff4b1" opacity=".4" />
          <circle id="of-light" r="18" fill="url(#of-halo)" />
        </g>
        <g id="of-ferry">
          <path d="M-25 -1H22L17 6H-15Z" fill="#102442" />
          <path d="M-11 -2L-5 -11H12L16 -2Z" fill="#eee7c2" />
          <path d="M-4 -7H11" stroke="#245782" strokeWidth="3" />
          <path d="M-41 7H9" stroke="#ffdda5" strokeWidth="1.5" />
        </g>
        <g id="of-tide">
          {Array.from({ length: 18 }, (_, i) => (
            <rect
              key={i}
              x={14 + ((i * 61) % 168)}
              y={163 + ((i * 19) % 49)}
              width={4 + ((i * 11) % 14)}
              height="1.6"
              rx=".8"
              fill={i % 3 ? "#89def6" : "#ffe288"}
            />
          ))}
        </g>
      </g>
    </>
  );
});

export function WorkshopArt({ setup }: { setup: WorkshopSetup }) {
  return (
    <>
      <defs>
        <image
          id="of-furniture"
          href="/assets/attrezzatura/arredi.webp"
          width="1024"
          height="1043"
        />
        <clipPath id="of-window">
          <path d="M13 144L15 133L30 130V96H78V217H13Z M86 16Q124 9 158 30V89H86Z M86 96H158V217H86Z
            M166 96H194V217H166Z M166 34L179 47L166 75Z M168 88L184 53Q194 67 194 88Z
            M44 88L36 71L70 88Z M45 71L59 73L54 56L64 61L67 37L78 36V88Z" />
        </clipPath>
        <linearGradient id="of-dusk" x2="0" y2="1">
          <stop stopColor="#643e78" stopOpacity=".33" />
          <stop offset=".54" stopColor="#ff9456" stopOpacity=".28" />
          <stop offset="1" stopColor="#ffbb65" stopOpacity=".05" />
        </linearGradient>
        <linearGradient id="of-iron" x2=".25" y2="1">
          <stop stopColor="#6497a5" />
          <stop offset=".21" stopColor="#27516a" />
          <stop offset=".64" stopColor="#11263d" />
          <stop offset=".91" stopColor="#1a4059" />
          <stop offset="1" stopColor="#678696" />
        </linearGradient>
        <linearGradient id="of-brass" x2=".6" y2=".7">
          <stop stopColor="#9f4521" />
          <stop offset=".27" stopColor="#ffbf52" />
          <stop offset=".44" stopColor="#fff5a2" />
          <stop offset=".65" stopColor="#bf5f25" />
          <stop offset="1" stopColor="#5a3023" />
        </linearGradient>
        <linearGradient id="of-copper">
          <stop stopColor="#64322a" />
          <stop offset=".27" stopColor="#af6438" />
          <stop offset=".39" stopColor="#ffb965" />
          <stop offset=".62" stopColor="#984627" />
          <stop offset="1" stopColor="#42292c" />
        </linearGradient>
        <linearGradient id="of-chrome">
          <stop stopColor="#507a96" />
          <stop offset=".25" stopColor="#c1d9cf" />
          <stop offset=".37" stopColor="#fff5ca" />
          <stop offset=".68" stopColor="#54728c" />
          <stop offset="1" stopColor="#162940" />
        </linearGradient>
        <linearGradient id="of-glass" x2=".3" y2="1">
          <stop stopColor="#dffff3" />
          <stop offset=".26" stopColor="#51e5e3" />
          <stop offset=".54" stopColor="#1482a4" />
          <stop offset="1" stopColor="#102b51" />
        </linearGradient>
        <radialGradient id="of-warm">
          <stop stopColor="#fff6a8" />
          <stop offset=".17" stopColor="#ffbe58" stopOpacity=".8" />
          <stop offset=".5" stopColor="#ff8035" stopOpacity=".39" />
          <stop offset="1" stopColor="#fa5127" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="of-halo">
          <stop stopColor="#fffed7" />
          <stop offset=".14" stopColor="#fff8b6" stopOpacity=".9" />
          <stop offset=".5" stopColor="#ffb638" stopOpacity=".36" />
          <stop offset="1" stopColor="#fc412b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="of-azure">
          <stop stopColor="#75ffff" />
          <stop offset=".29" stopColor="#11bef2" stopOpacity=".69" />
          <stop offset="1" stopColor="#227eff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="of-rim" r=".66">
          <stop offset=".46" stopColor="#081328" stopOpacity="0" />
          <stop offset=".81" stopColor="#070d24" stopOpacity=".16" />
          <stop offset="1" stopColor="#040c20" stopOpacity=".77" />
        </radialGradient>
        <pattern id="of-wrap" width="7" height="7" patternUnits="userSpaceOnUse">
          <path d="M0 0L7 7M7 0L0 7" stroke="#181624" strokeWidth="2" />
        </pattern>
        <path
          id="of-star"
          d="M0 -10L1.7 -1.7L10 0L1.7 1.7L0 10L-1.7 1.7L-10 0L-1.7 -1.7Z"
          fill="#ffffd5"
        />
      </defs>
      <image href="/assets/attrezzatura/officina.webp" x="-720" width="2640" height="316" />
      <Window />
      <SwordRack stock={setup.stock} supplier={setup.supplier} />
      {setup.rollup && <Part name="banner" />}
      {setup.jukebox ? <Jukebox /> : <Part name="spools" />}
      <Part name={setup.kit ? "peg" : "sign"} />
      {setup.checklist && <Part name="list" />}
      {setup.complete && <Part name="finished" />}
      <g id="of-hanging">
        <Part name="hanging" />
      </g>
      <g id="of-dust">
        {Array.from({ length: 34 }, (_, i) => (
          <circle
            key={i}
            cx={(i < 24 ? 545 : 22) + ((i * 167) % 307)}
            cy={48 + ((i * 131) % 184)}
            r={0.63 + (i % 5) * 0.24}
            fill={i < 24 ? "#ffeda1" : "#ffbd6a"}
          />
        ))}
      </g>
    </>
  );
}
