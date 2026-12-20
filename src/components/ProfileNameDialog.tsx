import { usePhone } from "../shared/usePhone";
import { useState, type FormEvent } from "react";
import { GAME_CONFIG } from "../game/config";
import { useOutlookTheme } from "../shared/useOutlookTheme";
import { OndeSea } from "./OndeSea";

export function ProfileNameDialog({ onSubmit }: { onSubmit: (displayName: string) => void }) {
  const [displayName, setDisplayName] = useState("");
  const isOutlook = useOutlookTheme();
  const phone = usePhone();
  const normalizedName = displayName.trim();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (normalizedName) onSubmit(normalizedName);
  };

  return (
    <main className="profile-gate">
      <OndeSea />
      {phone && !isOutlook && <img className="phone-brand" alt="LudoClicker · Ordine delle Onde" src="/assets/ludoclicker-logo.png" />}
      <section
        className="profile-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
        aria-describedby="profile-dialog-description"
      >
        <span className="profile-eyebrow">LudoSport Genova</span>
        <h1 id="profile-dialog-title">Come ti chiami?</h1>
        <p id="profile-dialog-description">
          {phone ? "Sei il nuovo Preside! Userai questo nome per firmare gli inviti dell’Ordine delle Onde. Puoi cambiarlo nelle Impostazioni." : <>
            Da oggi la scuola ha un nuovo Preside! Qualcuno dovrà pur firmare le email dell&apos;Ordine delle Onde!
            Il nome si può cambiare in ogni momento dalle Impostazioni.
          </>}
        </p>
        <form onSubmit={submit}>
          <input
            id="profile-display-name"
            aria-labelledby="profile-dialog-title"
            name="displayName"
            type="text"
            autoComplete="name"
            autoFocus={!phone}
            enterKeyHint={phone ? "done" : undefined}
            maxLength={GAME_CONFIG.profileNameMaxLength}
            placeholder="es. Ander"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
          {!normalizedName ? (
            <small className="profile-name-hint">Scrivi il tuo nome per iniziare.</small>
          ) : null}
          <button type="submit" disabled={!normalizedName}>Inizia</button>
        </form>
      </section>
      <p className="profile-mode-hint">
        <kbd>F9</kbd>
        {isOutlook ? "in qualsiasi momento per la Modalità Onde" : "in qualsiasi momento per la Modalità Outlook, da ufficio"}
      </p>
    </main>
  );
}
