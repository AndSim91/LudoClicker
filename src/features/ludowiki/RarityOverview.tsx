import { PERSON_RARITIES } from "../../content/rarities";
import { getEmailBookingChance, getEnrollmentChance } from "../../game/formulas";
import { useGameStateSlices } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";
import { formatPercent } from "../../shared/formatters";

export function RarityOverview({ state: stateOverride }: { state?: GameState }) {
  const state = useGameStateSlices(["collaborators", "network", "upgrades"], stateOverride);
  return (
    <section className="rarity-overview" aria-label="Sistema di rarità">
      <h3>Probabilità e rarità</h3>
      <p>La Creatività aumenta le probabilità di prenotare la prova. Accoglienza, Istruttori e Reputazione favoriscono l'iscrizione.</p>
      <div>
        {Object.values(PERSON_RARITIES).map((rarity) => (
          <article key={rarity.id} className={`rarity-${rarity.id}`}>
            <header>
              <h4 className={`rarity-name rarity-${rarity.id}`}>{rarity.label}</h4>
              <span>{formatPercent(rarity.queueAppearanceChance)} in coda</span>
            </header>
            <dl>
              <dt>Prova dopo l'email</dt>
              <dd>{formatPercent(getEmailBookingChance(state, rarity.id))}</dd>
              <dd>Base {formatPercent(rarity.baseTrialBookingChance)}</dd>
              <dt>Iscrizione dopo la prova</dt>
              <dd>{formatPercent(getEnrollmentChance(state, rarity.id))}</dd>
              <dd>Base {formatPercent(rarity.baseEnrollmentChance)} · max {formatPercent(rarity.maxEnrollmentChance)}</dd>
              <dt>Email → iscritto (base)</dt>
              <dd>{formatPercent(rarity.baseTrialBookingChance * rarity.baseEnrollmentChance)}</dd>
            </dl>
            <span>{rarity.collaboratorDescription}</span>
          </article>
        ))}
      </div>
    </section>
  );
}
