import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { HarborLights, HarborStars } from "./HarborLights";
import { HARBOR, type WindowBounds } from "./harborGeometry";
import { HarborWater } from "./HarborWater";
import { LanternaMark } from "./LanternaMark";
import "./genoaHarbor.css";

type Props = ComponentPropsWithoutRef<"svg"> & {
  animated?: boolean;
  bounds?: WindowBounds;
  /** "stars" lascia alla scena il fascio sincronizzato. false lascia anche il cielo. */
  lights?: boolean | "stars";
  /** Le finestre sulla banchina includono traghetto e riflessi, con le creste fuori campo. */
  water?: boolean | "quay";
  /** Sagome immerse, sotto i riflessi e le onde del porto. */
  underwater?: ReactNode;
  /** Soggetti sugli scogli a sinistra, fra il traghetto e le creste in primo piano. */
  rockyShore?: ReactNode;
};
const { panorama } = HARBOR;

function BigoLift() {
  return (
    <svg x="136" y="403" width="48" height="160" overflow="hidden">
      <g className="genoa-lift">
        <path d="M-3 -132V0M3 -132V0" stroke="#c9dded" strokeWidth="1.3" />
        <path d="M-17 0L0 -16L17 0Z" fill="none" stroke="#90c2d9" strokeWidth="2" />
        <path d="M-18 0H18V14H-18Z" fill="#07192f" />
        <path d="M-18 1H18M-18 13H18" stroke="#c4f6ff" strokeWidth="2.5" />
        <path d="M-16 6.5H16" stroke="#ffdd8a" strokeWidth="6" strokeDasharray="3 2" />
      </g>
    </svg>
  );
}

/** Panorama 16:9 per sfondi HTML e scene SVG. Gli oggetti della scena ospite
 * usano lo stesso spazio 1440 × 810. Inquadratura e transizioni restano al chiamante. */
export function GenoaHarbor({ animated = true, lights = true, water = true, bounds, className = "", underwater, rockyShore, children, ...props }: Props) {
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${HARBOR.width} ${HARBOR.height}`} preserveAspectRatio="xMidYMax meet"
      className={`genoa-harbor ${className}`} data-animated={animated} {...props}>
      <image href={panorama} width={HARBOR.width} height={HARBOR.height} />
      <LanternaMark />
      {lights === "stars" ? <HarborStars bounds={bounds} /> : lights && <HarborLights bounds={bounds} />}
      {(!bounds || (bounds.left <= 136 + 48 && bounds.bottom >= 403)) && <BigoLift />}
      {underwater}
      {water && <HarborWater rockyShore={rockyShore} waves={water !== "quay"} bounds={bounds} />}
      {children}
    </svg>
  );
}

// Ritagli del panorama originale (2880 × 1620), disposti su un cielo 1280 × 800.
// Ogni nuvola si sposta con il suo ritaglio, senza scoprire il profilo della città.
function skyCrop(x: number, y: number, w: number, h: number, left: number, top: number, width: number) {
  return {
    left: `${left / 1280 * 100}%`,
    top: `${top / 800 * 100}%`,
    width: `${width / 1280 * 100}%`,
    aspectRatio: `${w} / ${h}`,
    backgroundImage: `url("${panorama}")`,
    backgroundSize: `${2880 / w * 100}% ${1620 / h * 100}%`,
    backgroundPosition: `${x / (2880 - w) * 100}% ${y / (1620 - h) * 100}%`,
  };
}

export function GenoaSky() {
  return (
    <div className="genoa-sky" aria-hidden="true">
      <div style={skyCrop(652, 2, 1516, 806, -142, -21, 1610)} />
      <div className="genoa-moon" style={skyCrop(0, 0, 900, 480, -64, -15, 644)} />
      <div className="genoa-high" style={skyCrop(2240, 0, 640, 300, 731, -9, 570)} />
      <div className="genoa-east" style={skyCrop(2580, 475, 300, 348, 996, 202, 314)} />
      <div className="genoa-west" style={skyCrop(0, 476, 540, 251, -17, 317, 514)} />
      <svg className="genoa-harbor" data-animated="true" viewBox="0 0 1440 810">
        <HarborStars />
      </svg>
    </div>
  );
}
