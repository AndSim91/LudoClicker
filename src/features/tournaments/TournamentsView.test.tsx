import { act, fireEvent, render, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FORM_DEFINITIONS } from "../../content/forms";
import { addAdminMembers } from "../../game/adminFlow";
import { createInitialState } from "../../game/engine";
import { getEligibleSchoolContacts, simulateTournament } from "../../game/tournamentSimulation";
import "../../styles/tournaments.css";
import { TournamentPodium } from "./TournamentPodium";
import { TournamentsView } from "./TournamentsView";

function createStateWithForms(memberCount = 6) {
  const initial = createInitialState(1_000, "Manager");
  const enrolled = addAdminMembers(initial, memberCount);
  return {
    ...enrolled,
    contacts: enrolled.contacts.map((contact) =>
      contact.status === "enrolled" ? { ...contact, forms: ["form-1" as const] } : contact,
    ),
  };
}

function createCompletedTournamentState() {
  const state = createStateWithForms();
  const simulation = simulateTournament(
    state,
    "school",
    1,
    181_000,
    getEligibleSchoolContacts(state),
  );
  return {
    state: {
      ...state,
      school: { ...state.school, currentMonth: 12 },
      tournaments: {
        ...state.tournaments,
        results: [simulation.result],
        qualification: {
          level: "academy" as const,
          season: simulation.result.season,
          contactIds: simulation.result.qualifiers.flatMap((qualifier) =>
            qualifier.ownedContactId ? [qualifier.ownedContactId] : [],
          ),
        },
      },
    },
    result: simulation.result,
  };
}

/** Selecting the next stage opens its team below the fixture. */
function showQualified(container: HTMLElement) {
  fireEvent.click(within(container).getByRole("button", { name: /^Qualificati per / }));
}

function openChronicles(view: ReturnType<typeof within>) {
  const mainTabs = within(view.getByRole("tablist", { name: "Sezioni tornei" }));
  fireEvent.click(mainTabs.getByRole("tab", { name: "Open" }));
  const openTabs = within(view.getByRole("tablist", { name: "Tornei Open" }));
  fireEvent.click(openTabs.getByRole("tab", { name: "Chronicles" }));
}

