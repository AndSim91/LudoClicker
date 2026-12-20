import { usePhone } from "../../shared/usePhone";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { getFlowCap, getPerfectPhraseChance } from "../../game/writingRhythm";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useUpgradeSpark } from "./useUpgradeSpark";
import { Music } from "lucide-react";
import { getSpendableEuros } from "../../game/debt";
import { MusicShop, MusicShopControls } from "../jukebox/MusicShop";
import { AppearanceShop } from "../people/AppearanceShop";
import { UpgradeNavigation, type UpgradeSection } from "./UpgradeNavigation";
import { BuyAllDialog } from "./BuyAllDialog";
import {
  getCategoryTitle,
  getUpgradeLockReason,
  getUpgradeRequirementRows,
  getUpgradeStatus,
  isUpgradeCategoryVisible,
  isUpgradeHidden,
  isUpgradeVisible,
} from "./upgradeStatus";
import { Icon, type IconName } from "../../components/common/Icon";
import {
  PERMANENT_UPGRADE_IDS,
  UPGRADE_CATEGORIES,
  UPGRADE_DEFINITIONS,
  areAllFormBranchesUnlocked,
  getCreativityProgress,
  getEquipmentPreparedWorkMaximum,
  getAgonistCourseMaximumStatGain,
  getAnnualFormTrainingLimit,
  getNetworkEventContactMultiplier,
  getNetworkSponsorIncome,
  getPagoSportAllCourseSpeedBonus,
  getPagoSportTechnicianSpeedBonus,
  getUpgradeCategoryPoints,
  getUpgradeCost,
  getUpgradeEffectTotal,
  isAgonistCourseUnlocked,
  isCourseXUnlocked,
  isPermanentUpgrade,
  type UpgradeCategory,
  type UpgradeDefinition,
} from "../../content/upgrades";
import { useGameStateSlices } from "../../game/GameStateContext";
import {
  getSocialContentCharacters,
  getSocialDoubleFollowerChance,
  getSocialEventPromotionBonus,
  getSocialFollowerChance,
  getSocialFollowerValue,
} from "../../game/social";
import type { GameState, SecretUpgradeId, UpgradeId } from "../../game/types";
import { formatCurrency, formatPercent, formatShortCurrency, formatStat } from "../../shared/formatters";
import { getEmailBookingChance } from "../../game/formulas";
import { getBuyAllPreview } from "../../game/upgradeFlow";
import {
  getGadgetFollowerReach,
  getGadgetMemberReach,
} from "../../game/gadgetEconomy";
import { KeywordText } from "../../components/common/KeywordText";

const categoryIcons: Record<UpgradeCategory, IconName> = {
  speed: "spark",
  charisma: "people",
  writing: "mail",
  welcome: "contact",
  social: "people",
  equipment: "settings",
  organization: "tasks",
  instructors: "people",
  gadget: "gift",
  secrets: "lock",
  network: "network",
};

const numberFormatter = new Intl.NumberFormat("it-IT", {
  maximumFractionDigits: 2,
});

/** Node and quick-buy prices stay exact up to 99.999 €, then shorten («12,8M €») to fit the node. */
function formatNodePrice(cost: number): string {
  return cost < 100_000 ? `${formatStat(cost)} €` : formatShortCurrency(cost);
}

function formatNumber(value: number) {
  return numberFormatter.format(value);
}

function formatUpgradePercentage(value: number) {
  return `${(value * 100).toLocaleString("it-IT", { maximumFractionDigits: 1 })}%`;
}

