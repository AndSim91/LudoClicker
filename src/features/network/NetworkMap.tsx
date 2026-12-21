import { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsRight, CircleCheck, MapPin, Pause, Play, Waves } from "lucide-react";
import type { FoundedSchool } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { motionReduced } from "../../shared/motion";
import { useMediaQuery } from "../../shared/useMediaQuery";
import { NetworkWave } from "./NetworkWave";

export type MapNode =
  | { kind: "school"; number: number; name: string; city: string; fame?: number; current?: boolean }
  | { kind: "older"; count: number }
  | { kind: "next" };

function buildNodes(
  schools: readonly FoundedSchool[],
  schoolCount: number,
  current: { name: string; city: string; fame: number },
): MapNode[] {
  const dropped = Math.max(0, schoolCount - schools.length);
  const nodes: MapNode[] = schools.map((school, index) => ({
    kind: "school",
    number: index === 0 ? 1 : index + 1 + dropped,
    ...school,
  }));
  if (dropped > 0) nodes.splice(1, 0, { kind: "older", count: dropped });
  nodes.push({ kind: "school", number: schoolCount + 1, ...current, current: true });
  nodes.push({ kind: "next" });
  return nodes;
}

function describe(node: MapNode): string {
  if (node.kind === "older") {
    return `${formatStat(node.count)} scuole tra la Sede madre e quelle sulla mappa: contate, ma non più disegnate.`;
  }
  if (node.kind === "next") return "";
  const fame = node.fame === undefined
    ? "Fama non registrata"
    : `${node.current ? "Fama attuale" : "Fama alla partenza"} ${formatStat(node.fame)}`;
  return `N° ${node.number} · ${node.name} · ${node.city} · ${fame}${node.number === 1 ? " · Sede madre" : ""}`;
}

// Keep the next-school marker with the active school, even across a page boundary.
function mapPage(nodes: MapNode[], selected: number) {
  const size = 11;
  const pages = Math.ceil(nodes.length / size);
  const starts = Array.from({ length: pages }, (_, i) => Math.min(i * size, Math.max(0, nodes.length - 5)));
  const page = selected >= starts[pages - 1] ? pages - 1 : Math.floor(selected / size);
  const start = starts[page];
  const end = starts[page + 1] ?? nodes.length;
  return { page, pages, start, items: nodes.slice(start, end),
    previous: starts[page - 1], next: Math.min(nodes.length - 2, (starts[page + 2] ?? nodes.length) - 1) };
}

function TideDetail({ node }: { node: MapNode }) {
  if (node.kind === "next") return null;
  if (node.kind === "older") return (
    <><strong>Archivio</strong><span>{node.count === 1 ? "1 sede storica" : `${formatStat(node.count)} sedi storiche`}</span><span>Dettagli non disponibili</span></>
  );
  return (
    <>
      <strong>{node.name}</strong>
      <span>{node.city}{node.number === 1 && !node.current ? " · Sede madre" : ""}</span>
      <span>{node.fame === undefined ? "Fama non registrata" : `${node.current ? "Fama" : "Fama alla partenza"} ${formatStat(node.fame)}`}</span>
    </>
  );
}

