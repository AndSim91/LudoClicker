import type { ReactNode } from "react";
import { room, texture, type Surface } from "./roomLayout";
import "./rentedRoom.css";

function Panel({ name, children }: { name: Surface; children?: ReactNode }) {
  const { width, height } = room[name];
  const backgroundImage = name === "bordo" || name === "porto" ? undefined : `url("${texture(name)}")`;
  return <div data-plane={name} style={{ width, height, backgroundImage }}>{children}</div>;
}

function Sunrise() {
  return (
    <Panel name="porto">
      <div className="pov-harbour" style={{ backgroundImage: `url("${texture("porto")}")` }}>
        <svg viewBox="0 0 830 760">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <g key={i} transform={`translate(${55 + 87 * i} ${192 + 43 * Math.sin(i * .63)}) scale(${.55 + .4 * Math.cos(i * 2.7) ** 2})`}>
              <path className="pov-gull" style={{ animationDelay: `${-i * .24}s` }} d="M-12 -6Q-3 -7 0 0Q3 -7 12 -5" />
            </g>
          ))}
          {Array.from({ length: 60 }, (_, i) =>
            <rect key={i} x={(i * 273.19) % 830} y={638 + i * 57.43 % 116} width={8 + i % 23} height="2.8"
              className="pov-glint" style={{ animationDelay: `${-i * .59}s` }} />)}
        </svg>
      </div>
    </Panel>
  );
}

export function RentedRoom() {
  return (
    <>
      <Panel name="soffitto" />
      <Panel name="spalliere" />
      <Panel name="tubi" />
      <Panel name="campo" />
      <Panel name="parete" />
      <Sunrise />
      <Panel name="panca" />
      <canvas className="pov-light" />
      <Panel name="tavolo" />
      <Panel name="bordo" />
      <Panel name="cornice" />
      <div className="pov-cup" style={{ backgroundImage: `url("${texture("tazza-onde")}")` }}>
        <svg className="pov-steam" viewBox="0 0 300 400">
          <defs>
            <linearGradient id="pov-steam" x2="0" y2="1">
              <stop stopColor="#fff5d4" stopOpacity="0" />
              <stop offset=".5" stopColor="#fff1d2" />
              <stop offset="1" stopColor="#fffcea" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 1, 2].map(i => (
            <path key={i} d="M145 400C46 310 218 290 160 185" style={{ animationDelay: `${-i * .77}s` }} />
          ))}
        </svg>
      </div>
    </>
  );
}
