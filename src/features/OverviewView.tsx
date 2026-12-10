import { useRef, useState } from "react";
import { isAnnualPlanningUnlocked } from "../game/annualReport";
import type { AppView } from "../components/outlook-shell/AppRail";
import { Icon } from "../components/common/Icon";
import { GAME_CONFIG } from "../game/config";
import { useGameStateSlices } from "../game/GameStateContext";
import type { GameSaveStatus } from "../game/saveStatus";
import type { GameState } from "../game/types";
import { CrashReportPanel } from "./settings/CrashReportPanel";
import { ResetGameDialog } from "./settings/ResetGameDialog";
import { SaveStatusPanel } from "./settings/SaveStatusPanel";

type OverviewViewName = Extract<AppView, "settings">;

const titles: Record<OverviewViewName, [string, string]> = {
  settings: ["Impostazioni", "Profilo, preferenze e gestione della partita"],
};

interface OverviewViewProps {
  view: OverviewViewName;
  state?: GameState;
  onExport: () => void;
  onImport: (raw: string) => boolean;
  onReset: () => void;
  onForceUpdate: () => void;
  saveStatus: GameSaveStatus;
  onSaveNow: () => void;
  onUpdateProfileName: (displayName: string) => void;
  darkMode: boolean;
  onDarkModeChange: (enabled: boolean) => void;
  reduceMotion: boolean;
  onReduceMotionChange: (enabled: boolean) => void;
  /** Pianificazione delle Onde a fine anno: shown once it is unlocked (no spoilers). */
  onAnnualPlanningChange?: (enabled: boolean) => void;
}

export function OverviewView({
  view,
  state: stateOverride,
  onExport,
  onImport,
  onReset,
  onForceUpdate,
  saveStatus,
  onSaveNow,
  onUpdateProfileName,
  darkMode,
  onDarkModeChange,
  reduceMotion,
  onReduceMotionChange,
  onAnnualPlanningChange,
}: OverviewViewProps) {
  const state = useGameStateSlices(["annual", "network", "profile", "tournaments", "version"], stateOverride);
  const showAnnualPlanning = onAnnualPlanningChange && isAnnualPlanningUnlocked(state);
  const [title, subtitle] = titles[view];
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importStatus, setImportStatus] = useState("");
  const importInputRef = useRef<HTMLInputElement>(null);
  const [showResetDialog, setShowResetDialog] = useState(false);

  const importSave = async () => {
    if (!importFile) return;

    let raw: string;
    try {
      raw = await importFile.text();
    } catch {
      setImportStatus("Impossibile leggere il file selezionato.");
      return;
    }

    const success = onImport(raw);
    setImportStatus(success ? "Salvataggio importato correttamente." : "Il file non contiene un salvataggio valido.");
    if (success) {
      setImportFile(null);
      if (importInputRef.current) importInputRef.current.value = "";
    }
  };

  const reset = () => {
    setShowResetDialog(false);
    onReset();
  };

  return (
    <main className="overview-view settings-view">
      <header><Icon name="settings" /><div><h1>{title}</h1><p>{subtitle}</p></div></header>

      <div className="settings-layout">
        <SaveStatusPanel status={saveStatus} onSaveNow={onSaveNow} />

        <div className="settings-columns">
          <div className="settings-column">
            <section className="settings-section" aria-labelledby="settings-profile-title">
              <h2 id="settings-profile-title">Profilo</h2>
              <form
                className="settings-profile-row"
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  const displayName = String(form.get("displayName") ?? "").trim();
                  if (displayName) onUpdateProfileName(displayName);
                }}
              >
                <div><label htmlFor="settings-display-name">Nome e cognome</label><small id="settings-display-name-help">Firma usata nelle bozze e nelle nuove campagne.</small></div>
                <input id="settings-display-name" name="displayName" aria-describedby="settings-display-name-help" required maxLength={GAME_CONFIG.profileNameMaxLength} defaultValue={state.profile.displayName} />
                <button type="submit">Aggiorna nome</button>
              </form>
            </section>

            <section className="settings-section" aria-labelledby="settings-appearance-title">
              <h2 id="settings-appearance-title">Aspetto</h2>
              <label className="settings-toggle-row"><span><strong>Tema scuro · Modalità Onde</strong><small>La veste di gioco dell'Ordine delle Onde. Premi F9 per passare subito alla vista chiara da ufficio e tornare indietro.</small></span><input type="checkbox" checked={darkMode} onChange={(event) => onDarkModeChange(event.target.checked)} /></label>
              <label className="settings-toggle-row"><span><strong>Riduci animazioni</strong><small>Disattiva transizioni, barre animate e cursore lampeggiante.</small></span><input type="checkbox" checked={reduceMotion} onChange={(event) => onReduceMotionChange(event.target.checked)} /></label>
            </section>

            {showAnnualPlanning ? (
              <section className="settings-section" aria-labelledby="settings-game-title">
                <h2 id="settings-game-title">Partita</h2>
                <label className="settings-toggle-row"><span><strong>Pianificazione delle Onde</strong><small>A inizio luglio il gioco si ferma su pagella e piano dell'anno nuovo. Spenta, l'anno scorre senza pause: la pagella resta nel Report annuale.</small></span><input type="checkbox" checked={state.annual?.planningDisabled !== true} onChange={(event) => onAnnualPlanningChange(event.target.checked)} /></label>
              </section>
            ) : null}
          </div>

          <div className="settings-column">
            <section className="settings-section" aria-labelledby="settings-data-title">
              <h2 id="settings-data-title">Dati della partita</h2>
              <div className="settings-data-row"><span><strong>Versione salvataggio</strong><small>Formato locale attualmente in uso.</small></span><b>{state.version}</b></div>
              <div className="settings-data-row"><span><strong>Esporta salvataggio</strong><small>Scarica una copia di sicurezza in formato JSON.</small></span><button type="button" className="secondary" onClick={onExport}>Esporta salvataggio</button></div>
              <details className="settings-import-row">
                <summary><span><strong>Importa salvataggio</strong><small>Ripristina una copia esportata in precedenza.</small></span><Icon name="chevron" /></summary>
                <div className="settings-import-content">
                  <label className="import-field"><span>File JSON</span><input ref={importInputRef} type="file" accept=".json,application/json" onChange={(event) => { setImportFile(event.target.files?.[0] ?? null); setImportStatus(""); }} /></label>
                  <button type="button" className="secondary" disabled={!importFile} onClick={importSave}>Importa salvataggio</button>
                  {importStatus ? <p role="status" className="settings-status">{importStatus}</p> : null}
                </div>
              </details>
              <div className="settings-data-row is-danger"><span><strong>Azzera partita</strong><small>Cancella tutti i progressi e ricomincia da zero.</small></span><button type="button" className="danger-link" onClick={() => setShowResetDialog(true)}>Azzera partita</button></div>
              {showResetDialog ? (
                <ResetGameDialog onClose={() => setShowResetDialog(false)} onConfirm={reset} />
              ) : null}
            </section>

            <section className="settings-section settings-update-section" aria-labelledby="settings-update-title">
              <h2 id="settings-update-title">Aggiornamenti</h2>
              <div className="settings-update-row">
                <p>Salva la partita e ricarica l'ultima versione disponibile di LudoClicker.</p>
                <button type="button" onClick={onForceUpdate}>Controlla aggiornamenti</button>
              </div>
            </section>

            <CrashReportPanel />
          </div>
        </div>

      </div>
    </main>
  );
}