export function NetworkMap({
  schools, schoolCount, completed, current, darkMode, selectedSchool, onSelect,
}: {
  schools: readonly FoundedSchool[];
  schoolCount: number;
  completed?: boolean;
  current: Required<FoundedSchool>;
  darkMode: boolean;
  selectedSchool?: number;
  onSelect: (index: number) => void;
}) {
  const nodes = buildNodes(schools, schoolCount, current);
  const currentIndex = nodes.length - 2;
  const selected = selectedSchool !== undefined && selectedSchool < currentIndex ? selectedSchool : currentIndex;
  const [compact, setCompact] = useState(false);
  const [paused, setPaused] = useState(false);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)") || motionReduced();
  const scrollRef = useRef<HTMLDivElement>(null);
  const focus = nodes[selected];
  const count = schoolCount + 1;
  const followCurrent = !darkMode && selectedSchool === undefined;

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const fit = () => {
      setCompact(element.clientWidth > 0 && element.clientWidth < 620);
      if (followCurrent) element.scrollLeft = element.scrollWidth;
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, [followCurrent, currentIndex]);

  const goTo = (index: number) => {
    const element = scrollRef.current;
    element?.scrollTo?.({ left: index === 0 ? 0 : element.scrollWidth, behavior: reduced ? "instant" : "smooth" });
    onSelect(index);
  };
  const medal = completed && <b className="network-medal">★ L’Ordine completo</b>;

  if (!darkMode) return (
    <section className="network-map" aria-label="Mappa del Network" data-tutorial-region="network-map">
      <div className="network-map-scroll" ref={scrollRef}>
        <div className="network-map-track">
          {nodes.map((node, index) => {
            if (node.kind === "next") return <div key="next" className="network-node is-next"><small>la prossima?</small></div>;
            if (node.kind === "older") return (
              <button key="older" type="button" className="network-node is-older" aria-pressed={selected === index} onClick={() => onSelect(index)}>
                <strong>altre {formatStat(node.count)}</strong><small>scuole più vecchie</small>
              </button>
            );
            return (
              <button type="button" key={node.number}
                className={`network-node${node.current ? " is-current" : ""}${node.number === 1 ? " is-mother" : ""}${selected === index ? " is-selected" : ""}`}
                aria-pressed={selected === index} onClick={() => onSelect(index)}>
                <span className="network-node-orb"><b>{node.number}</b></span>
                <strong>{node.name}</strong>
                <small>{node.city} · {node.current ? "in corso" : node.fame === undefined ? "Fama n.d." : `Fama ${formatStat(node.fame)}`}</small>
              </button>
            );
          })}
        </div>
      </div>
      <footer className="network-map-bar">
        <button type="button" onClick={() => goTo(0)}>« Sede madre</button>
        <span aria-live="polite">{describe(focus)}</span>
        {medal}
        <button type="button" onClick={() => goTo(currentIndex)}>Oggi »</button>
      </footer>
    </section>
  );

  const { page, pages, start, items, previous, next } = mapPage(nodes, selected);
  const split = compact && items.length > 5 ? Math.ceil(items.length / 2) : items.length;
  const maxFame = Math.max(1, ...nodes.map(node => node.kind === "school" ? node.fame ?? 0 : 0));
  const wave = { selected, onSelect, maxFame, paused: paused || reduced };
  return (
    <section className="network-map network-tide" aria-label="Mappa del Network" data-tutorial-region="network-map">
      <div className="tide-heading">
        <h2><Waves size={17} aria-hidden />{count === 1 ? "1 sede" : `${formatStat(count)} sedi`}</h2>
        <span>L’altezza dell’onda indica la Fama.</span>
        {pages > 1 && (
          <div className="tide-pages">
            <button type="button" className="network-link" aria-label="Sedi precedenti"
              disabled={page === 0} onClick={() => onSelect(previous)}><ChevronLeft size={15} aria-hidden /></button>
            <span aria-live="polite">{page + 1} / {pages}</span>
            <button type="button" className="network-link" aria-label="Sedi successive"
              disabled={page === pages - 1} onClick={() => onSelect(next)}><ChevronRight size={15} aria-hidden /></button>
          </div>
        )}
        {!reduced && (
          <button type="button" className="network-link" aria-label={paused ? "Riprendi l’onda" : "Metti in pausa l’onda"} onClick={() => setPaused(!paused)}>
            {paused ? <Play size={14} aria-hidden /> : <Pause size={14} aria-hidden />}
            <span>{paused ? "Riprendi" : "Pausa"}</span>
          </button>
        )}
      </div>
      <div className="tide-sea" ref={scrollRef}>
        <NetworkWave nodes={items.slice(0, split)} start={start} {...wave} />
        {split < items.length && <NetworkWave nodes={items.slice(split)} start={start + split} {...wave} />}
      </div>
      <footer className="tide-detail">
        <div aria-live="polite" aria-atomic="true">
          <MapPin size={16} aria-hidden /><TideDetail node={focus} />
        </div>
        {medal}
        {selected === currentIndex
          ? <span><CircleCheck size={14} aria-hidden />Scuola attiva</span>
          : <button type="button" className="network-link" onClick={() => onSelect(currentIndex)}>Torna a {current.city} <ChevronsRight size={16} aria-hidden /></button>}
      </footer>
    </section>
  );
}
