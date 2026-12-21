import type { AcquisitionEventId } from "../../game/types";
import { EventArt } from "./EventArt";

// Small silhouettes under the original emblem. Keep the sky clear around the title.
const skylines = {
  city: <>
    <path d="M0 56h17V44h6v-8l5-3 5 3v14h6V40h9v12h9V42h8v6h6v-9l5-3 5 3v9h5v-6h10v-8h8v9h6V31l5-4 5 4v39H0Z" opacity=".38" />
    <path d="M0 72V53h18v-8l7-3 7 3v7h9v-6h6V30h1l3-9 3 9h1v17h5v9h8v-6h13v6h8v-8l7-4 7 4v4h5V40h12v32Z" />
    <path d="M50 33v4m2-4v4m21 16v2m4-2v2m16-6v2m4-2v2m15-8v2m4-2v2" stroke="var(--sun)" opacity=".8" />
  </>,
  coast: <>
    <path d="M0 34q13-9 27-1l9 4 7-1 13 6 13 1 11 5H0Z" opacity=".55" />
    <path d="M0 38l22-3 7 4h7l12 6 12 4H0Zm120-4-7 5-6 2-4 5-9 3h26Z" />
    <path d="M0 49h120v23H0Z" opacity=".65" />
    <path d="M73 50h20m-16 2h10m-15 2h7m2 0h9m-15 3h9m-5 3h9m-18 2h6m-15-9h7m31-2h10" stroke="var(--sun)" strokeWidth=".8" opacity=".85" />
    <path d="m0 54 28-4 22 6 7 4 12 3 9 9H0Zm120-2-12 4-5 4-9 1-7 5-6 6h39Z" />
  </>,
  park: <>
    <path d="M0 53Q25 23 48 39T87 45Q103 36 120 33V72H0Z" opacity=".4" />
    <path d="M0 53Q30 31 62 50T120 41V72H0Z" opacity=".75" />
    <path d="M0 54q32-8 72 3 23-8 48-7v22H0Z" />
    {[39, 50, 59, 99, 108, 116].map((x, i) =>
      <path key={x} transform={`translate(${x} 55) scale(${[1.1, .7, .48, .54, .82, 1.25][i]})`}
        d="M-1 1v-5q-5 0 1-30 6 30 1 30v5Z" />)}
    <path d="M82 54q-20 1-6 4t-11 7" fill="none" stroke="var(--sun)" opacity=".55" />
  </>,
  festival: <>
    <path d="M0 55h120v17H0ZM34 54l14-17 13 17 10-10 12 10 16-15 18 15Z" opacity=".6" />
    <path d="M0 52h15l19-9 16 11 12-6 14 7 14-7 10 4 17-11 3 1v30H0Z" />
    <path d="M22 30q34 23 75 13l23-8" stroke="var(--sun)" fill="none" opacity=".7" strokeWidth=".6" />
    <path d="M22 32q34 23 75 13l23-8" stroke="var(--sun)" fill="none" strokeWidth="2" strokeDasharray=".2 6" strokeLinecap="round" />
  </>,
};

function setting(id: AcquisitionEventId) {
  switch (id) {
    case "park-sparring": case "genova-comics": case "megacon-genova":
    case "lucca-comics": case "romics": case "rai-tv-event": return "city";
    case "sports-stand": case "kata-sea-waves": case "napoli-comicon":
    case "san-diego-comic-con": case "cthulhu-challenge": return "coast";
    case "public-demo": case "organized-flyering": case "local-event":
    case "eldorado": case "time-travel": return "park";
    default: return "festival";
  }
}

export function EventLandscape({ id }: { id: AcquisitionEventId }) {
  const scene = setting(id);
  return (
    <div className="event-landscape" data-scene={scene} aria-hidden="true">
      <svg className="event-horizon" viewBox="0 0 120 72" preserveAspectRatio="xMaxYMax meet" fill="currentColor">
        {skylines[scene]}
        {id === "sports-stand" && <path d="M75 48h11l-2 2h-7Zm5-1V36l-5 11Zm2 0v-8l4 8Z" />}
        {id === "public-demo" && <path d="M51 53V39h3v3h3v-3h3v7h9v-6h3v3h3v-3h3v14Z" />}
      </svg>
      <EventArt id={id} />
    </div>
  );
}