function getUpgradeBenefitsSummary(state: GameState) {
  const benefits = [
    { label: "Caratteri per input", value: formatNumber(state.player.writingPower) },
  ];
  const perfectPhraseChance = getPerfectPhraseChance(state);
  if (perfectPhraseChance > 0) {
    benefits.push({ label: "Frase perfetta", value: `${(perfectPhraseChance * 100).toLocaleString("it-IT", { maximumFractionDigits: 1 })}%` });
  }
  const flowCap = getFlowCap(state.upgrades);
  if (flowCap > 1) benefits.push({ label: "Flusso massimo", value: `×${flowCap}` });
  const addPercentage = (label: string, effect: Parameters<typeof getUpgradeEffectTotal>[1], sign = "+") => {
    const total = getUpgradeEffectTotal(state.upgrades, effect);
    if (total > 0) benefits.push({ label, value: `${sign}${formatUpgradePercentage(total)}` });
  };
  const addAmount = (label: string, effect: Parameters<typeof getUpgradeEffectTotal>[1]) => {
    const total = getUpgradeEffectTotal(state.upgrades, effect);
    if (total > 0) benefits.push({ label, value: `+${formatNumber(total)}` });
  };

  addPercentage("Contatti", "eventContactsMultiplier");
  addPercentage("Pubblico eventi", "eventAttendanceMultiplier");
  addPercentage("Velocità Redazione/Social", "editorialAutomationMultiplier");
  addPercentage("Possibilità Iscrizioni", "enrollmentProgress");
  addPercentage("Automazione", "automationMultiplier");
  addPercentage("Entrate", "incomeMultiplier");
  addPercentage("Quote mensili", "membershipIncomeMultiplier");
  addPercentage("Costi corsi Istruttori/Tecnici", "courseCostReduction", "−");
  addPercentage("Usura", "equipmentWearReduction", "−");
  addPercentage("Attesa tra gli eventi", "eventCooldownReduction", "−");
  addPercentage("Rischio di non rinnovare", "departureRiskReduction", "−");
  addPercentage("Iscritti che portano un amico", "referralChance", "");
  addPercentage("Interessi mensili sui Fondi", "depositInterestRate", "");
  addPercentage("Velocità dei corsi (Network)", "courseSpeedBonus");
  const networkEventBonus = getNetworkEventContactMultiplier(state.upgrades, state.network.schoolCount) - 1;
  if (networkEventBonus > 0) {
    benefits.push({ label: "Contatti eventi (Network)", value: `+${formatUpgradePercentage(networkEventBonus)}` });
  }
  const networkSponsor = getNetworkSponsorIncome(state.upgrades, state.network.schoolCount);
  if (networkSponsor > 0) benefits.push({ label: "Sponsor nazionale", value: `${formatCurrency(networkSponsor)} al mese` });
  addPercentage("Nuovi iscritti con la Forma 1", "enrollmentFormOneChance", "");
  addPercentage("Arena e Stile di partenza", "athleteBaseStatsBonus");
  addPercentage("Leggendari tra i contatti", "legendaryAppearanceBonus");
  addPercentage("Manutenzione automatica", "equipmentAutomationMultiplier");
  const preparedWorkMaximum = getEquipmentPreparedWorkMaximum(state);
  if (preparedWorkMaximum > 0) {
    benefits.push({
      label: "Riserva manutenzione",
      value: `${formatNumber(preparedWorkMaximum)} punti`,
    });
  }
  const annualFormLimit = getAnnualFormTrainingLimit(state.upgrades);
  if (annualFormLimit > 1) {
    benefits.push({ label: "Forme annue", value: formatNumber(annualFormLimit) });
  }
  addAmount("Rami per Istruttore", "instructorBranchCapacity");
  addPercentage("Superamento corsi", "trainingExamSuccessChance");
  if (areAllFormBranchesUnlocked(state.upgrades)) {
    benefits.push({ label: "Rami dopo Corso Y", value: "tutti" });
  }
  addAmount("Allievi per Istruttore", "instructorStudentCapacity");
  addPercentage("Velocità insegnamento", "instructorTeachingSpeed");
  addPercentage("Efficacia Preparazione agonistica", "athleticPreparationPower");
  if (getPagoSportTechnicianSpeedBonus(state.upgrades) > 0) {
    benefits.push({ label: "Velocità Corsi Tecnici", value: "+50%" });
  }
  if (getPagoSportAllCourseSpeedBonus(state.upgrades) > 0) {
    benefits.push({ label: "Velocità di tutti i corsi", value: "+50%" });
  }
  if (isCourseXUnlocked(state.upgrades)) {
    benefits.push({ label: "Corso X", value: "attivo" });
  }
  const agonistCourseMaximum = getAgonistCourseMaximumStatGain(state.upgrades);
  if (agonistCourseMaximum > 1) {
    benefits.push({
      label: "Bonus Corso Agonisti",
      value: `da +1 a +${agonistCourseMaximum} per caratteristica`,
    });
  }

  const agonistCourseTier = getUpgradeEffectTotal(state.upgrades, "agonistCourseTier");
  if (agonistCourseTier > 0) {
    const agonistCourseUnlocked = isAgonistCourseUnlocked(state.upgrades);
    benefits.push({
      label: agonistCourseUnlocked ? "Corso Agonisti" : "Arena Tecnica",
      value: agonistCourseUnlocked ? "attivo" : `livello ${agonistCourseTier}`,
    });
  }
  if (state.unlocks.social) {
    benefits.push(
      {
        label: "Contenuti Social",
        value: `${formatNumber(getSocialContentCharacters(state.upgrades))} caratteri`,
      },
      {
        label: "Follower per contenuto",
        value: [
          getUpgradeEffectTotal(state.upgrades, "socialExtraFollowers") > 0
            ? `+${getUpgradeEffectTotal(state.upgrades, "socialExtraFollowers")} sicuri`
            : "",
          formatUpgradePercentage(getSocialFollowerChance(state.upgrades)),
          getSocialDoubleFollowerChance(state.upgrades) > 0
            ? `${formatUpgradePercentage(getSocialDoubleFollowerChance(state.upgrades))} doppio`
            : "",
        ].filter(Boolean).join(" · "),
      },
      {
        label: "Promozione eventi",
        value: `+${formatUpgradePercentage(getSocialEventPromotionBonus(
          state.school.followers,
        ))} · 5% ogni 1.000 follower`,
      },
      {
        label: "Valore follower",
        value: `${getSocialFollowerValue(state.upgrades).toLocaleString("it-IT", {
          maximumFractionDigits: 3,
        })} €`,
      },
    );
  }
  if (state.unlocks.gadget) {
    benefits.push(
      {
        label: "Copertura iscritti Gadget",
        value: formatUpgradePercentage(getGadgetMemberReach(state.upgrades)),
      },
      {
        label: "Copertura follower Gadget",
        value: formatUpgradePercentage(getGadgetFollowerReach(state.upgrades)),
      },
    );
  }

  return benefits;
}

