import { useEffect, useRef, useState, type ReactNode } from "react";

import type { AnnualReport } from "../../game/types";
import { JulyPagella } from "./PagellaPage";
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

  if (report && !last) {
    return <JulyPagella report={report} planningToggle={planningToggle} onSelect={setIndex} />;
  }

  return (
    <div className="annual-layer" role="dialog" aria-modal="true" aria-labelledby="annual-title">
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
          <div className="annual-tabs" role="tablist">
            {pages.map((entry, position) => (
              <button
                key={entry}
                type="button"
                role="tab"
                aria-selected={position === page}
                onClick={() => setIndex(position)}
              >
                <span className="n">{position + 1}</span>{entry}
              </button>
            ))}
          </div>
        </header>
        <div ref={pageRef} className="annual-page" role="tabpanel" aria-label={pages[page]}>
          {children}
        </div>
        <footer className="annual-nav">
          <button type="button" className="prev" disabled={page === 0 || forcedPage !== undefined} onClick={() => setIndex(page - 1)}>
            ‹ Indietro
          </button>
          <span className="annual-dots" aria-hidden="true">
            {pages.map((entry, position) => <i key={entry} className={position === page ? "on" : undefined} />)}
          </span>
          <button type="button" className="next is-final" data-tutorial-region="planning-confirm" disabled={finalDisabled} onClick={onFinal}>
            {finalLabel}
          </button>
        </footer>
      </section>
    </div>
  );
}
