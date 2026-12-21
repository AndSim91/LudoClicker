import { useState } from "react";
import { Award, ChevronDown, CircleCheck, Clock3, Info, Plus, Trophy, Wallet } from "lucide-react";
import { GAME_CONFIG } from "../../game/config";
import { getFameForReputationPoint, type PrestigeReputationPreview } from "../../game/reputation";
import type { GameState } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { NetworkDetails, type NetworkPanel } from "./NetworkDetails";

function points(n: number) {
  return `${formatStat(n)} ${n === 1 ? "punto" : "punti"}`;
}

function Reward({ label, value, saved = false }: { label: string; value: number; saved?: boolean }) {
  return (
    <div className="network-reward">
      {saved ? <Wallet size={14} aria-hidden /> : <CircleCheck size={14} aria-hidden />}
      <span>{label}</span>
      <b>{!saved && "+"}{formatStat(value)}</b>
    </div>
  );
}

export function NetworkDecision({
  state, preview, titled, ready, trigger, onPrepare, tutorialPanel,
}: {
  state: GameState;
  preview: PrestigeReputationPreview;
  titled: boolean;
  ready: boolean;
  trigger: React.Ref<HTMLButtonElement>;
  onPrepare: () => void;
  tutorialPanel?: NetworkPanel;
}) {
  const [open, setOpen] = useState<NetworkPanel>();
  const panel = tutorialPanel ?? open;
  const saved = state.network.reputation;
  const fame = state.school.fame;
  const target = getFameForReputationPoint(preview.famePoints + 1);
  const multiplier = preview.councilDoubled ? 2 : 1;
  const national = GAME_CONFIG.reputationNationalTitlePoints * multiplier;
  const academy = GAME_CONFIG.reputationAcademyTitlePoints;
  const bonus = preview.points / multiplier - academy - preview.famePoints;

  function disclosure(key: NetworkPanel) {
    return {
      "aria-expanded": panel === key,
      "aria-controls": panel === key ? "network-details" : undefined,
      onClick: () => {
        setOpen(panel === key ? undefined : key);
        if (panel !== key) requestAnimationFrame(() => {
          document.getElementById("network-details")?.scrollIntoView?.({ block: "nearest" });
        });
      },
    };
  }

  return (
    <>
      <section className="network-decision" data-tutorial-region="network-ready" aria-label="Quando fondare una scuola">
        <div className="network-options">
          <section>
            <h2><Award size={17} aria-hidden />{ready ? "Se fondi ora" : titled ? "Alla fondazione" : "Prossimo obiettivo"}</h2>
            {titled ? (
              <>
                <Reward label="Titolo accademico" value={academy} />
                <Reward label={`Fama della scuola (${formatStat(fame)})`} value={preview.famePoints} />
                {bonus > 0 && <Reward label="Altri bonus" value={bonus} />}
                {preview.councilDoubled && <Reward label="Gran Consiglio · raddoppia i nuovi punti" value={preview.points / 2} />}
              </>
            ) : (
              <p className="network-goal-note">Vinci l’Accademico in Arena o Stile per fondare un’altra scuola.</p>
            )}
            <Reward label="Punti non spesi" value={saved} saved />
            <button type="button" className="network-link network-total" {...disclosure("points")}>
              {titled ? "Reputazione da spendere" : "Come ottieni i punti"} <ChevronDown size={13} aria-hidden />
              {titled && <strong>{points(saved + preview.points)}</strong>}
            </button>
          </section>
          <section>
            <h2><Clock3 size={17} aria-hidden />{ready ? "Se aspetti" : "Come ottenere più punti"}</h2>
            <div className="network-threshold">
              <div><strong>Fama · {formatStat(fame)} / {formatStat(target)}</strong><b>+{points(multiplier)}</b></div>
              <progress aria-label="Fama per il prossimo bonus Reputazione" value={fame} max={target} />
              <p>{target - fame === 1 ? "Ti manca 1" : `Ti mancano ${formatStat(target - fame)}`} di Fama per {multiplier === 1 ? "il prossimo punto" : "i prossimi 2 punti"}.</p>
            </div>
            <div className="network-national">
              <Trophy size={16} aria-hidden />
              {preview.nationalWin ? "Nazionale vinto · bonus incluso" : "Vinci il Nazionale"}
              <b>+{points(national)}</b>
            </div>
          </section>
        </div>
        <div className="network-actions">
          <p><Info size={15} aria-hidden />{state.school.city} diventerà autonoma. Gestirai solo la nuova scuola.</p>
          <div>
            <button type="button" className="network-link" {...disclosure("keeps")}>
              Cosa conservi e cosa riparte da zero <ChevronDown size={13} aria-hidden />
            </button>
            <button type="button" className="network-link" {...disclosure("upgrades")}>
              Potenziamenti <ChevronDown size={13} aria-hidden />
            </button>
          </div>
          <button type="button" ref={trigger} className="network-found" data-tutorial-region="network-found" disabled={!ready} onClick={onPrepare}>
            <Plus size={16} aria-hidden />Prepara la nuova scuola
          </button>
        </div>
      </section>
      {panel && <NetworkDetails panel={panel} state={state} preview={preview} />}
    </>
  );
}
