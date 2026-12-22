import { useId, type ReactNode, type Ref } from "react";
import { GenoaHarbor } from "../../harbor/GenoaHarbor";
import { HARBOR, frameHarbor } from "../../harbor/harborGeometry";
import { glazing, skylight, type GymWindow } from "./gymWindows";

export function GymGlazing({ opening, children, bars }: {
  opening: GymWindow;
  children: ReactNode;
  bars?: Ref<SVGGElement>;
}) {
  const id = useId();
  const { path, thickness, bars: grid, height } = glazing(opening);
  const gold = opening.kind !== "room";
  return (
    <>
      <defs>
        <clipPath id={id}><path d={path} /></clipPath>
        <linearGradient id={id + "-glass"} x2="1" y2=".45">
          <stop stopColor="#90d5ff" stopOpacity=".14" />
          <stop offset=".25" stopColor="#d2edff" stopOpacity=".28" />
          <stop offset=".26" stopColor="#79caff" stopOpacity=".07" />
          <stop offset=".53" stopColor="#80b3e3" stopOpacity=".1" />
          <stop offset=".54" stopColor="white" stopOpacity=".28" />
          <stop offset=".57" stopColor="white" stopOpacity=".26" />
          <stop offset=".58" stopColor="#aee9ff" stopOpacity=".05" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id})`}>
        {children}
        {grid && (
          <g ref={bars} pointerEvents="none">
            <rect width={opening.w} height={height} fill={`url(#${id}-glass)`} />
            <path d={grid} stroke="#091e32" strokeWidth={thickness} />
            <path d={grid} stroke="#63859a" strokeOpacity=".7" strokeWidth="1" />
          </g>
        )}
      </g>
      <path d={path} fill="none" stroke="#041729" strokeWidth={gold ? 5 : 3} />
      <path d={path} fill="none" stroke={gold ? "#ecb970" : "#386789"} strokeWidth="1.3" />
    </>
  );
}

// Come nella cupola, la seconda inquadratura avvicina la Lanterna alla luna.
export function GymSkylight({ full }: { full: boolean }) {
  const opening = skylight(full);
  const scale = opening.w / HARBOR.width;
  const bottom = 10 + opening.h / scale;
  const edge = 975;
  const shore = frameHarbor(741, 0, 393, { left: edge, bottom });
  const id = useId();
  return (
    <g className="gym-skylight" transform={`translate(${opening.x} ${opening.y})`}>
      <GymGlazing opening={opening}>
        <g transform={`scale(${scale}) translate(0 -10)`}>
          <defs>
            <linearGradient id={id}>
              <stop stopColor="black" /><stop offset=".39" stopColor="white" />
              <stop offset=".82" stopColor="white" /><stop offset="1" stopColor="black" />
            </linearGradient>
            <mask id={id + "-edge"} maskUnits="userSpaceOnUse" x={edge} y="0" width="160" height="144">
              <rect x={edge} width="160" height="144" fill={`url(#${id})`} />
            </mask>
          </defs>
          <GenoaHarbor width={HARBOR.width} height={HARBOR.height} bounds={{ left: 0, bottom }} lights="stars" water={false} />
          <g mask={`url(#${id}-edge)`}>
            <GenoaHarbor {...shore.frame} bounds={shore.bounds} water={false} />
          </g>
        </g>
      </GymGlazing>
    </g>
  );
}
