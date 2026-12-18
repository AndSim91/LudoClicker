import { useRef, type ReactNode } from "react";
import type { ApplyAppearance } from "../../game/athleteAppearance";
import { getContactsById, getCollaboratorsByContactId } from "../../game/runtimeIndexes";
import { getOfficialStatsVisibilityTier } from "../../content/upgrades";
import { getHiddenStatsHint } from "../../game/athleteStats";
import type { Challenger } from "../../game/openRoster";
import type { GameState } from "../../game/types";
import { MemberPortrait } from "../people/MemberPortrait";
import { memberProfile } from "../people/memberProfile";
import { OpenTeamRoster, TeamAthlete } from "./OpenTeamRoster";
import type { useOpenTeam, OpenTeamDraft } from "./useOpenTeam";

export function OpenTeamSelection({
  tournament,
  teamSize,
  state,
  teamDraft,
  swap,
  onSelect,
  onApplyAppearance,
  previous,
  header,
  launch,
  strength,
}: {
  tournament: "cthulhu" | "chronicles";
  teamSize: number;
  state: GameState;
  swap?: {
    replacing?: Challenger;
    select: (id?: string) => void;
    compare?: (candidate: Challenger, field: "arena" | "style") => ReactNode;
  };
  teamDraft: ReturnType<typeof useOpenTeam>;
  onSelect: OpenTeamDraft["onSelect"];
  onApplyAppearance?: ApplyAppearance;
  previous: string[];
  header: (profiles: ReturnType<typeof memberProfile>[]) => ReactNode;
  launch: ReactNode;
  strength?: ReactNode;
}) {
  const { athletes, activeIds, team: selected, toggle } = teamDraft;
  const { upgrades } = state;
  const contacts = getContactsById(state.contacts);
  const staff = getCollaboratorsByContactId(state.collaborators);
  const lineup = selected.map((athlete) => {
    const contact = contacts.get(athlete.id)!;
    const student = staff.get(athlete.id) ?? contact;
    return { athlete, contact, student, profile: memberProfile(contact, student, "presentation", state.appearancePurchases) };
  });
  const teamRef = useRef<HTMLElement>(null);
  const replacing = swap?.replacing;
  const rosterRef = useRef<HTMLElement>(null);
  function choose(id: string) {
    if (!replacing) return toggle(id);
    onSelect(activeIds.map((current) => (current === replacing.id ? id : current)));
    swap?.select();
    teamRef.current?.scrollIntoView?.({ block: "start" });
  }

  const known = selected.filter((person) => person.visible);
  const best =
    known.length > 1
      ? {
          arena: Math.round(Math.max(...known.map((person) => person.arena))),
          style: Math.round(Math.max(...known.map((person) => person.style))),
        }
      : undefined;

  return (
    <div className="chronicles-lobby">
      {header(lineup.map((slot) => slot.profile))}
      <div className="chronicles-selection">
        <OpenTeamRoster
          rosterRef={rosterRef}
          key={replacing?.id ?? "team"}
          tournament={tournament}
          teamSize={teamSize}
          athletes={replacing ? athletes.filter((a) => !activeIds.includes(a.id)) : athletes}
          selectedIds={replacing ? [] : activeIds}
          compare={swap?.compare}
          notice={
            replacing && (
              <div className="abyss-substitute">
                <span>
                  Al posto di <b>{replacing.name}</b>
                  <small>Variazione dei totali con il cambio</small>
                </span>
                <button type="button" onClick={() => swap?.select()}>
                  Annulla
                </button>
              </div>
            )
          }
          hiddenHint={getHiddenStatsHint(getOfficialStatsVisibilityTier(upgrades))}
          onToggle={choose}
        />
        <section className="chronicles-selected" ref={teamRef} aria-labelledby="chronicles-selected-title">
          <header>
            <h3 id="chronicles-selected-title">Squadra selezionata</h3>
            <button
              type="button"
              disabled={!selected.length}
              onClick={() => {
                swap?.select();
                onSelect([]);
              }}
            >
              Svuota
            </button>
          </header>
          {previous.length > 0 && (
            <button
              type="button"
              className="chronicles-recall"
              disabled={previous.length === selected.length && previous.every((id, i) => activeIds[i] === id)}
              onClick={() => {
                swap?.select();
                onSelect(previous);
              }}
            >
              Richiama ultima squadra
              {previous.length < teamSize ? ` (${previous.length} su ${teamSize} disponibili)` : ""}
            </button>
          )}
          <div className="chronicles-selected-head">
            <span>Atleta</span>
            <span data-discipline="arena">Arena</span>
            <span data-discipline="style">Stile</span>
          </div>
          <ol>
            {lineup.map(({ athlete: person, contact, student }) => (
              <li key={person.id}>
                <TeamAthlete
                  athlete={person}
                  best={best}
                  change={
                    swap && (
                      <button
                        className="pier-swap"
                        type="button"
                        aria-label={`Cambia ${person.name}`}
                        aria-pressed={person === replacing}
                        onClick={() => {
                          swap.select(person === replacing ? undefined : person.id);
                          rosterRef.current?.scrollIntoView?.({ block: "start" });
                        }}
                      >
                        {person.name} <span aria-hidden="true">⇄</span>
                      </button>
                    )
                  }
                  portrait={<MemberPortrait contact={contact} student={student} onApply={onApplyAppearance} />}
                />
                <button
                  type="button"
                  aria-label={`Rimuovi ${person.name}`}
                  onClick={() => {
                    swap?.select();
                    toggle(person.id);
                  }}
                >
                  ×
                </button>
              </li>
            ))}
            {Array.from({ length: teamSize - selected.length }, (_, index) => (
              <li className="chronicles-vacancy" key={index} aria-hidden="true">
                <span>Posto {selected.length + index + 1}</span>
              </li>
            ))}
          </ol>
          {best ? (
            <p>
              <span aria-hidden="true">✦</span> Miglior valore {known.length < selected.length ? "visibile " : ""}della
              squadra per disciplina
            </p>
          ) : (
            !selected.length && <p>Seleziona un atleta per aggiungerlo. Tocca Arena o Stile per ordinare la lista.</p>
          )}
          {strength}
        </section>
        <div className="chronicles-launch">
          <button
            type="button"
            className="chronicles-review"
            onClick={() => teamRef.current?.scrollIntoView?.({ block: "start" })}
          >
            Squadra{" "}
            <strong aria-live="polite">
              {selected.length} / {teamSize}
            </strong>
          </button>
          {launch}
        </div>
      </div>
    </div>
  );
}
