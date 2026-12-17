/** I movimenti e il tabellone condividono la stessa origine temporale. Se si
 * torna da Outlook a metà di un passo, si riprende dalla frazione trascorsa. */
export function playBout<Event extends { type: string; t: number }>(events: readonly Event[], apply: (beat: Event) => void) {
  const start = performance.now();
  const timers = events.map(event => {
    const beat = event.type === "move" ? { ...event, startedAt: start + event.t } : event;
    return window.setTimeout(() => apply(beat), event.t);
  });
  return () => timers.forEach(timer => window.clearTimeout(timer));
}
