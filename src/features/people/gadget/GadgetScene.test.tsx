import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GADGET_PRODUCT_ORDER, getGadgetWorkRequirement } from "../../../content/gadgets";
import { createInitialState } from "../../../game/engine";
import type { GameState, GadgetProductId } from "../../../game/types";
import { SectorScene } from "../SectorScene";
import { bindShop, SALE_CYCLE } from "./bindShop";
import { shopOrder, shopSetup } from "./shopModel";

function accept(state: GameState, id: GadgetProductId, quality = 80) {
  const product = state.gadgets.products[id];
  Object.assign(product, {
    accepted: true,
    unlocked: true,
    prototypeCompleted: true,
    projectPurchased: true,
  });
  Object.assign(product.rarities.common, { quality, unlocked: true });
}

function view(state: GameState, idle = false) {
  return <SectorScene role="gadget" idle={idle} shop={shopSetup(state, idle)} />;
}

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("reduce-motion");
  vi.unstubAllGlobals();
});

describe("Bottega delle Onde", () => {
  it("uses a single clock and keeps the foreground and assistant joints independent as staff increases", () => {
    const request = vi.fn(() => 32);
    vi.stubGlobal("requestAnimationFrame", request);
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const state = createInitialState(1000);
    state.upgrades = { ...state.upgrades, multitasking: 1 };
    state.gadgets.activeWorks = [
      { productId: "mug", kind: "development", rarity: "common", completedWorkMs: 100 },
      { productId: "tshirt", kind: "development", rarity: "common", completedWorkMs: 100 },
    ];
    const shop = (count: number) => shopSetup(state, false, undefined, count);
    const renderShop = (count: number) => <SectorScene role="gadget" idle={false} shop={shop(count)} />;
    const { container, rerender } = render(renderShop(1));
    const root = container.querySelector<SVGSVGElement>(".gadget-scene")!;
    expect(root.querySelectorAll("[data-assistant]")).toHaveLength(0);
    rerender(renderShop(2));
    expect(root.querySelectorAll("[data-assistant]")).toHaveLength(1);
    rerender(renderShop(4));
    expect(root.querySelectorAll("[data-assistant]")).toHaveLength(3);
    request.mockClear();
    state.gadgets.activeWorks[1].completedWorkMs = getGadgetWorkRequirement("tshirt", "development") / 2;
    rerender(renderShop(1000));
    expect(root.querySelector('[data-tray-progress="0"]')).toHaveAttribute("width", "23");
    expect(request).not.toHaveBeenCalled();
    const draw = bindShop(root, shop(4));
    const heads = Array.from(root.querySelectorAll('[data-joint="head"]'));
    expect(heads).toHaveLength(4);
    draw(1);
    const before = heads.map(head => head.getAttribute("transform"));
    draw(1.6);
    heads.forEach((head, index) => expect(head.getAttribute("transform")).not.toBe(before[index]));
    expect(root.querySelector('[transform*="NaN"]')).toBeNull();
    rerender(view(state, true));
    expect(root.querySelectorAll(".athlete-at-desk")).toHaveLength(0);
  });

  it("lega i dieci acquisti separatamente anche quando manca la gestione degli ordini", () => {
    document.documentElement.classList.add("reduce-motion");
    const parts = {
      "gadget-showcase": "case",
      "gadget-online-store": "online",
      "gadget-design-tools": "printer",
      "gadget-order-management": "orders",
      "gadget-revision-lab": "revision",
      "rhythm-gamer": "rhythm",
      "gadget-sales-training": "hearts",
      "gadget-event-stall": "booth",
      "gadget-cross-selling": "pair",
      multitasking: "extra",
    };
    const state = createInitialState(1000);
    accept(state, "keychain");
    accept(state, "mug");
    const { container, rerender } = render(view(state));
    const keys = Object.keys(parts) as (keyof typeof parts)[];
    for (const id of keys) {
      state.upgrades = { ...state.upgrades, [id]: 1 };
      rerender(view(state));
      for (const key of keys) expect(!!container.querySelector("#bg-" + parts[key]), key).toBe(key === id);
      state.upgrades = { ...state.upgrades, [id]: 0 };
    }
  });

  it("tiene fuori dalla vetrina prototipi e qualità zero. Senza addetti il banco rimane vuoto", () => {
    const state = createInitialState(1000);
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn(() => 32),
    );
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    accept(state, "mug", 0);
    const { container, rerender } = render(view(state, true));
    expect(container.querySelector(".athlete-at-desk")).toBeNull();
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    rerender(view(state));
    expect(container.querySelector("#bg-sketch")).toBeTruthy();
    expect(container.querySelector("[data-shelf]")).toBeNull();
    expect(requestAnimationFrame).toHaveBeenCalledOnce();
    state.gadgets.minigame = {
      productId: "keychain",
      kind: "development",
      rarity: "common",
      seed: 3,
      previousQuality: 0,
      status: "ready",
    };
    document.documentElement.classList.add("reduce-motion");
    rerender(view(state));
    expect(container.querySelector(".gadget-scene")).toHaveAttribute("data-task", "test");
    expect(container.querySelector("#bg-item")).toHaveAttribute("data-product", "keychain");
    expect(container.querySelector("#bg-buyer, #bg-gift, [data-shelf]")).toBeNull();
    expect(cancelAnimationFrame).toHaveBeenCalledWith(32);
  });

  it("segue il primo lavoro in corso, gli altri banchi e la revisione senza vendere prototipi", () => {
    document.documentElement.classList.add("reduce-motion");
    const state = createInitialState(1000);
    state.upgrades.multitasking = 2;
    state.upgrades["gadget-revision-lab"] = 3;
    accept(state, "mug");
    state.gadgets.activeWorks = [
      { productId: "mug", kind: "revision", completedWorkMs: 600, rarity: "common" },
      {
        productId: "tshirt",
        kind: "development",
        completedWorkMs: getGadgetWorkRequirement("tshirt", "development") / 2,
        rarity: "common",
      },
      { productId: "hoodie", kind: "development", completedWorkMs: 3000, rarity: "common" },
    ];
    const { container, rerender } = render(view(state));
    const scene = container.querySelector(".gadget-scene");
    expect(scene).toHaveAttribute("data-task", "revision");
    expect(scene?.querySelector("#bg-item")).toHaveAttribute("data-product", "mug");
    expect(scene?.querySelectorAll("[data-shelf]")).toHaveLength(1);
    expect(scene?.querySelector('[data-tray="tshirt"] rect[fill="#61dac5"]')).toHaveAttribute("width", "23");
    expect(scene?.querySelector('[data-tray="hoodie"]')).toBeTruthy();
    expect(scene?.querySelector("#bg-gift")).toBeNull();
    state.gadgets.activeWorks.shift();
    rerender(view(state));
    expect(scene).toHaveAttribute("data-task", "development");
    expect(scene?.querySelector("#bg-item")).toHaveAttribute("data-product", "tshirt");
    expect(scene?.querySelector('[data-tray="free"]')).toBeTruthy();
  });

  it("anima tutti i gadget vendibili, le consegne e la prova dell’elsa solo sul banco", () => {
    const state = createInitialState(1000);
    state.upgrades["gadget-cross-selling"] = 5;
    state.upgrades["gadget-sales-training"] = 1;
    state.upgrades["gadget-showcase"] = 3;
    accept(state, "keychain");
    expect(shopOrder(shopSetup(state, false), 0).pair).toBeUndefined();
    GADGET_PRODUCT_ORDER.forEach((id) => accept(state, id));
    const setup = shopSetup(state, false, "keychain");
    const { container } = render(<SectorScene role="gadget" idle shop={setup} />);
    const root = container.querySelector<SVGSVGElement>(".gadget-scene")!;
    const draw = bindShop(root, setup);
    expect(root.querySelector('[data-featured="keychain"] use')).toHaveAttribute("href", "#bg-keychain");
    for (const [i, id] of GADGET_PRODUCT_ORDER.entries()) {
      draw((i + 0.22) * SALE_CYCLE);
      expect(root.querySelector("#bg-item")).toHaveAttribute("data-product", id);
      expect(root.querySelector('[data-sample][display="inline"]')).toHaveAttribute("data-sample", id);
      const sparks = root.querySelector("#bg-sparks")!;
      const metal = id === "keychain" || id === "custom-hilt";
      expect(sparks).toHaveAttribute("display", metal ? "inline" : "none");
      if (metal) expect(sparks.querySelector("path")).toHaveAttribute("d");
      const path = sparks.querySelector("path")!.getAttribute("d");
      draw((i + 0.475) * SALE_CYCLE);
      expect(sparks).toHaveAttribute("display", "none");
      expect(sparks.querySelector("path")!.getAttribute("d")).toBe(path);
      if (id === "custom-hilt") {
        expect(root.querySelector("#bg-item .sport-glow")).toHaveAttribute("opacity", "1");
        expect(root.querySelector("#bg-custom-hilt .sport-glow")).toBeNull();
      }
      draw((i + 0.61) * SALE_CYCLE);
      expect(root.querySelector("#bg-pair")).toHaveAttribute("opacity", i % 4 === 0 ? "1" : "0");
      draw((i + 0.79) * SALE_CYCLE);
      expect(root.querySelector("#bg-bought")).toHaveAttribute("display", "inline");
      expect(root.querySelector("#bg-bag")).toHaveAttribute("opacity", "0");
      expect(root.querySelector('[transform*="NaN"],[d*="NaN"]')).toBeNull();
    }
  });
});
