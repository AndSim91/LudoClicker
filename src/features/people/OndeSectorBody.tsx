import { memo } from "react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { SchoolSaberBlade } from "../../components/equipment/SchoolSaber";
import { formatCompactBalance, formatCompactNumber } from "../../components/outlook-shell/resourceFormatting";
import { GADGET_PRODUCT_ORDER } from "../../content/gadgets";
import { getGameMonthName } from "../../game/calendar";
import { getAvailableSwords, getEffectiveDamagedSwords, getReservedSwords } from "../../game/equipment";
import { getGadgetIncomeSummary } from "../../game/gadgetIncomeEstimate";
import { useGameState } from "../../game/GameStateContext";
import { useGameTimeSource } from "../../game/GameTimeContext";
import { getBusyEventCollaboratorIds } from "../../game/runtimeIndexes";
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
import { SectorEventMetrics } from "./SectorEventMetrics";
import { SectorScene } from "./SectorScene";
import { workshopSetup } from "./workshop/workshopModel";

function shortCount(value: number) {
  return value >= 10_000 ? formatCompactNumber(value) : formatStat(value);
}

function monthlyAmount(value: number) {
  return value >= 1_000_000 ? `${formatCompactNumber(value)} €` : formatWholeCurrency(value);
}

function shortMonth(month: number) {
  return getGameMonthName(month).slice(0, 3);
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

type SceneProps = { idle: boolean; compact?: boolean };

function writingBadge(state: GameState, idle: boolean) {
  const income = getMonthlySocialIncome(state);
  if (income > 0) return `${formatCompactBalance(income)}/mese`;
  if (idle) return "Nessun addetto";
  if (state.unlocks.social) return `Contenuti ${Math.round(getSocialContentProgress(state))}%`;
  const email = selectActiveEmail(state);
  return email ? `Email ${getWritingProgress(email)}%` : "In attesa";
}

function WritingSector({ idle, compact }: SceneProps) {
  const state = useGameState();
  const social = state.unlocks.social;
  if (compact) return (
    <SectorScene role="writing" idle={idle} social={social}>
      <span className="sector-scene-chip">{writingBadge(state, idle)}</span>
    </SectorScene>
  );
  const email = !idle || social ? selectActiveEmail(state) : undefined;
  return (
    <>
      <SectorScene role="writing" idle={idle} social={social}>
        {social && <>
          <span className="sector-scene-chip is-top-left">{formatCompactNumber(state.school.followers ?? 0)} follower</span>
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

function EquipmentSector({ idle, compact }: SceneProps) {
  const state = useGameState();
  const now = useGameTimeSource()?.getNow() ?? state.automation.lastProcessedAt;
  const { equipment } = state;
  const activity = idle ? undefined : getEquipmentAutomationPresentation(state, now);
  const workshop = workshopSetup(state, idle, activity?.progress);
  const broken = getEffectiveDamagedSwords(equipment);
  const wear = `Usura ${Math.round(equipment.wear)}/100`;
  const progress = activity?.progress !== undefined && workshop.task !== "full"
    ? ` ${Math.round(activity.progress)}%` : "";
  const task = WORKSHOP_LABELS[workshop.task] + progress;
  if (compact) {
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

function GadgetSector({ staff, compact }: { staff: number; compact?: boolean }) {
  const state = useGameState();
  const revenue = state.gadgets.monthlyRevenue;
  const { totals } = revenue;
  const current = revenue.month === state.school.currentMonth;
  const earned = current ? Object.values(totals).reduce((sum, amount) => sum + amount, 0) : 0;
  const leader = current && earned > 0
    ? GADGET_PRODUCT_ORDER.reduce((best, id) => totals[id] > totals[best] ? id : best)
    : undefined;
  const shop = shopSetup(state, !staff, leader, staff);
  if (compact) return (
    <SectorScene role="gadget" idle={!staff} shop={shop}>
      <span className="sector-scene-chip">{formatCompactBalance(earned)} · {shortMonth(state.school.currentMonth)}</span>
    </SectorScene>
  );
  const { value, months } = getGadgetIncomeSummary(state);
  const reference = months ? "Media" : "Stima";
  const count = shop.catalog.length;
  const delta = value > 0 ? (earned - value) / value : undefined;
  const percent = delta === undefined ? undefined : Math.round(delta * 100);
  const sign = percent === undefined || percent === 0 ? "" : percent > 0 ? "+" : "−";
  const change = percent === undefined ? "—" : `${sign}${shortCount(Math.abs(percent))}%`;
  return (
    <>
      <SectorScene role="gadget" idle={!staff} shop={shop}>
        <span className="sector-scene-chip is-top-left is-teal">
          {count} {count === 1 ? "prodotto attivo" : "prodotti attivi"}
        </span>
        <span className="sector-scene-chip is-top-right">{reference} {monthlyAmount(value)}/mese</span>
      </SectorScene>
      <div className={`sector-scene-data sector-income${(delta ?? 0) < 0 ? " is-below" : ""}`}
        title={`Questo mese ${formatWholeCurrency(earned)} · ${reference} ${formatWholeCurrency(value)}`}>
        <div className="sector-metric">
          <b>Questo mese {monthlyAmount(earned)}</b>
          <b>{change}</b>
        </div>
        <span className={`sector-meter${delta !== undefined ? " has-reference" : ""}`} aria-hidden="true">
          <i style={{ transform: `scaleX(${Math.min(1, Math.abs(delta ?? 0))})` }} />
        </span>
      </div>
    </>
  );
}

function eventsBadge(state: GameState, idle: boolean) {
  const total = state.monthlyEventContacts?.total ?? 0;
  if (total) {
    const label = total === 1 ? "contatto" : "contatti";
    return `${shortCount(total)} ${label} · ${shortMonth(state.school.currentMonth)}`;
  }
  const running = getBusyEventCollaboratorIds(state.acquisitionEvents).size;
  if (running) return `${shortCount(running)} in corso`;
  return idle ? "Nessun addetto" : "In attesa";
}

function EventsSector({ idle, compact }: SceneProps) {
  const state = useGameState();
  const time = useGameTimeSource();
  if (compact) return (
    <SectorScene role="events" idle={idle} upgrades={state.upgrades}>
      <span className="sector-scene-chip is-teal">{eventsBadge(state, idle)}</span>
    </SectorScene>
  );
  const now = time?.getNow() ?? state.automation.lastProcessedAt;
  return (
    <>
      <SectorScene role="events" idle={idle} upgrades={state.upgrades}>
        {state.unlocks.social && (
          <span className="sector-scene-chip is-top-right is-teal">
            +{formatPercent(getSocialEventPromotionBonus(state.school.followers ?? 0))} dai Social
          </span>
        )}
      </SectorScene>
      <SectorEventMetrics events={state.acquisitionEvents} contacts={state.monthlyEventContacts}
        now={now} paused={time?.isPaused ?? false} />
    </>
  );
}

export const OndeSectorBody = memo(function OndeSectorBody({ role, staff, compact }: {
  role: CollaboratorMasteryRole;
  staff: number;
  compact?: boolean;
}) {
  const idle = staff === 0;
  switch (role) {
    case "writing": return <WritingSector compact={compact} idle={idle} />;
    case "equipment": return <EquipmentSector compact={compact} idle={idle} />;
    case "gadget": return <GadgetSector compact={compact} staff={staff} />;
    case "events": return <EventsSector compact={compact} idle={idle} />;
    default: return null;
  }
});
