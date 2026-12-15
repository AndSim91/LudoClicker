import type { SuperbaEdition } from "../../content/superbaEditions";
import type { OpenTournamentTab } from "./OpenTournamentTabs";

/** Stemma compatto: le stesse sagome devono restare leggibili anche a 30 px. */
export function OpenTournamentCrest({ theme }: { theme: OpenTournamentTab | SuperbaEdition }) {
  if (typeof theme === "object") {
    return <img className="open-tab-crest" src={theme.logo} alt="" />;
  }
  return (
    <svg className="open-tab-crest" viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <circle cx="28" cy="28" r="26.5" fill="var(--open-seal)" stroke="currentColor" />
      <circle cx="28" cy="28" r="23" stroke="currentColor" opacity=".45" strokeDasharray="1 3" />
      {theme === "reptile" ? (
        <g strokeLinejoin="round">
          <path d="M7 15l15 5 6-7 6 7 15-5-5 18-16 12-16-12z" fill="#204426" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 15l21 11 21-11-15 5-6-7-6 7z" fill="#73b83e" />
          <path d="M12 22l13 6 3 12 3-12 13-6-5 12-11 8-11-8z" fill="#091e15" />
          <path d="M14 25l10 4-2 3-5-2zm28 0-10 4 2 3 5-2zM23 35l3 2-1-3zm10 0-3 2 1-3z" fill="currentColor" />
        </g>
      ) : theme === "chronicles" ? (
        <g stroke="currentColor">
          <path d="M28 5v6m0 34v6M5 28h6m34 0h6M10 28l18-18 18 18-18 18Z" opacity=".45" />
          <circle cx="21" cy="21" r="8" fill="var(--open-seal)" strokeWidth="3" />
          <path d="M27 27l14 14m-9-9 4-4m1 9 4-4" strokeWidth="3" strokeLinecap="round" />
          <path d="M21 17l1 3 3 1-3 1-1 3-1-3-3-1 3-1zm18-5 1 4 4 1-4 1-1 4-1-4-4-1 4-1zM15 33l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="currentColor" stroke="none" />
        </g>
      ) : (
        <>
          <path d="M28 9 45 34H11Z M28 46 11 19h34Z" stroke="currentColor" opacity=".5" />
          <path d="M28 11q-15 0-11 16l-4-4 5 11 10 5 10-5 5-11-4 4q4-16-11-16Z" fill="#174e4c" stroke="currentColor" />
          <path d="m18 18 9 5-4-10 5 7 5-7-4 10 9-5-10 12z" fill="#397968" />
          <path d="M17 22l11 6 11-6-4 10H21z" fill="#00101b" />
          <path d="M19 25l7 4q-5 2-7-4zm18 0-7 4q5 2 7-4z" fill="#ffdb83" />
          {[-1, 1].map((side) => (
            <path key={side} transform={`translate(28 0) scale(${side} 1)`} stroke="currentColor" strokeWidth="2" strokeLinecap="round"
              d="M3 32c5 0 4 9 12 5M1 33c-3 6 8 7 4 12M7 33c5 0 6-6 11-2" />
          ))}
        </>
      )}
    </svg>
  );
}
