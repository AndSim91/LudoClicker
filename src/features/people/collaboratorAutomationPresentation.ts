import { getEmailBuildLength } from "../../content/emailBuild";
import { getWorkProductivity } from "../../game/sectorMastery";
import {
  getEquipmentSwordRepairWork,
  getUpgradeEffectTotal,
} from "../../content/upgrades";
import { GAME_CONFIG } from "../../game/config";
import { workshopStatus } from "./workshop/workshopModel";
import { selectActiveEmail } from "../../game/selectors";
import { GADGET_DEFINITIONS } from "../../content/gadgets";
import { GADGET_RARITY_ORDER } from "../../content/gadgetRarities";
import {
  getGadgetWorkDurationMs,
  getGadgetWorkProgress,
} from "../../game/gadgetEconomy";
import {
  getMonthlySocialIncome,
  getSocialContentCharacters,
  getSocialEventPromotionBonus,
} from "../../game/social";
import type { CampaignEmail, CollaboratorAssignment, GameState } from "../../game/types";
import { formatCurrency, formatPercent } from "../../shared/formatters";

export interface CollaboratorAutomationPresentation {
  title: string;
  detail?: string;
  progress?: number;
  progressLabel?: string;
  durationMs?: number;
  inactive?: boolean;
}

function getTimedProgress(startedAt: number, completesAt: number, now: number): number {
  const duration = completesAt - startedAt;
  return duration <= 0
    ? 100
    : Math.min(100, Math.max(0, ((now - startedAt) / duration) * 100));
}

function getAutomationCycleDurationMs(
  state: GameState,
  assignment: Exclude<CollaboratorAssignment, null>,
  work = 1,
): number | undefined {
  const productivity = state.collaborators.reduce(
    (total, collaborator) => collaborator.assignment === assignment
      ? total + getWorkProductivity(state, collaborator)
      : total,
    0,
  );
  if (productivity <= 0) return undefined;
  const automationMultiplier = 1 +
    getUpgradeEffectTotal(state.upgrades, "automationMultiplier") +
    (assignment === "equipment"
      ? getUpgradeEffectTotal(state.upgrades, "equipmentAutomationMultiplier")
      : 0);
  const effectiveProductivity = productivity * automationMultiplier;
  if (assignment === "equipment") {
    return GAME_CONFIG.equipmentRepairIntervalMs * work / effectiveProductivity;
  }
  return undefined;
}

function getProjectedEquipmentProgress({
  buffer,
  requiredWork,
  cycleDurationMs,
  lastProcessedAt,
  now,
}: {
  buffer: number;
  requiredWork: number;
  cycleDurationMs: number | undefined;
  lastProcessedAt: number;
  now: number;
}): number {
  const elapsedSinceEngineTick = Math.min(
    GAME_CONFIG.gameTickMs,
    Math.max(0, now - lastProcessedAt),
  );
  const projectedWork = cycleDurationMs
    ? elapsedSinceEngineTick / cycleDurationMs
    : 0;
  return Math.min(
    100,
    Math.max(0, ((buffer / requiredWork) + projectedWork) * 100),
  );
}

function getWritingAutomationRate(state: GameState, workShare = 1): number {
  const productivity = state.collaborators.reduce(
    (total, collaborator) => collaborator.assignment === "writing"
      ? total + getWorkProductivity(state, collaborator)
      : total,
    0,
  );
  return productivity *
    GAME_CONFIG.collaboratorWritingPerSecond *
    state.player.writingPower *
    (
      1 +
      getUpgradeEffectTotal(state.upgrades, "automationMultiplier") +
      getUpgradeEffectTotal(state.upgrades, "editorialAutomationMultiplier")
    ) *
    workShare;
}

// Le schede a campionamento fisso leggono solo la frazione già prodotta.
// Calcolare anche la durata richiederebbe di ripercorrere l'intero team.
export function getSocialContentProgress(state: GameState, required = getSocialContentCharacters(state.upgrades)) {
  return Math.min(100, state.automation.socialContentBuffer / required * 100);
}

