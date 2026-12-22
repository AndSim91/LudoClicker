import { usePhone } from "../shared/usePhone";
import { usePhoneBack } from "../shared/usePhoneBack";
import { OfflineGame } from "./settings/OfflineGame";
import { useState } from "react";
import { OutlookMusicSetting } from "./jukebox/MusicProvider";
import { isAnnualPlanningUnlocked } from "../game/annualReport";
import type { AppView } from "../components/outlook-shell/AppRail";
import { Icon } from "../components/common/Icon";
import { GAME_CONFIG } from "../game/config";
import { useGameStateSlices } from "../game/GameStateContext";
import type { GameSaveStatus } from "../game/saveStatus";
import type { GameState } from "../game/types";
import { CrashReportPanel } from "./settings/CrashReportPanel";
import { GameDataDialog } from "./settings/GameDataDialog";
import { SaveStatusPanel } from "./settings/SaveStatusPanel";
import { SaveTransferRows } from "./settings/SaveTransferRows";
import { InvitationPractice } from "./tutorial/InvitationPractice";

type OverviewViewName = Extract<AppView, "settings">;

const titles: Record<OverviewViewName, [string, string]> = {
  settings: ["Impostazioni", "Profilo, preferenze e gestione della partita"],
};

interface OverviewViewProps {
  view: OverviewViewName;
  state?: GameState;
  onExport: () => void;
  onImport: (state: GameState) => boolean;
  onReset: () => void;
  onForceUpdate: () => void;
  saveStatus: GameSaveStatus;
  onSaveNow: () => void;
  onUpdateProfileName: (displayName: string) => void;
  darkMode: boolean;
  onDarkModeChange: (enabled: boolean) => void;
  reduceMotion: boolean;
  onReduceMotionChange: (enabled: boolean) => void;
  adaptiveGraphics: boolean;
  onAdaptiveGraphicsChange: (enabled: boolean) => void;
  showFps: boolean;
  onShowFpsChange: (enabled: boolean) => void;
  /** Pianificazione delle Onde a fine anno: shown once it is unlocked (no spoilers). */
  onAnnualPlanningChange?: (enabled: boolean) => void;
  onPracticeRunningChange?: (running: boolean) => void;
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
  adaptiveGraphics,
  onAdaptiveGraphicsChange,
  showFps,
  onShowFpsChange,
  onAnnualPlanningChange,
  onPracticeRunningChange,
}: OverviewViewProps) {
  const state = useGameStateSlices(["annual", "network", "profile", "tournaments", "version"], stateOverride);
  const showAnnualPlanning = onAnnualPlanningChange && isAnnualPlanningUnlocked(state);
  const [title, subtitle] = titles[view];
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [practicing, setPracticing] = useState(false);
  const phone = usePhone();
  usePhoneBack(practicing, () => setPracticing(false));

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
                <input
                  key={state.profile.displayName}
                  id="settings-display-name"
                  name="displayName"
                  aria-describedby="settings-display-name-help"
                  required
                  maxLength={GAME_CONFIG.profileNameMaxLength}
                  defaultValue={state.profile.displayName}
                />
                <button type="submit">Aggiorna nome</button>
              </form>
            </section>

            <section className="settings-section" aria-labelledby="settings-appearance-title">
              <h2 id="settings-appearance-title">Aspetto</h2>
              <label className="settings-toggle-row"><span><strong>Tema scuro · Modalità Onde</strong><small>La veste di gioco dell'Ordine delle Onde.<span className="keyboard-hint"> Premi F9 per passare subito alla vista chiara da ufficio e tornare indietro.</span></small></span><input type="checkbox" checked={darkMode} onChange={(event) => onDarkModeChange(event.target.checked)} /></label>
              <label className="settings-toggle-row"><span><strong>Riduci animazioni</strong><small>Disattiva transizioni, barre animate e cursore lampeggiante.</small></span><input type="checkbox" checked={reduceMotion} onChange={(event) => onReduceMotionChange(event.target.checked)} /></label>
              <label className="settings-toggle-row">
                <span><strong>Qualità grafica automatica</strong><small>Regola gli effetti su cinque livelli per ogni schermata. Punta a 60 FPS e mantiene i dettagli anche a 30 FPS stabili.</small></span>
                <input type="checkbox" checked={adaptiveGraphics} onChange={(event) => onAdaptiveGraphicsChange(event.target.checked)} />
              </label>
              <label className="settings-toggle-row">
                <span><strong>Mostra FPS</strong><small>Mostra i fotogrammi al secondo stimati e il livello scelto dalla qualità automatica.</small></span>
                <input type="checkbox" checked={showFps} onChange={(event) => onShowFpsChange(event.target.checked)} />
              </label>
              <OutlookMusicSetting />
            </section>

            {phone && <OfflineGame />}
            <section className="settings-section" aria-labelledby="settings-game-title">
              <h2 id="settings-game-title">Partita</h2>
              <div className="settings-data-row">
                <span><strong>Il primo invito</strong><small>Ripeti il tutorial con una bozza di prova. La partita resta in pausa.</small></span>
                <button type="button" onClick={() => setPracticing(true)}>Rivedi il tutorial</button>
              </div>
              {practicing && (
                <InvitationPractice displayName={state.profile.displayName} onRunningChange={onPracticeRunningChange}
                  onClose={() => setPracticing(false)} />
              )}
              {showAnnualPlanning && (
                <label className="settings-toggle-row"><span><strong>Pianificazione delle Onde</strong><small>A inizio luglio il gioco si ferma su pagella e piano dell'anno nuovo. Spenta, l'anno scorre senza pause: la pagella resta nel Report annuale.</small></span><input type="checkbox" checked={state.annual?.planningDisabled !== true} onChange={(event) => onAnnualPlanningChange(event.target.checked)} /></label>
              )}
            </section>
          </div>

          <div className="settings-column">
            <section className="settings-section" aria-labelledby="settings-data-title">
              <h2 id="settings-data-title">Dati della partita</h2>
              <div className="settings-data-row"><span><strong>Versione salvataggio</strong><small>Formato locale attualmente in uso.</small></span><b>{state.version}</b></div>
              <SaveTransferRows onExport={onExport} onImport={onImport} />
              <div className="settings-data-row is-danger"><span><strong>Azzera partita</strong><small>Cancella tutti i progressi e ricomincia da zero.</small></span><button type="button" className="danger-link" onClick={() => setShowResetDialog(true)}>Azzera partita</button></div>
              {showResetDialog ? (
                <GameDataDialog
                  title="Azzera la partita?"
                  confirmLabel="Azzera definitivamente"
                  warning="L'azione non può essere annullata"
                  onClose={() => setShowResetDialog(false)}
                  onConfirm={reset}
                >
                  Questa azione cancella <strong>tutti i progressi</strong> della partita
                  e ricomincia da zero.
                </GameDataDialog>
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
