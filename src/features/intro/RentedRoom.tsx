import { GenoaSunrise } from "../harbor/GenoaDaylight";
import type { ReactNode } from "react";
import { room, texture, type Surface } from "./roomLayout";
import "./rentedRoom.css";

function Panel({ name, children }: { name: Surface; children?: ReactNode }) {
  const { width, height } = room[name];
  const backgroundImage = name === "bordo" || name === "porto" ? undefined : `url("${texture(name)}")`;
  return <div data-plane={name} style={{ width, height, backgroundImage }}>{children}</div>;
}

export function RentedRoom() {
  return (
    <>
      <Panel name="soffitto" />
      <Panel name="spalliere" />
      <Panel name="tubi" />
      <Panel name="campo" />
      <Panel name="parete" />
      <Panel name="porto"><GenoaSunrise /></Panel>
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
