import { useRef, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { CTHULHU, type Challenger } from "../../game/cthulhu";
import type { CthulhuResult } from "../../game/types";
import { CthulhuRoster } from "./CthulhuRoster";
import { CthulhuStrength } from "./CthulhuStrength";
import { previousTeam, waitingLabel } from "./cthulhuPresentation";

const { teamSize, cost } = CTHULHU;

function Slot({ index, person, complete, active, onRemove, onReplace }: {
  index: number;
  person?: Challenger;
  complete: boolean;
  active: boolean;
  onRemove: () => void;
  onReplace: () => void;
}) {
  if (!person) return <li className="is-empty">0{index + 1} · Posto libero</li>;
  return (
    <li className={active ? "is-swapping" : undefined}>
      {complete ? (
        <button type="button" aria-label={`Cambia ${person.name}`} aria-pressed={active} onClick={onReplace}>
          <span>{person.name}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M3 8H20L16 4M21 16H4L8 20" />
          </svg>
        </button>
      ) : <span>{person.name}</span>}
      <button type="button" aria-label={`Rimuovi ${person.name}`} onClick={onRemove}><Icon name="close" /></button>
    </li>
  );
}

export function CthulhuFormation({ athletes, team, toggle, change, last, waiting, canPay, onChallenge }: {
  athletes: Challenger[];
  team: Challenger[];
  toggle: (id: string) => void;
  change: (ids: string[]) => void;
  last?: CthulhuResult;
  waiting: number;
  canPay: boolean;
  onChallenge?: (ids: string[]) => void;
}) {
  const complete = team.length === teamSize;
  const [replaceId, setReplaceId] = useState<string>();
  const replace = complete ? team.find((person) => person.id === replaceId) : undefined;
  const [showTeam, setShowTeam] = useState(complete);
  const switcher = useRef<HTMLDivElement>(null);
  const former = last && previousTeam(athletes, last);
  const canRestore = former?.length === teamSize && former.some((id) => !team.some((person) => person.id === id));

  function switchPane(toTeam: boolean) {
    setShowTeam(toTeam);
    const bar = switcher.current;
    if (bar?.offsetWidth) {
      bar.scrollIntoView({ block: "start" });
      bar.querySelectorAll("button")[toTeam ? 1 : 0]?.focus({ preventScroll: true });
    }
  }

  function pick(id: string) {
    if (replace) {
      change(team.map((person) => person.id === replace.id ? id : person.id));
      setReplaceId(undefined);
      switchPane(true);
    } else {
      toggle(id);
      if (team.length === teamSize - 1 && !team.some((person) => person.id === id)) switchPane(true);
    }
  }

  const missing = teamSize - team.length;
  const blocked = waiting > 0 ? waitingLabel(waiting)
    : !complete ? `Seleziona ${missing} ${missing === 1 ? "atleta" : "atleti"}`
    : !canPay ? `Servono ${cost} € disponibili`
    : replace ? "Completa o annulla il cambio" : undefined;

  return (
    <>
      <div className="abyss-switch" ref={switcher} role="group" aria-label="Formazione">
        <button type="button" aria-pressed={!showTeam} onClick={() => switchPane(false)}>Atleti · {athletes.length}</button>
        <button type="button" aria-pressed={showTeam} onClick={() => switchPane(true)}>Squadra · {team.length}/{teamSize}</button>
      </div>
      <div className="abyss-columns" data-pane={showTeam ? "team" : "roster"}>
        <CthulhuRoster key={replace ? "swap" : "pick"} athletes={athletes} team={team} toggle={pick} replace={replace}
          cancel={() => { setReplaceId(undefined); switchPane(true); }} />
        <section className="abyss-team" aria-label="Squadra">
          <div className="abyss-heading">
            <h3>I sei dell’Ordine</h3>
            {canRestore && <button type="button" onClick={() => { setReplaceId(undefined); change(former); }}>
              Ripristina i sei
            </button>}
            <span>{team.length}/{teamSize}</span>
          </div>
          <ol className="abyss-slots">
            {Array.from({ length: teamSize }, (_, index) => {
              const person = team[index];
              const active = person?.id === replace?.id && !!replace;
              return (
                <Slot key={index} index={index} person={person} active={active} complete={complete}
                  onRemove={() => { setReplaceId(undefined); toggle(person.id); switchPane(false); }}
                  onReplace={() => { setReplaceId(active ? undefined : person.id); switchPane(active); }} />
              );
            })}
          </ol>
          <p className="abyss-guide">{replace ? "Scegli un sostituto tra gli atleti disponibili."
            : complete ? "Seleziona un nome per provare un cambio."
            : former && former.length < teamSize ? "Formazione precedente incompleta. Scegli chi occupa i posti liberi."
            : "Gli stessi sei gareggiano in Arena e in Stile."}</p>
          <CthulhuStrength team={team} complete={complete} last={last} />
          <div className="abyss-start">
            <small><Icon name="warning" />Se perdi, si rompono tutte le spade della scuola.</small>
            <button type="button" className="abyss-launch" disabled={!!blocked || !onChallenge}
              onClick={() => onChallenge?.(team.map((person) => person.id))}>
              {blocked ?? `Sfida Cthulhu · ${cost} €`}
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
