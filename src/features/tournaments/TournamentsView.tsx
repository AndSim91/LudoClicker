import { usePhoneBack } from "../../shared/usePhoneBack";
import type { ApplyAppearance } from "../../game/athleteAppearance";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { TabButton } from "../../components/common/TabButton";
import type {
  ChroniclesChallenge,
  GameState,
  RockPaperScissorsChoice,
  TournamentResult,
  TournamentDiscipline,
} from "../../game/types";
import { gameDelayToWallDelay } from "../../game/gameClock";
import { useGameSelector, useGameStateSlices } from "../../game/GameStateContext";
import { motionReduced } from "../../shared/motion";
import { ChroniclesClash } from "./ChroniclesClash";
import { playedHand } from "./chroniclesPresentation";
import type { ChroniclesActions } from "./ChroniclesRecap";
import { ChroniclesDuel } from "./ChroniclesDuel";
import { ChroniclesView } from "./ChroniclesView";
import {
  CHRONICLES_TOURNAMENT_LOADING_MS,
  ChroniclesTournamentLoading,
} from "./ChroniclesTournamentLoading";
import { TournamentOverview } from "./TournamentOverview";
import { TournamentResults, type TournamentResultsProps } from "./TournamentResults";
import { isGameAreaUnlocked } from "../../game/progression";
import type { TournamentTab } from "./tournamentPresentation";
import { ReptileView } from "./ReptileView";
import type { AssignReptileStaff } from "./ReptileAssignment";
import { isOrdineCompletoUnlocked } from "../../game/finale";
import { CthulhuView } from "./CthulhuView";
import { OpenTournamentTabs, type OpenTournamentTab } from "./OpenTournamentTabs";

function selectTournamentContactForms(state: GameState): GameState["contacts"] {
  return state.contacts;
}

function haveSameTournamentContactForms(
  left: GameState["contacts"],
  right: GameState["contacts"],
): boolean {
  return left.length === right.length && left.every((contact, index) =>
    contact.id === right[index].id && contact.forms === right[index].forms
  );
}

const StoredTournamentResults = memo(function StoredTournamentResults({
  state: stateOverride,
  ...props
}: Omit<TournamentResultsProps, "knownFormsByContactId"> & { state?: GameState }) {
  const contacts = useGameSelector(
    selectTournamentContactForms,
    stateOverride,
    haveSameTournamentContactForms,
  );
  const knownFormsByContactId = useMemo(
    () => new Map(contacts.map((contact) => [contact.id, contact.forms] as const)),
    [contacts],
  );
  return <TournamentResults key={props.result.id} {...props} knownFormsByContactId={knownFormsByContactId} />;
});