function getCategorySummary(state: GameState, category: UpgradeCategory) {
  switch (category) {
    case "speed":
      return `${formatNumber(state.player.writingPower)} caratteri per input · +${Math.round(getUpgradeEffectTotal(state.upgrades, "editorialAutomationMultiplier") * 100)}% Redazione`;
    case "charisma":
      return `+${Math.round(getUpgradeEffectTotal(state.upgrades, "eventContactsMultiplier") * 100)}% contatti`;
    case "writing":
      return `${Math.round(getCreativityProgress(state.upgrades) * 35)} punti Creatività · prova dopo l'email ${formatPercent(getEmailBookingChance(state))}`;
    case "welcome":
      return `${Math.round(getUpgradeEffectTotal(state.upgrades, "enrollmentProgress") * 100)}% della possibilità di Iscrizione`;
    case "equipment":
      return `−${Math.round(getUpgradeEffectTotal(state.upgrades, "equipmentWearReduction") * 100)}% usura · riserva ${formatNumber(getEquipmentPreparedWorkMaximum(state))}`;
    case "organization":
      return `+${Math.round(getUpgradeEffectTotal(state.upgrades, "automationMultiplier") * 100)}% automazione`;
    case "instructors":
      return `Forme annue ${getAnnualFormTrainingLimit(state.upgrades)}/3 · ${
        isAgonistCourseUnlocked(state.upgrades)
          ? `Corso Agonisti fino a +${getAgonistCourseMaximumStatGain(state.upgrades)}`
          : (state.upgrades["technical-arena"] ?? 0) >= 1
            ? "Arena Tecnica attiva"
            : "Corsi agonistici da sbloccare"
      }`;
    case "gadget":
      return `${formatUpgradePercentage(getGadgetMemberReach(state.upgrades))} iscritti · ${formatUpgradePercentage(getGadgetFollowerReach(state.upgrades))} follower`;
    case "secrets":
      return "Segui gli indizi per rivelare i percorsi";
    case "network":
      return `${formatNumber(state.network.schoolCount)} ${state.network.schoolCount === 1 ? "scuola fondata" : "scuole fondate"}`;
    case "social":
      return "";
  }
}

/** The node line is a soft wave: odd nodes sit lower by this much (px). */
const WAVE_AMPLITUDE = 24;
/**
 * Every lane uses the same nine columns, so nodes line up across branches; a
 * lane with more nodes (the Network delle Onde has ten) gets one column per node.
 */
const LANE_COLUMNS = 9;

function UpgradeTitle({ definition }: { definition: UpgradeDefinition }) {
  const emphasizedPart = definition.emphasizedTitlePart;
  if (!emphasizedPart) return definition.title;

  const emphasizedPartIndex = definition.title.indexOf(emphasizedPart);
  if (emphasizedPartIndex < 0) return definition.title;

  return (
    <>
      {definition.title.slice(0, emphasizedPartIndex)}
      <em>{emphasizedPart}</em>
      {definition.title.slice(emphasizedPartIndex + emphasizedPart.length)}
    </>
  );
}

/** The wave through the node centres (x = 100 per node, y = 15 or 15 + amplitude). */
function getWavePath(lastIndex: number): string {
  if (lastIndex <= 0) return "";
  const y = (index: number) => (index % 2 === 0 ? 15 : 15 + WAVE_AMPLITUDE);
  let path = `M0,${y(0)}`;
  for (let index = 1; index <= lastIndex; index += 1) {
    const from = (index - 1) * 100;
    const to = index * 100;
    path += ` C${from + 50},${y(index - 1)} ${to - 50},${y(index)} ${to},${y(index)}`;
  }
  return path;
}

function UpgradeLaneWave({
  count,
  visibleTo,
  litTo,
  columns,
}: {
  count: number;
  /** Last node that is not hidden: past it the wave is a faint dotted trail. */
  visibleTo: number;
  litTo: number;
  columns: number;
}) {
  if (count < 2) return null;
  const width = (count - 1) * 100;
  return (
    <svg
      className="upgrade-lane-wave"
      aria-hidden="true"
      viewBox={`0 0 ${width} 54`}
      preserveAspectRatio="none"
      style={{ width: `calc(${count - 1} * 100% / ${columns})` }}
    >
      {visibleTo < count - 1 ? <path className="upgrade-lane-wave-fog" d={getWavePath(count - 1)} /> : null}
      {visibleTo > 0 ? <path className="upgrade-lane-wave-base" d={getWavePath(visibleTo)} /> : null}
      {litTo > 0 ? <path className="upgrade-lane-wave-lit" d={getWavePath(litTo)} /> : null}
    </svg>
  );
}

