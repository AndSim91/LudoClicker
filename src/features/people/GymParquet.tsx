import { cacheVector } from "./staticSvgCache";
import { PAIR_GAP, type GymLayout } from "./gymHall";
import { GymTapeRing } from "./GymTapeRing";

const boards = Array.from({ length: 10 }, (_, row) => {
  const y = 131 + row * 3.2 + row * row * .54;
  const h = 3.74 + row * 1.08;
  return { y, h, joints: Array.from({ length: 14 }, (_, i) => (i - 7) * (89 + row * 6) + 320 + row * 51 % 92) };
});

export function FloorCrest({ cx, dark = false }: { cx: number; dark?: boolean }) {
  return (
    <g className="gym-floor-crest" transform={`translate(${cx} 154) scale(1 .42)`}>
      {dark && <ellipse rx="23" ry="25" fill="#05172a" opacity=".76" />}
      <image href="/assets/orders/onde.webp" x="-18" y="-24" width="36" height="48" preserveAspectRatio="xMidYMid meet"
        style={dark ? undefined : { filter: "brightness(.08)", opacity: .9 }} />
    </g>
  );
}

export function GymParquet({ layout }: { layout: GymLayout }) {
  return (
    <g className="gym-parquet">
      <defs>
        <linearGradient id="gym-maple" x2="0" y2="1">
          <stop stopColor="#613325" /><stop offset=".13" stopColor="#cd8750" />
          <stop offset=".32" stopColor="#edb370" /><stop offset=".63" stopColor="#c97b43" />
          <stop offset="1" stopColor="#6d341f" />
        </linearGradient>
        <radialGradient id="gym-polish">
          <stop stopColor="#fff6c1" stopOpacity=".78" />
          <stop offset="1" stopColor="#ffde8e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gym-corners">
          <stop stopColor="#130f21" stopOpacity=".78" />
          <stop offset=".32" stopColor="#511c11" stopOpacity="0" />
          <stop offset=".68" stopColor="#511c11" stopOpacity="0" />
          <stop offset="1" stopColor="#130f21" stopOpacity=".78" />
        </linearGradient>
        <pattern id="gym-grain" width="132" height="16" patternUnits="userSpaceOnUse">
          <path d="M0 1h55m8 0h19M7 3h89M74 6h58M21 7h30m-20 1h33M0 11h62M75 10h42M99 13h22M13 14h66"
            stroke="#ffedc6" strokeWidth=".52" opacity=".34" />
          <path d="M12 5h99M29 12h52M0 9h12M75 15h57" stroke="#873913" strokeWidth=".55" opacity=".32" />
        </pattern>
      </defs>
      <g id="gym-surface">
        <rect x="-410" y="131" width="1460" height="88" fill="url(#gym-maple)" />
        <g ref={cacheVector}>
          {boards.map(({ y, h, joints }, row) => (
            <g key={row}>
              <path d={`M-410 ${y}H1050`} stroke="#663219" opacity=".45" strokeWidth=".75" />
              <path d={`M-410 ${y + 1}H1050`} stroke="#ffe0a2" opacity=".43" strokeWidth=".65" />
              {joints.map((x, i) => (
                <path key={i} d={`M${x} ${y}l${(x - 320) * .044} ${h}h${(89 + row * 6) * 1.044}l${(320 - x - 89 - row * 6) * .044} ${-h}`}
                  fill={(row * 7 + i * 5) % 4 ? "#793620" : "#ffda84"} fillOpacity={(row + i * 7) % 5 * .047}
                  stroke="#542717" strokeOpacity=".19" strokeWidth=".62" />
              ))}
            </g>
          ))}
        </g>
        <rect x="-410" y="131" width="1460" height="88" fill="url(#gym-grain)" />
        {[50, 154, 258, 382, 486, 590].map((x) => (
          <g key={x}>
            <path d={`M${x - 32} 133h64l${(x - 288) * .33} 62h-85Z`} fill="#fff5c3" opacity=".11" />
            <ellipse cx={x} cy="163" rx="33" ry="49" fill="url(#gym-polish)" opacity=".74" />
          </g>
        ))}
        <rect x={layout.frame.x - 12} y="131" width={layout.frame.w + 24} height="82" fill="url(#gym-corners)" />
        <path d="M-400 187H1040M-400 190H1040" stroke="#5d2a1e" strokeWidth="1.4" opacity=".63" />
      </g>
      {layout.pairSpots.map((x) => <GymTapeRing key={x} cx={x + PAIR_GAP / 2} black />)}
      {layout.pairSpots.map((x, i) => (i === 0 || layout.threshold >= 1_000) && <FloorCrest key={x} cx={x + PAIR_GAP / 2} />)}
      {layout.judgeXs.flat().map((cx) => <ellipse key={cx} cx={cx} cy="150" rx="18" ry="3" fill="#3c160c" opacity=".49" />)}
    </g>
  );
}
