import { useState } from "react";
import { Pencil } from "lucide-react";
import { MEMBER_FAVORITE_LIMIT as LIMIT } from "../../game/memberPreferences";
import type { Contact } from "../../game/types";
import { MemberDialog } from "./MemberDialog";
import { AppearanceShopButton } from "./AppearanceShop";
import "../../styles/member-favorites.css";

export function FavoriteControls({ count, filtered, editing, onFilter, onEdit }: {
  count: number;
  filtered: boolean;
  editing: boolean;
  onFilter: () => void;
  onEdit?: () => void;
}) {
  return (
    <div className="member-favorites" role="group" aria-label="Preferiti">
      <button type="button" className="list-filter-favorites" aria-pressed={filtered} onClick={onFilter}>
        <span aria-hidden="true">★</span> Preferiti <b aria-live="polite">{count} / {LIMIT}</b>
      </button>
      {onEdit && (
        <button type="button" className="list-filter-favorites" aria-expanded={editing}
          aria-controls={editing ? "favorite-editor" : undefined} disabled={!count}
          title={!count ? "Aggiungi una stella per personalizzare un atleta" : undefined} onClick={onEdit}>
          <Pencil size={14} aria-hidden="true" /> Personalizza
        </button>
      )}
      {!editing && <AppearanceShopButton />}
    </div>
  );
}

export function FavoriteLimitNotice({ count }: { count: number }) {
  if (count < LIMIT) return null;
  return (
    <div className="member-favorite-notice" role="status" id="favorite-limit">
      {count === LIMIT
        ? `Hai raggiunto il limite di ${LIMIT} preferiti. Togli una stella per liberare un posto.`
        : `Hai ${count} preferiti. Le tue stelle sono al sicuro. Per aggiungerne altre devi scendere sotto ${LIMIT}.`}
    </div>
  );
}

export function FavoriteStar({ contact, count, onToggle }: {
  contact: Contact;
  count: number;
  onToggle: (id: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const name = `${contact.firstName} ${contact.lastName}`;
  const blocked = !contact.favorite && count >= LIMIT;
  return (
    <>
      <button type="button" className={`member-favorite${contact.favorite ? " is-favorite" : ""}`}
        aria-label={contact.favorite ? `Rimuovi ${name} dai preferiti` : `Aggiungi ${name} ai preferiti`}
        aria-pressed={contact.favorite === true}
        aria-describedby={blocked ? "favorite-limit" : undefined}
        title={blocked ? `Limite di ${LIMIT} preferiti raggiunto` : contact.favorite ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}
        disabled={blocked}
        onClick={() => contact.favorite ? setConfirming(true) : onToggle(contact.id)}>
        <span aria-hidden="true">{contact.favorite ? "★" : "☆"}</span>
      </button>
      {confirming && contact.favorite && (
        <MemberDialog title="favorite-removal-title" alertDescription="favorite-removal-message" onClose={() => setConfirming(false)}>
          <div className="member-favorite-confirm">
            <h2 id="favorite-removal-title">Rimuovere {name} dai preferiti?</h2>
            <p id="favorite-removal-message">
              {contact.appearance
                ? "L’atleta tornerà all’aspetto originale e perderà la protezione dei preferiti."
                : "L’atleta perderà la protezione dei preferiti."}
              {count <= LIMIT && " Si libererà un posto."}
            </p>
            <div>
              <button type="button" onClick={() => setConfirming(false)}>Annulla</button>
              <button type="button" onClick={() => {
                setConfirming(false);
                onToggle(contact.id);
              }}>Rimuovi dai preferiti</button>
            </div>
          </div>
        </MemberDialog>
      )}
    </>
  );
}
