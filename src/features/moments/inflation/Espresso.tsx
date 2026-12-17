import { ease, pulse } from "../../people/sceneMotion";
import { seededRoll } from "../../tournaments/finalDuel";
import { coffeeTime, CUP, cupPose, degrees, fallingCup, jump, mix, oscillation, type Impact } from "./sequence";

const random = seededRoll("espresso");
const drops = Array.from({ length: 28 }, () => ({
  delay: .068 * random(), speed: (random() - .55) * 320, height: 1 + random(), size: 1.5 + random() * 2,
}));

export function Saucer({ elapsed, impact }: { elapsed: number; impact: Impact }) {
  const { strength, spills } = impact;
  const x = CUP.x - 9 * strength * ease(0, .35, elapsed);
  const y = CUP.y + 8 - 3 * strength * ease(0, .31, elapsed);
  const turn = degrees(-.71 + strength * (.97 * ease(0, .41, elapsed) + .31 * oscillation(elapsed, 32, 5)));
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="9" cy="11" rx="137" ry="54" fill="url(#ld-shadow)" />
      <g transform={`translate(0 ${-jump(elapsed, .235, 9 * strength)}) rotate(${-2.3 + oscillation(elapsed, 31, 7) * strength * 5})`}>
        <image href="/assets/light-inflation/saucer.webp" x="-106" y="-50" width="212" height="105" />
        {spills && <g opacity={ease(.11, .37, elapsed)} fill="#6e371c">
          <ellipse cx="-7" cy="1" rx="22" ry="10" /><ellipse cx="-21" cy="3" rx="14" ry="5" />
          <ellipse cx="6" cy="-1" rx="13" ry="5" /><circle cx="21" cy="8" r="2" />
          <path d="M-19 4L-12 5" stroke="#eb9e50" strokeWidth="2" />
        </g>}
      </g>
      <image href="/assets/light-inflation/spoon.webp" x="-40" y="-15" width="128" height="34"
        transform={`translate(${64 + strength * ease(0, .43, elapsed) * 7} ${11 - jump(elapsed, .33, strength * 23)}) rotate(${turn})`} />
    </g>
  );
}

function Steam({ time }: { time: number }) {
  return [0, 1, 2].map(i => {
    const u = (time * .43 + .33 * i) % 1;
    const x = CUP.x + i * 17 - 19 + 9 * Math.sin(2 * time + i);
    return <path key={i} d="M0 0C27 -31 -38 -39 7 -85" fill="none" stroke="url(#ld-steam)" strokeWidth={3 + 3 * u}
      opacity={.55 * Math.sin(Math.PI * u)} transform={`translate(${x} ${CUP.y - 87 - 58 * u}) rotate(${6 * Math.sin(i + time)})`} />;
  });
}

// Ogni tratto del getto parte dal bordo della tazzina nella posizione in cui si trovava al distacco.
function Pour({ time }: { time: number }) {
  const top = [], bottom = [];
  for (let i = 0; i < 36; i++) {
    const u = i / 35;
    const release = time - .215 * u;
    if (release < 1.114 || release > 1.47) continue;
    const pose = fallingCup(release);
    const sin = Math.sin(pose.angle), cos = Math.cos(pose.angle);
    const x = mix(pose.x - 49 * cos + 77 * sin, 930 + 9 * Math.sin(17 * release), u);
    const y = mix(pose.y - 49 * sin - 77 * cos, 612, u * u) - 8 * Math.sin(u * Math.PI);
    const w = (2.7 + 6 * Math.sin(Math.PI * u)) * pulse(1.11, 1.26, 1.405, 1.47, release);
    top.push(`${x - w * .31},${y - w}`);
    bottom.push(`${x + w * .49},${y + w}`);
  }
  return <polygon points={top.concat(bottom.reverse()).join(" ")} fill="#6d260f" stroke="#ce7636" strokeWidth="1.3" />;
}

