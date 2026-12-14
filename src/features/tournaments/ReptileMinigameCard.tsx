import { useMemo } from "react";
import { GAME_CONFIG } from "../../game/config";
import { getAvailableSwords } from "../../game/equipment";
import type { ReptileOutlook } from "../../game/reptilePreparation";
import { projectReptileDay } from "../../game/reptileSimulation";
import { getEligibleSchoolContactsFromRoster } from "../../game/tournamentSimulation";
import type { GameState, ReptileActiveEdition } from "../../game/types";

export function ReptileMinigameCard({
  state, edition, outlook, onPlay, onTutorial,
}: {
  state: GameState;
  edition: ReptileActiveEdition;
  outlook: ReptileOutlook;
  onPlay: () => void;
  onTutorial: () => void;
}) {
  const { contacts, collaborators } = state;
  const eligible = useMemo(
    () => getEligibleSchoolContactsFromRoster(contacts, collaborators).length,
    [contacts, collaborators],
  );
  const { minigame } = edition;
  const done = minigame.status === "completed";
  const bonus = done ? minigame.bonusPercent : GAME_CONFIG.reptileMinigameMaxBonusPercent;
  const forecast = (percent: number) => projectReptileDay(
    edition.teamCount, getAvailableSwords(state.equipment), eligible, outlook.projectedResa, percent,
  );
  const before = forecast(0);
  const after = forecast(bonus);
  const atCap = outlook.projectedResa === 100;
  const practice = atCap && outlook.complete;
  return (
    <section className="reptile-minicard" aria-labelledby="reptile-minigame-title" data-tutorial-region="reptile-minigame">
      <span className="reptile-section-kicker">{done ? "Tentativo usato" : "Il preside in palazzetto"}</span>
      <h3 id="reptile-minigame-title">La giornata degli imprevisti</h3>
      {done ? <strong className="reptile-minicard-bonus">+{bonus}%</strong> : (
        <p>Risolvi gli imprevisti in 30 secondi. {practice
          ? "Puoi allenarti quante volte vuoi."
          : "Hai un solo tentativo per edizione."}</p>
      )}
      {outlook.readyMonth === undefined ? (
        <p>La stima sarà disponibile quando tutti i settori saranno al lavoro. {done ? "Il bonus resta valido." : `Puoi ottenere fino al +${bonus}% sulla preparazione.`}</p>
      ) : (
        <div className="reptile-forecast">
          <strong>{atCap ? (practice ? "Preparazione al massimo" : "Preparazione prevista al massimo") :
            done ? "Con il bonus ottenuto" : `Con il bonus massimo (+${bonus}%)`}</strong>
          <dl>
            <div><dt>Resa prevista</dt><dd>{Math.round(before.resa)} → {Math.round(after.resa)}</dd></div>
            <div><dt>Coppie di casa</dt><dd>{before.homeTeamCount} → {after.homeTeamCount}</dd></div>
          </dl>
          <p>
            {atCap ? "Il bonus non porta la preparazione oltre 100. " : "Stima con gli atleti e le spade di oggi. "}
            {before.missingSwords > 0 && "Le spade mancanti riducono la resa anche dopo il bonus."}
          </p>
        </div>
      )}
      {(practice || !done) && (
        <div className="reptile-panel-actions">
          {practice ? (
            <button type="button" className="primary" onClick={onTutorial}>Allenati</button>
          ) : (
            <>
              <button type="button" className="secondary" onClick={onTutorial}>Tutorial</button>
              <button type="button" className="primary" onClick={onPlay} disabled={minigame.status === "running"}>Gioca</button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
