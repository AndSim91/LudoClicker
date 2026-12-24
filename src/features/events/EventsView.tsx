import { usePhone } from "../../shared/usePhone";
import { ListFilter, UsersRound } from "lucide-react";
import { useMemo, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { ProgressBar } from "../../components/common/ProgressBar";
import { ACQUISITION_EVENTS, isAcquisitionEventUnlocked, type AcquisitionEventDefinition } from "../../content/events";
import { GAME_CONFIG } from "../../game/config";
import { useGameStateSlices } from "../../game/GameStateContext";
import { isEventCooldownActive } from "../../game/eventCooldowns";
import { useGameTime, useGameTimeSource } from "../../game/GameTimeContext";
import { selectContactsAwaitingEmail } from "../../game/selectors";
import type { AcquisitionEvent, GameState } from "../../game/types";
import { getEventContext, getEventPresentation, quantityLabel } from "./eventPresentation";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import { isCollaboratorAreaVisible } from "../../game/unlocks";
import { SectorScene } from "../people/SectorScene";
import { EventArt } from "./EventArt";
import { PhoneEventRow } from "./PhoneEventRow";
import { POTENTIAL_LEVELS } from "./eventMeters";

// Fase 8: the «risk» is how much the number of contacts varies, not a danger.
const OUTCOME_LABELS: Record<AcquisitionEventDefinition["risk"], string> = {
  Basso: "sicuro",
  Medio: "variabile",
  Alto: "imprevedibile",
};

// Fase 8: the seconds ring at the left of the event button (concept A+B).
function EventRing({ value, label }: { value: number; label: string }) {
  return (
    <span className="event-action-ring" aria-hidden="true">
      <svg viewBox="0 0 36 36">
        <circle className="event-action-ring-track" cx="18" cy="18" r="15.9155" />
        <circle
          className="event-action-ring-arc"
          cx="18"
          cy="18"
          r="15.9155"
          strokeDasharray={`${Math.min(100, Math.max(0, value))} 100`}
        />
      </svg>
      {label ? <span>{label}</span> : <i className="event-action-play" />}
    </span>
  );
}

export function EventsView({
  state: stateOverride,
  onStart,
  onDialogOpenChange,
  onCancel = () => undefined,
}: {
  state?: GameState;
  onDialogOpenChange?: (open: boolean) => void;
  onStart: (definitionId: AcquisitionEvent["definitionId"]) => void;
  onCancel?: (eventId: string) => void;
}) {
  const outlook = useOutlookTheme();
  const phone = usePhone();
  const [onlyRunning, setOnlyRunning] = useState(false);
  const state = useGameStateSlices(
    [
      "acquisitionEvents",
      "activities",
      "availableContactPool",
      "collaborators",
      "collaboratorManagement",
      "contacts",
      "debt",
      "equipment",
      "network",
      "school",
      "tutorial",
      "unlocks",
      "upgrades",
    ],
    stateOverride,
  );
  const [fallbackNow] = useState(Date.now);
  const runningEvents = useMemo(
    () => state.acquisitionEvents.filter((event) => event.status === "running"),
    [state.acquisitionEvents],
  );
  const timeSource = useGameTimeSource();
  const referenceNow = timeSource?.getNow() ?? fallbackNow;
  const hasTimedWork = runningEvents.length > 0 ||
    Object.values(state.activities.eventCooldowns).some((cooldown) =>
      isEventCooldownActive(cooldown, state, referenceNow)
    );
  const clockNow = useGameTime(hasTimedWork, GAME_CONFIG.progressUpdateIntervalMs);
  const now = timeSource ? clockNow : clockNow || referenceNow;
  const runningByDefinition = useMemo(() => {
    const first = new Map<AcquisitionEvent["definitionId"], AcquisitionEvent>();
    for (const event of runningEvents) {
      if (!first.has(event.definitionId)) first.set(event.definitionId, event);
    }
    return first;
  }, [runningEvents]);
  const context = getEventContext(state, now);
  const { availableMembers, availableSwords, damagedSwords } = context;
  // Su mobile il Porto fa parte della schermata Eventi fin dalla prima visita.
  const showPort = !outlook && (
    phone || (state.collaboratorManagement.aggregateViewUnlocked && isCollaboratorAreaVisible(state))
  );
  const filtered = phone && onlyRunning;
  const visibleEvents = ACQUISITION_EVENTS.filter(
    (definition) =>
      runningByDefinition.has(definition.id) ||
      (!filtered && isAcquisitionEventUnlocked(definition, state.school.fame, state.network.schoolCount)),
  );
  return (
    <main className="overview-view events-view">
      {phone ? <h1 className="sr-only">Eventi</h1> : <header>
        <Icon name="flag" />
        <div>
          <h1>Eventi</h1>
          <p>Farsi vedere fuori dalla palestra.</p>
        </div>
      </header>}
      {showPort && (
        <SectorScene role="events" upgrades={state.upgrades}
          idle={!phone && !state.collaborators.some((person) => person.assignment === "events")} />
      )}
      {!phone && <>
      <div className="event-notice">
        <Icon name="contact" />
        <div>
          <strong>{quantityLabel(selectContactsAwaitingEmail(state), "contatto da invitare", "contatti da invitare")}</strong>
          <span>Ogni nuovo indirizzo riceve una sola campagna email.</span>
        </div>
      </div>
      <section className="event-capacity-note" aria-label="Risorse disponibili per gli eventi">
        <div>
          <Icon name="people" />
          <span>
            <strong>
              {quantityLabel(availableMembers, "iscritto libero", "iscritti liberi")} su {state.school.activeMembers.toLocaleString("it-IT")}
            </strong>
            <small>Gli iscritti impegnati tornano liberi a fine evento.</small>
          </span>
        </div>
        <div>
          <Icon name="settings" />
          <span>
            <strong>
              {quantityLabel(availableSwords, "spada pronta", "spade pronte")} su {state.equipment.totalSwords.toLocaleString("it-IT")}
            </strong>
            <small className={damagedSwords > 0 ? "needs-repair" : undefined}>
              {damagedSwords > 0
                ? `${quantityLabel(damagedSwords, "spada rotta", "spade rotte")}. ${damagedSwords === 1 ? "Riparala" : "Riparale"} dal menu Spade.`
                : "Le spade impegnate tornano in rastrelliera a fine evento."}
            </small>
          </span>
        </div>
      </section>
      </>}
      {phone && (
        <div className="phone-event-stats">
          <span><UsersRound aria-hidden /><strong>{availableMembers.toLocaleString("it-IT")} / {state.school.activeMembers.toLocaleString("it-IT")}</strong> iscritti liberi</span>
          <button type="button" aria-pressed={filtered} onClick={() => setOnlyRunning(!filtered)}>
            <ListFilter aria-hidden />{filtered ? "Mostra tutti" : "In corso"} <b>{runningEvents.length}</b>
          </button>
        </div>
      )}
      <section className="event-list" data-layout={phone ? "list" : undefined}>
        {visibleEvents.map((definition) => {
          const matching = runningByDefinition.get(definition.id);
          const event = getEventPresentation(definition, matching, context);
          if (phone) {
            return (
              <PhoneEventRow key={definition.id} event={event} illustrated={!outlook}
                onStart={onStart} onCancel={onCancel} onDialogOpenChange={onDialogOpenChange} />
            );
          }
          const { action, main, detail, ring, disabled, onCooldown, displayedDurationMs, copy } = event;
          const risk = <span className="event-risk"><Icon name="warning" />Esito {OUTCOME_LABELS[definition.risk]}</span>;

          return (
            <article
              className="event-row"
              key={definition.id}
              data-risk={definition.risk.toLocaleLowerCase("it-IT")}
              data-state={event.status}
              data-tutorial-region={
                definition.id === "park-sparring" ? "park-sparring-event" : undefined
              }
              data-tutorial-target={definition.id === "park-sparring" ? "true" : undefined}
            >
              <div className="event-copy">
                {!outlook && <EventArt id={definition.id} />}
                <div className="event-meta">
                  <span><Icon name="clock" />{Math.round(displayedDurationMs / 1_000)} secondi</span>
                  {risk}
                  <span><Icon name="people" />{quantityLabel(definition.requiredMembers, "iscritto", "iscritti")}</span>
                  <span><Icon name="wrench" />{quantityLabel(definition.requiredSwords, "spada", "spade")}</span>
                </div>
                <h2>{definition.title}</h2>
                <strong className="game-title">{definition.location}</strong>
                <p>{definition.description}</p>
                <small className="event-potential">
                  <span className="event-potential-meter" aria-hidden="true">
                    {POTENTIAL_LEVELS.map((level, index) => (
                      <i key={level} className={index <= POTENTIAL_LEVELS.indexOf(definition.potential) ? "is-on" : undefined} />
                    ))}
                  </span>
                  Resa: {definition.potential.toLocaleLowerCase("it-IT")}
                </small>
              </div>
              <button
                className={matching ? "event-action event-cancel-button" : "event-action"}
                type="button"
                aria-label={action}
                disabled={disabled}
                data-tutorial-region={
                  definition.id === "park-sparring" ? "park-sparring-action" : undefined
                }
                data-tutorial-target={definition.id === "park-sparring" ? "true" : undefined}
                onClick={() => {
                  if (!matching) onStart(definition.id);
                  else onCancel(matching.id);
                }}
              >
                {/* Durante l'evento la barra scorre sotto il testo. In ricarica riempie il pulsante. */}
                {matching || onCooldown ? (
                  <ProgressBar
                    className={matching ? "event-action-fill" : "event-action-fill is-cooldown"}
                    ariaHidden
                    value={event.progress}
                    durationMs={event.progressDuration}
                  />
                ) : null}
                <EventRing value={ring.value} label={ring.label} />
                <span className="event-action-text">
                  <span className="event-action-main">{main}</span>
                  <span className="event-action-detail">{detail}</span>
                </span>
                {/* Fase 8: «Annulla» si vede solo sotto il puntatore o con il focus. */}
                {matching ? (
                  <span className="event-action-text event-action-cancel" aria-hidden="true">
                    <span className="event-action-main">Annulla</span>
                    <span className="event-action-detail">l'evento si ferma qui</span>
                  </span>
                ) : null}
              </button>
              {copy ? (
                <button
                  className="event-copy-action"
                  type="button"
                  disabled={Boolean(copy.blocker)}
                  title={copy.blocker || "Lo stesso evento, in un universo parallelo"}
                  aria-label={`${copy.label}: ${definition.title}`}
                  onClick={() => onStart(definition.id)}
                >
                  {copy.blocker || copy.label}
                </button>
              ) : null}
            </article>
          );
        })}
        {filtered && visibleEvents.length === 0 && (
          <div className="phone-events-empty">
            Nessun evento in corso.
            <button type="button" onClick={() => setOnlyRunning(false)}>Mostra tutti gli eventi</button>
          </div>
        )}
      </section>
    </main>
  );
}
