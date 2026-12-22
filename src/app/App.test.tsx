import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TUTORIAL_SCENES } from "../content/tutorialScenes";
import { createInitialState } from "../game/engine";
import { saveGame } from "../game/save";
import { APP_VERSION } from "../shared/appVersion";
import { App } from "./App";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("App profile and navigation", () => {
  it("asks for the name before showing the active draft", () => {
    render(<App />);

    expect(screen.getByRole("dialog", { name: "Come ti chiami?" })).toBeVisible();
    fireEvent.change(screen.getByRole("textbox", { name: "Come ti chiami?" }), {
      target: { value: "Andrea Ungaro" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Inizia" }));

    expect(screen.getByText("genova@ludosport.net")).toBeVisible();
    expect(screen.getByText(/Profilo: Andrea Ungaro/)).toBeVisible();
    expect(screen.getByRole("dialog", { name: "Il primo giorno da Preside" })).toHaveTextContent(
      "Ciao Andrea Ungaro e congratulazioni",
    );
  });

  it("shows the generated application version in the status bar", () => {
    saveGame(createInitialState(Date.now(), "Andrea Ungaro"));
    render(<App />);

    expect(screen.getByRole("contentinfo")).toHaveTextContent(`v${APP_VERSION}`);
  });

  it("resumes after the first tutorial even if resume was pressed during its forced pause", async () => {
    const initial = createInitialState(Date.now(), "Andrea Ungaro");
    saveGame({
      ...initial,
      player: { ...initial.player, writingPower: 10_000 },
    });
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Riprendi" }));
    fireEvent.click(screen.getByRole("button", { name: "Continua" }));
    fireEvent.click(screen.getByRole("button", { name: "Continua" }));
    fireEvent.click(screen.getByRole("button", { name: "Continua" }));

    expect(screen.getByText("Invia la tua prima mail")).toBeVisible();
    expect(screen.getByRole("button", { name: "Riprendi" })).toBeVisible();

    fireEvent.keyDown(window, { key: "a", code: "KeyA" });

    expect(screen.getAllByText("Invio in corso…").length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(screen.queryByText("Invia la tua prima mail")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Pausa" })).toBeVisible();
    });
    expect(screen.getByText("0/3")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Eventi" })).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText("Inviata la prima email!").length).toBeGreaterThan(0);
    });
  });

  it("guides the first unlocked Event through free flyering", async () => {
    const initial = createInitialState(Date.now(), "Andrea Ungaro");
    saveGame({
      ...initial,
      tutorial: {
        ...initial.tutorial,
        completedSceneIds: ["first-invitation"],
      },
      shortGoal: {
        definitionId: "book-trials",
        baseline: 0,
        target: 2,
        startedAt: Date.now(),
        completedCount: 1,
        isActive: true,
      },
    });
    render(<App />);

    expect(screen.getByText("Apri la pagina Eventi")).toBeVisible();
    expect(screen.getByRole("button", { name: "Pausa" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Eventi" }));

    expect(screen.getByRole("dialog", { name: "Eventi e attrezzatura" })).toBeVisible();
    expect(screen.getByText(/potrebbe anche danneggiarsi/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Riprendi" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Continua" }));

    expect(screen.getByText("Avvia il volantinaggio gratuito")).toBeVisible();
    expect(screen.getByRole("button", { name: "Pausa" })).toBeVisible();

    fireEvent.click(await screen.findByRole("button", { name: "Partecipa gratis" }));

    await waitFor(() => {
      expect(screen.queryByText("Avvia il volantinaggio gratuito")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /^Annulla · \d+:\d{2}$/ })).toBeVisible();
  });

  it("starts with only the applications useful during the first campaign", () => {
    saveGame(createInitialState(Date.now(), "Andrea Ungaro"));
    render(<App />);

    const navigation = screen.getByRole("navigation", { name: "Applicazioni" });
    expect(navigation.querySelectorAll("button")).toHaveLength(4);
    expect(within(navigation).getByRole("button", { name: "Posta" })).toHaveAttribute("aria-current", "page");
    expect(Array.from(navigation.querySelectorAll("button"), (button) => button.textContent)).toEqual([
      "Posta",
      "LudoWiki",
      "Impostazioni",
      "Admin",
    ]);
    expect(screen.queryByRole("button", { name: "Calendario" })).not.toBeInTheDocument();
  });

  it.each([true, false])("riprende la musica salvata senza richiedere un cambio pagina (Scuola sbloccata: %s)", async (unlocked) => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const initial = createInitialState(Date.now(), "Alex");
    initial.tutorial.skippedSceneIds = TUTORIAL_SCENES.map((scene) => scene.id);
    initial.school.fame = unlocked ? 6 : 0;
    initial.upgrades.jukebox = 1;
    const id = "vol-1:02-the-first-note";
    initial.music.purchased = [id];
    initial.music.session = {
      queue: { order: [id], known: [id], index: 0, playlist: "all", repeat: "off", shuffle: false },
      playing: true, elapsed: 24,
    };
    expect(saveGame(initial)).toBe(true);
    render(<App />);
    const nav = within(screen.getByRole("navigation", { name: "Applicazioni" }));
    expect(nav.getByRole("button", { name: unlocked ? "Scuola" : "Posta" })).toHaveAttribute("aria-current", "page");
    await waitFor(() => expect(play).toHaveBeenCalledTimes(1));
    const audio = play.mock.contexts[0] as HTMLMediaElement;
    expect(audio.src).toContain("02-the-first-note.mp3");
    expect(audio.currentTime).toBe(24);
    expect(audio.muted).toBe(false);
    fireEvent.click(nav.getByRole("button", { name: "Impostazioni" }));
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("reveals the complete application set as systems become useful", () => {
    const initial = createInitialState(Date.now(), "Andrea Ungaro");
    saveGame({
      ...initial,
      school: { ...initial.school, activeMembers: 6, fame: 6 },
      equipment: { ...initial.equipment, wear: 3 },
      statistics: { ...initial.statistics, emailsSent: 3, eventsCompleted: 1 },
      unlocks: { ...initial.unlocks, upgrades: true, forms: true, tournaments: true },
    });
    render(<App />);

    const navigation = screen.getByRole("navigation", { name: "Applicazioni" });
    expect(Array.from(navigation.querySelectorAll("button"), (button) => button.textContent)).toEqual([
      "Scuola",
      "Posta",
      "Eventi",
      "Tornei",
      "Upgrade",
      "LudoWiki",
      "Impostazioni",
      "Admin",
    ]);
  });

  it("reveals Follower in the top bar only when Social is unlocked", () => {
    const initial = createInitialState(Date.now(), "Andrea Ungaro");
    saveGame({
      ...initial,
      school: { ...initial.school, followers: 12 },
    });
    const { unmount } = render(<App />);

    expect(screen.queryByText("Follower")).not.toBeInTheDocument();
    unmount();

    saveGame({
      ...initial,
      school: { ...initial.school, followers: 12 },
      unlocks: { ...initial.unlocks, social: true },
    });
    render(<App />);

    expect(screen.getByLabelText("Follower Social: 12")).toBeVisible();
  });

  it("unlocks tournaments with the Forme at ten members", () => {
    const initial = createInitialState(Date.now(), "Andrea Ungaro");
    saveGame({
      ...initial,
      school: { ...initial.school, activeMembers: 9, peakActiveMembers: 9, fame: 9 },
    });
    const { unmount } = render(<App />);

    expect(screen.queryByRole("button", { name: "Tornei" })).not.toBeInTheDocument();
    unmount();

    saveGame({
      ...initial,
      school: { ...initial.school, activeMembers: 10, peakActiveMembers: 10, fame: 10 },
      unlocks: { ...initial.unlocks, forms: true, tournaments: true },
    });
    render(<App />);

    expect(screen.getByRole("button", { name: "Tornei" })).toBeVisible();
  });

  it("opens the contact queue over sent mail and uses New message to return to the composer", async () => {
    const initial = createInitialState(Date.now(), "Andrea Ungaro");
    saveGame({
      ...initial,
      school: { ...initial.school, activeMembers: 1, fame: 1 },
    });
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Posta" }));
    const folderPane = screen.getByText("Cartelle").closest("aside");
    expect(folderPane).not.toBeNull();
    const workspace = folderPane!.closest(".workspace");
    expect(workspace).toHaveAttribute("data-mail-bar");
    expect(workspace).toHaveAttribute("data-folder-pane");
    const folders = within(folderPane!);

    fireEvent.click(folders.getByRole("button", { name: /Posta inviata/ }));
    expect(screen.getByRole("heading", { name: "Nessuna email inviata" })).toBeVisible();

    fireEvent.click(folders.getByRole("button", { name: /Contatti/ }));
    const contacts = screen.getByRole("dialog", { name: "Contatti · 5" });
    expect(within(contacts).getByText("Bozza in corso")).toBeVisible();
    expect(within(contacts).getByText("In coda · 4")).toBeVisible();
    expect(within(contacts).getByText("Prossima email")).toBeVisible();
    fireEvent.click(within(contacts).getByRole("button", { name: "Chiudi" }));
    expect(screen.getByRole("heading", { name: "Nessuna email inviata" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Nuovo messaggio/ }));
    const body = screen.getByRole("button", { name: /Corpo del messaggio/ });
    expect(body).toBeVisible();
    await waitFor(() => expect(body).toHaveFocus());

    fireEvent.click(folders.getByRole("button", { name: /Iscritti/ }));
    expect(await screen.findByRole("heading", { name: "Scuola" })).toBeVisible();
    expect(workspace).not.toHaveAttribute("data-mail-bar");
    expect(workspace).not.toHaveAttribute("data-folder-pane");
  });

  it("opens the development-only email catalog editor", async () => {
    saveGame(createInitialState(Date.now(), "Andrea Ungaro"));
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Admin" }));

    expect(await screen.findByRole("heading", { name: "Admin" })).toBeVisible();
    expect(screen.getByText("DEV ONLY")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Passa a Febbraio" }));
    expect(screen.getByRole("button", { name: "Passa a Marzo" })).toBeVisible();
  });

  it("opens the development-only LudoWiki", async () => {
    saveGame(createInitialState(Date.now(), "Andrea Ungaro"));
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "LudoWiki" }));

    expect(await screen.findByRole("heading", { name: "LudoWiki" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Ludodex" })).toHaveAttribute("aria-selected", "true");
  });

  it("keeps the same day panel mounted when changing page", async () => {
    saveGame(createInitialState(Date.now(), "Andrea Ungaro"));
    render(<App />);

    expect(screen.getAllByRole("complementary", { name: "La mia giornata" })).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Admin" }));

    expect(await screen.findByRole("heading", { name: "Admin" })).toBeVisible();
    expect(screen.getAllByRole("complementary", { name: "La mia giornata" })).toHaveLength(1);
  });

  it("switches between Modalità Onde and the office view with F9", () => {
    saveGame(createInitialState(Date.now(), "Andrea Ungaro"));
    render(<App />);

    expect(document.documentElement.dataset.theme).toBe("dark");
    fireEvent.keyDown(window, { key: "F9" });
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(screen.getByText(/0 \/ \d+ caratteri/)).toBeVisible();
  });

  it("migrates the old separate Onde preference into the dark theme", () => {
    saveGame(createInitialState(Date.now(), "Andrea Ungaro"));
    localStorage.setItem("ludoclicker.skin", "ufficio");
    render(<App />);

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("ludoclicker.skin")).toBeNull();
  });
});
