import type { AcquisitionEventDefinition } from "../../content/events";
import { getEventCopyContactMultiplier, getEventExtraCopies } from "../../content/upgrades";
import { GAME_CONFIG } from "../../game/config";
import { getSpendableEuros, isDebtBlocked } from "../../game/debt";
import { getEventCopyCost, getPlannedEventWear } from "../../game/eventFlow";
import { getRunningEventCounts } from "../../game/runtimeIndexes";
import {
  createEventCooldown,
  formatEventCooldownRemaining,
  getEventCooldownProgress,
  isEventCooldownActive,
} from "../../game/eventCooldowns";
import { getAvailableSwords, getEffectiveDamagedSwords } from "../../game/equipment";
import { selectAvailableEventMembers } from "../../game/selectors";
import { FIRST_EVENT_TUTORIAL_SCENE_ID, isTutorialScenePending } from "../../game/tutorialProgress";
import type { AcquisitionEvent, GameState } from "../../game/types";
import { formatCurrency } from "../../shared/formatters";

export function quantityLabel(count: number, singular: string, plural: string) {
  return `${count.toLocaleString("it-IT")} ${count === 1 ? singular : plural}`;
}

export function compactWait(wait: string) {
  return wait.replace(/ second[oi]$/, " s");
}

function needed(count: number, singular: string, plural: string) {
  return `${count === 1 ? "Serve" : "Servono"} ${quantityLabel(count, singular, plural)}`;
}

function getEventProgress(event: AcquisitionEvent, now: number) {
  const duration = event.resolvesAt - event.startedAt;
  if (duration <= 0) return 100;
  return Math.min(100, Math.max(0, ((now - event.startedAt) / duration) * 100));
}

export function getEventContext(state: GameState, now: number) {
  return {
    state, now,
    availableMembers: selectAvailableEventMembers(state),
    availableSwords: getAvailableSwords(state.equipment),
    damagedSwords: getEffectiveDamagedSwords(state.equipment),
    runningCounts: getRunningEventCounts(state.acquisitionEvents),
    extraCopies: getEventExtraCopies(state.upgrades),
    funds: getSpendableEuros(state),
    usesTutorialSparringDuration: isTutorialScenePending(state, FIRST_EVENT_TUTORIAL_SCENE_ID),
  };
}

