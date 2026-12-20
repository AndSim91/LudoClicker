import { useEffect, useState } from "react";

/** Un solo promemoria per pausa. Il primo carattere lo nasconde già nello stesso render. */
export function PhoneWritingHint({ progress }: { progress: number }) {
  const [shownAt, setShownAt] = useState<number | null>(null);

  useEffect(() => {
    let hide: number | undefined;
    const show = window.setTimeout(() => {
      setShownAt(progress);
      hide = window.setTimeout(() => setShownAt(null), 1500);
    }, 3000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [progress]);

  if (shownAt !== progress) return null;
  return <span className="phone-writing-hint" aria-hidden="true">Tocca per scrivere</span>;
}
