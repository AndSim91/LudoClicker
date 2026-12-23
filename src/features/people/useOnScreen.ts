import { useEffect, useRef, useState } from "react";

/** Il margine anticipa l'ingresso. Il ritardo evita di smontare i duelli
 * durante una rapida inversione dello scorrimento. */
export function useOnScreen(margin = 0, exitDelayMs = 0, axis: "horizontal" | "vertical" = "vertical") {
  const ref = useRef<HTMLDivElement>(null);
  const [visibility, setVisibility] = useState<"visible" | "leaving" | "hidden">("visible");
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return undefined;
    const horizontal = axis === "horizontal";
    const root = margin ? element.closest(horizontal ? ".gym-pan" : ".people-view") : null;
    const rootMargin = horizontal ? `0px ${margin}px` : `${margin}px 0px`;
    let pending: number | undefined;
    let nearby = false;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries[entries.length - 1].isIntersecting;
      window.clearTimeout(pending);
      if (!visible && nearby && exitDelayMs) {
        // Il browser può già saltare il disegno, ma conserviamo i componenti.
        setVisibility("leaving");
        pending = window.setTimeout(() => setVisibility("hidden"), exitDelayMs);
      } else {
        setVisibility(visible ? "visible" : "hidden");
      }
      nearby = visible;
    }, { root, rootMargin });
    observer.observe(element);
    return () => {
      window.clearTimeout(pending);
      observer.disconnect();
    };
  }, [margin, exitDelayMs, axis]);
  return [ref, visibility === "visible", visibility !== "hidden"] as const;
}
