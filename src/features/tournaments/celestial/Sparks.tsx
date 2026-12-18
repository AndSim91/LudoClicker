import { ease } from "../../people/sceneMotion";

const sparks = Array.from({ length: 62 }, (_, i) => {
  const angle = 2.4 * i;
  const speed = 65 + i * 59 % 176;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  return { x: speed * dx, y: speed * .87 * dy, dx, dy, length: 2 + i * 7 % 17 };
});

export function Sparks({ age, live, main, last }: { age: number; live: boolean; main: boolean; last: boolean }) {
  const final = main && last;
  const q = Math.max(0, age) / (main ? final ? 1.14 : .58 : .45);
  if (q >= 1) return null;
  if (age < 0) return (
    <>
      <circle r="59" fill="url(#ck-gold)" opacity=".84" />
      <use href="#ck-star" transform={`scale(${2 + 2 * ease(-.13, 0, age)})`} fill="#fffdf3" />
    </>
  );
  const travel = 1 - (1 - q) ** 2.1;
  const flash = main ? 1 - ease(.015, .19, age) : .5 * (1 - q);
  const tail = live ? (1 - q) ** 1.35 : 0;
  const flare = flash * .68 + tail * .42 + (final ? .12 : 0);
  const radius = 21 + 229 * (1 - (1 - q) ** 2);
  return (
    <g transform={final ? "scale(1.24)" : undefined}>
      {live && <>
        <ellipse rx="344" ry="225" fill="url(#ck-gold)" opacity={flash * .54} />
        <circle r="129" fill="url(#ck-gold)" opacity={.65 * tail} />
        <circle r="65" fill="url(#ck-sun)" opacity={.87 * tail} />
        <use href="#ck-flare" transform="scale(1.38 1)" opacity={flare} />
        <use href="#ck-star" fill="#ffffec" transform={`rotate(${age * 42}) scale(${6 * flare})`} />
      </>}
      {main && <g fill="none" opacity={.28 * (1 - q) ** 2} strokeWidth="1.5">
        <circle r={radius} stroke="#ffe7b6" />
        {final && <circle r={radius * 1.72} stroke="#9ddaff" />}
      </g>}
      <g strokeLinecap="round" opacity={(1 - q) ** 1.34}>
        {sparks.slice(0, main ? 62 : 17).map(({ x, y, dx, dy, length }, i) => (
          <g key={i} transform={`translate(${x * travel} ${y * travel + q * q * 155})`}>
            <path d={`M0 0l${dx * length * (1 - q)} ${(dy * 15 + 68 * q) * (1 - q)}`}
              stroke={i % 6 === 0 ? "#a5eaff" : i % 3 ? "#ffcd6a" : "#fff7ba"} strokeWidth={1 + i % 4 * .42} />
            {i % 5 === 0 && <use href="#ck-star" transform="scale(.78)" fill="#fffedb" />}
          </g>
        ))}
      </g>
    </g>
  );
}