function UpgradeNode({
  definition,
  index,
  state: stateOverride,
  selected,
  onSelect,
  onQuickBuy,
}: {
  definition: UpgradeDefinition;
  index: number;
  state?: GameState;
  selected: boolean;
  onSelect: (anchor: HTMLButtonElement) => void;
  /** Only the cheapest node on the page gets a buy button of its own. */
  onQuickBuy?: () => void;
}) {
  const state = useGameStateSlices(
    ["equipment", "gadgets", "network", "player", "school", "secretUpgradeDiscoveries", "unlocks", "upgrades"],
    stateOverride,
  );
  const level = state.upgrades[definition.id];
  const status = getUpgradeStatus(state, definition);
  const lockReason = getUpgradeLockReason(state, definition);
  const cost = getUpgradeCost(definition, level, state.upgrades);
  const unaffordable = status === "available" && state.school.euros < cost;
  const spark = useUpgradeSpark(level, status);
  const stateLabel = status === "locked"
    ? `bloccato, ${lockReason?.toLocaleLowerCase("it")}`
    : status === "completed"
      ? "completato"
      : unaffordable
        ? "disponibile, saldo insufficiente"
        : "disponibile";
  const low = index % 2 === 1;
  // Upgrade fisso (concept A, Andrea 14/10): a sealed lock on the icon, only once bought.
  const permanent = isPermanentUpgrade(definition.id) && level > 0;

  if (isUpgradeHidden(state, definition)) {
    return (
      <li className="upgrade-node-item" style={{ paddingTop: low ? WAVE_AMPLITUDE : 0 }}>
        <span className="upgrade-node hidden" role="img" aria-label="Potenziamento da scoprire">
          <span className="upgrade-node-icon" aria-hidden="true">?</span>
        </span>
      </li>
    );
  }

  return (
    <li
      className={`upgrade-node-item${onQuickBuy ? " cheapest" : ""}${spark.className}`}
      style={{
        ...spark.style,
        paddingTop: low ? WAVE_AMPLITUDE : 0,
        "--node-drop": `${low ? WAVE_AMPLITUDE : 0}px`,
        "--comet-rise": `${low ? -WAVE_AMPLITUDE : WAVE_AMPLITUDE}px`,
      } as CSSProperties}
    >
      <button
        type="button"
        className={`upgrade-node ${status}${unaffordable ? " unaffordable" : ""}${selected ? " selected" : ""}`}
        onClick={(event) => onSelect(event.currentTarget)}
        aria-label={`Apri dettagli ${definition.title}: livello ${level} di ${definition.maxLevel}, ${stateLabel}${permanent ? ", fisso per sempre" : ""}`}
        aria-pressed={selected}
      >
        {/* Keyed on the spark, so a second quick purchase replays the pop and the ring. */}
        <span key={spark.id} className="upgrade-node-icon" aria-hidden="true">
          {status === "completed" ? <span className="upgrade-node-check">✓</span> : definition.id === "jukebox" ? <Music size={19} /> : <Icon name={categoryIcons[definition.category]} />}
          {permanent ? <span className="upgrade-node-permanent"><Icon name="lock" /></span> : null}
        </span>
        <strong><UpgradeTitle definition={definition} /></strong>
        {status === "completed" ? null : status === "locked" ? (
          <span className="upgrade-node-lock">
            <Icon name="lock" />
            {lockReason}
          </span>
        ) : (
          <span className="upgrade-node-level">
            {onQuickBuy
              ? `${level}/${definition.maxLevel}`
              : <>{definition.maxLevel > 1 ? `${level}/${definition.maxLevel} · ` : ""}{formatNodePrice(cost)}</>}
          </span>
        )}
      </button>
      {spark.className.includes("just-completed") ? <span key={spark.id} className="branch-comet" aria-hidden="true" /> : null}
      {onQuickBuy ? (
        <button
          type="button"
          className="upgrade-quick-buy"
          onClick={onQuickBuy}
          disabled={unaffordable}
          aria-label={`Compra ${definition.title}`}
          title={unaffordable ? `Mancano ${formatCurrency(cost - state.school.euros)}` : "Il più economico"}
        >
          <span>Compra</span>
          <span className="upgrade-quick-buy-price">{formatNodePrice(cost)}</span>
        </button>
      ) : null}
    </li>
  );
}

function MysteryUpgradeNode({
  index,
  selected,
  onSelect,
}: {
  index: number;
  selected: boolean;
  onSelect: (anchor: HTMLButtonElement) => void;
}) {
  return (
    <li className="upgrade-node-item" style={{ paddingTop: index % 2 === 1 ? WAVE_AMPLITUDE : 0 }}>
      <button
        type="button"
        className={`upgrade-node locked mystery${selected ? " selected" : ""}`}
        onClick={(event) => onSelect(event.currentTarget)}
        aria-label="Percorso segreto: leggi l'indizio"
        aria-pressed={selected}
      >
        <span className="upgrade-node-icon" aria-hidden="true"><Icon name="lock" /></span>
        <strong>???</strong>
        <span className="upgrade-node-level">Leggi l'indizio</span>
      </button>
    </li>
  );
}

