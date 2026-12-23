import { memo, useContext, useState, type ReactNode } from "react";
import { GameStateContext, useGameSelector } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";
import { useOnScreen } from "./useOnScreen";

const readState = (state: GameState) => state;
const live = () => null;
const keepSnapshot = () => true;

// Lascia montati filtri, selezioni e altezza di scorrimento. Quando il pannello
// è lontano, ferma sia le prop del genitore sia gli aggiornamenti dello store.
const PanelContents = memo(function PanelContents({ active, children }: {
  active: boolean;
  children: ReactNode;
}) {
  const inherited = useContext(GameStateContext);
  const snapshot = useGameSelector(active ? live : readState, undefined, keepSnapshot, live);
  return <GameStateContext value={snapshot ?? inherited}>{children}</GameStateContext>;
}, (previous, next) => !previous.active && !next.active);

export function SchoolPanel({ as: Tag, className, children, defer = false }: {
  as: "section" | "div";
  className: string;
  children: ReactNode;
  defer?: boolean;
}) {
  const [ref, nearby, , ready] = useOnScreen(defer ? 320 : 140, 0, "vertical", defer);
  const [focused, setFocused] = useState(false);
  return (
    <Tag className={className} ref={ref} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
      {ready && <PanelContents active={nearby || focused}>{children}</PanelContents>}
    </Tag>
  );
}
