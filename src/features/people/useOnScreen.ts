import { useEffect, useRef, useState } from "react";

/** Pauses the scene while it is off screen: nothing to animate nobody sees. */
export function useOnScreen(rootMargin = "0px") {
  const ref = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { rootMargin });
    observer.observe(element);
    return () => observer.disconnect();
  }, [rootMargin]);
  return [ref, onScreen] as const;
}