export function getWritingProgress(email: CampaignEmail, length = getEmailBuildLength(email)) {
  if (email.status === "readyToSend" || length === 0) return 100;
  return Math.min(100, Math.round((email.revealedCharacters / length) * 100));
}

export function getSocialContentAutomationPresentation(
  state: GameState,
  emailWriting: boolean,
): CollaboratorAutomationPresentation {
  const requiredCharacters = getSocialContentCharacters(state.upgrades);
  const progress = getSocialContentProgress(state, requiredCharacters);
  const writingRate = getWritingAutomationRate(
    state,
    emailWriting
      ? GAME_CONFIG.socialContentShareWhileWriting +
        GAME_CONFIG.socialEmailWritingShare *
          getUpgradeEffectTotal(state.upgrades, "socialCopyShare")
      : 1,
  );
  return {
    title: "Contenuti Social",
    detail: [
      `+${formatPercent(getSocialEventPromotionBonus(
        state.school.followers,
      ))} Eventi`,
      `${formatCurrency(getMonthlySocialIncome(state))}/mese`,
    ].filter(Boolean).join(" · "),
    progress,
    progressLabel: "Produzione dei prossimi contenuti Social",
    durationMs: writingRate > 0
      ? requiredCharacters / writingRate * 1_000
      : undefined,
  };
}

export function getEmailAutomationPresentation(
  state: GameState,
  activeEmail: ReturnType<typeof selectActiveEmail>,
): CollaboratorAutomationPresentation {
  if (!activeEmail) {
    return {
      title: "Scrittura email",
      detail: "Nessuna email da scrivere",
      inactive: true,
    };
  }
  const activity = getCollaboratorAutomationPresentation({
    state,
    collaboratorId: "",
    assignment: "writing",
    now: state.automation.lastProcessedAt,
    activeEmail,
  });
  return {
    ...activity,
    title: "Scrittura email",
    detail: `${activeEmail.subject} · ${activity.detail ?? "Email in lavorazione"}`,
  };
}

