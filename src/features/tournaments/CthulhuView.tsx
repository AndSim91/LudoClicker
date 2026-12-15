import { useEffect, useRef, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { CTHULHU } from "../../game/cthulhu";
import { getSpendableEuros } from "../../game/debt";
import { useGameStateSlices } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";
import { CthulhuArt } from "./CthulhuArt";
import { CthulhuFormation } from "./CthulhuFormation";
import { CthulhuReport } from "./CthulhuReport";
import { previousTeam, waitingLabel } from "./cthulhuPresentation";
import { useCthulhuWait } from "./useCthulhuWait";
import { useOpenTeam, type OpenTeamDraft } from "./useOpenTeam";
import "../../styles/cthulhu-preparation.css";

function CthulhuBanner({ won }: { won?: boolean }) {
  return (
    <header className="abyss-hero">
      <CthulhuArt mode={won ? "submerged" : "idle"} />
      <div className="abyss-copy">
        <small className="abyss-kicker">R’lyeh · Torneo segreto</small>
        <h2 id="abyss-title">Cthulhu</h2>
        <p>{won ? "Le acque di R’lyeh tornano calme. Il sigillo dell’Ordine risplende sulle rovine."
          : "Schiera sei atleti. Vinci in Arena e in Stile per respingere il Grande Antico."}</p>
      </div>
      <dl className="abyss-rules">
        <div><dt><Icon name="coin" />Costo</dt><dd>{CTHULHU.cost} €</dd></div>
        <div><dt><Icon name="clock" />Tra due sfide</dt><dd>{CTHULHU.months} mesi</dd></div>
        <div><dt><Icon name="warning" />A rischio</dt><dd>Tutte le spade</dd></div>
      </dl>
    </header>
  );
}

export function CthulhuView({ state: override, onChallenge, selectedIds, onSelect }: OpenTeamDraft & {
  state?: GameState;
  onChallenge?: (ids: string[]) => void;
}) {
  const state = useGameStateSlices(["contacts", "collaborators", "upgrades", "network", "school", "debt", "finale"], override);
  const { athletes, team, toggle } = useOpenTeam(state, { selectedIds, onSelect }, CTHULHU.teamSize);
  const battle = state.finale?.cthulhu;
  const waiting = useCthulhuWait(state);
  // Una nuova sfida accettata apre il resoconto, una richiesta respinta lascia la formazione intatta.
  const [draftAfter, setDraftAfter] = useState(team.length ? battle?.attempts : undefined);
  const report = battle && draftAfter !== battle.attempts;
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = root.current;
    if (section) section.scrollIntoView?.({ block: section.clientHeight > window.innerHeight - 80 ? "start" : "nearest" });
  }, [report]);

  function prepare() {
    if (!battle) return;
    if (!team.length) onSelect(previousTeam(athletes, battle.last));
    setDraftAfter(battle.attempts);
  }

  return (
    <section className="abyss" aria-labelledby="abyss-title" ref={root}>
      <CthulhuBanner won={report && battle?.last.won} />
      {battle && (
        <div className="abyss-history">
          <div className="abyss-nav" role="group" aria-label="Sfide di Cthulhu">
            <button type="button" aria-pressed={report} onClick={() => setDraftAfter(undefined)}>
              <Icon name="book" />Ultima sfida
            </button>
            <button type="button" aria-pressed={!report} onClick={() => { if (report) prepare(); }}>
              <Icon name="people" />{battle.last.won ? "Nuova sfida" : "Rivincita"}
            </button>
          </div>
          <span>Sfide <b>{battle.attempts}</b> · Vittorie <b>{battle.wins}</b></span>
          {waiting > 0 && <span><Icon name="clock" />{waitingLabel(waiting)}</span>}
        </div>
      )}
      {battle && report ? (
        <CthulhuReport last={battle.last} prepare={prepare} />
      ) : (
        <CthulhuFormation athletes={athletes} team={team} toggle={toggle} change={onSelect}
          last={battle?.last} waiting={waiting} canPay={getSpendableEuros(state) >= CTHULHU.cost}
          onChallenge={onChallenge} />
      )}
    </section>
  );
}
