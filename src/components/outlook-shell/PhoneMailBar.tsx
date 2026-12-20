import type { MailFolder } from "./FolderPane";

export function PhoneMailBar({ folder, composing, unread, onCompose, onFolder, onContacts, onRead }: {
  folder: MailFolder;
  composing: boolean;
  unread: number;
  onCompose: () => void;
  onFolder: (folder: MailFolder) => void;
  onContacts: () => void;
  onRead?: () => void;
}) {
  return (
    <div className="command-bar phone-mail">
      <div className="phone-tabs" role="group" aria-label="Posta">
        <button type="button" aria-pressed={composing} onClick={onCompose}>Scrivi</button>
        <button type="button" aria-pressed={!composing && folder === "inbox"} onClick={() => onFolder("inbox")}>
          Arrivo{unread > 0 && <b>{unread > 99 ? "99+" : unread}</b>}
        </button>
        <button type="button" aria-pressed={folder === "sent"} onClick={() => onFolder("sent")}>Inviati</button>
        <button type="button" onClick={onContacts}>Contatti</button>
      </div>
      {onRead && unread > 0 && <button type="button" className="phone-read" onClick={onRead}>Segna tutti come letti</button>}
    </div>
  );
}
