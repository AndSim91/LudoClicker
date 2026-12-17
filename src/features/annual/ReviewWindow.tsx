import { useId, type KeyboardEvent, type ReactNode } from "react";
import { Pause, type LucideIcon } from "lucide-react";
import "../../styles/annual-review.css";

export interface PlanningToggle {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

export interface ReviewTab {
  label: string;
  icon: LucideIcon;
}

interface ReviewWindowProps {
  title: string;
  subtitle: string;
  tabs: ReviewTab[];
  active: number;
  onSelect: (index: number) => void;
  planningToggle?: PlanningToggle;
  children: ReactNode;
  footer: ReactNode;
}

/** Shared by the two reading views, independent of the interactive plan's scaling and controls. */
export function ReviewWindow({
  title, subtitle, tabs, active, onSelect, planningToggle, children, footer,
}: ReviewWindowProps) {
  const id = useId();
  function moveTab(event: KeyboardEvent<HTMLDivElement>) {
    const next = {
      ArrowLeft: (active + tabs.length - 1) % tabs.length,
      ArrowRight: (active + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.querySelectorAll("button")[next]?.focus();
    onSelect(next);
  }
  return (
    <section className="review-window">
      <header className="review-head">
        <img src="/assets/orders/onde.webp" alt="" />
        <div className="review-title">
          <h2 id="annual-title">{title}</h2>
          <span>{subtitle}</span>
        </div>
        <div className="review-status">
          {planningToggle && (
            <label className="review-switch" data-tutorial-region="planning-toggle"
              title="Se disattivi la pausa, a luglio troverai comunque la pagella nel Report annuale.">
              <input type="checkbox" role="switch" checked={planningToggle.enabled}
                onChange={(event) => planningToggle.onChange(event.target.checked)} />
              Pausa a luglio
            </label>
          )}
          <span className="review-paused"><Pause size={17} fill="currentColor" />Gioco in pausa</span>
        </div>
      </header>
      <div role="tablist" aria-label={title} className="review-tabs" onKeyDown={moveTab}>
        {tabs.map(({ label, icon: Icon }, index) => (
          <button type="button" role="tab" id={`${id}-${index}`} key={label} aria-selected={active === index}
            tabIndex={active === index ? 0 : -1} aria-controls={`${id}-panel`} onClick={() => onSelect(index)}>
            <Icon />{label}
          </button>
        ))}
      </div>
      <div className="review-content" key={active} role="tabpanel" tabIndex={0}
        id={`${id}-panel`} aria-labelledby={`${id}-${active}`}>
        {children}
      </div>
      <footer className="review-footer">{footer}</footer>
    </section>
  );
}
