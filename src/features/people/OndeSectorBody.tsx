import { memo } from "react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { SchoolSaberBlade } from "../../components/equipment/SchoolSaber";
import { formatCompactBalance, formatCompactNumber } from "../../components/outlook-shell/resourceFormatting";
import { GADGET_PRODUCT_ORDER } from "../../content/gadgets";
import { getAvailableSwords, getEffectiveDamagedSwords, getReservedSwords } from "../../game/equipment";
import { getGadgetIncomeSummary } from "../../game/gadgetIncomeEstimate";
import { useGameState } from "../../game/GameStateContext";
import { useGameTimeSource } from "../../game/GameTimeContext";
import { selectActiveEmail } from "../../game/selectors";
import { getMonthlySocialIncome, getSocialEventPromotionBonus } from "../../game/social";
import type { CollaboratorMasteryRole, GameState } from "../../game/types";
import { formatPercent, formatStat, formatWholeCurrency } from "../../shared/formatters";
import {
  getEquipmentAutomationPresentation,
  getSocialContentProgress,
  getWritingProgress,
} from "./collaboratorAutomationPresentation";
import { shopSetup } from "./gadget/shopModel";
import { PhoneEquipmentStats, PhoneEventStats, PhoneGadgetStats } from "./PhoneSectorActivity";
import { PhoneWritingStats } from "./PhoneWritingStats";
import { monthlyGadgetSales } from "./sectorMetrics";
import { SectorEventBadge, SectorEventMetrics } from "./SectorEventMetrics";
import { SectorScene } from "./SectorScene";
import { workshopSetup } from "./workshop/workshopModel";

function shortCount(value: number) {
  return value >= 10_000 ? formatCompactNumber(value) : formatStat(value);
}

function monthlyAmount(value: number) {
  return value >= 1_000_000 ? `${formatCompactNumber(value)} €` : formatWholeCurrency(value);
}

function WritingRing({ label, progress, detail }: { label: string; progress?: number; detail: string }) {
  return (
    <div title={detail}>
      <ProgressBar variant="circular" label={label} value={progress ?? 0}
        valueText={progress === undefined ? detail : undefined} />
      <span>{label} <b>{progress === undefined ? "—" : `${Math.round(progress)}%`}</b></span>
    </div>
  );
}

type SectorVariant = "card" | "preview" | "detail";
type SceneProps = { idle: boolean; variant: SectorVariant };

function writingBadge(state: GameState, idle: boolean) {
  const income = getMonthlySocialIncome(state);
  if (income > 0) return `${formatCompactBalance(income)}/mese`;
  if (idle) return "Nessun addetto";
  if (state.unlocks.social) return `Contenuti ${Math.round(getSocialContentProgress(state))}%`;
  const email = selectActiveEmail(state);
  return email ? `Email ${getWritingProgress(email)}%` : "In attesa";
}

function WritingSector({ idle, variant }: SceneProps) {
  const state = useGameState();
  const social = state.unlocks.social;
  const followers = state.school.followers ?? 0;
  const studio = { idle, social, followers };
  if (variant === "preview") return (
    <SectorScene role="writing" {...studio}>
      {social && <div className="sr-only">{formatStat(followers)} follower,</div>}
      <span className="sector-scene-chip">{writingBadge(state, idle)}</span>
    </SectorScene>
  );
  if (variant === "detail") return (
    <>
      <SectorScene role="writing" {...studio} />
      <PhoneWritingStats idle={idle} />
    </>
  );
  const email = !idle || social ? selectActiveEmail(state) : undefined;
  return (
    <>
      <SectorScene role="writing" {...studio}>
        {social && <>
          <span className="sector-scene-chip is-top-left">{formatCompactNumber(followers)} follower</span>
          <span className="sector-scene-chip is-top-right">{monthlyAmount(getMonthlySocialIncome(state))}/mese</span>
        </>}
      </SectorScene>
      <div className={`sector-scene-data sector-writing${social ? " sector-pair" : ""}`}>
        {social && <WritingRing label="Contenuti" progress={getSocialContentProgress(state)} detail="Produzione dei prossimi contenuti Social" />}
        <WritingRing label={social ? "Email" : email?.subject ?? "In attesa"}
          progress={email ? getWritingProgress(email) : undefined}
          detail={email?.subject ?? "Nessuna email da scrivere"} />
      </div>
    </>
  );
}

const WORKSHOP_LABELS = {
  empty: "In attesa", order: "In ordine", waiting: "Spade occupate", unfunded: "Fondi insufficienti",
  prepare: "Banco", full: "Banco pronto", sword: "Riparazione", wear: "Manutenzione",
};

