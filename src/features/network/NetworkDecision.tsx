import { ArrowRight, ChevronRight, Lightbulb, Trophy } from "lucide-react";
import { GAME_CONFIG } from "../../game/config";
import { getFameForReputationPoint, getReputationLevel, getReputationStep, type PrestigeReputationPreview } from "../../game/reputation";
import type { GameState } from "../../game/types";
import { formatStat } from "../../shared/formatters";

function points(n: number) {
  return `${formatStat(n)} ${n === 1 ? "punto" : "punti"}`;
}

function breakdown(preview: PrestigeReputationPreview, saved: number) {
  const title = GAME_CONFIG.reputationAcademyTitlePoints;
  const bonus = preview.points / (preview.councilDoubled ? 2 : 1) - title - preview.famePoints;
  const parts = [`${title} per l’Accademico`, `${preview.famePoints} per la Fama`];
  if (bonus) parts.push(`${bonus} di bonus`);
  const base = parts.join(" + ");
  const earned = preview.councilDoubled ? `(${base}) × 2 per il Gran Consiglio` : base;
  return saved ? `${earned} + ${formatStat(saved)} non spesi` : earned;
}

export function NetworkDecision({
  state, preview, titled, ready, trigger, onPrepare, detailsOpen, toggleDetails,
}: {
  state: GameState;
  preview: PrestigeReputationPreview;
  titled: boolean;
  ready: boolean;
  trigger: React.Ref<HTMLButtonElement>;
  onPrepare: () => void;
  detailsOpen: boolean;
  toggleDetails: () => void;
}) {
  const saved = state.network.reputation;
  const fame = state.school.fame;
  const target = getFameForReputationPoint(preview.famePoints + 1);
  const multiplier = preview.councilDoubled ? 2 : 1;
  const national = GAME_CONFIG.reputationNationalTitlePoints * multiplier;
  const events = getReputationLevel(state, "events");
  const step = Math.round(getReputationStep("events") * 100);
  const hint = events === 0
    ? `1 punto in Eventi ti dà il ${step}% di contatti in più.`
    : events < GAME_CONFIG.reputationUpgradeMaxLevel
      ? `Con 1 punto in Eventi il bonus contatti passa da +${events * step}% a +${(events + 1) * step}%.`
      : "Puoi conservare i punti che non spendi per le prossime scuole.";

  return (
    <section className="network-decision" data-tutorial-region="network-ready" aria-label="Quando fondare una scuola">
      <div className="network-options">
        <section>
          <h2>{ready ? "Se fondi ora" : titled ? "Alla fondazione" : "Prossimo obiettivo"}</h2>
          {titled ? (
            <>
              <p className="network-total">{points(saved + preview.points)} Reputazione</p>
              <p>{breakdown(preview, saved)}</p>
            </>
          ) : (
            <>
              <p className="network-total">Vinci l’Accademico</p>
              <p>Ti basta un titolo in Arena o Stile.</p>
              {saved > 0 && <p>Hai ancora {points(saved)} Reputazione da spendere.</p>}
            </>
          )}
          <p className="network-advice"><Lightbulb aria-hidden /><span>{hint}</span></p>
        </section>
        <section>
          <h2>{ready ? "Se aspetti" : "Come ottenere più punti"}</h2>
          <div className="network-fame"><strong>Fama</strong><strong>{formatStat(fame)} / {formatStat(target)}</strong></div>
          <progress aria-label="Fama per il prossimo bonus Reputazione" value={fame} max={target} />
          <p>{target - fame === 1 ? "Ti manca 1" : `Ti mancano ${formatStat(target - fame)}`} di Fama per {points(multiplier)} extra.</p>
          <p className="network-advice"><Trophy aria-hidden /><span>{preview.nationalWin
            ? `Hai già ottenuto ${points(national)} per il Nazionale.`
            : `Vinci il Nazionale per altri ${points(national)}.`}</span></p>
        </section>
      </div>
      <div className="network-actions">
        <button type="button" className="network-link" aria-expanded={detailsOpen} aria-controls={detailsOpen ? "network-details" : undefined}
          onClick={(event) => {
            const button = event.currentTarget;
            toggleDetails();
            if (!detailsOpen) requestAnimationFrame(() => button.scrollIntoView?.({ block: "start" }));
          }}>
          Cosa conservi e cosa riparte da zero <ChevronRight size={17} aria-hidden />
        </button>
        <button type="button" ref={trigger} className="network-found" data-tutorial-region="network-found" disabled={!ready} onClick={onPrepare}>
          Prepara la nuova scuola <ArrowRight size={22} aria-hidden />
        </button>
      </div>
    </section>
  );
}
