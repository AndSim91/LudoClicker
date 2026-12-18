import type { GameState } from "../../game/types";
import { getContactsById, getCollaboratorsByContactId } from "../../game/runtimeIndexes";
import { POSES } from "../people/athletePoses";
import { TEAM_SIZE } from "../../game/cthulhuRitual";
import { NOVICE } from "../people/athleteMotion";
import { memberProfile } from "../people/memberProfile";
import { TEAM_COLORS } from "./cthulhuPresentation";

const standing = POSES.walkForward(1, () => ({ x: 0, y: 0, size: 1 }), 3, 1, 7);

/** Stesso ordine del molo, dal centro verso i lati. Non assegnare mai un
 * omonimo a una replica storica priva di identificativi. */
export function cthulhuLineup(state: Pick<GameState, "contacts" | "collaborators" | "appearancePurchases">, ids?: readonly string[]) {
  const contacts = getContactsById(state.contacts);
  const staff = getCollaboratorsByContactId(state.collaborators);
  return Array.from({ length: TEAM_SIZE }, (_, i) => {
    const id = ids?.[i];
    const contact = id ? contacts.get(id) : undefined;
    const profile = contact ? memberProfile(contact, staff.get(contact.id) ?? contact, "presentation", state.appearancePurchases)
      : { ...NOVICE, id: "replica-" + i, saber: TEAM_COLORS[i] };
    const side = i % 2 ? 1 : -1;
    const offset = Math.floor(i / 2) + .5;
    const guard = POSES.presentWeapon(standing, profile, 1);
    const name = contact ? `${contact.firstName} ${contact.lastName}` : "Ordine";
    return { known: !!contact, name, profile, guard, side, x: side * offset * 86, y: 440 + offset * 12, scale: 1.15 };
  });
}
export type CthulhuLineup = ReturnType<typeof cthulhuLineup>;
