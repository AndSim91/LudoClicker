import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { exportTrailer } from "./exportTrailer";
import "./adminTrailer.css";

const filename = "LudoClicker-trailer-9x16-45s.mp4";

export function AdminTrailer() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const active = useRef<AbortController | null>(null);

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => () => { if (link) URL.revokeObjectURL(link); }, [link]);

  async function generate() {
    if (active.current) return;
    const request = new AbortController();
    active.current = request;
    setLink("");
    setBusy(true);
    setStatus("Preparazione del video…");
    try {
      const file = await exportTrailer(request.signal, setStatus);
      if (request.signal.aborted) return;
      const url = URL.createObjectURL(file);
      setLink(url);
      const download = document.createElement("a");
      download.href = url;
      download.download = filename;
      download.click();
      setStatus("MP4 pronto.");
    } catch {
      if (!request.signal.aborted) {
        request.abort();
        setStatus("Esportazione non riuscita. Riprova tra poco.");
      }
    } finally {
      active.current = null;
      setBusy(false);
    }
  }

  return (
    <section className="admin-gameplay-tools admin-trailer" aria-labelledby="admin-trailer-title">
      <div className="admin-resource-heading">
        <span>Video</span>
        <h2 id="admin-trailer-title">Trailer di gioco</h2>
      </div>
      <div className="admin-gameplay-action">
        <div>
          <strong>MP4 verticale · 1080 × 1920 · 45 s</strong>
          <p role="status">
            {status || "Usa le scene di questa versione del gioco. La partita resta invariata."}
            {link && <> <a href={link} download={filename}>Scarica di nuovo</a></>}
          </p>
        </div>
        <button type="button" disabled={busy} onClick={generate}>
          <Download size={16} aria-hidden="true" />
          {busy ? "Esportazione…" : "Genera ed esporta il trailer"}
        </button>
      </div>
    </section>
  );
}
