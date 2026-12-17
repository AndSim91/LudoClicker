import { GymLayer } from "./GymLayers";

/** Two sparse groups drift independently inside the pool of light. */
const dust = [0, 1].map((group) => Array.from({ length: 26 }, (_, i) => {
  const y = (i * 41 + group * 7) % 98;
  const x = ((i * 17 + group * 13) % 31 - 15) * (1 + y / 22);
  return `M${x.toFixed(1)} ${y + 13}h.35`;
}).join(""));

function Fixture({ x, y, pendant }: { x: number; y: number; pendant: boolean }) {
  const id = `gym-lamp-${x}`;
  return (
    <GymLayer box={{ x: x - 112, y: 0, w: 224, h: 192 }} className={pendant ? "gym-bulb" : "gym-light"}>
      <g id={`gym-fixture-${x}`}>
        <defs>
          <radialGradient id={id}>
            <stop stopColor="#fff8b6" />
            <stop offset=".14" stopColor="#ffbc47" stopOpacity=".72" />
            <stop offset=".52" stopColor="#ff9828" stopOpacity=".17" />
            <stop offset="1" stopColor="#ff8428" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id + "-cone"} x2="0" y2="1">
            <stop stopColor="#ffd479" stopOpacity=".65" />
            <stop offset=".42" stopColor="#ffbd51" stopOpacity=".23" />
            <stop offset="1" stopColor="#ffc165" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`M${x} 0V${y - 9}`} stroke="#010712" strokeWidth="2" />
        <image href="/assets/intro/lampada.svg" x={x - 14} y={y - 15} width="28" height="17" />
        <g className="gym-emission">
          <ellipse cx={x} cy="163" rx="34" ry="42" fill={`url(#${id})`} opacity=".55" />
          <g transform={`translate(${x} ${y})`}>
            <ellipse cy="71" rx="120" ry="81" fill={`url(#${id})`} opacity=".26" />
            <path d="M-10 0H10L109 135H-109Z" fill={`url(#${id}-cone)`} />
            <path d="M-5 0H5L70 128H-70Z" fill={`url(#${id}-cone)`} opacity=".38" />
            <ellipse rx="56" ry="39" fill={`url(#${id})`} />
            <ellipse rx="10" ry="2.1" fill="#ffffec" />
            <ellipse rx="25" ry="5" fill={`url(#${id})`} />
            {dust.map((d, i) => <path key={i} d={d} stroke="#fff1bc" strokeLinecap="round" className="gym-motes" />)}
          </g>
        </g>
      </g>
    </GymLayer>
  );
}

export function GymLights({ pendant }: { pendant: boolean }) {
  return pendant ? <Fixture x={320} y={35} pendant /> : (
    <>
      <Fixture x={219} y={20} pendant={false} />
      <Fixture x={421} y={20} pendant={false} />
    </>
  );
}
