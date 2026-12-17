import type { KeyboardEvent } from "react";

/** Keep focus on the selected tab when navigating either annual window. */
export function moveAnnualTab(event: KeyboardEvent<HTMLDivElement>, active: number, select: (index: number) => void) {
  const tabs = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  let next: number;
  switch (event.key) {
    case "ArrowLeft": next = (active + tabs.length - 1) % tabs.length; break;
    case "ArrowRight": next = (active + 1) % tabs.length; break;
    case "Home": next = 0; break;
    case "End": next = tabs.length - 1; break;
    default: return;
  }
  event.preventDefault();
  event.stopPropagation();
  tabs[next]?.focus();
  select(next);
}