function Spill({ time }: { time: number }) {
  const spread = ease(1.3, 1.57, time);
  return (
    <g className="ld-spill">
      <g transform={`translate(961 615) scale(${spread})`} fill="#441714">
        <path d="M-82 3Q-93 -6 -61 -8C-37 -9 -39 -16 -68 -19C-80 -25 -13 -24 9 -16C43 -22 60 -18 50 -11C66 -11 99 6 41 8L24 12L-33 12Q-31 6 -61 8Z" stroke="#944119" />
        <path d="M-57 -6Q-29 -6 -15 -10M22 4Q53 5 56 1M-29 -20Q-11 -21 0 -18" stroke="#de7c2d" fill="none" strokeWidth="1.8" />
        <ellipse cx="-91" rx="7" ry="3" /><ellipse cx="49" cy="-24" rx="8" ry="3" />
        <ellipse cx="-32" cy="-33" rx="10" ry="4" /><ellipse cx="-86" cy="-16" rx="11" ry="4" />
      </g>
      {[[943, 0, 7, 96], [956, .066, 4, 43], [986, .1, 3, 24], [932, .23, 3, 18]].map(([x, delay, r, h]) => {
        const length = h * ease(1.42, 2.38, time - delay);
        if (!length) return null;
        return (
          <g key={x} transform={`translate(${x} 627) scale(${r} 1)`} fill="#48140d">
            <path d={`M-1.6 -2Q-.23 4 -.45 ${length}h.95Q.5 8 2.3 -2Z`} />
            <ellipse cy={length} rx=".84" ry={r} fill="#642417" />
            <ellipse cx="-.25" cy={length - r / 3} rx=".25" ry={r * .25} fill="#d48236" />
          </g>
        );
      })}
      {time < 2.26 && drops.map(({ delay, speed, size }, i) => {
        const u = time - 1.295 - delay * 4;
        if (u <= 0 || u > .66) return null;
        return <ellipse key={i} rx={size} ry={size * 1.6} fill="#74270d" stroke="#e9a546" strokeWidth=".8"
          transform={`translate(${960 - u * (58 + Math.abs(speed))} ${609 + (95 - (i % 3) * 139) * u + 955 * u * u}) rotate(52)`} />;
      })}
    </g>
  );
}

export function Espresso({ time, elapsed, impact }: { time: number; elapsed: number; impact: Impact }) {
  const { strength, spills } = impact;
  const t = spills ? coffeeTime(elapsed) : elapsed;
  const { x, y, angle, ground } = cupPose(t, impact);
  const empty = spills ? ease(1.15, 1.54, t) : 0;
  const slosh = oscillation(t, 22, 4) * strength * .69 - angle * .68;
  return (
    <>
      {spills && t > 1.3 && <Spill time={t} />}
      {y < 920 && (
        <>
          <ellipse cx={x + 5} cy={ground + 2} rx="64" ry="16" fill="url(#ld-shadow)" opacity={1 - empty} />
          <g className="ld-cup" transform={`translate(${x} ${y}) rotate(${degrees(angle)})`}>
            <image href="/assets/light-inflation/cup.webp" x="-64" y="-109" width="161" height="124" />
            <clipPath id="ld-rim"><ellipse cy="-78" rx="50.7" ry="19" /></clipPath>
            <g clipPath="url(#ld-rim)">
              <image href="/assets/light-inflation/coffee.webp" x="-56" y="-22" width="112" height="44"
                transform={`translate(${-9 * empty} ${-73 + 31 * empty}) rotate(${degrees(slosh)})`} />
            </g>
          </g>
        </>
      )}
      {t < .165 && <g opacity={1 - ease(-.025, .165, t)}><Steam time={time} /></g>}
      {t > 0 && t < .65 && drops.slice(0, Math.ceil(25 * strength)).map(({ delay, speed, height, size }, i) => {
        const u = t - delay;
        if (u <= 0 || u > .49 * Math.sqrt(strength)) return null;
        return <ellipse key={i} cx={CUP.x + speed * (.09 + u * strength)} cy={CUP.y - 76 - height * strength * 336 * u + 1270 * u * u}
          rx={size} ry={size * 1.15} fill={i % 3 ? "#843716" : "#d78732"} stroke="#ffd16a80" />;
      })}
      {spills && t > 1.115 && t < 1.685 && <Pour time={t} />}
    </>
  );
}
