import { venueArt } from "../arena/venueArt";

/** Il fondale è la sala delle Chronicles, allargata per le tre coppie. */
export function ConvocationHall({ open, prefix }: { open: boolean; prefix: string }) {
  return (
    <g className="convocation-hall" data-open={open}>
      <defs>
        <clipPath id={`${prefix}-arch`}>
          <path d="M465 417V265a175 175 0 0 1 350 0v152Z" />
        </clipPath>
        <radialGradient id={`${prefix}-sun`}>
          <stop stopColor="#ffedac" /><stop offset="1" stopColor="#ffae41" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${prefix}-reflection`} x2="0" y2="1">
          <stop stopColor="#ffd087" stopOpacity=".65"/><stop offset="1" stopColor="#f5b667" stopOpacity="0" />
        </linearGradient>
        <path id={`${prefix}-star`} d="M0-17Q1-1 14 0Q1 1 0 17Q-1 1-14 0Q-1-1 0-17" />
      </defs>
      <image href="/assets/chronicles/convocation.webp" width="1280" height="554" />
      <g clipPath={`url(#${prefix}-arch)`}>
        <image className="convocation-dial" href={venueArt.dial} x="567" y="144" width="146" height="146" />
        {[-1, 1].map(side => (
          <g key={side} transform={`translate(640 265) scale(${side} 1) translate(175 0)`}>
            <g className="convocation-door">
              <image href={venueArt.door} x="-176" y="-177" width="177" height="330" preserveAspectRatio="none" />
              <path d="M-175-177V153" stroke="#ffe599" strokeWidth="2" />
            </g>
          </g>
        ))}
        <g transform="translate(640 265)" className="convocation-seal">
          <circle r="46" stroke="#ffc875" strokeWidth="3" fill="#07142d" />
          <circle r="41" stroke="#d49c5b" fill="none" strokeWidth="1.5" />
          <image href="/assets/orders/onde.webp" width="62" height="62" x="-31" y="-31" />
        </g>
      </g>
      <g className="convocation-threshold">
        <path d="M485 417H795L925 554H355Z" fill={`url(#${prefix}-reflection)`} />
        <ellipse cx="640" cy="417" rx="305" ry="73" fill={`url(#${prefix}-sun)`} opacity=".72" />
        {Array.from({ length: 7 }, (_, i) =>
          <path key={i} d={`M${506 - i * 7} ${417 + i * 4.25}h${268 + i * 14}`} stroke="#ffebac" strokeWidth="1.6" opacity=".8" />
        )}
        <use href={`#${prefix}-star`} transform="translate(640 413) scale(2.1)" fill="#fffde8" />
      </g>
      <g className="convocation-dust" fill="#ffefc1">
        {Array.from({ length: 74 }, (_, i) =>
          <circle key={i} cx={i * 271 % 1280} cy={20 + i * 113 % 498} r={.7 + i % 4 * .42} opacity={.28 + i % 5 * .14} />
        )}
      </g>
    </g>
  );
}
