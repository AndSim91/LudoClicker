import { useState, type CSSProperties } from "react";
import { getFinaleStats } from "../../game/finaleStats";
import type { GameState } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { CREDIT_GROUPS, CREDIT_MS, creditStart, FAREWELL_MS } from "./endingSequence";
import "../../styles/specialThanks.css";

function CreditNames({ names, start }: { names: string[]; start: number }) {
  const half = Math.ceil(names.length / 2);
  return (
    <div className="ending-names" style={{ "--start": `${start}ms` } as CSSProperties}>
      {[names.slice(0, half), names.slice(half)].map((column, side) => (
        <ul key={side}>
          {column.map((name) => <li key={name}>{name}</li>)}
        </ul>
      ))}
    </div>
  );
}

function SpecialThanks() {
  return (
    <section className="ending-page ending-special" aria-labelledby="ending-special-title">
      <div className="ending-caption"><h3 id="ending-special-title">Ringraziamenti speciali</h3></div>
      <figure className="ending-lama">
        <img src="/assets/credits/lama-di-luce.png" alt="" width="330" height="105" />
        <figcaption>Lama di Luce</figcaption>
      </figure>
      <figure className="ending-masters">
        <img src="/assets/credits/society-of-ludosport-masters.png" alt="" width="400" height="400" />
        <figcaption>Society of LudoSport Masters</figcaption>
      </figure>
      <div className="ending-anniversary">
        <img src="/assets/credits/ludosport-20.png" alt="20 anni di LudoSport" width="3536" height="2864" />
      </div>
    </section>
  );
}

function Farewell({ state }: { state: GameState }) {
  // Fotografia all'apertura dei titoli, anche quando si rivedono dalla LudoWiki.
  const [{ months, schools, firstTrackedSchool, strongest, strongestSecretId, superbaWins }] = useState(() => getFinaleStats(state));
  const since = firstTrackedSchool > 1 ? <small>Dalla scuola n. {firstTrackedSchool}</small> : null;
  return (
    <section className="ending-page ending-farewell" style={{ "--start": `${FAREWELL_MS}ms` } as CSSProperties}>
      <div className="ending-message">
        <h3>Grazie per aver giocato a LudoClicker</h3>
        <p>Iscrivetevi al Torneo della Superba!</p>
        <p>Oppure iscrivetevi a LudoSport se non lo avete ancora fatto.</p>
        <p>...In ogni caso, in quanto a voi, quanto a quello che non potete fare che voi, per voi qualcosa da poter fare dovrebbe esserci.</p>
      </div>
      <dl>
        <div>
          <dt>{months < 12 ? "Mesi di gioco" : "Anni di gioco"}</dt>
          <dd>{formatStat(months < 12 ? months : Math.floor(months / 12))}{since}</dd>
        </div>
        <div><dt>Scuole aperte</dt><dd>{formatStat(schools)}</dd></div>
      </dl>
      <dl>
        <div>
          <dt>Atleta più forte</dt>
          <dd className="ending-athlete">{strongest ?? "—"}{strongestSecretId === "marco-palena" && " ❤️"}</dd>
        </div>
        <div><dt>Vittorie alla Superba</dt><dd>{formatStat(superbaWins)}{since}</dd></div>
      </dl>
    </section>
  );
}

export function FinaleCredits({ state }: { state: GameState }) {
  return (
    <div className="ending-credits" role="region" aria-label="Titoli di coda" onClick={(event) => event.stopPropagation()}
      style={{ "--page-time": `${CREDIT_MS}ms` } as CSSProperties}>
      {CREDIT_GROUPS.map(({ title, caption, pages, duration }, index) => {
        const start = creditStart(index);
        return (
          <section className="ending-page" key={title}
            style={{ "--start": `${start}ms`, "--group-time": `${duration}ms` } as CSSProperties}>
            <div className="ending-caption"><h3>{title}</h3><p>{caption}</p></div>
            {pages.map((names, page) => (
              <CreditNames key={names[0]} names={names} start={start + page * CREDIT_MS} />
            ))}
          </section>
        );
      })}
      <SpecialThanks />
      <Farewell state={state} />
    </div>
  );
}
