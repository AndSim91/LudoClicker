import { useId } from "react";
import { CONSTELLATION_SLOTS, EDGES } from "../../content/constellation";
import { FinaleHarbor } from "./FinaleHarbor";
import "../../styles/finale.css";

// Scritta a pixel della schermata finale, con la stella al posto del puntino sulla i.
function GameTitle() {
  const titleId = useId();
  return (
    <header className="ending-title">
      <svg viewBox="-1 -2 96 17" shapeRendering="crispEdges">
        <defs>
          <g id={titleId} fillRule="evenodd">
            <path d="M0 1h3v9h5v3H0Z M9 4h3v6h2V4h3v9h-7v-1H9Z" />
            <path d="M18 5h1V4h4V1h3v12h-7v-1h-1Z M21 7v3h2V7Z M27 5h1V4h6v1h1v7h-1v1h-6v-1h-1Z M30 7v3h2V7Z" />
            <path d="M37 2h1V1h7v1h1v3h-3V4h-3v6h3V9h3v3h-1v1h-7v-1h-1Z M47 1h3v12h-3Z M52 5h3v8h-3Z" />
            <path d="M57 5h1V4h7v3h-5v3h5v3h-7v-1h-1Z M66 1h3v6h1V6h1V4h3v3h-1v1h-1v1h1v1h1v3h-3v-2h-1v-1h-1v3h-3Z" />
            <path d="M75 5h1V4h6v1h1v5h-5v1h5v2h-7v-1h-1Z M78 6v2h2V6Z M84 5h1V4h7v3h-5v6h-3Z" />
          </g>
        </defs>
        <use href={`#${titleId}`} fill="#e6901f" y="1" x="-.45" />
        <use href={`#${titleId}`} fill="#fff3d8" />
        <path d="M53.5-2l.85 2.2 2.15.8-2.15.8-.85 2.2-.85-2.2L50.5 1l2.15-.8Z" fill="#ffbf43" />
      </svg>
      <span>Ordine delle Onde · Genova</span>
    </header>
  );
}

function Emblem() {
  return (
    <svg viewBox="0 0 184 240" className="ending-emblem">
      <g className="ending-stars">
        {EDGES.map(([a, b]) => {
          const [key, x, y] = CONSTELLATION_SLOTS[a];
          const [to, x2, y2] = CONSTELLATION_SLOTS[b];
          return <line key={key + to} x1={x} y1={y} x2={x2} y2={y2} stroke="#78cfff" strokeWidth="1.5" />;
        })}
        {CONSTELLATION_SLOTS.map(([key, x, y], i) => (
          <circle key={key} cx={x} cy={y} r="3" fill="#fff6ca" style={{ animationDelay: `${.25 + .056 * i}s` }} />
        ))}
      </g>
      <image href="/assets/ordine-emblem.webp" width="184" height="240" />
      <path className="ending-spark" d="M92-11l3 12 9 3-9 3-3 12-3-12-9-3 9-3Z" fill="#fff9db" />
    </svg>
  );
}

export function FinaleArt() {
  return (
    <div className="ending-art" aria-hidden="true">
      <FinaleHarbor />
      <GameTitle />
      <Emblem />
    </div>
  );
}
