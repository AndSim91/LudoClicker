import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CollaboratorMasteryRole, UpgradeLevels } from "../../game/types";
import type { ShopSetup } from "./gadget/shopModel";
import type { WorkshopSetup } from "./workshop/workshopModel";
import { SectorSceneArt } from "./sectorSceneArt";

/** Pauses the scene while it is off screen: nothing to animate nobody sees. */
function useOnScreen() {
  const ref = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, onScreen] as const;
}

/**
 * The animated band of a sector card in Modalità Onde (Tavola 4, 06/10): a
 * small scene that tells the sector's work. Still when nobody works there,
 * with «Riduci animazioni» and off screen. `children` are the data chips.
 */
export function SectorScene({
  role,
  idle,
  social = true,
  upgrades,
  workshop,
  shop,
  children,
}: {
  role: CollaboratorMasteryRole;
  idle: boolean;
  /** Redazione or Social: the writing sector changes scene at 15 collaborators. */
  social?: boolean;
  upgrades?: Partial<UpgradeLevels>;
  workshop?: WorkshopSetup;
  shop?: ShopSetup;
  children?: ReactNode;
}) {
  const [ref, onScreen] = useOnScreen();
  return (
    <div
      ref={ref}
      className={`sector-scene is-${role}${idle ? " is-idle" : ""}${onScreen ? "" : " is-offscreen"}`}
    >
      <div className="sector-scene-art" aria-hidden="true">
        <SectorSceneArt role={role} social={social} upgrades={upgrades} workshop={workshop} shop={shop} active={onScreen && !idle} />
      </div>
      {children}
    </div>
  );
}
