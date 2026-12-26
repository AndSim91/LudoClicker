import { useContext, type ReactNode } from "react";
import { CoveredSector } from "./coveredSector";
import { useGameTimeSource } from "../../game/GameTimeContext";
import type { CollaboratorMasteryRole, UpgradeLevels } from "../../game/types";
import type { ShopSetup } from "./gadget/shopModel";
import type { WorkshopSetup } from "./workshop/workshopModel";
import { SectorSceneArt } from "./sectorSceneArt";
import { useOnScreen } from "./useOnScreen";

/**
 * The animated band of a sector card in Modalità Onde (Tavola 4, 06/10): a
 * small scene that tells the sector's work. Still when nobody works there,
 * with «Riduci animazioni» and off screen. `children` are the data chips.
 */
export function SectorScene({
  role,
  idle,
  social = true,
  followers,
  upgrades,
  workshop,
  shop,
  children,
}: {
  role: CollaboratorMasteryRole;
  idle: boolean;
  /** Redazione or Social: the writing sector changes scene at 15 collaborators. */
  social?: boolean;
  followers?: number;
  upgrades?: Partial<UpgradeLevels>;
  workshop?: WorkshopSetup;
  shop?: ShopSetup;
  children?: ReactNode;
}) {
  const [ref, onScreen] = useOnScreen(90);
  const paused = useGameTimeSource()?.isPaused;
  const covered = useContext(CoveredSector) === role;
  return (
    <div
      ref={ref}
      className={`sector-scene is-${role}${idle ? " is-idle" : ""}${onScreen ? "" : " is-offscreen"}${paused ? " is-paused" : ""}`}
    >
      <div className="sector-scene-art" aria-hidden="true">
        {!covered && <SectorSceneArt role={role} social={social} followers={followers}
          upgrades={upgrades} workshop={workshop} shop={shop} active={onScreen && !idle} />}
      </div>
      {children}
    </div>
  );
}
