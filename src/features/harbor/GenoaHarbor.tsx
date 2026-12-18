import type { ComponentPropsWithoutRef } from "react";
import { HarborLights } from "./HarborLights";
import { HarborWater } from "./HarborWater";
import { LanternaMark } from "./LanternaMark";
import "./genoaHarbor.css";

type Props = ComponentPropsWithoutRef<"svg"> & { animated?: boolean };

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
export function GenoaHarbor({ animated = true, className = "", children, ...props }: Props) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 810" preserveAspectRatio="xMidYMax meet"
      className={`genoa-harbor ${className}`} data-animated={animated} {...props}>
      <image href="/assets/genova-notte.webp" width="1440" height="810" />
      <LanternaMark />
      <HarborLights />
      <BigoLift />
      <HarborWater />
      {children}
    </svg>
  );
}
