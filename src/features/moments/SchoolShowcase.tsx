import { GymTrophy } from "../people/GymTrophy";

/** Primo piano della teca. La foto è la stessa inquadratura che si ferma al flash. */
export function SchoolShowcase() {
  return (
    <div className="t1-showcase">
      <svg className="t1-diploma" viewBox="-48 -60 96 126">
        <rect x="-48" y="-60" width="96" height="126" fill="#fae8cc" />
        <rect x="-43" y="-55" width="86" height="116" fill="none" stroke="#85413c" strokeWidth="1.2" />
        <rect x="-40" y="-52" width="80" height="110" fill="none" stroke="#b87b4a" strokeWidth=".7" />
        <path d="M-40 -41Q-30 -41 -30 -52M30 -52Q30 -41 40 -41" stroke="#9e613c" fill="none" />
        <image href="/assets/orders/onde.webp" x="-9" y="-47" width="18" height="21" filter="brightness(.4) sepia(1)" />
        <path d="M-25 -22H25" stroke="#6b3834" strokeWidth="4" />
        <path d="M-18 -16H18M-31 -6H30M-31 0H22M-31 6H28M-31 12H30M-31 18H27M-31 24H-2"
          stroke="#845445" opacity=".8" strokeWidth="1.6" />
        <path d="M-32 44Q-25 37 -31 36Q-33 42 -26 39T-17 43L-11 38H2" fill="none" stroke="#724036" />
        <path d="M15 36L12 56L20 50L24 57L27 37" fill="#942433" />
        <circle cx="21" cy="35" r="13" fill="#9c302a" stroke="#f1b45e" strokeWidth="1.6" />
        <path d="M21 25L24 33L32 35L24 37L21 45L18 37L12 35L18 33Z" fill="#ffcc75" />
        <circle cy="-56" r="4" fill="#ffdc8c" stroke="#7f463c" />
      </svg>
      <svg className="t1-prize" viewBox="-70 -162 140 174">
        <ellipse cx="8" cy="1" rx="76" ry="7" fill="#0c0812" opacity=".86" />
        <g transform="scale(5.85)"><GymTrophy prize="school" /></g>
        <ellipse cy="-140.4" rx="41.7" ry="5.6" fill="#d59255" stroke="#ffdfaa" strokeWidth="1.6" />
        <ellipse cy="-140" rx="38.8" ry="3.4" fill="#572b1f" />
        <path d="M-36 -130Q0 -122 36 -130M-34 -126Q0 -118 34 -126"
          stroke="#ffdfad" fill="none" strokeWidth="1.25" opacity=".68" />
        <image href="/assets/orders/onde.webp" x="-10" y="-122" width="20" height="24" opacity=".82" filter="sepia(1) brightness(.3)" />
        <rect x="-32" y="-23" width="64" height="17" fill="#f3c477" stroke="#6b3b22" strokeWidth="1.6" rx="1.7" />
        <text y="-10" textAnchor="middle" fill="#522215" fontFamily="var(--font-body)" fontWeight="bold" fontSize="12">I</text>
        <path className="t1-glint" d="M0 -12Q.5 -1 9 0Q.6 .8 0 12Q-.6 .9 -9 0Q-1 -.8 0 -12Z" fill="#fffce3" />
      </svg>
    </div>
  );
}
