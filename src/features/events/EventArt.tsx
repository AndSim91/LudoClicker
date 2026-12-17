import type { ReactElement } from "react";
import type { AcquisitionEventId } from "../../game/types";

const gold = "var(--onde-gold-bright)";
const ink = "var(--onde-groove)";

// The first and third events kept their original save IDs when their titles changed.
const symbols: Record<AcquisitionEventId, ReactElement> = {
  "park-sparring": <>
    <path d="M15 7 4 10l5 22 5-1" />
    <g transform="rotate(10 22 20)">
      <rect x="12" y="6" width="21" height="28" rx="2" fill={ink} />
      <path d="M15 20c6 0 4-8 10-8q4 0 4 4c-4-3-3 6 1 3-5 5-10 0-15 1Z" fill={gold} stroke="none" />
      <path d="M17 25h11m-11 4h7" />
    </g>
  </>,
  "kata-sea-waves": <>
    <circle cx="32" cy="8" r="3.25" fill={gold} stroke="none" />
    <path d="M3 28C12 27 11 10 21 10c6 0 9 5 8 10-3-5-9-3-8 2 1 6 11 6 16 3-4 7-13 9-19 6-6-3-9 1-15-3Z" fill={ink} />
    <path d="M11 27c4-3 4-8 8-10m-3 9c1 2 3 3 5 3" />
  </>,
  "organized-flyering": <>
    <path d="M13 27 33 7M27 27 7 7" opacity=".18" strokeWidth="5" />
    <path d="M13 27 33 7" strokeWidth="2.4" />
    <path d="M27 27 7 7" stroke={gold} strokeWidth="2.4" />
    <path d="m6 34 5-5m23 5-5-5" strokeWidth="3.6" />
    <path d="m10 25 5 5m10 0 5-5M20 11v3m-9 6h3m12 0h3" />
  </>,
  "public-demo": <>
    <path d="M14 26l-4 9m16-9 4 9M20 8V5" />
    <rect x="5" y="8" width="30" height="18" rx="2" fill={ink} />
    <path d="M11 21c9 0 8-7 17-7m-4-3 4 3-3 4" stroke={gold} />
  </>,
  oktoberfest: <>
    <path d="M27 15h5q4 0 3 5l-1 5q-1 3-7 3M8 14v17q0 3 3 3h13q3 0 3-3V14" fill={ink} />
    <path d="M13 19v10m5-9v9m5-10v10" stroke={gold} strokeWidth="2.5" />
    <path d="M9 15a4 4 0 0 1 1-8 5 5 0 0 1 9-1 5 5 0 0 1 7 2 4 4 0 0 1 0 7Z" fill={ink} />
  </>,
  "sports-stand": <>
    <path d="M12 11H5q0 10 10 10m13-10h7q0 10-10 10m-5 5v6m-7 1h14" />
    <path d="M11 7h18c0 12-3 19-9 19s-9-7-9-19Z" fill={ink} />
    <path d="m20 11 1.4 3 3.2.4-2.4 2.3.6 3.3-2.8-1.6-2.8 1.6.6-3.3-2.4-2.3 3.2-.4Z" fill={gold} stroke="none" />
  </>,
  "local-event": <>
    <path d="M20 14C8 7 5 22 13 32c3 4 5 1 7 1s4 3 7-1c8-10 5-25-7-18Zm0 0-3-8" fill={ink} />
    <path d="M21 11q0-7 9-7-1 7-9 7Z" fill={gold} stroke="none" />
    <path d="M13 22q0-4 3-4" />
  </>,
  "school-open-day": <>
    <rect x="7" y="9" width="18" height="25" rx="2" transform="rotate(-16 16 21)" fill={ink} />
    <g transform="rotate(12 23 19)">
      <rect x="14" y="6" width="19" height="26" rx="2" fill={ink} />
      <path d="m23.5 12 2 5 4 2-4 2-2 5-2-5-4-2 4-2Z" fill={gold} stroke="none" />
    </g>
  </>,
  "themed-event": <>
    <path d="M3 12c8 0 12 0 17 4 5-4 9-4 17-4l-3 12c-2 7-9 6-14 1-5 5-12 6-14-1Z" fill={ink} />
    <path d="M9 18q6 0 8 5-6 1-8-5Zm22 0q-6 0-8 5 6 1 8-5Z" fill={gold} stroke="none" />
  </>,
  burtomics: <>
    <path d="M7 12h6l3-5h8l3 5h6a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V15a3 3 0 0 1 3-3Z" fill={ink} />
    <circle cx="20" cy="21" r="7" />
    <path d="M17 21q0-3 3-3m9-1h2" stroke={gold} />
  </>,
  "genova-comics": <>
    <path d="m20 4 14 8v16l-14 8-14-8V12Z" fill={ink} />
    <path d="m6 12 14-1 14 1m-28 16 6-3 8 11 8-11 6 3M20 4v7" />
    <path d="m20 11 8 14H12Z" stroke={gold} />
  </>,
  "megacon-genova": <>
    <path d="M9 7h22a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H18l-9 6v-6a5 5 0 0 1-5-5V12a5 5 0 0 1 5-5Z" fill={ink} />
    <path d="m23 10-10 10h6l-2 7 10-11h-7Z" fill={gold} stroke="none" />
  </>,
  "lucca-comics": <>
    <path d="M5 33V14h5v4h5v-6h10v6h5v-4h5v19H5Zm10-21V6h3v2h4V6h3v6" fill={ink} />
    <path d="M16 33v-7a4 4 0 0 1 8 0v7" stroke={gold} />
    <path d="M10 23v3m20-3v3" />
  </>,
  "milan-games-week": <>
    <path d="M12 10q8 2 16 0c5-1 7 7 9 17 1 6-5 7-8 3l-4-5H15l-4 5c-3 4-9 3-8-3 2-10 4-18 9-17Z" fill={ink} />
    <path d="M10 18h6m-3-3v6" />
    <path d="M25 20h.1m3-4h.1" stroke={gold} strokeWidth="3.5" />
  </>,
  romics: <>
    <path d="M4 31V16l11-3 4-5 17-3v26Zm0-9 32-5M20 13l16-3" fill={ink} />
    <path d="M9 31v-4a2 2 0 0 1 4 0v4m4 0v-5a2.5 2.5 0 0 1 5 0v5m4 0v-6a3 3 0 0 1 6 0v6" stroke={gold} />
  </>,
  "napoli-comicon": <>
    <path d="M28 17h4c6 0 4 9-5 9M6 15h23q0 15-11 15T6 15Z" fill={ink} />
    <path d="M5 33h26" />
    <path d="M14 11c-4-4 4-4 0-8m7 8c-4-4 4-4 0-8" stroke={gold} />
  </>,
  "rai-tv-event": <>
    <path d="M26 17l10-5v16l-10-5Z" fill={ink} />
    <rect x="4" y="11" width="22" height="18" rx="3" fill={ink} />
    <circle cx="10" cy="17" r="2.5" fill={gold} stroke="none" />
    <path d="M10 34h10m-5-5v5" />
  </>,
  "japan-expo": <>
    <path d="M3 17q17-22 34 0L20 32Z" fill={ink} />
    <path d="m11 10 9 22 9-22M20 7v25m-3 2h6" />
    <path d="M9 22q11-13 22 0" stroke={gold} strokeWidth="3" />
  </>,
  gamescom: <>
    <path d="M6 23v-4a14 14 0 0 1 28 0v5m-4 3q0 7-9 7" />
    <rect x="5" y="18" width="8" height="12" rx="3" fill={ink} />
    <rect x="27" y="18" width="8" height="12" rx="3" fill={ink} />
    <path d="M18 34h4" stroke={gold} strokeWidth="3" />
  </>,
  "san-diego-comic-con": <>
    <path d="M20 12Q12 7 4 9v21q8-2 16 3 8-5 16-3V9q-8-2-16 3v21" fill={ink} />
    <path d="m9 15 7 1m-7 4 7 1m-7 4 4 .6" />
    <path d="m28 14 1.4 4.5L33 20l-3.6 1.5L28 26l-1.4-4.5L23 20l3.6-1.5Z" fill={gold} stroke="none" />
  </>,
  "time-travel": <>
    <circle cx="20" cy="22" r="13" fill={ink} />
    <path d="M20 9V4m-4 0h8M8 13 5 10m27 3 3-3" />
    <path d="M20 14v8l6 3" stroke={gold} />
  </>,
  eldorado: <>
    <path d="M3 33v-5h4v-5h4v-5h4v-6h10v6h4v5h4v5h4v5ZM15 18h10" fill={ink} />
    <path d="m16 33 3-15m5 15-3-15M20 4v3m-8 0 2 2m14-2-2 2" stroke={gold} />
  </>,
  "cthulhu-challenge": <>
    <path d="M8 32C24 23 7 6 24 5c11-1 13 14 4 14-7 0-6-8-2-7-6-4-8 4-4 10 3 5 5 7 4 10" fill={ink} />
    <path d="M4 33q4-3 8 0t8 0 8 0 8 0" />
    <path d="M21 29h.1M19 24h.1M17 19h.1" stroke={gold} strokeWidth="2.5" />
  </>,
};

export function EventArt({ id }: { id: AcquisitionEventId }) {
  return (
    <svg
      className="event-art"
      viewBox="0 0 40 40"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {symbols[id]}
    </svg>
  );
}
