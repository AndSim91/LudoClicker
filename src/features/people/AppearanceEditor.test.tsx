import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { GameStateProvider } from "../../game/GameStateContext";
import type { Contact } from "../../game/types";
import { AppearanceEditor } from "./AppearanceEditor";
import { GYM_SABER_COLORS } from "../../content/gymStages";
import { setMemberAppearance } from "../../game/memberPreferences";

it.each(["recoil", "stare"] as const)("reagisce al rosso senza zoom e aspetta il ritorno al blu prima di chiudere (%s)", kind => {
  const state = createInitialState(1000);
  const contact: Contact = { ...state.contacts[0], specialProfileId: "andrea-simonazzi", rarity: "legendary",
    lastBladeReaction: kind === "stare" ? "recoil" : undefined,
    favorite: true, status: "enrolled", forms: ["form-1", "form-2", "course-y"] };
  state.contacts[0] = contact;
  const apply = vi.fn((id, appearance) => setMemberAppearance(state, id, appearance));
  const close = vi.fn();
  const draw = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(1);
  const tick = (ms: number) => act(() => draw.mock.calls.at(-1)![0](ms));
  const button = (name: string) => screen.getByRole("button", { name });
  try {
    const { container, unmount } = render(
      <GameStateProvider state={state}>
        <AppearanceEditor contact={contact} student={contact} onApply={apply} onClose={close} />
      </GameStateProvider>,
    );
    const light = () => container.querySelector(".look-preview .sport-light");
    fireEvent.click(button("Lama Rosso"));
    tick(5000);
    expect(light()).toHaveAttribute("color", GYM_SABER_COLORS["secret-legendary"]);
    expect(apply).not.toHaveBeenCalled();
    fireEvent.click(button("Applica"));
    expect(button("Applica")).toBeDisabled();
    const saved = apply.mock.results[0].value.contacts[0];
    expect(saved.lastBladeReaction).toBe(kind);
    expect(saved.appearance.blade).toBe(GYM_SABER_COLORS.common);
    tick(5100);
    tick(6100);
    expect(light()).toHaveAttribute("color", GYM_SABER_COLORS["secret-legendary"]);
    const head = container.querySelector(".look-preview .athlete-head");
    expect(head?.closest('[transform*="scale("]')).toBeNull();
    tick(7500);
    expect(light()?.querySelector(".sport-glow")).toBeNull();
    tick(8200);
    expect(button("Lama Blu")).toHaveAttribute("aria-pressed", "true");
    expect(light()).toHaveAttribute("color", GYM_SABER_COLORS.common);
    expect(close).not.toHaveBeenCalled();
    tick(8900);
    expect(close).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledOnce();
    unmount();
  } finally {
    draw.mockRestore();
  }
});

it("aggiorna il fiocco in anteprima e nel ritratto con la sottotunica, indipendentemente dalla lama", () => {
  const state = createInitialState(1000);
  state.appearancePurchases = ["hair:ribbonPony", "tunic:midnight"];
  const contact: Contact = {
    ...state.contacts[0], gender: "female", rarity: "common", specialProfileId: undefined, secretLegendaryId: undefined,
    forms: ["course-y"], appearance: { hair: "ribbonPony", tunic: "#32b87c" },
  };
  const apply = vi.fn();
  const { container } = render(
    <GameStateProvider state={state}>
      <AppearanceEditor contact={contact} student={contact} onApply={apply} onClose={vi.fn()} />
    </GameStateProvider>,
  );
  function expectBow(color: string) {
    for (const selector of [".look-preview", ".look-cut"]) {
      const figure = container.querySelector(selector)!;
      expect(figure.querySelector(`.athlete-mane path[fill="${color}"]`)).toBeInTheDocument();
      expect(figure.querySelector(`[data-uniform] path[fill="${color}"]`)).toBeInTheDocument();
    }
  }
  expectBow("#32b87c");
  fireEvent.click(screen.getByRole("button", { name: "Sottotunica Blu notte" }));
  expectBow("#172b60");
  fireEvent.click(screen.getByRole("button", { name: "Lama Rosso" }));
  expectBow("#172b60");
  expect(apply).not.toHaveBeenCalled();
});
