import type { ShopSetup } from "./shopModel";
import { shopOrder } from "./shopModel";
import { bindProduct } from "./productMotion";
import { bindRoom } from "./roomMotion";
import { bindShopTeam } from "./teamMotion";
import { set } from "./shopSvg";
import { backgroundLayer } from "../sceneMotion";

export const SALE_CYCLE = 7.6;

function shopFrame(t: number, setup: ShopSetup) {
  switch (setup.task) {
    // Ispezione ripetuta, senza mettere il prototipo nel sacchetto.
    case "test":
      return 0.47 - 0.094 * Math.cos((2 * Math.PI * t) / 3.6);
    case "development":
      return 0.7 * (((t * setup.speed) / 5.5) % 1);
    case "revision":
      return 0.7 * (((t * setup.speed) / 4.7) % 1);
    default:
      return (t % SALE_CYCLE) / SALE_CYCLE;
  }
}

export function bindShop(root: SVGSVGElement, setup: ShopSetup) {
  const parts = new Map(Array.from(root.querySelectorAll<SVGElement>("[id]"), (node) => [node.id, node]));
  const el = (id: string) => parts.get("bg-" + id);
  const team = backgroundLayer(bindShopTeam(root));
  const room = bindRoom(root, el, setup);
  const product = setup.task === "empty" ? null : bindProduct(root, el, setup);
  const pairItem = el("pair")?.querySelector("use");
  let last = -1;
  let order: ReturnType<typeof shopOrder>;
  return (t: number, ambient = t) => {
    const turn = Math.floor(t / SALE_CYCLE);
    if (last !== turn) {
      last = turn;
      order = shopOrder(setup, turn);
      const online =
        setup.task === "sale"
          ? order.product
          : (setup.featured ?? setup.catalog[turn % (setup.catalog.length || 1)]);
      if (online) set(el("webProduct"), "href", "#bg-" + online);
      else el("webProduct")?.removeAttribute("href");
      if (order.pair) set(pairItem, "href", "#bg-" + order.pair);
      else pairItem?.removeAttribute("href");
    }
    const u = shopFrame(t, setup);
    team(ambient);
    room(ambient, u, product ? order.product : undefined);
    product?.(t, u, turn, order.product, order.pair);
  };
}
