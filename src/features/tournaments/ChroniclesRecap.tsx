import { GAME_CONFIG } from "../../game/config";
import type {
  ChroniclesDuelResult,
  ChroniclesProgress,
  TournamentDiscipline,
  TournamentParticipant,
  TournamentResult,
} from "../../game/types";
import { CHOICE_LABELS, KEY_HINT, legendaryName } from "./chroniclesPresentation";
import { participantName } from "./tournamentPresentation";

export interface ChroniclesActions {
  progress: ChroniclesProgress;
  onContinue: (discipline?: TournamentDiscipline) => void;
}

function DuelOutcome({ duel }: { duel: ChroniclesDuelResult }) {
  const won = duel.playerWins === 2;
  const name = legendaryName(duel.legendaryId);
  return (
    <li>
      <strong>
        {duel.discipline === "arena" ? "Arena" : "Stile"} · Sfida {won ? "vinta" : "persa"} {duel.playerWins}–{duel.legendaryWins}
      </strong>
      <span>{won
        ? `${name} entra nella scuola · +${GAME_CONFIG.chroniclesLegendaryFameReward} Fama`
        : `Ha vinto ${name}`}</span>
      <small>
        Ultima mano · Tu con {CHOICE_LABELS[duel.lastHand.playerChoice]} contro {CHOICE_LABELS[duel.lastHand.legendaryChoice]}
      </small>
    </li>
  );
}

export function ChroniclesRecap({
  result, participantById, actions,
}: {
  result: TournamentResult;
  participantById: ReadonlyMap<string, TournamentParticipant>;
  actions: ChroniclesActions;
}) {
  const best = (ranking: string[]) => {
    const index = ranking.findIndex((id) => participantById.get(id)?.ownedContactId);
    return { position: index + 1, athlete: participantById.get(ranking[index]) };
  };
  const arena = best(result.arenaRanking);
  const style = best(result.styleRanking);
  const double = arena.position === 1 && style.position === 1;
  const headline = double
    ? arena.athlete === style.athlete
      ? `Doppietta di ${participantName(arena.athlete)}`
      : "Doppietta della scuola"
    : arena.position === 1 ? "Hai vinto in Arena"
    : style.position === 1 ? "Hai vinto in Stile"
    : "I migliori della tua scuola";
  const { activeChallenge, keys } = actions.progress;
  const challenge = activeChallenge?.tournamentResultId === result.id ? activeChallenge : undefined;
  const duels = result.chroniclesDuels ?? [];
  const remaining = challenge ? 1 + challenge.queuedDisciplines.length : 0;
  const retry = challenge && duels.at(-1)?.legendaryId === challenge.legendaryId;
  const action = challenge?.hands.length ? "Riprendi la sfida con" : retry ? "Rivincita con" : "Sfida";
  const titles = Number(arena.position === 1) + Number(style.position === 1);
  return (
    <section className="chronicles-recap" aria-label="Esito delle Chronicles">
      <div>
        <h3>{headline}</h3>
        <dl>
          {[arena, style].map(({ position, athlete }, index) => (
            <div key={index}>
              <dt>{index === 0 ? "Arena" : "Stile"}</dt>
              <dd>{position > 0 && <b>{position}°</b>} {participantName(athlete)}</dd>
            </div>
          ))}
        </dl>
      </div>
      {duels.length > 0 && (
        <ol aria-label="Sfide concluse">
          {duels.map((duel) => <DuelOutcome key={duel.discipline} duel={duel} />)}
        </ol>
      )}
      <div className="chronicles-next">
        {challenge ? (
          <>
            <strong>{remaining === 1 ? "1 sfida disponibile" : "2 sfide disponibili"}</strong>
            <p>{challenge.hands.length
              ? `Hai lasciato la sfida sul ${challenge.playerWins}–${challenge.legendaryWins}.`
              : retry
                ? "Il titolo di Stile ti dà un’altra sfida. Si riparte da 0–0."
                : `Vinci due mani per reclutare un Leggendario. Bonus di ${GAME_CONFIG.chroniclesLegendaryFameReward} Fama.`}</p>
            <button type="button" onClick={() => actions.onContinue(challenge.discipline)}>
              {action} {legendaryName(challenge.legendaryId)}
            </button>
          </>
        ) : (
          <>
            <strong>{titles === 0 ? "Nessun titolo questa volta" :
              duels.length < titles && result.chroniclesDuels ? "Nessun altro Leggendario disponibile" :
              "Sfide concluse"}</strong>
            <p>{keys === 0 ? KEY_HINT : `${keys} ${keys === 1 ? "chiave disponibile" : "chiavi disponibili"} per la prossima edizione.`}</p>
            <button type="button" onClick={() => actions.onContinue()}>Torna alla squadra</button>
          </>
        )}
      </div>
    </section>
  );
}
