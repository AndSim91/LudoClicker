import type { ApplyAppearance } from "../game/athleteAppearance";
import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { isAnnualPlanningUnlocked } from "../game/annualReport";
import { reloadOnStaleChunk } from "./reloadOnStaleChunk";
import { Icon } from "../components/common/Icon";
import { FirstDay } from "../features/intro/FirstDay";
import { usePhone } from "../shared/usePhone";
import { usePhoneBack } from "../shared/usePhoneBack";
import { PhoneMailBar } from "../components/outlook-shell/PhoneMailBar";
import type { SchoolPage } from "../features/people/SchoolTabs";
import { AppRail, type AppView } from "../components/outlook-shell/AppRail";
import { CommandBar } from "../components/outlook-shell/CommandBar";
import { Composer } from "../components/outlook-shell/Composer";
import { ContactPriorityDialog } from "../components/outlook-shell/ContactPriorityDialog";
import { FolderPane, type MailFolder } from "../components/outlook-shell/FolderPane";
import { getGymMail } from "../components/outlook-shell/gymMail";
import { MessageDetail } from "../components/outlook-shell/MessageDetail";
import { MessageList } from "../components/outlook-shell/MessageList";
import { SentMailDetail } from "../components/outlook-shell/SentMailDetail";
import { TitleBar } from "../components/outlook-shell/TitleBar";
import { OverviewView } from "../features/OverviewView";
import { MusicProvider } from "../features/jukebox/MusicProvider";
import type { UpgradeSection } from "../features/upgrades/UpgradeNavigation";
import { DAY_PANEL_MEDIA_QUERY, DayPanel } from "../features/day-panel/DayPanel";
import { DayAlerts } from "../features/day-panel/DayAlerts";
import { useMediaQuery } from "../shared/useMediaQuery";
import { DayPanelToggle } from "../features/day-panel/DayPanelToggle";
import { usePhoneDayUpdates } from "../features/day-panel/usePhoneDayUpdates";
import { STORAGE_KEYS } from "../shared/storageKeys";
import { ANNUAL_PLANNING_TUTORIAL_SCENE_ID, resolveTutorialRegions } from "../content/tutorialScenes";
import { TutorialLayer } from "../features/tutorial/TutorialLayer";
import { useTutorialController } from "../features/tutorial/useTutorialController";
import {
  GameStateStoreProvider,
  useGameStateStore,
} from "../game/GameStateContext";
import { GameTimeProvider } from "../game/GameTimeProvider";
import { crashReporter } from "../game/crashReporting";
import { getAvailableSwords } from "../game/equipment";
import { getMessageThreadKey } from "../game/messages";
import { FINALE_MOMENT } from "../game/moments";
import { useGameEngine } from "../game/useGameEngine";
import { getAvailableStandardLegendaryProfiles } from "../game/legendaryAvailability";
import { getGadgetFamilyUnitsSold } from "../game/gadgetRarity";
import { isGameAreaUnlocked } from "../game/progression";
import { pauseGameState } from "../game/gamePause";
import { exportGame, resetGame, saveGame } from "../game/save";
import type { ReputationSpending } from "../game/reputation";
import {
  selectAvailableContacts,
  selectActiveEmail,
  selectContactsAwaitingEmail,
  selectSentEmails,
} from "../game/selectors";
import type {
  AnnualPlan,
  AcquisitionEvent,
  CollaboratorAssignment,
  CollaboratorMasteryRole,
  FormId,
  FormTrainingStartMode,
  GadgetProductId,
  GadgetWorkOrder,
  GameState,
  RockPaperScissorsChoice,
  ReptileSector,
  SchoolFoundationDetails,
  TournamentResult,
  UpgradeId,
} from "../game/types";
import { APP_VERSION } from "../shared/appVersion";
import { GameFeedbackLayer } from "../features/feedback/GameFeedbackLayer";
import { AchievementToast } from "../features/feedback/AchievementToast";
import type { LudoWikiSection } from "../features/ludowiki/LudoWikiView";
import type { MomentContent } from "../features/moments/momentContent";
import { clearIncidentsAttempt, readIncidentsAttempt } from "../features/tournaments/reptileUi";
import { getReptileSectorForRole } from "../game/reptileSectors";
import { currentSuperbaEdition, getReptileArchive } from "../game/superbaHistory";
import { getTickStepMs, useAppPreferences } from "./useAppPreferences";
import { GraphicsMonitor } from "./GraphicsMonitor";
import { SchoolVisit } from "./SchoolVisit";
import { isAdminMode } from "./adminMode";
import { getMaxGameSpeed } from "../content/upgrades";
import { getPlayerGameSpeed } from "../game/upgradeFlow";

const StableTitleBar = memo(TitleBar);
const StableAppRail = memo(AppRail);
const StableFolderPane = memo(FolderPane);
const StableMessageList = memo(MessageList);
const StableSentMailDetail = memo(SentMailDetail);
const StableComposer = memo(Composer);
// Only the mail (a new game's first page) is in the main chunk: every other page and the
// full-screen layers load on demand, and preloadLazyViews fetches them while idle,
// so the first click does not wait. Faster start on slow processors.
const lazyViewLoaders = {
  admin: () => import("../features/admin/AdminEmailView").then((module) => ({ default: module.AdminEmailView })),
  tournaments: () => import("../features/tournaments/TournamentsView").then((module) => ({ default: module.TournamentsView })),
  gadgets: () => import("../features/gadgets/GadgetsView").then((module) => ({ default: module.GadgetsView })),
  ludowiki: () => import("../features/ludowiki/LudoWikiView").then((module) => ({ default: module.LudoWikiView })),
  people: () => import("../features/people/PeopleView").then((module) => ({ default: module.PeopleView })),
  upgrades: () => import("../features/upgrades/UpgradesView").then((module) => ({ default: module.UpgradesView })),
  events: () => import("../features/events/EventsView").then((module) => ({ default: module.EventsView })),
  network: () => import("../features/network/NetworkView").then((module) => ({ default: module.NetworkView })),
  moment: () => import("../features/moments/MomentLayer").then((module) => ({ default: module.MomentLayer })),
  ritual: () => import("../features/tournaments/CthulhuRitual").then((module) => ({ default: module.CthulhuRitual })),
  planning: () => import("../features/annual/PlanningLayer").then((module) => ({ default: module.PlanningLayer })),
  annualReport: () => import("../features/annual/AnnualReportLayer").then((module) => ({ default: module.AnnualReportLayer })),
  finalDuel: () => import("../features/tournaments/FinalDuelLayer").then((module) => ({ default: module.FinalDuelLayer })),
  reptileDay: () => import("../features/tournaments/ReptileDayLayer").then((module) => ({ default: module.ReptileDayLayer })),
  reptileIncidents: () => import("../features/tournaments/ReptileIncidentsLayer").then((module) => ({ default: module.ReptileIncidentsLayer })),
};
const AdminEmailView = lazy(reloadOnStaleChunk(lazyViewLoaders.admin));
const TournamentsView = lazy(reloadOnStaleChunk(lazyViewLoaders.tournaments));
const GadgetsView = lazy(reloadOnStaleChunk(lazyViewLoaders.gadgets));
const LudoWikiView = lazy(reloadOnStaleChunk(lazyViewLoaders.ludowiki));
const PeopleView = lazy(reloadOnStaleChunk(lazyViewLoaders.people));
const UpgradesView = lazy(reloadOnStaleChunk(lazyViewLoaders.upgrades));
const EventsView = lazy(reloadOnStaleChunk(lazyViewLoaders.events));
const NetworkView = lazy(reloadOnStaleChunk(lazyViewLoaders.network));
const MomentLayer = lazy(reloadOnStaleChunk(lazyViewLoaders.moment));
const CthulhuRitual = lazy(reloadOnStaleChunk(lazyViewLoaders.ritual));
const PlanningLayer = lazy(reloadOnStaleChunk(lazyViewLoaders.planning));
const AnnualReportLayer = lazy(reloadOnStaleChunk(lazyViewLoaders.annualReport));
const FinalDuelLayer = lazy(reloadOnStaleChunk(lazyViewLoaders.finalDuel));
const ReptileDayLayer = lazy(reloadOnStaleChunk(lazyViewLoaders.reptileDay));
const ReptileIncidentsLayer = lazy(reloadOnStaleChunk(lazyViewLoaders.reptileIncidents));

