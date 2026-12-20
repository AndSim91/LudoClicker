import { useLayoutEffect, useRef, useState } from "react";
import { ChevronsRight, Pause, Play, Waves } from "lucide-react";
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
  const selected = selectedSchool ?? currentIndex;
  const [compact, setCompact] = useState(false);
  const [paused, setPaused] = useState(false);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)") || motionReduced();
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollable = !darkMode || nodes.length > 12;
  const followCurrent = scrollable && selectedSchool === undefined;
  const split = !scrollable && compact && nodes.length >= 6;
  const focus = nodes[selected] ?? nodes[currentIndex];
  const count = schoolCount + 1;
  const maxFame = Math.max(1, ...nodes.map(node => node.kind === "school" ? node.fame ?? 0 : 0));
  const rows = split ? [nodes.slice(0, Math.ceil(nodes.length / 2)), nodes.slice(Math.ceil(nodes.length / 2))] : [nodes];

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const fit = () => {
      setCompact(element.clientWidth > 0 && element.clientWidth < 596);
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

  return (
    <section className={`network-map${darkMode ? " network-tide" : ""}`} aria-label="Mappa del Network" data-tutorial-region="network-map">
      {darkMode && (
        <div className="tide-heading">
          <strong><Waves size={20} aria-hidden />{count === 1 ? "1 sede" : `${formatStat(count)} sedi`}</strong>
          <span>Più alta è la cresta, maggiore è la Fama.</span>
          {!reduced && (
            <button type="button" className="network-link" aria-label={paused ? "Riprendi l’onda" : "Metti in pausa l’onda"} onClick={() => setPaused(!paused)}>
              {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
              <span>{paused ? "Riprendi" : "Pausa"}</span>
            </button>
          )}
        </div>
      )}
      <div className="network-map-scroll" ref={scrollRef}>
        {darkMode ? rows.map((row, i) => (
          <NetworkWave key={i} nodes={row} start={i === 0 ? 0 : rows[0].length} maxFame={maxFame}
            scrolling={scrollable} selected={selected} onSelect={onSelect} paused={paused || reduced} />
        )) : (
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
        )}
      </div>
      {darkMode ? (
        <footer className="tide-detail">
          {scrollable && <button type="button" className="network-link" onClick={() => goTo(0)}>« Sede madre</button>}
          <span aria-live="polite" aria-atomic="true">
            {selected === currentIndex ? (
              <><strong>{count}. {current.name}</strong> · Fama {formatStat(current.fame)}</>
            ) : describe(focus)}
          </span>
          {medal}
          {selected === currentIndex && !scrollable
            ? <span>{current.city} resterà nel Network. Gestirai solo la nuova scuola.</span>
            : <button type="button" className="network-link" onClick={() => goTo(currentIndex)}>Torna a {current.city} <ChevronsRight size={17} aria-hidden /></button>}
        </footer>
      ) : (
        <footer className="network-map-bar">
          <button type="button" onClick={() => goTo(0)}>« Sede madre</button>
          <span aria-live="polite">{describe(focus)}</span>
          {medal}
          <button type="button" onClick={() => goTo(currentIndex)}>Oggi »</button>
        </footer>
      )}
    </section>
  );
}
