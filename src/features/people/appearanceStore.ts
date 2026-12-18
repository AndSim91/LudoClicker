import { useGameSelector } from "../../game/GameStateContext";

export function useAppearancePurchases() {
  return useGameSelector(state => state.appearancePurchases, undefined, Object.is, () => undefined);
}
