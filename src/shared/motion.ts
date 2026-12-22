/** True when the player asked for less motion, in Settings or in the operating system. */
export function motionReduced(): boolean {
  return (
    document.documentElement.classList.contains("reduce-motion") ||
    (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}

/** Solo per le animazioni di contorno. Non interrompe tutorial, finali o minigiochi. */
export function ambientMotionStopped(): boolean {
  return document.documentElement.dataset.effects === "minimal" || motionReduced();
}

export function watchSceneMotion(sync: () => void) {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  reduced?.addEventListener?.("change", sync);
  const observer = new MutationObserver(sync);
  observer.observe(document.documentElement, { attributeFilter: ["class", "data-effects"] });
  return () => {
    observer.disconnect();
    reduced?.removeEventListener?.("change", sync);
  };
}
