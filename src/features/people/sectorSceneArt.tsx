import type { CollaboratorMasteryRole, UpgradeLevels } from "../../game/types";
import { PortEventScene } from "./events/PortEventScene";
import { eventSetup } from "./events/eventSetup";
import { EditorialScene } from "./editorial/EditorialScene";
import { WorkshopScene } from "./workshop/WorkshopScene";
import type { WorkshopSetup } from "./workshop/workshopModel";
import { GadgetScene } from "./gadget/GadgetScene";
import type { ShopSetup } from "./gadget/shopModel";

/** The scene of one sector; the Centro didattico has none. */
export function SectorSceneArt({ role, social = true, followers, upgrades, workshop, shop, active = true }: {
  role: CollaboratorMasteryRole;
  social?: boolean;
  followers?: number;
  upgrades?: Partial<UpgradeLevels>;
  workshop?: WorkshopSetup;
  shop?: ShopSetup;
  active?: boolean;
}) {
  switch (role) {
    case "writing": return <EditorialScene active={active} social={social} followers={followers} />;
    case "events": return <PortEventScene active={active} {...eventSetup(upgrades)} />;
    case "equipment": return workshop ? <WorkshopScene {...workshop} active={active} /> : null;
    case "gadget": return shop ? <GadgetScene {...shop} active={active} /> : null;
    default: return null;
  }
}
