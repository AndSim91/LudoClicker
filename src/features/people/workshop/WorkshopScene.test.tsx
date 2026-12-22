import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../../game/engine";
import { getEquipmentSwordRepairWork } from "../../../content/upgrades";
import { getCollaboratorAutomationPresentation } from "../collaboratorAutomationPresentation";
import { DESK_ARM } from "../typingPose";
import { SectorScene } from "../SectorScene";
import { workshopGesture } from "./workshopGesture";
import { workshopSetup, workshopStatus, type WorkshopSetup } from "./workshopModel";

function school() {
  const state = createInitialState(1000);
  state.school.euros = 1000;
  Object.assign(state.equipment, { totalSwords: 6, availableSwords: 6, wear: 0, damagedSwords: 0 });
  return state;
}
function activity(state: ReturnType<typeof school>) {
  return getCollaboratorAutomationPresentation({
    state,
    collaboratorId: "martina",
    assignment: "equipment",
    now: 1000,
    activeEmail: undefined,
  });
}

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("reduce-motion");
  vi.unstubAllGlobals();
});

describe("Officina delle Onde", () => {
  it("mostra ogni acquisto separatamente, anche senza personale", () => {
    const parts = {
      "official-supplier": "dock",
      "pre-event-check": "tester",
      "maintenance-kit": "kit",
      "wave-rollup": "banner",
      "organized-rack": "mat",
      "essential-parts": "parts",
      checklist: "list",
      "equipment-register": "log",
      "all-fixed": "finished",
      jukebox: "jukebox",
    };
    const state = school();
    const view = (id?: string) => (
      <SectorScene
        role="equipment"
        idle
        workshop={workshopSetup(
          { ...state, upgrades: { ...state.upgrades, ...(id ? { [id]: 1 } : {}) } },
          true,
        )}
      />
    );
    const { container, rerender } = render(view());
    expect(container.querySelector(".athlete-at-desk")).toBeNull();
    expect(container.querySelector(".workshop-scene .genoa-harbor")).not.toBeNull();
    expect(container.querySelectorAll("#of-ferry, .genoa-ferry")).toHaveLength(1);
    expect(container.querySelectorAll("#of-beam, .genoa-beam")).toHaveLength(1);
    expect(container.querySelectorAll("#of-stock .sport-light")).toHaveLength(2);
    for (const key of Object.keys(parts)) {
      rerender(view(key));
      for (const [id, part] of Object.entries(parts))
        expect(!!container.querySelector(`[data-part="${part}"]`)).toBe(id === key);
      expect(container.querySelectorAll("#of-stock .sport-light")).toHaveLength(
        key === "official-supplier" ? 5 : 2,
      );
    }
  });
  it("dà precedenza all'usura solo con una spada libera e si ferma senza fondi", () => {
    const state = school();
    Object.assign(state.equipment, { wear: 10, damagedSwords: 1, availableSwords: 2 });
    expect(workshopSetup(state, false)).toMatchObject({ task: "wear", stock: 1 });
    expect(workshopSetup(state, true)).toMatchObject({ task: "empty", stock: 2 });
    state.equipment.availableSwords = 0;
    expect(workshopSetup(state, false)).toMatchObject({ task: "sword", stock: 0 });
    state.school.euros = 0;
    expect(workshopStatus(state).task).toBe("unfunded");
    expect(activity(state).detail).toContain("Fondi insufficienti");
    state.equipment.damagedSwords = 0;
    expect(workshopStatus(state).task).toBe("waiting");
  });
  it("accumula la riserva reale anche con tutte le spade in uso e la conta nella riparazione", () => {
    const state = school();
    state.upgrades["organized-rack"] = 3;
    state.equipment.availableSwords = 0;
    const { maximum } = workshopStatus(state);
    state.automation.equipmentPreparedWork = maximum * 0.62;
    expect(workshopSetup(state, false)).toMatchObject({ task: "prepare", cells: 3, stock: 0 });
    state.automation.equipmentPreparedWork = maximum;
    expect(workshopStatus(state).task).toBe("waiting");
    state.equipment.availableSwords = 2;
    expect(workshopSetup(state, false)).toMatchObject({ task: "full", cells: 5 });
    state.equipment.damagedSwords = 1;
    state.upgrades["essential-parts"] = 1;
    const work = getEquipmentSwordRepairWork(state.upgrades);
    state.automation.equipmentBuffer = work * 0.58 - maximum;
    expect(activity(state).progress).toBeCloseTo(58);
    expect(workshopSetup(state, false, activity(state).progress).phase).toBe("solder");
  });
  it("aggiorna la riserva senza ricreare gli alloggiamenti del banco", () => {
    document.documentElement.classList.add("reduce-motion");
    const setup = workshopSetup(school(), false);
    const scene = (cells: number) => (
      <SectorScene role="equipment" idle={false} workshop={{ ...setup, task: "prepare", cells }} />
    );
    const { container, rerender } = render(scene(2));
    const slots = container.querySelector("#of-cells");
    expect(slots?.querySelectorAll(".workshop-cell")).toHaveLength(2);
    rerender(scene(5));
    expect(container.querySelector("#of-cells")).toBe(slots);
    expect(slots?.querySelectorAll(".workshop-cell")).toHaveLength(5);
  });
  it("riusa il ritaglio della rastrelliera senza misurare la scena quando cambiano le spade", () => {
    const setup = workshopSetup(school(), true);
    const scene = (stock: number) => (
      <SectorScene role="equipment" idle workshop={{ ...setup, stock }} />
    );
    const { container, rerender } = render(scene(2));
    const cached = () => container.querySelector("#of-stock")?.previousElementSibling;
    const first = cached()!;
    expect(first).toHaveAttribute("data-cached", "svg");
    rerender(scene(5));
    expect(first.isConnected).toBe(false);
    expect(cached()).toHaveAttribute("width", first.getAttribute("width"));
    expect(decodeURIComponent(cached()!.getAttribute("href")!).match(/class="sport-light /g)).toHaveLength(5);
    rerender(scene(0));
    expect(cached()?.hasAttribute("data-cached")).toBeFalsy();
  });
  it("cambia gesto con la barra della spada rotta anche a movimento ridotto", () => {
    const state = school();
    state.equipment.damagedSwords = 1;
    const frame = vi.fn();
    vi.stubGlobal("requestAnimationFrame", frame);
    document.documentElement.classList.add("reduce-motion");
    const scene = (value: number) => (
      <SectorScene role="equipment" idle={false} workshop={workshopSetup(state, false, value)} />
    );
    const { container, rerender } = render(scene(0));
    for (const [progress, phase] of [
      [0, "open"],
      [30, "battery"],
      [56, "solder"],
      [78, "test"],
    ] as const) {
      rerender(scene(progress));
      expect(container.querySelector(".workshop-scene")).toHaveAttribute("data-phase", phase);
      if (phase === "battery")
        expect(container.querySelector("#of-battery")).not.toHaveAttribute("opacity", "0");
      if (phase === "solder")
        expect(container.querySelector("#of-chips path")).toHaveAttribute("d");
      if (phase === "test")
        expect(container.querySelector("#of-handpiece .sport-glow")).toHaveAttribute(
          "opacity",
          "1",
        );
    }
    expect(frame).not.toHaveBeenCalled();
  });
  it("mantiene la lunghezza delle braccia mentre afferra gli oggetti", () => {
    const actions: Pick<WorkshopSetup, "task" | "phase">[] = [
      ...(["order", "wear", "waiting", "prepare", "full"] as const).map((task) => ({
        task,
        phase: "open" as const,
      })),
      ...(["open", "battery", "solder", "test"] as const).map((phase) => ({
        task: "sword" as const,
        phase,
      })),
    ];
    for (const action of actions) {
      for (let i = 0; i < 152; i++) {
        const { pose } = workshopGesture(action, i / 20);
        for (const side of ["near", "far"] as const) {
          const { shoulder, elbow, hand } = pose[side];
          expect(Math.hypot(shoulder[0] - elbow[0], shoulder[1] - elbow[1])).toBeCloseTo(
            DESK_ARM.upper,
          );
          expect(Math.hypot(hand[0] - elbow[0], hand[1] - elbow[1])).toBeCloseTo(DESK_ARM[side]);
        }
      }
    }
  });
});
