import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

// Follow the real height of the expanding branch, including when another one
// collapses above it. Keep the title in reach if the branch is taller than the view.
function followBranch(panel: HTMLElement, transitions: Animation[]) {
  const group = panel.parentElement;
  const shop = panel.closest<HTMLElement>(".shop-view");
  if (!group || !shop) return;

  const tabs = shop.querySelector<HTMLElement>(".phone-upgrade-tabs");
  const footer = shop.querySelector<HTMLElement>(".phone-upgrade-bulk");
  const inset = tabs && getComputedStyle(tabs).position === "sticky" ? tabs.offsetHeight : 0;
  const reveal = () => {
    const view = shop.getBoundingClientRect();
    const rect = group.getBoundingClientRect();
    const bottom = view.bottom - (footer?.offsetHeight ?? 0) - 8;
    const delta = Math.min(rect.top - view.top - inset, Math.max(0, rect.bottom - bottom));
    if (Math.abs(delta) > 0.5) shop.scrollTop += delta;
  };

  if (!transitions.length) {
    reveal();
    return;
  }
  const observer = new ResizeObserver(reveal);
  observer.observe(panel);
  const stop = () => {
    observer.disconnect();
    shop.removeEventListener("pointerdown", stop);
    shop.removeEventListener("wheel", stop);
  };
  shop.addEventListener("pointerdown", stop, { passive: true });
  shop.addEventListener("wheel", stop, { passive: true });
  void Promise.allSettled(transitions.map(t => t.finished)).then(stop);
  return stop;
}

export function PhoneBranchPanel({ id, open, children }: { id: string; open: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);

  useLayoutEffect(() => {
    const panel = ref.current;
    if (!panel || !present) return;
    const transitions = panel.getAnimations?.() ?? [];
    if (open) return followBranch(panel, transitions);

    // Keep the content for the exit only. A quick second tap reverses the
    // transition instead of unmounting an already reopened branch.
    let cancelled = false;
    void Promise.allSettled(transitions.map(t => t.finished)).then(() => {
      if (!cancelled) setPresent(false);
    });
    return () => { cancelled = true; };
  }, [open, present]);

  return (
    <div className="phone-branch-panel" id={id} ref={ref} inert={!open} aria-hidden={!open}>
      <div className="phone-branch-content">{present && children}</div>
    </div>
  );
}
