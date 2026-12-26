import { useCallback, useEffect, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { useGameStateSlices } from "../../game/GameStateContext";
import { useGameTimeSource } from "../../game/GameTimeContext";
import { getHighestUnlockedGadgetRarity } from "../../game/gadgetRarity";
import type { GadgetProductId, GadgetRarity, GadgetWorkOrder, GameState } from "../../game/types";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import { usePhone } from "../../shared/usePhone";
import { GadgetCatalog } from "./GadgetCatalog";
import { GadgetRhythmGame } from "./GadgetRhythmGame";
import { GadgetWorkshop } from "./GadgetWorkshop";
import { workshopModel, type EditQueue, type WorkAction } from "./workshopModel";
import { GadgetIncome, GadgetStats } from "./GadgetOverview";
import { GadgetPhoneActions } from "./GadgetPhoneActions";

export function GadgetsView({
  state: stateOverride,
  onOpenStaff,
  onStartProject,
  onStartRevision,
  onQueue,
  onEditQueue,
  onStartMinigame,
  onSkipMinigame,
  onCompleteMinigame,
  onDismissMinigameResult,
  onPracticeRunningChange,
}: {
  state?: GameState;
  onOpenStaff?: () => void;
  onStartProject: (productId: GadgetProductId) => void;
  onStartRevision: (productId: GadgetProductId) => void;
  onQueue: (order: GadgetWorkOrder) => void;
  onEditQueue: EditQueue;
  onStartMinigame: (productId: GadgetProductId) => void;
  onSkipMinigame: (productId: GadgetProductId) => void;
  onCompleteMinigame: (productId: GadgetProductId, score: number) => void;
  onDismissMinigameResult: (productId: GadgetProductId) => void;
  /** Free practice pauses the game while it runs, like the real minigame. */
  onPracticeRunningChange?: (running: boolean) => void;
}) {
  const state = useGameStateSlices(
    [
      "collaborators", "gadgets", "network", "school", "unlocks", "upgrades", "collaboratorManagement",
      "tournaments", "acquisitionEvents", "equipment", "contacts", "emails", "automation",
    ],
    stateOverride,
  );
  const [practice, setPractice] = useState<{
    productId: GadgetProductId;
    rarity: GadgetRarity;
    seed: number;
    score?: number;
  }>();
  const startPractice = useCallback((productId: GadgetProductId, rarity: GadgetRarity) => {
    setPractice({ productId, rarity, seed: Math.floor(Math.random() * 2_147_483_647) });
  }, []);
  const practiceRunning = practice !== undefined && practice.score === undefined;
  useEffect(() => {
    if (!practiceRunning) return;
    onPracticeRunningChange?.(true);
    return () => onPracticeRunningChange?.(false);
  }, [onPracticeRunningChange, practiceRunning]);
  const outlook = useOutlookTheme();
  const clock = useGameTimeSource();
  const model = workshopModel(state, clock?.isPaused ? 0 : clock?.speed);
  const [choosing, setChoosing] = useState(false);
  const phone = usePhone();
  const [selected, setSelected] = useState<GadgetProductId>();
  const current = phone ? model.rows.find(row => row.id === selected) : undefined;
  const startWork: WorkAction = (id, kind, queue) => {
    setChoosing(false);
    if (phone) setSelected(id);
    if (queue) onQueue(queue);
    else if (kind === "remove") onEditQueue(id, "remove");
    else if (kind === "development") onStartProject(id);
    else onStartRevision(id);
  };
  const minigame = state.gadgets.minigame;
  const minigameProduct = minigame
    ? state.gadgets.products[minigame.productId]
    : undefined;
  const minigameHighestRarity = minigameProduct
    ? getHighestUnlockedGadgetRarity(minigameProduct)
    : "common";
  const minigameQuality = minigameProduct
    ? minigameProduct.rarities[minigameHighestRarity].quality
    : 0;

  return (
    <main className="overview-view gadget-view">
      {!phone && <header className="gadget-heading">
        <Icon name="gift" />
        <div>
          <h1>Gadget</h1>
          <p>Progetta i prodotti della scuola e affidane la vendita ai Collaboratori.</p>
        </div>
        <GadgetStats model={model} onOpenStaff={onOpenStaff} />
        <GadgetIncome model={model} />
      </header>}
      <div className="gadget-shop">
        <div className="gadget-scroll">
          <GadgetWorkshop state={state} model={model} outlook={outlook} choosing={choosing} phone={phone}
            onChoose={() => setChoosing(!choosing)} onWork={startWork} onOpenStaff={onOpenStaff}
            onEditQueue={onEditQueue} onStart={onStartMinigame} onSkip={onSkipMinigame} />
          <GadgetCatalog state={state} model={model} outlook={outlook} choosing={choosing}
            current={current} onSelect={setSelected}
            playing={!!practice || !!minigame && minigame.status !== "ready"}
            onStart={onStartMinigame} onSkip={onSkipMinigame}
            onWork={startWork} onPractice={startPractice} onOpenStaff={onOpenStaff} />
        </div>
        {phone && <GadgetPhoneActions gadgets={state.gadgets} model={model} current={current}
          onWork={startWork} onStart={onStartMinigame} onSkip={onSkipMinigame} />}
      </div>

      {minigame && minigame.status !== "ready" && minigameProduct ? (
        <GadgetRhythmGame
          key={`${minigame.productId}-${minigame.seed}`}
          minigame={minigame}
          quality={minigameQuality}
          onComplete={(score) => onCompleteMinigame(minigame.productId, score)}
          onContinue={() => onDismissMinigameResult(minigame.productId)}
        />
      ) : practice ? (
        <GadgetRhythmGame
          key={`practice-${practice.productId}-${practice.seed}`}
          practice
          minigame={{
            productId: practice.productId,
            kind: "revision",
            rarity: practice.rarity,
            seed: practice.seed,
            previousQuality: 100,
            status: practice.score === undefined ? "running" : "result",
            score: practice.score,
          }}
          quality={100}
          onComplete={(score) => setPractice((current) => current && { ...current, score })}
          onContinue={() => setPractice(undefined)}
        />
      ) : null}
    </main>
  );
}