function EquipmentSector({ idle, variant }: SceneProps) {
  const state = useGameState();
  const now = useGameTimeSource()?.getNow() ?? state.automation.lastProcessedAt;
  const { equipment } = state;
  const activity = idle ? undefined : getEquipmentAutomationPresentation(state, now);
  const workshop = workshopSetup(state, idle, activity?.progress);
  const broken = getEffectiveDamagedSwords(equipment);
  if (variant === "detail") return (
    <>
      <SectorScene role="equipment" idle={idle} workshop={workshop} />
      <PhoneEquipmentStats task={WORKSHOP_LABELS[workshop.task]} progress={activity?.progress}
        detail={activity?.detail} broken={broken} />
    </>
  );
  const wear = `Usura ${Math.round(equipment.wear)}/100`;
  const progress = activity?.progress !== undefined && workshop.task !== "full"
    ? ` ${Math.round(activity.progress)}%` : "";
  const task = WORKSHOP_LABELS[workshop.task] + progress;
  if (variant === "preview") {
    // La manutenzione completa un punto alla volta. In piccolo è più utile l'usura residua.
    let status = task;
    if (idle && broken) status = broken === 1 ? "1 spada rotta" : `${shortCount(broken)} spade rotte`;
    else if (workshop.task === "wear" || (idle && equipment.wear > 0)) status = wear;
    else if (idle) status = "Nessun addetto";
    return (
      <SectorScene role="equipment" idle={idle} workshop={workshop}>
        <span className="sector-scene-chip">{status}</span>
      </SectorScene>
    );
  }
  const free = getAvailableSwords(equipment);
  const used = getReservedSwords(equipment);
  const total = equipment.totalSwords;
  return (
    <>
      <SectorScene role="equipment" idle={idle} workshop={workshop}>
        <span className="sector-scene-chip is-top-left" title={activity?.detail}>{task}</span>
        <span className="sector-scene-chip is-top-right is-teal">{wear}</span>
      </SectorScene>
      <div className="sector-scene-data sector-equipment">
        <div className="sector-metric" title={`${formatStat(free)}/${formatStat(total)} libere · ${formatStat(used)} in uso · ${formatStat(broken)} rotte`}>
          <b>{shortCount(free)}/{shortCount(total)} {free === 1 ? "libera" : "libere"}</b>
          <span>{shortCount(used)} in uso · {shortCount(broken)} {broken === 1 ? "rotta" : "rotte"}</span>
        </div>
        <SchoolSaberBlade equipment={equipment} />
      </div>
    </>
  );
}

function GadgetSector({ staff, variant }: { staff: number; variant: SectorVariant }) {
  const state = useGameState();
  const { totals } = state.gadgets.monthlyRevenue;
  const { earned, sold } = monthlyGadgetSales(state);
  const leader = earned > 0
    ? GADGET_PRODUCT_ORDER.reduce((best, id) => totals[id] > totals[best] ? id : best)
    : undefined;
  const shop = shopSetup(state, !staff, leader, staff);
  const { value, months } = getGadgetIncomeSummary(state);
  const reference = months ? "Media" : "Stima";
  if (variant === "preview") return (
    <SectorScene role="gadget" idle={!staff} shop={shop}>
      <span className="sector-scene-chip">{reference} {formatCompactBalance(value)}/mese</span>
    </SectorScene>
  );
  const detail = variant === "detail";
  const count = shop.catalog.length;
  const delta = value > 0 ? (earned - value) / value : undefined;
  const percent = delta === undefined ? undefined : Math.round(delta * 100);
  const sign = percent === undefined || percent === 0 ? "" : percent > 0 ? "+" : "−";
  const change = percent === undefined ? "—" : `${sign}${shortCount(Math.abs(percent))}%`;
  return (
    <>
      <SectorScene role="gadget" idle={!staff} shop={shop}>
        {!detail && <>
          <span className="sector-scene-chip is-top-left is-teal">
            {count} {count === 1 ? "prodotto attivo" : "prodotti attivi"}
          </span>
          <span className="sector-scene-chip is-top-right">{reference} {monthlyAmount(value)}/mese</span>
        </>}
      </SectorScene>
      {detail && <PhoneGadgetStats shop={shop} sold={sold} earned={earned} value={value} months={months} />}
      <div className={`sector-scene-data sector-income${(delta ?? 0) < 0 ? " is-below" : ""}`}
        title={`Questo mese ${formatWholeCurrency(earned)} · ${reference} ${formatWholeCurrency(value)}`}>
        <div className="sector-metric">
          <b>{detail ? (months ? "Rispetto alla media" : "Rispetto alla stima") : `Questo mese ${monthlyAmount(earned)}`}</b>
          <b>{change}</b>
        </div>
        <span className={`sector-meter${delta !== undefined ? " has-reference" : ""}`} aria-hidden="true">
          <i style={{ transform: `scaleX(${Math.min(1, Math.abs(delta ?? 0))})` }} />
        </span>
      </div>
    </>
  );
}

function EventsSector({ idle, variant }: SceneProps) {
  const state = useGameState();
  const time = useGameTimeSource();
  if (variant === "preview") return (
    <SectorScene role="events" idle={idle} upgrades={state.upgrades}>
      <SectorEventBadge events={state.acquisitionEvents} contacts={state.monthlyEventContacts} idle={idle} />
    </SectorScene>
  );
  const now = time?.getNow() ?? state.automation.lastProcessedAt;
  return (
    <>
      <SectorScene role="events" idle={idle} upgrades={state.upgrades}>
        {variant !== "detail" && state.unlocks.social && (
          <span className="sector-scene-chip is-top-right is-teal">
            +{formatPercent(getSocialEventPromotionBonus(state.school.followers ?? 0))} dai Social
          </span>
        )}
      </SectorScene>
      {variant === "detail" && <PhoneEventStats />}
      <SectorEventMetrics events={state.acquisitionEvents} contacts={state.monthlyEventContacts}
        now={now} paused={time?.isPaused ?? false} />
    </>
  );
}

export const OndeSectorBody = memo(function OndeSectorBody({ role, staff, variant = "card" }: {
  role: CollaboratorMasteryRole;
  staff: number;
  variant?: SectorVariant;
}) {
  const idle = staff === 0;
  switch (role) {
    case "writing": return <WritingSector variant={variant} idle={idle} />;
    case "equipment": return <EquipmentSector variant={variant} idle={idle} />;
    case "gadget": return <GadgetSector variant={variant} staff={staff} />;
    case "events": return <EventsSector variant={variant} idle={idle} />;
    default: return null;
  }
});