// Both layouts and the phone dialog use the same availability and current prices.
export function getEventPresentation(
  definition: AcquisitionEventDefinition,
  matching: AcquisitionEvent | undefined,
  context: ReturnType<typeof getEventContext>,
) {
  const { state, now, availableMembers, availableSwords, damagedSwords, runningCounts,
    extraCopies, funds, usesTutorialSparringDuration } = context;
  const cooldown = state.activities.eventCooldowns[definition.id];
  const onCooldown = isEventCooldownActive(cooldown, state, now);
  const cooldownRemaining =
    cooldown && onCooldown ? formatEventCooldownRemaining(cooldown, state, now) : "";
  const cooldownProgress =
    // The wait drains from full to empty (bar and ring alike).
    cooldown && onCooldown ? 100 - getEventCooldownProgress(cooldown, state, now) : 0;
  const lacksFunds = funds < definition.cost;
  const lacksMembers = state.school.activeMembers < definition.requiredMembers;
  const lacksAvailableMembers = availableMembers < definition.requiredMembers;
  const lacksEquipment = availableSwords < definition.requiredSwords;
  const needsRepairForEvent =
    lacksEquipment &&
    damagedSwords > 0 &&
    availableSwords + damagedSwords >= definition.requiredSwords;
  const progress = matching ? getEventProgress(matching, now) : 0;
  const startDurationMs = definition.id === "park-sparring" && usesTutorialSparringDuration
    ? GAME_CONFIG.tutorialSparringDurationMs
    : definition.durationMs;
  const displayedDurationMs = matching ? matching.resolvesAt - matching.startedAt : startDurationMs;
  const remainingSeconds = matching
    ? Math.max(0, Math.ceil((matching.resolvesAt - now) / 1_000))
    : 0;
  const disabled =
    !matching &&
    Boolean(onCooldown || lacksFunds || lacksAvailableMembers || lacksEquipment);
  const clockLeft = `${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, "0")}`;
  const durationLabel = quantityLabel(Math.round(displayedDurationMs / 1_000), "secondo", "secondi");
  let action =
    definition.cost === 0
      ? "Partecipa gratis"
      : `Partecipa · ${formatCurrency(definition.cost)}`;
  let main = "Partecipa";
  // L'usura si vede prima di partire: un Kata da 10 secondi costa anche +10 usura.
  const plannedWear = getPlannedEventWear(state, definition.id);
  const wearLabel = plannedWear > 0 ? ` · +${plannedWear.toLocaleString("it-IT")} usura` : "";
  let detail = `${definition.cost === 0 ? "Gratis" : formatCurrency(definition.cost)} · ${durationLabel}${wearLabel}`;
  let ring = { value: 100, label: "" };
  const copiesRunning = runningCounts.get(definition.id) ?? 0;
  if (matching) {
    action = `Annulla · ${clockLeft}`;
    main = copiesRunning > 1 ? `In corso ×${copiesRunning}` : "In corso";
    detail = `finisce tra ${clockLeft}`;
    ring = { value: progress, label: String(remainingSeconds) };
  } else if (onCooldown) {
    action = `Di nuovo tra ${cooldownRemaining}`;
    main = action;
    detail = "si sta ricaricando";
    ring = { value: cooldownProgress, label: cooldownRemaining.split(" ")[0] ?? "" };
  } else if (lacksMembers) {
    action = needed(definition.requiredMembers, "iscritto", "iscritti");
    detail = `ne hai ${state.school.activeMembers.toLocaleString("it-IT")}`;
  } else if (lacksAvailableMembers) {
    action = needed(definition.requiredMembers, "iscritto libero", "iscritti liberi");
    detail = `liberi ora: ${availableMembers.toLocaleString("it-IT")}`;
  } else if (needsRepairForEvent) {
    action = `Ripara ${quantityLabel(damagedSwords, "spada", "spade")}`;
    detail = "dal menu Spade";
  } else if (lacksEquipment) {
    action = needed(definition.requiredSwords, "spada", "spade");
    detail = `pronte: ${availableSwords.toLocaleString("it-IT")}`;
  } else if (lacksFunds && isDebtBlocked(state)) {
    action = "Debito scaduto";
    detail = "saldalo per avviare eventi a pagamento";
  } else if (lacksFunds) {
    action = `Servono ${formatCurrency(definition.cost)}`;
    detail = `hai ${formatCurrency(state.school.euros)}`;
  }
  // Eventi nel Multiverso: one more copy while it runs, each at double the previous cost.
  const copyCost = getEventCopyCost(definition.cost, copiesRunning);
  const canOfferCopy = Boolean(matching) && copiesRunning <= extraCopies;
  const copyBlocker = funds < copyCost
    ? isDebtBlocked(state) ? "Salda il debito scaduto" : `Servono ${formatCurrency(copyCost)}`
    : availableMembers < definition.requiredMembers
      ? needed(definition.requiredMembers, "iscritto libero", "iscritti liberi")
      : availableSwords < definition.requiredSwords
        ? needed(definition.requiredSwords, "spada", "spade")
        : "";
  const copyContactCut = Math.round((1 - getEventCopyContactMultiplier(copiesRunning)) * 100);
  const copyLabel = `Altra copia · ${copyCost === 0 ? "gratis" : formatCurrency(copyCost)} · −${copyContactCut}% contatti`;
  if (disabled && !onCooldown) {
    main = action;
    ring = { value: 0, label: "!" };
  }
  return {
    definition, matching, action, main, detail, ring, disabled, clockLeft, displayedDurationMs, startDurationMs,
    waitAfterEvent: () => formatEventCooldownRemaining(createEventCooldown(state, definition, now), state, now),
    cooldownRemaining, onCooldown, wear: matching?.wearAdded ?? plannedWear,
    progress: matching ? progress : cooldownProgress,
    progressDuration: matching ? matching.resolvesAt - matching.startedAt
      : cooldown?.kind === "realtime" ? cooldown.availableAt - cooldown.startedAt : GAME_CONFIG.gameMonthMs,
    copiesRunning, copy: canOfferCopy ? { cost: copyCost, cut: copyContactCut, blocker: copyBlocker, label: copyLabel } : null,
    status: matching ? "running" : onCooldown ? "cooldown" : disabled ? "blocked" : "ready",
  } as const;
}

export type EventPresentation = ReturnType<typeof getEventPresentation>;
