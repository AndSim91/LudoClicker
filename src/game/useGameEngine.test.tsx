import { act, renderHook } from "@testing-library/react";
import { getFormTrainingYear } from "./calendar";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getEmailBuildLength } from "../content/emailBuild";
import { GAME_CONFIG } from "./config";
import { createInitialState } from "./engine";
import { needsAutomationHeartbeat } from "./gameScheduler";
import {
  LIGHT_INFLATION_CAUSES,
  LIGHT_INFLATION_EVENT_VISIBILITY_MS,
} from "./lightInflation";
import { exportGame, importGame, loadGame, saveGame } from "./save";
import type { MusicSession } from "./musicSession";
import { decodeStoredSave } from "./saveCodec";
import type { AcquisitionEvent, Collaborator, GameState } from "./types";
import { useGameEngine } from "./useGameEngine";
import { STORAGE_KEYS } from "../shared/storageKeys";

function readStoredGame(): GameState {
  return decodeStoredSave(localStorage.getItem(STORAGE_KEYS.gameSave)!) as GameState;
}

function queuedEvent(id: string, resolvesAt: number): AcquisitionEvent {
  return {
    id,
    definitionId: "park-sparring",
    title: `Evento ${id}`,
    location: "Luogo test",
    startedAt: resolvesAt - 1_000,
    resolvesAt,
    cost: 0,
    peopleMet: 0,
    demonstrationsGiven: 0,
    contactReward: 0,
    membersUsed: 0,
    equipmentUsed: 0,
    wearAdded: 0,
    status: "running",
  };
}

function eventCollaborator(): Collaborator {
  return {
    id: "events-1",
    contactId: "events-contact-1",
    displayName: "Eventi Test",
    joinedAt: 1_000,
    forms: [],
    instructorForms: [],
    assignment: "events",
    rarity: "ultra-rare",
  };
}