/** Fetches the on-demand chunks one by one once the page is idle. */
function preloadLazyViews(): () => void {
  let cancelled = false;
  const loaders = Object.values(lazyViewLoaders);
  const idle = (callback: () => void) => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(callback, { timeout: 5_000 });
    } else {
      window.setTimeout(callback, 1_000);
    }
  };
  const next = () => {
    const loader = loaders.shift();
    if (cancelled || !loader) return;
    // A failed preload is retried, with the stale-chunk reload, on the real click.
    loader().catch(() => undefined).finally(() => idle(next));
  };
  idle(next);
  return () => {
    cancelled = true;
  };
}
const BOSS_KEY = "F9";
const StableUpgradesView = memo(UpgradesView);
const StableEventsView = memo(EventsView);
const StablePeopleView = memo(PeopleView);
const StableTournamentsView = memo(TournamentsView);
const StableGadgetsView = memo(GadgetsView);
const StableLudoWikiView = memo(LudoWikiView);
const StableOverviewView = memo(OverviewView);
const StableNetworkView = memo(NetworkView);
const StableDayPanel = memo(DayPanel);

function targetConsumesKeyboard(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest("button, input, textarea, select, a, [contenteditable='true']"));
}

function isWindowsKey(event: KeyboardEvent): boolean {
  return (
    event.key === "Meta" ||
    event.key === "OS" ||
    event.key === "Win" ||
    event.key === "Shift" ||
    event.code === "MetaLeft" ||
    event.code === "MetaRight" ||
    event.code === "ShiftLeft" ||
    event.code === "ShiftRight"
  );
}

export function App() {
  // Solo l'azzeramento ricrea la sessione, comprese le pause e la navigazione.
  const [session, setSession] = useState<{ id: number; initialState?: GameState }>({ id: 0 });
  const resetSave = useCallback(() => {
    const initialState = resetGame();
    setSession(({ id }) => ({ id: id + 1, initialState }));
  }, []);
  return <GameSession key={session.id} initialState={session.initialState} onReset={resetSave} />;
}

