import { useRef, useState, type ChangeEvent } from "react";
import { importGame } from "../../game/save";
import type { GameState } from "../../game/types";
import { GameDataDialog } from "./GameDataDialog";

type ImportStatus =
  | { phase: "checking" }
  | { phase: "ready"; fileName: string; game: GameState }
  | { phase: "error"; message: string }
  | { phase: "success" };

function importDescription(status: ImportStatus | null) {
  if (status?.phase === "error") return status.message;
  if (status?.phase === "checking") return "Controllo del salvataggio in corso…";
  if (status?.phase === "success") return "Salvataggio importato correttamente.";
  return "Ripristina una copia esportata in precedenza.";
}

export function SaveTransferRows({
  onExport,
  onImport,
}: {
  onExport: () => void;
  onImport: (state: GameState) => boolean;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<ImportStatus | null>(null);

  const checkFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    event.currentTarget.value = "";
    setStatus({ phase: "checking" });

    let raw: string;
    try {
      raw = await file.text();
    } catch {
      setStatus({ phase: "error", message: "Impossibile leggere il file selezionato." });
      return;
    }

    const game = importGame(raw);
    setStatus(
      game
        ? { phase: "ready", fileName: file.name, game }
        : { phase: "error", message: "Il file non contiene un salvataggio valido." },
    );
  };

  const confirmImport = () => {
    if (status?.phase !== "ready") return;
    setStatus(
      onImport(status.game)
        ? { phase: "success" }
        : { phase: "error", message: "Salvataggio locale non riuscito. La partita è rimasta invariata." },
    );
  };

  return (
    <div className="settings-save-actions">
      <div className="settings-data-row">
        <span>
          <strong>Esporta salvataggio</strong>
          <small>Scarica una copia di sicurezza in formato JSON.</small>
        </span>
        <button type="button" className="secondary" onClick={onExport}>Esporta salvataggio</button>
      </div>
      <div className="settings-data-row">
        <span>
          <strong>Importa salvataggio</strong>
          <small role="status" data-phase={status?.phase}>
            {importDescription(status)}
          </small>
        </span>
        <button
          type="button"
          className="secondary"
          aria-haspopup="dialog"
          aria-disabled={status?.phase === "checking"}
          onClick={() => {
            if (status?.phase !== "checking") fileInput.current?.click();
          }}
        >
          Importa salvataggio
        </button>
        <input
          hidden
          ref={fileInput}
          type="file"
          aria-label="File JSON"
          accept=".json,application/json"
          onChange={checkFile}
        />
      </div>
      {status?.phase === "ready" && (
        <GameDataDialog
          title="Importare il salvataggio?"
          confirmLabel="Conferma importazione"
          warning="La partita importata sostituirà quella attuale."
          onClose={() => setStatus(null)}
          onConfirm={confirmImport}
        >
          Il file <strong><bdi>{status.fileName}</bdi></strong> contiene un salvataggio valido
          {status.game.profile.displayName && <> di <strong>{status.game.profile.displayName}</strong></>}.
        </GameDataDialog>
      )}
    </div>
  );
}
