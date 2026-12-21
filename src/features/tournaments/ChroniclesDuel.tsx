import { SECRET_LEGENDARIES } from "../../content/secretLegendaries";
import { GAME_CONFIG } from "../../game/config";
import type { ChroniclesChallenge, RockPaperScissorsChoice } from "../../game/types";
import { LegendaryPortrait } from "../people/ContactPortrait";
import { ChroniclesHandReplay } from "./ChroniclesClash";
import { ChroniclesChoiceIcon } from "./ChroniclesIcons";
import { CHOICE_LABELS, latestHand, legendaryName } from "./chroniclesPresentation";

const moves = [
  ["paper", "Avvolge il sasso"],
  ["scissors", "Taglia la carta"],
  ["rock", "Rompe la forbice"],
] as const;

const outcomes = {
  player: "Mano vinta",
  legendary: "Mano persa",
  draw: "Pareggio · si rigioca",
};

function Score({ name, wins }: { name: string; wins: number }) {
  return (
    <div>
      <small>{name}</small>
      <strong key={wins}>{wins}</strong>
      <span aria-hidden="true">
        <i className={wins >= 1 ? "is-lit" : ""} />
        <i className={wins >= 2 ? "is-lit" : ""} />
      </span>
    </div>
  );
}

function HandHistory({ challenge, opponent }: { challenge: ChroniclesChallenge; opponent: string }) {
  const { hands } = challenge;
  const duel = latestHand(challenge);
  const last = duel?.lastHand;
  return (
    <div className="chronicles-hand-history" aria-live="polite">
      <div className="chronicles-hand-title">
        <h3>{last ? `Ultima mano · ${hands.length}` : "Prima mano"}</h3>
        {duel && <ChroniclesHandReplay duel={duel} />}
      </div>
      {last ? (
        <>
          <div className="chronicles-last" key={hands.length} data-outcome={last.outcome}>
            <span>
              <ChroniclesChoiceIcon choice={last.playerChoice} />
              Tu · {CHOICE_LABELS[last.playerChoice]}
            </span>
            <b>vs</b>
            <span>
              <ChroniclesChoiceIcon choice={last.legendaryChoice} />
              {opponent} · {CHOICE_LABELS[last.legendaryChoice]}
            </span>
            <strong>{outcomes[last.outcome]}</strong>
          </div>
          {hands.length > 1 && (
            <ol aria-label="Mani precedenti">
              {hands.slice(-5, -1).reverse().map((hand, index) => (
                <li key={hands.length - index - 1} data-outcome={hand.outcome}>
                  <span>{hands.length - index - 1}. {CHOICE_LABELS[hand.playerChoice]} vs {CHOICE_LABELS[hand.legendaryChoice]}</span>
                  <em>{outcomes[hand.outcome]}</em>
                </li>
              ))}
            </ol>
          )}
        </>
      ) : (
        <p>Tu e {opponent} scegliete insieme. Chi vince la mano guadagna un punto. In caso di pareggio si rigioca.</p>
      )}
    </div>
  );
}

export function ChroniclesDuel({
  challenge, completed, onPlayHand,
}: {
  challenge: ChroniclesChallenge;
  completed: number;
  onPlayHand: (choice: RockPaperScissorsChoice) => void;
}) {
  const total = completed + 1 + challenge.queuedDisciplines.length;
  const { firstName, school } = SECRET_LEGENDARIES[challenge.legendaryId];
  const { playerWins, legendaryWins, discipline } = challenge;
  return (
    <section className="chronicles-duel" aria-labelledby="chronicles-duel-title">
      <header className="chronicles-duel-heading" data-discipline={discipline}>
        <div className="chronicles-portrait" aria-hidden="true">
          <LegendaryPortrait id={challenge.legendaryId} />
        </div>
        <div>
          <h2 id="chronicles-duel-title">Sfida leggendaria</h2>
          <strong className="rarity-name rarity-secret-legendary">{legendaryName(challenge.legendaryId)}</strong>
          <p>{school.name} · {school.city || school.nation}</p>
          <small>Sfida {completed + 1} di {total} · Titolo di {discipline === "arena" ? "Arena" : "Stile"}</small>
        </div>
      </header>
      <div
        className="chronicles-score"
        aria-live="polite"
        aria-label={`Punteggio: tu ${playerWins}, ${firstName} ${legendaryWins}`}
      >
        <Score name="Tu" wins={playerWins} />
        <b aria-hidden="true">VS</b>
        <Score name={firstName} wins={legendaryWins} />
        <em>{playerWins === 1 && legendaryWins === 1 ? "Mano decisiva" : "Primo a 2"}</em>
      </div>
      <p className="chronicles-stakes">
        Vinci due mani per portare <b>{firstName}</b> nella scuola e ottenere <b>+{GAME_CONFIG.chroniclesLegendaryFameReward} Fama</b>.
      </p>
      <div className="chronicles-choice-area">
        <div className="chronicles-choice-controls">
          <h3>Scegli la tua mossa</h3>
          <div>
            {moves.map(([choice, rule]) => (
              <button
                key={choice}
                type="button"
                data-move={choice}
                onClick={() => onPlayHand(choice)}
                aria-label={`Gioca ${CHOICE_LABELS[choice]}`}
                aria-description={rule}
              >
                <ChroniclesChoiceIcon choice={choice} />
                <strong>{CHOICE_LABELS[choice]}</strong>
                <small>{rule}</small>
              </button>
            ))}
          </div>
        </div>
        <HandHistory challenge={challenge} opponent={firstName} />
      </div>
      <footer>
        {challenge.queuedDisciplines.length
          ? "Il titolo di Stile ti garantisce una seconda sfida."
          : "È l’ultima sfida di questa edizione."}
      </footer>
    </section>
  );
}
