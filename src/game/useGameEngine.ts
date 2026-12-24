import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { GAME_CONFIG } from "./config";
import {
  MAX_CATCH_UP_STEPS_PER_TICK,
  MAX_SIMULTANEOUS_WORK_PER_SLICE,
  gameReducer,
} from "./engine";
import {
  changeGameClockSpeed,
  createGameClockAnchor,
  gameDelayToWallDelay,
  normalizeGameSpeed,
  readGameClock,
} from "./gameClock";
import { rebaseGameTimeline } from "./gameTimeline";
import { createBackgroundSavePreparer } from "./backgroundSavePreparation";
import { createBackgroundTicks } from "./backgroundTicks";
import { loadGame, trySaveGame, writePreparedGameSave } from "./save";
import type { SaveGameResult } from "./saveDiagnostics";
import { createSaveScheduler, type SaveScheduler } from "./saveScheduler";
import type { GameSaveStatus } from "./saveStatus";
import { getGameStepMs, getNextGameTickDelay, hasQueuedGameWorkAt } from "./gameScheduler";
import { postponeLightInflationEvent } from "./lightInflation";
import { crashReporter } from "./crashReporting";
import type { MusicSession } from "./musicSession";
import type { GameAction, GameState } from "./types";
import { getPlayerGameSpeed } from "./upgradeFlow";

// About one frame: a long catch-up is split over several ticks so the page keeps drawing.
const TICK_TIME_BUDGET_MS = 12;

type PauseReason = "manual" | "tutorial" | "gadget" | "reptile" | "moment" | "foundation" | "practice" | "planning" | "eventDialog";

interface PauseDrainRequest {
  gameNow: number;
  wallNow: number;
}

type PreparedTick = { type: "PREPARED_TICK"; before: GameState; after: GameState };

function reduceEngineAction(state: GameState, action: GameAction | PreparedTick) {
  // React può aver già applicato un clic o un'importazione nel frattempo.
  if (action.type === "PREPARED_TICK") return state === action.before ? action.after : state;
  return gameReducer(state, action);
}

