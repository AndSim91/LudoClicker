import { BookOpen, ChartNoAxesColumn, ChevronRight, MapPin, Maximize2, Minimize2, UsersRound } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { GYM_STAGES, getGymStageIndex } from "../../content/gymStages";
import { useGameSelector } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { GymScene } from "./GymScene";

export function PhoneGym({ state, enrolled, instructors, onTraining, onMembers, onReport, onPetVedetta }: {
  state?: GameState;
  enrolled: number;
  instructors: number;
  onTraining?: () => void;
  onMembers: () => void;
  onReport?: () => void;
  onPetVedetta?: () => void;
}) {
  const outlook = useOutlookTheme();
  const city = useGameSelector(s => s.school.city, state);
  const stage = getGymStageIndex(enrolled);
  const next = GYM_STAGES[stage + 1];
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  usePhoneBack(expanded, () => setExpanded(false));
  useLayoutEffect(() => {
    const element = dialog.current;
    const trigger = openButton.current;
    if (!expanded || !element) return;
    element.showModal();
    return () => {
      element.close();
      trigger?.focus({ preventScroll: true });
    };
  }, [expanded]);

  const name = GYM_STAGES[stage].name;
  const count = next ? `${formatStat(enrolled)} / ${formatStat(next.threshold)}` : formatStat(enrolled);
  const progress = next ? <progress aria-label="Verso il prossimo traguardo" value={enrolled} max={next.threshold} />
    : <small>Massimo livello raggiunto</small>;
  if (outlook) return (
    <section className="phone-gym" aria-label="Palestra e iscritti">
      <div className="phone-gym-progress">
        <button type="button" onClick={onMembers}>{count} iscritti</button>
        {onReport && <button type="button" onClick={onReport}>
          <ChartNoAxesColumn aria-hidden="true" />Report annuale
        </button>}
      </div>
      {progress}
    </section>
  );

  const scene = <GymScene state={state} compact onPetVedetta={onPetVedetta} />;
  return (
    <section className="phone-gym" aria-label="Palestra e iscritti">
      <div className="phone-gym-hero" ref={hero}>
        {expanded ? (
          <dialog className="phone-gym-large" ref={dialog} aria-label="Palestra ingrandita"
            onCancel={event => {
              event.preventDefault();
              if (!dialog.current?.querySelector(".gym-return")) setExpanded(false);
            }}>
            <header>
              <div>
                <strong>{name}</strong>
                {city && <small>{city}</small>}
              </div>
              <button type="button" className="phone-gym-collapse" aria-label="Riduci palestra" onClick={() => setExpanded(false)}>
                <Minimize2 aria-hidden="true" />
              </button>
            </header>
            {scene}
          </dialog>
        ) : scene}
        {city === "Genova" && (
          <button type="button" className="phone-gym-city" aria-label="Guarda Genova" title="Guarda Genova"
            onClick={() => hero.current?.querySelector<HTMLButtonElement>(".gym-window")?.click()}>
            <MapPin aria-hidden="true" />
          </button>
        )}
        <button type="button" className="phone-gym-expand" aria-label="Ingrandisci palestra" title={name}
          ref={openButton} onClick={() => setExpanded(true)}><Maximize2 aria-hidden="true" /></button>
      </div>
      <div className="phone-gym-links" role="group" aria-label="Scuola">
        {onTraining && <button type="button" onClick={onTraining} aria-label="Corsi" aria-describedby="gym-instructors">
          <BookOpen aria-hidden="true" />
          <span>
            <strong>Corsi</strong>
            <small id="gym-instructors">{formatStat(instructors)} {instructors === 1 ? "istruttore" : "istruttori"}</small>
          </span>
          <ChevronRight aria-hidden="true" />
        </button>}
        <button type="button" onClick={onMembers} aria-label="Iscritti" aria-describedby="gym-goal">
          <UsersRound aria-hidden="true" />
          <span>
            <strong>Iscritti</strong>
            <small id="gym-goal">
              {count}
              <span className="sr-only">{next ? `, ${formatStat(next.threshold - enrolled)} al traguardo` : " attivi, massimo livello raggiunto"}</span>
            </small>
          </span>
          <ChevronRight aria-hidden="true" />
          {next && progress}
        </button>
      </div>
    </section>
  );
}
