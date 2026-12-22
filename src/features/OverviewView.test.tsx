import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../game/engine";
import { CrashReporter } from "../game/crashReporting";
import { exportGame } from "../game/save";
import { OverviewView } from "./OverviewView";

afterEach(() => cleanup());

describe("OverviewView settings", () => {
  const callbacks = {
    onExport: vi.fn(),
    onImport: vi.fn(() => true),
    onReset: vi.fn(),
    onForceUpdate: vi.fn(),
    saveStatus: {
      phase: "saved" as const,
      lastSavedAt: 1_000,
      nextAutoSaveAt: 61_000,
      error: null,
    },
    onSaveNow: vi.fn(),
    onUpdateProfileName: vi.fn(),
    darkMode: false,
    onDarkModeChange: vi.fn(),
    reduceMotion: false,
    onReduceMotionChange: vi.fn(),
    adaptiveGraphics: true,
    onAdaptiveGraphicsChange: vi.fn(),
    showFps: false,
    onShowFpsChange: vi.fn(),
  };

  it("opens a confirmation dialog before resetting", () => {
    render(<OverviewView view="settings" state={createInitialState(1_000)} {...callbacks} />);

    fireEvent.click(screen.getByRole("button", { name: "Azzera partita" }));
    expect(callbacks.onReset).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog", { name: "Azzera la partita?" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Annulla" }));
    expect(callbacks.onReset).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog", { name: "Azzera la partita?" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Azzera partita" }));
    fireEvent.click(screen.getByRole("button", { name: "Azzera definitivamente" }));
    expect(callbacks.onReset).toHaveBeenCalledOnce();
  });

  it("checks the selected file immediately and replaces the game only after confirmation", async () => {
    const onImport = vi.fn(() => true);
    const { rerender } = render(
      <OverviewView view="settings" state={createInitialState(1_000, "Andrea")} {...callbacks} onImport={onImport} />,
    );

    const input = screen.getByLabelText("File JSON");
    const openPicker = vi.spyOn(input, "click");
    const replacement = createInitialState(1_000, "Giulia Bianchi");
    const raw = exportGame(replacement);
    const file = new File([raw], "salvataggio.json", { type: "application/json" });
    const importButton = screen.getByRole("button", { name: "Importa salvataggio" });

    expect(input).toHaveAttribute("accept", ".json,application/json");
    expect(input).not.toBeVisible();
    importButton.focus();
    fireEvent.click(importButton);
    expect(openPicker).toHaveBeenCalledOnce();
    fireEvent.change(input, { target: { files: [file] } });

    const dialog = await screen.findByRole("alertdialog", { name: "Importare il salvataggio?" });
    expect(dialog).toHaveTextContent("salvataggio.json");
    expect(dialog).toHaveTextContent("Giulia Bianchi");
    fireEvent.click(screen.getByRole("button", { name: "Annulla" }));
    expect(onImport).not.toHaveBeenCalled();
    expect(importButton).toHaveFocus();

    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(await screen.findByRole("button", { name: "Conferma importazione" }));
    expect(onImport).toHaveBeenCalledOnce();
    expect(onImport).toHaveBeenCalledWith(expect.objectContaining({
      profile: expect.objectContaining({ displayName: "Giulia Bianchi" }),
    }));
    expect(screen.getByText("Salvataggio importato correttamente.")).toBeInTheDocument();
    expect(importButton).toBeEnabled();
    rerender(<OverviewView view="settings" state={replacement} {...callbacks} onImport={onImport} />);
    expect(screen.getByLabelText("Nome e cognome")).toHaveValue("Giulia Bianchi");
  });

  it("rejects invalid and unreadable files without offering to replace the game", async () => {
    render(<OverviewView view="settings" state={createInitialState(1_000)} {...callbacks} />);
    const input = screen.getByLabelText("File JSON");
    const invalid = new File(["{}"], "altro.json");
    fireEvent.change(input, { target: { files: [invalid] } });
    expect(await screen.findByText("Il file non contiene un salvataggio valido.")).toBeVisible();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    const unreadable = new File([], "errore.json");
    vi.spyOn(unreadable, "text").mockRejectedValue(new Error("read failed"));
    fireEvent.change(input, { target: { files: [unreadable] } });
    expect(await screen.findByText("Impossibile leggere il file selezionato.")).toBeVisible();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(callbacks.onImport).not.toHaveBeenCalled();
  });

  it("does not report success when the imported game cannot be saved", async () => {
    const state = createInitialState(1_000);
    render(<OverviewView view="settings" state={state} {...callbacks} onImport={() => false} />);
    const file = new File([exportGame(state)], "salvataggio.json");
    fireEvent.change(screen.getByLabelText("File JSON"), { target: { files: [file] } });
    fireEvent.click(await screen.findByRole("button", { name: "Conferma importazione" }));
    expect(screen.getByText(/Salvataggio locale non riuscito/)).toBeVisible();
  });

  it("updates the email signature name", () => {
    render(
      <OverviewView
        view="settings"
        state={createInitialState(1_000, "Andrea Ungaro")}
        {...callbacks}
      />,
    );

    fireEvent.change(screen.getByLabelText("Nome e cognome"), {
      target: { value: "Giulia Bianchi" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Aggiorna nome" }));

    expect(callbacks.onUpdateProfileName).toHaveBeenCalledWith("Giulia Bianchi");
  });

  it("toggles the dark theme preference", () => {
    render(<OverviewView view="settings" state={createInitialState(1_000)} {...callbacks} />);

    fireEvent.click(screen.getByRole("checkbox", { name: /Tema scuro/ }));

    expect(callbacks.onDarkModeChange).toHaveBeenCalledWith(true);
  });

  it("offers a forced game update", () => {
    render(<OverviewView view="settings" state={createInitialState(1_000)} {...callbacks} />);

    fireEvent.click(screen.getByRole("button", { name: "Controlla aggiornamenti" }));

    expect(callbacks.onForceUpdate).toHaveBeenCalledOnce();
  });

  it("shows a reliable save status and allows an immediate save", () => {
    render(<OverviewView view="settings" state={createInitialState(1_000)} {...callbacks} />);

    expect(screen.getByRole("heading", { name: "Partita salvata" })).toBeInTheDocument();
    expect(screen.getByText(/Salvataggio automatico ogni minuto/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Salva ora" }));

    expect(callbacks.onSaveNow).toHaveBeenCalledOnce();
  });

  it("makes a save failure explicit", () => {
    render(
      <OverviewView
        view="settings"
        state={createInitialState(1_000)}
        {...callbacks}
        saveStatus={{
          ...callbacks.saveStatus,
          phase: "error",
          error: {
            reason: "quota-exceeded",
            operation: "write-backup",
            errorName: "QuotaExceededError",
            errorMessage: "Quota exceeded",
            serializedLength: 512_000,
          },
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: "Salvataggio non riuscito" })).toBeInTheDocument();
    expect(screen.getByText(/Le modifiche restano in memoria/)).toBeInTheDocument();
    expect(screen.getByText(/spazio di archiviazione del browser/)).toBeInTheDocument();
    expect(screen.getByText("Dettagli tecnici per il bugfix")).toBeInTheDocument();
  });

  it("confirms that a rejected stored save was not overwritten", () => {
    render(
      <OverviewView
        view="settings"
        state={createInitialState(1_000)}
        {...callbacks}
        saveStatus={{
          ...callbacks.saveStatus,
          phase: "error",
          error: {
            reason: "stored-save-protected",
            operation: "protect-existing",
            errorName: "StoredSaveRejected",
            errorMessage: "Invalid migrated state",
            serializedLength: 512_000,
          },
        }}
      />,
    );

    expect(screen.getByText(/salvataggio esistente non ha superato il caricamento/))
      .toBeInTheDocument();
    expect(screen.getByText(/salvataggio originale è ancora nel browser/))
      .toBeInTheDocument();
  });

  it("labels an open session as detected on restart without claiming a crash", () => {
    const options = { storage: localStorage, heartbeatIntervalMs: 0 };
    const first = new CrashReporter(options);
    first.start();
    const second = new CrashReporter(options);
    second.start();
    render(<OverviewView view="settings" state={createInitialState(1_000)} {...callbacks} />);
    expect(screen.getByRole("heading", { name: /Chiusura della sessione precedente/ })).toBeVisible();
    expect(screen.getByText(/La causa è sconosciuta/)).toBeVisible();
    expect(screen.queryByText(/crash/i)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Elimina report" }));
    first.stop();
    second.stop();
  });

  it("shows diagnostics only while there is a crash report", () => {
    render(<OverviewView view="settings" state={createInitialState(1_000)} {...callbacks} />);
    expect(screen.queryByRole("heading", { name: "Diagnostica" })).not.toBeInTheDocument();

    const reporter = new CrashReporter({
      storage: localStorage,
      now: () => 1_000,
      createId: (() => {
        const ids = ["session-1", "report-1"];
        return () => ids.shift() ?? "generated-id";
      })(),
      heartbeatIntervalMs: 0,
    });
    reporter.start();
    reporter.updateView("events");
    act(() => {
      reporter.recordError("javascript-error", new Error("runtime boom"));
    });
    reporter.stop();

    expect(screen.getByRole("heading", { name: "Diagnostica" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Errore JavaScript non gestito" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Scarica report" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Elimina report" }));
    expect(screen.queryByRole("heading", { name: "Diagnostica" })).not.toBeInTheDocument();
  });
});