export function TournamentsView({
  state: stateOverride,
  gameSpeed = 1,
  onOpenAthletes = () => undefined,
  onAssignCollaborator,
  onApplyAppearance,
  onStartChronicles = () => undefined,
  focusCthulhu,
  onChallengeCthulhu,
  onPlayChroniclesHand = () => undefined,
  onOrganizeReptile = () => undefined,
  onCancelReptile = () => undefined,
  onPlayReptileMinigame = () => undefined,
  onOpenReptileTutorial = () => undefined,
  onReplayReptileDay = () => undefined,
  focusResultId,
  tutorialTab,
  onReptileShownChange,
}: {
  state?: GameState;
  /** Opens straight on this result in Risultati (from «Mostra i risultati» of the final). */
  focusResultId?: string;
  /** A tutorial step shows this tab (the latest result, or Open › Reptile). */
  tutorialTab?: "results" | "reptile";
  /** Tells the tutorial whether Open › Reptile is on screen. */
  onReptileShownChange?: (shown: boolean) => void;
  gameSpeed?: number;
  onOpenAthletes?: () => void;
  onAssignCollaborator?: AssignReptileStaff;
  onApplyAppearance?: ApplyAppearance;
  onStartChronicles?: (contactIds: string[]) => void;
  focusCthulhu?: boolean;
  onChallengeCthulhu?: (contactIds: string[]) => void;
  onPlayChroniclesHand?: (choice: RockPaperScissorsChoice) => void;
  onOrganizeReptile?: () => void;
  onCancelReptile?: () => void;
  onPlayReptileMinigame?: () => void;
  onOpenReptileTutorial?: () => void;
  onReplayReptileDay?: () => void;
}) {
  const state = useGameStateSlices(
    ["tournaments", "network", "legendaryCollaborators"],
    stateOverride,
  );
  const cthulhuUnlocked = isOrdineCompletoUnlocked(state);
  const [tab, setTab] = useState<TournamentTab>(focusCthulhu && cthulhuUnlocked ? "open" : focusResultId ? "results" : "overview");
  const progress = state.tournaments.chronicles;
  const challenge = progress.activeChallenge;
  const [openTournamentTab, setOpenTournamentTab] = useState<OpenTournamentTab>(
    focusCthulhu ? "cthulhu" : challenge ? "chronicles" : "reptile",
  );
  const results = state.tournaments.results;
  const [openedResult, setOpenedResult] = useState(() => results.find(result => result.id === focusResultId));
  const [chroniclesLoading, setChroniclesLoading] = useState(false);
  const [beforeHand, setBeforeHand] = useState<ChroniclesChallenge>();
  const [cthulhuTeam, setCthulhuTeam] = useState<string[]>([]);
  const [chroniclesTeam, setChroniclesTeam] = useState<string[]>([]);
  const [chroniclesStep, setChroniclesStep] = useState<{
    previousResultId?: string;
    playing?: TournamentDiscipline;
  }>();
  const openTabsRef = useRef<HTMLDivElement>(null);
  const chroniclesStartTimerRef = useRef<number | undefined>(undefined);
  const onStartChroniclesRef = useRef(onStartChronicles);
  const chroniclesUnlocked = state.tournaments.chronicles.unlocked;
  const reptileUnlocked = state.tournaments.reptile.unlocked;
  // Open appears with the first Open tournament unlocked (Andrea, 12/10/2026).
  const openUnlocked = reptileUnlocked || chroniclesUnlocked || cthulhuUnlocked;
  const chroniclesLoadingMs = gameDelayToWallDelay(
    CHRONICLES_TOURNAMENT_LOADING_MS,
    gameSpeed,
  );
  const visibleTab = tab === "open" && !openUnlocked ? "overview" : tab;
  const available: OpenTournamentTab[] = [];
  if (reptileUnlocked) available.push("reptile");
  if (chroniclesUnlocked) available.push("chronicles");
  if (cthulhuUnlocked) available.push("cthulhu");
  const visibleOpenTournamentTab = available.includes(openTournamentTab) ? openTournamentTab : available[0];
  // Fissa anche la prima gara mostrata di default. Una notifica può aggiungere
  // risultati o far uscire quello aperto dallo storico durante la lettura.
  const latestResult = results.at(-1);
  if (visibleTab === "results" && !openedResult && latestResult) setOpenedResult(latestResult);
  const archived = results.find(result => result.id === openedResult?.id);
  const selectedResult = archived ?? openedResult;
  const latestChroniclesResult = [...state.tournaments.results]
    .reverse()
    .find((result) => result.level === "chronicles");
  const clash = beforeHand && playedHand(beforeHand, challenge, latestChroniclesResult);
  const displayedChallenge = clash ? beforeHand : challenge;
  // A new discipline takes us back through the recap before the first hand.
  // A rejected start must never reopen the previous tournament.
  const showChroniclesResult = !clash && latestChroniclesResult && (challenge
    ? challenge.tournamentResultId === latestChroniclesResult.id && chroniclesStep?.playing !== challenge.discipline
    : chroniclesStep !== undefined && chroniclesStep.previousResultId !== latestChroniclesResult.id);
  const chronicles: ChroniclesActions = {
    progress,
    onContinue: (discipline) => {
      setTab("open");
      setOpenTournamentTab("chronicles");
      setChroniclesStep(discipline ? { playing: discipline } : undefined);
    },
  };
  useEffect(() => {
    if (visibleTab === "open" && visibleOpenTournamentTab === "chronicles") {
      openTabsRef.current?.scrollIntoView?.({
        block: showChroniclesResult || chroniclesStep?.playing ? "start" : "nearest",
      });
    }
  }, [visibleTab, visibleOpenTournamentTab, showChroniclesResult, chroniclesLoading, chroniclesStep]);
  const renderOverviewResults = (result: TournamentResult) => (
    <StoredTournamentResults
      state={stateOverride}
      result={result}
      chronicles={chronicles}
    />
  );
  // A tutorial step moves to its tab once, when the step asks for it (adjusted while rendering).
  const [shownTutorialTab, setShownTutorialTab] = useState<typeof tutorialTab>();
  if (tutorialTab !== shownTutorialTab) {
    setShownTutorialTab(tutorialTab);
    if (tutorialTab === "results") {
      setOpenedResult(latestResult);
      setTab("results");
    } else if (tutorialTab === "reptile") {
      setTab("open");
      setOpenTournamentTab("reptile");
    }
  }
  usePhoneBack(visibleTab === "results" && !tutorialTab, () => setTab("overview"));
  const reptileShown = visibleTab === "open" && visibleOpenTournamentTab === "reptile";
  useEffect(() => {
    onReptileShownChange?.(reptileShown);
    return () => onReptileShownChange?.(false);
  }, [onReptileShownChange, reptileShown]);
  useEffect(() => {
    onStartChroniclesRef.current = onStartChronicles;
  }, [onStartChronicles]);

  useEffect(
    () => () => {
      if (chroniclesStartTimerRef.current !== undefined) {
        window.clearTimeout(chroniclesStartTimerRef.current);
      }
    },
    [],
  );

  const startChronicles = (contactIds: string[]) => {
    if (chroniclesLoading) return;
    const pendingContactIds = [...contactIds];
    setChroniclesLoading(true);
    chroniclesStartTimerRef.current = window.setTimeout(() => {
      chroniclesStartTimerRef.current = undefined;
      onStartChroniclesRef.current(pendingContactIds);
      setOpenedResult(undefined);
      setTab("open");
      setOpenTournamentTab("chronicles");
      setChroniclesStep({ previousResultId: latestChroniclesResult?.id });
      setChroniclesLoading(false);
    }, chroniclesLoadingMs);
  };

  return (
    <main className="overview-view tournaments-view">
      <header>
        {/* Every page header has its icon (06/10). */}
        <Icon name="trophy" className="page-header-icon" aria-hidden="true" />
        <div>
          <h1>Tornei</h1>
          {!isGameAreaUnlocked("network", state) && (
            <p>Vinci l’Accademico o il Nazionale in Arena o Stile per aprire il Network.</p>
          )}
        </div>
      </header>
      <div className="people-tabs tournament-tabs" role="tablist" aria-label="Sezioni tornei" inert={chroniclesLoading}>
        <TabButton active={visibleTab === "overview"} onClick={() => setTab("overview")}>
          Panoramica
        </TabButton>
        <TabButton active={visibleTab === "results"} onClick={() => setTab("results")}>
          Risultati
        </TabButton>
        {openUnlocked ? (
          <TabButton active={visibleTab === "open"} onClick={() => setTab("open")} tutorialRegion="tournaments-open-tab">
            Open
          </TabButton>
        ) : null}
      </div>

      {chroniclesLoading ? (
        <ChroniclesTournamentLoading durationMs={chroniclesLoadingMs} />
      ) : null}
      {!chroniclesLoading && visibleTab === "overview" ? (
        <TournamentOverview state={stateOverride} renderResults={renderOverviewResults} />
      ) : null}
      {!chroniclesLoading && visibleTab === "results" ? (
        selectedResult ? (
          <StoredTournamentResults
            state={stateOverride}
            result={selectedResult}
            archive={{
              results: archived ? results : [selectedResult, ...results],
              onSelectResult: id => setOpenedResult(results.find(result => result.id === id)),
            }}
            onBackToOverview={() => setTab("overview")}
            onViewQualified={onOpenAthletes}
            chronicles={chronicles}
          />
        ) : (
          <p className="empty-tournaments tournament-empty-page">Nessun torneo disputato.</p>
        )
      ) : null}
      {!chroniclesLoading && visibleTab === "open" ? (
        <section className="open-tournaments" aria-label="Tornei Open">
          <OpenTournamentTabs
            ref={openTabsRef}
            state={stateOverride}
            available={available}
            active={visibleOpenTournamentTab}
            onSelect={setOpenTournamentTab}
          />

          {visibleOpenTournamentTab === "cthulhu" ? (
            <CthulhuView
              state={stateOverride}
              selectedIds={cthulhuTeam}
              onSelect={setCthulhuTeam}
              onChallenge={onChallengeCthulhu}
              onApplyAppearance={onApplyAppearance}
            />
          ) : visibleOpenTournamentTab === "reptile" ? (
            <ReptileView
              state={stateOverride}
              onOpenSchool={onOpenAthletes}
              onAssign={onAssignCollaborator}
              onOrganize={onOrganizeReptile}
              onCancel={onCancelReptile}
              onPlayMinigame={onPlayReptileMinigame}
              onOpenTutorial={onOpenReptileTutorial}
              onReplayDay={onReplayReptileDay}
            />
          ) : showChroniclesResult && latestChroniclesResult ? (
            <StoredTournamentResults
              state={stateOverride}
              result={latestChroniclesResult}
              onBackToOverview={() => setTab("overview")}
              onViewQualified={onOpenAthletes}
              chronicles={chronicles}
            />
          ) : displayedChallenge ? (
            <ChroniclesDuel
              challenge={displayedChallenge}
              completed={latestChroniclesResult?.chroniclesDuels?.filter((duel) =>
                duel.discipline !== displayedChallenge.discipline
              ).length ?? 0}
              onPlayHand={(choice) => {
                if (clash || !challenge) return;
                setBeforeHand(motionReduced() ? undefined : challenge);
                onPlayChroniclesHand(choice);
              }}
            />
          ) : (
            <ChroniclesView
              state={stateOverride}
              selectedIds={chroniclesTeam}
              onSelect={setChroniclesTeam}
              previousResult={latestChroniclesResult}
              onApplyAppearance={onApplyAppearance}
              onStartTournament={startChronicles}
            />
          )}
          {clash && <ChroniclesClash duel={clash} onFinish={() => setBeforeHand(undefined)} />}
        </section>
      ) : null}
    </main>
  );
}
