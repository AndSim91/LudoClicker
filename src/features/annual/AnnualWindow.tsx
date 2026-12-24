import { ArrowLeft, ArrowRight, Settings, Swords } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { AnnualReport } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { usePhone } from "../../shared/usePhone";
import { notificationEvents } from "../feedback/notificationEvents";
import { moveAnnualTab } from "./annualTabs";
import { PagellaPage } from "./PagellaPage";
import type { PlanningToggle } from "./ReviewWindow";
import { useSharedFit } from "./useSharedFit";

export function AnnualWindow({
  title,
  subtitle,
  children,
  report,
  finalLabel,
  onFinal,
  finalDisabled,
  forcedPage,
  planningToggle,
  showPlanningToggle,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  report?: AnnualReport;
  finalLabel: string;
  onFinal: () => void;
  finalDisabled?: boolean;
  /** The tutorial shows this page while its step is on screen. */
  forcedPage?: number;
  /** «Pianificazione a fine anno» on or off (Andrea, 08/10 22:36). */
  planningToggle?: PlanningToggle;
  showPlanningToggle?: boolean;
}) {
  const phone = usePhone();
  const [settings, setSettings] = useState(false);
  const showSettings = !phone || settings || showPlanningToggle;
  const pages = report ? ["Pagella", "Pianificazione"] : ["Pianificazione"];
  const [index, setIndex] = useState(0);
  // After the tutorial the window stays on the page it was showing.
  const [lastForcedPage, setLastForcedPage] = useState(forcedPage);
  if (forcedPage !== lastForcedPage) {
    setLastForcedPage(forcedPage);
    if (forcedPage !== undefined) setIndex(forcedPage);
  }
  const page = Math.min(forcedPage ?? index, pages.length - 1);
  const last = page === pages.length - 1;
  const missed = report?.cancelledTrials;
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => { pageRef.current?.scrollTo?.({ top: 0 }); }, [page]);
  useSharedFit(pageRef, page);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select")) return;
      if (event.key === "ArrowRight") setIndex((current) => Math.min(pages.length - 1, current + 1));
      if (event.key === "ArrowLeft") setIndex((current) => Math.max(0, current - 1));
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [pages.length]);

  const warning = missed ? (
    <span className="annual-missed">
      <Swords size={16} />
      {formatStat(missed)} {missed === 1 ? "prova annullata" : "prove annullate"} per mancanza di spade.
    </span>
  ) : null;

  return (
    <div {...notificationEvents} className={phone ? "annual-layer phone-annual" : "annual-layer"} role="dialog" aria-modal="true" aria-labelledby="annual-title">
      <section className="annual-window">
        <header>
          <div className="annual-top">
            {phone && planningToggle && (
              <button type="button" className="annual-settings" aria-label="Impostazioni di fine anno"
                aria-expanded={Boolean(showSettings)} onClick={() => setSettings(!settings)}>
                <Settings size={19} />
              </button>
            )}
            <div className="annual-title">
              <h2 id="annual-title">{phone ? "Fine anno" : title}</h2>
              {!phone && <span>{subtitle}</span>}
            </div>
            <div className="annual-top-side">
              {planningToggle && showSettings ? (
                <label
                  className="annual-toggle"
                  data-tutorial-region="planning-toggle"
                  title="Spenta, a inizio luglio il gioco non si ferma più: la pagella resta nel Report annuale."
                >
                  <input
                    type="checkbox"
                    role="switch"
                    checked={planningToggle.enabled}
                    onChange={(event) => planningToggle.onChange(event.target.checked)}
                  />
                  <span>Pianificazione a fine anno</span>
                </label>
              ) : null}
              <span className="annual-pause">{phone ? "In pausa" : "Gioco in pausa"}</span>
            </div>
          </div>
          <div className="annual-tabs" role="tablist" aria-label={title}
            onKeyDown={forcedPage === undefined ? (event) => moveAnnualTab(event, page, setIndex) : undefined}>
            {pages.map((entry, position) => (
              <button
                key={entry}
                type="button"
                role="tab"
                aria-selected={position === page}
                tabIndex={position === page ? 0 : -1}
                onClick={() => setIndex(position)}
              >
                {!phone && <span className="n" aria-hidden="true">{position + 1}</span>}{entry}
              </button>
            ))}
          </div>
        </header>
        <div ref={pageRef} className="annual-page" role="tabpanel" aria-label={pages[page]}>
          {report && !last ? <PagellaPage report={report} warning={phone ? warning : null} /> : children}
        </div>
        <footer className="annual-nav">
          {last && (page > 0 || !phone) ? (
            <button type="button" className="prev" aria-label="Indietro" disabled={page === 0 || forcedPage !== undefined} onClick={() => setIndex(page - 1)}>
              {phone ? <ArrowLeft size={18} /> : "‹ Indietro"}
            </button>
          ) : !phone && (warning ?? <span className="annual-missed" />)}
          {!phone && <span className="annual-dots" aria-hidden="true">
            {pages.map((entry, position) => <i key={entry} className={position === page ? "on" : undefined} />)}
          </span>}
          {last ? (
            <button key="confirm" type="button" className="next is-final" data-tutorial-region="planning-confirm" disabled={finalDisabled} onClick={onFinal}>
              {finalLabel}
            </button>
          ) : (
            <button key="plan" type="button" className="next is-final" onClick={() => setIndex(page + 1)}>
              {phone && report ? <>Pianifica l’anno {report.schoolYear + 1}<ArrowRight size={18} /></>
                : <>Pianifica il nuovo anno <span aria-hidden="true">›</span></>}
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}
