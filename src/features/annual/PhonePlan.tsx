import { ChartNoAxesColumn, ChevronDown, GraduationCap, List, Sparkles, Swords } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { isSISTechnicianCourseUnlocked } from "../../content/upgrades";
import { planAmount } from "./annualLabels";
import type { PlanContext } from "./PlanPage";

function Budget({ context }: { context: PlanContext }) {
  const { state, outcome, canBorrow, capacity } = context;
  const funds = state.school.euros;
  const left = funds - outcome.cost;
  return (
    <div className="phone-budget" data-tutorial-region="planning-funds" aria-live="polite" aria-atomic="true">
      <div>Fondi oggi<strong>{planAmount(funds)}</strong></div>
      <div>Spese<strong>{planAmount(outcome.cost)}</strong></div>
      <div>Restano<strong className={left < 0 ? "is-negative" : undefined}>{planAmount(left)}</strong></div>
      {canBorrow && <small>Limite di debito {planAmount(-capacity)}</small>}
    </div>
  );
}

const sections = [
  { id: "sis", title: "Corsi SIS", Icon: GraduationCap },
  { id: "swords", title: "Spade della Scuola", Icon: Swords },
  { id: "upgrades", title: "Upgrade", Icon: Sparkles },
  { id: "forecast", title: "Guadagni previsti", Icon: ChartNoAxesColumn },
  { id: "expenses", title: "Rivedi la spesa", Icon: List },
] as const;
type Section = typeof sections[number]["id"];

export function PhonePlan({ context, focusRegions, panels }: {
  context: PlanContext;
  focusRegions?: readonly string[];
  panels: Record<Section, ReactNode>;
}) {
  const [selected, setSelected] = useState<Section | null>("swords");
  const forced = sections.find(({ id }) => focusRegions?.includes(`planning-${id}`));
  const open = forced?.id ?? selected;
  const active = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const section = active.current;
    if (!section || !section.parentElement) return;
    const tall = section.offsetHeight > section.parentElement.clientHeight;
    section.scrollIntoView?.({ block: tall ? "start" : "nearest" });
  }, [open]);

  const { state, outcome } = context;
  const costs = { sis: 0, swords: 0, upgrades: 0 };
  for (const item of outcome.items) {
    const key = item.kind === "course" ? "sis" : item.kind === "upgrade" ? "upgrades" : "swords";
    costs[key] += item.cost;
  }
  const courses = isSISTechnicianCourseUnlocked(state.upgrades) ? "Istruttori e Tecnici" : "Istruttori";
  const captions: Partial<Record<Section, string>> = {
    sis: state.unlocks.forms ? courses : "Prossimamente",
    upgrades: costs.upgrades ? "Nel piano" : "Nessun acquisto",
  };
  return (
    <div className="phone-plan">
      <Budget context={context} />
      <div className="phone-plan-list">
        {sections.map(({ id, title, Icon }) => {
          const expanded = open === id;
          const cost = id === "forecast" || id === "expenses" ? 0 : costs[id];
          return (
            <section key={id} ref={expanded ? active : null} data-tutorial-region={`planning-${id}`}
              className={expanded ? "phone-topic is-open" : "phone-topic"}>
              <button type="button" className={id === "expenses" ? "phone-topic-heading is-review" : "phone-topic-heading"}
                aria-expanded={expanded} onClick={() => setSelected(expanded ? null : id)}>
                <Icon size={id === "expenses" ? 17 : 20} />
                <span>{title}{!expanded && captions[id] && <small>{captions[id]}</small>}</span>
                {cost > 0 && <strong>{planAmount(cost)}</strong>}
                <ChevronDown size={16} />
              </button>
              {expanded && <div className="phone-topic-body">{panels[id]}</div>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
