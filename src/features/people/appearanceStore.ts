import { createContext } from "react";
import { useGameSelector } from "../../game/GameStateContext";

export const BuyAppearanceContext = createContext<((itemId: string) => void) | null>(null);

export function useAppearancePurchases() {
  return useGameSelector(state => state.appearancePurchases, undefined, Object.is, () => undefined);
}
