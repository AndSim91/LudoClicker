import { CalendarDays, ChevronDown } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { TOURNAMENT_DEFINITIONS } from "../../content/tournaments";
import { getOfficialStatsVisibilityTier } from "../../content/upgrades";
import { getContactPreparation, hasUnlockedOfficialStats } from "../../game/athleteStats";
import { GAME_CONFIG } from "../../game/config";
import { useGameTime } from "../../game/GameTimeContext";
import { getOwnedAthleteRating, selectSchoolTournamentEntrantsFromRoster } from "../../game/tournamentSimulation";
import type { Contact, GameState } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { TournamentContactIdentity } from "./TournamentAthleteIdentity";
import { formatTournamentCountdown, type UpcomingTournament } from "./tournamentPresentation";
import { stageDate } from "./tournamentSeason";

function TournamentClock({ occursAt }: { occursAt: number }) {
  const now = useGameTime(true, GAME_CONFIG.progressUpdateIntervalMs);
  return <span className="fixture-clock">Inizia tra <strong>{formatTournamentCountdown(occursAt - now)}</strong></span>;
}

export function UpcomingTournamentPanel({ state, upcoming, expanded, onToggle }: {
  state: GameState;
  upcoming: UpcomingTournament;
  expanded: boolean;
  onToggle: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (expanded) panel.current?.scrollIntoView?.({ block: "nearest" });
  }, [expanded]);
  const { contacts, collaborators, tournaments: { qualification } } = state;
  const { courseXUnlocked, formBonusMultiplier } = getOwnedAthleteRating(state);
  const school = upcoming.level === "school";
  const { selectedContacts, preliminary, vacancies } = useMemo(() => {
    if (school) {
      return {
        ...selectSchoolTournamentEntrantsFromRoster(contacts, collaborators, { courseXUnlocked, formBonusMultiplier }),
        vacancies: 0,
      };
    }
    const ids = qualification?.contactIds ?? [];
    const enrolled = new Map(contacts.filter((c) => c.status === "enrolled").map((c) => [c.id, c]));
    const selectedContacts = ids.flatMap((id) => enrolled.get(id) ?? []);
    return { selectedContacts, preliminary: undefined, vacancies: ids.length - selectedContacts.length };
  }, [school, contacts, collaborators, courseXUnlocked, formBonusMultiplier, qualification]);

  const count = selectedContacts.length;
  const noun = preliminary ? "convocati" : school ? count === 1 ? "iscritto" : "iscritti"
    : count === 1 ? "qualificato" : "qualificati";
  const label = TOURNAMENT_DEFINITIONS[upcoming.level].label;
  const minimum = GAME_CONFIG.tournamentMinimumMembers;
  return (
    <section ref={panel} className="season-fixture" aria-label="Prossima gara della scuola">
      <button type="button" className="fixture-summary" onClick={onToggle} aria-expanded={expanded}>
        <CalendarDays aria-hidden="true" />
        <span className="fixture-title"><small>Prossima gara della scuola</small><strong className="game-title">{label}</strong></span>
        <span>{stageDate(upcoming.level)} · Stagione {upcoming.season}</span>
        <span className="fixture-count">
          <strong>{count} {noun}</strong>
          {preliminary && <small>su {preliminary.eligibleCount} idonei · preliminari aggregate</small>}
          {vacancies > 0 && <small>{vacancies} bye</small>}
          {school && count < minimum && <small>Ne servono {minimum} con Forma 1</small>}
        </span>
        <TournamentClock occursAt={upcoming.occursAt} />
        <ChevronDown className="fixture-chevron" size={17} aria-hidden="true" />
      </button>
      {expanded && <TournamentTeam state={state} contacts={selectedContacts} school={school} vacancies={vacancies} />}
    </section>
  );
}

function TournamentTeam({ state, contacts, school, vacancies }: {
  state: GameState;
  contacts: Contact[];
  school: boolean;
  vacancies: number;
}) {
  const tier = getOfficialStatsVisibilityTier(state.upgrades);
  const { courseXUnlocked, formBonusMultiplier } = getOwnedAthleteRating(state);
  const collaborators = new Map(state.collaborators.map((entry) => [entry.contactId, entry]));
  const team = contacts.map((contact) => {
    const collaborator = collaborators.get(contact.id);
    const forms = collaborator?.forms ?? contact.forms;
    return {
      contact,
      preparation: getContactPreparation(contact, forms, courseXUnlocked, collaborator, formBonusMultiplier),
      visible: hasUnlockedOfficialStats(forms, tier),
    };
  });
  const average = (field: "arena" | "style") => team.every((entry) => entry.visible)
    ? formatStat(team.reduce((sum, entry) => sum + entry.preparation[field], 0) / team.length)
    : "???";
  return (
    <section className="qualified-team" aria-labelledby="qualified-team-title">
      <header>
        <h2 id="qualified-team-title">{school ? "Iscritti allo Scolastico" : "Qualificati"}</h2>
        <span>{team.length} atlet{team.length === 1 ? "a" : "i"}{vacancies > 0 ? ` · ${vacancies} bye` : ""}</span>
      </header>
      {vacancies > 0 && <p>I qualificati che hanno lasciato la scuola mantengono il posto vacante nel tabellone.</p>}
      {team.length > 0 ? (
        <>
          <div className="qualified-team-head" aria-hidden="true"><span>#</span><span>Atleta</span><span>Arena</span><span>Stile</span></div>
          <div className="qualified-team-list">
            {team.map(({ contact, preparation, visible }, index) => (
              <div key={contact.id}>
                <b>{index + 1}</b>
                <span>
                  <TournamentContactIdentity contact={contact} schoolName={state.school.name} schoolCity={state.school.city} />
                  {!school && state.tournaments.qualification?.podiumContactIds?.includes(contact.id) && (
                    <small>Invito per il podio precedente</small>
                  )}
                </span>
                <strong>{visible ? formatStat(preparation.arena) : "???"}</strong>
                <strong>{visible ? formatStat(preparation.style) : "???"}</strong>
              </div>
            ))}
          </div>
          <footer>
            <strong>Media squadra</strong>
            <span>{average("arena")}</span>
            <span>{average("style")}</span>
          </footer>
        </>
      ) : <p>{school ? "Nessun iscritto ha completato la Forma 1." : "Nessun qualificato è ancora iscritto."}</p>}
    </section>
  );
}
