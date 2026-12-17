// Gli stendardi seguono i pilastri della sala. Lo stemma della scuola
// bilancia il lato opposto quando il numero delle Forme è dispari.
export function GymStandards({ logos, hall = false }: { logos: string[]; hall?: boolean }) {
  const slots = hall ? [-143, -30, 95, 226, 414, 545, 670, 783] : [-163, -7, 102, 206, 434, 538, 647, 803];
  const count = Math.max(1, Math.ceil(logos.length / 2));
  const positions = slots.slice(4 - count, 4 + count);
  return (
    <g className="gym-standards">
      {positions.map((x, i) => (
        <g key={x} className={logos[i] ? "gym-form-standard" : "gym-order-standard"}
          transform={`translate(${x} ${hall ? -23 : 5}) scale(${hall ? .82 : 1})`}>
          <path d="M-17 1H20V49L2 59L-17 49Z" fill="#010a15" opacity=".48" />
          <path d="M-22 0H22" stroke="#97815e" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M-17 0H17V45L0 55L-17 45Z" fill="url(#gym-black-cloth)" stroke="#0e1620" />
          <path d="M-15 2V44L0 52L15 44V2" stroke="#c6a575" strokeWidth=".9" fill="none" />
          <image href={logos[i] ?? "/assets/orders/onde.webp"} x="-14" y="6" width="28" height="32"
            preserveAspectRatio="xMidYMid meet"
            style={logos[i] ? { filter: "grayscale(1) contrast(2) invert(1)", mixBlendMode: "screen" } : undefined} />
          <path d="M-6 42H6" stroke="#e0b26e" />
        </g>
      ))}
    </g>
  );
}
