import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { GameStateProvider } from "../../game/GameStateContext";
import type { Contact } from "../../game/types";
import { AppearanceEditor } from "./AppearanceEditor";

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