/** cadenceMs: how often, in real time, the game updates in the current display mode. */
export function useGameEngine({
  initialState,
  cadenceMs = GAME_CONFIG.minTickStepMs,
}: { initialState?: GameState; cadenceMs?: number } = {}) {
  const [initialWallNow] = useState(() => Date.now());
  const [state, dispatch] = useReducer(reduceEngineAction, undefined, () => initialState ?? loadGame(initialWallNow));
  const stateRef = useRef(state);
  const observedStateRef = useRef(state);
  const pausedAtRef = useRef<number | null>(null);
  const pausedWallAtRef = useRef<number | null>(null);
  const pauseReasonsRef = useRef(new Set<PauseReason>());
  const pauseDrainRef = useRef<PauseDrainRequest | null>(null);
  const saveSchedulerRef = useRef<SaveScheduler | null>(null);
  const gameSessionRef = useRef(0);
  const musicSessionRef = useRef<MusicSession | undefined>(undefined);
  const requestTickRescheduleRef = useRef<(() => void) | null>(null);
  const clockRef = useRef(createGameClockAnchor(state.lastSavedAt, initialWallNow));
  const [isPaused, setIsPaused] = useState(false);
  // «Il tempo è denaro»: the speed saved in the game, unless the Admin selector overrides it.
  const [adminGameSpeed, setAdminGameSpeed] = useState<number | null>(null);
  const gameSpeed = adminGameSpeed ?? getPlayerGameSpeed(state);
  const gameStepMs = getGameStepMs(cadenceMs, gameSpeed);
  // A ref: changing the display mode must not restart the tick scheduler.
  const gameStepMsRef = useRef(gameStepMs);
  useEffect(() => {
    gameStepMsRef.current = gameStepMs;
  }, [gameStepMs]);
  const [saveStatus, setSaveStatus] = useState<GameSaveStatus>(() => ({
    phase: "pending",
    lastSavedAt: null,
    nextAutoSaveAt: initialWallNow + GAME_CONFIG.saveIntervalMs,
    error: null,
  }));

  const getGameNowAt = useCallback(
    (wallNow: number) => pausedAtRef.current ?? readGameClock(clockRef.current, wallNow),
    [],
  );

  const getGameNow = useCallback(() => getGameNowAt(Date.now()), [getGameNowAt]);

  const getWallNow = useCallback(
    () => pausedWallAtRef.current ?? Date.now(),
    [],
  );

  // L'audio avanza anche a gioco in pausa. Aggiorna il salvataggio senza
  // passare per il motore della simulazione o ridisegnare l'intera partita.
  const rememberMusic = useCallback((session: MusicSession) => {
    musicSessionRef.current = session;
    saveSchedulerRef.current?.markDirty(stateRef.current);
  }, []);

  const withMusic = useCallback((current: typeof state) => {
    const session = musicSessionRef.current;
    return session && current.upgrades.jukebox
      ? { ...current, music: { ...current.music, session } }
      : current;
  }, []);

  const getPersistableState = useCallback(
    (currentState = stateRef.current, wallNow = Date.now()) => {
      const rebased = rebaseGameTimeline(withMusic(currentState), getGameNowAt(wallNow), wallNow);
      const pausedWallAt = pausedWallAtRef.current;
      return pausedWallAt === null
        ? rebased
        : postponeLightInflationEvent(rebased, wallNow - pausedWallAt);
    },
    [getGameNowAt, withMusic],
  );

  const reportSaveResult = useCallback(
    (result: SaveGameResult, wallNow: number) => {
      setSaveStatus((current) => ({
        ...current,
        phase: result.ok ? "saved" : "error",
        lastSavedAt: result.ok ? wallNow : current.lastSavedAt,
        error: result.ok ? null : result.error,
      }));
      return result.ok;
    },
    [],
  );

  const persistGame = useCallback(
    (currentState: typeof state, wallNow = Date.now()) => {
      const result = trySaveGame(getPersistableState(currentState, wallNow), wallNow);
      return reportSaveResult(result, wallNow);
    },
    [getPersistableState, reportSaveResult],
  );

  const dispatchAction = useCallback((action: GameAction) => {
    crashReporter.recordAction(action);
    if (action.type === "REPLACE_STATE") {
      gameSessionRef.current += 1;
      musicSessionRef.current = undefined;
      const wallNow = Date.now();
      clockRef.current = createGameClockAnchor(
        action.state.lastSavedAt,
        wallNow,
        clockRef.current.speed,
      );
      if (pausedAtRef.current !== null) {
        pausedAtRef.current = action.state.lastSavedAt;
        pausedWallAtRef.current = wallNow;
        pauseDrainRef.current = {
          gameNow: action.state.lastSavedAt,
          wallNow,
        };
      }
    }
    dispatch(action);
  }, []);

  useLayoutEffect(() => {
    stateRef.current = state;
    crashReporter.updateGameState(state);
    requestTickRescheduleRef.current?.();
    if (observedStateRef.current !== state) {
      observedStateRef.current = state;
      saveSchedulerRef.current?.markDirty(state);
      setSaveStatus((current) => {
        const phase = current.phase === "error" ? "error" : "pending";
        return current.phase === phase ? current : { ...current, phase };
      });
    }
  }, [state]);

  useEffect(() => {
    crashReporter.updateRuntimeState(gameSpeed, isPaused);
  }, [gameSpeed, isPaused]);

  const hasProfile = Boolean(state.profile.displayName.trim());
  // Anche a 1× una scuola grande può occupare più fotogrammi con un solo passo.
  const background = state.school.activeMembers >= 1_000;

  useEffect(() => {
    if (isPaused || !hasProfile) return;
    const ticks = background ? createBackgroundTicks() : undefined;
    let computing = false;
    let retryLocally = false;
    let tickId: number | undefined;
    let followUpId: number | undefined;
    let scheduledWallAt = Infinity;
    let cancelled = false;

    const schedule = (minimumGameDelay = 0) => {
      if (computing || cancelled || pausedAtRef.current !== null) return;
      const now = getGameNow();
      const delay = Math.max(
        gameDelayToWallDelay(minimumGameDelay, gameSpeed),
        getNextGameTickDelay(stateRef.current, now, gameSpeed, gameStepMsRef.current),
      );
      const nextWallAt = Date.now() + delay;
      // Unrelated state updates must not restart or postpone the current deadline.
      if (tickId !== undefined && nextWallAt >= scheduledWallAt - 1) return;
      if (tickId !== undefined) window.clearTimeout(tickId);
      scheduledWallAt = nextWallAt;
      tickId = window.setTimeout(() => {
        tickId = undefined;
        scheduledWallAt = Infinity;
        if (cancelled || pausedAtRef.current !== null) return;
        const stateBeforeTick = stateRef.current;
        const wallNow = Date.now();
        const action: Extract<GameAction, { type: "TICK" }> = {
          type: "TICK",
          now: getGameNowAt(wallNow),
          wallNow,
          stepBudget: MAX_CATCH_UP_STEPS_PER_TICK,
          workBudget: MAX_SIMULTANEOUS_WORK_PER_SLICE,
          minStepMs: gameStepMsRef.current,
          timeBudgetMs: TICK_TIME_BUDGET_MS,
        };
        const finish = (result?: GameState) => {
          computing = false;
          if (cancelled || pausedAtRef.current !== null) return;
          if (stateRef.current !== stateBeforeTick) {
            // Una raffica di clic non deve rinviare la simulazione all'infinito.
            retryLocally = true;
            schedule();
            return;
          }
          if (result) {
            crashReporter.recordAction(action);
            if (result === stateBeforeTick) {
              schedule(250);
              return;
            }
            dispatch({ type: "PREPARED_TICK", before: stateBeforeTick, after: result });
            // Il layout effect calcola la prossima scadenza sul nuovo stato.
            // Un secondo timer qui potrebbe ancora leggere quello precedente.
            return;
          }
          dispatchAction(action);
          // Anche un tick senza cambiamenti deve mantenere vivo lo scheduler.
          followUpId = window.setTimeout(
            () => schedule(stateRef.current === stateBeforeTick ? 250 : 0),
            0,
          );
        };
        if (ticks && !retryLocally) {
          computing = true;
          ticks.run(stateBeforeTick, action, finish);
        } else {
          retryLocally = false;
          finish();
        }
      }, delay);
    };

    const requestReschedule = () => schedule();
    requestTickRescheduleRef.current = requestReschedule;
    schedule();
    return () => {
      cancelled = true;
      ticks?.dispose();
      if (requestTickRescheduleRef.current === requestReschedule) {
        requestTickRescheduleRef.current = null;
      }
      if (tickId !== undefined) window.clearTimeout(tickId);
      if (followUpId !== undefined) window.clearTimeout(followUpId);
    };
  }, [background, dispatchAction, gameSpeed, getGameNow, getGameNowAt, hasProfile, isPaused]);

  useEffect(() => {
    const backgroundPreparer = createBackgroundSavePreparer();
    const saveScheduler = createSaveScheduler(
      stateRef.current,
      persistGame,
      async (currentState, wallNow) => {
        const gameSession = gameSessionRef.current;
        const pausedWallAt = pausedWallAtRef.current;
        const stateForSave = pausedWallAt === null
          ? currentState
          : postponeLightInflationEvent(currentState, wallNow - pausedWallAt);
        const result = await backgroundPreparer.prepare(
          withMusic(stateForSave),
          getGameNowAt(wallNow),
          wallNow,
        );
        return {
          // Un'importazione può aver sostituito la partita durante la preparazione.
          commit: () => gameSession === gameSessionRef.current && reportSaveResult(
            result.ok ? writePreparedGameSave(result.serialized) : result,
            wallNow,
          ),
        };
      },
    );
    saveSchedulerRef.current = saveScheduler;
    const stopScheduler = saveScheduler.start(GAME_CONFIG.saveIntervalMs, (nextAutoSaveAt) =>
      setSaveStatus((current) => ({
        ...current,
        nextAutoSaveAt,
      })),
    );
    void saveScheduler.flushInBackground();
    // Closing the page still saves synchronously, but only when something changed:
    // beforeunload and pagehide both fire, and the second call must cost nothing.
    const saveOnExit = () => saveScheduler.flush();
    // Hiding the tab (tab switch, minimise) prepares the save in the worker, so the
    // main thread never compresses a large state. ponytail: a hidden tab killed
    // before the worker answers loses the progress since the last save; a sync save
    // here would freeze the page for seconds on large saves.
    const saveWhenHidden = () => {
      if (document.visibilityState === "hidden") void saveScheduler.flushInBackground();
    };
    window.addEventListener("beforeunload", saveOnExit);
    window.addEventListener("pagehide", saveOnExit);
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => {
      stopScheduler();
      backgroundPreparer.dispose();
      window.removeEventListener("beforeunload", saveOnExit);
      window.removeEventListener("pagehide", saveOnExit);
      document.removeEventListener("visibilitychange", saveWhenHidden);
      if (saveSchedulerRef.current === saveScheduler) {
        saveSchedulerRef.current = null;
      }
    };
  }, [getGameNowAt, persistGame, reportSaveResult, withMusic]);

  const saveNow = useCallback(() => saveSchedulerRef.current?.saveNow() ?? false, []);

  useEffect(() => {
    const drain = pauseDrainRef.current;
    if (!isPaused || drain === null) return;
    if (!hasQueuedGameWorkAt(state, drain.gameNow)) {
      pauseDrainRef.current = null;
      return;
    }

    const drainId = window.setTimeout(() => {
      if (pauseDrainRef.current !== drain || pausedAtRef.current !== drain.gameNow) return;
      dispatchAction({
        type: "TICK",
        now: drain.gameNow,
        wallNow: drain.wallNow,
        stepBudget: MAX_CATCH_UP_STEPS_PER_TICK,
        workBudget: MAX_SIMULTANEOUS_WORK_PER_SLICE,
        allowAutomaticEventStarts: false,
      });
    }, 0);
    return () => window.clearTimeout(drainId);
  }, [dispatchAction, isPaused, state]);

  const setPauseReason = useCallback(
    (reason: PauseReason, shouldPause: boolean) => {
      const reasons = pauseReasonsRef.current;
      const wasPaused = reasons.size > 0;
      if (shouldPause) {
        if (reasons.has(reason)) return;
        reasons.add(reason);
      } else {
        if (!reasons.delete(reason)) return;
      }

      const remainsPaused = reasons.size > 0;
      // The Pianificazione stops where the game opened it: the time the tab spent in
      // background after July is not processed later, even if another pause came first
      // (Andrea, 13/10).
      const planningStop = shouldPause && reason === "planning"
        ? stateRef.current.automation.lastProcessedAt
        : undefined;
      if (wasPaused && planningStop !== undefined && pausedAtRef.current !== null &&
          planningStop < pausedAtRef.current) {
        pausedAtRef.current = planningStop;
        if (pauseDrainRef.current) pauseDrainRef.current = { ...pauseDrainRef.current, gameNow: planningStop };
      }
      if (wasPaused === remainsPaused) return;

      const wallNow = Date.now();
      const pausedAt = pausedAtRef.current;

      if (remainsPaused && pausedAt === null) {
        const gameNow = Math.min(getGameNowAt(wallNow), planningStop ?? Infinity);
        pausedAtRef.current = gameNow;
        pausedWallAtRef.current = wallNow;
        pauseDrainRef.current = { gameNow, wallNow };
        setIsPaused(true);
        return;
      }

      if (pausedAt === null) return;
      const pausedWallAt = pausedWallAtRef.current;
      if (pausedWallAt !== null) {
        dispatchAction({
          type: "RESUME_FROM_PAUSE",
          now: pausedAt,
          elapsedMs: wallNow - pausedWallAt,
        });
      }
      clockRef.current = createGameClockAnchor(pausedAt, wallNow, clockRef.current.speed);
      pausedAtRef.current = null;
      pausedWallAtRef.current = null;
      pauseDrainRef.current = null;
      setIsPaused(false);
    },
    [dispatchAction, getGameNowAt],
  );

  const setGameSpeed = useCallback((speed: number) => {
    setAdminGameSpeed(normalizeGameSpeed(speed));
  }, []);

  // The clock follows the speed from the moment it changes (on load, on a click,
  // back to 1× in a new school). Before the tick scheduler, which reads it.
  useLayoutEffect(() => {
    if (clockRef.current.speed === gameSpeed) return;
    const wallNow = Date.now();
    clockRef.current =
      pausedAtRef.current === null
        ? changeGameClockSpeed(clockRef.current, wallNow, gameSpeed)
        : createGameClockAnchor(pausedAtRef.current, wallNow, gameSpeed);
  }, [gameSpeed]);

  const togglePause = useCallback(() => {
    const reasons = pauseReasonsRef.current;
    if (reasons.has("manual")) {
      setPauseReason("manual", false);
      return;
    }
    if (reasons.has("tutorial")) return;
    setPauseReason("manual", true);
  }, [setPauseReason]);

  const setTutorialPaused = useCallback(
    (paused: boolean) => {
      setPauseReason("tutorial", paused);
    },
    [setPauseReason],
  );

  const setGadgetPaused = useCallback(
    (paused: boolean) => {
      setPauseReason("gadget", paused);
    },
    [setPauseReason],
  );

  const setReptilePaused = useCallback(
    (paused: boolean) => {
      setPauseReason("reptile", paused);
    },
    [setPauseReason],
  );

  const setMomentPaused = useCallback(
    (paused: boolean) => {
      setPauseReason("moment", paused);
    },
    [setPauseReason],
  );

  const setFoundationPaused = useCallback(
    (paused: boolean) => {
      setPauseReason("foundation", paused);
    },
    [setPauseReason],
  );

  const setPracticePaused = useCallback(
    (paused: boolean) => {
      setPauseReason("practice", paused);
    },
    [setPauseReason],
  );

  /** Pianificazione delle Onde and Report annuale. */
  const setPlanningPaused = useCallback(
    (paused: boolean) => {
      setPauseReason("planning", paused);
    },
    [setPauseReason],
  );

  const setEventDialogPaused = useCallback(
    (paused: boolean) => setPauseReason("eventDialog", paused),
    [setPauseReason],
  );

  return {
    state,
    dispatch: dispatchAction,
    getGameNow,
    getWallNow,
    getPersistableState,
    rememberMusic,
    gameSpeed,
    /** Real ms between UI updates: one per game step, at any speed. */
    uiUpdateIntervalMs: gameStepMs / Math.max(1, gameSpeed),
    setGameSpeed,
    isPaused,
    togglePause,
    setTutorialPaused,
    setGadgetPaused,
    setReptilePaused,
    setMomentPaused,
    setFoundationPaused,
    setPracticePaused,
    setPlanningPaused,
    setEventDialogPaused,
    saveStatus,
    saveNow,
  };
}
