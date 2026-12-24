import { useLayoutEffect, useRef, type MouseEvent } from "react";

export function usePhoneSectorRoster(page: number) {
  const pagination = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    // Tornando da una pagina corta, mantieni i comandi al fondo dello schermo.
    pagination.current?.scrollIntoView?.({ block: "nearest" });
    pagination.current = null;
  }, [page]);

  return (event: MouseEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element)) return;
    pagination.current = event.target.closest("nav");
    if (!event.target.closest(".list-filter-bar button")) return;
    // Riserva solo la parte visibile dell'elenco, altrimenti quando rimangono
    // pochi risultati il browser sposta i filtri sotto il dito.
    const roster = event.currentTarget;
    const scroller = roster.parentElement;
    if (!scroller) return;
    const space = scroller.getBoundingClientRect().bottom - roster.getBoundingClientRect().top;
    roster.style.setProperty("--filter-space", `${space}px`);
  };
}
