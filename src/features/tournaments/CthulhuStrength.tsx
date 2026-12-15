import { scoreTeam, type Challenger } from "../../game/cthulhu";
import type { CthulhuResult } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { FRONTS, getOmen, type Front } from "./cthulhuPresentation";

export function Crest({ front }: { front: Front }) {
  return (
    <svg viewBox="0 0 56 56" className="abyss-crest" aria-hidden="true" fill="none"
      stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M28 1 54 28 28 55 2 28Z" opacity=".48" />
      <circle cx="28" cy="28" r="21" fill="currentColor" fillOpacity=".06" />
      <circle cx="28" cy="28" r="18" strokeDasharray="1 4.65" />
      {front === "arena" ? (
        <path strokeWidth="2" d="M18 18 23 19 39 36 36 39 19 23ZM31 37 37 31M26 32 19 39 17 36 24 30M19 31 25 37M30 23 34 19 39 18 38 23 34 27" />
      ) : (
        <path strokeWidth="2" d="M28 13C30 24 32 26 42 28 31 30 30 32 28 43 26 32 24 30 14 28 24 26 26 24 28 13ZM18 17V23M15 20H21M37 33V39M34 36H40" />
      )}
    </svg>
  );
}

export function Difference({ value, previous }: { value: number; previous: number }) {
  // Confronta gli interi mostrati nelle due schermate.
  const delta = Math.round(value) - Math.round(previous);
  return (
    <span className="abyss-delta" data-tone={delta > 0 ? "up" : delta < 0 ? "down" : undefined}>
      {delta > 0 ? "+" : ""}{delta ? formatStat(delta) : "±0"}
    </span>
  );
}

function Strength({ front, value, previous }: { front: Front; value?: number; previous?: number }) {
  const omen = getOmen(value ?? 0);
  return (
    <div className="abyss-front" data-front={front}>
      <div>
        <Crest front={front} />
        <span>{FRONTS[front]}</span>
        {value !== undefined && previous !== undefined && <Difference value={value} previous={previous} />}
      </div>
      <b>{value === undefined ? "???" : formatStat(value)} <small>contro <strong>?????</strong></small></b>
      <div className="abyss-current" aria-hidden="true">
        {value !== undefined && value > 0 && <i style={{ left: `${omen.position}%` }} />}
      </div>
      <small>{value === undefined ? "Valore nascosto" : value ? omen.label : "Il mare tace"}</small>
    </div>
  );
}

export function CthulhuStrength({ team, complete, last }: {
  team: Challenger[];
  complete: boolean;
  last?: CthulhuResult;
}) {
  const score = complete || team.every((person) => person.visible) ? scoreTeam(team) : undefined;
  const previous = complete ? last : undefined;
  return (
    <div aria-live="polite">
      <div className="abyss-fronts">
        <Strength front="arena" value={score?.arena} previous={previous?.arena} />
        <Strength front="style" value={score?.style} previous={previous?.style} />
      </div>
      <p className="abyss-hint">
        {previous && "Variazioni rispetto all’ultima sfida. "}
        Le barre indicano il potenziale dei sei con il sigillo completo. Ogni tocco conta.
      </p>
    </div>
  );
}
