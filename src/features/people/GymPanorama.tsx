import { lazy, memo, Suspense, useCallback, useState, type CSSProperties, type ReactNode } from "react";
import { GymHarborZoom, GymWindows, type Visit } from "./gymView/GymLookout";
import type { GymAthlete } from "./gymRoster";
import { PAIR_GAP, type GymLayout } from "./gymHall";
import { GymInView } from "./gymBoutRenderer";
import { AcademyFront, AcademyWalls } from "./GymAcademy";
import { SpectatorLibrary } from "./GymGrandstand";
import { GymHall, GymHallEffects, HallDisplay } from "./GymHallScenery";
import type { GymPrize } from "./gymHonours";
import { GymTrophies } from "./GymTrophies";
import { GymLights } from "./GymLights";
import { RoomBackdrop, RoomFront } from "./GymRoom";

const TempleLayer = lazy(() => import("./temple/TempleLayer").catch(() => ({ default: () => <></> })));

// Prova locale alla pagina. Nessuna modifica alle preferenze o al salvataggio.
function templeMode() {
  const mode = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tempio");
  return mode === "webgl2" || mode === "cache" ? mode : null;
}

// Keep the main bout in frame on entry, rotation and a change of venue.
// A scroll alone never re-centres the picture.
function centreCourt(viewport: HTMLDivElement | null, layout: GymLayout) {
  if (!viewport || typeof ResizeObserver === "undefined") return;
  let width = 0;
  let stageWidth = 0;
  const observer = new ResizeObserver(() => {
    // Nascondere la barra di scorrimento durante lo zoom non deve spostare la palestra.
    if (viewport.clientWidth === width && viewport.scrollWidth === stageWidth) return;
    width = viewport.clientWidth;
    stageWidth = viewport.scrollWidth;
    const overflow = viewport.scrollWidth - viewport.clientWidth;
    viewport.toggleAttribute("data-scroll", overflow > 1);
    // Su un telefono stretto inquadra un incontro intero, con i suoi due giudici.
    const scale = viewport.scrollWidth / layout.frame.w;
    const shift = (layout.pairSpots[0] + PAIR_GAP / 2 - 320) * scale;
    viewport.scrollLeft = overflow / 2 + (viewport.clientWidth < 4 * Math.abs(shift) ? shift : 0);
  });
  observer.observe(viewport);
  if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);
  return () => observer.disconnect();
}

// Anticipa il rientro durante lo scorrimento. I controlli delle finestre
// restano raggiungibili da tastiera e i duelli conservano il proprio tempo.
function observeGymArt(art: HTMLDivElement | null, onChange: (visible: boolean) => void) {
  const root = art?.closest(".people-view");
  if (!art || !root || typeof IntersectionObserver === "undefined") return;
  const observer = new IntersectionObserver(([entry]) => {
    onChange(entry.isIntersecting);
  }, { root, rootMargin: "200px 0px" });
  observer.observe(art);
  return () => observer.disconnect();
}

interface Venue {
  stage: number;
  won: ReadonlySet<GymPrize>;
  medalLogo?: string;
  layout: GymLayout;
  sponsorContracts: number;
  formLogos: string[];
  audience: GymAthlete[];
}

// A card or a new pairing changes the foreground only.
const Scenery = memo(function Scenery({ stage, layout, won, medalLogo, sponsorContracts, formLogos, audience }: Venue) {
  const { frame, venue, threshold } = layout;
  const viewBox = `${frame.x} ${frame.y} ${frame.w} ${frame.h}`;
  const hall = venue === "hall";
  const mode = hall && threshold >= 10_000 ? templeMode() : null;
  return (
    <>
      <svg className="gym-backdrop gym-walls" viewBox={viewBox} aria-hidden="true">
        {hall && <SpectatorLibrary audience={audience} />}
        <g id="gym-walls">
          {venue === "room" && <RoomBackdrop stage={stage} group={layout.pairSpots.length > 1} />}
          {venue === "academy" && <AcademyWalls layout={layout} />}
          {hall && <GymHall layout={layout} formLogos={formLogos} seats={audience.length} contracts={sponsorContracts} />}
          {mode === "webgl2" && <HallDisplay contracts={sponsorContracts} />}
        </g>
      </svg>
      {mode && (
        <Suspense fallback={null}>
          <TempleLayer mode={mode} />
        </Suspense>
      )}
      {venue === "room" && <GymLights pendant={stage < 2} />}
      <svg className="gym-backdrop gym-front" viewBox={viewBox} aria-hidden="true">
        <g id="gym-interior">
          {venue === "room" && <RoomFront layout={layout} stage={stage} judges={threshold >= 250} />}
          {venue === "academy" && <AcademyFront layout={layout} formLogos={formLogos} contracts={sponsorContracts} />}
          {hall && <GymHallEffects threshold={threshold} contracts={sponsorContracts} showDisplay={mode !== "webgl2"} />}
          {(threshold >= 250 || won.size > 0) && (
            <GymTrophies won={won} medalLogo={medalLogo} x={hall ? -355 : venue === "academy" ? (threshold >= 1_000 ? -136 : -118) : -170}
              y={hall ? 67 : 12} scale={venue === "academy" ? .86 : 1} />
          )}
        </g>
      </svg>
    </>
  );
});

export function GymPanorama({ children, showVedetta, ...venue }: Venue & { children: ReactNode; showVedetta: boolean }) {
  const { frame: view, threshold } = venue.layout;
  const hall = venue.layout.venue === "hall";
  const ref = useCallback((element: HTMLDivElement | null) => centreCourt(element, venue.layout), [venue.layout]);
  const [inView, setInView] = useState(true);
  const observe = useCallback((art: HTMLDivElement | null) => observeGymArt(art, setInView), []);
  const [visit, setVisit] = useState<Visit | null>(null);
  const active = visit?.layout === venue.layout ? visit : null;
  const exit = useCallback(() => {
    setVisit(null);
    requestAnimationFrame(() => active?.origin.focus({ preventScroll: true }));
  }, [active]);
  return (
    <div className="gym-view" role="region" aria-label="Panorama della palestra">
      <div className="gym-pan" ref={ref} inert={!!active}>
        <div
          data-multiple-judges={venue.layout.judgeXs.length > 1 || undefined}
          data-wings={!hall && threshold >= 1_000 || undefined}
          className={hall ? "gym-stage is-hall" : threshold >= 100 ? "gym-stage is-group" : "gym-stage"}
          style={{
            "--vb-cx": view.x + view.w / 2,
            "--vb-cy": view.y + view.h / 2,
            "--vb-w": view.w,
            "--vb-h": view.h,
          } as CSSProperties}
        >
          <div className="gym-art" ref={observe} data-distant={!inView || undefined}>
            <GymInView value={inView}>
              <Scenery {...venue} />
              {children}
            </GymInView>
          </div>
          <GymWindows layout={venue.layout} visit={setVisit} />
        </div>
      </div>
      {active && <GymHarborZoom visit={active} showVedetta={showVedetta} onExit={exit} />}
    </div>
  );
}
