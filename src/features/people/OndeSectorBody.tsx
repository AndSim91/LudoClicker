import { ProgressBar } from "../../components/common/ProgressBar";
import { formatCompactNumber } from "../../components/outlook-shell/resourceFormatting";
import { GADGET_DEFINITIONS, GADGET_PRODUCT_ORDER } from "../../content/gadgets";
import { getGadgetIncomeSummary } from "../../game/gadgetIncomeEstimate";
import { getMonthlySocialIncome, getSocialEventPromotionBonus } from "../../game/social";
import type { CollaboratorMasteryRole, GameState } from "../../game/types";
import { formatCurrency, formatPercent, formatWholeCurrency } from "../../shared/formatters";
import type { CollaboratorAutomationPresentation } from "./collaboratorAutomationPresentation";
import { shopSetup } from "./gadget/shopModel";
import { workshopSetup } from "./workshop/workshopModel";
import { SectorScene } from "./SectorScene";

function SceneRow({ row }: { row: CollaboratorAutomationPresentation }) {
  return (
    <div className={`sector-scene-row${row.inactive ? " is-inactive" : ""}`}>
      <span>
        <strong className="game-title" title={row.title}>{row.title}</strong>
        {row.progress !== undefined
          ? <small>{Math.round(row.progress)}%</small>
          : row.detail ? <small>{row.detail}</small> : null}
      </span>
      {row.progress !== undefined ? (
        <ProgressBar
          label={row.progressLabel ?? row.title}
          value={row.progress}
          durationMs={row.durationMs}
        />
      ) : (
        // S1 (06/10): the empty track keeps the row as tall as a working one.
        <span className="sector-scene-track" aria-hidden="true" />
      )}
    </div>
  );
}

function SceneFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="sector-scene-fact">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function getEventProgress(event: GameState["acquisitionEvents"][number], now: number) {
  const duration = event.resolvesAt - event.startedAt;
  return duration <= 0 ? 100 : Math.min(100, Math.max(0, (now - event.startedAt) / duration * 100));
}

/**
 * E1 (14/10, replaces the tall ticks of E2a): the track splits into one segment
 * per running event, nearest to its result first, filled from the left. As tall
 * as the empty track, so the scene above never shrinks when events start.
 */
function EventTicks({ state, now }: { state: GameState; now: number }) {
  const running = state.acquisitionEvents
    .filter((event) => event.status === "running" && event.collaboratorId)
    .sort((a, b) => a.resolvesAt - b.resolvesAt);
  const progress = running.map((event) => getEventProgress(event, now));
  const average = progress.reduce((sum, value) => sum + value, 0) / running.length;
  return (
    <div className="sector-scene-row">
      <span>
        <strong className="game-title">{running.length} {running.length === 1 ? "evento" : "eventi"} in corso</strong>
        <small>media {Math.round(average)}%</small>
      </span>
      <div className="event-ticks" aria-hidden="true">
        {running.map((event, index) => (
          <i key={event.id}><b style={{ transform: `scaleX(${progress[index] / 100})` }} /></i>
        ))}
      </div>
    </div>
  );
}

function getRevenueLeader(state: GameState) {
  const { monthlyRevenue } = state.gadgets;
  if (monthlyRevenue.month !== state.school.currentMonth) return;
  const { totals } = monthlyRevenue;
  const id = GADGET_PRODUCT_ORDER.reduce((best, item) => totals[item] > totals[best] ? item : best);
  if (totals[id] > 0) return { id, name: GADGET_DEFINITIONS[id].name, revenue: totals[id] };
}

/**
 * The body of a sector card in Modalità Onde: the animated scene, then the
 * work in progress as one or two bars. Same height for every sector.
 */
export function OndeSectorBody({
  state,
  role,
  staff,
  activity,
  socialActivities,
  now,
}: {
  state: GameState;
  role: CollaboratorMasteryRole;
  staff: number;
  activity: CollaboratorAutomationPresentation;
  socialActivities?: CollaboratorAutomationPresentation[];
  now: number;
}) {
  const idle = staff === 0;
  if (role === "writing") {
    return (
      <>
        <SectorScene role={role} idle={idle} social={state.unlocks.social}>
          {state.unlocks.social ? (
            <>
              <span className="sector-scene-chip is-top-left">{formatCompactNumber(state.school.followers ?? 0)} follower</span>
              <span className="sector-scene-chip is-top-right">{formatWholeCurrency(getMonthlySocialIncome(state))}/mese</span>
              <span className="sector-scene-chip is-top-right is-second is-teal">
                +{formatPercent(getSocialEventPromotionBonus(state.school.followers ?? 0))} Eventi
              </span>
            </>
          ) : null}
        </SectorScene>
        <div className="sector-scene-data">
          {(socialActivities ?? [activity]).map((row) => <SceneRow key={row.title} row={row} />)}
        </div>
      </>
    );
  }

  if (role === "events") {
    const anyRunning = state.acquisitionEvents.some((event) => event.status === "running" && event.collaboratorId);
    return (
      <>
        <SectorScene role={role} idle={idle} upgrades={state.upgrades} />
        <div className="sector-scene-data">
          {anyRunning ? <EventTicks state={state} now={now} /> : <SceneRow row={activity} />}
        </div>
      </>
    );
  }

  if (role === "gadget") {
    const leader = getRevenueLeader(state);
    const income = getGadgetIncomeSummary(state);
    return (
      <>
        <SectorScene role={role} idle={idle} shop={shopSetup(state, idle, leader?.id, staff)}>
          <span className="sector-scene-chip is-top-right">{income.months ? "Media" : "Stima"} {formatWholeCurrency(income.value)}/mese</span>
        </SectorScene>
        <div className="sector-scene-data">
          <SceneRow row={activity} />
          {leader
            ? <SceneFact label="Primo per ricavi del mese" value={`${leader.name} · ${formatCurrency(leader.revenue)}`} />
            : null}
        </div>
      </>
    );
  }

  return (
    <>
      <SectorScene role={role} idle={idle} workshop={role === "equipment" ? workshopSetup(state, idle, activity.progress) : undefined} />
      <div className="sector-scene-data">
        <SceneRow row={activity} />
        {role === "equipment"
          ? <SceneFact label="Usura attrezzatura" value={`${Math.round(state.equipment.wear)}/100`} />
          : null}
      </div>
    </>
  );
}