describe("TournamentsView", () => {
  it("distingue gli inviti personali dai posti ordinari e mostra i punti delle singole tappe", async () => {
    const { state, result } = createCompletedTournamentState();
    const school = { ...result, season: 2 };
    const previous = { ...result, level: "champions" as const };
    const national = simulateTournament(
      { ...state, tournaments: { ...state.tournaments, results: [previous, school] } },
      "national", 2, 502_000, getEligibleSchoolContacts(state),
    ).result;
    const byId = new Map(national.participants.map((p) => [p.id, p]));
    const { container, rerender } = render(<TournamentPodium result={national} participantById={byId} />);
    const view = within(container);
    const invites = new Set([...previous.arenaPodium, ...previous.stylePodium].map((p) => p.participantId));
    expect(view.getByText(/^6 posti ordinari/)).toBeVisible();
    expect(view.getByText(`+${invites.size} inviti per i podi dell’anno scorso`)).toBeVisible();
    fireEvent.click(view.getByRole("button", { name: "Vedi qualificati" }));
    expect(view.getAllByRole("listitem")).toHaveLength(6 + invites.size);
    fireEvent.click(view.getByText(/^Punti stagionali per/));
    const table = within(view.getByRole("table", { name: /Punti stagionali/ }));
    expect(await table.findAllByRole("rowheader")).toHaveLength(national.participants.length);
    expect(table.getAllByText("Podio precedente")).toHaveLength(invites.size);
    expect(view.getByText(/Piazzamenti simulati/)).toBeVisible();
    const external = national.participants.filter((p) => !p.ownedContactId);
    expect(table.getAllByText(/^Arena \d+° · Stile \d+°$/)).toHaveLength(2 * external.length);
    const legacy = { ...national, seasonScores: national.seasonScores!.map((row) => ({ ...row, placements: undefined })) };
    rerender(<TournamentPodium result={legacy} participantById={byId} />);
    expect(view.getByText(/punteggio mediano/)).toBeVisible();
    expect(view.queryByText(/Piazzamenti simulati/)).not.toBeInTheDocument();
  });

  it.each(["Panoramica", "Risultati"])("mantiene l'incontro aperto in %s quando arriva un altro risultato", (tab) => {
    const { state, result } = createCompletedTournamentState();
    const academy = simulateTournament(state, "academy", 1, 200_000, []).result;
    const next = {
      ...state,
      school: { ...state.school, currentMonth: 17 },
      tournaments: { ...state.tournaments, results: [result, academy], qualification: undefined },
    };
    const { container, rerender } = render(<TournamentsView state={state} />);
    const view = within(container);
    fireEvent.click(tab === "Panoramica"
      ? view.getByRole("button", { name: "Apri risultati" })
      : view.getByRole("tab", { name: "Risultati" }));
    fireEvent.click(view.getByRole("button", { name: "Dettaglio incontro" }));
    const detail = view.getByRole("button", { name: "Nascondi dettaglio" });
    rerender(<TournamentsView state={next} />);
    expect(detail).toBeVisible();
    if (tab === "Panoramica") {
      expect(view.getByRole("region", { name: /Risultati di Torneo Scolastico/ })).toContainElement(detail);
      fireEvent.click(view.getByRole("button", { name: /Resoconto di Torneo Accademico/ }));
      expect(view.getByRole("region", { name: /Risultati di Torneo Accademico/ })).toBeVisible();
    } else {
      const archive = view.getByRole("combobox", { name: "Cambia torneo" });
      expect(archive).toHaveValue(result.id);
      rerender(<TournamentsView state={next} tutorialTab="results" />);
      expect(view.getByRole("combobox", { name: "Cambia torneo" })).toHaveValue(academy.id);
    }
  });

  it("aggiorna la stagione senza chiudere il resoconto che si sta leggendo", () => {
    const { state } = createCompletedTournamentState();
    const { container, rerender } = render(<TournamentsView state={state} />);
    const view = within(container);
    fireEvent.click(view.getByRole("button", { name: /Resoconto completo/ }));
    const recap = view.getByRole("heading", { name: "Torneo Scolastico" });
    rerender(<TournamentsView state={{ ...state, school: { ...state.school, currentMonth: 24 } }} />);
    expect(view.getByRole("heading", { name: "Stagione 2" })).toBeVisible();
    expect(recap).toBeVisible();
    fireEvent.click(view.getByRole("button", { name: /Resoconto completo/ }));
    expect(recap).not.toBeInTheDocument();
  });

  it("shows the tournament overview without duplicating the athletes page", () => {
    const state = createStateWithForms();
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);

    expect(view.getByRole("heading", { name: "Stagione 1" })).toBeVisible();
    expect(view.getByText("6 iscritti")).toBeVisible();
    expect(view.getByText("Ne servono 8 con Forma 1")).toBeVisible();
    expect(view.queryByRole("tab", { name: "Atleti" })).not.toBeInTheDocument();
  });

  it("shows aggregate preliminaries when more than 64 athletes are eligible", () => {
    const state = createStateWithForms(80);
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);

    expect(view.getByText("64 convocati")).toBeVisible();
    expect(view.getByText("su 80 idonei · preliminari aggregate")).toBeVisible();
    expect(view.queryByText("80 iscritti")).not.toBeInTheDocument();
  });

  it("keeps the preliminary population in the completed tournament result", () => {
    const initial = createStateWithForms(80);
    const simulation = simulateTournament(
      initial,
      "school",
      1,
      181_000,
      getEligibleSchoolContacts(initial),
    );
    const legacyResult = {
      ...simulation.result,
      participants: simulation.result.participants.map((participant) => {
        const legacyParticipant = { ...participant };
        delete legacyParticipant.knownFormIds;
        return legacyParticipant;
      }),
    };
    const crowdedContactId = legacyResult.schoolPreliminary?.arenaSelectedContactIds[0];
    const state = {
      ...initial,
      contacts: initial.contacts.map((contact) =>
        contact.id === crowdedContactId
          ? { ...contact, forms: FORM_DEFINITIONS.map((definition) => definition.id) }
          : contact,
      ),
      tournaments: { ...initial.tournaments, results: [legacyResult] },
    };
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);

    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));

    expect(view.getByText("64 partecipanti")).toBeVisible();
    expect(view.getByText("80 idonei alle preliminari")).toBeVisible();

    const preliminaryTab = view.getByRole("tab", { name: "Preliminari, 80 idonei" });
    expect(preliminaryTab).toHaveAttribute("aria-selected", "false");
    fireEvent.click(preliminaryTab);

    expect(preliminaryTab).toHaveAttribute("aria-selected", "true");
    const summary = within(view.getByRole("region", { name: "Risultati delle preliminari" }));
    expect(summary.getByText("80")).toBeVisible();
    expect(summary.getByText("64")).toBeVisible();
    expect(summary.getByText("16")).toBeVisible();
    const arenaRanking = view.getByRole("region", { name: "Qualificati per Arena" });
    const styleRanking = view.getByRole("region", { name: "Qualificati per Stile" });
    expect(arenaRanking.querySelectorAll("tbody tr")).toHaveLength(32);
    expect(styleRanking.querySelectorAll("tbody tr")).toHaveLength(32);
    expect(within(arenaRanking).getByRole("columnheader", { name: /Rarit/ })).toBeVisible();
    expect(within(arenaRanking).getByRole("columnheader", { name: "Forme" })).toBeVisible();
    expect(within(arenaRanking).getByRole("columnheader", { name: "Arena" })).toBeVisible();
    expect(
      within(arenaRanking).queryByRole("columnheader", { name: "Stile" }),
    ).not.toBeInTheDocument();
    expect(within(styleRanking).getByRole("columnheader", { name: "Stile" })).toBeVisible();
    expect(
      within(styleRanking).queryByRole("columnheader", { name: "Arena" }),
    ).not.toBeInTheDocument();
    expect(arenaRanking.querySelectorAll(".preliminary-rarity")).toHaveLength(32);
    expect(arenaRanking).toHaveStyle("--preliminary-form-columns: 8");
    expect(arenaRanking.querySelectorAll(".preliminary-forms img")).toHaveLength(46);
    expect(within(arenaRanking).queryByText(/15 Forme/)).not.toBeInTheDocument();
    expect(view.queryByRole("heading", { name: "Gironi" })).not.toBeInTheDocument();

    fireEvent.click(view.getByRole("tab", { name: "Torneo" }));
    expect(view.getByRole("heading", { name: "Gironi" })).toBeVisible();
    expect(container.querySelector(".result-qualifiers small"))
      .toHaveTextContent("6 posti ordinari con 80 iscritti attivi al momento del torneo");
  });

  it("shows a qualified absence as a bye without listing the departed athlete", () => {
    const { state: completed, result } = createCompletedTournamentState();
    const qualifiedContacts = completed.contacts
      .filter((contact) => contact.status === "enrolled")
      .slice(0, 2);
    const departed = qualifiedContacts[0];
    const active = qualifiedContacts[1];
    const state = {
      ...completed,
      contacts: completed.contacts.map((contact) =>
        contact.id === departed.id ? { ...contact, status: "departed" as const } : contact,
      ),
      school: { ...completed.school, activeMembers: completed.school.activeMembers - 1 },
      tournaments: {
        ...completed.tournaments,
        qualification: {
          level: "academy" as const,
          season: result.season,
          contactIds: qualifiedContacts.map((contact) => contact.id),
          slotCount: 6 as const,
          activeMembersAtQualification: 6,
        },
      },
    };
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);
    showQualified(container);

    expect(view.getByText("1 qualificato")).toBeVisible();
    expect(view.getByText("1 bye")).toBeVisible();
    expect(view.getByText("1 atleta · 1 bye")).toBeVisible();
    expect(view.getByText(`${active.firstName} ${active.lastName}`)).toBeVisible();
    expect(view.queryByText(`${departed.firstName} ${departed.lastName}`)).not.toBeInTheDocument();
  });

  it("lists only the athletes in the current official qualification", () => {
    const { state: completed, result } = createCompletedTournamentState();
    const qualifiedContacts = completed.contacts
      .filter((contact) => contact.status === "enrolled")
      .slice(0, 2);
    const state = {
      ...completed,
      tournaments: {
        ...completed.tournaments,
        qualification: {
          level: "academy" as const,
          season: result.season,
          contactIds: qualifiedContacts.map((contact) => contact.id),
        },
      },
    };
    const { container } = render(<TournamentsView state={state} />);
    showQualified(container);
    const qualifiedTeam = within(container.querySelector<HTMLElement>(".qualified-team")!);

    expect(qualifiedTeam.getByText("2 atleti")).toBeVisible();
    qualifiedContacts.forEach((contact) => {
      expect(qualifiedTeam.getByText(`${contact.firstName} ${contact.lastName}`)).toBeVisible();
    });
    expect(container.querySelectorAll(".qualified-team-list > div")).toHaveLength(2);
  });

  it("keeps the July circuit separate from December and explains skipped and unreachable events", () => {
    const { state, result } = createCompletedTournamentState();
    const school = { ...result, season: 4 };
    const academy = simulateTournament(state, "academy", 4, 181_000, []).result;
    const july = {
      ...state,
      school: { ...state.school, currentMonth: 55 },
      tournaments: {
        ...state.tournaments,
        results: [school, academy],
        missedTournaments: [{ level: "national" as const, season: 4, reason: "not-qualified" as const }],
        qualification: undefined,
      },
    };
    const { container, rerender } = render(<TournamentsView state={july} />);
    const view = within(container);
    expect(view.getByRole("heading", { name: "Stagione 4" })).toBeVisible();
    expect(view.getByText("Il percorso della scuola si è concluso all’Accademico.")).toBeVisible();
    expect(view.getByText("0 qualificati al Nazionale")).toBeVisible();
    expect(view.getByText("Fine dicembre · Stagione 5")).toBeVisible();
    expect(view.getByText("Fine giugno")).toBeVisible();
    expect(view.getByText("Fine novembre")).toBeVisible();
    expect(view.queryByText("In attesa")).toBeNull();
    const academyStage = view.getByRole("button", { name: /Resoconto di Torneo Accademico Alpha, stagione 4/ });
    expect(academyStage).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(academyStage);
    expect(view.getByRole("region", { name: "Risultati di Torneo Accademico Alpha, stagione 4" })).toBeVisible();
    expect(view.getByText("6 qualificati al Nazionale")).toBeVisible();
    expect(view.getByText("Nessuno della tua scuola")).toBeVisible();
    expect(view.queryByRole("button", { name: "Guarda la finale" })).toBeNull();
    fireEvent.click(view.getByRole("button", { name: /Resoconto di Torneo Scolastico/ }));
    expect(academyStage).toHaveAttribute("aria-expanded", "false");
    expect(view.queryByRole("region", { name: /Risultati di Torneo Accademico/ })).toBeNull();
    expect(view.getByRole("region", { name: "Risultati di Torneo Scolastico, stagione 4" })).toBeVisible();
    expect(view.getByRole("button", { name: "Guarda la finale" })).toHaveAttribute("aria-haspopup", "dialog");
    fireEvent.click(view.getByRole("button", { name: /Nazionale · Non disputato/ }));
    expect(view.queryByRole("region", { name: /Risultati di/ })).toBeNull();
    expect(view.getByText(/Nessun atleta della scuola si era qualificato/)).toBeVisible();
    expect(view.queryByRole("button", { name: "Apri risultati" })).toBeNull();
    fireEvent.click(view.getByRole("button", { name: /Arena · Fuori corsa/ }));
    expect(view.getByText(/non può più qualificarsi.*dal Nazionale/)).toBeVisible();
    fireEvent.click(view.getByRole("button", { name: /Prossima gara della scuola/ }));
    expect(view.getByRole("heading", { name: "Iscritti allo Scolastico" })).toBeVisible();
    rerender(<TournamentsView state={{ ...july, school: { ...july.school, currentMonth: 60 } }} />);
    expect(view.getByRole("heading", { name: "Stagione 5" })).toBeVisible();
    expect(view.queryByText("Fuori corsa")).toBeNull();
    expect(view.getByText("Torneo in arrivo")).toBeVisible();
  });

  it("distinguishes an upcoming Champion’s Arena from a missed one without inventing results", () => {
    const initial = createStateWithForms();
    const school = { ...initial.school, currentMonth: 59 };
    const contactIds = getEligibleSchoolContacts(initial).slice(0, 1).map((c) => c.id);
    const { container, rerender } = render(<TournamentsView state={{
      ...initial, school, tournaments: {
        ...initial.tournaments,
        qualification: { level: "champions", season: 4, contactIds },
      },
    }} />);
    const view = within(container);
    expect(view.getByText("Fine novembre · Stagione 4")).toBeVisible();
    expect(view.getByText("1 qualificato")).toBeVisible();
    expect(view.getAllByText("Nessun resoconto")).toHaveLength(3);
    expect(view.queryByText("Fuori corsa")).toBeNull();
    rerender(<TournamentsView state={{
      ...initial, school, tournaments: {
        ...initial.tournaments,
        missedTournaments: [{ level: "champions", season: 4, reason: "not-qualified" }],
      },
    }} />);
    expect(view.getByText("Non disputata")).toBeVisible();
    expect(view.getByText("Fine dicembre · Stagione 5")).toBeVisible();
    expect(view.queryByText("Apri risultati")).toBeNull();
  });

  it("shows why a school tournament was skipped even before the next stage", () => {
    const state = createStateWithForms();
    const { container } = render(<TournamentsView state={{
      ...state,
      school: { ...state.school, currentMonth: 13 },
      tournaments: {
        ...state.tournaments,
        missedTournaments: [{ level: "school", season: 1, reason: "insufficient-members" }],
      },
    }} />);
    expect(container).toHaveTextContent("La scuola non aveva 8 iscritti con Forma 1");
    expect(within(container).getAllByText("Fuori corsa")).toHaveLength(3);
    expect(container).toHaveTextContent("Fine dicembre · Stagione 2");
  });

  it.each([true, false])("labels both disciplines and groups a double winner (same athlete: %s)", (same) => {
    const { state, result } = createCompletedTournamentState();
    const [arena, other] = result.participants;
    const style = same ? arena : other;
    result.arenaPodium[0].participantId = arena.id;
    result.stylePodium[0].participantId = style.id;
    const { container } = render(<TournamentsView state={state} />);
    fireEvent.click(within(container).getByRole("button", { name: /Resoconto completo/ }));
    const facts = within(container.querySelector<HTMLElement>(".tournament-recap-facts")!);
    if (same) {
      expect(facts.getByText("Oro Arena e Stile").nextElementSibling).toHaveTextContent(arena.lastName);
      expect(facts.getAllByText(`${arena.firstName} ${arena.lastName}`, { selector: "strong" })).toHaveLength(1);
    } else {
      expect(facts.getByText("Oro Arena").nextElementSibling).toHaveTextContent(arena.lastName);
      expect(facts.getByText("Oro Stile").nextElementSibling).toHaveTextContent(other.lastName);
    }
  });

  it("toggles results below the season from either the played stage or its recap", () => {
    const { state, result } = createCompletedTournamentState();
    const onOpenAthletes = vi.fn();
    const { container } = render(<TournamentsView state={state} onOpenAthletes={onOpenAthletes} />);
    const view = within(container);

    const row = view.getByRole("button", {
      name: `Resoconto di Torneo Scolastico, stagione ${result.season}`,
    });
    expect(row).toHaveAttribute("aria-pressed", "true");
    const recap = within(container.querySelector<HTMLElement>(".tournament-recap")!);
    expect(recap.getByText("6 in gara")).toBeVisible();
    fireEvent.click(recap.getByRole("button", { name: /Resoconto completo/ }));
    expect(recap.getByRole("heading", { name: "Torneo Scolastico" })).toBeVisible();
    expect(recap.getByText(/tutti della scuola/)).toBeVisible();

    showQualified(container);
    expect(container.querySelector(".tournament-recap")).toBeNull();
    fireEvent.click(row);
    const results = view.getByRole("region", { name: `Risultati di Torneo Scolastico, stagione ${result.season}` });
    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(row).toHaveAttribute("aria-controls", results.id);
    expect(view.getByRole("tab", { name: "Panoramica" })).toHaveAttribute("aria-selected", "true");
    expect(within(results).getByText("Gironi")).toBeVisible();
    expect(within(results).getByText("Eliminazione diretta")).toBeVisible();
    expect(within(results).getByText("Podio e qualificazioni")).toBeVisible();
    fireEvent.click(within(results).getByRole("button", { name: "Vedi qualificati" }));
    const qualifiers = within(results).getByRole("list", { name: "Atleti qualificati" });
    expect(within(qualifiers).getAllByRole("listitem")).toHaveLength(result.qualifiers.length);
    expect(onOpenAthletes).not.toHaveBeenCalled();
    fireEvent.click(within(results).getByRole("button", { name: "Nascondi qualificati" }));
    expect(qualifiers).not.toBeInTheDocument();
    expect(view.queryByRole("combobox", { name: "Cambia torneo" })).toBeNull();
    expect(view.queryByRole("button", { name: "Calendario" })).toBeNull();
    fireEvent.click(row);
    expect(results).not.toBeInTheDocument();
    fireEvent.click(view.getByRole("button", { name: "Apri risultati" }));
    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(view.getByRole("tab", { name: "Panoramica" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(view.getByRole("button", { name: "Chiudi risultati" }));
    expect(view.queryByText("Gironi")).toBeNull();
  });

  it("renders real group standings, bracket and podiums", () => {
    const { state } = createCompletedTournamentState();
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);

    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));

    expect(view.getByRole("combobox", { name: "Cambia torneo" })).toBeVisible();
    expect(view.getByRole("button", { name: "Calendario" })).toBeVisible();
    expect(view.getByRole("table", { name: "" })).toBeVisible();
    expect(view.getByRole("heading", { name: "Eliminazione diretta" })).toBeVisible();
    expect(container.querySelectorAll(".bracket-match").length).toBeGreaterThan(0);
    expect(view.getByText("Arena", { selector: ".results-podium-list > strong" })).toBeVisible();
    expect(view.getByText("Stile", { selector: ".results-podium-list > strong" })).toBeVisible();
  });

  it("shows a drawn pool match and the winning Style vote separately, keeping older results readable", () => {
    const { state, result } = createCompletedTournamentState();
    const match = result.matches.find((m) => m.stage === "group")!;
    const playoff = {
      ...match, id: "extra", stage: "playoff" as const, playoff: "style" as const, doubleHits: undefined,
      styleScoreA: 7.1, styleScoreB: 6.5, arenaScoreA: 1, arenaScoreB: 2, winnerId: match.participantAId,
    };
    const drawn = { ...match, id: "draw", arenaScoreA: 0, arenaScoreB: 0, winnerId: undefined, doubleHits: 3 };
    const updated = { ...result, matches: [drawn, playoff, ...result.matches.filter((m) => m.stage !== "group" && !m.playoff)] };
    const rendered = render(<TournamentsView state={{ ...state, tournaments: { ...state.tournaments, results: [updated] } }} />);
    const view = within(rendered.container);
    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));
    fireEvent.click(view.getByText("Incontri del girone (1)"));
    expect(view.getByText("Pareggio · Doppi OH 3")).toBeVisible();
    fireEvent.click(view.getByText("Spareggi del torneo (1)"));
    const extra = view.getByRole("button", { name: /Classifica Stile · Stile 7,10–6,50 · Vince/ });
    fireEvent.click(extra);
    fireEvent.click(view.getByRole("button", { name: "Dettaglio incontro" }));
    expect(view.getByText("Spareggio Stile")).toBeVisible();
    rendered.unmount();

    const legacy = { ...result, groupStandings: result.groupStandings.map((standing) => ({
      ...standing, groupScore: undefined, seed: undefined,
    })), matches: result.matches.filter((m) => !m.playoff) };
    const archive = within(render(<TournamentsView state={{
      ...state, tournaments: { ...state.tournaments, results: [legacy] },
    }} />).container);
    fireEvent.click(archive.getByRole("tab", { name: "Risultati" }));
    expect(archive.getByRole("columnheader", { name: "V" })).toBeVisible();
    expect(archive.queryByText(/Spareggi del torneo/)).toBeNull();
  });

  it("distinguishes qualification-only school tournaments from a missed academy podium", () => {
    const { state, result } = createCompletedTournamentState();
    const view = (level: "school" | "academy") => <TournamentsView state={{
      ...state,
      tournaments: {
        ...state.tournaments,
        results: [{ ...result, level, rewards: level === "school"
          ? [{ discipline: "arena", position: 1, euros: 0, followers: 0, contacts: 0 }]
          : [] }],
      },
    }} />;
    const { container, rerender } = render(view("school"));
    fireEvent.click(within(container).getByRole("tab", { name: "Risultati" }));
    expect(container).toHaveTextContent(/Lo Scolastico assegna qualificazioni/);
    expect(container).not.toHaveTextContent(/Totale premi|Nessun bonus aggiuntivo/);
    rerender(view("academy"));
    expect(container).toHaveTextContent(/La tua scuola non ha ottenuto premi. Serve un podio/);
  });

  it("shows the detailed rewards received by the school", () => {
    const { state: completed, result } = createCompletedTournamentState();
    const podiumEntry = result.arenaPodium[0];
    const state = {
      ...completed,
      tournaments: {
        ...completed.tournaments,
        results: [
          {
            ...result,
            rewards: [
              {
                discipline: podiumEntry.discipline,
                position: podiumEntry.position,
                euros: 500,
                followers: 5,
                contacts: 0,
              },
            ],
          },
        ],
      },
    };
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);

    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));

    expect(view.getByRole("heading", { name: "Premi ricevuti" })).toBeVisible();
    const rewardList = within(container.querySelector(".tournament-reward-list")!);
    expect(rewardList.getByText(/500,00/)).toBeVisible();
    expect(view.getByText("Follower")).toBeVisible();
    expect(view.getByText("+5")).toBeVisible();
    expect(rewardList.getByText("+5 follower")).toBeVisible();
    expect(rewardList.getByText("1° posto")).toBeVisible();
  });

  it("shows the third-place match below the final and opens its detail", () => {
    const { state, result } = createCompletedTournamentState();
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);
    const bronzeMatch = result.matches.find((match) => match.stage === "bronze")!;
    const participantById = new Map(
      result.participants.map((participant) => [participant.id, participant]),
    );
    const a = participantById.get(bronzeMatch.participantAId)!;
    const b = participantById.get(bronzeMatch.participantBId)!;
    const matchLabel = `${a.firstName} ${a.lastName}, ${a.schoolName}, ${bronzeMatch.arenaScoreA} a ${bronzeMatch.arenaScoreB}, ${b.firstName} ${b.lastName}, ${b.schoolName}`;

    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));
    const bronzeButton = view.getByRole("button", { name: matchLabel });
    fireEvent.click(bronzeButton);

    expect(view.getByRole("heading", { name: "3° / 4° posto" })).toBeVisible();
    expect(bronzeButton).toHaveClass("bronze-bracket-match", "selected");
    const detail = container.querySelector<HTMLElement>(".selected-match-detail")!;
    expect(within(detail).getByText(`${a.firstName} ${a.lastName}`)).toBeVisible();
    expect(within(detail).getByText(`${b.firstName} ${b.lastName}`)).toBeVisible();
  });

  it("orders knockout matches by the branch they feed and draws complete connectors", () => {
    const { state, result } = createCompletedTournamentState();
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);

    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));
    const finalMatch = result.matches.find((match) => match.stage === "final")!;
    const semifinalMatches = result.matches.filter((match) => match.stage === "semifinal");
    const expectedSemifinalOrder = [finalMatch.participantAId, finalMatch.participantBId].map(
      (participantId) => semifinalMatches.find((match) => match.winnerId === participantId)!,
    );
    const participantById = new Map(
      result.participants.map((participant) => [participant.id, participant]),
    );
    const expectedLabels = expectedSemifinalOrder.map((match) => {
      const a = participantById.get(match.participantAId)!;
      const b = participantById.get(match.participantBId)!;
      return `${a.firstName} ${a.lastName}, ${a.schoolName}, ${match.arenaScoreA} a ${match.arenaScoreB}, ${b.firstName} ${b.lastName}, ${b.schoolName}`;
    });
    const renderedLabels = [...container.querySelectorAll(".stage-semifinal .bracket-match")].map(
      (match) => match.getAttribute("aria-label"),
    );

    expect(renderedLabels).toEqual(expectedLabels);
    expect(container.querySelectorAll(".bracket-connectors path").length).toBeGreaterThan(0);
  });

  it("shows every knockout round and includes all group qualifiers in the round of 32", () => {
    const initial = createStateWithForms(64);
    const simulation = simulateTournament(
      initial,
      "academy",
      1,
      181_000,
      getEligibleSchoolContacts(initial),
    );
    const state = {
      ...initial,
      tournaments: { ...initial.tournaments, results: [simulation.result] },
    };
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);

    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));
    const qualifiedIds = new Set(
      simulation.result.groupStandings
        .filter((standing) => standing.qualified)
        .map((standing) => standing.participantId),
    );
    const roundOf32ParticipantIds = new Set(
      simulation.result.matches
        .filter((match) => match.stage === "round32")
        .flatMap((match) => [match.participantAId, match.participantBId]),
    );

    expect(qualifiedIds.size).toBe(32);
    expect(roundOf32ParticipantIds).toEqual(qualifiedIds);
    expect(container.querySelector(".stage-round32")).toBeVisible();
    expect(container.querySelector(".stage-round16")).toBeVisible();
    expect(view.getByRole("heading", { name: "Sedicesimi" })).toBeVisible();
    expect(view.getByRole("heading", { name: "Ottavi" })).toBeVisible();
  });

  it("opens the official athletes page from results", () => {
    const { state: completed, result } = createCompletedTournamentState();
    const qualifiedContactIds = completed.contacts
      .filter((contact) => contact.status === "enrolled")
      .slice(0, 2)
      .map((contact) => contact.id);
    const state = {
      ...completed,
      tournaments: {
        ...completed.tournaments,
        qualification: {
          level: "academy" as const,
          season: result.season,
          contactIds: qualifiedContactIds,
        },
        immuneContactIds: qualifiedContactIds,
      },
    };
    const onOpenAthletes = vi.fn();
    const { container } = render(<TournamentsView state={state} onOpenAthletes={onOpenAthletes} />);
    const view = within(container);

    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));
    fireEvent.click(view.getByRole("button", { name: "Vedi qualificati" }));

    expect(onOpenAthletes).toHaveBeenCalledTimes(1);
    expect(view.queryByRole("tab", { name: "Atleti" })).not.toBeInTheDocument();
  });

  it("highlights our school without removing opponents from the group", () => {
    const initial = createStateWithForms();
    const { result } = simulateTournament(initial, "academy", 1, 181_000, getEligibleSchoolContacts(initial));
    const state = { ...initial, tournaments: { ...initial.tournaments, results: [result] } };
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);
    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));
    const toggle = view.getByRole("switch", { name: "Evidenzia la nostra scuola" });
    const opponents = container.querySelectorAll(".group-table tbody tr:not(.is-owned)");
    expect(opponents.length).toBeGreaterThan(0);
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    expect(opponents[0].closest(".is-spotlight")).not.toBeNull();
    expect(container.querySelectorAll(".group-table tbody tr:not(.is-owned)")).toHaveLength(opponents.length);
    fireEvent.click(toggle);
    expect(opponents[0].closest(".is-spotlight")).toBeNull();
  });

  it("highlights school athletes in the podium and group table", () => {
    const { state, result } = createCompletedTournamentState();
    const ownedParticipant = result.participants.find((participant) => participant.ownedContactId)!;
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);

    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));

    expect(
      view.getAllByText(`${ownedParticipant.firstName} ${ownedParticipant.lastName}`).length,
    ).toBeGreaterThan(0);
    expect(container.querySelectorAll(".group-table tr.is-owned").length).toBeGreaterThan(0);
    expect(container.querySelectorAll(".results-podium-list span.is-owned").length).toBeGreaterThan(
      0,
    );
    expect(container.querySelectorAll(".tournament-school-badge.is-owned").length).toBeGreaterThan(
      0,
    );
  });

  it("keeps a Secret Legendary color and external school badge in tournament results", () => {
    const initial = createStateWithForms();
    const state = {
      ...initial,
      tournaments: { ...initial.tournaments, ordinaryVictoryAchieved: true },
    };
    const result = simulateTournament(
      state,
      "academy",
      1,
      181_000,
      getEligibleSchoolContacts(state),
    ).result;
    const secret = result.participants.find((participant) => participant.secretLegendaryId)!;
    const standing = result.groupStandings.find((entry) => entry.participantId === secret.id)!;
    const renderedState = {
      ...state,
      tournaments: { ...state.tournaments, results: [result] },
    };
    const { container } = render(<TournamentsView state={renderedState} />);
    const view = within(container);

    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));
    fireEvent.click(view.getByRole("tab", {
      name: String.fromCharCode(65 + standing.groupIndex),
    }));

    const groupTable = within(container.querySelector<HTMLElement>(".group-table")!);
    const name = groupTable.getByText(`${secret.firstName} ${secret.lastName}`);
    const identity = name.closest<HTMLElement>(".tournament-athlete-identity")!;
    const badge = within(identity).getByLabelText(
      `Scuola: ${secret.schoolName}. Città: ${secret.city}`,
    );
    expect(name).toHaveClass("rarity-name", "rarity-secret-legendary");
    expect(badge).toHaveTextContent(secret.schoolName);
    expect(badge).toHaveAttribute("title", `Città: ${secret.city}`);
    expect(badge).not.toHaveClass("is-owned");
  });

  it("shows the actual qualified athletes without treating a smaller team as incomplete", () => {
    const initial = createStateWithForms();
    const qualifiedContactIds = initial.contacts
      .filter((contact) => contact.status === "enrolled")
      .slice(0, 5)
      .map((contact) => contact.id);
    const state = {
      ...initial,
      school: { ...initial.school, currentMonth: 18 },
      tournaments: {
        ...initial.tournaments,
        qualification: {
          level: "national" as const,
          season: 1,
          contactIds: qualifiedContactIds,
        },
      },
    };
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);

    expect(view.getByText("5 qualificati")).toBeVisible();
    expect(view.getByText("Torneo Nazionale")).toBeVisible();
    expect(view.queryByText("Delegazione incompleta")).not.toBeInTheDocument();
    expect(view.queryByText("5/6")).not.toBeInTheDocument();
  });

  it("does not show a previous season result as completed in the current calendar", () => {
    const initial = createStateWithForms();
    const oldTournament = simulateTournament(
      initial,
      "national",
      1,
      181_000,
      getEligibleSchoolContacts(initial),
    ).result;
    const qualifiedContactIds = initial.contacts
      .filter((contact) => contact.status === "enrolled")
      .slice(0, 5)
      .map((contact) => contact.id);
    const state = {
      ...initial,
      school: { ...initial.school, currentMonth: 30 },
      tournaments: {
        ...initial.tournaments,
        results: [oldTournament],
        qualification: {
          level: "national" as const,
          season: 2,
          contactIds: qualifiedContactIds,
        },
      },
    };
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);

    expect(view.getByText("Torneo in arrivo")).toBeVisible();
    expect(view.queryByText("Completato · stagione 1")).not.toBeInTheDocument();
  });

  it("shows Open only after an Open tournament is unlocked, without the Albo d'oro", () => {
    const initial = createStateWithForms();
    const locked = render(<TournamentsView state={initial} />);
    const lockedTabs = within(within(locked.container).getByRole("tablist", { name: "Sezioni tornei" }));
    expect(lockedTabs.queryByRole("tab", { name: "Open" })).not.toBeInTheDocument();
    expect(lockedTabs.queryByRole("tab", { name: "Albo d'oro" })).not.toBeInTheDocument();
    locked.unmount();

    const chroniclesOnly = {
      ...initial,
      tournaments: { ...initial.tournaments, chronicles: { unlocked: true, keys: 0 } },
    };
    const { container } = render(<TournamentsView state={chroniclesOnly} />);
    const view = within(container);
    fireEvent.click(within(view.getByRole("tablist", { name: "Sezioni tornei" })).getByRole("tab", { name: "Open" }));
    const openTabs = within(view.getByRole("tablist", { name: "Tornei Open" }));
    expect(openTabs.queryByRole("tab", { name: "Reptile" })).not.toBeInTheDocument();
    expect(openTabs.getByRole("tab", { name: "Chronicles" })).toHaveAttribute("aria-selected", "true");
  });

  it("keeps last season’s result accessible separately while qualification is still open", () => {
    const { state, result } = createCompletedTournamentState();
    const previous = { ...result, id: "previous-national", level: "national" as const, season: 1 };
    const { container } = render(
      <TournamentsView
        state={{
          ...state,
          school: { ...state.school, currentMonth: 25 },
          tournaments: {
            ...state.tournaments,
            qualification: { ...state.tournaments.qualification, season: 2 },
            results: [previous, { ...result, season: 2 }],
          },
        }}
      />,
    );
    const view = within(container);
    fireEvent.click(view.getByRole("button", { name: /Nazionale · Qualificazione da ottenere/ }));
    const lastSeason = view.getByRole("button", { name: `Risultati della stagione ${previous.season}` });
    expect(view.queryByText("Completato")).not.toBeInTheDocument();
    fireEvent.click(lastSeason);
    expect(view.getByRole("region", { name: "Risultati di Torneo Nazionale, stagione 1" })).toBeVisible();
    expect(view.getByRole("tab", { name: "Panoramica" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(view.getByRole("button", { name: "Chiudi risultati" }));
    expect(lastSeason).toHaveTextContent("Risultati della stagione 1");
  });

  it("keeps Chronicles completely hidden until it is unlocked", () => {
    const initial = createStateWithForms();
    const state = {
      ...initial,
      tournaments: { ...initial.tournaments, reptile: { ...initial.tournaments.reptile, unlocked: true } },
    };
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);

    const mainTabs = within(view.getByRole("tablist", { name: "Sezioni tornei" }));
    expect(mainTabs.queryByRole("tab", { name: "Chronicles" })).not.toBeInTheDocument();
    fireEvent.click(mainTabs.getByRole("tab", { name: "Open" }));
    const openTabs = within(view.getByRole("tablist", { name: "Tornei Open" }));
    expect(openTabs.queryByRole("tab", { name: "Chronicles" })).not.toBeInTheDocument();
    expect(openTabs.getByRole("tab", { name: "Reptile" })).toHaveAttribute("aria-selected", "true");
    expect(view.queryByText("Chronicles of Ludosport")).not.toBeInTheDocument();
    expect(view.getByRole("heading", { name: "Torneo Reptile" })).toBeVisible();
  });

  it("selects exactly six athletes and dispatches Chronicles only after five seconds", () => {
    vi.useFakeTimers();
    try {
      const initial = createStateWithForms();
      const state = {
        ...initial,
        tournaments: {
          ...initial.tournaments,
          chronicles: { unlocked: true, keys: 1 },
        },
      };
      const onStartChronicles = vi.fn();
      const { container } = render(
        <TournamentsView state={state} onStartChronicles={onStartChronicles} />,
      );
      const view = within(container);

      expect(within(view.getByRole("tablist", { name: "Sezioni tornei" }))
        .queryByRole("tab", { name: "Chronicles" })).not.toBeInTheDocument();
      openChronicles(view);
      view.getAllByRole("checkbox").forEach((checkbox) => fireEvent.click(checkbox));
      expect(view.getByText("6 / 6")).toBeVisible();
      fireEvent.click(view.getByRole("button", { name: "Avvia le Chronicles" }));

      expect(view.getByRole("status")).toHaveTextContent("Il torneo è in corso");
      expect(onStartChronicles).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(4_999));
      expect(onStartChronicles).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(1));

      const startedIds = onStartChronicles.mock.calls[0][0];
      expect(startedIds).toHaveLength(6);
      expect(startedIds).toEqual(
        expect.arrayContaining(
          state.contacts
            .filter((contact) => contact.status === "enrolled")
            .map((contact) => contact.id),
        ),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("accelerates the Chronicles simulation delay with the global speed", () => {
    vi.useFakeTimers();
    try {
      const initial = createStateWithForms();
      const state = {
        ...initial,
        tournaments: {
          ...initial.tournaments,
          chronicles: { unlocked: true, keys: 1 },
        },
      };
      const onStartChronicles = vi.fn();
      const { container } = render(
        <TournamentsView
          state={state}
          gameSpeed={100}
          onStartChronicles={onStartChronicles}
        />,
      );
      const view = within(container);

      openChronicles(view);
      view.getAllByRole("checkbox").forEach((checkbox) => fireEvent.click(checkbox));
      fireEvent.click(view.getByRole("button", { name: "Avvia le Chronicles" }));

      act(() => vi.advanceTimersByTime(49));
      expect(onStartChronicles).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(1));
      expect(onStartChronicles).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the draft through search and Open tabs without ranking undisclosed values", () => {
    const state = createStateWithForms(12);
    state.tournaments.chronicles = { unlocked: true, keys: 1 };
    state.tournaments.reptile.unlocked = true;
    state.network.superbaTournament = true;
    const athletes = getEligibleSchoolContacts(state);
    Object.assign(athletes[0], { firstName: "Zeno", lastName: "Zanini", arenaBase: 9999 });
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);
    openChronicles(view);

    const list = () => view.getAllByRole("checkbox").map((box) => box.parentElement?.textContent);
    expect(list()[0]).toContain("???");
    expect(list().join()).not.toContain("Zeno");
    const names = list();
    fireEvent.click(view.getByRole("button", { name: "Ordina per Stile" }));
    expect(list()).toEqual(names);
    fireEvent.click(view.getByRole("button", { name: "Successiva" }));
    const search = view.getByRole("searchbox", { name: "Cerca atleta" });
    fireEvent.change(search, { target: { value: "  ZANINI " } });
    fireEvent.click(view.getByRole("checkbox", { name: /Zeno Zanini/ }));
    fireEvent.change(search, { target: { value: "" } });
    view.getAllByRole("checkbox").slice(0, 5).forEach((box) => fireEvent.click(box));
    fireEvent.click(view.getByRole("tab", { name: "Superba" }));
    fireEvent.click(view.getByRole("tab", { name: "Chronicles" }));
    expect(view.getByText("6 / 6")).toBeVisible();
    expect(view.getByRole("button", { name: "Avvia le Chronicles" })).toBeEnabled();
    fireEvent.click(view.getByRole("button", { name: "Rimuovi Zeno Zanini" }));
    expect(view.getByText("5 / 6")).toBeVisible();
    expect(view.getByRole("button", { name: "Avvia le Chronicles" })).toBeDisabled();
    fireEvent.click(view.getByRole("button", { name: "Ripristina ordinamento atleti delle Chronicles" }));
  });

  it("marks tied visible leaders in the selected team and updates them when someone leaves", () => {
    const state = createStateWithForms();
    state.upgrades["talent-eye"] = 1;
    state.tournaments.chronicles = { unlocked: true, keys: 1 };
    const [first, second, hidden] = getEligibleSchoolContacts(state);
    Object.assign(first, { firstName: "Ada", forms: ["form-1", "course-y"], arenaBase: 60, styleBase: 30 });
    Object.assign(second, { firstName: "Tea", forms: ["form-1", "course-y"], arenaBase: 60, styleBase: 80 });
    Object.assign(hidden, { firstName: "Zeno", arenaBase: 500, styleBase: 500 });
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);
    openChronicles(view);
    for (const name of [/^Ada /, /^Tea /, /^Zeno /]) {
      fireEvent.click(view.getByRole("checkbox", { name }));
    }

    const team = within(view.getByRole("region", { name: "Squadra selezionata" }));
    expect(team.getAllByLabelText("Miglior valore visibile in Arena")).toHaveLength(2);
    expect(team.getByLabelText("Miglior valore visibile in Stile").closest("li")).toHaveTextContent("Tea");
    expect(team.getByText(/^Zeno /).closest("li")).toHaveTextContent("???");
    expect(container.querySelectorAll(".chronicles-gate .is-present")).toHaveLength(3);
    fireEvent.click(team.getByRole("button", { name: /^Rimuovi Tea / }));
    expect(team.queryByLabelText(/Miglior valore visibile/)).not.toBeInTheDocument();
    expect(container.querySelectorAll(".chronicles-gate .is-present")).toHaveLength(2);
  });

  it("recalls only eligible athletes and does not reopen a stale result after a rejected start", () => {
    vi.useFakeTimers();
    try {
      const state = createStateWithForms(7);
      const athletes = getEligibleSchoolContacts(state);
      state.tournaments.chronicles = { unlocked: true, keys: 1 };
      state.tournaments.results = [simulateTournament(state, "chronicles", 1, 2000, athletes.slice(0, 6)).result];
      state.contacts = state.contacts.filter((person) => person.id !== athletes[0].id);
      const { container } = render(<TournamentsView state={state} />);
      const view = within(container);
      openChronicles(view);
      fireEvent.click(view.getByRole("button", { name: /Richiama ultima squadra.*5 su 6/ }));
      expect(view.getByText("5 / 6")).toBeVisible();
      fireEvent.click(view.getByRole("checkbox", { checked: false }));
      fireEvent.click(view.getByRole("button", { name: "Avvia le Chronicles" }));
      act(() => vi.advanceTimersByTime(5_000));
      expect(view.queryByRole("region", { name: "Esito delle Chronicles" })).not.toBeInTheDocument();
      expect(view.getByText("6 / 6")).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it("sorts Chronicles athletes by Arena or Style and shows ten per page", () => {
    const initial = createStateWithForms(14);
    initial.upgrades["talent-eye"] = 2;
    const enrolledContacts = initial.contacts.filter((contact) => contact.status === "enrolled");
    const state = {
      ...initial,
      contacts: initial.contacts.map((contact) => {
        const index = enrolledContacts.findIndex((candidate) => candidate.id === contact.id);
        return index < 0
          ? contact
          : {
              ...contact,
              forms: ["form-1" as const, "course-x" as const],
              arenaBase: index + 1,
              styleBase: enrolledContacts.length - index,
            };
      }),
      tournaments: {
        ...initial.tournaments,
        chronicles: { unlocked: true, keys: 1 },
      },
    };
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);
    openChronicles(view);

    const availableRows = () => [
      ...container.querySelectorAll<HTMLElement>(".chronicles-roster-list label"),
    ];
    expect(availableRows()).toHaveLength(10);
    expect(availableRows()[0]).toHaveTextContent(
      `${enrolledContacts.at(-1)!.firstName} ${enrolledContacts.at(-1)!.lastName}`,
    );
    expect(view.getByRole("columnheader", { name: "Arena" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );

    fireEvent.click(view.getByRole("button", { name: "Ordina per Stile" }));
    expect(availableRows()[0]).toHaveTextContent(
      `${enrolledContacts[0].firstName} ${enrolledContacts[0].lastName}`,
    );
    fireEvent.click(view.getByRole("button", { name: "Successiva" }));
    expect(availableRows()).toHaveLength(4);
    expect(view.getByText("Pagina 2 di 2")).toBeVisible();

    const resetSort = view.getByRole("button", {
      name: "Ripristina ordinamento atleti delle Chronicles",
    });
    fireEvent.click(resetSort);
    expect(availableRows()).toHaveLength(10);
    expect(availableRows()[0]).toHaveTextContent(
      `${enrolledContacts.at(-1)!.firstName} ${enrolledContacts.at(-1)!.lastName}`,
    );
    expect(view.getByRole("columnheader", { name: "Arena" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    expect(resetSort).toBeDisabled();
  });

  it("opens the themed Chronicles result inside Chronicles and returns to athlete selection", () => {
    vi.useFakeTimers();
    try {
      const initial = createStateWithForms();
      const state = {
        ...initial,
        tournaments: {
          ...initial.tournaments,
          chronicles: { unlocked: true, keys: 1 },
        },
      };
      const simulation = simulateTournament(
        state,
        "chronicles",
        1,
        181_000,
        getEligibleSchoolContacts(state),
      );
      const onStartChronicles = vi.fn();
      const { container, rerender } = render(
        <TournamentsView state={state} onStartChronicles={onStartChronicles} />,
      );
      const view = within(container);
      openChronicles(view);
      view.getAllByRole("checkbox").forEach((checkbox) => fireEvent.click(checkbox));
      fireEvent.click(view.getByRole("button", { name: "Avvia le Chronicles" }));

      const activePhase = () =>
        container.querySelector<HTMLElement>(".chronicles-loading-progress .is-active");
      expect(activePhase()).toHaveTextContent("Gironi");
      expect(onStartChronicles).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(1_667));
      expect(activePhase()).toHaveTextContent("Eliminazione");
      expect(onStartChronicles).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(1_667));
      expect(activePhase()).toHaveTextContent("Classifica");
      expect(onStartChronicles).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(1_665));
      expect(onStartChronicles).not.toHaveBeenCalled();
      expect(view.getByRole("status")).toBeVisible();

      act(() => vi.advanceTimersByTime(1));
      expect(onStartChronicles).toHaveBeenCalledTimes(1);
      expect(view.queryByRole("status")).not.toBeInTheDocument();
      expect(view.getByRole("tab", { name: "Chronicles" })).toHaveAttribute(
        "aria-selected",
        "true",
      );

      rerender(
        <TournamentsView
          state={{
            ...state,
            tournaments: {
              ...state.tournaments,
              results: [simulation.result],
              chronicles: { unlocked: true, keys: 0 },
            },
          }}
          onStartChronicles={onStartChronicles}
        />,
      );
      expect(view.getByRole("tab", { name: "Chronicles" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      expect(container.querySelector(".tournament-results-view")).toHaveClass("is-chronicles");
      expect(view.getByRole("heading", { name: "Chronicles of Ludosport" })).toBeVisible();
      expect(view.queryByText("Premi ricevuti")).not.toBeInTheDocument();
      expect(view.queryByRole("button", { name: "Vedi qualificati" })).not.toBeInTheDocument();
      expect(view.getByText(/Per ottenere una chiave/)).toBeVisible();
      fireEvent.click(view.getByRole("button", { name: "Torna alla squadra" }));
      expect(view.getByRole("button", { name: "Serve 1 chiave" })).toBeDisabled();
      expect(view.getByRole("heading", { name: "Atleti disponibili" })).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it("continues from a Chronicles victory result to the Legendary final challenge", () => {
    vi.useFakeTimers();
    try {
      const initial = createStateWithForms();
      const state = {
        ...initial,
        tournaments: {
          ...initial.tournaments,
          chronicles: { unlocked: true, keys: 1 },
        },
      };
      const simulation = simulateTournament(
        state,
        "chronicles",
        1,
        181_000,
        getEligibleSchoolContacts(state),
      );
      const onStartChronicles = vi.fn();
      const { container, rerender } = render(
        <TournamentsView state={state} onStartChronicles={onStartChronicles} />,
      );
      const view = within(container);
      openChronicles(view);
      view.getAllByRole("checkbox").forEach((checkbox) => fireEvent.click(checkbox));
      fireEvent.click(view.getByRole("button", { name: "Avvia le Chronicles" }));
      act(() => vi.advanceTimersByTime(5_000));

      rerender(
        <TournamentsView
          state={{
            ...state,
            tournaments: {
              ...state.tournaments,
              results: [simulation.result],
              chronicles: {
                unlocked: true,
                keys: 0,
                activeChallenge: {
                  legendaryId: "enrico-giovanetti" as const,
                  tournamentResultId: simulation.result.id,
                  discipline: "arena" as const,
                  queuedDisciplines: [],
                  playerWins: 0,
                  legendaryWins: 0,
                  hands: [],
                },
              },
            },
          }}
          onStartChronicles={onStartChronicles}
        />,
      );

      expect(container.querySelector(".tournament-results-view")).toHaveClass("is-chronicles");
      fireEvent.click(view.getByRole("button", { name: "Sfida Enrico Giovanetti" }));
      expect(view.getByRole("heading", { name: "Sfida leggendaria" })).toBeVisible();
      expect(view.getByText("Enrico Giovanetti")).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it("renders the persistent Legendary duel and sends a hand choice", () => {
    const initial = createStateWithForms();
    const state = {
      ...initial,
      tournaments: {
        ...initial.tournaments,
        chronicles: {
          unlocked: true,
          keys: 0,
          activeChallenge: {
            legendaryId: "enrico-giovanetti" as const,
            tournamentResultId: "chronicles-1",
            discipline: "style" as const,
            queuedDisciplines: [],
            playerWins: 1,
            legendaryWins: 1,
            hands: [],
          },
        },
      },
    };
    const onPlayChroniclesHand = vi.fn();
    const { container } = render(
      <TournamentsView state={state} onPlayChroniclesHand={onPlayChroniclesHand} />,
    );
    const view = within(container);

    openChronicles(view);
    fireEvent.click(view.getByRole("button", { name: "Gioca Carta" }));

    expect(view.getByRole("heading", { name: "Sfida leggendaria" })).toBeVisible();
    expect(view.getByText("Enrico Giovanetti")).toBeVisible();
    expect(view.getByText("Mano decisiva")).toBeVisible();
    expect(container.querySelector('.chronicles-portrait [data-hair="shortHawk"]')).toBeInTheDocument();
    expect(onPlayChroniclesHand).toHaveBeenCalledWith("paper");
  });
});
