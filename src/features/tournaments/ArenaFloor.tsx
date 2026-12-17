import { useId } from "react";

const surfaces = {
  national: { tape: "#f4be71", center: "#349aa6", rim: "#125c77" },
  champions: { tape: "#8ff9ff", center: "#5471ac", rim: "#24275f" },
  chronicles: { tape: "#ffd078", center: "#275b87", rim: "#153863" },
};

/** Il cerchio resta a filo del pavimento. Le linee e i riflessi seguono la
 * prospettiva del campo, lasciando libero il piano delle due luci. */
export function ArenaFloor({ level }: { level: keyof typeof surfaces }) {
  const id = useId();
  const epic = level === "chronicles";
  const { tape, center, rim } = surfaces[level];
  return (
    <g>
      <defs>
        <linearGradient id={id + "-floor"} x2="0" y2="1">
          <stop stopColor="#041120" />
          <stop offset=".23" stopColor={epic ? "#14244b" : "#184562"} />
          <stop offset="1" stopColor="#020c1d" />
        </linearGradient>
        <radialGradient id={id + "-mat"} r=".6">
          <stop stopColor={center} />
          <stop offset=".6" stopColor={rim} />
          <stop offset="1" stopColor={epic ? "#081633" : "#05243d"} />
        </radialGradient>
        <radialGradient id={id + "-wash"}>
          <stop stopColor="#c8ffff" stopOpacity=".4" />
          <stop offset="1" stopColor="#7ae9ff" stopOpacity="0" />
        </radialGradient>
        <pattern id={id + "-grain"} width="104" height="9" patternUnits="userSpaceOnUse">
          <path d="M1 2h34m6 0h4m-36 3h54M74 6h20M62 1h13M24 7h12" stroke="#bae8ff" strokeWidth=".6" />
        </pattern>
      </defs>
      <rect y="168" width="640" height="132" fill={`url(#${id}-floor)`} />
      <path d="M0 169H640M0 171H640" stroke="#70b8d2" strokeWidth=".7" opacity=".58" />
      {[-1, 1].map(side => (
        <g key={side} transform={`translate(320 0) scale(${side} 1)`}>
          <path d="M154 172L300 300M222 172L320 230M0 190H320M0 252H320" stroke="#84c9e6" fill="none" opacity=".12" />
          <ellipse cx="198" cy="208" rx="100" ry="36" fill={`url(#${id}-wash)`} />
        </g>
      ))}
      <ellipse className={epic ? "fd-ring is-epic" : "fd-ring"} cx="320" cy="236" rx="250" ry="52"
        fill={`url(#${id}-mat)`} stroke={tape} strokeWidth={epic || level === "champions" ? 2.8 : 2} />
      <rect y="171" width="640" height="129" fill={`url(#${id}-grain)`} opacity=".11" />
      <g fill="none" stroke={tape} opacity=".42">
        <ellipse cx="320" cy="236" rx="241" ry="49" strokeWidth=".75" />
        <ellipse cx="320" cy="236" rx="234" ry="47" strokeDasharray={epic ? "2 4" : "1 12"} strokeWidth="1.6" />
        <path d="M320 184v9m0 85v10M70 236h16m468 0h16" strokeWidth="2" />
      </g>
      <g transform="translate(320 237) scale(1 .26)" opacity=".37">
        <circle r="63" stroke="#ecfffe" strokeWidth="1.5" fill="#041e34" />
        <image href="/assets/orders/onde.webp" x="-39" y="-52" width="78" height="104" preserveAspectRatio="xMidYMid meet" />
      </g>
    </g>
  );
}