function GameSession({ initialState, onReset }: { initialState?: GameState; onReset: () => void }) {
  const {
    reduceMotion, setReduceMotion, darkMode, setDarkMode,
    adaptiveGraphics, setAdaptiveGraphics, showFps, setShowFps,
  } = useAppPreferences();
  const {
    state,
    dispatch,
    getGameNow,
    getWallNow,
    getPersistableState,
    rememberMusic,
    gameSpeed,
    uiUpdateIntervalMs,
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
  } = useGameEngine({ initialState, cadenceMs: getTickStepMs(darkMode, reduceMotion) });
  const phone = usePhone();
  useEffect(() => phone ? undefined : preloadLazyViews(), [phone]);
  const [focusGadgetStaff, setFocusGadgetStaff] = useState(false);
  const [schoolPage, setSchoolPage] = useState<SchoolPage>("gym");
  const gameStateStore = useGameStateStore(state);
  const [view, setView] = useState<AppView>(() => isGameAreaUnlocked("contacts", state) ? "contacts" : "mail");
  const [upgradeSection, setUpgradeSection] = useState<UpgradeSection>("upgrades");
  const [musicSession, setMusicSession] = useState(0);
  const [mailFolder, setMailFolder] = useState<MailFolder>("inbox");
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [selectedSentEmailId, setSelectedSentEmailId] = useState<string | null>(null);
  const [contactsDialogOpen, setContactsDialogOpen] = useState(false);
  const [showMailList, setShowMailList] = useState(false);
  const composerBody = useRef<HTMLDivElement>(null);
  const compactMail = useMediaQuery("(max-width: 1007px)", false);
  const listingMail = compactMail && showMailList;
  const openContacts = useCallback(() => setContactsDialogOpen(true), []);
  const closeContacts = useCallback(() => setContactsDialogOpen(false), []);

  useEffect(() => {
    // Boss key: F9 swaps between Modalità Onde (dark) and the Outlook camouflage (light).
    const handleBossKey = (event: KeyboardEvent) => {
      if (event.key !== BOSS_KEY || event.repeat) return;
      event.preventDefault();
      setDarkMode((enabled) => !enabled);
    };
    window.addEventListener("keydown", handleBossKey);
    return () => window.removeEventListener("keydown", handleBossKey);
  }, [setDarkMode]);
  const tournamentMessagesVisible = isGameAreaUnlocked("tournaments", state);
  const visibleInboxMessages = useMemo(
    () => tournamentMessagesVisible
      ? state.messages
      : state.messages.filter((message) => getMessageThreadKey(message) !== "tournaments"),
    [state.messages, tournamentMessagesVisible],
  );
  const selectedMessage = useMemo(
    () => visibleInboxMessages.find((message) => message.id === selectedMessageId) ?? getGymMail(selectedMessageId),
    [selectedMessageId, visibleInboxMessages],
  );
  const selectedSentEmail = useMemo(() => {
    if (mailFolder !== "sent") return undefined;
    // Se l'invito aperto passa nello storico, mostra l'ultimo ancora consultabile.
    const sent = selectSentEmails(state.emails);
    return sent.find((email) => email.id === selectedSentEmailId) ?? sent[0];
  }, [mailFolder, selectedSentEmailId, state.emails]);
  const hasActiveGadgetMinigame = state.unlocks.gadget &&
    (state.gadgets.minigame?.status === "running" ||
      state.gadgets.minigame?.status === "result");
  const reptile = state.tournaments.reptile;
  const reptileEdition = reptile.activeEdition;
  const reptileMinigameRunning = reptileEdition?.minigame.status === "running";
  // An attempt is live only if it started in this page: after a reload it closes with its points.
  const [reptileAttemptLive, setReptileAttemptLive] = useState(false);
  const [reptileTutorialOpen, setReptileTutorialOpen] = useState(false);
  const [reptileDayReplay, setReptileDayReplay] = useState(false);
  const reptileDayResult = reptile.latestRecap && (reptile.unseenRecap || reptileDayReplay)
    ? reptile.latestRecap
    : undefined;
  const hasBlockingReptileFlow = (reptileMinigameRunning && reptileAttemptLive) ||
    (reptileTutorialOpen && Boolean(reptileEdition)) ||
    reptileDayResult !== undefined;
  const activeView: AppView = hasActiveGadgetMinigame
    ? "gadget"
    : view === "ludowiki"
      ? isAdminMode || state.achievements.length > 0 ? view : "mail"
    : view === "admin"
      ? isAdminMode
        ? view
        : "mail"
      : isGameAreaUnlocked(view, state)
        ? view
        : "mail";

  useEffect(() => {
    crashReporter.updateView(activeView);
  }, [activeView]);
  const navigateForTutorial = useCallback((targetView: string) => {
    if (targetView !== "mail" && targetView !== "contacts") return;
    setShowMailList(false);
    setView(targetView);
    if (targetView !== "mail") return;
    setMailFolder("inbox");
    setSelectedMessageId(null);
    setSelectedSentEmailId(null);
  }, []);
  const [equipmentOpen, setEquipmentOpen] = useState(false);
  const [reptileOpen, setReptileOpen] = useState(false);
  const tutorial = useTutorialController({
    state,
    activeView,
    equipmentOpen,
    reptileOpen,
    dispatch,
    onNavigate: navigateForTutorial,
  });

  // «La mia giornata» below 1441px is a column the player opens and closes (G2, 07/10);
  // the choice survives reloads and the tutorial opens it when it points at it.
  const [phoneDay, setPhoneDay] = useState(false);
  const [desktopDay, setDesktopDay] = useState(
    () => localStorage.getItem(STORAGE_KEYS.dayPanelOpen) === "true",
  );
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.dayPanelOpen, String(desktopDay));
  }, [desktopDay]);
  const dayPanelOpen = phone ? phoneDay : desktopDay;
  const toggleDayPanel = useCallback(() => {
    if (phone) setPhoneDay(open => !open);
    else setDesktopDay(open => !open);
  }, [phone]);
  const openDayPanel = useCallback(() => phone ? setPhoneDay(true) : setDesktopDay(true), [phone]);
  const dayPanelAlwaysOpen = useMediaQuery(DAY_PANEL_MEDIA_QUERY, true);
  const closeDayPanel = useCallback(() => phone ? setPhoneDay(false) : setDesktopDay(false), [phone]);
  const tutorialTargets = tutorial.activeStep && resolveTutorialRegions(tutorial.activeStep.focusRegions, tutorial.context);
  const tutorialShowsDay = Boolean(tutorialTargets?.includes("day-panel"));
  const draftNeedsSpace = compactMail && tutorial.activeScene?.id === "first-invitation";
  const dayPanelShown = tutorialShowsDay || (dayPanelOpen && !draftNeedsSpace);
  const phoneUpdates = usePhoneDayUpdates(phone, state, getGameNow);
  const dayPanelToggle = useMemo(
    () => <DayPanelToggle open={dayPanelShown} onToggle={toggleDayPanel} phoneUpdates={phoneUpdates} />,
    [dayPanelShown, toggleDayPanel, phoneUpdates],
  );

  useLayoutEffect(() => {
    setTutorialPaused(tutorial.shouldPauseGame);
  }, [setTutorialPaused, tutorial.shouldPauseGame]);

  useLayoutEffect(() => {
    setGadgetPaused(state.gadgets.minigame?.status === "running");
  }, [setGadgetPaused, state.gadgets.minigame?.status]);

  useLayoutEffect(() => {
    setReptilePaused(hasBlockingReptileFlow);
  }, [hasBlockingReptileFlow, setReptilePaused]);

  const activeMoment = reptileDayResult ? undefined : state.moments.queue[0];
  // A scene replayed from LudoWiki › Scene or the Ludodex; queued moments go first.
  const [replayedMoment, setReplayedMoment] = useState<{ content: MomentContent; key: number }>();
  const replayMoment = useCallback((content: MomentContent) => setReplayedMoment({ content, key: Date.now() }), []);
  const closeReplayedMoment = useCallback(() => setReplayedMoment(undefined), []);
  const ritual = state.finale?.ritual;
  const showsMoment = !!ritual || activeMoment !== undefined || replayedMoment !== undefined;
  useLayoutEffect(() => {
    setMomentPaused(showsMoment);
  }, [showsMoment, setMomentPaused]);
  const dismissMoment = useCallback(() => dispatch({ type: "DISMISS_MOMENT" }), [dispatch]);
  // Pianificazione delle Onde (inizio luglio) e Report annuale: il gioco resta in pausa finché sono aperti.
  // A save opened before the first Torneo Scolastico (build of 08/10 pomeriggio) waits for it too.
  const planningOpen = state.annual?.planningOpen === true && isAnnualPlanningUnlocked(state);
  const [annualReportOpen, setAnnualReportOpen] = useState(false);
  const openAnnualReport = useCallback(() => setAnnualReportOpen(true), []);
  const closeAnnualReport = useCallback(() => setAnnualReportOpen(false), []);
  const showsAnnual = planningOpen || annualReportOpen;
  useLayoutEffect(() => {
    setPlanningPaused(showsAnnual);
  }, [showsAnnual, setPlanningPaused]);
  const setAnnualPlanning = useCallback(
    (enabled: boolean) => dispatch({ type: "SET_ANNUAL_PLANNING", enabled }),
    [dispatch],
  );
  const planningToggle = isAnnualPlanningUnlocked(state)
    ? { enabled: state.annual?.planningDisabled !== true, onChange: setAnnualPlanning }
    : undefined;
  // The planning tutorial points at the window itself: both stay on screen.
  const planningTutorial = tutorial.activeScene?.id === ANNUAL_PLANNING_TUTORIAL_SCENE_ID;
  const confirmAnnualPlan = useCallback(
    (plan: AnnualPlan) => dispatch({ type: "CONFIRM_ANNUAL_PLAN", plan, now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const playerGameSpeed = getPlayerGameSpeed(state);
  const maxGameSpeed = getMaxGameSpeed(state.upgrades);
  const changeGameSpeed = useCallback(
    (speed: number) => dispatch({ type: "SET_GAME_SPEED", speed }),
    [dispatch],
  );
  // A snapshot: the result may leave the detailed history while the final plays.
  const [watchedFinal, setWatchedFinal] = useState<TournamentResult>();
  const closeFinal = useCallback(() => setWatchedFinal(undefined), []);
  // A new key remounts Tornei on the result even when it is already open.
  const [tournamentFocus, setTournamentFocus] = useState<{ resultId?: string; cthulhu?: boolean; key: number }>();
  const showFinalResults = useCallback(() => {
    if (!watchedFinal) return;
    const resultId = watchedFinal.id;
    setPhoneDay(false);
    setTournamentFocus((previous) => ({ resultId, key: (previous?.key ?? 0) + 1 }));
    setWatchedFinal(undefined);
    setView("tournaments");
  }, [watchedFinal]);
  // From the rail Tornei opens as usual: the focus served its one visit.
  // The achievement toast opens LudoWiki › Traguardi; the key remounts the view if it is already open.
  const [wikiEntry, setWikiEntry] = useState<{ section: LudoWikiSection; key: number }>({ section: "ludodex", key: 0 });
  const changeView = useCallback((next: AppView) => {
    setPhoneDay(false);
    setSchoolPage("gym");
    setFocusGadgetStaff(false);
    setUpgradeSection("upgrades");
    setShowMailList(false);
    setTournamentFocus((focus) => focus && { key: focus.key });
    setWikiEntry((entry) => ({ ...entry, section: "ludodex" }));
    setView(next);
  }, []);
  const openGadgetStaff = useCallback(() => {
    changeView("contacts");
    setFocusGadgetStaff(true);
  }, [changeView]);
  const openMusicShop = useCallback(() => {
    changeView("upgrades");
    setUpgradeSection("music");
  }, [changeView]);
  const openCthulhu = useCallback(() => {
    setTournamentFocus((previous) => ({ cthulhu: true, key: (previous?.key ?? 0) + 1 }));
    setView("tournaments");
  }, []);
  const challengeCthulhu = useCallback((contactIds: string[]) => {
    dispatch({ type: "CHALLENGE_CTHULHU", contactIds, now: getGameNow() });
  }, [dispatch, getGameNow]);
  const resolveCthulhu = useCallback(() => {
    // Anche dopo una riapertura, sotto il verdetto si ritrova il resoconto.
    if (view !== "tournaments") openCthulhu();
    dispatch({ type: "RESOLVE_CTHULHU", now: getGameNow() });
  }, [dispatch, getGameNow, openCthulhu, view]);
  const openAchievements = useCallback(() => {
    setTournamentFocus((focus) => focus && { key: focus.key });
    setWikiEntry((entry) => ({ section: "achievements", key: entry.key + 1 }));
    setView("ludowiki");
  }, []);
  const tournamentResults = state.tournaments.results;
  const watchFinal = useCallback(
    (resultId: string) => setWatchedFinal(tournamentResults.find((result) => result.id === resultId)),
    [tournamentResults],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        activeView !== "mail" ||
        mailFolder !== "inbox" ||
        selectedMessage !== undefined ||
        contactsDialogOpen ||
        document.getElementById("jukebox-panel") ||
        listingMail ||
        !state.profile.displayName.trim() ||
        tutorial.isBlockingInput ||
        showsMoment ||
        showsAnnual ||
        watchedFinal !== undefined ||
        event.repeat ||
        event.key === BOSS_KEY ||
        isWindowsKey(event) ||
        targetConsumesKeyboard(event.target)
      )
        return;
      dispatch({ type: "WRITE", now: getGameNow() });
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    showsMoment,
    showsAnnual,
    watchedFinal,
    activeView,
    contactsDialogOpen,
    listingMail,
    dispatch,
    getGameNow,
    mailFolder,
    selectedMessage,
    state.profile.displayName,
    tutorial.isBlockingInput,
  ]);

  const write = useCallback(
    () => dispatch({ type: "WRITE", now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const sendEmail = useCallback(
    () => dispatch({ type: "SEND_EMAIL", now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const buyOfficialSwords = useCallback(
    (amount: 1 | 10 | 100) =>
      dispatch({ type: "BUY_OFFICIAL_SWORD", amount, now: getGameNow() }),
    [dispatch, getGameNow],
  );

  const openComposer = useCallback(() => {
    setShowMailList(false);
    setView("mail");
    setMailFolder("inbox");
    setSelectedMessageId(null);
    // Let the draft mount before returning keyboard input to it.
    requestAnimationFrame(() => composerBody.current?.focus({ preventScroll: true }));
  }, []);
  const writeFromDay = useCallback(() => {
    closeDayPanel();
    openComposer();
  }, [closeDayPanel, openComposer]);
  const selectMessage = useCallback((messageId: string | null, options?: { keepListOpen: boolean }) => {
    if (messageId === null && !options?.keepListOpen) return openComposer();
    if (!options?.keepListOpen) setShowMailList(false);
    if (messageId && !getGymMail(messageId)) dispatch({ type: "MARK_MESSAGE_READ", messageId });
    setSelectedMessageId(messageId);
  }, [dispatch, openComposer]);
  const selectSentEmail = useCallback((id: string) => {
    setSelectedSentEmailId(id);
    setShowMailList(false);
  }, []);
  const selectFolder = useCallback((folder: MailFolder) => {
    setMailFolder(folder);
    setSelectedMessageId(null);
    setSelectedSentEmailId(null);
  }, []);
  const setContactEmailPriority = useCallback((contactId: string) => {
    dispatch({ type: "SET_CONTACT_EMAIL_PRIORITY", contactId });
  }, [dispatch]);
  const exportSave = useCallback(() => {
    const blob = new Blob([exportGame(getPersistableState())], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `ludoclicker-${Date.now()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }, [getPersistableState]);
  const importSave = useCallback((checked: GameState) => {
    // Anche il tempo trascorso nella conferma resta fuori dai timer della partita.
    const now = Date.now();
    const imported = pauseGameState(checked, now);
    if (!saveGame(imported, now)) return false;
    dispatch({ type: "REPLACE_STATE", state: imported });
    setMusicSession((session) => session + 1);
    setUpgradeSection("upgrades");
    return true;
  }, [dispatch]);
  const updateProfileName = useCallback((displayName: string) => {
    dispatch({ type: "UPDATE_PROFILE_NAME", displayName });
  }, [dispatch]);
  const foundSchool = useCallback((details: SchoolFoundationDetails, spending: ReputationSpending) => {
    dispatch({ type: "FOUND_SCHOOL", details, spending, now: getGameNow() });
    openComposer();
  }, [dispatch, getGameNow, openComposer]);
  const forceGameUpdate = useCallback(() => {
    if (!saveNow()) return;
    const updateUrl = new URL(window.location.href);
    updateUrl.searchParams.set("refresh", Date.now().toString());
    window.location.replace(updateUrl);
  }, [saveNow]);

  const openMembers = useCallback(() => {
    setPhoneDay(false);
    setFocusGadgetStaff(false);
    setSchoolPage("members");
    setView("contacts");
  }, []);

  const home = isGameAreaUnlocked("contacts", state) ? "contacts" : "mail";
  usePhoneBack(activeView !== home && !tutorial.activeScene && !hasActiveGadgetMinigame && !hasBlockingReptileFlow,
    () => changeView(home));
  usePhoneBack(activeView === "upgrades" && upgradeSection !== "upgrades", () => setUpgradeSection("upgrades"));
  usePhoneBack(activeView === "contacts" && focusGadgetStaff, () => changeView("gadget"));
  usePhoneBack(activeView === "contacts" && schoolPage !== "gym", () => setSchoolPage("gym"));
  usePhoneBack(activeView === "mail" && (listingMail || Boolean(selectedMessage || selectedSentEmail)), () => {
    if (listingMail) openComposer();
    else setShowMailList(true);
  });
  usePhoneBack(phoneDay, closeDayPanel);
  usePhoneBack(equipmentOpen, () => setEquipmentOpen(false));
  usePhoneBack(contactsDialogOpen, closeContacts);
  usePhoneBack(annualReportOpen, closeAnnualReport);
  usePhoneBack(Boolean(replayedMoment && !activeMoment), closeReplayedMoment);
  usePhoneBack(reptileTutorialOpen, () => setReptileTutorialOpen(false));
  usePhoneBack(Boolean(watchedFinal), closeFinal);
  usePhoneBack(!!activeMoment && activeMoment !== FINALE_MOMENT && !ritual, dismissMoment);
  const markAllMessagesRead = useCallback(
    () => dispatch({ type: "MARK_ALL_MESSAGES_READ" }),
    [dispatch],
  );
  const setAutomaticEmailSending = useCallback(
    (enabled: boolean) =>
      dispatch({ type: "SET_AUTOMATIC_EMAIL_SENDING", enabled, now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const setAutomaticTeaching = useCallback(
    (enabled: boolean) => dispatch({ type: "SET_AUTOMATIC_TEACHING", enabled }),
    [dispatch],
  );
  const buyUpgrade = useCallback(
    (upgradeId: UpgradeId) => dispatch({ type: "BUY_UPGRADE", upgradeId, now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const buyAllUpgrades = useCallback(
    () => dispatch({ type: "BUY_ALL_UPGRADES", now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const buyMusic = useCallback((albumId: string, trackId?: string) =>
    dispatch({ type: "BUY_MUSIC", albumId, trackId, now: getGameNow() }), [dispatch, getGameNow]);
  const buyAppearance = useCallback((itemId: string) =>
    dispatch({ type: "BUY_APPEARANCE", itemId, now: getGameNow() }), [dispatch, getGameNow]);
  const favoriteMusic = useCallback((trackId: string) =>
    dispatch({ type: "TOGGLE_MUSIC_FAVORITE", trackId, now: getGameNow() }), [dispatch, getGameNow]);
  const startAcquisitionEvent = useCallback(
    (definitionId: AcquisitionEvent["definitionId"]) =>
      dispatch({ type: "START_ACQUISITION_EVENT", definitionId, now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const cancelAcquisitionEvent = useCallback(
    (eventId: string) =>
      dispatch({ type: "CANCEL_ACQUISITION_EVENT", eventId, now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const assignCollaborator = useCallback(
    (collaboratorId: string, assignment: CollaboratorAssignment) =>
      dispatch({ type: "ASSIGN_COLLABORATOR", collaboratorId, assignment, now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const incrementCollaboratorAssignment = useCallback(
    (assignment: CollaboratorMasteryRole) =>
      dispatch({ type: "INCREMENT_COLLABORATOR_ASSIGNMENT", assignment }),
    [dispatch],
  );
  const decrementCollaboratorAssignment = useCallback(
    (assignment: CollaboratorMasteryRole) =>
      dispatch({ type: "DECREMENT_COLLABORATOR_ASSIGNMENT", assignment }),
    [dispatch],
  );
  const toggleAutomaticAssignment = useCallback(
    (enabled: boolean) => dispatch({ type: "SET_AUTOMATIC_ASSIGNMENT", enabled }),
    [dispatch],
  );
  const changeAutomaticShare = useCallback(
    (assignment: CollaboratorMasteryRole, level: number) =>
      dispatch({ type: "CHANGE_AUTOMATIC_SHARE", assignment, level }),
    [dispatch],
  );
  const startTraining = useCallback(
    (personId: string, formId: FormId, mode?: FormTrainingStartMode) =>
      dispatch({
        type: "START_FORM_TRAINING",
        personId,
        formId,
        now: getGameNow(),
        ...(mode ? { mode } : {}),
      }),
    [dispatch, getGameNow],
  );
  const bookTechnicianCourse = useCallback(
    (collaboratorId: string, formId: FormId) =>
      dispatch({ type: "BOOK_TECHNICIAN_COURSE", collaboratorId, formId, now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const startQuickTeacherTraining = useCallback(
    (kind: "instructor" | "technician", max?: boolean) =>
      dispatch({ type: "START_QUICK_TEACHER_TRAINING", kind, max, now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const toggleMemberFavorite = useCallback(
    (contactId: string) => dispatch({ type: "TOGGLE_MEMBER_FAVORITE", contactId }),
    [dispatch],
  );
  const setMemberAppearance = useCallback<ApplyAppearance>(
    (contactId, appearance) => dispatch({ type: "SET_MEMBER_APPEARANCE", contactId, appearance }),
    [dispatch],
  );
  const petVedetta = useCallback(
    () => dispatch({ type: "PET_VEDETTA", now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const cancelMemberEnrollment = useCallback(
    (contactId: string) => dispatch({ type: "CANCEL_MEMBER_ENROLLMENT", contactId }),
    [dispatch],
  );
  const startChronicles = useCallback(
    (contactIds: string[]) =>
      dispatch({ type: "START_CHRONICLES_TOURNAMENT", contactIds, now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const playChroniclesHand = useCallback(
    (choice: RockPaperScissorsChoice) =>
      dispatch({ type: "PLAY_CHRONICLES_HAND", choice, now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const addAdminContacts = useCallback(
    (amount: number) => dispatch({ type: "ADMIN_ADD_CONTACTS", amount }),
    [dispatch],
  );
  const addAdminMembers = useCallback(
    (amount: number) => dispatch({ type: "ADMIN_ADD_MEMBERS", amount }),
    [dispatch],
  );
  const addAdminEuros = useCallback(
    (amount: number) => dispatch({ type: "ADMIN_ADD_EUROS", amount }),
    [dispatch],
  );
  const addAdminSwords = useCallback(
    (amount: number) => dispatch({ type: "ADMIN_ADD_SWORDS", amount }),
    [dispatch],
  );
  const advanceAdminMonth = useCallback(
    () => dispatch({ type: "ADMIN_ADVANCE_MONTH", now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const scheduleAdminLegendaryTrial = useCallback(
    () => dispatch({ type: "ADMIN_SCHEDULE_LEGENDARY_TRIAL", now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const maintainEquipment = useCallback(
    () => dispatch({ type: "MAINTAIN_EQUIPMENT", now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const resetAdminGadgetSales = useCallback(
    () => dispatch({ type: "ADMIN_RESET_GADGET_SALES" }),
    [dispatch],
  );
  const organizeReptile = useCallback(
    () => dispatch({ type: "ORGANIZE_REPTILE", now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const cancelReptile = useCallback(
    () => dispatch({ type: "CANCEL_REPTILE", now: getGameNow() }),
    [dispatch, getGameNow],
  );
  const playReptileMinigame = useCallback(() => {
    setReptileTutorialOpen(false);
    setReptileAttemptLive(true);
    dispatch({ type: "START_REPTILE_MINIGAME", now: getGameNow() });
  }, [dispatch, getGameNow]);
  const completeReptileMinigame = useCallback((score: number, available: number) => {
    if (reptileEdition) clearIncidentsAttempt(reptileEdition.id);
    setReptileAttemptLive(false);
    dispatch({ type: "COMPLETE_REPTILE_MINIGAME", score, available, now: getGameNow() });
  }, [dispatch, getGameNow, reptileEdition]);
  const openReptileTutorial = useCallback(() => setReptileTutorialOpen(true), []);
  const closeReptileTutorial = useCallback(() => setReptileTutorialOpen(false), []);
  const replayReptileDay = useCallback(() => setReptileDayReplay(true), []);
  const closeReptileDay = useCallback(() => {
    setReptileDayReplay(false);
    if (reptile.unseenRecap) dispatch({ type: "DISMISS_REPTILE_RECAP" });
  }, [dispatch, reptile.unseenRecap]);
  useEffect(() => {
    if (!reptileMinigameRunning || reptileAttemptLive || !reptileEdition) return;
    const attempt = readIncidentsAttempt(reptileEdition.id);
    clearIncidentsAttempt(reptileEdition.id);
    dispatch({ type: "COMPLETE_REPTILE_MINIGAME", ...attempt, now: getGameNow() });
  }, [dispatch, getGameNow, reptileAttemptLive, reptileEdition, reptileMinigameRunning]);
  const reptileNames = useMemo(() => {
    const names: Partial<Record<ReptileSector, string[]>> = {};
    for (const collaborator of state.collaborators) {
      const sector = getReptileSectorForRole(collaborator.assignment);
      if (!sector) continue;
      (names[sector] ??= []).push(collaborator.displayName.split(" ")[0]);
    }
    return names;
  }, [state.collaborators]);
  const startGadgetProject = useCallback(
    (productId: GadgetProductId) => dispatch({
      type: "START_GADGET_PROJECT",
      productId,
      now: getGameNow(),
    }),
    [dispatch, getGameNow],
  );
  const startGadgetRevision = useCallback(
    (productId: GadgetProductId) => dispatch({
      type: "START_GADGET_REVISION",
      productId,
      now: getGameNow(),
    }),
    [dispatch, getGameNow],
  );
  const queueGadgetWork = useCallback(
    (order: GadgetWorkOrder) => dispatch({ type: "QUEUE_GADGET_WORK", order }),
    [dispatch],
  );
  const editGadgetQueue = useCallback(
    (productId: GadgetProductId, change: "first" | "remove") =>
      dispatch({ type: "EDIT_GADGET_QUEUE", productId, change }),
    [dispatch],
  );
  const startGadgetMinigame = useCallback(
    (productId: GadgetProductId) => dispatch({
      type: "START_GADGET_MINIGAME",
      productId,
    }),
    [dispatch],
  );
  const skipGadgetMinigame = useCallback(
    (productId: GadgetProductId) => dispatch({ type: "SKIP_GADGET_MINIGAME", productId }),
    [dispatch],
  );
  const completeGadgetMinigame = useCallback(
    (productId: GadgetProductId, score: number) => dispatch({
      type: "COMPLETE_GADGET_MINIGAME",
      productId,
      score,
    }),
    [dispatch],
  );
  const dismissGadgetMinigameResult = useCallback(
    (productId: GadgetProductId) => {
      setView("gadget");
      dispatch({
        type: "DISMISS_GADGET_MINIGAME_RESULT",
        productId,
      });
    },
    [dispatch],
  );

  // La griglia dipende dalla vista, senza interrogare le scene animate della Scuola.
  const mailOpen = activeView === "mail";
  const showMessageList = mailOpen && (!compactMail || listingMail);
  const showFolderPane = showMessageList && !phone;
  const needsName = !state.profile.displayName.trim();
  // Le scene sovrapposte non devono cambiare il livello della pagina sottostante.
  const graphicsView = hasBlockingReptileFlow ? "reptile"
    : watchedFinal ? "duel"
    : showsMoment ? "moment"
    : showsAnnual ? "annual"
    : tutorial.activeScene ? "tutorial"
    : hasActiveGadgetMinigame ? "rhythm"
    : phone && activeView === "contacts" ? schoolPage
    : activeView;
  const game = needsName ? null : (
    <GameStateStoreProvider value={gameStateStore}>
    <MusicProvider key={musicSession} collection={state.music} completed={!!state.finale?.completato}
      unlocked={state.upgrades.jukebox > 0} onSessionChange={rememberMusic}
      darkMode={darkMode} favorite={favoriteMusic} openShop={openMusicShop}
      blocked={showsMoment || showsAnnual || tutorial.isBlockingInput || hasBlockingReptileFlow || hasActiveGadgetMinigame || !!watchedFinal}>
    <GameTimeProvider
      getNow={getGameNow}
      getWallNow={getWallNow}
      isPaused={isPaused}
      speed={gameSpeed}
      updateIntervalMs={uiUpdateIntervalMs}
    >
      <div
        className="application-shell"
        style={{
          "--school-accent": state.school.accentColor,
          // Bars glide for exactly one update, so they move without stopping.
          "--progress-transition-duration": `${uiUpdateIntervalMs}ms`,
        } as CSSProperties}
      >
        {!phone && <>
          <GameFeedbackLayer />
          <AchievementToast onOpen={openAchievements} />
        </>}
        <StableTitleBar
          jukeboxUnlocked={state.upgrades.jukebox > 0}
          currentMonth={state.school.currentMonth}
          nextMonthAt={state.school.nextFeeAt}
          contactsAwaitingEmail={selectContactsAwaitingEmail(state)}
          activeMembers={state.school.activeMembers}
          onOpenMembers={home === "contacts" && !hasActiveGadgetMinigame && !hasBlockingReptileFlow ? openMembers : undefined}
          onOpenContacts={openContacts}
          fame={state.school.fame}
          followers={state.unlocks.social ? state.school.followers : undefined}
          euros={state.school.euros}
          isPaused={isPaused}
          equipment={state.equipment}
          onTogglePause={togglePause}
          gameSpeed={playerGameSpeed}
          maxGameSpeed={maxGameSpeed}
          onChangeGameSpeed={changeGameSpeed}
          onMaintainEquipment={maintainEquipment}
          onBuyOfficialSwords={buyOfficialSwords}
          dayPanelToggle={dayPanelToggle}
          equipmentOpen={equipmentOpen || Boolean(tutorial.activeStep?.opensEquipment)}
          onEquipmentOpenChange={setEquipmentOpen}
        />
        <div
          className={`workspace${mailOpen ? "" : " overview-workspace"}${dayPanelShown ? " has-day-panel" : ""}`}
          data-mail-bar={mailOpen || undefined}
          data-folder-pane={showFolderPane || undefined}
        >
          <StableAppRail view={activeView} onChange={changeView}
            highlight={tutorialTargets?.find(target => target.endsWith("-navigation"))} />
          <Suspense fallback={phone ? <div className="phone-loading" role="status">Caricamento…</div> : null}>
          {/* Le altre scene condividono identificativi SVG con Scuola.
              Anche un cambio di scuola dal Network richiede una nuova sala. */}
          <SchoolVisit visible={activeView === "contacts"}
            retain={darkMode && !phone && !tutorial.activeScene &&
              (mailOpen || activeView === "upgrades" || activeView === "settings")}>
            <StablePeopleView
              focusGadgetStaff={focusGadgetStaff}
              page={phone && !tutorial.activeScene ? schoolPage : undefined}
              onPageChange={setSchoolPage}
              onOpenDay={openDayPanel}
              onCompose={openComposer}
              onOpenEvents={changeView}
              onAssign={assignCollaborator}
              onIncrementCollaboratorAssignment={incrementCollaboratorAssignment}
              onDecrementCollaboratorAssignment={decrementCollaboratorAssignment}
              onToggleAutomaticAssignment={toggleAutomaticAssignment}
              onChangeAutomaticShare={changeAutomaticShare}
              onStartTraining={startTraining}
              onBookTechnicianCourse={bookTechnicianCourse}
              onQuickTeacherTraining={startQuickTeacherTraining}
              onToggleAutomaticTeaching={setAutomaticTeaching}
              onToggleFavorite={toggleMemberFavorite}
              onApplyAppearance={setMemberAppearance}
              onCancelEnrollment={cancelMemberEnrollment}
              onPetVedetta={petVedetta}
              onOpenAnnualReport={openAnnualReport}
            />
          </SchoolVisit>
          {mailOpen ? (
            <>
              {phone ? (
                <PhoneMailBar
                  composing={!listingMail && mailFolder === "inbox" && !selectedMessage}
                  folder={mailFolder}
                  onCompose={openComposer}
                  onFolder={folder => { selectFolder(folder); setShowMailList(true); }}
                  onContacts={openContacts}
                  unread={visibleInboxMessages.filter(message => message.unread).length}
                  onRead={listingMail && mailFolder === "inbox" ? markAllMessagesRead : undefined}
                />
              ) : <CommandBar
                onCompose={openComposer}
                onOpenList={compactMail && !listingMail ? () => setShowMailList(true) : undefined}
                onMarkAllRead={markAllMessagesRead}
                canMarkAllRead={
                  mailFolder === "inbox" &&
                  visibleInboxMessages.some((message) => message.unread)
                }
              />}
              {showMessageList && (
                <>
                  {showFolderPane && <StableFolderPane
                    folder={mailFolder}
                    onSelectFolder={selectFolder}
                    onOpenContacts={openContacts}
                    onOpenMembers={openMembers}
                  />}
                  <StableMessageList
                    isPaused={isPaused}
                    folder={mailFolder}
                    selectedMessageId={selectedMessage?.id ?? null}
                    selectedSentEmailId={selectedSentEmail?.id ?? null}
                    onSelectMessage={selectMessage}
                    onSelectSentEmail={selectSentEmail}
                  />
                </>
              )}
              {listingMail ? null : mailFolder === "sent" ? (
                selectedSentEmail ? (
                  <StableSentMailDetail email={selectedSentEmail} />
                ) : (
                  <main className="empty-composer">
                    <Icon name="send" />
                    <h1>Nessuna email inviata</h1>
                    <p>Completa una campagna per visualizzarne qui il contenuto e lo stato.</p>
                  </main>
                )
              ) : selectedMessage ? (
                <MessageDetail message={selectedMessage} schoolName={state.school.name} onOpenArea={changeView} />
              ) : (
                <StableComposer
                  isPaused={isPaused}
                  bodyRef={composerBody}
                  onWrite={write}
                  onSend={sendEmail}
                  onAutomaticSendingChange={setAutomaticEmailSending}
                />
              )}
            </>
          ) : activeView === "upgrades" ? (
            <StableUpgradesView onBuyUpgrade={buyUpgrade} onBuyAllUpgrades={buyAllUpgrades}
              section={upgradeSection} onSectionChange={setUpgradeSection}
              onBuyMusic={buyMusic} onBuyAppearance={buyAppearance} />
          ) : activeView === "events" ? (
            <StableEventsView
              onStart={startAcquisitionEvent}
              onCancel={cancelAcquisitionEvent}
              onDialogOpenChange={setEventDialogPaused}
            />
          ) : activeView === "contacts" ? null : activeView === "tournaments" ? (
            <StableTournamentsView
              key={tournamentFocus?.key}
              focusResultId={tournamentFocus?.resultId}
              focusCthulhu={tournamentFocus?.cthulhu}
              onChallengeCthulhu={challengeCthulhu}
              tutorialTab={tutorial.activeStep?.tournamentTab}
              onReptileShownChange={setReptileOpen}
              gameSpeed={gameSpeed}
              onOpenAthletes={openMembers}
              onAssignCollaborator={assignCollaborator}
              onStartChronicles={startChronicles}
              onApplyAppearance={setMemberAppearance}
              onPlayChroniclesHand={playChroniclesHand}
              onOrganizeReptile={organizeReptile}
              onCancelReptile={cancelReptile}
              onPlayReptileMinigame={playReptileMinigame}
              onOpenReptileTutorial={openReptileTutorial}
              onReplayReptileDay={replayReptileDay}
            />
          ) : activeView === "gadget" ? (
            <StableGadgetsView
              onOpenStaff={openGadgetStaff}
              onStartProject={startGadgetProject}
              onStartRevision={startGadgetRevision}
              onQueue={queueGadgetWork}
              onEditQueue={editGadgetQueue}
              onStartMinigame={startGadgetMinigame}
              onSkipMinigame={skipGadgetMinigame}
              onCompleteMinigame={completeGadgetMinigame}
              onDismissMinigameResult={dismissGadgetMinigameResult}
              onPracticeRunningChange={setPracticePaused}
            />
          ) : activeView === "ludowiki" ? (
            <StableLudoWikiView key={wikiEntry.key} initialSection={wikiEntry.section} onReplayMoment={replayMoment} />
          ) : activeView === "network" ? (
            <StableNetworkView
              darkMode={darkMode}
              tutorialPanel={tutorialTargets?.includes("network-upgrades") ? "upgrades"
                : tutorialTargets?.includes("network-keeps") ? "keeps" : undefined}
              onFoundSchool={foundSchool}
              onFoundationOpenChange={setFoundationPaused}
              onOpenCthulhu={openCthulhu}
            />
          ) : activeView === "admin" ? (
            <AdminEmailView
              totalContacts={state.contacts.length}
              availableContacts={selectAvailableContacts(state)}
              activeMembers={state.school.activeMembers}
              euros={state.school.euros}
              totalSwords={state.equipment.totalSwords}
              availableSwords={getAvailableSwords(state.equipment)}
              damagedSwords={state.equipment.damagedSwords}
              currentMonth={state.school.currentMonth}
              availableLegendaryProfiles={
                getAvailableStandardLegendaryProfiles(state, getGameNow()).length
              }
              gadgetUnitsSold={Object.values(state.gadgets.products).reduce(
                (total, product) => total + getGadgetFamilyUnitsSold(product),
                0,
              )}
              gameSpeed={gameSpeed}
              onGameSpeedChange={setGameSpeed}
              onAddContacts={addAdminContacts}
              onAddMembers={addAdminMembers}
              onAddEuros={addAdminEuros}
              onAddSwords={addAdminSwords}
              onAdvanceMonth={advanceAdminMonth}
              onScheduleLegendaryTrial={scheduleAdminLegendaryTrial}
              onResetGadgetSales={resetAdminGadgetSales}
            />
          ) : (
            <StableOverviewView
              view={activeView}
              onExport={exportSave}
              onImport={importSave}
              onReset={onReset}
              onForceUpdate={forceGameUpdate}
              saveStatus={saveStatus}
              onSaveNow={saveNow}
              onUpdateProfileName={updateProfileName}
              darkMode={darkMode}
              onDarkModeChange={setDarkMode}
              reduceMotion={reduceMotion}
              onReduceMotionChange={setReduceMotion}
              adaptiveGraphics={adaptiveGraphics}
              onAdaptiveGraphicsChange={setAdaptiveGraphics}
              showFps={showFps}
              onShowFpsChange={setShowFps}
              onAnnualPlanningChange={setAnnualPlanning}
              onPracticeRunningChange={setPracticePaused}
            />
          )}
          </Suspense>
          <StableDayPanel
            phoneUpdates={phoneUpdates}
            onWatchFinal={watchFinal}
            open={dayPanelShown}
            onWrite={phone && dayPanelShown && !tutorial.activeScene && selectActiveEmail(state) ? writeFromDay : undefined}
            onClose={closeDayPanel}
          />
          {/* G4: avvisi only while the giornata is closed and nothing covers the game. */}
          {dayPanelAlwaysOpen || dayPanelShown || showsMoment || watchedFinal || hasBlockingReptileFlow || tutorial.activeScene ? null : (
            <DayAlerts onOpenDay={openDayPanel} onWatchFinal={watchFinal} />
          )}
        </div>
        <footer className="status-bar">
          <span>Tutti i messaggi sono aggiornati.</span>
          <span>Profilo: {state.profile.displayName}</span>
          <span>Connesso localmente</span>
          <GraphicsMonitor adaptive={adaptiveGraphics} showFps={showFps}
            scene={`${darkMode ? "onde" : "office"}-${phone ? "phone" : "desktop"}-${graphicsView}`} />
          <b>
            {state.school.name} · v{APP_VERSION}
          </b>
        </footer>
      </div>
      <Suspense fallback={null}>
      {watchedFinal ? <FinalDuelLayer result={watchedFinal} onClose={closeFinal} onShowResults={showFinalResults} /> : null}
      {reptileEdition && ((reptileMinigameRunning && reptileAttemptLive) || reptileTutorialOpen) ? (
        <ReptileIncidentsLayer
          key={reptileMinigameRunning ? "play" : "tutorial"}
          mode={reptileMinigameRunning ? "play" : "tutorial"}
          superba={state.network.superbaTournament ? currentSuperbaEdition(state) : undefined}
          editionId={reptileEdition.id}
          sectors={Object.keys(reptileEdition.bars) as ReptileSector[]}
          names={reptileNames}
          onFinish={completeReptileMinigame}
          onClose={closeReptileTutorial}
          onPlay={playReptileMinigame}
        />
      ) : null}
      {reptileDayResult ? (
        <ReptileDayLayer
          result={reptileDayResult}
          superba={reptileDayResult.superba ? getReptileArchive(state).at(-1)?.edition : undefined}
          city={state.school.city}
          onClose={closeReptileDay}
        />
      ) : null}
      {!showsMoment && !hasBlockingReptileFlow && (!tutorial.activeScene || planningTutorial) && planningOpen ? (
        <PlanningLayer
          state={state}
          now={state.automation.lastProcessedAt}
          onConfirm={confirmAnnualPlan}
          page={planningTutorial ? tutorial.activeStep?.planningPage : undefined}
          focusRegions={planningTutorial ? tutorialTargets ?? undefined : undefined}
          planningToggle={planningToggle}
        />
      ) : annualReportOpen && !planningOpen ? (
        <AnnualReportLayer
          state={state}
          now={state.automation.lastProcessedAt}
          onClose={closeAnnualReport}
          planningToggle={planningToggle}
        />
      ) : null}
      {contactsDialogOpen ? (
        <ContactPriorityDialog
          state={state}
          onPrioritize={setContactEmailPriority}
          onClose={closeContacts}
        />
      ) : null}
      {ritual ? (
        <CthulhuRitual state={state} ritual={ritual} dispatch={dispatch} resolve={resolveCthulhu}
          enabled={darkMode && !reduceMotion} />
      ) : activeMoment !== undefined ? (
        <MomentLayer key={activeMoment} state={state} momentKey={activeMoment} onDismiss={dismissMoment} />
      ) : replayedMoment ? (
        <MomentLayer key={replayedMoment.key} state={state} content={replayedMoment.content} onDismiss={closeReplayedMoment} />
      ) : tutorial.activeScene && tutorial.activeStep ? (
        <TutorialLayer
          scene={tutorial.activeScene}
          step={tutorial.activeStep}
          stepIndex={tutorial.activeStepIndex}
          context={tutorial.context}
          onContinue={tutorial.continueScene}
          onBack={tutorial.goBack}
          isReviewing={tutorial.isReviewing}
          onSkip={tutorial.skipScene}
        />
      ) : null}
      </Suspense>
    </GameTimeProvider>
    </MusicProvider>
    </GameStateStoreProvider>
  );
  return (
    <FirstDay needsName={needsName} enabled={darkMode && !reduceMotion} onSubmit={updateProfileName}>
      {game}
    </FirstDay>
  );
}
