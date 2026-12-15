import { useId } from "react";

function Sailboat() {
  return (
    <g className="harbor-boat" shapeRendering="crispEdges">
      <path className="harbor-wake" stroke="#9fe7fb" strokeWidth="2" d="M-91 4H12M-63 7H-8M-30 2H33" />
      <path className="harbor-reflection" fill="#ffda86"
        d="M-14 3h22v2h-22zM-8 9h12v2H-8zM-3 13h8v2h-8zM-6 19h6v2h-6zM-1 24h4v1h-4z" />
      <g className="harbor-sails">
        <path d="M-32-11H34L29-4H23L20 0H-23L-28-3Z" fill="#02122b" />
        <path d="M-30-10H21L34-12L32-9L20-7H-28Z" fill="#d2ebf1" />
        <path d="M-23-5H22V-3H-23Z" fill="#2268a7" />
        <path d="M-3-63V-12M-26-13L-3-59L29-12" fill="none" stroke="#74a6c8" strokeWidth="1.5" />
        <path d="M-6-58L-6-19L-24-17L-20-32L-14-46Z" fill="#70b0d1" />
        <path d="M-6-58V-23L-18-22L-15-37Z" fill="#ffe5ae" />
        <path d="M0-57L25-15H0Z" fill="#ffedc9" />
        <path d="M1-53L4-30L7-20H21L25-15H0Z" fill="#619ac4" />
        <path d="M-3-62L-14-61V-57L-3-59Z" fill="#ff9344" />
        <path d="M-17-15H5L13-11H-17Z" fill="#151d38" />
        <path d="M-14-14H-9V-12H-14ZM-6-14H0V-12H-6Z" fill="#ffce73" />
        <circle cy="-62" cx="-3" r="1.6" fill="#fffadc" />
      </g>
    </g>
  );
}

// L'ombra passa sotto i riflessi. Le strisce della maschera lasciano visibili
// le increspature originali del porto anche sulla parte più scura della sagoma.
function DeepShadow() {
  const mask = useId();
  return (
    <g transform="translate(0 858)">
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="260" y="-75" width="1150" height="150">
          <path d="M260-75H1410V75H260Z" fill="white" />
          {Array.from({ length: 19 }, (_, i) => (
            <path key={i} d={`M260 ${i * 7 - 64}h1150`} stroke="#666" strokeWidth={i % 3 + 1}
              strokeDasharray="13 28 7 11 31 16 6 33" strokeDashoffset={i * 17} />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${mask})`}>
        <g className="harbor-shadow" fill="#00091b">
          <g className="harbor-wings">
            <path d="M32-7Q-27-66-156-52Q-124-46-129-31Q-85-39-79-19Q-57-23-45 0
                     Q-80 30-157 44Q-118 41-110 54Q-61 31-49 43Q-16 21 32 13Z" />
          </g>
          <path d="M-96 2Q-53-27 4-23C24-48 103-32 89-2Q86 22 21 30Q-45 24-96 2Z" />
          <g className="harbor-tendrils">
            <path d="M49-17C124-26 119 11 190-5Q169 9 123 0T54 0Z
                     M68-14Q114-14 132-30T176-29Q155-38 133-19T53 1Z
                     M28 0C125-5 107 37 168 19C120 54 99 4 43 23Z
                     M-4 13Q73 8 96 37T152 42Q117 66 77 36T-4 24Z" />
          </g>
        </g>
      </g>
    </g>
  );
}

export function HarborWater() {
  return (
    <g className="harbor-water">
      <DeepShadow />
      <Sailboat />
    </g>
  );
}
