import { CalendarDays, Pause, Play } from "lucide-react";
import { useState } from "react";
import type { GameState } from "../../game/types";
import { MonthlyIncomeSummary } from "./MonthlyIncomeSummary";
import { PhoneTitleDialog } from "./PhoneTitleDialog";
import { formatExactNumber } from "./resourceFormatting";

interface PhoneMonthProps {
  month: string;
  nextMonth: string;
  secondsLeft: number;
  year: number;
  progress: number;
  gameSpeed: number;
  maxGameSpeed: number;
  isPaused: boolean;
  onTogglePause: () => void;
  onChangeGameSpeed: (speed: number) => void;
  contacts: number;
  members: number;
  fame: number;
  followers?: number;
  state?: GameState;
}

export function PhoneMonth({
  month, nextMonth, secondsLeft, year, progress, gameSpeed, maxGameSpeed, isPaused, onTogglePause, onChangeGameSpeed,
  contacts, members, fame, followers, state,
}: PhoneMonthProps) {
  const [panel, setPanel] = useState<"time" | "summary" | null>(null);
  const title = `${month} · ${year === 0 ? "Avvio scuola" : `Anno ${year}`}`;
  const close = () => setPanel(null);
  const ToggleIcon = isPaused ? Play : Pause;

  return (
    <div className={isPaused ? "phone-clock is-paused" : "phone-clock"}>
      <button type="button" className="phone-month" aria-haspopup="dialog" aria-expanded={panel !== null}
        aria-label={`${title}, ${isPaused ? "gioco in pausa, " : ""}velocità ${gameSpeed}×`}
        onClick={() => setPanel("time")}>
        {month.slice(0, 3)}
        <strong>{isPaused && <Pause size={10} aria-hidden="true" />}{gameSpeed}×</strong>
      </button>
      <svg className="month-dial" viewBox="0 0 44 44" role="progressbar"
        aria-label={`Avanzamento di ${month}, anno scolastico ${year}`} aria-valuenow={Math.round(progress)}>
        <circle cx="22" cy="22" r="20.75" />
        <circle cx="22" cy="22" r="20.75" pathLength="100" strokeDasharray={`${progress} 100`} />
      </svg>
      {panel === "time" && (
        <PhoneTitleDialog className="phone-time-menu" label="Tempo di gioco" onClose={close}
          title={<><CalendarDays size={17} aria-hidden="true" />{title}</>}>
          <div className="phone-month-remaining">
            <strong>{isPaused ? "In pausa" : `${nextMonth} tra ${secondsLeft} s`}</strong>
            <span>{Math.floor(progress)}% del mese</span>
          </div>
          <div className="phone-speeds" role="group" aria-label="Velocità di gioco">
            {Array.from({ length: maxGameSpeed }, (_, index) => {
              const speed = index + 1;
              return (
                <button type="button" key={speed} aria-pressed={gameSpeed === speed} onClick={() => {
                  onChangeGameSpeed(speed);
                  if (!isPaused) close();
                }}>
                  {speed}×
                </button>
              );
            })}
          </div>
          <div className="phone-time-actions">
            <button type="button" className={isPaused ? "resume" : "pause"} onClick={() => { onTogglePause(); close(); }}>
              <ToggleIcon size={14} fill="currentColor" aria-hidden="true" />{isPaused ? "Riprendi" : "Pausa"}
            </button>
            <button type="button" onClick={() => setPanel("summary")}>Riepilogo</button>
          </div>
        </PhoneTitleDialog>
      )}
      {panel === "summary" && (
        <PhoneTitleDialog className="phone-summary" label="Riepilogo scuola" title={title} onClose={close}>
          <dl>
            <div><dt>Contatti da invitare</dt><dd>{formatExactNumber(contacts)}</dd></div>
            <div><dt>Iscritti attivi</dt><dd>{formatExactNumber(members)}</dd></div>
            <div><dt>Fama</dt><dd>{formatExactNumber(fame)}</dd></div>
            {followers !== undefined && <div><dt>Follower</dt><dd>{formatExactNumber(followers)}</dd></div>}
          </dl>
          <MonthlyIncomeSummary state={state} />
        </PhoneTitleDialog>
      )}
    </div>
  );
}
