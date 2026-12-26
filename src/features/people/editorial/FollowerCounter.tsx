// Le palette restano allineate a destra. Solo quelle che cambiano scattano,
// anche quando un nuovo follower fa avanzare più cifre insieme.
export function FollowerCounter({ followers }: { followers: number }) {
  const digits = String(followers).padStart(5);
  const pitch = 184 / digits.length;
  return (
    <g className="follower-counter" transform="translate(610 197)">
      <defs>
        <linearGradient id="rd-counter-shell" x2="0.2" y2="1">
          <stop stopColor="#fff5ed" />
          <stop offset=".46" stopColor="#b6d2e6" />
          <stop offset="1" stopColor="#6694a8" />
        </linearGradient>
        <linearGradient id="rd-flap" x2="0" y2="1">
          <stop stopColor="#31415c" />
          <stop offset=".5" stopColor="#162236" />
          <stop offset=".5" stopColor="#0d1527" />
          <stop offset="1" stopColor="#202d45" />
        </linearGradient>
      </defs>
      <ellipse cx="121" cy="55" rx="131" ry="7" fill="#030919" opacity=".8" />
      <rect x="-4" y="3" width="246" height="54" rx="9" fill="#213959" stroke="#051328" strokeWidth="3" />
      <rect width="246" height="54" rx="8" fill="url(#rd-counter-shell)" stroke="#d6ffff" strokeWidth="1.5" />
      <rect x="5" y="5" width="44" height="44" rx="6" fill="url(#rd-post)" />
      <circle cx="22" cy="20" r="7" fill="white" />
      <path d="M10 40Q10 29 22 29T34 40Z" fill="white" />
      <path d="M32 23H43M37.5 17.5V28.5" stroke="white" strokeWidth="4" strokeLinecap="round" />
      <rect x="53" y="4" width="188" height="46" rx="5" fill="#020918" />
      <g className="game-text" fontSize="46" fontWeight="700" fill="#fffdf3" textAnchor="middle">
        {Array.from(digits, (digit, i) => (
          <g key={digits.length - i} transform={`translate(${55 + (i + .5) * pitch} 27) scale(${pitch / 36} 1)`}>
            <rect x="-16.5" y="-21" width="33" height="42" rx="3" fill="url(#rd-flap)" />
            {digit !== " " && <text key={digit} y="15">{digit}</text>}
            <path d="M-16.5 0H16.5" stroke="#020918" strokeWidth="1.5" opacity=".65" />
          </g>
        ))}
      </g>
    </g>
  );
}