export function getCollaboratorAutomationPresentation({
  state,
  collaboratorId,
  assignment,
  now,
  activeEmail,
}: {
  state: GameState;
  collaboratorId: string;
  assignment: CollaboratorAssignment;
  now: number;
  activeEmail: ReturnType<typeof selectActiveEmail>;
}): CollaboratorAutomationPresentation {
  if (assignment === "writing") {
    if (activeEmail?.status === "readyToSend") {
      return {
        title: activeEmail.subject,
        detail: "Email completa · aspetta che il Preside la invii",
        progress: 100,
        progressLabel: `Scrittura di ${activeEmail.subject} completata`,
      };
    }
    if (!activeEmail || activeEmail.status !== "writing") {
      if (activeEmail) {
        return {
          title: activeEmail.subject,
          detail: state.unlocks.social
            ? "Invio email in corso · contenuti Social attivi"
            : "Invio email in corso",
        };
      }
      if (!state.unlocks.social) {
        return { title: "In attesa", detail: "Nessuna email in scrittura" };
      }
      return getSocialContentAutomationPresentation(state, false);
    }
    const length = getEmailBuildLength(activeEmail);
    const progress = getWritingProgress(activeEmail, length);
    return {
      title: activeEmail.subject,
      detail: "Scrittura email in corso...",
      progress,
      progressLabel: `Scrittura di ${activeEmail.subject}`,
      durationMs: length / Math.max(
        Number.EPSILON,
        getWritingAutomationRate(
          state,
          state.unlocks.social ? GAME_CONFIG.socialEmailWritingShare : 1,
        ),
      ) * 1_000,
    };
  }

  if (assignment === "events") {
    const event = state.acquisitionEvents.find((candidate) =>
      candidate.status === "running" && candidate.collaboratorId === collaboratorId
    );
    if (!event) return { title: "In attesa", detail: "Nessun evento assegnato" };
    return {
      title: event.title,
      detail: event.location,
      progress: getTimedProgress(event.startedAt, event.resolvesAt, now),
      progressLabel: event.title,
      durationMs: event.resolvesAt - event.startedAt,
    };
  }

  if (assignment === "equipment") {
    return getEquipmentAutomationPresentation(state, now);
  }

  if (assignment === "instructor") {
    return { title: "Lezioni automatiche", detail: "Gestione formazione allievi" };
  }

  if (assignment === "gadget") {
    const [work, ...otherWorks] = state.gadgets.activeWorks;
    if (work) {
      const definition = GADGET_DEFINITIONS[work.productId];
      const progress = getGadgetWorkProgress(work);
      return {
        title: work.kind === "development"
          ? `Progetto ${definition.name}`
          : `Revisione ${definition.name}`,
        detail: otherWorks.length > 0
          ? `e altri ${otherWorks.length} sui banchi`
          : progress > 0 ? "Lavorazione in corso..." : "In attesa di avanzamento",
        progress,
        progressLabel: work.kind === "development"
          ? `Sviluppo di ${definition.name}`
          : `Revisione di ${definition.name}`,
        durationMs: getGadgetWorkDurationMs(
          state,
          work.productId,
          work.kind,
          work.rarity,
        ),
      };
    }
    const minigame = state.gadgets.minigame;
    if (minigame) {
      return {
        title: minigame.status === "result" ? "Qualità definita" : "Prototipo pronto",
        detail: `${GADGET_DEFINITIONS[minigame.productId].name} · completa il collaudo`,
        progress: minigame.status === "result" ? 100 : undefined,
      };
    }
    const acceptedProducts = Object.values(state.gadgets.products).filter(
      (product) => product.accepted,
    );
    const productsInSale = acceptedProducts.filter(
      (product) => GADGET_RARITY_ORDER.some(
        (rarity) => product.rarities[rarity].unlocked &&
          product.rarities[rarity].quality > 0,
      ),
    ).length;
    if (productsInSale > 0) {
      return {
        title: "Vendita del catalogo",
        detail: `${productsInSale} ${productsInSale === 1 ? "prodotto attivo" : "prodotti attivi"}`,
      };
    }
    return acceptedProducts.length > 0
      ? {
          title: "In attesa",
          detail: "Nessun prodotto vendibile",
        }
      : { title: "In attesa", detail: "Nessun progetto Gadget attivo" };
  }

  return { title: "In attesa di un incarico" };
}

export function getEquipmentAutomationPresentation(state: GameState, now: number): CollaboratorAutomationPresentation {
  const { task, maximum, prepared, damaged: damagedSwords } = workshopStatus(state);
  if (task === "prepare" || task === "full") {
    return {
      title: "Banco da lavoro",
      detail: `${Math.floor(prepared)}/${Math.floor(maximum)} punti manutenzione preparati`,
      progress: prepared / maximum * 100,
      progressLabel: "Riserva del Banco da lavoro",
    };
  }
  if (task === "order") return { title: "In attesa", detail: "Attrezzatura in ordine" };
  if (task === "waiting") return { title: "In attesa", detail: "Tutte le spade sane sono in uso" };
  if (task === "unfunded") return { title: "In attesa", detail: "Fondi insufficienti per la riparazione" };
  const isRepairingSword = task === "sword";
  const requiredWork = isRepairingSword
    ? getEquipmentSwordRepairWork(state.upgrades)
    : 1;
  const durationMs = getAutomationCycleDurationMs(state, "equipment", requiredWork);
  const progress = getProjectedEquipmentProgress({
    buffer: state.automation.equipmentBuffer + prepared,
    requiredWork,
    cycleDurationMs: durationMs,
    lastProcessedAt: state.automation.lastProcessedAt,
    now,
  });
  return {
    title: isRepairingSword
      ? `${damagedSwords.toLocaleString("it-IT")} ${damagedSwords === 1 ? "spada rotta" : "spade rotte"}`
      : `Usura attrezzatura: ${Math.round(state.equipment.wear)}`,
    detail: isRepairingSword
      ? "Una alla volta, le stanno riparando."
      : "Cura dell'attrezzatura in corso...",
    progress,
    progressLabel: isRepairingSword
      ? "Progresso riparazione spada"
      : "Progresso riduzione usura",
    durationMs,
  };
}
