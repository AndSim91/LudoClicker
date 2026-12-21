import { GymSkylight } from "./gymView/GymGlazing";

/** Travature curve e lucernari del palazzetto coperto. */
export function HallRoof({ full }: { full: boolean }) {
  const top = full ? -107 : -82;
  return (
    <g className="gym-roof">
      <defs>
        <linearGradient id="gym-vault" x2="0" y2="1">
          <stop stopColor="#061726" /><stop offset=".42" stopColor="#246782" />
          <stop offset="1" stopColor="#081930" />
        </linearGradient>
        <pattern id="gym-steel" width="48" height="22" patternUnits="userSpaceOnUse" y="-25">
          <path d="M0 0L24 21L48 0M0 21V0" fill="none" stroke="#487893" strokeWidth="2" />
          <path d="M0 2L24 23" stroke="#81bbcc" strokeWidth=".8" />
        </pattern>
      </defs>
      <rect x="-500" y="-116" width="1640" height="135" fill="url(#gym-vault)" />
      {Array.from({ length: 19 }, (_, i) => {
        const x = 320 + (i - 9) * 90;
        const end = 320 + (i - 9) * 58;
        return (
          <g key={i}>
            <path d={`M${x - 37} ${top}H${x + 37}L${end + 22} -18H${end - 22}Z`}
              fill={i % 3 ? "#0e2e47" : "#286887"} stroke="#325a73" />
            <path d={`M${x - 25} ${top + 8}L${end - 15} -19M${x + 25} ${top + 8}L${end + 15} -19`}
              stroke="#67a6bf" strokeWidth=".75" opacity=".62" />
            <path d={`M${x - 44} ${top}L${end - 28} -14`} stroke="#061120" strokeWidth="8" />
            <path d={`M${x - 42} ${top}L${end - 26} -14`} stroke="#56849d" strokeWidth="1.5" />
          </g>
        );
      })}
      {[0, 22].map((dy) => (
        <g key={dy} transform={`translate(0 ${dy})`}>
          <path d={`M-425 -8Q320 ${top * 2} 1065 -8`} stroke="#051226" strokeWidth="11" fill="none" />
          <path d={`M-425 -6Q320 ${top * 2 + 2} 1065 -6`} stroke={dy ? "#d19757" : "#63859a"} strokeWidth="2" fill="none" />
        </g>
      ))}
      <GymSkylight full={full} />
      <rect x="-410" y="-25" width="1460" height="23" fill="url(#gym-steel)" />
      <path d="M-410 -26H1050M-410 -3H1050" stroke="#030d17" strokeWidth="5" />
      <path d="M-410 -25H1050M-410 -4H1050" stroke="#6892a7" strokeWidth="1.4" />
      {full && (
        <g fill="#ffd691">
          <path d="M-400 -30H1040" stroke="#f6af66" strokeWidth="2" strokeDasharray="61 18" />
        </g>
      )}
    </g>
  );
}

function Floodlights({ x, y, angle, moving }: { x: number; y: number; angle: number; moving: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <g opacity=".68" className={moving ? "gym-sweep" : undefined} style={{ animationDelay: `${x / 39}s` }}>
        <path d="M-14 3H14L85 221H-85Z" fill="url(#gym-cone)" />
        <path d="M-6 3H6L31 220H-31Z" fill="url(#gym-cone)" opacity=".46" />
      </g>
      <rect x="-29" y="-8" width="58" height="16" rx="3" fill="#020c18" stroke="#547588" />
      <ellipse rx="65" ry="32" fill="url(#gym-flare)" />
      <path d="M-24 -3H24M-24 3H24" stroke="#f8ffff" strokeWidth="4.3" strokeDasharray="6 2" />
      <path d="M-46 0H46" stroke="#e0fcff" opacity=".55" />
    </g>
  );
}

export function HallLighting({ full, open }: { full: boolean; open: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id="gym-cone" x2="0" y2="1">
          <stop stopColor="#e9faff" stopOpacity=".4" />
          <stop offset="1" stopColor="#bfe7ff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="gym-flare">
          <stop stopColor="#e8ffff" stopOpacity=".88" />
          <stop offset=".4" stopColor="#7adaff" stopOpacity=".5" />
          <stop offset="1" stopColor="#1c90ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[-1, 1].map((side) => (
        <g key={side}>
          <Floodlights x={320 + side * 580} y={open ? -35 : -13} angle={side * 19} moving={full} />
          <Floodlights x={320 + side * 282} y={-14} angle={side * 17} moving />
          {full && <Floodlights x={320 + side * 161} y={-14} angle={side * 12} moving={false} />}
        </g>
      ))}
    </g>
  );
}
