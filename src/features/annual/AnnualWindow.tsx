import { Swords } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { AnnualReport } from "../../game/types";
import { formatStat } from "../../shared/formatters";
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
}) {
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

  return (
    <div {...notificationEvents} className="annual-layer" role="dialog" aria-modal="true" aria-labelledby="annual-title">
      <section className="annual-window">
        <header>
          <div className="annual-top">
            <div className="annual-title">
              <h2 id="annual-title">{title}</h2>
              <span>{subtitle}</span>
            </div>
            <div className="annual-top-side">
              {planningToggle ? (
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
              <span className="annual-pause">Gioco in pausa</span>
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
                <span className="n" aria-hidden="true">{position + 1}</span>{entry}
              </button>
            ))}
          </div>
        </header>
        <div ref={pageRef} className="annual-page" role="tabpanel" aria-label={pages[page]}>
          {report && !last ? <PagellaPage report={report} /> : children}
        </div>
        <footer className="annual-nav">
          {last ? (
            <button type="button" className="prev" disabled={page === 0 || forcedPage !== undefined} onClick={() => setIndex(page - 1)}>
              ‹ Indietro
            </button>
          ) : (
            <span className="annual-missed">
              {missed ? (
                <>
                  <Swords size={16} />
                  {formatStat(missed)} {missed === 1 ? "prova annullata" : "prove annullate"} per mancanza di spade.
                </>
              ) : null}
            </span>
          )}
          <span className="annual-dots" aria-hidden="true">
            {pages.map((entry, position) => <i key={entry} className={position === page ? "on" : undefined} />)}
          </span>
          {last ? (
            <button key="confirm" type="button" className="next is-final" data-tutorial-region="planning-confirm" disabled={finalDisabled} onClick={onFinal}>
              {finalLabel}
            </button>
          ) : (
            <button key="plan" type="button" className="next is-final" onClick={() => setIndex(page + 1)}>
              Pianifica il nuovo anno <span aria-hidden="true">›</span>
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}
