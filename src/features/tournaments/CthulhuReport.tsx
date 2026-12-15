import { Icon } from "../../components/common/Icon";
import type { CthulhuResult } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { Crest } from "./CthulhuStrength";
import { FRONTS, type Front } from "./cthulhuPresentation";

function Outcome({ last, front }: { last: CthulhuResult; front: Front }) {
  return (
    <div className="abyss-outcome" data-front={front}>
      <Crest front={front} />
      <div>
        <span>{FRONTS[front]}</span>
        <strong>{formatStat(last[front])}</strong>
      </div>
      {last.fronts && <b data-tone="up"><Icon name="check" />Vinta</b>}
    </div>
  );
}

function Aftermath({ team, broken }: Pick<CthulhuResult, "team" | "broken">) {
  return (
    <>
      <div className="abyss-outcome" data-tone="up">
        <Icon name="crest" className="abyss-crest" />
        <div><span>Atleti in salvo</span><strong>{team.length} su {team.length}</strong></div>
      </div>
      <div className="abyss-outcome" data-tone={broken ? "down" : "up"}>
        <Icon name={broken ? "warning" : "check"} className="abyss-crest" />
        <div>
          <span>{broken ? "Spade distrutte" : "Nessuna spada distrutta"}</span>
          <strong>{broken}</strong>
        </div>
      </div>
    </>
  );
}

export function CthulhuReport({ last, prepare }: { last: CthulhuResult; prepare: () => void }) {
  return (
    <section className="abyss-report" aria-label="Resoconto della sfida">
      <div className="abyss-tale">
        <small className="abyss-kicker" data-tone={last.won ? "up" : "down"}>
          {last.won ? "Vittoria" : "Sconfitta"}
        </small>
        <h3>{last.won ? "Cthulhu torna negli abissi" : "Il ruggito di Cthulhu"}</h3>
        <p>{last.won ? "I sei dell’Ordine hanno respinto il Grande Antico. La città sommersa si richiude."
          : "L’onda ha travolto il molo. Raduna i sei e prova una nuova formazione per la rivincita."}</p>
        <button type="button" className="abyss-launch" onClick={prepare}>
          {last.won ? "Prepara la prossima sfida" : "Prepara la rivincita"} <Icon name="arrowRight" />
        </button>
      </div>
      <div className="abyss-results">
        {last.won ? (
          <>
            <Outcome front="arena" last={last} />
            <Outcome front="style" last={last} />
            <div className="abyss-broken" data-tone="up"><Icon name="crest" />Nessuna spada distrutta</div>
          </>
        ) : <Aftermath team={last.team} broken={last.broken} />}
      </div>
      <div className="abyss-survivors">
        <h4>I sei dell’Ordine</h4>
        <ol>{last.team.map((name, i) => <li key={i}>{name}</li>)}</ol>
      </div>
    </section>
  );
}
