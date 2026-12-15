import { memo } from "react";
import type { ReptileSector } from "../../game/types";

/** Pianta del palazzetto. Le sagome restano sotto gli imprevisti e non ricevono tocchi. */
const drawings: Record<ReptileSector, string> = {
  social: "M20 17h57v35H20zM24 21h49v27H24zM48 52v6m-10 0h20M12 63h76v6H12zM18 69v8m64-8v8M40 29l13 6-13 6zM61 27h7m-7 5h4M84 26v14m-4-7a4 4 0 0 0 8 0v-7a4 4 0 0 0-8 0zM77 36a7 7 0 0 0 14 0m-7 7v9m-6 0h12",
  instructors: "M16 19h68v32H16zM22 25h23v20H22zm33 0h23v20H55zM28 34a5 6 0 1 0 10 0 5 6 0 1 0-10 0M63 30h5v10m-5 0h10M50 30v2m0 5v2M10 58h80v8H10zM15 66v10m70-10v10M27 58v-7m46 7v-7M41 66v7h18v-7",
  events: "M16 73V26h68v47M10 18h80v10H10zM22 73V33h56v40M35 42h30v18H35zM45 42v5m0 4v2m0 4v3M51 48h9m-9 5h6M5 74h90M8 53v16m84-16v16M4 51h8m76 0h8M8 55q4 7 8 0m68 0q4 7 8 0",
  equipment: "M18 72h64l6 6H12zM26 72V39h48v33M21 39h58v6H21zM34 39V14h5v25m8 0V9h6v30m8 0V14h5v25M34 45v16h5V45m8 0v22h6V45m8 0v16h5V45M33 53h7m6 5h8m6-5h7",
  gadget: "M13 29l7-14h60l7 14zM13 29a9 8 0 0 0 18 0 10 8 0 0 0 19 0 10 8 0 0 0 19 0 9 8 0 0 0 18 0M31 29l4-14m15 14V15m19 14-4-14M20 37v38h60V37M16 60h68v5H16zM42 40h16q-1 13-8 13t-8-13m8 13v6m-7 0h14M42 42h-6q1 7 8 6m14-6h6q-1 7-8 6",
};

export const ReptileZoneArt = memo(function ReptileZoneArt({ sector }: { sector: ReptileSector }) {
  return (
    <svg viewBox="0 0 100 90" className="reptile-zone-art" aria-hidden="true">
      <path d={drawings[sector]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
});
