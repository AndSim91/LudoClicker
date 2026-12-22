import { getGadgetWorkCapacity } from "../../../content/upgrades";
import {
  getGadgetCrossSellRate,
  getGadgetDevelopmentSpeed,
  getGadgetRevisionSpeed,
  getGadgetWorkProgress,
  getSellableGadgetVariants,
} from "../../../game/gadgetEconomy";
import type { GadgetProductId, GameState } from "../../../game/types";

export function shopSetup(state: GameState, idle: boolean, leader?: GadgetProductId, staff?: number) {
  const count = staff ?? state.collaborators.reduce((n, person) => n + Number(person.assignment === "gadget"), 0);
  const { activeWorks, minigame } = state.gadgets;
  const work = activeWorks.at(0),
    second = activeWorks.at(1),
    third = activeWorks.at(2);
  const u = state.upgrades;
  const catalog = [...new Set(getSellableGadgetVariants(state).map(({ productId }) => productId))];
  const featured = leader && catalog.includes(leader) ? leader : undefined;
  // Stessa precedenza della riga attività. Il collaudo non è ancora una vendita.
  const task = idle ? "empty" : (work?.kind ?? (minigame ? "test" : catalog.length ? "sale" : "sketch"));
  return {
    task,
    assistants: idle ? 0 : Math.max(0, Math.min(3, count - 1)),
    product: work?.productId ?? minigame?.productId,
    speed: work?.kind === "revision" ? getGadgetRevisionSpeed(u) : getGadgetDevelopmentSpeed(u),
    catalog,
    featured,
    showcase: u["gadget-showcase"],
    design: u["gadget-design-tools"],
    orders: u["gadget-order-management"],
    lab: u["gadget-revision-lab"],
    online: u["gadget-online-store"],
    rhythm: u["rhythm-gamer"],
    training: u["gadget-sales-training"],
    booth: u["gadget-event-stall"],
    cross: getGadgetCrossSellRate(u),
    trays: getGadgetWorkCapacity(u) - 1,
    second: second?.productId,
    third: third?.productId,
    secondProgress: second ? Math.floor(getGadgetWorkProgress(second)) : 0,
    thirdProgress: third ? Math.floor(getGadgetWorkProgress(third)) : 0,
  } as const;
}

export type ShopSetup = ReturnType<typeof shopSetup>;

// Si alternano i soli prodotti vendibili, a partire dal più venduto o dall'ultimo sviluppato.
// Le consegne sono illustrative. Il ritmo degli abbinamenti segue il bonus, senza estrazioni di gioco.
export function shopOrder(setup: ShopSetup, turn: number) {
  const { catalog, cross, featured } = setup;
  if (setup.task !== "sale") return { product: setup.product };
  const start = featured ? catalog.indexOf(featured) : catalog.length - 1;
  const index = (start + turn) % catalog.length;
  const combo =
    catalog.length > 1 &&
    cross > 0 &&
    (turn === 0 || Math.floor(turn * cross) > Math.floor((turn - 1) * cross));
  return { product: catalog[index], pair: combo ? catalog[(index + 1) % catalog.length] : undefined };
}