export function UpgradeDetailsDialog({
  definition,
  state: stateOverride,
  anchor,
  onClose,
  onBuy,
}: {
  definition: UpgradeDefinition;
  state?: GameState;
  anchor: HTMLButtonElement;
  onClose: () => void;
  onBuy: () => void;
}) {
  const state = useGameStateSlices(
    ["equipment", "gadgets", "network", "player", "school", "secretUpgradeDiscoveries", "unlocks", "upgrades"],
    stateOverride,
  );
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    anchorX: number;
    maxHeight: number;
    placement: "top" | "bottom";
  } | null>(null);
  const level = state.upgrades[definition.id];
  const cost = getUpgradeCost(definition, level, state.upgrades);
  const lockReason = getUpgradeLockReason(state, definition);
  const requirements = getUpgradeRequirementRows(state, definition);
  const completed = level >= definition.maxLevel;
  const affordable = state.school.euros >= cost;
  const canBuy = !lockReason && affordable && !completed;
  const undiscovered = definition.secretHint !== undefined &&
    !state.secretUpgradeDiscoveries.includes(definition.id as SecretUpgradeId);
  const branchIndex = UPGRADE_DEFINITIONS
    .filter((entry) => entry.category === definition.category && !entry.hidden)
    .findIndex((entry) => entry.id === definition.id);

  const phone = usePhone();
  usePhoneBack(true, onClose);
  // Next to the clicked node: below it, or above when the screen has more room there.
  useLayoutEffect(() => {
    if (phone) return;
    const updatePosition = () => {
      const panel = dialogRef.current;
      if (!panel) return;
      const anchorRect = anchor.getBoundingClientRect();
      const panelWidth = panel.offsetWidth;
      const panelHeight = panel.offsetHeight;
      const viewportPadding = 12;
      const gap = 10;
      const anchorCenter = anchorRect.left + anchorRect.width / 2;
      const left = Math.min(
        Math.max(viewportPadding, anchorCenter - panelWidth / 2),
        window.innerWidth - panelWidth - viewportPadding,
      );
      const availableBelow = window.innerHeight - viewportPadding - anchorRect.bottom - gap;
      const availableAbove = anchorRect.top - viewportPadding - gap;
      const fitsBelow = panelHeight <= availableBelow;
      const fitsAbove = panelHeight <= availableAbove;
      const placement = fitsBelow || (!fitsAbove && availableBelow >= availableAbove)
        ? "bottom"
        : "top";
      const maxHeight = Math.max(
        180,
        placement === "bottom" ? availableBelow : availableAbove,
      );
      const top = placement === "bottom"
        ? anchorRect.bottom + gap
        : anchorRect.top - Math.min(panelHeight, maxHeight) - gap;
      setPosition({
        left,
        top,
        anchorX: Math.min(panelWidth - 22, Math.max(22, anchorCenter - left)),
        maxHeight,
        placement,
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    document.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("scroll", updatePosition, true);
    };
  }, [anchor, definition.id, phone]);

  useEffect(() => {
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        !dialogRef.current?.contains(target) &&
        !anchor.contains(target)
      ) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    if (!phone) document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [anchor, onClose, phone]);

  return (
    <>
    {phone && <div className="phone-shop-shade" onClick={onClose} />}
    <section
      ref={dialogRef}
      className="upgrade-dialog"
      role="dialog"
      aria-labelledby="upgrade-dialog-title"
      aria-describedby="upgrade-dialog-description"
      data-placement={position?.placement ?? "bottom"}
      data-state={completed ? "completed" : lockReason ? "locked" : canBuy ? "buy" : "unaffordable"}
      style={phone ? undefined : {
        left: position?.left ?? -9999,
        top: position?.top ?? -9999,
        maxHeight: position?.maxHeight,
        visibility: position ? "visible" : "hidden",
        "--upgrade-anchor-x": `${position?.anchorX ?? 22}px`,
      } as CSSProperties}
    >
      <span className="upgrade-dialog-arrow" aria-hidden="true" />
      <div className="upgrade-dialog-content">
        <header>
          <div className="upgrade-dialog-icon"><Icon name={categoryIcons[definition.category]} /></div>
          <div>
            <span>
              {getCategoryTitle(definition.category)}
              {branchIndex >= 0 && definition.category !== "secrets" ? ` · nodo ${branchIndex + 1}` : ""}
            </span>
            <h2 id="upgrade-dialog-title">
              {undiscovered ? "???" : <UpgradeTitle definition={definition} />}
            </h2>
          </div>
          <button ref={closeButtonRef} type="button" className="upgrade-dialog-close" onClick={onClose} aria-label="Chiudi dettagli">×</button>
        </header>

        {undiscovered ? (
          <p id="upgrade-dialog-description">
            <strong>Indizio:</strong> {definition.secretHint}
          </p>
        ) : (
          <>
            {isPermanentUpgrade(definition.id) ? (
              <p className="upgrade-dialog-permanent">
                <Icon name="lock" />
                <span><b>Upgrade fisso.</b> Una volta comprato resta per sempre, anche nelle prossime scuole.</span>
              </p>
            ) : null}
            <p id="upgrade-dialog-description"><KeywordText text={definition.description} /></p>

            <dl className="upgrade-dialog-stats">
              <div>
                <dt>Livello</dt>
                <dd className="upgrade-dialog-level">
                  {definition.maxLevel > 1 ? (
                    <span className="upgrade-dialog-pips" aria-hidden="true">
                      {Array.from({ length: definition.maxLevel }, (_, pip) => (
                        <i key={pip} className={pip < level ? "is-on" : undefined} />
                      ))}
                    </span>
                  ) : null}
                  {level} di {definition.maxLevel}
                </dd>
              </div>
              <div><dt>Effetto</dt><dd><KeywordText text={definition.effectLabel} /></dd></div>
              {definition.levelNotes ? (
                <div>
                  <dt>{level > 0 ? "Ora" : "Si comincia con"}</dt>
                  <dd>
                    {definition.levelNotes[Math.max(0, level - 1)]}
                    {level > 0 && !completed ? <><br />Poi: {definition.levelNotes[level]}</> : null}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt>Si apre con</dt>
                <dd>
                  {requirements.length === 0 ? "Aperto da subito" : (
                    <ul className="upgrade-dialog-requirements">
                      {requirements.map((requirement) => (
                        <li key={requirement.full} className={requirement.met ? "is-met" : undefined}>
                          <Icon name={requirement.met ? "check" : "lock"} />
                          {requirement.full}
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            </dl>

            {completed ? (
              <p className="upgrade-dialog-status positive"><span aria-hidden="true">✓</span> Completato.</p>
            ) : (
              <button type="button" className="upgrade-dialog-buy" onClick={onBuy} disabled={!canBuy}>
                {lockReason
                  ? `Bloccato · ${formatStat(cost)} €`
                  : affordable
                    ? `Compra · ${formatStat(cost)} €`
                    : `${formatStat(cost)} € · mancano ${formatCurrency(cost - state.school.euros)}`}
              </button>
            )}
            {!completed && branchIndex >= 0 ? (
              <p className="upgrade-dialog-next">{getNextNodeText(state, definition)}</p>
            ) : null}
          </>
        )}
      </div>
    </section>
    </>
  );
}

function getNextNodeText(state: GameState, definition: UpgradeDefinition): string {
  if (definition.category === "secrets") return "";
  const branch = UPGRADE_DEFINITIONS.filter(
    (entry) => entry.category === definition.category && !entry.hidden,
  );
  const next = branch[branch.findIndex((entry) => entry.id === definition.id) + 1];
  if (!next) return "Ultimo nodo del ramo";
  return isUpgradeHidden(state, next) ? "Poi nel ramo: da scoprire" : `Poi nel ramo: ${next.title}`;
}

export function UpgradesView({
  state: stateOverride,
  onBuyUpgrade,
  onBuyAllUpgrades,
  section = "upgrades",
  onSectionChange,
  onBuyMusic,
  onBuyAppearance,
}: {
  state?: GameState;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
  /** Spends the funds on the cheapest upgrades, one after another, until nothing fits. */
  onBuyAllUpgrades?: () => void;
  section?: UpgradeSection;
  onSectionChange?: (section: UpgradeSection) => void;
  onBuyMusic?: (albumId: string, trackId?: string) => void;
  onBuyAppearance?: (itemId: string) => void;
}) {
  const state = useGameStateSlices(
    ["equipment", "gadgets", "network", "player", "school", "secretUpgradeDiscoveries", "unlocks", "upgrades",
      "music", "appearancePurchases", "debt"],
    stateOverride,
  );
  const musicAvailable = state.upgrades.jukebox > 0 && !!onBuyMusic;
  const activeSection = (section === "music" && musicAvailable) || (section === "appearance" && onBuyAppearance)
    ? section : "upgrades";
  const [showBuyAllDialog, setShowBuyAllDialog] = useState(false);
  const closeBuyAllDialog = useCallback(() => setShowBuyAllDialog(false), []);
  const buyAllPlan = activeSection === "upgrades" && onBuyAllUpgrades ? getBuyAllPreview(state) : null;
  const buyAllNote = buyAllPlan && PERMANENT_UPGRADE_IDS.some((id) => buyAllPlan.levels[id] > state.upgrades[id])
    ? "Prima i potenziamenti permanenti, anche segreti. Poi i più economici degli altri rami."
    : "Dal più economico in su, finché i fondi bastano. I percorsi segreti restano a te.";
  return (
    <main className="overview-view shop-view">
      <header className="upgrade-page-header">
        <Icon name="spark" />
        <div><h1>Upgrade</h1><p>Spendere oggi per lavorare meno domani.</p></div>
        {onSectionChange && <UpgradeNavigation section={activeSection} music={musicAvailable}
          appearance={!!onBuyAppearance} onChange={onSectionChange} />}
        <div className="upgrade-header-actions">
          {activeSection === "music" && <MusicShopControls />}
          {buyAllPlan ? (
            <button
              type="button"
              className="upgrade-buy-all"
              onClick={() => setShowBuyAllDialog(true)}
              disabled={buyAllPlan.count === 0}
              aria-label={`Compra tutto: ${buyAllPlan.count} upgrade per ${formatStat(buyAllPlan.total)} €`}
              title={`${buyAllNote} Restano ${formatCurrency(state.school.euros - buyAllPlan.total)}.`}
            >
              <Icon name="spark" />
              <span className="upgrade-buy-all-text">
                <strong>
                  Compra tutto{buyAllPlan.count > 0
                    ? ` · ${buyAllPlan.count} ${buyAllPlan.count === 1 ? "livello" : "livelli"}`
                    : ""}
                </strong>
                <small>
                  {buyAllPlan.count > 0
                    ? `${formatStat(buyAllPlan.total)} € · restano ${formatStat(state.school.euros - buyAllPlan.total)} €`
                    : "Niente alla portata dei fondi"}
                </small>
              </span>
            </button>
          ) : null}
        </div>
      </header>
      {showBuyAllDialog && buyAllPlan && onBuyAllUpgrades ? (
        <BuyAllDialog
          plan={buyAllPlan}
          currentLevels={state.upgrades}
          schoolCount={state.network.schoolCount}
          note={buyAllNote}
          remaining={state.school.euros - buyAllPlan.total}
          onClose={closeBuyAllDialog}
          onConfirm={() => {
            closeBuyAllDialog();
            onBuyAllUpgrades();
          }}
        />
      ) : null}

      {activeSection === "appearance" && onBuyAppearance ? (
        <AppearanceShop funds={getSpendableEuros(state)} owned={state.appearancePurchases} onBuy={onBuyAppearance} />
      ) : activeSection === "music" && onBuyMusic ? (
        <MusicShop funds={state.school.euros} onBuy={onBuyMusic} />
      ) : (
        <UpgradeTree state={stateOverride} onBuyUpgrade={onBuyUpgrade} />
      )}
    </main>
  );
}

function UpgradeTree({ state: stateOverride, onBuyUpgrade }: {
  state?: GameState;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
}) {
  const state = useGameStateSlices(
    ["equipment", "gadgets", "network", "player", "school", "secretUpgradeDiscoveries", "unlocks", "upgrades"],
    stateOverride,
  );
  const phone = usePhone();
  const [branch, setBranch] = useState<string | null>(null);
  usePhoneBack(Boolean(branch), () => setBranch(null));
  const [selection, setSelection] = useState<{
    upgradeId: UpgradeId;
    anchor: HTMLButtonElement;
  } | null>(null);
  const selectedDefinition = selection
    ? UPGRADE_DEFINITIONS.find((definition) => definition.id === selection.upgradeId) ?? null
    : null;
  const closeDetails = useCallback(() => {
    const anchor = selection?.anchor;
    setSelection(null);
    window.requestAnimationFrame(() => anchor?.focus());
  }, [selection]);
  // A click anywhere else closes the «A cosa serve» note of a branch.
  useEffect(() => {
    const closeGoals = (event: PointerEvent) => {
      document.querySelectorAll<HTMLDetailsElement>(".upgrade-branch-goal[open]").forEach((goal) => {
        if (!(event.target instanceof Node && goal.contains(event.target))) goal.open = false;
      });
    };
    document.addEventListener("pointerdown", closeGoals);
    return () => document.removeEventListener("pointerdown", closeGoals);
  }, []);
  const toggleDetails = (upgradeId: UpgradeId, anchor: HTMLButtonElement) =>
    setSelection((current) => current?.upgradeId === upgradeId ? null : { upgradeId, anchor });
  let availableCount = 0;
  let completedCount = 0;
  let boughtLevels = 0;
  let recommendedUpgrade: { definition: UpgradeDefinition; cost: number } | undefined;
  for (const definition of UPGRADE_DEFINITIONS) {
    if (definition.category === "secrets") continue;
    if (!isUpgradeVisible(state, definition)) continue;
    const status = getUpgradeStatus(state, definition);
    boughtLevels += state.upgrades[definition.id] ?? 0;
    if (status === "completed") {
      completedCount += 1;
      continue;
    }
    if (status !== "available") continue;
    availableCount += 1;
    if (definition.optional) continue;
    const cost = getUpgradeCost(
      definition,
      state.upgrades[definition.id],
      state.upgrades,
    );
    if (!recommendedUpgrade || cost < recommendedUpgrade.cost) {
      recommendedUpgrade = { definition, cost };
    }
  }
  const upgradeBenefits = getUpgradeBenefitsSummary(state);
  const buyCheapest = recommendedUpgrade
    ? () => onBuyUpgrade(recommendedUpgrade.definition.id)
    : undefined;

  return (
    <>
      <section className="upgrade-tree-section" aria-labelledby="upgrade-tree-title">
        <div className="upgrade-tree-heading">
          <h2 id="upgrade-tree-title" className="sr-only">Piano degli Upgrade</h2>
          <p>
            {completedCount} {completedCount === 1 ? "potenziamento completato" : "potenziamenti completati"} · {boughtLevels} {boughtLevels === 1 ? "livello comprato" : "livelli comprati"}. I punti nel ramo svelano nuovi potenziamenti.
          </p>
          <div className="upgrade-tree-legend" aria-label="Legenda stati">
            <span><i className="available" />Da comprare ({availableCount})</span>
            <span><i className="unaffordable" />Fondi insufficienti</span>
            <span><i className="completed" />Completati</span>
            <span className="hidden"><i>?</i>Da scoprire</span>
          </div>
        </div>

        <details className="upgrade-benefits-summary" aria-label="Riepilogo dei bonus ottenuti dagli upgrade">
          <summary>Bonus totali <span>({upgradeBenefits.length})</span></summary>
          <ul>
            {upgradeBenefits.map((benefit) => (
              <li key={benefit.label}><span>{benefit.label}</span> {benefit.value}</li>
            ))}
          </ul>
        </details>

        <div className="upgrade-lanes">
          {UPGRADE_CATEGORIES.filter(
            (category) => isUpgradeCategoryVisible(state, category.id),
          ).map((category) => {
            const definitions = UPGRADE_DEFINITIONS.filter(
              (definition) => definition.category === category.id && !definition.hidden,
            );
            const isSecrets = category.id === "secrets";
            const expanded = !phone || branch === category.id;
            const buyable = phone && !isSecrets ? definitions.filter(item =>
              !isUpgradeHidden(state, item) && getUpgradeStatus(state, item) === "available" &&
              getUpgradeCost(item, state.upgrades[item.id], state.upgrades) <= state.school.euros
            ).length : 0;
            const points = getUpgradeCategoryPoints(state.upgrades, category.id);
            const branchComplete = !isSecrets && definitions.every(
              (definition) => definition.optional || state.upgrades[definition.id] >= definition.maxLevel,
            );
            // The wave lights up to the node after the last completed one.
            const lastCompleted = definitions.reduce(
              (last, definition, index) => state.upgrades[definition.id] >= definition.maxLevel ? index : last,
              -1,
            );
            const visibleTo = definitions.reduce(
              (last, definition, index) => isUpgradeHidden(state, definition) ? last : index,
              0,
            );
            const litTo = lastCompleted < 0 ? 0 : Math.min(lastCompleted + 1, visibleTo);
            return (
              <section
                className={`upgrade-lane${branchComplete ? " complete" : ""}${isSecrets ? " secrets" : ""}`}
                key={category.id}
                aria-labelledby={`upgrade-branch-${category.id}`}
              >
                {phone ? (
                  <button type="button" className="phone-branch" aria-expanded={expanded}
                    onClick={event => {
                      setBranch(expanded ? null : category.id);
                      const button = event.currentTarget;
                      if (!expanded) requestAnimationFrame(() => button.scrollIntoView({ block: "start" }));
                    }}>
                    <span className="upgrade-branch-icon"><Icon name={categoryIcons[category.id]} /></span>
                    <span>
                      <strong id={`upgrade-branch-${category.id}`}>{category.title}</strong>
                      <small>{getCategorySummary(state, category.id).replace(/^1 caratteri /, "1 carattere ")}</small>
                    </span>
                    <span>
                      {branchComplete ? "Completo" : buyable ? `${buyable} in vendita` : isSecrets ? "Indizi" : `${points} pt`}
                    </span>
                    <b aria-hidden="true">{expanded ? "−" : "+"}</b>
                  </button>
                ) : <div className="upgrade-lane-heading">
                  <div className="upgrade-lane-title">
                    <span className="upgrade-branch-icon"><Icon name={categoryIcons[category.id]} /></span>
                    <h3 id={`upgrade-branch-${category.id}`}>
                      {category.title}
                      {branchComplete ? <span className="sr-only"> (completo)</span> : null}
                    </h3>
                    <details className="upgrade-branch-goal">
                      <summary aria-label={`A cosa serve ${category.title}`}>i</summary>
                      <div className="upgrade-branch-goal-note">
                        <span>A cosa serve</span>
                        <p><KeywordText text={category.description} /></p>
                      </div>
                    </details>
                  </div>
                  <p>{getCategorySummary(state, category.id)}</p>
                  {isSecrets || category.id === "network" ? null : (
                    <span className="upgrade-lane-points">
                      <strong>{points}</strong> {points === 1 ? "punto" : "punti"} nel ramo
                    </span>
                  )}
                </div>}
                {expanded && <div className="upgrade-lane-track">
                  {phone && <p><KeywordText text={category.description} /></p>}
                  <div
                    className="upgrade-lane-canvas"
                    style={{ "--lane-columns": Math.max(LANE_COLUMNS, definitions.length) } as CSSProperties}
                  >
                    {!phone && <UpgradeLaneWave
                      count={definitions.length}
                      visibleTo={visibleTo}
                      litTo={litTo}
                      columns={Math.max(LANE_COLUMNS, definitions.length)}
                    />}
                    <ol className="upgrade-lane-nodes">
                      {definitions.map((definition, index) =>
                        phone && !isSecrets && isUpgradeHidden(state, definition) ? null :
                        isSecrets &&
                        !state.secretUpgradeDiscoveries.includes(
                          definition.id as SecretUpgradeId,
                        ) ? (
                          <MysteryUpgradeNode
                            key={definition.id}
                            index={index}
                            selected={selection?.upgradeId === definition.id}
                            onSelect={(anchor) => toggleDetails(definition.id, anchor)}
                          />
                        ) : (
                          <UpgradeNode
                            key={definition.id}
                            definition={definition}
                            index={index}
                            state={stateOverride}
                            selected={selection?.upgradeId === definition.id}
                            onSelect={(anchor) => toggleDetails(definition.id, anchor)}
                            onQuickBuy={recommendedUpgrade?.definition.id === definition.id ? buyCheapest : undefined}
                          />
                        )
                      )}
                    </ol>
                    {phone && !isSecrets && visibleTo < definitions.length - 1 &&
                      <small>Ancora da scoprire nel ramo · {definitions.length - 1 - visibleTo}</small>}
                  </div>
                </div>}
              </section>
            );
          })}
        </div>
      </section>

      {selectedDefinition && selection ? (
        <UpgradeDetailsDialog
          definition={selectedDefinition}
          state={stateOverride}
          anchor={selection.anchor}
          onClose={closeDetails}
          onBuy={() => onBuyUpgrade(selectedDefinition.id)}
        />
      ) : null}
    </>
  );
}
