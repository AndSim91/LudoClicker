import type { YearDigestCounts } from "../../game/types";
import { SCHOOL_STORY } from "../../content/tutorialScenes";
import { usePhone } from "../../shared/usePhone";
import type { MailItem } from "./gymMail";
import { SenderAvatar } from "./SenderAvatar";
import { DIGEST_LABELS } from "../../game/yearDigest";
import { formatDateTime } from "../../shared/formatters";
import { Icon } from "../common/Icon";

function YearDigest({ counts }: { counts: YearDigestCounts }) {
  return (
    <>
      <dl className="year-digest">
        {(Object.keys(DIGEST_LABELS) as (keyof typeof DIGEST_LABELS)[]).map((key) => (
          <div key={key}>
            <dt>{DIGEST_LABELS[key]}</dt>
            <dd>{key === "members" && counts[key] > 0 ? "+" : ""}{counts[key].toLocaleString("it-IT")}</dd>
            {key === "narrative" && counts.lastNarrative ? <small>ultimo: «{counts.lastNarrative}»</small> : null}
          </div>
        ))}
      </dl>
      <p>Si aggiorna da solo ogni mese, così le novità di tutti i giorni non ti riempiono la Posta. A fine anno passa in Altra.</p>
    </>
  );
}

export function MessageDetail({ message, schoolName = "Ordine delle Onde", onOpenArea }: {
  message: MailItem;
  schoolName?: string;
  onOpenArea?: (area: "contacts" | "upgrades" | "events" | "tournaments") => void;
}) {
  const phone = usePhone();
  const preview = phone ? message.preview.replace("nella barra a sinistra", "nel menu in basso") : message.preview;
  const isWelcome = message.subject === "Benvenuto! Inizia da qui";
  return (
    <main className="message-detail">
      <div className="detail-toolbar"><button type="button" disabled>Rispondi</button><button type="button" disabled>Inoltra</button><button type="button" disabled><Icon name="archive" /> Archivia</button></div>
      <div className="detail-heading">
        <div className="sender-avatar" aria-hidden="true"><SenderAvatar message={message} /></div>
        <div>
          <h1>{message.subject}{(message.stackCount ?? 1) > 1 ? ` (${message.stackCount})` : ""}</h1>
          <strong>{message.sender}</strong>
          <span>A: {schoolName}</span>
        </div>
        {message.receivedAt !== undefined && <time>{formatDateTime(message.receivedAt)}</time>}
      </div>
      <article>
        {message.digest ? <YearDigest counts={message.digest} /> : <p>{preview}</p>}
        {isWelcome && (phone ? <>
          <p>Apri Scrivi e tocca il testo della bozza, anche con più dita. I primi tre inviti aprono gli Eventi.</p>
          <h2>Chi siamo</h2>
          {SCHOOL_STORY.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </> : <>
          <p>Per scrivere non devi cercare i tasti giusti: qualunque pressione valida rivela il carattere successivo del messaggio già preparato.</p>
          <p>Seleziona la bozza nell'elenco e inizia a digitare.</p>
        </>)}
        {phone && onOpenArea && message.subject === "Si esce dalla palestra" &&
          <div className="phone-mail-actions">
            <button type="button" onClick={() => onOpenArea("events")}>Apri Eventi</button>
          </div>}
        {phone && onOpenArea && message.subject === "Si apre la stagione dei tornei" &&
          <div className="phone-mail-actions">
            <button type="button" onClick={() => onOpenArea("tournaments")}>Apri Tornei</button>
          </div>}
        {phone && onOpenArea && message.subject === "Habemus inscriptum!" &&
          <div className="phone-mail-actions">
            <button type="button" onClick={() => onOpenArea("contacts")}>Apri Scuola</button>
            <button type="button" onClick={() => onOpenArea("upgrades")}>Apri Upgrade</button>
          </div>}
      </article>
    </main>
  );
}
