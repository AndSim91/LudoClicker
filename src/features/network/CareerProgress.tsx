import { ACQUISITION_EVENTS } from "../../content/events";
import { UPGRADE_DEFINITIONS } from "../../content/upgrades";
import {
  FINALE_REQUIRED_SECRET_LEGENDARIES,
  getFinaleRequirements,
} from "../../game/finale";
import { CONSTELLATION_PRESTIGES, CONSTELLATION_SIZE, CONSTELLATION_SLOTS, EDGES, getLitStars } from "../../content/constellation";
import type { GameState } from "../../game/types";
import { formatStat } from "../../shared/formatters";

const milestones = ACQUISITION_EVENTS.flatMap((event) =>
  event.requiredNetworkSchools && !event.requiresSecretUpgrade
    ? [{ schools: event.requiredNetworkSchools, event }]
    : [],
).sort((a, b) => a.schools - b.schools);

const networkUpgrades = UPGRADE_DEFINITIONS.filter((upgrade) => upgrade.category === "network" && !upgrade.hidden);

function nextUpgrades(schools: number, levels: GameState["upgrades"]) {
  const titles = networkUpgrades.flatMap((upgrade) => {
    if (upgrade.levelNetworkSchools) {
      const level = upgrade.levelNetworkSchools.indexOf(schools + 1) + 1;
      // Older saves can already own the level that this foundation would open.
      if (level <= levels[upgrade.id]) return [];
      return [level === 1 ? upgrade.title : `${upgrade.title} (livello ${level})`];
    }
    return upgrade.requiredNetworkSchools === schools + 1 ? [upgrade.title] : [];
  });
  return titles.length ? `Dopo la prossima fondazione potrai acquistare ${titles.join(" e ")}.` : null;
}

function nextMilestone(schools: number) {
  const next = milestones.find((entry) => entry.schools > schools);
  if (!next) return null;
  const { event } = next;
  const left = next.schools - schools;
  return `${event.title} · ${left === 1 ? "alla prossima fondazione" : `tra ${left} fondazioni`} e con ${formatStat(event.unlockMembers)} di Fama nella nuova scuola.`;
}

function OrderSymbol({ lit }: { lit: number }) {
  return (
    <svg className="network-symbol" viewBox="-12 -8 208 256" aria-hidden="true">
      {EDGES.map(([a, b]) => {
        const [from, x1, y1] = CONSTELLATION_SLOTS[a];
        const [to, x2, y2] = CONSTELLATION_SLOTS[b];
        return <line key={from + to} x1={x1} y1={y1} x2={x2} y2={y2}
          stroke={Math.max(a, b) < lit ? "var(--onde-wave)" : "var(--line-strong)"} strokeWidth={2.6} />;
      })}
      {CONSTELLATION_SLOTS.map(([key, cx, cy], index) => (
        <circle key={key} cx={cx} cy={cy} r={index ? 4 : 6} fill={index < lit ? "#ffe39b" : "var(--line-strong)"} />
      ))}
    </svg>
  );
}

export function CareerProgress({ state, onOpenCthulhu, showSymbol }: { state: GameState; onOpenCthulhu?: () => void; showSymbol?: boolean }) {
  const progress = getFinaleRequirements(state);
  const won = Boolean(state.finale?.cthulhu?.wins);
  const event = nextMilestone(progress.schools);
  const upgrades = nextUpgrades(progress.schools, state.upgrades);
  const goals = [
    ["Stelle dell’Ordine", progress.stars, CONSTELLATION_SIZE],
    ["Segreti scoperti", progress.secretLegendaries, FINALE_REQUIRED_SECRET_LEGENDARIES],
  ] as const;
  return (
    <section id="network-career" className="network-career" aria-label="Progressi di carriera">
      {showSymbol && <OrderSymbol lit={progress.stars} />}
      <div>
        <h2>{won ? "L’Ordine completo · Modalità libera" : progress.unlocked ? "R’lyeh è emersa" : "La costellazione dell’Ordine"}</h2>
        {progress.unlocked ? (
          <button type="button" className="network-found" onClick={onOpenCthulhu}>
            {won ? "Riaffronta Cthulhu" : "Sfida Cthulhu nei Tornei"}
          </button>
        ) : (
          <p>{progress.schools < CONSTELLATION_PRESTIGES
            ? `Fondazioni ${progress.schools}/${CONSTELLATION_PRESTIGES} · La prossima fondazione accende ${getLitStars(progress.schools + 1) - progress.stars} stelle. Completa il simbolo e tutte le schede dei Leggendari Segreti per rivelare la sfida finale.`
            : "Simbolo completo. Scopri i Leggendari Segreti che mancano nel Ludodex per rivelare la sfida finale."}</p>
        )}
        {upgrades && <p>{upgrades}</p>}
        {event && <p>{event}</p>}
      </div>
      {goals.map(([label, count, target]) => (
        <div className="network-goal" key={label}>
          <span>{label}</span>
          <b>{count >= target && "✓ "}{count}/{target}</b>
          <progress aria-label={label} max={target} value={Math.min(count, target)} />
        </div>
      ))}
    </section>
  );
}
