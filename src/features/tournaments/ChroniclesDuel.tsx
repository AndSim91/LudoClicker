import { SECRET_LEGENDARIES } from "../../content/secretLegendaries";
import { GAME_CONFIG } from "../../game/config";
import type { ChroniclesChallenge, RockPaperScissorsChoice } from "../../game/types";
import { ChroniclesChoiceIcon } from "./ChroniclesIcons";
import { CHOICE_LABELS, legendaryName } from "./chroniclesPresentation";

export function ChroniclesDuel({
  challenge, completed, onPlayHand,
}: {
  challenge: ChroniclesChallenge;
  completed: number;
  onPlayHand: (choice: RockPaperScissorsChoice) => void;
}) {
  const total = completed + 1 + challenge.queuedDisciplines.length;
  const profile = SECRET_LEGENDARIES[challenge.legendaryId];
  const displayName = legendaryName(challenge.legendaryId);
  const legendaryLabel = profile.firstName.toLocaleUpperCase("it-IT");
  const initial = profile.firstName.charAt(0).toLocaleUpperCase("it-IT");
  return (
    <section className="chronicles-duel" aria-labelledby="chronicles-duel-title">
      <div className="chronicles-duel-heading">
        <div className="chronicles-monogram" aria-hidden="true">
          <span>{initial}</span>
        </div>
        <div>
          <h2 id="chronicles-duel-title">Sfida leggendaria</h2>
          <strong className="rarity-name rarity-secret-legendary">{displayName}</strong>
          <p>Vinci due mani per portare {profile.firstName} nella scuola e ottenere +{GAME_CONFIG.chroniclesLegendaryFameReward} Fama.</p>
          <small>Sfida {completed + 1} di {total} · Titolo di {challenge.discipline === "arena" ? "Arena" : "Stile"}</small>
        </div>
      </div>
      <div
        className="chronicles-score"
        aria-live="polite"
        aria-label={`Punteggio: tu ${challenge.playerWins}, ${profile.firstName} ${challenge.legendaryWins}`}
      >
        <span>
          <small>TU</small>
          <strong>{challenge.playerWins}</strong>
        </span>
        <i aria-hidden="true" />
        <span>
          <small>{legendaryLabel}</small>
          <strong>{challenge.legendaryWins}</strong>
        </span>
        <em>
          {challenge.playerWins === 1 && challenge.legendaryWins === 1
            ? "Mano decisiva"
            : "Primo a 2"}
        </em>
      </div>
      <div className="chronicles-choice-area">
        <div className="chronicles-choice-controls">
          <h3>Scegli la tua mossa</h3>
          <div>
            {(["paper", "scissors", "rock"] as const).map((choice) => (
              <button
                key={choice}
                type="button"
                onClick={() => onPlayHand(choice)}
                aria-label={`Gioca ${CHOICE_LABELS[choice]}`}
              >
                <ChroniclesChoiceIcon choice={choice} />
                <strong>{CHOICE_LABELS[choice]}</strong>
              </button>
            ))}
          </div>
        </div>
        <div className="chronicles-hand-history" aria-live="polite">
          <h3>Mani giocate · Tu contro {profile.firstName}</h3>
          {challenge.hands.length > 0 ? (
            <ol>
              {challenge.hands.slice(-5).reverse().map((hand, index) => (
                <li key={challenge.hands.length - index} data-outcome={hand.outcome}>
                  <span>{CHOICE_LABELS[hand.playerChoice]}</span>
                  <b>vs</b>
                  <span>{CHOICE_LABELS[hand.legendaryChoice]}</span>
                  <em>
                    {hand.outcome === "draw"
                      ? "Pareggio · si rigioca"
                      : hand.outcome === "player"
                        ? "Mano vinta"
                        : "Mano persa"}
                  </em>
                </li>
              ))}
            </ol>
          ) : (
            <p>La carta avvolge il sasso, il sasso rompe la forbice e la forbice taglia la carta.</p>
          )}
        </div>
      </div>
      <footer>
        {challenge.queuedDisciplines.length
          ? "Hai già una seconda sfida grazie al titolo di Stile."
          : "È l’ultima sfida di questa edizione. In caso di pareggio si rigioca la mano."}
      </footer>
    </section>
  );
}
