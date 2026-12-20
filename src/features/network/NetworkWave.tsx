import { useId, type CSSProperties } from "react";
import { formatStat } from "../../shared/formatters";
import type { MapNode } from "./NetworkMap";

const HEIGHT = 220;
const STEP = 100;
const contours = Array.from({ length: 16 }, (_, index) => index + 1);

function marker(node: MapNode, index: number, peak: number) {
  const ratio = node.kind === "school" ? (node.fame ?? 0) / peak : 0;
  const x = (index + 0.5) * STEP;
  const y = node.kind === "next" ? 106 : 130 - 87 * ratio;
  const size = node.kind === "school" ? Math.max(node.current ? 33 : 26, 26 + Math.sqrt(ratio) * 20) : 26;
  return { node, x, y, size };
}

type Marker = ReturnType<typeof marker>;

// The curve passes through every orb. The last, dotted segment is still to be founded.
function segment(a: Marker, b: Marker) {
  const bend = Math.abs(a.y - b.y) < 14 ? 14 : 0;
  return ` C${a.x + 36} ${a.y - bend} ${b.x - 36} ${b.y + bend} ${b.x} ${b.y}`;
}

function TideWater({ marks }: { marks: Marker[] }) {
  const id = useId();
  const width = marks.length * STEP;
  const first = marks[0];
  const last = marks[marks.length - 1];
  const future = last.node.kind === "next";
  const end = marks.length - (future ? 1 : 0);
  const solid = marks.slice(1, end).reduce((path, mark, i) => path + segment(marks[i], mark),
    `M0 ${first.y - 5} Q25 ${first.y} ${first.x} ${first.y}`);
  const tail = future ? segment(marks[end - 1], last) : "";
  const wave = solid + tail + ` Q${width - 25} ${last.y} ${width} ${last.y + 5}`;
  return (
    <svg className="tide-water" viewBox={`0 0 ${width} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id + "-sea"} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="38" y2="168">
          <stop stopColor="#20b5af" stopOpacity=".84" />
          <stop offset=".48" stopColor="#087a91" stopOpacity=".76" />
          <stop offset="1" stopColor="#06314c" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id + "-light"} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fff0b7" stopOpacity=".6" />
          <stop offset="1" stopColor="#85f8f2" stopOpacity="0" />
        </linearGradient>
        <path id={id + "-edge"} d={wave} fill="none" />
      </defs>
      <path d={wave + ` V170 H0 Z`} fill={`url(#${id}-sea)`} />
      <g className="tide-lines" stroke="#75f3e8" strokeWidth="1">
        {contours.map(k => (
          <use key={k} href={`#${id}-edge`} opacity={0.26 * (1 - k / 17) ** 2}
            transform={`translate(0 ${k * 9.5}) scale(1 ${1 - k / 17})`} />
        ))}
      </g>
      {marks.slice(0, end).map(({ x, y }) => (
        <path key={x} className="tide-reflection" fill={`url(#${id}-light)`}
          transform={`translate(${x} ${y + 14}) scale(1 ${(159 - y) / 110})`}
          d="M-14 3h26v1h-26z M-8 9h15v2H-8z M-16 15h28v1h-28z M-3 21h7v1h-7z M-6 28h17v1h-17z M-13 34H4v2h-17z M-6 39h9v1h-9z M-4 46h13v1H-4z M-7 54h14v1H-7z M-9 60h11v1H-9z M-3 67h12v1H-3z M-6 75h7v1h-7z M-4 82h9v2h-9z M-3 94h8v1h-8z" />
      ))}
      <use href={`#${id}-edge`} stroke="#5de5e5" strokeWidth="10" opacity=".09" />
      <use href={`#${id}-edge`} stroke="#70ffeb" strokeWidth="5" opacity=".19" />
      <path d={wave} fill="none" stroke="#76e9ef" strokeWidth="1.5" opacity=".65" />
      <path d={solid} fill="none" stroke="#a1fff1" strokeWidth="2" />
      {future && <path d={`M${marks[end - 1].x} ${marks[end - 1].y}` + tail} fill="none" stroke="#c3ffff" strokeWidth="2" strokeDasharray="2 6" />}
      <path className="tide-spark" d={end === 1 ? wave : solid} pathLength="1000" strokeDasharray="7 993"
        stroke="#fff1ba" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function caption(node: MapNode) {
  if (node.kind === "next") return { title: "Prossima", number: "?", sub: "", label: "Prossima scuola" };
  if (node.kind === "older") {
    const title = `altre ${formatStat(node.count)}`;
    return { title, number: "…", sub: "scuole", label: title + " scuole precedenti" };
  }
  const fame = node.fame === undefined ? "Fama non registrata" : `Fama ${formatStat(node.fame)}`;
  return {
    title: node.city,
    number: node.number,
    sub: node.current ? "Attiva" : node.fame === undefined ? "N.d." : formatStat(node.fame),
    label: `Scuola ${node.number}, ${node.name}, ${node.city}, ${fame}${node.current ? ", attiva" : ""}${node.number === 1 ? ", sede madre" : ""}`,
  };
}

export function NetworkWave({ nodes, start, maxFame, scrolling, selected, onSelect, paused }: {
  nodes: MapNode[];
  start: number;
  maxFame: number;
  scrolling: boolean;
  selected: number;
  onSelect: (index: number) => void;
  paused: boolean;
}) {
  const marks = nodes.map((node, i) => marker(node, i, maxFame));
  return (
    <div className={`tide-row${paused ? " is-paused" : ""}`} style={{
      gridTemplateColumns: `repeat(${nodes.length}, minmax(0, 1fr))`,
      minWidth: scrolling ? 104 * nodes.length : undefined,
    }}>
      <TideWater marks={marks} />
      {marks.map(({ node, y, size }, i) => {
        const { number, title, sub, label } = caption(node);
        const active = node.kind === "school" && node.current;
        const className = `tide-marker is-${node.kind}${active ? " is-current" : ""}`;
        const style = { "--tide-y": `${100 * y / HEIGHT}%`, "--diameter": `${size}px` } as CSSProperties;
        const content = (
          <>
            <span className="tide-orb">{number}</span>
            <span className="tide-label">
              <strong>{title}</strong>
              {sub && <small>{node.kind === "school" && !active && node.fame !== undefined && <span>Fama </span>}{sub}</small>}
            </span>
          </>
        );
        return node.kind === "next"
          ? <div key="next" style={style} className={className}>{content}</div>
          : <button key={number} style={style} type="button" className={className}
              aria-pressed={selected === start + i} aria-label={label} title={label} onClick={() => onSelect(start + i)}>
              {content}
            </button>;
      })}
    </div>
  );
}
