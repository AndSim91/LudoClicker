import { GenoaHarbor } from "../harbor/GenoaHarbor";
import { HARBOR } from "../harbor/harborGeometry";
import { HarborTeam } from "./HarborTeam";
import { DeepShadow, Sailboat } from "./HarborWater";

// Le traiettorie del finale sono tracciate su una scena larga 1672 unità.
const scale = `scale(${HARBOR.width / 1672})`;
const bursts = [
  [204, 322, 1, "#67dfff"], [1296, 158, 3.8, "#ffcb68"], [391, 192, 7.5, "#ffcf77"],
  [1535, 340, 9.5, "#63d9ff"],
] as const;

function Firework({ x, y, delay, color }: { x: number; y: number; delay: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={color} fill={color}>
      <g className="ending-burst" style={{ animationDelay: `${delay}s` }}>
        {Array.from({ length: 20 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 18}) scale(${i % 2 ? .72 : 1})`}
            d="M0-29V-57M0-64V-70M0-76V-79" strokeWidth="3" />
        ))}
        <circle r="5" fill="#fff5c9" />
      </g>
    </g>
  );
}

export function FinaleHarbor() {
  return (
    <GenoaHarbor className="ending-harbor" underwater={<g transform={scale}><DeepShadow /></g>}>
      <g transform={scale}>
        {bursts.map(([x, y, delay, color]) => <Firework key={x} x={x} y={y} delay={delay} color={color} />)}
        <Sailboat />
        <HarborTeam />
        <HarborTeam right />
      </g>
    </GenoaHarbor>
  );
}
