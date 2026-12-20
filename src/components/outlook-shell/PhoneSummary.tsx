import { useState } from "react";
import type { GameState } from "../../game/types";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { MonthlyIncomeSummary } from "./MonthlyIncomeSummary";
import { formatExactNumber } from "./resourceFormatting";

export function PhoneSummary({ month, year, contacts, members, fame, followers, state }: {
  month: string;
  year: number;
  contacts: number;
  members: number;
  fame: number;
  followers?: number;
  state?: GameState;
}) {
  const [open, setOpen] = useState(false);
  usePhoneBack(open, () => setOpen(false));
  return (
    <>
      <button type="button" className="phone-month" aria-expanded={open} aria-label={`Riepilogo di ${month}, anno ${year}`}
        onClick={() => setOpen(!open)}>{month.slice(0, 3)} ▾</button>
      {open && <>
        <span className="phone-summary-shade" onClick={() => setOpen(false)} />
        <section className="phone-summary" role="dialog" aria-label="Riepilogo scuola">
          <header><strong>{month} · {year === 0 ? "Avvio scuola" : `Anno ${year}`}</strong>
            <button type="button" aria-label="Chiudi riepilogo" onClick={() => setOpen(false)}>×</button>
          </header>
          <dl>
            <div><dt>Contatti da invitare</dt><dd>{formatExactNumber(contacts)}</dd></div>
            <div><dt>Iscritti attivi</dt><dd>{formatExactNumber(members)}</dd></div>
            <div><dt>Fama</dt><dd>{formatExactNumber(fame)}</dd></div>
            {followers !== undefined && <div><dt>Follower</dt><dd>{formatExactNumber(followers)}</dd></div>}
          </dl>
          <MonthlyIncomeSummary state={state} />
        </section>
      </>}
    </>
  );
}
