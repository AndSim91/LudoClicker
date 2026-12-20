import { usePhone } from "../../shared/usePhone";
import { PhoneRail } from "./PhoneRail";
import { Icon } from "../common/Icon";
import { APP_RAIL_ITEMS, type AppView } from "./appRailItems";
import { isGameAreaUnlocked, type GameArea } from "../../game/progression";
import { useGameStateSlices } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";
import { isAdminMode } from "../../app/adminMode";

export type { AppView } from "./appRailItems";

const phoneDescriptions: Partial<Record<AppView, string>> = {
  tournaments: "Stagione e risultati",
  gadget: "Laboratorio e catalogo",
  network: "Scuole e Reputazione",
  ludowiki: "Manuale, scene e traguardi",
  settings: "Profilo e partita",
};

export function AppRail({
  view,
  highlight,
  state: stateOverride,
  onChange,
}: {
  view: AppView;
  highlight?: string;
  state?: GameState;
  onChange: (view: AppView) => void;
}) {
  const phone = usePhone();
  const state = useGameStateSlices(
    ["network", "legendaryCollaborators", "school", "shortGoal", "statistics", "unlocks", "achievements", "tournaments"],
    stateOverride,
  );
  const visibleItems = APP_RAIL_ITEMS.filter((item) => {
    // The LudoWiki opens to everyone with the first achievement (4.4).
    if (item.id === "ludowiki") return isAdminMode || state.achievements.length > 0;
    if (item.devOnly) return isAdminMode;
    return isGameAreaUnlocked(item.id as GameArea, state);
  });
  const renderItem = (item: (typeof visibleItems)[number], close?: () => void) => (
    <button
      key={item.id}
      type="button"
      className={view === item.id ? "rail-item active" : "rail-item"}
      aria-label={phone ? item.label : undefined}
      data-view={item.id}
      data-tutorial-region={item.tutorialRegion}
      data-tutorial-target={item.tutorialRegion ? "true" : undefined}
      onClick={() => { close?.(); onChange(item.id); }}
      aria-current={view === item.id ? "page" : undefined}
    >
      <Icon name={item.icon} />
      <span>{item.label}{phone && phoneDescriptions[item.id] && (
        <small aria-hidden="true">{phoneDescriptions[item.id]}</small>
      )}</span>
    </button>
  );
  return (
    <nav className="app-rail" aria-label="Applicazioni">
      {phone
        ? <PhoneRail items={visibleItems} view={view} highlight={highlight} renderItem={renderItem} />
        : visibleItems.map(item => renderItem(item))}
    </nav>
  );
}
