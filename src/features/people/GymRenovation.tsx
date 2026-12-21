import { vectorWithDefs } from "./staticSvgCache";

const fixtures = vectorWithDefs("gym-enamel");

/** Fresh paint over the same two-tone wall. Keep the original conduits,
 * window and (until group training) the radiator in their original positions. */
export function Door() {
  return (
    <g transform="translate(-2 58)">
      <defs>
        <linearGradient id="gym-door-steel">
          <stop stopColor="#0d1d2b" />
          <stop offset=".38" stopColor="#446477" />
          <stop offset="1" stopColor="#102737" />
        </linearGradient>
        <linearGradient id="gym-door-pane" x2="0" y2="1">
          <stop stopColor="#553e31" />
          <stop offset="1" stopColor="#d39a55" />
        </linearGradient>
      </defs>
      <rect x="14" y="-10" width="21" height="8" rx=".8" fill="#12554c" stroke="#041927" />
      <path d="M22 -3h-5v-6h5M24 -6h8m-3 -2 3 2-3 2" stroke="#bcead3" fill="none" strokeWidth=".95" />
      <path d="M-1 81V-1H49V81" fill="#071729" stroke="#020916" strokeWidth="2" />
      <path d="M1 81V1H47V81" fill="none" stroke="#3b5565" strokeWidth="2.4" />
      <rect x="4" y="4" width="40" height="77" fill="#112d42" stroke="#041220" />
      {[7, 19, 31].map((x) => (
        <g key={x}>
          <rect x={x} y="7" width="10" height="11" fill="url(#gym-door-pane)" stroke="#041321" strokeWidth="1.5" />
          <path d={`M${x + 1} 12l4-4h3l-7 7Z`} fill="#fff5ce" opacity=".17" />
        </g>
      ))}
      <rect x="8" y="22" width="32" height="48" rx="1" stroke="#041623" strokeWidth="1.4" fill="#0c253a" />
      <path d="M8 71H41V22" stroke="#345168" fill="none" />
      <path d="M6 74H42V79H6Z" fill="url(#gym-door-steel)" />
      <path d="M4 13v6m0 36v6" stroke="#7993a1" strokeWidth="1.6" />
      <rect x="37" y="39" width="4" height="11" fill="url(#gym-door-steel)" stroke="#031422" />
      <path d="M31 43h8" stroke="#efd5a2" strokeWidth="2" strokeLinecap="round" />
      <path d="M4 81H44" stroke="#ffd889" opacity=".79" />
    </g>
  );
}

export function CoolingUnit({ x }: { x: number }) {
  return (
    <g className="gym-ac" opacity=".76" transform={`translate(${x} 23)`}>
      <rect x="-37" y="3" width="74" height="21" rx="3" fill="#020b16" opacity=".46" />
      <rect x="-36" width="72" height="20" rx="2.7" fill="url(#gym-enamel)" stroke="#162d42" />
      <path d="M-33 1.4H33" stroke="#819eab" />
      <path d="M-33 13H33L30 19H-30Z" fill="#132d43" />
      <path d="M-31 16H31M-29 18H29" stroke="#486477" strokeWidth=".9" />
      <rect x="-5" y="6" width="10" height="2" rx="1" fill="#758f9f" />
      <circle cx="29" cy="9" r="1.25" fill="#62c3af" />
    </g>
  );
}

export function GymRenovation({ cooled }: { cooled: boolean }) {
  // Leave the glazing and radiator visible through the fresh paint.
  const openings = "M589 16H710V97H589Z" + (cooled ? "" : "M616 104H680V140H616Z");
  return (
    <g className="gym-renovation">
      <defs>
        <linearGradient id="gym-paint" x2="0" y2="1">
          <stop stopColor="#041627" />
          <stop offset=".2" stopColor="#0c293e" />
          <stop offset=".69" stopColor="#13344a" />
          <stop offset=".69" stopColor="#39747a" />
          <stop offset=".72" stopColor="#316769" />
          <stop offset=".72" stopColor="#0d353c" />
          <stop offset="1" stopColor="#05242e" />
        </linearGradient>
        <radialGradient id="gym-wash">
          <stop stopColor="#ffcd84" stopOpacity=".22" />
          <stop offset="1" stopColor="#ffc376" stopOpacity="0" />
        </radialGradient>
        <pattern id="gym-plaster" width="120" height="120" patternUnits="userSpaceOnUse">
          <image href="/assets/ander-games/grana.svg" width="120" height="120" />
        </pattern>
        <linearGradient id="gym-enamel" x2="0" y2="1">
          <stop stopColor="#5d788b" />
          <stop offset=".33" stopColor="#688699" />
          <stop offset=".76" stopColor="#476275" />
          <stop offset="1" stopColor="#2b495f" />
        </linearGradient>
      </defs>
      <path d={`M-220 9H860V140H-220Z${openings}`} fillRule="evenodd" fill="url(#gym-paint)" />
      <rect x="-220" y="9" width="1080" height="130" fill="url(#gym-plaster)" opacity=".32" />
      <ellipse cx="320" cy="69" rx="232" ry="76" fill="url(#gym-wash)" />
      <path d="M-220 138H860" stroke="#031423" strokeWidth="4" />
      <path d="M-220 136H860" stroke="#33535c" />
      <g key={String(cooled)} ref={fixtures}>
        {[-39, 65, 575, 719].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M0 0V140" stroke="#030d17" strokeWidth="13" />
            <path d="M0 0V140" stroke="#102a40" strokeWidth="10" />
            <path d="M-4 0V139" stroke="#23465c" />
            <rect x="-7" y="49" width="14" height="6" fill="#192f41" stroke="#030e1e" />
            <path d="M-4 52h1m6 0h1" stroke="#94a7a9" strokeWidth="1.6" />
          </g>
        ))}
        <Door />
        {cooled && <><CoolingUnit x={123} /><CoolingUnit x={517} /></>}
      </g>
    </g>
  );
}
