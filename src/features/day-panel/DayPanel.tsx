import { GAME_CONFIG } from "../../game/config";
import { memo, useState, type CSSProperties } from "react";
import { useGameStateSlices } from "../../game/GameStateContext";
import { useGameTimeSource, useWallTime } from "../../game/GameTimeContext";
import { getContactsById } from "../../game/runtimeIndexes";
import type { GameState } from "../../game/types";
import { getPresentedRarityLabel, getRarityClassName } from "../../shared/rarityPresentation";
import { useMediaQuery } from "../../shared/useMediaQuery";
import { Icon, type IconName } from "../../components/common/Icon";
import { KeywordText } from "../../components/common/KeywordText";
import { ProgressBar } from "../../components/common/ProgressBar";
import { ContactPortrait } from "../people/ContactPortrait";
import { notificationEvents } from "../feedback/notificationEvents";
import {
  DAY_NOTIFICATION_VISIBILITY_MS,
  getDayNotificationGroupKey,
  getDayPipFill,
  isSpecialDayPerson,
  RENEWAL_CELLS,
  getRenewalCrossedCells,
  type DayEffect,
  orderDayNotifications,
  selectDayNotifications,
  type DayNotification,
  type DayNotificationKind,
  type DayNotificationPhase,
} from "./dayNotifications";
import { StoryGoalPill } from "./StoryGoalPill";
import { ShortGoalCard } from "./ShortGoalCard";

/** Above this the panel is always a column; below it the player opens and closes it (G2, 07/10). */
export const DAY_PANEL_MEDIA_QUERY = "(min-width: 1441px)";
const DAY_COUNTDOWN_UPDATE_INTERVAL_MS = 1_000;

const phaseLabels: Record<DayNotificationPhase, string> = {
  scheduled: "",
  "in-progress": "In palestra",
  enrolled: "Iscritto",
  lost: "Non iscritto",
  positive: "Novità",
  neutral: "Aggiornamento",
};

const notificationIcons: Record<DayNotificationKind, IconName> = {
  trial: "calendar",
  "trial-summary": "calendar",
  "direct-enrollment": "people",
  tournament: "trophy",
  "important-event": "flag",
  "trials-cancelled": "warning",
  renewal: "calendar",
  achievement: "trophy",
  feedback: "spark",
  sending: "send",
};

const RENEWAL_NAMES = 3;

/** Mancato rinnovo (R13, 07/10): the appello on ruled paper, names crossed out, a stamp. */
function RenewalCard({ notification }: { notification: DayNotification }) {
  const { departed, before, names } = notification.renewal!;
  const crossed = before === undefined ? undefined : getRenewalCrossedCells(departed, before);
  const others = departed - Math.min(names.length, RENEWAL_NAMES);
  const leave = departed === 1 ? "lascia la scuola" : "lasciano la scuola";
  const title = before === undefined
    ? `${departed} ${departed === 1 ? "iscritto" : "iscritti"} ${leave}`
    : `${departed} su ${before} ${leave}`;
  return (
    <div className="appointment-entry day-renewal">
      <div className="appointment day-renewal-body" aria-label={`Rinnovi dell'anno: ${title}`}>
        <span className="day-renewal-eyebrow">Rinnovi dell'anno</span>
        <strong className="game-title day-renewal-title">{title}</strong>
        {crossed ? (
          <span className="day-renewal-grid" aria-hidden="true">
            {Array.from({ length: RENEWAL_CELLS }, (_, index) => (
              <i key={index} className={crossed.has(index) ? "is-crossed" : undefined} />
            ))}
          </span>
        ) : null}
        <span className="day-renewal-names">
          {names.slice(0, RENEWAL_NAMES).map((name) => <s key={name}>{name}</s>)}
          {others > 0 ? <small>{names.length > 0 ? `e altri ${others}` : `${others} iscritti`}</small> : null}
          <span className="day-renewal-stamp" aria-hidden="true">Non rinnovato</span>
        </span>
      </div>
    </div>
  );
}

