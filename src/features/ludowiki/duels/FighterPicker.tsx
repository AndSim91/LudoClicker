import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../../../components/common/Icon";
import { useGameState } from "../../../game/GameStateContext";
import { getCollaboratorsByContactId } from "../../../game/runtimeIndexes";
import type { GameState } from "../../../game/types";
import { getPresentedRarityLabel } from "../../../shared/rarityPresentation";
import type { BoutSide } from "../../arena/boutChoreography";
import { formatFormPath } from "../../people/peoplePresentation";
import { PRACTICE, schoolFighter, type DuelFighter } from "./duelFighter";

interface PickerProps {
  state?: GameState;
  side: BoutSide;
  otherId: string;
  onPick: (fighter: DuelFighter) => void;
  onClose: () => void;
}

export function FighterPicker({ state, side, otherId, onPick, onClose }: PickerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const current = useGameState(state);
  // Solo all'apertura del selettore, anche con migliaia di iscritti.
  const [roster] = useState(() => current.contacts.filter(c => c.status === "enrolled" && c.id !== otherId));
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const matches = useMemo(() => query
    ? roster.filter(c => `${c.firstName} ${c.lastName}`.toLowerCase().includes(query))
    : roster, [query, roster]);
  const staff = getCollaboratorsByContactId(current.collaborators);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal?.();
    return () => node.close?.();
  }, []);

  return (
    <dialog className="wiki-picker" ref={dialog} onCancel={onClose} aria-label="Scegli atleta">
      <div>
        <strong>Scegli atleta {side.toUpperCase()}</strong>
        <button type="button" aria-label="Chiudi" onClick={onClose}><Icon name="close" /></button>
      </div>
      <input type="search" aria-label="Cerca tra gli iscritti" placeholder="Cerca tra gli iscritti"
        value={search} onChange={event => setSearch(event.target.value)} />
      <button type="button" onClick={() => onPick(PRACTICE[side])}>{PRACTICE[side].name} · Atleta di prova</button>
      <small>La tua scuola {matches.length > 40 && "· Cerca per vedere altri nomi"}</small>
      <ul key={query}>
        {matches.slice(0, 40).map(contact => {
          const student = staff.get(contact.id) ?? contact;
          return (
            <li key={contact.id}>
              <button type="button" onClick={() => onPick(schoolFighter(contact, student, current.appearancePurchases ?? []))}>
                <span>{contact.firstName} {contact.lastName}
                  <small>{getPresentedRarityLabel(contact.rarity, !!contact.secretLegendaryId)} · {formatFormPath(student.forms)}</small>
                </span>
                {contact.favorite && <Icon name="star" />}
              </button>
            </li>
          );
        })}
        {!matches.length && <li>{query ? "Nessun risultato" : "Nessun altro iscritto disponibile"}</li>}
      </ul>
    </dialog>
  );
}
