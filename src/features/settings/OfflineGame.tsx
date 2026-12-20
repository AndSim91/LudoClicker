import { useEffect, useState } from "react";

const scope = "/mobile/";

async function prepareOffline() {
  const registration = await navigator.serviceWorker.register(scope + "worker.js", { scope });
  if (registration.active) return;
  const worker = registration.installing ?? registration.waiting;
  if (!worker) throw new Error("Installazione non disponibile");
  await new Promise<void>((resolve, reject) => {
    const check = () => {
      if (worker.state !== "activated" && worker.state !== "redundant") return;
      worker.removeEventListener("statechange", check);
      if (worker.state === "activated") resolve();
      else reject(new Error("Download incompleto"));
    };
    worker.addEventListener("statechange", check);
    check();
  });
}

export function OfflineGame() {
  const [phase, setPhase] = useState<"available" | "loading" | "ready" | "failed">("available");
  const supported = import.meta.env.PROD && "serviceWorker" in navigator && window.isSecureContext;
  useEffect(() => {
    if (!supported) return;
    let active = true;
    navigator.serviceWorker.getRegistration(scope).then(registration => {
      if (active && registration?.active && registration.scope === new URL(scope, location.href).href) setPhase("ready");
    }).catch(() => undefined);
    return () => { active = false; };
  }, [supported]);
  if (!supported) return null;
  const download = async () => {
    setPhase("loading");
    try {
      await prepareOffline();
      setPhase("ready");
    } catch {
      setPhase("failed");
    }
  };
  return (
    <section className="settings-section phone-offline" aria-labelledby="offline-title">
      <h2 id="offline-title">Gioca senza rete</h2>
      <p>Gioco e immagini occupano circa 20 MB. Musica e trailer richiedono la rete. Esporta la partita prima di cambiare browser o cancellare i dati.</p>
      {phase === "ready" ? (
        location.pathname === scope
          ? <p role="status">Pronto per giocare offline. Aggiungi questa pagina alla schermata Home dal menu del browser.</p>
          : <a href={scope}>Apri la versione offline</a>
      ) : (
        <button type="button" disabled={phase === "loading"} onClick={download}>
          {phase === "loading" ? "Download in corso…" : "Scarica per giocare offline"}
        </button>
      )}
      {phase === "failed" && <p role="alert">Download incompleto. Verifica la connessione e lo spazio disponibile, poi riprova.</p>}
    </section>
  );
}