function formatCountdown(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1_000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getTiming(notification: DayNotification, now: number): string {
  // The title already says it ("Iscritto al volo").
  if (notification.kind === "direct-enrollment") return "";
  if (notification.phase === "scheduled" && notification.startsAt !== undefined) {
    const countdown = formatCountdown(notification.startsAt - now);
    // Le prove mostrano quando inizia la prima, non un numero da solo:
    // vale per la scheda singola e per il riepilogo. I tornei hanno già «Al via».
    return notification.kind === "trial" || notification.kind === "trial-summary"
      ? `Inizia tra ${countdown}`
      : countdown;
  }
  return phaseLabels[notification.phase];
}

function DayEffects({ effects }: { effects: readonly DayEffect[] }) {
  return (
    <span className="day-effects">
      {effects.map((effect, index) => (
        <span key={index} className={effect.good ? "day-effect is-good" : "day-effect is-bad"}>
          <Icon name={effect.icon} />
          {effect.amount}
          {effect.keyword ? <> <b>{effect.keyword}</b></> : null}
          {effect.text ? ` ${effect.text}` : null}
        </span>
      ))}
    </span>
  );
}

function getLegendaryTrialState(notification: DayNotification, timing: string): string {
  if (notification.phase === "scheduled") return timing;
  if (notification.phase === "in-progress") return "In palestra";
  if (notification.phase === "enrolled") return "Iscritto";
  return notification.detail ? "Annullata" : "Non iscritto";
}

export function DayNotificationEntry({
  notification,
  now,
  isTutorialTrial,
  onPause,
  onResume,
  onWatchFinal,
  getTrialRows,
}: {
  notification: DayNotification;
  now: number;
  isTutorialTrial: boolean;
  onPause: () => void;
  onResume: () => void;
  onWatchFinal?: (resultId: string) => void;
  /** Riepilogo prove: le singole prove, mostrate solo se il giocatore apre il riepilogo. */
  getTrialRows?: () => TrialSummaryRow[];
}) {
  const [trialsExpanded, setTrialsExpanded] = useState(false);
  const timing = getTiming(notification, now);
  const expiryDurationMs = notification.expiryDurationMs ?? DAY_NOTIFICATION_VISIBILITY_MS;
  const expiryRemainingMs =
    notification.expiresAt === undefined
      ? undefined
      : Math.min(expiryDurationMs, Math.max(0, notification.expiresAt - now));
  const expiryProgress =
    expiryRemainingMs === undefined
      ? undefined
      : Math.max(0, Math.min(100, (expiryRemainingMs / expiryDurationMs) * 100));
  const expiryRemainingSeconds =
    expiryRemainingMs === undefined ? undefined : Math.ceil(expiryRemainingMs / 1_000);
  const expiryValueText =
    expiryRemainingSeconds === undefined
      ? undefined
      : `${expiryRemainingSeconds} ${expiryRemainingSeconds === 1 ? "secondo rimanente" : "secondi rimanenti"}`;
  const personClassName = notification.person
    ? `rarity-name ${getRarityClassName(
        notification.person.rarity,
        notification.person.secretLegendary,
      )}`
    : undefined;
  const accessibleSubject = notification.person
    ? `${notification.title} di ${notification.person.displayName}`
    : notification.title;
  const isTournament = notification.kind === "tournament";
  const tournamentScore = notification.phase === "scheduled" ? timing : "Fine";
  const tournamentStatus = notification.phase === "scheduled" ? "Al via" : undefined;
  const accessibleTiming =
    isTournament && notification.phase !== "scheduled" ? "Fine" : timing;

  const expiry = expiryProgress === undefined ? null : (
    <ProgressBar
      className="appointment-expiry"
      label={`Tempo residuo della notifica: ${accessibleSubject}`}
      value={expiryProgress}
      durationMs={expiryDurationMs}
      valueText={expiryValueText}
    />
  );

  if (notification.kind === "renewal" && notification.renewal) return <RenewalCard notification={notification} />;

  // Eventi, Imprevisti and cancelled trials: the V1 «Scheda» (07/10).
  if (notification.tone && notification.eyebrow) {
    const icon = notification.tone === "bad" ? "warning" : "spark";
    const achievement = notification.kind === "achievement";
    return (
      <div
        className={`appointment-entry day-card is-${notification.tone} day-notification-${notification.kind}`}
        onMouseEnter={onPause}
        onMouseLeave={onResume}
      >
        <div className="appointment day-card-body" aria-label={`${notification.eyebrow}: ${notification.title}`}>
          <span className="day-card-eyebrow">
            <Icon name={achievement ? "trophy" : icon} />
            {notification.eyebrow}
          </span>
          <strong className="game-title day-card-title">{notification.title}</strong>
          {notification.detail && (
            <small>{achievement ? <KeywordText text={notification.detail} /> : notification.detail}</small>
          )}
          {notification.effects && notification.effects.length > 0 ? <DayEffects effects={notification.effects} /> : null}
        </div>
        {expiry}
      </div>
    );
  }

  // A Legendary's trial: portrait with the countdown ring (L1 + L3, 07/10).
  if (notification.kind === "trial" && notification.person && isSpecialDayPerson(notification)) {
    const pip = notification.pips?.[0];
    const ring = notification.phase === "scheduled" && pip ? getDayPipFill(pip, now) : 1;
    const rarityClass = getRarityClassName(notification.person.rarity, notification.person.secretLegendary);
    const state = getLegendaryTrialState(notification, timing);
    return (
      <div
        className={`appointment-entry day-legend ${rarityClass} is-${notification.phase}`}
        data-tutorial-region={isTutorialTrial ? "first-trial-row" : undefined}
        data-tutorial-target={isTutorialTrial ? "true" : undefined}
        onMouseEnter={onPause}
        onMouseLeave={onResume}
      >
        <div className="appointment day-legend-body" aria-label={`${accessibleSubject}: ${state}`}>
          <span className="day-legend-ring" style={{ "--ring": ring } as CSSProperties} aria-hidden="true">
            <span className={`person-avatar ${rarityClass}`}>
              {notification.trialPortrait && <ContactPortrait {...notification.trialPortrait} />}
            </span>
          </span>
          <span className="day-legend-copy">
            <span className="day-legend-rarity">
              {getPresentedRarityLabel(notification.person.rarity, notification.person.secretLegendary)}
            </span>
            <strong className={`rarity-name ${rarityClass}`}>{notification.person.displayName}</strong>
            <span className="day-legend-line">
              Lezione di prova <span className="day-legend-state">{state}</span>
            </span>
          </span>
        </div>
        {expiry}
      </div>
    );
  }

  return (
    <div
      className={`appointment-entry appointment-entry-${notification.phase} day-notification-${notification.kind}`}
      data-tutorial-region={isTutorialTrial ? "first-trial-row" : undefined}
      data-tutorial-target={isTutorialTrial ? "true" : undefined}
      onMouseEnter={onPause}
      onMouseLeave={onResume}
    >
      <div
        className={`appointment appointment-${notification.phase}${isTournament ? " appointment-tournament" : ""}`}
        aria-label={`${accessibleSubject}: ${accessibleTiming}`}
      >
        {isTournament ? (
          <div className="tournament-notification-scoreboard" aria-hidden="true">
            <Icon name="trophy" />
            <strong>{tournamentScore}</strong>
            {tournamentStatus ? <span>{tournamentStatus}</span> : null}
          </div>
        ) : (
          <span className="appointment-timing">{timing}</span>
        )}
        <div className="appointment-copy">
          <strong className="game-title appointment-title">
            {isTournament ? null : <Icon name={notificationIcons[notification.kind]} />}
            <span>{notification.title}</span>
          </strong>
          {notification.person ? (
            <span className={personClassName}>{notification.person.displayName}</span>
          ) : null}
          {notification.detail ? <small>{notification.detail}</small> : null}
          {notification.finalResultId && onWatchFinal ? (
            <button
              type="button"
              className="day-watch-final watch-final"
              aria-haspopup="dialog"
              onClick={() => onWatchFinal(notification.finalResultId!)}
            >
              <Icon name="play" fill="currentColor" />
              Guarda la finale
            </button>
          ) : null}
          {notification.kind === "trial-summary" && getTrialRows ? (
            <>
              <button
                type="button"
                className="day-watch-final"
                aria-expanded={trialsExpanded}
                onClick={() => setTrialsExpanded((expanded) => !expanded)}
              >
                <Icon name="calendar" />
                {trialsExpanded ? "Nascondi prove" : "Mostra prove"}
              </button>
              {trialsExpanded ? (
                <ul className="day-trial-rows">
                  {getTrialRows().map((row) => (
                    <TrialRow key={row.id} name={row.name} timing={row.timing} />
                  ))}
                </ul>
              ) : null}
            </>
          ) : null}
          {notification.pips ? (
            <div className="appointment-pips" aria-hidden="true">
              {notification.pips.map((pip, index) => (
                <div
                  key={index}
                  className={`appointment-pip appointment-pip-${pip.state}`}
                  style={{
                    "--pip-index": index,
                    "--pip-fill": getDayPipFill(pip, now),
                  } as CSSProperties}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
      {expiry}
    </div>
  );
}

interface TrialSummaryRow {
  id: string;
  name: string;
  timing: string;
}

// Nelle scuole grandi la maggior parte delle prove ha già un esito stabile.
const TrialRow = memo(function TrialRow({ name, timing }: Pick<TrialSummaryRow, "name" | "timing">) {
  return <li><span>{name}</span><span>{timing}</span></li>;
});

function getTrialSummaryRows(state: GameState, now: number): TrialSummaryRow[] {
  const contactsById = getContactsById(state.contacts);
  return state.scheduledTrials
    .filter((trial) => {
      // Solo le prove ordinarie del riepilogo: le prove di Leggendari
      // hanno una scheda loro, e le annullate una scheda a parte.
      if (trial.status === "cancelled") return false;
      const contact = contactsById.get(trial.contactId);
      return contact?.rarity !== "legendary" &&
        !contact?.secretLegendaryId &&
        !trial.secretLegendaryId;
    })
    .sort((left, right) => left.startsAt - right.startsAt)
    .map((trial) => {
      const contact = contactsById.get(trial.contactId);
      const name = contact ? `${contact.firstName} ${contact.lastName}` : "Contatto non disponibile";
      const timing = trial.status === "completed"
        ? contact?.status === "enrolled" ? "Iscritto" : "Non iscritto"
        : now < trial.startsAt
          ? `Inizia tra ${formatCountdown(trial.startsAt - now)}`
          : "In palestra";
      return { id: trial.id, name, timing };
    });
}

function DayNotificationTimeline({
  state: stateOverride,
  phoneUpdates,
  onWatchFinal,
}: {
  state?: GameState;
  phoneUpdates?: readonly DayNotification[];
  onWatchFinal?: (resultId: string) => void;
}) {
  const state = useGameStateSlices(
    [
      "appearancePurchases",
      "contacts",
      "narrative",
      "scheduledTrials",
      "school",
      "tournaments",
    ],
    stateOverride,
  );
  const timeSource = useGameTimeSource();
  const [fallbackNow] = useState(Date.now);
  const [pausedNotification, setPausedNotification] = useState<{
    id: string;
    now: number;
  } | null>(null);
  const referenceGameNow = timeSource?.getNow() ?? fallbackNow;
  const referenceNotifications = selectDayNotifications(state, referenceGameNow, phoneUpdates);
  const hasSmoothProgress = referenceNotifications.some(
    (notification) => notification.expiresAt !== undefined,
  );
  // Schede e conto alla rovescia devono usare lo stesso istante, anche a 5×.
  const interval = hasSmoothProgress ? GAME_CONFIG.progressUpdateIntervalMs : DAY_COUNTDOWN_UPDATE_INTERVAL_MS;
  const wallNow = useWallTime(
    referenceNotifications.length > 0 && !timeSource?.isPaused,
    Math.max(interval, timeSource?.updateIntervalMs ?? 0),
  );
  const now = timeSource ? referenceGameNow : wallNow || fallbackNow;
  const liveNotifications = now === referenceGameNow
    ? referenceNotifications
    : selectDayNotifications(state, now, phoneUpdates);
  const pausedNotificationSnapshot = pausedNotification
    ? selectDayNotifications(state, pausedNotification.now, phoneUpdates).find(
        (notification) => notification.id === pausedNotification.id,
      )
    : undefined;
  const notifications = pausedNotificationSnapshot
    ? orderDayNotifications([
        ...liveNotifications.filter(
          (notification) => pausedNotificationSnapshot.kind === "trial-summary"
            ? notification.kind !== "trial-summary" && (
                notification.kind !== "trial" ||
                notification.person?.rarity === "legendary" ||
                notification.person?.secretLegendary === true
              )
            : pausedNotificationSnapshot.groupKey
            ? notification.id !== pausedNotificationSnapshot.id &&
              (isSpecialDayPerson(notification) ||
                getDayNotificationGroupKey(notification) !== pausedNotificationSnapshot.groupKey)
            : notification.id !== pausedNotificationSnapshot.id,
        ),
        pausedNotificationSnapshot,
      ])
    : liveNotifications;

  return (
    <>
      {notifications.length === 0 ? (
        <div className="day-empty">
          <Icon name="clock" />
          <strong className="game-title">Giornata tranquilla</strong>
          <span>Goditela finchè dura. Qui compaiono prove, tornei ed eventi in corso.</span>
        </div>
      ) : (
        notifications.map((notification) => (
          <DayNotificationEntry
            key={notification.id}
            notification={notification}
            now={pausedNotification?.id === notification.id ? pausedNotification.now : now}
            isTutorialTrial={notification.tutorialTarget === true}
            onPause={() => setPausedNotification({ id: notification.id, now })}
            onResume={() => setPausedNotification(null)}
            onWatchFinal={onWatchFinal}
            getTrialRows={notification.kind === "trial-summary" ? () => getTrialSummaryRows(state, now) : undefined}
          />
        ))
      )}
    </>
  );
}

export function DayPanel({
  state: stateOverride,
  phoneUpdates,
  onWatchFinal,
  open = false,
  onWrite,
  onClose,
}: {
  state?: GameState;
  phoneUpdates?: readonly DayNotification[];
  onWatchFinal?: (resultId: string) => void;
  /** Below the breakpoint: shown as a column only while open. */
  open?: boolean;
  onWrite?: () => void;
  onClose?: () => void;
}) {
  const isAlwaysOpen = useMediaQuery(DAY_PANEL_MEDIA_QUERY, true);
  if (!isAlwaysOpen && !open) return null;

  return (
    <aside {...notificationEvents} className="day-panel" data-tutorial-target="true" aria-label="La mia giornata">
      <div className="day-heading">
        <strong className="game-title">La mia giornata</strong>
        <StoryGoalPill state={stateOverride} />
        {isAlwaysOpen ? <Icon name="calendar" /> : (
          <button className="day-panel-close" type="button" aria-label="Chiudi La mia giornata" onClick={onClose}>
            <Icon name="close" />
          </button>
        )}
      </div>
      <ShortGoalCard state={stateOverride} />
      <DayNotificationTimeline state={stateOverride} phoneUpdates={phoneUpdates} onWatchFinal={onWatchFinal} />
      {onWrite && <button className="phone-day-write" type="button" onClick={onWrite}>Scrivi invito</button>}
    </aside>
  );
}
