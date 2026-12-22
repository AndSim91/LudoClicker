import { describe, expect, it } from "vitest";
import { getUpgradeDefinition } from "../../content/upgrades";
import { createInitialState } from "../../game/initialState";
import { phoneUpgradePreview } from "./phoneUpgradePreview";

describe("Anteprima mobile degli Upgrade", () => {
  it("mostra velocità massima e bonus cumulativo sui guadagni del prossimo livello", () => {
    const initial = createInitialState(1000);
    const state = { ...initial, upgrades: { ...initial.upgrades, "time-is-money": 2 } };
    expect(phoneUpgradePreview(state, getUpgradeDefinition("time-is-money")!))
      .toBe("Fino a 4× · +15% sui guadagni");
  });

  it("mostra l'effetto sul contatto comune, senza modificare la partita", () => {
    const state = createInitialState(1000);
    expect(phoneUpgradePreview(state, getUpgradeDefinition("spell-check")!))
      .toBe("Prenotazione (comune) · 40% → 41,29%");
    expect(phoneUpgradePreview(state, getUpgradeDefinition("welcome-procedure")!))
      .toBe("Iscrizione (comune) · 62,5% → 62,88%");
    expect(state.upgrades["welcome-procedure"]).toBe(0);
  });

  it("confronta il livello successivo e rispetta il tetto", () => {
    const initial = createInitialState(1000);
    const state = { ...initial, upgrades: { ...initial.upgrades,
      "writing-rhythm": 3, "automatic-signature": 1, "comfortable-keyboard": 5 } };
    expect(phoneUpgradePreview(state, getUpgradeDefinition("writing-rhythm")!)).toBe("Flusso massimo ×4 → ×5");
    expect(phoneUpgradePreview(state, getUpgradeDefinition("automatic-signature")!))
      .toBe("Redazione e Social · +10% → +20%");
    expect(phoneUpgradePreview(state, getUpgradeDefinition("comfortable-keyboard")!)).toBe("Completato");
  });
});
