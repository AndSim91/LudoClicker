import { GAME_CONFIG } from "../../game/config";

export function ChroniclesGate({ count }: { count: number }) {
  const size = GAME_CONFIG.chroniclesTeamSize;
  return (
    <svg className="chronicles-gate" viewBox="0 0 720 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <image href="/assets/chronicles-gate.svg" width="720" height="200" />
      {Array.from({ length: size }, (_, index) => {
        const rank = Math.floor(index / 2);
        const side = index % 2 ? 1 : -1;
        return (
          <g key={index} className={index < count ? "is-present" : ""}
            transform={`translate(${360 + side * (26 + rank * 41)} ${164 + rank * 12}) scale(${side * (1 + rank * 0.12)} ${1 + rank * 0.12})`}>
            <ellipse rx="17" ry="3" fill="#030b18" opacity=".8" />
            <path d="M-7 0l1-17H6L7 0H2L0-10-2 0Z" fill="#030b18" />
            <path d="M-6-38c-3-15 13-16 12-1l6 4c2 10 1 19 6 27L3-6l-14-3 2-17-2-7Z"
              stroke="currentColor" fill="#09132a" />
            <path fill="currentColor" opacity=".35" d="M-5-38q3-16 10-5l-2 9 6 20-9-11-3-8-4 14z" />
            <path d="M-6-37 0-33l7-5m-17 5 10 9 11-10M-8-12l10 3 14-2" stroke="currentColor" fill="none" />
            <path fill="currentColor" d="M0-32 2-29 0-26-2-29Z" />
          </g>
        );
      })}
    </svg>
  );
}
