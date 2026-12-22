import { afterEach, describe, expect, it } from "vitest";
import { getFundsGainMultiplier } from "../../content/upgrades";
import { STORAGE_KEYS } from "../../shared/storageKeys";
import { GAME_CONFIG } from "../config";
import { createInitialState } from "../initialState";
import { exportGame, importGame, loadGame, resetGame, saveGame } from "../save";
import { getPlayerGameSpeed } from "../upgradeFlow";

function legacyGame(level: number) {
  const state = createInitialState(1_000);
  return {
    ...state,
    version: 121,
    upgrades: { ...state.upgrades, "time-is-money": level },
    network: { ...state.network, schoolCount: 4 },
    automation: { ...state.automation, gameSpeed: Math.min(5, level + 1) },
    school: { ...state.school, city: "Milano", euros: 123.45 },
  };
}

describe("Il tempo è denaro · salvataggi", () => {
  afterEach(() => { resetGame(); });

  it("rimborsa il vecchio quinto livello una volta sola nella scuola attiva", () => {
    const legacy = legacyGame(5);
    localStorage.setItem(STORAGE_KEYS.gameSave, JSON.stringify(legacy));
    const loaded = loadGame(2_000);
    expect(loaded.version).toBe(GAME_CONFIG.version);
    expect(loaded.upgrades["time-is-money"]).toBe(4);
    expect(getPlayerGameSpeed(loaded)).toBe(5);
    expect(getFundsGainMultiplier(loaded.upgrades)).toBe(1.2);
    expect(loaded.school).toMatchObject({ city: "Milano", euros: 2_000_123.45 });
    expect(loaded.school.fundsHistory?.at(-1)).toMatchObject({
      month: legacy.school.currentMonth, label: "Rimborso · Il tempo è denaro · Liv. 5",
      amount: 2_000_000, balance: 2_000_123.45,
    });
    expect(loaded.statistics.eurosEarned).toBe(legacy.statistics.eurosEarned);
    expect(loaded.statistics.incomeBySource).toEqual(legacy.statistics.incomeBySource);
    expect(saveGame(loaded, 3_000)).toBe(true);
    const reloaded = loadGame(4_000);
    expect(reloaded.school.euros).toBe(loaded.school.euros);
    expect(reloaded.school.fundsHistory).toEqual(loaded.school.fundsHistory);
    expect(importGame(exportGame(reloaded))?.school.euros).toBe(loaded.school.euros);
  });

  it.each([0, 1, 2, 3, 4])("conserva il livello %i già acquistato senza rimborsi", (level) => {
    const legacy = legacyGame(level);
    legacy.network.schoolCount = Math.max(0, level - 1);
    const loaded = importGame(exportGame(legacy))!;
    expect(loaded.upgrades["time-is-money"]).toBe(level);
    expect(getPlayerGameSpeed(loaded)).toBe(level + 1);
    expect(loaded.school.euros).toBe(legacy.school.euros);
    expect(loaded.school.fundsHistory).toEqual(legacy.school.fundsHistory);
  });

  it("accetta il quinto livello solo in un salvataggio precedente alla modifica", () => {
    const legacy = legacyGame(5);
    expect(importGame(exportGame(legacy))?.school.euros).toBe(2_000_123.45);
    expect(importGame(exportGame({ ...legacy, version: GAME_CONFIG.version }))).toBeNull();
  });
});
