export const INCIDENT_DAY_MS = 30_000;
// From 0.6 s through 9 s every event scores, and the longest interval is 0.9 × 1.3 s.
export const MIN_FULL_DAY_POINTS = 8;
export type IncidentKind = "normal" | "big" | "urgent" | "calm";

export function multiplier(combo: number): number {
  return Math.min(3, 1 + Math.floor(combo / 5) * 0.5);
}

export function incidentValue(kind: IncidentKind): number {
  return kind === "calm" ? 0 : kind === "big" ? 3 : kind === "urgent" ? 2 : 1;
}

/** Fix the whole day's score before the first click, including incidents after a reload. */
export function planIncidentDay(random = Math.random, start = 0, end = INCIDENT_DAY_MS) {
  const events: { at: number; kind: IncidentKind }[] = [];
  let available = 0;
  let combo = 0;
  let at = start + 600;
  while (at < end - 1_200) {
    const roll = random();
    const kind = at > 9_000 && roll < 0.13
      ? "calm"
      : at > 6_000 && roll < 0.25
        ? "big"
        : at > 4_000 && roll < 0.34 ? "urgent" : "normal";
    events.push({ at, kind });
    if (kind !== "calm") available += incidentValue(kind) * multiplier(++combo);
    at += (900 - 480 * at / INCIDENT_DAY_MS) * (0.7 + random() * 0.6);
  }
  return { events, available };
}