describe("useGameEngine pause", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(1_000);
    saveGame(createInitialState(1_000, "Andrea Ungaro"), 1_000);
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it("keeps the game clock and every remaining duration frozen", async () => {
    const { result } = renderHook(() => useGameEngine());

    await act(async () => vi.advanceTimersByTimeAsync(250));
    act(() => result.current.togglePause());

    const pausedAt = result.current.getGameNow();
    const remainingMonthMs = result.current.state.school.nextFeeAt - pausedAt;
    expect(result.current.isPaused).toBe(true);

    act(() =>
      result.current.dispatch({
        type: "START_ACQUISITION_EVENT",
        definitionId: "park-sparring",
        now: result.current.getGameNow(),
      }),
    );
    expect(result.current.state.acquisitionEvents[0].resolvesAt - pausedAt).toBe(10_000);

    await act(async () => vi.advanceTimersByTimeAsync(GAME_CONFIG.saveIntervalMs));

    expect(result.current.getGameNow()).toBe(pausedAt);
    expect(result.current.state.automation.lastProcessedAt).toBe(pausedAt);
    expect(result.current.state.school.nextFeeAt - pausedAt).toBe(remainingMonthMs);
    expect(result.current.state.acquisitionEvents[0].status).toBe("running");
    const reloadedWhilePaused = loadGame(Date.now());
    expect(
      reloadedWhilePaused.school.nextFeeAt - reloadedWhilePaused.automation.lastProcessedAt,
    ).toBe(remainingMonthMs);

    act(() => result.current.togglePause());

    expect(result.current.isPaused).toBe(false);
    expect(
      result.current.state.school.nextFeeAt - result.current.state.automation.lastProcessedAt,
    ).toBe(remainingMonthMs);
    expect(
      result.current.state.acquisitionEvents[0].resolvesAt -
        result.current.state.automation.lastProcessedAt,
    ).toBe(10_000);
  });

  it("settles the queued events cooperatively at 50x without starting new ones", async () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const queuedEvents = Array.from(
      { length: 250 },
      (_, index) => queuedEvent(`queued-${index}`, 1_000),
    );
    const queuedState: GameState = {
      ...initial,
      school: {
        ...initial.school,
        activeMembers: 400,
        peakActiveMembers: 400,
        fame: 400,
        euros: 100_000,
      },
      equipment: {
        ...initial.equipment,
        totalSwords: 100,
        availableSwords: 100,
      },
      collaborators: [eventCollaborator()],
      acquisitionEvents: [...queuedEvents, queuedEvent("future", 2_000)],
      narrative: {
        ...initial.narrative,
        nextEventAt: 120_000,
      },
    };
    const { result } = renderHook(() => useGameEngine());

    act(() => result.current.dispatch({ type: "REPLACE_STATE", state: queuedState }));
    act(() => result.current.setGameSpeed(50));
    act(() => result.current.togglePause());
    const pausedAt = result.current.getGameNow();

    expect(result.current.isPaused).toBe(true);
    expect(result.current.state.acquisitionEvents.filter(
      (event) => event.status === "running",
    )).toHaveLength(251);

    for (let slice = 0; slice < 3; slice += 1) {
      await act(async () => vi.advanceTimersByTimeAsync(0));
    }

    expect(result.current.getGameNow()).toBe(pausedAt);
    expect(result.current.state.statistics.eventsCompleted).toBe(250);
    expect(result.current.state.acquisitionEvents.filter(
      (event) => event.status === "running",
    ).map((event) => event.id)).toEqual(["future"]);

    await act(async () => vi.advanceTimersByTimeAsync(10_000));

    expect(result.current.getGameNow()).toBe(pausedAt);
    expect(result.current.state.acquisitionEvents.find(
      (event) => event.id === "future",
    )?.status).toBe("running");
  });

  it("preserves the remaining light inflation visibility across pause and save", async () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    saveGame({
      ...initial,
      lightInflation: {
        ...initial.lightInflation,
        event: {
          cause: LIGHT_INFLATION_CAUSES[0],
          increase: 0.1,
          occurredAt: 1_000,
          visibleUntil: 1_000 + LIGHT_INFLATION_EVENT_VISIBILITY_MS,
        },
      },
    }, 1_000);
    const { result } = renderHook(() => useGameEngine());

    await act(async () => vi.advanceTimersByTimeAsync(5_000));
    act(() => result.current.togglePause());

    const pausedWallNow = result.current.getWallNow();
    const eventAtPause = result.current.state.lightInflation.event!;

    await act(async () => vi.advanceTimersByTimeAsync(20_000));

    expect(result.current.getWallNow()).toBe(pausedWallNow);
    expect(result.current.state.lightInflation.event).toEqual(eventAtPause);
    expect(result.current.getPersistableState().lightInflation.event).toEqual({
      ...eventAtPause,
      occurredAt: eventAtPause.occurredAt + 20_000,
      visibleUntil: eventAtPause.visibleUntil + 20_000,
    });

    act(() => result.current.togglePause());

    expect(result.current.state.lightInflation.event).toEqual({
      ...eventAtPause,
      occurredAt: eventAtPause.occurredAt + 20_000,
      visibleUntil: eventAtPause.visibleUntil + 20_000,
    });
    expect(
      result.current.state.lightInflation.event!.visibleUntil - result.current.getWallNow(),
    ).toBe(eventAtPause.visibleUntil - pausedWallNow);
  });

  it("does not turn a tutorial pause into a manual pause when pressing resume", () => {
    const { result } = renderHook(() => useGameEngine());

    act(() => result.current.setTutorialPaused(true));
    expect(result.current.isPaused).toBe(true);

    act(() => result.current.togglePause());
    act(() => result.current.setTutorialPaused(false));
    expect(result.current.isPaused).toBe(false);
  });

  it("keeps a pause chosen before the tutorial until the player resumes", () => {
    const { result } = renderHook(() => useGameEngine());

    act(() => result.current.togglePause());
    act(() => result.current.setTutorialPaused(true));
    act(() => result.current.setTutorialPaused(false));
    expect(result.current.isPaused).toBe(true);

    act(() => result.current.togglePause());
    expect(result.current.isPaused).toBe(false);
  });

  it("keeps the game paused for the whole Gadget minigame", () => {
    const { result } = renderHook(() => useGameEngine());

    act(() => result.current.setGadgetPaused(true));
    expect(result.current.isPaused).toBe(true);

    act(() => result.current.setTutorialPaused(true));
    act(() => result.current.setGadgetPaused(false));
    expect(result.current.isPaused).toBe(true);

    act(() => result.current.setTutorialPaused(false));
    expect(result.current.isPaused).toBe(false);
  });

  it("waits for the final send input while tutorial time stays frozen", () => {
    const { result } = renderHook(() => useGameEngine());

    act(() => result.current.setTutorialPaused(true));
    const pausedAt = result.current.getGameNow();
    const writingInputs = getEmailBuildLength(result.current.state.emails[0]);

    act(() => {
      result.current.dispatch({
        type: "SET_AUTOMATIC_EMAIL_SENDING",
        enabled: false,
        now: result.current.getGameNow(),
      });
    });

    // Flusso can write several characters per input: stop as soon as the draft is complete.
    for (let input = 0; input < writingInputs && result.current.state.emails[0].status === "writing"; input += 1) {
      act(() => {
        result.current.dispatch({ type: "WRITE", now: result.current.getGameNow() });
      });
    }

    expect(result.current.getGameNow()).toBe(pausedAt);
    expect(result.current.state.emails[0].status).toBe("readyToSend");
    expect(result.current.state.statistics.emailsSent).toBe(0);

    act(() => {
      result.current.dispatch({ type: "SEND_EMAIL", now: result.current.getGameNow() });
    });

    expect(result.current.state.emails[0].status).toBe("sending");

    act(() => vi.advanceTimersByTime(10_000));
    expect(result.current.getGameNow()).toBe(pausedAt);
    expect(result.current.state.statistics.emailsSent).toBe(0);

    act(() => result.current.setTutorialPaused(false));
    expect(result.current.isPaused).toBe(false);

    act(() => vi.advanceTimersByTime(GAME_CONFIG.sendDelayMs - 1));
    expect(result.current.state.statistics.emailsSent).toBe(0);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.state.statistics.emailsSent).toBe(1);
  });

  it("does not update an idle game before its nearest deadline", () => {
    const { result } = renderHook(() => useGameEngine());
    const initialState = result.current.state;
    expect(needsAutomationHeartbeat(initialState)).toBe(false);

    act(() => vi.advanceTimersByTime(59_999));
    expect(result.current.state).toBe(initialState);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.state).not.toBe(initialState);
    expect(result.current.state.school.currentMonth).toBe(initialState.school.currentMonth + 1);
  });

  it("keeps the existing timer when an update does not introduce an earlier deadline", () => {
    const timeoutSpy = vi.spyOn(window, "setTimeout");
    const { result } = renderHook(() => useGameEngine());
    const scheduledTimeouts = timeoutSpy.mock.calls.length;

    act(() =>
      result.current.dispatch({
        type: "UPDATE_PROFILE_NAME",
        displayName: "Nuovo nome",
      }),
    );

    expect(timeoutSpy).toHaveBeenCalledTimes(scheduledTimeouts);
    timeoutSpy.mockRestore();
  });

  it("advances the whole game clock one hundred times faster", () => {
    const { result } = renderHook(() => useGameEngine());
    const initialMonth = result.current.state.school.currentMonth;

    act(() => result.current.setGameSpeed(100));
    expect(result.current.gameSpeed).toBe(100);

    act(() => vi.advanceTimersByTime(599));
    expect(result.current.state.school.currentMonth).toBe(initialMonth);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.state.school.currentMonth).toBe(initialMonth + 1);
  });

  it("uses the accelerated clock for an activity already in progress", () => {
    const { result } = renderHook(() => useGameEngine());

    act(() =>
      result.current.dispatch({
        type: "START_ACQUISITION_EVENT",
        definitionId: "park-sparring",
        now: result.current.getGameNow(),
      }),
    );
    act(() => vi.advanceTimersByTime(500));
    act(() => result.current.setGameSpeed(100));

    act(() => vi.advanceTimersByTime(94));
    expect(result.current.state.acquisitionEvents[0].status).toBe("running");

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.state.acquisitionEvents).toHaveLength(0);
    expect(
      result.current.state.historyArchive.completedEventsByDefinition["park-sparring"],
    ).toBe(1);
  });

  it("normalizes accelerated timestamps before saving", () => {
    const { result } = renderHook(() => useGameEngine());

    act(() => result.current.setGameSpeed(100));
    act(() =>
      result.current.dispatch({
        type: "START_ACQUISITION_EVENT",
        definitionId: "park-sparring",
        now: result.current.getGameNow(),
      }),
    );
    act(() => vi.advanceTimersByTime(50));
    act(() => result.current.saveNow());

    const stored = readStoredGame();
    expect(stored.lastSavedAt).toBe(Date.now());
    expect(stored.acquisitionEvents[0].resolvesAt - stored.lastSavedAt).toBe(5_000);
  });

  it("does not overwrite an import when the previous game's autosave completes", async () => {
    const { result } = renderHook(() => useGameEngine());
    const imported = createInitialState(Date.now(), "Giulia Bianchi");
    // The initial automatic save has started but its asynchronous preparation is pending.
    expect(saveGame(imported)).toBe(true);
    act(() => result.current.dispatch({ type: "REPLACE_STATE", state: imported }));

    await act(async () => vi.advanceTimersByTimeAsync(1));
    expect(readStoredGame().profile.displayName).toBe("Giulia Bianchi");
  });

  it("autosaves the latest game state every minute", async () => {
    const { result } = renderHook(() => useGameEngine());

    await act(async () => vi.advanceTimersByTimeAsync(0));
    expect(result.current.saveStatus.phase).toBe("saved");

    act(() =>
      result.current.dispatch({
        type: "UPDATE_PROFILE_NAME",
        displayName: "Legend",
      }),
    );
    expect(result.current.saveStatus.phase).toBe("pending");

    await act(async () => vi.advanceTimersByTimeAsync(59_999));
    const beforeInterval = readStoredGame();
    expect(beforeInterval.profile.displayName).toBe("Andrea Ungaro");
    expect(beforeInterval.lastSavedAt).toBe(1_000);

    await act(async () => vi.advanceTimersByTimeAsync(1));
    await act(async () => vi.advanceTimersByTimeAsync(1));
    await act(async () => vi.advanceTimersByTimeAsync(1));
    const afterInterval = readStoredGame();
    expect(afterInterval.profile.displayName).toBe("Legend");
    expect(afterInterval.lastSavedAt).toBe(61_000);
    expect(result.current.saveStatus).toMatchObject({
      phase: "saved",
      lastSavedAt: 61_000,
    });
  });

  it("salva la musica anche a gioco fermo, all'uscita e nell'esportazione senza trasferirla a una nuova partita", async () => {
    const state = createInitialState(1_000, "Alex");
    state.upgrades.jukebox = 1;
    state.music.purchased = ["vol-1:01-the-quiet-law", "vol-1:02-the-first-note"];
    saveGame(state);
    const { result } = renderHook(() => useGameEngine());
    act(() => result.current.togglePause());
    const session: MusicSession = {
      queue: { order: state.music.purchased, index: 1, repeat: "all", shuffle: true, playlist: "all", known: state.music.purchased },
      playing: true, elapsed: 32,
    };
    act(() => result.current.rememberMusic(session));
    await act(async () => vi.advanceTimersByTimeAsync(GAME_CONFIG.saveIntervalMs));
    await vi.waitFor(() => expect(loadGame().music.session).toEqual(session));
    const paused = { ...session, elapsed: 46, playing: false };
    act(() => result.current.rememberMusic(paused));
    expect(importGame(exportGame(result.current.getPersistableState()))?.music.session).toEqual(paused);
    act(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
    expect(loadGame().music.session).toEqual(paused);
    act(() => result.current.dispatch({ type: "REPLACE_STATE", state }));
    expect(result.current.getPersistableState().music.session).toBeUndefined();
  });

  it("saves immediately on request and when the page is hidden", () => {
    const { result } = renderHook(() => useGameEngine());

    act(() =>
      result.current.dispatch({
        type: "UPDATE_PROFILE_NAME",
        displayName: "Salvataggio manuale",
      }),
    );
    act(() => result.current.saveNow());

    let stored = readStoredGame();
    expect(stored.profile.displayName).toBe("Salvataggio manuale");
    expect(result.current.saveStatus.phase).toBe("saved");

    act(() =>
      result.current.dispatch({
        type: "UPDATE_PROFILE_NAME",
        displayName: "Salvataggio in uscita",
      }),
    );
    act(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));

    stored = readStoredGame();
    expect(stored.profile.displayName).toBe("Salvataggio in uscita");
    expect(result.current.saveStatus.phase).toBe("saved");
  });

  it("saves a hidden tab off the synchronous path", async () => {
    const { result } = renderHook(() => useGameEngine());
    act(() => result.current.saveNow());
    act(() =>
      result.current.dispatch({ type: "UPDATE_PROFILE_NAME", displayName: "Scheda nascosta" }),
    );
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");

    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(readStoredGame().profile.displayName).not.toBe("Scheda nascosta");

    await vi.waitFor(() =>
      expect(readStoredGame().profile.displayName).toBe("Scheda nascosta"),
    );
    visibility.mockRestore();
  });

  it("reports a storage failure without pretending the game is saved", () => {
    const { result } = renderHook(() => useGameEngine());
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    act(() =>
      result.current.dispatch({
        type: "UPDATE_PROFILE_NAME",
        displayName: "Modifica non salvata",
      }),
    );
    act(() => result.current.saveNow());

    expect(result.current.saveStatus.phase).toBe("error");
    expect(result.current.saveStatus.error).toMatchObject({
      reason: "storage-unavailable",
      operation: "write-backup",
      errorName: "Error",
      errorMessage: "Storage unavailable",
    });
    setItemSpy.mockRestore();
  });

  it("blocks the initial autosave when loading an invalid stored save", async () => {
    localStorage.setItem(STORAGE_KEYS.gameSave, "not-json");

    const { result } = renderHook(() => useGameEngine());
    await act(async () => vi.advanceTimersByTimeAsync(0));

    expect(result.current.saveStatus).toMatchObject({
      phase: "error",
      error: {
        reason: "stored-save-protected",
        operation: "protect-existing",
      },
    });
    expect(localStorage.getItem(STORAGE_KEYS.gameSave)).toBe("not-json");
  });

  it("uses a one-second heartbeat while continuous automation is active", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    saveGame(
      {
        ...initial,
        school: { ...initial.school, activeMembers: 1 },
        contacts: initial.contacts.map((contact) => ({
          ...contact,
          status: "enrolled" as const,
          enrolledMonth: initial.school.currentMonth,
          lastAgonistCourseYear: getFormTrainingYear(initial.school.currentMonth),
        })),
        collaborators: [
          {
            id: "writer-1",
            contactId: initial.contacts[0].id,
            displayName: "Writer Test",
            joinedAt: 1_000,
            forms: [],
            instructorForms: [],
            formBranchPreferences: [],
            assignment: "instructor",
            mastery: {
              writing: 0,
              events: 0,
              equipment: 0,
              instructor: 0,
            },
            rarity: "ultra-rare",
          },
        ],
        upgrades: { ...initial.upgrades, "agonist-course-intensity": 5 },
      },
      1_000,
    );
    const { result } = renderHook(() => useGameEngine());
    const initialState = result.current.state;
    expect(needsAutomationHeartbeat(initialState)).toBe(true);

    act(() => vi.advanceTimersByTime(999));
    expect(result.current.state).toBe(initialState);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.state).not.toBe(initialState);
    expect(result.current.state.automation.lastProcessedAt).toBe(2_000);
  });

  it("does not postpone collaborator writing while manual inputs keep changing state", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    saveGame(
      {
        ...initial,
        collaborators: [
          {
            id: "writer-1",
            contactId: initial.contacts[0].id,
            displayName: "Writer Test",
            joinedAt: 1_000,
            forms: [],
            instructorForms: [],
            formBranchPreferences: [],
            assignment: "writing",
            mastery: {
              writing: 0,
              events: 0,
              equipment: 0,
              instructor: 0,
            },
            rarity: "ultra-rare",
          },
        ],
      },
      1_000,
    );
    const { result } = renderHook(() => useGameEngine());

    for (let input = 0; input < 9; input += 1) {
      act(() => vi.advanceTimersByTime(100));
      act(() => result.current.dispatch({ type: "WRITE", now: Date.now() }));
    }

    expect(result.current.state.statistics.inputs).toBe(9);
    expect(result.current.state.statistics.automatedCharacters).toBe(0);

    act(() => vi.advanceTimersByTime(100));

    expect(result.current.state.statistics.inputs).toBe(9);
    expect(result.current.state.statistics.automatedCharacters).toBe(5);
    expect(result.current.state.emails[0].revealedCharacters).toBe(14);
  });
});
