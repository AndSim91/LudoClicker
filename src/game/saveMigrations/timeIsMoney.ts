import { isFundsHistoryValid, withFunds } from "../fundsHistory";
import { isFundsMonthsValid } from "../fundsReport";
import type { GameState } from "../types";
import type { SaveMigrationStage } from "./types";

/** v122. Only the retired fifth level is refunded, at its original fixed price. */
export const migrateTimeIsMoneyState: SaveMigrationStage = (state) => {
  if (state.version !== 121) return state;
  if (state.upgrades?.["time-is-money"] !== 5) return { ...state, version: 122 };

  const school = state.school;
  if (typeof school?.euros !== "number" || typeof school.currentMonth !== "number" ||
      !isFundsHistoryValid(school.fundsHistory) || !isFundsMonthsValid(school.fundsMonths, school.currentMonth)) return state;

  return {
    ...state,
    version: 122,
    upgrades: { ...state.upgrades, "time-is-money": 4 },
    school: withFunds(school as GameState["school"], school.euros + 2_000_000, "refunds", "Rimborso · Il tempo è denaro · Liv. 5"),
  };
};
