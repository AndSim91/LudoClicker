// Segui le nuove righe e le immagini senza misurare il documento a ogni tasto.
export function followDraft(content: HTMLDivElement | null) {
  const viewport = content?.parentElement;
  if (!content || !viewport || typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(() => {
    viewport.scrollTop = viewport.scrollHeight;
  });
  observer.observe(content);
  observer.observe(viewport);
  return () => observer.disconnect();
}
