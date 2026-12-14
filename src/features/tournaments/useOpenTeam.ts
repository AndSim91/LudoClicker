import { useMemo } from "react";
import { getChallengers } from "../../game/openRoster";
import type { GameState } from "../../game/types";

export interface OpenTeamDraft {
  selectedIds: string[];
  onSelect: (ids: string[]) => void;
}

/** Keep only IDs in the draft. Recheck availability and preparation whenever the roster changes. */
export function useOpenTeam(
  { contacts, collaborators, upgrades, network }: GameState,
  { selectedIds, onSelect }: OpenTeamDraft,
  teamSize: number,
) {
  const athletes = useMemo(
    () => getChallengers({ contacts, collaborators, upgrades, network }),
    [contacts, collaborators, upgrades, network],
  );
  const byId = useMemo(() => new Map(athletes.map((person) => [person.id, person])), [athletes]);
  const team = selectedIds.flatMap((id) => byId.get(id) ?? []);
  const activeIds = team.map((person) => person.id);
  const toggle = (id: string) => {
    onSelect(activeIds.includes(id)
      ? activeIds.filter((current) => current !== id)
      : [...activeIds, id].slice(0, teamSize));
  };
  return { athletes, byId, team, activeIds, toggle };
}
