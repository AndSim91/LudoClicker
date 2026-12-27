import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import * as athleteStats from "../../game/athleteStats";
import * as memberSorting from "./memberSorting";
import { createInitialCollaboratorMastery } from "../../content/mastery";
import { getFormTrainingYear } from "../../game/calendar";
import { GAME_CONFIG } from "../../game/config";
import { createInitialState } from "../../game/engine";
import { GameStateProvider } from "../../game/GameStateContext";
import { CollaboratorSectorView } from "./CollaboratorSectorView";
import { GameTimeProvider } from "../../game/GameTimeProvider";
import type { Collaborator, FormBranch, FormId, GameState } from "../../game/types";
import { PeopleView } from "./PeopleView";

/** The Outlook layout of the sector cards; Modalità Onde draws them as scenes. */
function inOutlook() {
  document.documentElement.dataset.theme = "light";
  onTestFinished(() => {
    delete document.documentElement.dataset.theme;
  });
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});


/** Occhio del Maestro at level 1: Arena and Stile visible after Corso Y, as before v100. */
function withMasterEye(state: GameState): GameState {
  return { ...state, upgrades: { ...state.upgrades, "talent-eye": 1 } };
}


/** The mood written in each «Umore» cell (the dot and the tooltip excluded). */
function getMoods(): string[] {
  return [...document.querySelectorAll(".member-permanence")].map((label) =>
    [...label.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join(""));
}

describe("PeopleView", () => {
  it("spiega i blocchi dei corsi e include i gruppi nel riepilogo dei rinnovi", () => {
    const initial = createInitialState(1_000, "", false);
    const member = { ...initial.contacts[0], status: "enrolled" as const, enrolledMonth: 9, rarity: "common" as const, forms: [] };
    const instructor: Collaborator = {
      id: "teacher", contactId: initial.contacts[1].id, displayName: "Anna", joinedAt: 1_000,
      forms: ["form-1"], instructorForms: ["form-1"], assignment: "instructor", rarity: "ultra-rare",
    };
    const base: GameState = {
      ...initial, contacts: [member], collaborators: [instructor],
      school: { ...initial.school, activeMembers: 62, currentMonth: 51, euros: 100 },
      memberGroups: [{ source: "event", rarity: "common", forms: [], count: 61 }],
      unlocks: { ...initial.unlocks, forms: true },
    };
    const roster = (changes: Partial<GameState>) => (
      <PeopleView page="members" state={{ ...base, ...changes }} onAssign={vi.fn()} onStartTraining={vi.fn()} />
    );
    const { container, rerender } = render(roster({}));
    const summary = () => container.querySelector(".renewal-summary");
    const advice = () => container.querySelector(".renewal-advice");
    expect(summary()).toHaveTextContent("62 da seguire");
    expect(advice()).toHaveTextContent(/Forma 1.*37,50.*stella/);
    rerender(roster({ contacts: [{ ...member, favorite: true }] }));
    expect(advice()).toHaveTextContent("La stella gli dà già la precedenza");
    rerender(roster({ collaborators: [] }));
    expect(advice()).toHaveTextContent(/Avvia Forma 1.*50,00/);
    rerender(roster({ collaborators: [{ ...instructor, instructorForms: [] }] }));
    expect(advice()).toHaveTextContent("Abilita un istruttore");
    rerender(roster({ automation: { ...base.automation, autoTeachingEnabled: false } }));
    expect(advice()).toHaveTextContent("Riattiva l’insegnamento automatico");
    rerender(roster({ school: { ...base.school, euros: 30 } }));
    expect(advice()).toHaveTextContent("mancano 7,50");
    const training = { formId: "form-1" as const, startedAt: 1000, completesAt: 21_000, instructorId: instructor.id };
    rerender(roster({ collaborators: [{ ...instructor, instructorForms: [], instructorCourse: training }] }));
    expect(advice()).toHaveTextContent("si sta abilitando a Forma 1");
    rerender(roster({ contacts: [{ ...member, training: { ...training, status: "waitingForEquipment" } }],
      equipment: { ...base.equipment, totalSwords: 1, availableSwords: 0, damagedSwords: 1 } }));
    expect(advice()).toHaveTextContent("Ripara le spade rotte");
    expect(summary()).toHaveTextContent("62 In attesa di spade");
    const learning = { ...member, lastFormTrainingYear: 4, training };
    rerender(roster({ contacts: [learning] }));
    expect(advice()).toBeNull();
    expect(summary()).toHaveTextContent("61 da seguire");
    expect(summary()).toHaveTextContent("61 In attesa di un posto");
    rerender(roster({ contacts: [learning], school: { ...base.school, activeMembers: 500 } }));
    expect(advice()).toHaveTextContent("ridurre ancora il rischio");
    rerender(roster({ school: { ...base.school, currentMonth: 55 } }));
    expect(summary()).toBeNull();
    expect(advice()).toBeNull();
  });

  it.each([false, true])("shows the automatic teaching switch with council unlocked = %s", aggregateViewUnlocked => {
    const initial = createInitialState(1_000, "", false);
    const instructor: Collaborator = {
      id: "toggle-instructor",
      contactId: initial.contacts[0].id,
      displayName: "Istruttore Toggle",
      joinedAt: 1_000,
      forms: ["form-1"],
      instructorForms: ["form-1"],
      assignment: "instructor",
      rarity: "ultra-rare",
    };
    const onToggleAutomaticTeaching = vi.fn();

    render(
      <PeopleView
        state={{
          ...initial,
          collaborators: [instructor],
          unlocks: { ...initial.unlocks, collaborators: true, forms: true },
          collaboratorManagement: {
            ...initial.collaboratorManagement,
            aggregateViewUnlocked,
            targets: { ...initial.collaboratorManagement.targets, instructor: 1 },
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
        onToggleAutomaticTeaching={onToggleAutomaticTeaching}
      />,
    );

    const toggle = screen.getByRole("checkbox", { name: "Insegnamento automatico" });
    expect(toggle).toBeChecked();

    fireEvent.click(toggle);

    expect(onToggleAutomaticTeaching).toHaveBeenCalledWith(false);
  });

  it("sostituisce la scelta della Forma con la proposta e Max solo dopo lo sblocco dell’Ufficio", () => {
    const initial = createInitialState(1_000, "", false);
    const instructor: Collaborator = {
      id: "office-instructor",
      contactId: initial.contacts[0].id,
      displayName: "Istruttore Ufficio",
      joinedAt: 1_000,
      forms: ["form-1"],
      instructorForms: ["form-1"],
      formBranchPreferences: [],
      assignment: "instructor",
      rarity: "ultra-rare",
    };
    const state = (upgrades: Partial<GameState["upgrades"]>, euros = 100_000): GameState => ({
      ...initial,
      collaborators: [instructor],
      unlocks: { ...initial.unlocks, collaborators: true, forms: true },
      school: { ...initial.school, euros },
      upgrades: { ...initial.upgrades, ...upgrades },
      collaboratorManagement: {
        ...initial.collaboratorManagement,
        aggregateViewUnlocked: true,
        targets: { ...initial.collaboratorManagement.targets, instructor: 1 },
      },
    });
    const onQuick = vi.fn();
    const view = render(
      <PeopleView state={state({})} onAssign={() => undefined} onStartTraining={() => undefined} onQuickTeacherTraining={onQuick} />,
    );
    expect(screen.getByRole("group", { name: "Scegli la Forma" })).toBeVisible();
    // Modalità Onde: Copertura didattica sulla mappa (C5), i numeri a sinistra del logo.
    expect(screen.getByTitle("Forma 1 · 1 Istruttore")).toHaveTextContent("1");
    // Forma 1 già abilitata, ma può «Impara e abilita» la Forma 2: conta come corso disponibile.
    const courses = () => screen.getByRole("group", { name: "Corsi Istruttori" });
    expect(courses()).toHaveTextContent("Istruttori 1");
    expect(screen.queryByRole("group", { name: "Corsi Tecnici SIS" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ufficio formazione" })).not.toBeInTheDocument();
    expect(within(courses()).getByRole("button", { name: /Impara e abilita/ })).toBeEnabled();

    // Con la SIS conta anche chi può prenotare il Corso Tecnici della Forma 1.
    view.rerender(
      <PeopleView state={state({ "sis-accreditation": 1 })} onAssign={() => undefined} onStartTraining={() => undefined} onQuickTeacherTraining={onQuick} />,
    );
    const sis = () => screen.getByRole("group", { name: "Corsi Tecnici SIS" });
    expect(sis()).toHaveTextContent("Tecnici SIS 1");
    expect(screen.queryByRole("button", { name: /^Max/ })).not.toBeInTheDocument();

    view.rerender(
      <PeopleView state={state({ "training-office": 1 })} onAssign={() => undefined} onStartTraining={() => undefined} onQuickTeacherTraining={onQuick} />,
    );
    expect(screen.queryByRole("button", { name: "Ufficio formazione" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Scegli la Forma" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Corsi Tecnici SIS" })).not.toBeInTheDocument();
    expect(courses()).not.toHaveTextContent(instructor.displayName);
    expect(screen.getAllByRole("button", { name: /^Max/ })).toHaveLength(1);
    const directMax = within(courses()).getByRole("button", { name: /Max · avvia 1 corso Istruttori · 875/ });
    expect(directMax).toHaveTextContent("MAX ×1");
    fireEvent.click(directMax);
    expect(onQuick).toHaveBeenCalledExactlyOnceWith("instructor", true);
    fireEvent.click(within(courses()).getByRole("button", { name: /Impara e abilita F2.*875/ }));
    expect(onQuick).toHaveBeenLastCalledWith("instructor");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    view.rerender(
      <PeopleView state={state({ "training-office": 1, "sis-accreditation": 1 }, 0)} onAssign={() => undefined} onStartTraining={() => undefined} onQuickTeacherTraining={onQuick} />,
    );
    // I Fondi limitano Max, ma non cambiano il numero di persone disponibili.
    expect(courses()).toHaveTextContent("Istruttori 1");
    expect(sis()).toHaveTextContent("Tecnici SIS 1");
    expect(within(courses()).getByRole("button", { name: /Impara e abilita F2.*875/ })).toBeDisabled();
    expect(within(sis()).getByRole("button", { name: /Prenota F1.*500/ })).toBeDisabled();
    expect(screen.getByTitle("Forma 1 · 1 Istruttore · 0 Tecnici")).toBeVisible();
    const max = (group: HTMLElement) => within(group).getByRole("button", { name: /^Max/ });
    expect(max(courses())).toBeDisabled();
    expect(max(sis())).toBeDisabled();
    expect(max(sis())).toHaveTextContent("MAX ×0");
    view.rerender(
      <PeopleView state={state({ "training-office": 1, "sis-accreditation": 1 }, 500)}
        onAssign={vi.fn()} onStartTraining={vi.fn()} onQuickTeacherTraining={onQuick} />,
    );
    expect(max(courses())).toBeDisabled();
    expect(max(sis())).toHaveTextContent("500 €");
    fireEvent.click(within(sis()).getByRole("button", { name: /Prenota F1.*500/ }));
    expect(onQuick).toHaveBeenLastCalledWith("technician");
    fireEvent.click(max(sis()));
    expect(onQuick).toHaveBeenLastCalledWith("technician", true);
    expect(screen.queryByRole("group", { name: "Ufficio formazione" })).not.toBeInTheDocument();
  });

  it("sceglie la Forma senza nomi, dà priorità alla Maestria e spende solo all'avvio", () => {
    const initial = createInitialState(1_000, "", false);
    const collaborators: Collaborator[] = ["Paola", "Valerio", "Marta", "Luca"].map((displayName, index) => ({
      id: displayName,
      contactId: initial.contacts[index].id,
      displayName,
      joinedAt: 1_000,
      forms: ["form-1", "form-2"],
      instructorForms: [],
      assignment: "instructor",
      rarity: "ultra-rare",
    }));
    collaborators[0].forms.push("course-y");
    collaborators[1].mastery = { instructor: 400, events: 0, equipment: 0, writing: 0 };
    collaborators[2].instructorCourse = { formId: "form-1", startedAt: 1_000, completesAt: 50_000 };
    const onStartTraining = vi.fn();
    const school = (euros: number) => (
      <PeopleView
        state={{
          ...initial, collaborators,
          school: { ...initial.school, euros },
          unlocks: { ...initial.unlocks, collaborators: true, forms: true },
          collaboratorManagement: {
            ...initial.collaboratorManagement, aggregateViewUnlocked: true,
            automaticPendingMoves: { Luca: "events" },
          },
        }}
        onAssign={() => undefined}
        onStartTraining={onStartTraining}
      />
    );
    const view = render(school(200));
    const panel = within(screen.getByRole("group", { name: "Corsi Istruttori" }));
    const region = screen.getByRole("region", { name: "Organizza corsi" });
    expect(region).toHaveTextContent("Istruttori 2");
    expect(region).not.toHaveTextContent(/Paola|Valerio|Marta|Luca/);
    fireEvent.change(panel.getByRole("combobox", { name: "Altre Forme" }), { target: { value: "form-3-double" } });
    expect(panel.getByRole("button", { name: "Forma 3 Doppie Spade Corte", pressed: true })).toBeVisible();
    fireEvent.click(panel.getByRole("button", { name: "Forma 1" }));
    expect(panel.getByRole("button", { name: /Abilita.*125/ })).toBeEnabled();
    fireEvent.click(panel.getByRole("button", { name: "Forma 2" }));
    expect(panel.getByRole("button", { name: /Mancano 425/ })).toBeDisabled();
    expect(onStartTraining).not.toHaveBeenCalled();
    view.rerender(school(1_000));
    expect(panel.getByRole("button", { name: "Forma 2", pressed: true })).toBeVisible();
    fireEvent.click(panel.getByRole("button", { name: /Abilita.*625/ }));
    expect(onStartTraining).toHaveBeenCalledExactlyOnceWith("Valerio", "form-2");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("prenota la SIS anche con la riga Istruttori occupata ed esclude le prenotazioni già fatte", () => {
    const initial = createInitialState(1_000, "", false);
    const book = vi.fn();
    const view = (booked: boolean) => (
      <PeopleView
        state={{
          ...initial,
          upgrades: { ...initial.upgrades, "sis-accreditation": 1 },
          school: { ...initial.school, euros: 2_500 },
          unlocks: { ...initial.unlocks, forms: true, collaborators: true },
          collaboratorManagement: {
            ...initial.collaboratorManagement, aggregateViewUnlocked: true,
            targets: { ...initial.collaboratorManagement.targets, instructor: 1 },
          },
          collaborators: [{
            id: "teacher", contactId: initial.contacts[0].id, displayName: "Giulia", joinedAt: 1_000,
            assignment: "instructor", rarity: "ultra-rare", forms: ["form-1", "form-2", "course-y"],
            instructorForms: ["form-1", "form-2"],
            instructorCourse: { formId: "course-y", startedAt: 1_000, completesAt: 50_000 },
            technicianCourseReservation: booked ? { formId: "form-2", bookedAt: 1_000, eligibleMonth: 7 } : undefined,
          }],
        }}
        onAssign={vi.fn()} onStartTraining={vi.fn()} onBookTechnicianCourse={book} onQuickTeacherTraining={vi.fn()}
      />
    );
    const { rerender } = render(view(false));
    const courses = screen.getByRole("region", { name: "Organizza corsi" });
    const sis = within(screen.getByRole("group", { name: "Corsi Tecnici SIS" }));
    expect(courses).not.toHaveTextContent("Giulia");
    expect(courses).toHaveTextContent("Istruttori 0");
    expect(courses).toHaveTextContent("In corso");
    expect(courses).toHaveTextContent("Tecnici SIS 1");
    fireEvent.click(sis.getByRole("button", { name: "Forma 2" }));
    expect(book).not.toHaveBeenCalled();
    fireEvent.click(sis.getByRole("button", { name: /Prenota.*2.500/ }));
    expect(book).toHaveBeenCalledExactlyOnceWith("teacher", "form-2");
    rerender(view(true));
    expect(courses).toHaveTextContent("Tecnici SIS 0");
    expect(sis.getByRole("status")).toHaveTextContent("Prenotato");
    expect(sis.queryByRole("button", { name: /^Max/ })).not.toBeInTheDocument();
    expect(sis.queryByRole("button", { name: /Prenota ·/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ufficio formazione" })).not.toBeInTheDocument();
  });

  it("shows a crowded Centro didattico 8 instructors at a time", () => {
    const initial = createInitialState(1_000, "", false);
    const instructors: Collaborator[] = Array.from({ length: 30 }, (_, index) => ({
      id: `page-instructor-${index}`,
      contactId: initial.contacts[0].id,
      displayName: `Istruttore ${String(index).padStart(2, "0")}`,
      joinedAt: 1_000 + index,
      forms: ["form-1"],
      instructorForms: ["form-1"],
      assignment: "instructor",
      rarity: "ultra-rare",
    }));
    render(
      <PeopleView
        state={{
          ...initial,
          collaborators: instructors,
          unlocks: { ...initial.unlocks, collaborators: true },
          collaboratorManagement: {
            ...initial.collaboratorManagement,
            aggregateViewUnlocked: true,
            targets: { ...initial.collaboratorManagement.targets, instructor: 30 },
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Centro didattico" }));
    const dialog = screen.getByRole("dialog", { name: "Istruttori" });
    const rows = () => within(dialog).getAllByRole("button", { name: /Apri dettagli di/ });
    expect(rows()).toHaveLength(8);
    expect(within(dialog).getByText("Pagina 1 di 4")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Successiva" }));
    expect(within(dialog).getByText("Pagina 2 di 4")).toBeInTheDocument();
    fireEvent.change(within(dialog).getByRole("searchbox", { name: "Filtra istruttori per nome o email" }), {
      target: { value: "Istruttore 0" },
    });
    // A new search starts again from the first page.
    expect(within(dialog).getByText("Pagina 1 di 2")).toBeInTheDocument();
    expect(rows()).toHaveLength(8);
  });

  it.each([undefined, "gym"] as const)("offers automatic assignment only with the Consiglio delle Onde (4.7) · %s", (page) => {
    const initial = createInitialState(1_000, "", false);
    const member: Collaborator = {
      id: "auto-collaborator",
      contactId: initial.contacts[0].id,
      displayName: "Collaboratore Auto",
      joinedAt: 1_000,
      forms: [],
      instructorForms: [],
      assignment: "writing",
      rarity: "ultra-rare",
    };
    const onToggle = vi.fn();
    const onChangeShare = vi.fn();
    const state = {
      ...initial,
      collaborators: [member],
      unlocks: { ...initial.unlocks, collaborators: true },
      collaboratorManagement: { ...initial.collaboratorManagement, aggregateViewUnlocked: true },
    };
    const noCouncil = render(
      <PeopleView
        page={page}
        state={{ ...state, collaboratorManagement: initial.collaboratorManagement }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
        onToggleAutomaticAssignment={onToggle}
        onChangeAutomaticShare={onChangeShare}
      />,
    );
    expect(screen.queryByRole("checkbox", { name: "Assegnazione automatica" })).toBeNull();
    expect(noCouncil.container.querySelector("[data-assignment-panel]")).toBeNull();
    noCouncil.unmount();
    const { rerender } = render(
      <PeopleView
        page={page}
        state={state}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
        onToggleAutomaticAssignment={onToggle}
        onChangeAutomaticShare={onChangeShare}
      />,
    );
    const toggle = screen.getByRole("checkbox", { name: "Assegnazione automatica" });
    expect(toggle).not.toBeChecked();
    expect(toggle.closest(".people-section")).toHaveAttribute("data-assignment-panel");
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledWith(true);

    rerender(
      <PeopleView
        page={page}
        state={{
          ...state,
          collaboratorManagement: {
            ...state.collaboratorManagement,
            automaticShares: { writing: 100, events: 0, equipment: 0, instructor: 0 },
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
        onToggleAutomaticAssignment={onToggle}
        onChangeAutomaticShare={onChangeShare}
      />,
    );
    const edit = screen.queryByRole("button", { name: "Livelli" });
    if (page === "gym") expect(edit).toBeNull();
    else expect(edit).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Impegno di Eventi: 0 su 5/ }));
    expect(onChangeShare).not.toHaveBeenCalled();
    expect(onToggle).toHaveBeenCalledTimes(1);
    const dialog = screen.getByRole("dialog", { name: "Livelli dei settori" });
    expect(within(dialog).getByRole("radio", { name: "Eventi: livello 0" })).toHaveFocus();
    expect(within(dialog).getByRole("radio", { name: "Redazione: livello 0" })).toBeDisabled();
    fireEvent.click(within(dialog).getByRole("radio", { name: "Eventi: livello 3" }));
    expect(onChangeShare).toHaveBeenCalledWith("events", 3);
    fireEvent.click(within(dialog).getByRole("radio", { name: "Redazione: livello 4" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Fatto" }));
    expect(dialog).not.toBeInTheDocument();
    expect(onChangeShare).toHaveBeenCalledWith("writing", 4);
  });

  it("marks the complete collaborator section as a tutorial target", () => {
    const initial = createInitialState(1_000);
    const collaborator: Collaborator = {
      id: "tutorial-collaborator",
      contactId: initial.contacts[0].id,
      displayName: "Collaboratore Tutorial",
      joinedAt: 1_000,
      forms: [],
      instructorForms: [],
      assignment: null,
      rarity: "legendary",
    };
    const { container } = render(
      <PeopleView
        state={{
          ...initial,
          collaborators: [collaborator],
          unlocks: { ...initial.unlocks, collaborators: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const tutorialTarget = container.querySelector<HTMLElement>(
      '[data-tutorial-region="collaborator-section"]',
    );
    expect(tutorialTarget).toHaveAttribute("data-tutorial-target", "true");
    expect(tutorialTarget).toContainElement(
      screen.getByRole("region", { name: "Collaboratori delle Onde" }),
    );
  });

  it("replaces the individual list with an operational dashboard after the aggregate unlock", () => {
    const initial = createInitialState(1_000);
    const collaborators = Array.from({ length: 9 }, (_, index) => ({
      id: `aggregate-${index}`,
      contactId: initial.contacts[0].id,
      displayName: `Collaboratore Aggregato ${index}`,
      joinedAt: 1_000 + index,
      forms: [] as FormId[],
      instructorForms: [] as FormId[],
      formBranchPreferences: [],
      assignment: null,
      mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
      rarity: "ultra-rare" as const,
    }));
    const state = {
      ...initial,
      collaborators,
      unlocks: { ...initial.unlocks, collaborators: true },
      collaboratorManagement: {
        ...initial.collaboratorManagement,
        aggregateViewUnlocked: true,
      },
    };
    const onIncrement = vi.fn();
    render(
      <PeopleView
        state={state}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
        onIncrementCollaboratorAssignment={onIncrement}
      />,
    );

    expect(screen.getByText("9/9 liberi")).toBeVisible();
    expect(screen.queryByText("Collaboratori disponibili")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Gestione aggregata dei collaboratori" })).toBeVisible();
    expect(screen.queryByText("Collaboratore Aggregato 0")).not.toBeInTheDocument();
    expect(screen.queryByText(/Preset/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Gestisci (?!Istruttori)/ })).toHaveLength(3);
    screen.getAllByRole("button", { name: /^Gestisci (?!Istruttori)/ }).forEach((button) => {
      expect(button).toBeDisabled();
    });

    fireEvent.click(screen.getByRole("button", { name: "Aumenta collaboratori in Redazione" }));
    expect(onIncrement).toHaveBeenCalledWith("writing");
  });

  it("draws the Onde sector cards as scenes with the work underneath", () => {
    const initial = createInitialState(1_000);
    const worker = (id: string, assignment: "gadget" | "equipment" | "writing"): Collaborator => ({
      id,
      contactId: initial.contacts[0].id,
      displayName: id,
      joinedAt: 1_000,
      forms: [],
      instructorForms: [],
      assignment,
      rarity: "rare",
    });
    render(
      <PeopleView
        state={{
          ...initial,
          collaborators: [worker("onde-gadget", "gadget"), worker("onde-equipment", "equipment"), worker("onde-social", "writing")],
          unlocks: { ...initial.unlocks, collaborators: true, gadget: true, social: true },
          collaboratorManagement: { ...initial.collaboratorManagement, aggregateViewUnlocked: true },
          gadgets: {
            ...initial.gadgets,
            monthlyRevenue: {
              ...initial.gadgets.monthlyRevenue,
              recentIncome: [1000, 0, 2000],
              totals: { ...initial.gadgets.monthlyRevenue.totals, mug: 4_820 },
            },
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const card = (name: string) => within(screen.getByRole("heading", { name }).closest("article")!);
    const gadget = card("Gadget");
    expect(gadget.getByText(/Media 1.000\s*€\/mese/)).toBeVisible();
    expect(gadget.getByText(/Questo mese 4.820\s*€/)).toBeVisible();
    expect(gadget.getByText("+382%")).toBeVisible();
    expect(gadget.getByText(/prodotti attivi/)).toBeVisible();
    expect(gadget.queryByRole("region", { name: "Classifica ricavi Gadget del mese" })).not.toBeInTheDocument();
    expect(card("Attrezzatura").getByText("Usura 0/100")).toBeVisible();
    const equipment = screen.getByRole("heading", { name: "Attrezzatura" }).closest("article")!;
    expect(equipment.querySelectorAll(".school-saber-blade > span")).toHaveLength(4);
    expect(equipment.querySelector(".school-saber-hilt")).toBeNull();
    expect(card("Social").getByText(/follower$/)).toBeVisible();
    expect(card("Social").getByText("Contenuti")).toBeVisible();
    expect(card("Social").getByText("Email")).toBeVisible();
    expect(card("Eventi").getByText(/dai Social$/)).toBeVisible();
    expect(card("Social").queryByText(/dai Social$/)).toBeNull();
    expect(gadget.getByRole("button", { name: "Gestisci Gadget" })).toBeEnabled();
  });

  it("measures Gadget revenue from the midpoint and omits the comparison with zero", () => {
    const initial = createInitialState(1_000);
    const view = (average: number, earned: number) => (
      <CollaboratorSectorView collaboratorsById={new Map()}
        state={{
          ...initial, unlocks: { ...initial.unlocks, gadget: true },
          gadgets: { ...initial.gadgets, monthlyRevenue: {
            ...initial.gadgets.monthlyRevenue, recentIncome: [average],
            totals: { ...initial.gadgets.monthlyRevenue.totals, mug: earned },
          } },
        }}
        onIncrement={() => undefined} onDecrement={() => undefined} onStartTraining={() => undefined} />
    );
    const { container, rerender } = render(view(400, 100));
    const income = container.querySelector(".sector-income")!;
    expect(income).toHaveTextContent("−75%");
    expect(income).toHaveClass("is-below");
    expect(income.querySelector("i")).toHaveStyle({ transform: "scaleX(0.75)" });
    rerender(view(400, 600));
    expect(income).toHaveTextContent("+50%");
    expect(income).not.toHaveClass("is-below");
    rerender(view(0, 100));
    expect(income).toHaveTextContent("—");
    expect(income.querySelector(".has-reference")).toBeNull();
  });

  it("shows the live monthly Gadget market in the aggregate dashboard", () => {
    inOutlook();
    const initial = createInitialState(1_000);
    const gadgetCollaborator: Collaborator = {
      id: "gadget-market-collaborator",
      contactId: initial.contacts[0].id,
      displayName: "Collaboratore Gadget",
      joinedAt: 1_000,
      forms: [],
      instructorForms: [],
      assignment: "gadget",
      rarity: "legendary",
    };
    const monthlyRevenue = {
      ...initial.gadgets.monthlyRevenue,
      totals: { ...initial.gadgets.monthlyRevenue.totals, mug: 4_820 },
    };

    render(
      <PeopleView
        state={{
          ...initial,
          collaborators: [gadgetCollaborator],
          unlocks: {
            ...initial.unlocks,
            collaborators: true,
            gadget: true,
          },
          collaboratorManagement: {
            ...initial.collaboratorManagement,
            aggregateViewUnlocked: true,
            targets: {
              ...initial.collaboratorManagement.targets,
              gadget: 1,
            },
          },
          gadgets: { ...initial.gadgets, monthlyRevenue },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const market = screen.getByRole("region", {
      name: "Classifica ricavi Gadget del mese",
    });
    expect(within(market).getByText("Classifica ricavi")).toBeVisible();
    expect(within(market).getByText("4.820 €")).toBeVisible();
    expect(within(market).getByRole("progressbar", {
      name: "Quota ricavi Tazza",
    })).toHaveValue(100);
    expect(within(market).getByText("In testa")).toBeVisible();
  });

  it("keeps the progress clock fluid for a high-volume teaching dashboard", () => {
    const initial = createInitialState(1_000);
    const instructor: Collaborator = {
      id: "scale-instructor",
      contactId: "scale-instructor-contact",
      displayName: "Istruttore Scalabile",
      joinedAt: 1_000,
      forms: ["form-1"],
      instructorForms: ["form-1"],
      assignment: "instructor",
      rarity: "ultra-rare",
    };
    const contacts = Array.from({ length: 100 }, (_, index) => ({
      ...initial.contacts[index % initial.contacts.length],
      id: `scale-student-${index}`,
      email: `scale-student-${index}@example.invalid`,
      status: "enrolled" as const,
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 101_000,
        status: "running" as const,
        instructorId: instructor.id,
      },
    }));
    const intervalSpy = vi.spyOn(window, "setInterval");

    render(
      <PeopleView
        state={{
          ...initial,
          contacts,
          collaborators: [instructor],
          school: { ...initial.school, activeMembers: contacts.length },
          unlocks: { ...initial.unlocks, collaborators: true, forms: true },
          collaboratorManagement: {
            ...initial.collaboratorManagement,
            aggregateViewUnlocked: true,
            targets: {
              ...initial.collaboratorManagement.targets,
              instructor: 1,
            },
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    // K2: the hundred courses are one azzurro quadrant, with the count in its gap.
    expect(screen.getByTitle(/^Forma 1 · 1 Istruttore · 100 allievi al /)
      .querySelector(".form-cover-students")).toHaveTextContent("100");
    expect(intervalSpy.mock.calls.some(
      ([, intervalMs]) => intervalMs === GAME_CONFIG.progressUpdateIntervalMs,
    )).toBe(true);
    expect(intervalSpy.mock.calls.some(
      ([, intervalMs]) => intervalMs === GAME_CONFIG.gameTickMs,
    )).toBe(false);
  });

  it("draws every Allievi course as a quadrant and athletic preparation in its own row", () => {
    const initial = createInitialState(1_000);
    const courseIds: FormId[] = [
      "form-1",
      "form-2",
      "form-3-long",
      "form-4-long",
      "form-3-staff",
      "form-4-staff",
      "form-3-double",
    ];
    const instructors: Collaborator[] = courseIds.map((formId, index) => ({
      id: `overflow-instructor-${index}`,
      contactId: `overflow-instructor-contact-${index}`,
      displayName: `Istruttore Overflow ${index}`,
      joinedAt: 1_000 + index,
      forms: [formId],
      instructorForms: [formId],
      technicianForms: index === 0 ? ["form-1"] : [],
      formBranchPreferences: [],
      assignment: "instructor",
      mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
      rarity: "ultra-rare",
    }));
    const contacts = courseIds.map((formId, index) => ({
      ...initial.contacts[index % initial.contacts.length],
      id: `overflow-student-${index}`,
      firstName: "Allievo",
      lastName: `${index + 1}`,
      email: `overflow-student-${index}@example.invalid`,
      status: "enrolled" as const,
      // Someone the free Istruttore can prepare (15/10/2026: Preparazione needs a target).
      lastAgonistCourseYear: getFormTrainingYear(1),
      training: {
        formId,
        startedAt: 1_000,
        completesAt: 101_000,
        status: "running" as const,
        instructorId: instructors[index].id,
      },
    }));
    const idleInstructor: Collaborator = {
      ...instructors[0],
      id: "overflow-idle-instructor",
      contactId: "overflow-idle-instructor-contact",
      displayName: "Istruttore libero",
      technicianForms: [],
    };
    const renderView = (withActivePreparation: boolean) => (
      <GameTimeProvider getNow={() => 51_000} isPaused={false}>
        <PeopleView
          state={{
            ...initial,
            contacts,
            collaborators: withActivePreparation
              ? [...instructors, idleInstructor]
              : instructors,
            school: { ...initial.school, activeMembers: contacts.length, currentMonth: 1 },
            upgrades: { ...initial.upgrades, "agonist-course-intensity": 5 },
            unlocks: { ...initial.unlocks, collaborators: true, forms: true },
            collaboratorManagement: {
              ...initial.collaboratorManagement,
              aggregateViewUnlocked: true,
              targets: {
                ...initial.collaboratorManagement.targets,
                instructor: instructors.length,
              },
            },
          }}
          onAssign={() => undefined}
          onStartTraining={() => undefined}
        />
      </GameTimeProvider>
    );
    const view = render(renderView(false));

    expect(document.querySelectorAll(".form-cover-students")).toHaveLength(courseIds.length);
    expect(screen.getByTitle(/^Forma 4 Spada Lunga · .* · 1 allievo al 50%$/)).toBeVisible();
    expect(document.querySelector(".course-ring.is-instructorCourse")).not.toBeInTheDocument();

    view.rerender(renderView(true));

    expect(screen.getByRole("progressbar", {
      name: "Preparazione atletica continuativa",
    })).toHaveClass("is-indeterminate");
  });

  it("keeps the maintenance timer off while the workshop staff is idle", () => {
    // In jsdom requestAnimationFrame usa setInterval. Isoliamo il disegno dal timer di gioco.
    vi.spyOn(window, "requestAnimationFrame").mockReturnValue(1);
    const initial = createInitialState(1_000);
    const collaborator: Collaborator = {
      id: "idle-equipment-collaborator",
      contactId: initial.contacts[0].id,
      displayName: "Collaboratore Attrezzatura",
      joinedAt: 1_000,
      forms: [],
      instructorForms: [],
      formBranchPreferences: [],
      assignment: "equipment",
      mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
      rarity: "ultra-rare",
    };
    const intervalSpy = vi.spyOn(window, "setInterval");

    render(
      <PeopleView
        state={{
          ...initial,
          collaborators: [collaborator],
          unlocks: { ...initial.unlocks, collaborators: true },
          collaboratorManagement: {
            ...initial.collaboratorManagement,
            aggregateViewUnlocked: true,
            targets: {
              ...initial.collaboratorManagement.targets,
              equipment: 1,
            },
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    expect(document.querySelector(".workshop-scene")).toHaveAttribute("data-task", "order");
    expect(document.querySelector(".workshop-scene .athlete-at-desk")).toBeTruthy();
    expect(intervalSpy).not.toHaveBeenCalled();
  });

  it("enables sector management only when the sector has assigned collaborators", () => {
    const initial = createInitialState(1_000);
    const collaborators = Array.from({ length: 9 }, (_, index) => ({
      id: `aggregate-${index}`,
      contactId: initial.contacts[0].id,
      displayName: `Collaboratore Aggregato ${index}`,
      joinedAt: 1_000 + index,
      forms: [] as FormId[],
      instructorForms: [] as FormId[],
      formBranchPreferences: [],
      assignment: index === 0 ? "writing" as const : null,
      mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
      rarity: "ultra-rare" as const,
    }));
    const state = {
      ...initial,
      collaborators,
      unlocks: { ...initial.unlocks, collaborators: true },
      collaboratorManagement: {
        ...initial.collaboratorManagement,
        aggregateViewUnlocked: true,
        targets: {
          ...initial.collaboratorManagement.targets,
          writing: 1,
        },
      },
    };

    render(
      <PeopleView
        state={state}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
        onIncrementCollaboratorAssignment={() => undefined}
      />,
    );

    const writingCard = screen.getByRole("heading", { name: "Redazione" }).closest("article");
    expect(writingCard).not.toBeNull();
    expect(writingCard).not.toHaveClass("is-empty");
    expect(within(writingCard as HTMLElement).getByRole("button", { name: /^Gestisci / })).toBeEnabled();

    const eventsCard = screen.getByRole("heading", { name: "Eventi" }).closest("article");
    expect(eventsCard).not.toBeNull();
    expect(eventsCard).toHaveClass("is-empty");
    expect(within(eventsCard as HTMLElement).getByRole("button", { name: /^Gestisci / })).toBeDisabled();
  });

  it("sorts every collaborator column in sector management and the teaching center", () => {
    const initial = createInitialState(1_000);
    const collaborators: Collaborator[] = [
      {
        id: "sector-alpha",
        contactId: initial.contacts[0].id,
        displayName: "Alpha Redazione",
        joinedAt: 1_000,
        forms: ["form-1", "course-y"],
        instructorForms: [],
        assignment: "writing",
        mastery: { writing: 100, events: 0, equipment: 0, instructor: 0 },
        rarity: "ultra-rare",
      },
      {
        id: "sector-zeta",
        contactId: initial.contacts[0].id,
        displayName: "Zeta Redazione",
        joinedAt: 1_001,
        forms: ["form-1"],
        instructorForms: [],
        assignment: "writing",
        mastery: { writing: 100, events: 0, equipment: 0, instructor: 0 },
        rarity: "legendary",
      },
      {
        id: "instructor-delta",
        contactId: initial.contacts[0].id,
        displayName: "Delta Istruttore",
        joinedAt: 1_002,
        forms: ["form-1", "course-y"],
        instructorForms: ["form-1"],
        assignment: "instructor",
        mastery: { writing: 0, events: 0, equipment: 0, instructor: 200 },
        rarity: "ultra-rare",
      },
      {
        id: "instructor-beta",
        contactId: initial.contacts[0].id,
        displayName: "Beta Istruttore",
        joinedAt: 1_003,
        forms: ["form-1"],
        instructorForms: ["form-1"],
        assignment: "instructor",
        mastery: { writing: 0, events: 0, equipment: 0, instructor: 20 },
        rarity: "rare",
      },
    ];
    render(
      <PeopleView
        state={{
          ...initial,
          collaborators,
          unlocks: { ...initial.unlocks, collaborators: true },
          collaboratorManagement: {
            ...initial.collaboratorManagement,
            aggregateViewUnlocked: true,
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const writingCard = screen.getByRole("heading", { name: "Redazione" }).closest("article");
    fireEvent.click(within(writingCard as HTMLElement).getByRole("button", { name: /^Gestisci / }));
    const writingDialog = screen.getByRole("dialog", { name: "Redazione" });
    expect(within(writingDialog).getAllByRole("button", { name: /Apri dettagli di/ })
      .map((button) => button.getAttribute("aria-label")))
      .toEqual(["Apri dettagli di Zeta Redazione", "Apri dettagli di Alpha Redazione"]);
    const writingSortLabels = ["Collaboratore", "Maestria", "Attività", "Arena", "Stile", "Forme"];
    writingSortLabels.forEach((label) => {
      const button = within(writingDialog).getByRole("button", {
        name: `Ordina collaboratori per ${label}`,
      });
      fireEvent.click(button);
      expect(button.closest('[role="columnheader"]')).toHaveAttribute("aria-sort", "ascending");
    });
    const masterySort = within(writingDialog).getByRole("button", {
      name: "Ordina collaboratori per Maestria",
    });
    fireEvent.click(masterySort);
    expect(within(writingDialog).getAllByRole("button", { name: /Apri dettagli di/ })
      .map((button) => button.getAttribute("aria-label")))
      .toEqual(["Apri dettagli di Zeta Redazione", "Apri dettagli di Alpha Redazione"]);
    const nameSort = within(writingDialog).getByRole("button", {
      name: "Ordina collaboratori per Collaboratore",
    });
    fireEvent.click(nameSort);
    expect(within(writingDialog).getAllByRole("button", { name: /Apri dettagli di/ })
      .map((button) => button.getAttribute("aria-label")))
      .toEqual(["Apri dettagli di Alpha Redazione", "Apri dettagli di Zeta Redazione"]);
    fireEvent.click(nameSort);
    expect(within(writingDialog).getAllByRole("button", { name: /Apri dettagli di/ })
      .map((button) => button.getAttribute("aria-label")))
      .toEqual(["Apri dettagli di Zeta Redazione", "Apri dettagli di Alpha Redazione"]);
    const writingSortSelect = within(writingDialog).getByRole("combobox", { name: "Ordina redazione" });
    expect(writingSortSelect).toHaveValue("name");
    fireEvent.change(writingSortSelect, { target: { value: "" } });
    expect(nameSort.closest('[role="columnheader"]')).toHaveAttribute("aria-sort", "none");
    expect(within(writingDialog).getAllByRole("button", { name: /Apri dettagli di/ })
      .map((button) => button.getAttribute("aria-label")))
      .toEqual(["Apri dettagli di Zeta Redazione", "Apri dettagli di Alpha Redazione"]);

    fireEvent.click(within(writingDialog).getByRole("button", { name: "Chiudi pannello Redazione" }));
    fireEvent.click(screen.getByRole("button", { name: "Centro didattico" }));
    const instructorDialog = screen.getByRole("dialog", { name: "Istruttori" });
    const trainingSort = within(instructorDialog).getByRole("button", {
      name: "Ordina collaboratori per Formazione Istruttore",
    });
    fireEvent.click(trainingSort);
    expect(trainingSort.closest('[role="columnheader"]')).toHaveAttribute("aria-sort", "ascending");
    expect(within(instructorDialog).queryByRole("button", {
      name: "Ordina collaboratori per Formazione Tecnici",
    })).not.toBeInTheDocument();
    fireEvent.click(within(instructorDialog).getByRole("button", { name: /^Filtri/ }));
    expect(within(instructorDialog).queryByRole("button", {
      name: "Corso Tecnico prenotato",
    })).not.toBeInTheDocument();

    const firstInstructorIdentity = within(instructorDialog)
      .getAllByRole("button", { name: /Apri dettagli di/ })[0]
      .closest(".sector-roster-row")
      ?.querySelector(".sector-roster-identity");
    expect(firstInstructorIdentity).not.toBeNull();
    expect(firstInstructorIdentity?.querySelector(".person-avatar .athlete-portrait")).toBeInTheDocument();
    expect(within(firstInstructorIdentity as HTMLElement).getByLabelText(/Forme conosciute:/)).toBeVisible();
    expect(within(firstInstructorIdentity as HTMLElement).getByLabelText("Valori Arena e Stile")).toBeVisible();

    fireEvent.click(within(instructorDialog).getByRole("button", { name: "Raro" }));
    expect(within(instructorDialog).getAllByRole("button", { name: /Apri dettagli di/ })
      .map((button) => button.getAttribute("aria-label")))
      .toEqual(["Apri dettagli di Beta Istruttore"]);
    fireEvent.click(within(instructorDialog).getByRole("button", { name: "Azzera filtri" }));
    fireEvent.change(within(instructorDialog).getByRole("searchbox", {
      name: "Filtra istruttori per nome o email",
    }), { target: { value: "Delta" } });
    expect(within(instructorDialog).getAllByRole("button", { name: /Apri dettagli di/ }))
      .toHaveLength(1);
    fireEvent.click(within(instructorDialog).getByRole("button", { name: "Azzera filtri" }));

    const mobileSort = within(instructorDialog).getByRole("combobox", { name: "Ordina istruttori" });
    fireEvent.change(mobileSort, { target: { value: "mastery" } });
    expect(within(instructorDialog).getAllByRole("button", { name: /Apri dettagli di/ })
      .map((button) => button.getAttribute("aria-label")))
      .toEqual(["Apri dettagli di Beta Istruttore", "Apri dettagli di Delta Istruttore"]);
  });

  it("includes Secret Legendaries in the base Legendary instructor filter", () => {
    const initial = createInitialState(1_000);
    const regularLegendary = {
      ...initial.contacts[0],
      id: "teaching-regular-legendary",
      firstName: "Andrea",
      lastName: "Simonazzi",
      status: "enrolled" as const,
      rarity: "legendary" as const,
      specialProfileId: "andrea-simonazzi" as const,
      secretLegendaryId: undefined,
    };
    const secretLegendary = {
      ...initial.contacts[1],
      id: "teaching-secret-legendary",
      firstName: "Enrico",
      lastName: "Giovanetti",
      status: "enrolled" as const,
      rarity: "legendary" as const,
      specialProfileId: "enrico-giovanetti" as const,
      secretLegendaryId: "enrico-giovanetti" as const,
    };
    const collaborators: Collaborator[] = [
      {
        id: "teaching-regular-collaborator",
        contactId: regularLegendary.id,
        displayName: "Andrea Simonazzi",
        joinedAt: 1_000,
        forms: [],
        instructorForms: [],
        assignment: "instructor",
        rarity: "legendary",
        specialProfileId: "andrea-simonazzi",
      },
      {
        id: "teaching-secret-collaborator",
        contactId: secretLegendary.id,
        displayName: "Enrico Giovanetti",
        joinedAt: 1_001,
        forms: [],
        instructorForms: [],
        assignment: "instructor",
        rarity: "legendary",
        specialProfileId: "enrico-giovanetti",
      },
    ];

    render(
      <PeopleView
        state={{
          ...initial,
          contacts: [regularLegendary, secretLegendary],
          collaborators,
          school: { ...initial.school, activeMembers: 2 },
          unlocks: { ...initial.unlocks, collaborators: true },
          collaboratorManagement: {
            ...initial.collaboratorManagement,
            aggregateViewUnlocked: true,
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Centro didattico" }));
    const instructorDialog = screen.getByRole("dialog", { name: "Istruttori" });
    fireEvent.click(within(instructorDialog).getByRole("button", { name: /^Filtri/ }));
    const legendaryChip = within(instructorDialog).getByRole("button", { name: "Leggendario" });

    fireEvent.click(legendaryChip);
    expect(within(instructorDialog).getAllByRole("button", { name: /Apri dettagli di/ }))
      .toHaveLength(2);
    expect(within(instructorDialog).getByRole("button", {
      name: "Apri dettagli di Enrico Giovanetti",
    })).toBeVisible();

    fireEvent.click(legendaryChip);
    fireEvent.click(within(instructorDialog).getByRole("button", { name: "Leggendario Segreto" }));
    expect(within(instructorDialog).getAllByRole("button", { name: /Apri dettagli di/ }))
      .toHaveLength(1);
    expect(within(instructorDialog).getByRole("button", {
      name: "Apri dettagli di Enrico Giovanetti",
    })).toBeVisible();
  });

  it("shows continuous athletic preparation and a stable instructor-course counter", () => {
    const initial = createInitialState(1_000);
    const collaborators = Array.from({ length: 9 }, (_, index) => ({
      id: `aggregate-instructor-${index}`,
      contactId: initial.contacts[0].id,
      displayName: index === 0 ? "Istruttore Operativo" : `Collaboratore ${index}`,
      joinedAt: 1_000 + index,
      forms: index === 0 ? ["form-1", "course-x"] as FormId[] : [] as FormId[],
      instructorForms: index === 0 ? ["form-1"] as FormId[] : [] as FormId[],
      formBranchPreferences: [],
      assignment: index === 0 ? "instructor" as const : null,
      mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
      rarity: "ultra-rare" as const,
    }));

    const state = {
      ...initial,
      school: { ...initial.school, euros: 1_000 },
      contacts: initial.contacts.map((contact, index) =>
        index === 0
          ? { ...contact, status: "enrolled" as const, lastAgonistCourseYear: getFormTrainingYear(initial.school.currentMonth) }
          : contact,
      ),
      collaborators,
      upgrades: {
        ...initial.upgrades,
        "agonist-course-intensity": 5,
        "project-x": 1,
      },
      unlocks: { ...initial.unlocks, collaborators: true, forms: true },
      automation: { ...initial.automation, lessonBuffer: 0.58 },
      collaboratorManagement: {
        ...initial.collaboratorManagement,
        aggregateViewUnlocked: true,
        targets: {
          ...initial.collaboratorManagement.targets,
          instructor: 1,
        },
      },
    };
    const renderView = (isPaused: boolean) => (
      <GameTimeProvider getNow={() => 1_000} isPaused={isPaused}>
        <PeopleView
          state={state}
          onAssign={() => undefined}
          onStartTraining={() => undefined}
        />
      </GameTimeProvider>
    );
    const view = render(renderView(false));

    // Disposizione G (13/10): under the first stretch of the Forms map.
    expect(screen.getByText("Preparazione atletica").closest(".form-path-trunk-slot.is-below")).toBeVisible();
    const preparationBar = screen.getByRole("progressbar", {
      name: "Preparazione atletica continuativa",
    });
    expect(preparationBar).toHaveClass("is-indeterminate");
    expect(preparationBar).not.toHaveClass("is-paused");

    view.rerender(renderView(true));
    expect(screen.getByRole("progressbar", {
      name: "Preparazione atletica continuativa",
    })).toHaveClass("is-indeterminate", "is-paused");
    expect(screen.getByRole("progressbar", {
      name: "Preparazione atletica continuativa",
    })).toHaveAttribute("aria-valuetext", "Attività in pausa");
    const courseAction = screen.getByRole("button", { name: "Centro didattico" });
    expect(courseAction).toBeVisible();
    fireEvent.click(courseAction);
    expect(screen.getByRole("dialog", { name: "Istruttori" })).toBeVisible();
  });

  it("shows athletic preparation as active work in the individual collaborator list", () => {
    const initial = createInitialState(1_000);
    const instructor: Collaborator = {
      id: "individual-preparation-instructor",
      contactId: initial.contacts[1].id,
      displayName: "Istruttore Preparatore",
      joinedAt: 1_000,
      forms: ["form-1"],
      instructorForms: ["form-1"],
      assignment: "instructor",
      rarity: "ultra-rare",
    };
    const state = {
      ...initial,
      school: { ...initial.school, activeMembers: 1, currentMonth: 1 },
      contacts: initial.contacts.map((contact, index) =>
        index === 0
          ? { ...contact, status: "enrolled" as const, lastAgonistCourseYear: getFormTrainingYear(1) }
          : contact
      ),
      collaborators: [instructor],
      upgrades: { ...initial.upgrades, "agonist-course-intensity": 5 },
      unlocks: { ...initial.unlocks, collaborators: true },
    };

    render(
      <GameTimeProvider getNow={() => 1_000} isPaused={false}>
        <PeopleView
          state={state}
          onAssign={() => undefined}
          onStartTraining={() => undefined}
        />
      </GameTimeProvider>,
    );

    const row = screen.getByText("Istruttore Preparatore").closest("article");
    expect(row).not.toBeNull();
    expect(within(row!).getByText("Preparazione atletica")).toBeVisible();
    expect(within(row!).queryByText("In attesa di un allievo")).not.toBeInTheDocument();
    expect(within(row!).getByRole("progressbar", {
      name: "Preparazione atletica di Istruttore Preparatore",
    })).toHaveClass("is-indeterminate");

  });

  it("draws active Instructor and Technician courses as their own quadrants", () => {
    const initial = createInitialState(1_000);
    const technician = {
      id: "aggregate-technician",
      contactId: "technician-contact",
      displayName: "Tecnico Glicine",
      joinedAt: 1_000,
      forms: ["form-1"] as FormId[],
      instructorForms: ["form-1"] as FormId[],
      technicianForms: ["form-1"] as FormId[],
      formBranchPreferences: [],
      assignment: "instructor" as const,
      mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
      rarity: "ultra-rare" as const,
    };
    const trainee = {
      ...technician,
      id: "aggregate-trainee",
      contactId: "trainee-contact",
      displayName: "Aspirante Istruttore",
      joinedAt: 2_000,
      instructorForms: [] as FormId[],
      technicianForms: [] as FormId[],
      instructorCourse: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 11_000,
        status: "running" as const,
        technicianId: technician.id,
        trainingTrack: "instructor" as const,
        trainingPhase: "instructor" as const,
      },
    };
    const otherCollaborators = Array.from({ length: 7 }, (_, index) => ({
      ...technician,
      id: `aggregate-other-${index}`,
      contactId: `aggregate-other-contact-${index}`,
      displayName: `Altro ${index}`,
      joinedAt: 3_000 + index,
      forms: [] as FormId[],
      instructorForms: [] as FormId[],
      technicianForms: [] as FormId[],
      assignment: null,
    }));

    const technicianTrainee = {
      ...technician,
      id: "aggregate-technician-trainee",
      contactId: "technician-trainee-contact",
      displayName: "Aspirante Tecnico",
      joinedAt: 2_500,
      technicianForms: [] as FormId[],
      technicianCourse: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 21_000,
        status: "running" as const,
        trainingTrack: "technician" as const,
        trainingPhase: "technician" as const,
      },
    };
    const state = {
      ...initial,
      collaborators: [technician, trainee, technicianTrainee, ...otherCollaborators],
      unlocks: { ...initial.unlocks, collaborators: true, forms: true },
      collaboratorManagement: {
        ...initial.collaboratorManagement,
        aggregateViewUnlocked: true,
        targets: {
          ...initial.collaboratorManagement.targets,
          instructor: 3,
        },
      },
    };
    const renderView = (collaborators: Collaborator[]) => (
      <GameTimeProvider getNow={() => 6_000} isPaused>
        <PeopleView
          state={{ ...state, collaborators }}
          onAssign={() => undefined}
          onStartTraining={() => undefined}
        />
      </GameTimeProvider>
    );
    const view = render(renderView(state.collaborators));

    // C5: chi ha l'attestato in pieno, chi sta studiando come «+1».
    const formOneCoverage = screen.getByTitle(
      "Forma 1 · 2 Istruttori (+1 in corso) · 1 Tecnico (+1 in corso) · Corso Istruttori 50% · Corso Tecnici 25%",
    );
    expect(formOneCoverage.querySelector(".form-cover-numbers .is-instructor")).toHaveTextContent("2+1");
    expect(formOneCoverage.querySelector(".form-cover-numbers .is-technician")).toHaveTextContent("1+1");
    expect(formOneCoverage.querySelector(".course-ring.is-instructorCourse")).toBeInTheDocument();
    expect(formOneCoverage.querySelector(".course-ring.is-technicianCourse")).toBeInTheDocument();
    expect(formOneCoverage.querySelector(".course-ring.is-students")).not.toBeInTheDocument();
    expect(screen.queryByText(
      /esame (fallito|non superato)|probabilità dell'esame|rischio dell'esame/i,
    )).not.toBeInTheDocument();

    view.rerender(renderView([
      technician,
      {
        ...trainee,
        instructorForms: ["form-1"],
        instructorCourse: undefined,
      },
      { ...technicianTrainee, technicianCourse: undefined },
      ...otherCollaborators,
    ]));

    expect(document.querySelector(".course-rings")).not.toBeInTheDocument();
  });

  it("allows booking an eligible Technician course from the Instructor card", () => {
    const initial = createInitialState(1_000);
    const collaborator = {
      id: "sis-ui-candidate",
      contactId: initial.contacts[0].id,
      displayName: "Candidata SIS",
      joinedAt: 1_000,
      forms: ["form-1"] as FormId[],
      instructorForms: ["form-1"] as FormId[],
      technicianForms: [] as FormId[],
      formBranchPreferences: [],
      assignment: "instructor" as const,
      mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
      rarity: "ultra-rare" as const,
    };
    const onBookTechnicianCourse = vi.fn();

    const renderView = (sisUnlocked: boolean, candidate: Collaborator = collaborator) => (
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, euros: 1_000 },
          collaborators: [candidate],
          unlocks: { ...initial.unlocks, collaborators: true, forms: true },
          upgrades: {
            ...initial.upgrades,
            "sis-accreditation": sisUnlocked ? 1 : 0,
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
        onBookTechnicianCourse={onBookTechnicianCourse}
      />
    );

    const view = render(renderView(false));
    expect(screen.queryByText("Corso Tecnici")).not.toBeInTheDocument();
    expect(document.querySelector(".technician-course-control")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Prenota SIS/ })).not.toBeInTheDocument();

    view.unmount();
    const unlockedView = render(renderView(true));
    // C2: the two courses sit behind tabs, the Corso Istruttori first.
    const technicianTab = screen.getByRole("tab", { name: "Tecnici SIS" });
    expect(screen.getByRole("tab", { name: "Istruttori" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /Prenota SIS/ })).not.toBeInTheDocument();
    expect(document.querySelector(".collaborator-technician-training")).not.toBeInTheDocument();

    fireEvent.click(technicianTab);
    expect(technicianTab).toHaveAttribute("aria-selected", "true");

    fireEvent.click(screen.getByRole("button", { name: /Prenota SIS/ }));
    expect(onBookTechnicianCourse).toHaveBeenCalledWith(collaborator.id, "form-1");

    unlockedView.rerender(renderView(true, {
      ...collaborator,
      technicianCourseReservation: {
        formId: "form-1",
        bookedAt: 2_000,
        eligibleMonth: 7,
      },
    }));
    const reservationCard = screen.getByLabelText(/Corso Tecnico SIS prenotato: Forma 1/);
    expect(reservationCard).toHaveClass("technician-course-reservation");
    expect(within(reservationCard).getByText("SIS")).toBeVisible();
    expect(within(reservationCard).getByText(/Prenotato .* Luglio, anno 1/)).toBeVisible();
  });

  it("shows a running SIS course in the technician tab and the member's next step", () => {
    const initial = createInitialState(1_000);
    const member = { ...initial.contacts[0], status: "enrolled" as const };
    const teacher: Collaborator = {
      id: "instructor-sis",
      contactId: member.id,
      displayName: `${member.firstName} ${member.lastName}`,
      joinedAt: 1_000,
      forms: ["form-1"],
      instructorForms: ["form-1"],
      assignment: "instructor",
      rarity: member.rarity,
      technicianCourse: { formId: "form-1", trainingPhase: "technician", startedAt: 1_000, completesAt: 21_000 },
    };
    render(
      <GameTimeProvider getNow={() => 6_000} isPaused>
        <PeopleView
          state={{
            ...initial,
            contacts: [member],
            collaborators: [teacher],
            school: { ...initial.school, activeMembers: 1 },
            unlocks: { ...initial.unlocks, collaborators: true, forms: true },
            upgrades: { ...initial.upgrades, "sis-accreditation": 1 },
          }}
          onAssign={vi.fn()}
          onStartTraining={vi.fn()}
        />
      </GameTimeProvider>,
    );
    expect(screen.getByRole("tab", { name: "Tecnici SIS" })).toHaveAttribute("aria-selected", "true");
    for (const list of ["Collaboratori delle Onde", "Iscritti"]) {
      const region = within(screen.getByRole("region", { name: list }));
      expect(region.getByText("Corso Tecnico SIS")).toBeVisible();
      expect(region.getByRole("progressbar", { name: `Formazione di ${teacher.displayName}` }))
        .toHaveAttribute("aria-valuenow", "25");
    }
  });

  it("separates Instructor and Technician training after the SIS unlock", () => {
    const initial = createInitialState(1_000);
    const instructor: Collaborator = {
      id: "teaching-center-sis-candidate",
      contactId: initial.contacts[0].id,
      displayName: "Candidata Centro SIS",
      joinedAt: 1_000,
      forms: ["form-1"],
      instructorForms: ["form-1"],
      technicianForms: [],
      formBranchPreferences: [],
      assignment: "instructor",
      mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
      rarity: "ultra-rare",
    };

    render(
      <PeopleView
        state={{
          ...initial,
          collaborators: [instructor],
          unlocks: { ...initial.unlocks, collaborators: true, forms: true },
          upgrades: { ...initial.upgrades, "sis-accreditation": 1 },
          collaboratorManagement: {
            ...initial.collaboratorManagement,
            aggregateViewUnlocked: true,
            targets: {
              ...initial.collaboratorManagement.targets,
              instructor: 1,
            },
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
        onBookTechnicianCourse={() => undefined}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Centro didattico" }));
    const teachingCenter = screen.getByRole("dialog", { name: "Istruttori" });
    expect(within(teachingCenter).getByRole("button", {
      name: "Ordina collaboratori per Formazione Istruttore",
    })).toBeVisible();
    expect(within(teachingCenter).getByRole("button", {
      name: "Ordina collaboratori per Formazione Tecnici",
    })).toBeVisible();
    const technicianTraining = within(teachingCenter).getByLabelText("Formazione Tecnici");
    expect(within(technicianTraining).queryByRole("button", { name: /Corso Tecnici/ }))
      .not.toBeInTheDocument();
    expect(within(technicianTraining).queryByText("Corso Tecnici")).not.toBeInTheDocument();
    expect(technicianTraining.querySelector(".technician-course-control"))
      .toHaveClass("is-inline", "is-expanded");
    expect(within(technicianTraining).getByRole("button", { name: /Prenota SIS|Servono/ }))
      .toBeVisible();
  });

  it.each([7, 8])(
    "shows the slower summer athletic preparation in aggregate month %i",
    (currentMonth) => {
      const initial = createInitialState(1_000);
      const instructor = {
        id: "summer-instructor",
        contactId: initial.contacts[0].id,
        displayName: "Istruttore Estivo",
        joinedAt: 1_000,
        forms: [] as FormId[],
        instructorForms: [] as FormId[],
        formBranchPreferences: [],
        assignment: "instructor" as const,
        mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
        rarity: "ultra-rare" as const,
      };

      render(
        <PeopleView
          state={{
            ...initial,
            school: { ...initial.school, currentMonth, activeMembers: 1 },
            // Someone to prepare: in summer the free instructors keep working.
            contacts: initial.contacts.map((contact, index) =>
              index === 1
                ? { ...contact, status: "enrolled" as const, lastAgonistCourseYear: getFormTrainingYear(currentMonth) }
                : contact),
            collaborators: [instructor],
            upgrades: { ...initial.upgrades, "agonist-course-intensity": 5 },
            unlocks: { ...initial.unlocks, collaborators: true },
            collaboratorManagement: {
              ...initial.collaboratorManagement,
              aggregateViewUnlocked: true,
              // One instructor wanted, so ours is not being released.
              targets: { ...initial.collaboratorManagement.targets, instructor: 1 },
            },
          }}
          onAssign={() => undefined}
          onStartTraining={() => undefined}
        />,
      );

      // July and August: one improvement every 5 minutes instead of 2 (06/10).
      expect(screen.getByText("Ritmo estivo · 1 Istruttore")).toBeVisible();
      const preparationBar = screen.getByRole("progressbar", {
        name: "Preparazione atletica estiva",
      });
      expect(preparationBar).not.toHaveClass("is-inactive");
      expect(preparationBar).toHaveAttribute("aria-valuetext", "Ritmo estivo, più lento");
    },
  );

  it("stops and mutes athletic preparation while every instructor is teaching", () => {
    const initial = createInitialState(1_000);
    const instructor = {
      id: "busy-instructor",
      contactId: initial.contacts[0].id,
      displayName: "Istruttore Impegnato",
      joinedAt: 1_000,
      forms: ["form-1"] as FormId[],
      instructorForms: ["form-1"] as FormId[],
      formBranchPreferences: [],
      assignment: "instructor" as const,
      mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
      rarity: "ultra-rare" as const,
    };
    const student = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 31_000,
        instructorId: instructor.id,
      },
    };

    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1, currentMonth: 1 },
          contacts: initial.contacts.map((contact) =>
            contact.id === student.id ? student : contact,
          ),
          collaborators: [instructor],
          upgrades: { ...initial.upgrades, "agonist-course-intensity": 5 },
          unlocks: { ...initial.unlocks, collaborators: true },
          collaboratorManagement: {
            ...initial.collaboratorManagement,
            aggregateViewUnlocked: true,
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    expect(screen.getByText("In attesa di Istruttori liberi")).toBeVisible();
    const preparationBar = screen.getByRole("progressbar", {
      name: "Preparazione atletica in attesa",
    });
    expect(preparationBar).toHaveClass("is-inactive");
    expect(preparationBar).not.toHaveClass("is-indeterminate");
    expect(preparationBar).toHaveAttribute("aria-valuenow", "0");
    expect(preparationBar).toHaveAttribute(
      "aria-valuetext",
      "In attesa di istruttori disponibili",
    );
  });

  it("keeps the idle equipment status separate from its wear indicator", () => {
    inOutlook();
    const initial = createInitialState(1_000);
    const equipmentCollaborator = {
      id: "aggregate-equipment",
      contactId: initial.contacts[0].id,
      displayName: "Collaboratore Attrezzatura",
      joinedAt: 1_000,
      forms: [] as FormId[],
      instructorForms: [] as FormId[],
      assignment: "equipment" as const,
      rarity: "rare" as const,
    };

    render(
      <PeopleView
        state={{
          ...initial,
          collaborators: [equipmentCollaborator],
          unlocks: { ...initial.unlocks, collaborators: true },
          collaboratorManagement: {
            ...initial.collaboratorManagement,
            aggregateViewUnlocked: true,
          },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const equipmentCard = screen.getByRole("heading", { name: "Attrezzatura" }).closest("article");
    expect(equipmentCard).not.toBeNull();
    const card = within(equipmentCard!);
    expect(card.getByText("In attesa")).toBeVisible();
    expect(card.getByText("Attrezzatura in ordine")).toBeVisible();
    expect(card.getByText("Usura attrezzatura")).toBeVisible();
    expect(card.getByText("0/100")).toBeVisible();
    expect(card.getByRole("progressbar", {
      name: "Condizione attrezzatura del settore Attrezzatura",
    })).toBeVisible();
  });

  it("lets users add and remove an enrolled athlete from favorites", () => {
    const initial = createInitialState(1_000);
    const favorite = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      favorite: true,
    };
    const onToggleFavorite = vi.fn();

    render(
      <PeopleView
        state={{
          ...initial,
          contacts: [favorite],
          school: { ...initial.school, activeMembers: 1 },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
        onToggleFavorite={onToggleFavorite}
      />,
    );

    const star = screen.getByRole("button", {
      name: `Rimuovi ${favorite.firstName} ${favorite.lastName} dai preferiti`,
    });
    expect(star).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(star);
    expect(onToggleFavorite).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Rimuovi dai preferiti" }));
    expect(onToggleFavorite).toHaveBeenCalledWith(favorite.id);
  });

  it("switches the roster to cards and remembers the choice (4.7)", () => {
    const initial = createInitialState(1_000);
    const member = { ...initial.contacts[0], status: "enrolled" as const };
    const props = {
      state: { ...initial, contacts: [member], school: { ...initial.school, activeMembers: 1 } },
      onAssign: () => undefined,
      onStartTraining: () => undefined,
    };
    const name = `${member.firstName} ${member.lastName}`;
    const { unmount } = render(<PeopleView {...props} />);
    expect(screen.queryByRole("article", { name })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Schede/ }));
    expect(screen.getByRole("article", { name })).toBeVisible();
    expect(screen.getByRole("button", { name: /Schede/ })).toHaveAttribute("aria-pressed", "true");

    unmount();
    render(<PeopleView {...props} />);
    expect(screen.getByRole("article", { name })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Tabella/ }));
    expect(screen.queryByRole("article", { name })).not.toBeInTheDocument();
  });

  it("keeps the roster DOM bounded and lets users reach every member", () => {
    const initial = createInitialState(1_000);
    const seed = initial.contacts[0];
    const contacts = Array.from({ length: 160 }, (_, index) => ({
      ...seed,
      id: `member-${index}`,
      firstName: `Membro ${index}`,
      lastName: "Scalabile",
      email: `member-${index}@example.test`,
      status: "enrolled" as const,
    }));

    render(
      <PeopleView
        state={{
          ...initial,
          contacts,
          school: { ...initial.school, activeMembers: contacts.length },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const roster = screen.getByRole("region", { name: "Iscritti" });
    expect(roster.querySelectorAll(".member-row:not(.people-head)")).toHaveLength(25);
    expect(within(roster).getByText("Membro 0 Scalabile")).toBeVisible();
    expect(within(roster).getByText("Pagina 1 di 7")).toBeVisible();

    fireEvent.click(within(roster).getByRole("button", { name: "Successiva" }));

    expect(roster.querySelectorAll(".member-row:not(.people-head)")).toHaveLength(25);
    expect(within(roster).queryByText("Membro 0 Scalabile")).not.toBeInTheDocument();
    expect(within(roster).getByText("Membro 25 Scalabile")).toBeVisible();

    for (let page = 2; page < 7; page += 1) {
      fireEvent.click(within(roster).getByRole("button", { name: "Successiva" }));
    }

    expect(roster.querySelectorAll(".member-row:not(.people-head)")).toHaveLength(10);
    expect(within(roster).getByText("Membro 159 Scalabile")).toBeVisible();
  });

  it("shows the requested columns and sorts visible scores in both directions", () => {
    const initial = withMasterEye(createInitialState(1_000));
    const hidden = {
      ...initial.contacts[0],
      id: "hidden-score",
      firstName: "Punteggio",
      lastName: "Nascosto",
      status: "enrolled" as const,
      forms: ["form-1" as const],
      arenaBase: 1,
      styleBase: 1,
      rarity: "legendary" as const,
    };
    const high = {
      ...initial.contacts[1],
      id: "high-score",
      firstName: "Arena",
      lastName: "Alta",
      status: "enrolled" as const,
      forms: ["course-y" as const],
      arenaBase: 90,
      styleBase: 80,
      rarity: "common" as const,
    };
    const low = {
      ...initial.contacts[2],
      id: "low-score",
      firstName: "Arena",
      lastName: "Bassa",
      status: "enrolled" as const,
      forms: ["course-y" as const],
      arenaBase: 10,
      styleBase: 20,
      rarity: "rare" as const,
    };

    render(
      <PeopleView
        state={{
          ...initial,
          contacts: [hidden, high, low],
          school: { ...initial.school, activeMembers: 3 },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const roster = screen.getByRole("region", { name: "Iscritti" });
    const labels = ["Nome", "Rarità", "Percorso", "Arena", "Stile", "Umore", "Prossimo passo"];
    for (const label of labels) {
      expect(within(roster).getByRole("button", { name: `Ordina per ${label}` })).toBeVisible();
    }
    expect(within(roster).queryByRole("button", { name: "Ordina per Email" })).not.toBeInTheDocument();
    const hiddenName = within(roster).getByText("Punteggio Nascosto");
    expect(hiddenName.closest(".member-identity")).toHaveTextContent(hidden.email);
    expect(within(roster).getByText("Leggendario")).toBeVisible();
    expect(within(roster).getAllByText("???", { exact: true })).toHaveLength(2);

    fireEvent.click(within(roster).getByRole("button", { name: "Ordina per Rarità" }));
    let rows = roster.querySelectorAll(".member-row:not(.people-head)");
    expect(rows[0]).toHaveTextContent("Arena Alta");
    expect(rows[1]).toHaveTextContent("Arena Bassa");
    expect(rows[2]).toHaveTextContent("Punteggio Nascosto");

    const arenaSort = within(roster).getByRole("button", { name: "Ordina per Arena" });
    fireEvent.click(arenaSort);
    rows = roster.querySelectorAll(".member-row:not(.people-head)");
    expect(rows[0]).toHaveTextContent("Arena Bassa");
    expect(rows[1]).toHaveTextContent("Arena Alta");
    expect(rows[2]).toHaveTextContent("Punteggio Nascosto");
    expect(arenaSort.closest('[role="columnheader"]')).toHaveAttribute("aria-sort", "ascending");

    fireEvent.click(arenaSort);
    rows = roster.querySelectorAll(".member-row:not(.people-head)");
    expect(rows[0]).toHaveTextContent("Arena Alta");
    expect(rows[1]).toHaveTextContent("Arena Bassa");
    expect(rows[2]).toHaveTextContent("Punteggio Nascosto");
    expect(arenaSort.closest('[role="columnheader"]')).toHaveAttribute("aria-sort", "descending");

    const sortSelect = within(roster).getByRole("combobox", { name: "Ordina iscritti" });
    expect(sortSelect).toHaveValue("arena");
    fireEvent.change(sortSelect, { target: { value: "" } });
    rows = roster.querySelectorAll(".member-row:not(.people-head)");
    expect(rows[0]).toHaveTextContent("Punteggio Nascosto");
    expect(arenaSort.closest('[role="columnheader"]')).toHaveAttribute("aria-sort", "none");
  });

  it("evita di riordinare gli iscritti per la sola maestria e rileva i cambi di incarico", () => {
    const state = createInitialState(1_000);
    const contacts = [{ ...state.contacts[0], status: "enrolled" as const }];
    const person: Collaborator = {
      id: "staff", contactId: contacts[0].id, displayName: "Ada", joinedAt: 1_000,
      assignment: "writing", rarity: "rare", forms: [], instructorForms: [],
      mastery: createInitialCollaboratorMastery(),
    };
    const roster = (student: Collaborator) => (
      <GameStateProvider state={{ ...state, contacts, collaborators: [student] }}>
        <PeopleView page="members" onAssign={vi.fn()} onStartTraining={vi.fn()} />
      </GameStateProvider>
    );
    const sort = vi.spyOn(memberSorting, "sortMembers");
    const view = render(roster(person));
    expect(sort).toHaveBeenCalled();
    sort.mockClear();
    const trained = { ...person, mastery: { ...person.mastery!, writing: 20 } };
    view.rerender(roster(trained));
    expect(sort).not.toHaveBeenCalled();
    view.rerender(roster({ ...trained, assignment: "events" }));
    expect(sort).toHaveBeenCalled();
  });

  it("riusa i punteggi per ordinare gli iscritti e aggiorna solo chi ottiene un titolo", () => {
    const initial = withMasterEye(createInitialState(1_000));
    const contacts = ["Ada", "Bruno"].map((firstName, i) => ({
      ...initial.contacts[i],
      firstName,
      status: "enrolled" as const,
      forms: ["form-1", "course-y"] as FormId[],
      arenaBase: 100, styleBase: 100, tournamentExperience: 0,
    }));
    const teacher: Collaborator = {
      id: "teacher", contactId: contacts[0].id, displayName: "Ada", joinedAt: 1_000,
      assignment: "instructor", rarity: "rare", forms: contacts[0].forms, instructorForms: [],
    };
    const roster = (person: Collaborator) => (
      <PeopleView page="members" state={{ ...initial, contacts, collaborators: [person] }}
        onAssign={vi.fn()} onStartTraining={vi.fn()} />
    );
    const scores = vi.spyOn(athleteStats, "getContactPreparation");
    const view = render(roster(teacher));
    const first = () => view.container.querySelector(".member-table-rows .member-row");
    expect(scores).toHaveBeenCalledTimes(2);
    scores.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Ordina per Arena" }));
    view.rerender(roster({ ...teacher }));
    expect(first()).toHaveTextContent("Ada");
    expect(scores).not.toHaveBeenCalled();

    const qualified: Collaborator = { ...teacher, instructorForms: ["form-1"] };
    view.rerender(roster(qualified));
    expect(first()).toHaveTextContent("Bruno");
    expect(scores).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Ordina per Stile" }));
    expect(first()).toHaveTextContent("Ada");
    view.rerender(roster({ ...qualified, technicianForms: ["form-1"] }));
    expect(first()).toHaveTextContent("Bruno");
    expect(scores).toHaveBeenCalledTimes(2);
  });

  it("shows secret Legendaries as the highest official rarity without a name badge", () => {
    const initial = createInitialState(1_000);
    const regularLegendary = {
      ...initial.contacts[0],
      id: "regular-legendary-enrolled",
      firstName: "Andrea",
      lastName: "Simonazzi",
      status: "enrolled" as const,
      rarity: "legendary" as const,
      specialProfileId: "andrea-simonazzi" as const,
      secretLegendaryId: undefined,
    };
    const secretLegendary = {
      ...initial.contacts[1],
      id: "secret-enrolled",
      firstName: "Enrico",
      lastName: "Giovanetti",
      status: "enrolled" as const,
      rarity: "legendary" as const,
      specialProfileId: "enrico-giovanetti" as const,
      secretLegendaryId: "enrico-giovanetti" as const,
    };

    render(
      <PeopleView
        state={{
          ...initial,
          contacts: [secretLegendary, regularLegendary],
          school: { ...initial.school, activeMembers: 2 },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const roster = screen.getByRole("region", { name: "Iscritti" });
    const row = within(roster).getByText("Enrico Giovanetti").closest(".member-row");

    expect(row).not.toBeNull();
    expect(within(row as HTMLElement).getByText("Leggendario Segreto")).toBeVisible();
    expect(row?.querySelector(".special-collaborator-badge.secret")).not.toBeInTheDocument();

    const raritySort = within(roster).getByRole("button", { name: "Ordina per Rarità" });
    fireEvent.click(raritySort);
    let rows = roster.querySelectorAll(".member-row:not(.people-head)");
    expect(rows[0]).toHaveTextContent("Andrea Simonazzi");
    expect(rows[1]).toHaveTextContent("Enrico Giovanetti");

    fireEvent.click(raritySort);
    rows = roster.querySelectorAll(".member-row:not(.people-head)");
    expect(rows[0]).toHaveTextContent("Enrico Giovanetti");
    expect(rows[1]).toHaveTextContent("Andrea Simonazzi");
  });

  it("filters enrolled athletes using the values of their columns", () => {
    const initial = withMasterEye(createInitialState(1_000));
    const members = [
      {
        ...initial.contacts[0],
        id: "member-hidden",
        firstName: "Carla",
        lastName: "Base",
        email: "carla@example.test",
        status: "enrolled" as const,
        rarity: "legendary" as const,
        forms: [] as FormId[],
      },
      {
        ...initial.contacts[1],
        id: "member-high",
        firstName: "Alba",
        lastName: "Esperta",
        email: "alba@example.test",
        status: "enrolled" as const,
        rarity: "common" as const,
        forms: ["course-y" as const],
        arenaBase: 90,
        styleBase: 70,
      },
      {
        ...initial.contacts[2],
        id: "member-low",
        firstName: "Bruno",
        lastName: "Raro",
        email: "bruno@example.test",
        status: "enrolled" as const,
        rarity: "rare" as const,
        forms: ["course-y" as const],
        arenaBase: 20,
        styleBase: 30,
      },
    ];
    render(
      <PeopleView
        state={{
          ...initial,
          contacts: members,
          school: { ...initial.school, activeMembers: members.length },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const roster = screen.getByRole("region", { name: "Iscritti" });
    fireEvent.click(within(roster).getByRole("button", { name: /^Filtri/ }));
    expect(within(roster).getByRole("spinbutton", { name: "Filtra iscritti per Arena minima" })).toBeVisible();

    fireEvent.click(within(roster).getByRole("button", { name: "Raro" }));
    expect(within(roster).getByText("Bruno Raro")).toBeVisible();
    expect(within(roster).queryByText("Alba Esperta")).not.toBeInTheDocument();

    // Closed drawer: the active filter stays as a removable chip.
    fireEvent.click(within(roster).getByRole("button", { name: /^Filtri · 1/ }));
    fireEvent.click(within(roster).getByRole("button", { name: "Togli il filtro Raro" }));
    expect(within(roster).getByText("Alba Esperta")).toBeVisible();
    fireEvent.click(within(roster).getByRole("button", { name: /^Filtri/ }));
    fireEvent.change(within(roster).getByRole("spinbutton", { name: "Filtra iscritti per Arena minima" }), {
      target: { value: "50" },
    });
    expect(within(roster).getByText("Alba Esperta")).toBeVisible();
    expect(within(roster).queryByText("Bruno Raro")).not.toBeInTheDocument();
    expect(within(roster).queryByText("Carla Base")).not.toBeInTheDocument();
    expect(roster.querySelector(".list-filter-count")).toHaveTextContent("1 di 3 iscritti");

    fireEvent.change(within(roster).getByRole("spinbutton", { name: "Filtra iscritti per Arena minima" }), {
      target: { value: "" },
    });
    // «Forme imparate»: only members who learned the Form.
    fireEvent.click(within(roster).getByRole("button", { name: /^CY/ }));
    expect(within(roster).queryByText("Carla Base")).not.toBeInTheDocument();
    expect(within(roster).getByText("Bruno Raro")).toBeVisible();

    fireEvent.click(within(roster).getByRole("button", { name: /Preferiti/ }));
    expect(within(roster).getByText("Nessun iscritto corrisponde ai filtri.")).toBeVisible();
    fireEvent.click(within(roster).getByRole("button", { name: /^Filtri/ }));
    expect(roster.querySelector(".list-filter-count")).toHaveTextContent("0 di 3 iscritti");
    fireEvent.click(within(roster).getByRole("button", { name: /^Filtri/ }));
    expect(within(roster).getByRole("button", { name: /^CY/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(roster).getByRole("button", { name: /^Filtri/ }));
    fireEvent.click(within(roster).getByRole("button", { name: /Preferiti/ }));
    expect(within(roster).getByText("Bruno Raro")).toBeVisible();
    expect(within(roster).queryByText("Carla Base")).not.toBeInTheDocument();
  });

  it("uses one shared progress clock for multiple simultaneous trainings", () => {
    const initial = createInitialState(1_000);
    const contacts = initial.contacts.slice(0, 2).map((contact, index) => ({
      ...contact,
      status: "enrolled" as const,
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 100_000,
      },
      id: `training-member-${index}`,
    }));
    const intervalSpy = vi.spyOn(window, "setInterval");

    render(
      <PeopleView
        state={{
          ...initial,
          contacts,
          school: { ...initial.school, activeMembers: contacts.length },
          unlocks: { ...initial.unlocks, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    expect(screen.getAllByRole("progressbar")).toHaveLength(2);
    expect(intervalSpy).toHaveBeenCalledTimes(1);
    intervalSpy.mockRestore();
  });

  it("shows only active members and excludes people who left the school", () => {
    const initial = createInitialState(1_000);
    const contacts = initial.contacts.map((contact, index) => ({
      ...contact,
      status: index < 3 ? ("enrolled" as const) : ("departed" as const),
    }));

    render(
      <PeopleView
        state={{ ...initial, contacts, school: { ...initial.school, activeMembers: 3 } }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const membersHeading = screen.getByRole("heading", { name: "Iscritti attivi" });
    expect(membersHeading).toBeVisible();
    expect(membersHeading.parentElement).toHaveClass("is-inline-count");
    expect(membersHeading.parentElement).toHaveTextContent("3");
    expect(screen.queryByText("Ha lasciato la scuola")).not.toBeInTheDocument();
  });

  it("keeps advanced roster concepts hidden for the first member", () => {
    const initial = createInitialState(1_000);
    const enrolled = { ...initial.contacts[0], status: "enrolled" as const };
    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1, fame: 1 },
          contacts: initial.contacts.map((contact) =>
            contact.id === enrolled.id ? enrolled : contact,
          ),
          unlocks: { ...initial.unlocks, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    expect(screen.queryByRole("heading", { name: "Collaboratori" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Sistema di rarità" })).not.toBeInTheDocument();
  });

  it("shows collaborators and changes their single assignment", () => {
    const initial = createInitialState(1_000);
    initial.contacts[0] = { ...initial.contacts[0], rarity: "legendary", specialProfileId: "andrea-simonazzi",
      favorite: true, appearance: { hair: "wave" } };
    initial.appearancePurchases = ["hair:wave"];
    const state = {
      ...initial,
      statistics: { ...initial.statistics, emailsSent: 10 },
      collaborators: [
        {
          id: "collaborator-1",
          contactId: initial.contacts[0].id,
          displayName: "Andrea Simonazzi",
          joinedAt: 1_000,
          forms: ["form-1" as const, "course-x" as const, "form-2" as const, "course-y" as const],
          instructorForms: ["form-1" as const],
          assignment: null,
          rarity: "legendary" as const,
          specialProfileId: "andrea-simonazzi" as const,
        },
      ],
      unlocks: { ...initial.unlocks, collaborators: true },
    };
    const onAssign = vi.fn();
    const { rerender } = render(<PeopleView state={state} onAssign={onAssign} onStartTraining={() => undefined} />);

    expect(screen.getByRole("heading", { name: "Scuola" })).toBeVisible();
    expect(screen.queryByRole("tab", { name: /Potenziali interessati/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Sistema di rarità" })).not.toBeInTheDocument();
    const collaboratorsHeading = screen.getByRole("heading", { name: "Collaboratori" });
    const membersHeading = screen.getByRole("heading", { name: "Iscritti attivi" });
    expect(collaboratorsHeading.compareDocumentPosition(membersHeading)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.getByText("Andrea Simonazzi")).toHaveClass("rarity-legendary");
    expect(screen.queryByText("VIP")).not.toBeInTheDocument();
    const collaboratorRegion = screen.getByRole("region", { name: "Collaboratori delle Onde" });
    expect(collaboratorRegion.querySelector(".collaborator-arena .athlete-figure")).toHaveAttribute("data-hair", "wave");
    expect(collaboratorRegion.querySelector(".person-avatar")).toBeNull();
    expect(collaboratorRegion).not.toHaveTextContent(initial.contacts[0].email);
    expect(collaboratorRegion.querySelector(".form-path-map")).toBeNull();
    expect(within(collaboratorRegion).queryByText("Collaboratore VIP")).not.toBeInTheDocument();
    expect(collaboratorRegion).not.toHaveTextContent("Arena / Stile");
    expect(collaboratorRegion.querySelector('[data-label="Arena / Stile"]')).toBeNull();
    expect(screen.queryByText("Tutorial")).not.toBeInTheDocument();
    expect(screen.queryByText(/Livello Leggendario/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Potere VIP ×2/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dettagli di Andrea Simonazzi" }));
    const sheet = screen.getByRole("dialog", { name: "Scheda collaboratore" });
    expect(sheet).not.toHaveTextContent("VIP");
    expect(sheet).toHaveTextContent(initial.contacts[0].email);
    const formOneNode = within(sheet).getAllByTitle(/^Forma 1/)[0];
    const courseXNode = within(sheet).getAllByTitle(/^Corso X/)[0];
    expect(formOneNode).toHaveClass("is-learned", "is-instructor");
    expect(formOneNode).not.toHaveTextContent("♛");
    expect(courseXNode).not.toHaveClass("is-instructor");
    expect(sheet.querySelectorAll(".member-stat-locked")).toHaveLength(2);
    expect(document.querySelector('.collaborator-detail-identity [data-hair="wave"]')).toBeInTheDocument();
    expect(within(sheet).getByText("Nessun incarico")).toBeVisible();
    expect(within(sheet).getByText("Assegna incarico")).toBeVisible();
    expect(sheet.querySelector(".collaborator-mastery")).toHaveAttribute("open");
    fireEvent.click(within(sheet).getByRole("button", { name: "Email del collaboratore" }));
    expect(within(sheet).getByText(initial.contacts[0].email)).toBeVisible();
    fireEvent.click(within(sheet).getByText("Formazione"));
    expect(screen.getByText("1 attestato · 0 qualifiche da Tecnico")).toBeVisible();
    rerender(<PeopleView state={{
      ...state,
      upgrades: { ...state.upgrades, "talent-eye": 1 },
      collaborators: [{ ...state.collaborators[0], instructorForms: ["form-1", "form-2"], technicianForms: ["form-1"] }],
    }} onAssign={onAssign} onStartTraining={() => undefined} />);
    expect(screen.getByText("2 attestati · 1 qualifica da Tecnico")).toBeVisible();
    expect(sheet.querySelectorAll(".official-stat-value")).toHaveLength(2);
    fireEvent.change(screen.getByRole("combobox", { name: "Assegnazione" }), {
      target: { value: "writing" },
    });

    expect(onAssign).toHaveBeenCalledWith("collaborator-1", "writing");
  });

  it("keeps collaborator cards bounded and paginates the full roster", () => {
    const initial = createInitialState(1_000);
    const collaborators = Array.from({ length: 30 }, (_, index) => ({
      id: `collaborator-${index}`,
      contactId: initial.contacts[index % initial.contacts.length].id,
      displayName: `Collaboratore Scalabile ${index}`,
      joinedAt: 1_000 + index,
      forms: [] as FormId[],
      instructorForms: [] as FormId[],
      assignment: null,
      rarity: "ultra-rare" as const,
    }));

    render(
      <PeopleView
        state={{
          ...initial,
          collaborators,
          unlocks: { ...initial.unlocks, collaborators: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const roster = screen.getByRole("region", { name: "Collaboratori delle Onde" });
    expect(roster.querySelectorAll(".collaborator-row")).toHaveLength(25);
    expect(within(roster).getByText("Collaboratore Scalabile 0")).toBeVisible();
    expect(within(roster).getByText("Pagina 1 di 2")).toBeVisible();

    fireEvent.click(within(roster).getByRole("button", { name: "Successiva" }));

    expect(roster.querySelectorAll(".collaborator-row")).toHaveLength(5);
    expect(within(roster).getByText("Collaboratore Scalabile 29")).toBeVisible();
    expect(within(roster).queryByText("Collaboratore Scalabile 0")).not.toBeInTheDocument();
  });

  it("lists the collaborators before the Consiglio by sector, without filters or sorting", () => {
    const initial = withMasterEye(createInitialState(1_000));
    const contacts = [
      { ...initial.contacts[0], id: "contact-carla", arenaBase: 1, styleBase: 1 },
      { ...initial.contacts[1], id: "contact-alba", arenaBase: 90, styleBase: 70 },
      { ...initial.contacts[2], id: "contact-bruno", arenaBase: 20, styleBase: 30 },
    ];
    const collaborators = [
      {
        id: "collaborator-carla",
        contactId: "contact-carla",
        displayName: "Carla Base",
        joinedAt: 1_000,
        forms: [] as FormId[],
        instructorForms: [] as FormId[],
        assignment: "events" as const,
        rarity: "ultra-rare" as const,
      },
      {
        id: "collaborator-alba",
        contactId: "contact-alba",
        displayName: "Alba Esperta",
        joinedAt: 1_000,
        forms: ["course-y" as const],
        instructorForms: [] as FormId[],
        assignment: "writing" as const,
        rarity: "legendary" as const,
      },
      {
        id: "collaborator-bruno",
        contactId: "contact-bruno",
        displayName: "Bruno Tecnico",
        joinedAt: 1_000,
        forms: ["course-y" as const],
        instructorForms: [] as FormId[],
        assignment: "equipment" as const,
        rarity: "ultra-rare" as const,
      },
    ];
    render(
      <PeopleView
        state={{
          ...initial,
          contacts,
          collaborators,
          unlocks: { ...initial.unlocks, collaborators: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const roster = screen.getByRole("region", { name: "Collaboratori delle Onde" });
    // Andrea, 08/10: at most seven collaborators here, so no search, filters or sorting.
    expect(within(roster).queryByRole("searchbox")).not.toBeInTheDocument();
    expect(within(roster).queryByRole("combobox", { name: /Ordina|Filtra/ })).not.toBeInTheDocument();
    expect(within(roster).queryByRole("button", { name: /^Ordina/ })).not.toBeInTheDocument();
    const rows = roster.querySelectorAll(".collaborator-row");
    expect(rows[0]).toHaveTextContent("Alba Esperta");
    expect(rows[1]).toHaveTextContent("Carla Base");
    expect(rows[2]).toHaveTextContent("Bruno Tecnico");
  });

  it("keeps unassigned collaborators on top and highlighted", () => {
    const initial = createInitialState(1_000);
    const contacts = [
      { ...initial.contacts[0], id: "contact-zeno", arenaBase: 1, styleBase: 1 },
      { ...initial.contacts[1], id: "contact-alba", arenaBase: 90, styleBase: 70 },
    ];
    const base = {
      joinedAt: 1_000,
      forms: [] as FormId[],
      instructorForms: [] as FormId[],
      rarity: "common" as const,
    };
    render(
      <PeopleView
        state={{
          ...initial,
          contacts,
          collaborators: [
            { ...base, id: "collaborator-alba", contactId: "contact-alba", displayName: "Alba Assegnata", assignment: "writing" as const },
            { ...base, id: "collaborator-zeno", contactId: "contact-zeno", displayName: "Zeno Libero", assignment: null },
          ],
          unlocks: { ...initial.unlocks, collaborators: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const roster = screen.getByRole("region", { name: "Collaboratori delle Onde" });
    const rows = roster.querySelectorAll(".collaborator-row");
    expect(rows[0]).toHaveTextContent("Zeno Libero");
    expect(rows[0].querySelector("select")).toHaveDisplayValue("Assegna ruolo");
    expect(rows[0].querySelector(".collaborator-activity-title")).toHaveTextContent(/^In attesa di un incarico$/);
    expect(rows[0]).toHaveClass("is-unassigned");
    expect(rows[1]).not.toHaveClass("is-unassigned");
  });

  it("shows every collaborator automation progress without the Corso Agonisti box", () => {
    const initial = createInitialState(1_000);
    initial.school.euros = 1_000; // La manutenzione parte solo se si può pagare.
    const assignments = ["writing", "events", "instructor", "equipment"] as const;
    const collaborators = assignments.map((assignment, index) => ({
      id: `collaborator-${index}`,
      contactId: initial.contacts[index].id,
      displayName: `Collaboratore ${index}`,
      joinedAt: 1_000,
      forms: [],
      instructorForms: [],
      assignment,
      rarity: "ultra-rare" as const,
    }));
    render(
      <PeopleView
        state={{
          ...initial,
          emails: [],
          collaborators,
          upgrades: { ...initial.upgrades, "technical-arena": 1 },
          automation: {
            ...initial.automation,
            lessonBuffer: 0.25,
            socialContentBuffer: 50_000,
            equipmentBuffer: 0.75,
            lastImprovedAthlete: "Mario Rossi",
          },
          equipment: { ...initial.equipment, wear: 42 },
          acquisitionEvents: [
            {
              id: "event-1",
              definitionId: "public-demo",
              title: "Lezioni all'aperto",
              location: "Parco",
              startedAt: 1_000,
              resolvesAt: 11_000,
              cost: 120,
              peopleMet: 10,
              demonstrationsGiven: 5,
              contactReward: 2,
              membersUsed: 2,
              equipmentUsed: 4,
              wearAdded: 6,
              collaboratorId: "collaborator-1",
              status: "running",
            },
          ],
          unlocks: { ...initial.unlocks, collaborators: true, social: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    expect(screen.queryByText("Corso Agonisti")).not.toBeInTheDocument();
    expect(screen.getByText("Contenuti Social")).toBeVisible();
    expect(screen.getByText("Lezioni all'aperto")).toBeVisible();
    expect(screen.getByText("In attesa di un allievo")).toBeVisible();
    expect(screen.getByText(/\+0% Eventi/)).toBeVisible();
    const socialCard = screen.getByText("Contenuti Social").closest("article");
    expect(socialCard).not.toBeNull();
    expect(within(socialCard!).queryByText(/contatto/i)).not.toBeInTheDocument();
    expect(screen.getByText("Usura attrezzatura: 42")).toBeVisible();
    expect(screen.getByRole("progressbar", {
      name: "Condizione attrezzatura di Collaboratore 3",
    })).toHaveClass("is-aggregate");
    const roster = screen.getByRole("region", { name: "Collaboratori delle Onde" });
    expect(within(roster).getAllByRole("progressbar")).toHaveLength(7);
    expect(screen.getAllByRole("progressbar", { name: "Progresso verso Iniziato" })).toHaveLength(4);
    expect(screen.queryByRole("checkbox", { name: "Attivo" })).not.toBeInTheDocument();
  });

  it("keeps the same cards without empty slots until the Consiglio opens", () => {
    const initial = createInitialState(1_000);
    initial.contacts = Array.from({ length: 8 }, (_, index) => ({
      ...initial.contacts[0], id: `contact-grid-${index}`,
    }));
    const staff = (count: number) => Array.from({ length: count }, (_, index) => ({
      id: `grid-${index}`,
      contactId: initial.contacts[index].id,
      displayName: `Collaboratore ${index}`,
      joinedAt: 1_000,
      forms: [],
      instructorForms: [],
      assignment: index === 0 ? null : (index % 2 ? "writing" as const : "instructor" as const),
      rarity: "ultra-rare" as const,
    }));
    const props = { onAssign: vi.fn(), onStartTraining: () => undefined };
    const unlocks = { ...initial.unlocks, collaborators: true, forms: true };
    const { container, rerender } = render(
      <PeopleView state={{ ...initial, collaborators: staff(4), unlocks }} {...props} />,
    );
    const grid = container.querySelector<HTMLElement>(".collaborator-table.is-lineup")!;
    const progress = screen.getByRole("progressbar", { name: "Verso il Consiglio delle Onde" });
    expect(progress).toHaveAttribute("aria-valuemax", "8");
    expect(progress).toHaveAttribute("aria-valuenow", "4");
    expect(grid.children).toHaveLength(4);
    expect(container.querySelectorAll(".collaborator-identity .athlete-figure")).toHaveLength(4);

    rerender(<PeopleView state={{ ...initial, collaborators: staff(5), unlocks }} {...props} />);
    expect(container.querySelector(".collaborator-table.is-lineup")).toBe(grid);
    expect(grid.children).toHaveLength(5);
    expect(progress).toHaveAttribute("aria-valuenow", "5");
    expect(progress.querySelectorAll(".is-filled")).toHaveLength(5);
    expect([...grid.querySelectorAll(".collaborator-row .rarity-name")].map((name) => name.textContent))
      .toEqual(["Collaboratore 0", "Collaboratore 2", "Collaboratore 4", "Collaboratore 1", "Collaboratore 3"]);
    expect(grid.querySelectorAll(".collaborator-arena .athlete-figure")).toHaveLength(5);
    expect(grid.querySelector(".collaborator-official-stats")).toBeNull();
    expect(grid.querySelector(".rarity-address")).toBeNull();
    expect(grid).not.toHaveTextContent(initial.contacts[0].email);
    const [free, instructor] = within(grid).getAllByRole("article");
    const role = within(free).getByRole("combobox", { name: "Assegnazione" });
    expect(role).toHaveDisplayValue("Assegna ruolo");
    expect(free.querySelector(".collaborator-mastery-level")).toBeNull();
    expect(within(instructor).getByRole("combobox", { name: "Assegnazione" })).toHaveDisplayValue("Istruttore");
    expect(instructor.querySelector(".collaborator-mastery-level")).toHaveTextContent("Novizio");
    fireEvent.change(role, { target: { value: "writing" } });
    expect(props.onAssign).toHaveBeenCalledWith("grid-0", "writing");
    fireEvent.click(within(free).getByRole("button", { name: "Dettagli di Collaboratore 0" }));
    expect(screen.getByRole("dialog", { name: "Scheda collaboratore" })).toHaveTextContent(initial.contacts[0].email);
    fireEvent.click(screen.getByRole("button", { name: "Chiudi scheda collaboratore" }));
    rerender(<PeopleView state={{ ...initial, collaborators: staff(7), unlocks }} {...props} />);
    expect(grid.children).toHaveLength(7);
    expect(progress).toHaveAttribute("aria-valuenow", "7");
    rerender(<PeopleView state={{
      ...initial, collaborators: staff(8), unlocks,
      collaboratorManagement: { ...initial.collaboratorManagement, aggregateViewUnlocked: true },
    }} {...props} />);
    expect(grid).not.toBeInTheDocument();
    expect(progress).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Gestione aggregata dei collaboratori" })).toBeVisible();
  });

  it("uses a single average through five events, then a continuous bar, retaining monthly contacts at rest", () => {
    const initial = createInitialState(1_000);
    const collaborators = ["events", "events", "writing"].map((assignment, index) => ({
      id: `steady-${index}`,
      contactId: initial.contacts[index].id,
      displayName: `Collaboratore ${index}`,
      joinedAt: 1_000,
      forms: [],
      instructorForms: [],
      assignment: assignment as "events" | "writing",
      rarity: "rare" as const,
    }));
    const event = (id: string, title: string, collaboratorId: string) => ({
      id,
      definitionId: "park-sparring" as const,
      title,
      location: "Centro di Genova",
      startedAt: 1_000,
      resolvesAt: 11_000,
      cost: 0,
      peopleMet: 0,
      demonstrationsGiven: 0,
      contactReward: 0,
      membersUsed: 0,
      equipmentUsed: 0,
      wearAdded: 0,
      collaboratorId,
      status: "running" as const,
    });
    const state = {
      ...initial,
      emails: [],
      collaborators,
      unlocks: { ...initial.unlocks, collaborators: true, social: true },
      collaboratorManagement: { ...initial.collaboratorManagement, aggregateViewUnlocked: true },
      acquisitionEvents: [event("a", "Volantinaggio", "steady-0"), event("b", "Volantinaggio", "steady-1")],
    };
    const props = { onAssign: () => undefined, onStartTraining: () => undefined };
    const view = (count: number) => (
      <GameTimeProvider getNow={() => 6_000} isPaused={false}>
        <PeopleView {...props} state={{
          ...state,
          monthlyEventContacts: { total: 288, recent: [200, 220, 300] },
          acquisitionEvents: [
            ...Array.from({ length: count }, (_, i) => ({
              ...event(String(i), "Oktoberfest", "steady-" + i),
              resolvesAt: i === 0 ? 21_000 : 11_000,
            })),
            event("manual", "Lucca", ""),
          ],
        }} />
      </GameTimeProvider>
    );
    const { container, rerender } = render(view(5));
    const eventsCard = screen.getByRole("heading", { name: "Eventi" }).closest("article")!;
    const bar = within(eventsCard).getByRole("progressbar", { name: /Avanzamento medio/ });
    expect(bar).toHaveAttribute("aria-valuenow", "45");
    expect(eventsCard).toHaveTextContent("Eventi in corso 5");
    expect(eventsCard).toHaveTextContent("Contatti del mese 288");
    expect(eventsCard).not.toHaveTextContent(/Spade in uso|iscritti impegnati/i);
    const contacts = within(eventsCard).getByRole("meter");
    expect(contacts).toHaveAttribute("aria-valuemax", "360");
    expect(container.querySelectorAll(".sector-writing .progress-bar-circular")).toHaveLength(2);
    rerender(view(6));
    expect(bar).not.toHaveAttribute("aria-valuenow");
    expect(bar).toHaveClass("is-continuous");
    rerender(view(42));
    expect(eventsCard).toHaveTextContent("Eventi in corso 42");
    expect(bar.children).toHaveLength(1);
    rerender(view(0));
    expect(bar).toHaveAttribute("aria-valuenow", "0");
    expect(contacts).toHaveAttribute("aria-valuenow", "288");
  });

  it("samples Onde once per wall second at 5× while staffing controls stay responsive", () => {
    vi.useFakeTimers();
    const initial = createInitialState(1_000);
    const onIncrement = vi.fn();
    const getNow = () => 1_000;
    const view = (total: number) => (
      <GameStateProvider state={{
        ...initial,
        monthlyEventContacts: { total, recent: [] },
        collaboratorManagement: { ...initial.collaboratorManagement, targets: { ...initial.collaboratorManagement.targets } },
        collaborators: [{ id: "free", contactId: initial.contacts[0].id, displayName: "Libero",
          joinedAt: 1_000, forms: [], instructorForms: [], assignment: null, rarity: "rare" }],
      }}>
        <GameTimeProvider getNow={getNow} isPaused={false} speed={5} updateIntervalMs={200}>
          <CollaboratorSectorView collaboratorsById={new Map()} onIncrement={onIncrement}
            onDecrement={() => undefined} onStartTraining={() => undefined} />
        </GameTimeProvider>
      </GameStateProvider>
    );
    const { rerender } = render(view(1));
    const eventCard = screen.getByRole("heading", { name: "Eventi" }).closest("article")!;
    rerender(view(2));
    act(() => vi.advanceTimersByTime(500));
    fireEvent.click(screen.getByRole("button", { name: "Aumenta collaboratori in Eventi" }));
    expect(onIncrement).toHaveBeenCalledWith("events");
    rerender(view(3));
    act(() => vi.advanceTimersByTime(499));
    expect(eventCard).toHaveTextContent("Contatti del mese 1");
    act(() => vi.advanceTimersByTime(1));
    expect(eventCard).toHaveTextContent("Contatti del mese 3");
  });

  it("shows separate Social and email rows in the aggregate Social box", () => {
    inOutlook();
    const initial = createInitialState(1_000);
    const collaborator = {
      id: "collaborator-social-workstreams",
      contactId: initial.contacts[0].id,
      displayName: "Collaboratore Social",
      joinedAt: 1_000,
      forms: [],
      instructorForms: [],
      assignment: "writing" as const,
      rarity: "rare" as const,
    };
    const state = {
      ...initial,
      emails: [],
      collaborators: [collaborator],
      unlocks: { ...initial.unlocks, collaborators: true, social: true },
      collaboratorManagement: {
        ...initial.collaboratorManagement,
        aggregateViewUnlocked: true,
        targets: { ...initial.collaboratorManagement.targets, writing: 1 },
      },
    };
    const props = {
      onAssign: () => undefined,
      onStartTraining: () => undefined,
    };
    const { rerender } = render(<PeopleView state={state} {...props} />);

    let socialCard = screen.getByRole("heading", { name: "Social" }).closest("article");
    expect(socialCard).not.toBeNull();
    expect(within(socialCard!).getByLabelText("Contenuti Social")).toBeVisible();
    const idleEmail = within(socialCard!).getByLabelText("Scrittura email inattiva");
    expect(idleEmail).toHaveClass("is-inactive");
    expect(within(idleEmail).getByText("Nessuna email da scrivere")).toBeVisible();

    rerender(<PeopleView state={{ ...state, emails: initial.emails }} {...props} />);
    socialCard = screen.getByRole("heading", { name: "Social" }).closest("article");
    const activeEmail = within(socialCard!).getByLabelText("Scrittura email");
    expect(activeEmail).not.toHaveClass("is-inactive");
    expect(within(activeEmail).getByText(initial.emails[0].subject, { exact: false }))
      .toBeVisible();
    expect(within(socialCard!).queryByText(/forza lavoro/)).not.toBeInTheDocument();
  });

  it.each(["Onde", "Outlook"])("mostra costi e condizione dell’attrezzatura in modalità %s", theme => {
    if (theme === "Outlook") inOutlook();
    const initial = createInitialState(1_000);
    const equipmentCollaborator = {
      id: "collaborator-equipment",
      contactId: initial.contacts[0].id,
      displayName: "Collaboratore Attrezzatura",
      joinedAt: 1_000,
      forms: [],
      instructorForms: [],
      assignment: "equipment" as const,
      rarity: "rare" as const,
    };

    render(
      <PeopleView
        state={{
          ...initial,
          collaborators: [equipmentCollaborator],
          equipment: { ...initial.equipment, wear: 10 },
          automation: {
            ...initial.automation,
            equipmentBuffer: 0.2,
            lastProcessedAt: 1_000,
          },
          unlocks: { ...initial.unlocks, collaborators: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const rowCondition = screen.getByRole("progressbar", {
      name: "Condizione attrezzatura di Collaboratore Attrezzatura",
    });
    expect(rowCondition).toHaveClass("is-aggregate");
    expect(rowCondition).toHaveAttribute("aria-valuemax", "600");
    expect(rowCondition).toHaveAttribute("aria-valuenow", "10");
    expect(rowCondition.querySelectorAll(".equipment-condition-segment")).toHaveLength(4);
    expect(rowCondition.querySelectorAll(".equipment-sword-cell")).toHaveLength(0);
    expect(screen.getByText(/Riparazioni automatiche ·/)).toHaveTextContent(/1,50 € per punto di usura, 187,50 € per spada rotta/);

    fireEvent.click(screen.getByRole("button", {
      name: "Dettagli di Collaboratore Attrezzatura",
    }));
    expect(within(screen.getByRole("dialog")).getByRole("progressbar", {
      name: theme === "Outlook"
        ? "Condizione attrezzatura nel dettaglio di Collaboratore Attrezzatura"
        : "Condizione attrezzatura del settore di Collaboratore Attrezzatura",
    })).toHaveClass("is-aggregate");
  });

  it("shows the Corso Agonisti total in the athlete row instead of the inbox", () => {
    const initial = createInitialState(1_000);
    const athlete = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      agonistCourseCompletions: 3,
      agonistCourseArenaBonus: 3,
      agonistCourseStyleBonus: 3,
    };
    render(
      <PeopleView
        state={{
          ...initial,
          contacts: [athlete],
          school: { ...initial.school, activeMembers: 1 },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const athleteRow = screen.getByText(`${athlete.firstName} ${athlete.lastName}`)
      .closest(".member-row");
    expect(athleteRow).not.toBeNull();
    const courseMessage = within(athleteRow as HTMLElement).getByText(
      "Potenziale totale +6",
    );
    expect(courseMessage).toBeVisible();
    expect(courseMessage.closest(".member-training-cell")).not.toBeNull();
    expect(courseMessage.closest(".member-status")).toBeNull();
  });

  it("shows the assigned student's condensed training progress for an instructor", () => {
    const initial = createInitialState(1_000);
    const student = {
      ...initial.contacts[1],
      status: "enrolled" as const,
      training: {
        formId: "form-1" as const,
        startedAt: 0,
        completesAt: 1,
        instructorId: "collaborator-1",
      },
    };
    const state = {
      ...initial,
      contacts: initial.contacts.map((contact) => (contact.id === student.id ? student : contact)),
      collaborators: [
        {
          id: "collaborator-1",
          contactId: initial.contacts[0].id,
          displayName: "Andrea Simonazzi",
          joinedAt: 1_000,
          forms: ["form-1" as const, "course-x" as const, "form-2" as const, "course-y" as const],
          instructorForms: [],
          assignment: "instructor" as const,
          rarity: "legendary" as const,
          specialProfileId: "andrea-simonazzi" as const,
        },
      ],
      unlocks: { ...initial.unlocks, collaborators: true, forms: true },
    };

    render(
      <PeopleView state={state} onAssign={() => undefined} onStartTraining={() => undefined} />,
    );

    const region = screen.getByRole("region", { name: "Collaboratori delle Onde" });
    expect(within(region).getByText(`${student.firstName} ${student.lastName}`)).toBeVisible();
    const fastProgress = within(region).getByRole("progressbar", {
      name: `Formazione di ${student.firstName} ${student.lastName}`,
    });
    expect(fastProgress).toHaveClass("progress-bar-circular", "is-indeterminate");
    expect(fastProgress).not.toHaveAttribute("aria-valuenow");
  });

  it("keeps the annual course limit in Iscritti and out of the instructor assignment", () => {
    const initial = createInitialState(1_000);
    const member = { ...initial.contacts[0], status: "enrolled" as const };
    const instructor: Collaborator = {
      id: "instructor-at-limit",
      contactId: member.id,
      displayName: `${member.firstName} ${member.lastName}`,
      joinedAt: 1_000,
      forms: ["form-1"],
      instructorForms: ["form-1"],
      assignment: "instructor",
      rarity: "legendary",
      lastFormTrainingYear: getFormTrainingYear(13),
    };
    const view = (sis: boolean) => (
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1, currentMonth: 13 },
          contacts: [member],
          collaborators: [instructor],
          upgrades: { ...initial.upgrades, "sis-accreditation": sis ? 1 : 0 },
          unlocks: { ...initial.unlocks, collaborators: true, forms: true },
        }}
        onAssign={vi.fn()}
        onStartTraining={vi.fn()}
        onBookTechnicianCourse={vi.fn()}
      />
    );
    const { rerender } = render(view(false));
    const staff = within(screen.getByRole("region", { name: "Collaboratori delle Onde" }));
    expect(staff.getByRole("combobox", { name: "Assegnazione" })).toHaveValue("instructor");
    expect(staff.queryByLabelText("Formazione istruttore")).toBeEmptyDOMElement();
    const members = within(screen.getByRole("region", { name: "Iscritti" }));
    expect(members.getByText("Corsi dell'anno 1/1")).toBeVisible();
    expect(members.getByText("Nuovo corso dal prossimo settembre")).toBeVisible();

    rerender(view(true));
    expect(staff.getByRole("tabpanel")).toHaveTextContent("Nessuna abilitazione disponibile");
    fireEvent.click(staff.getByRole("tab", { name: "Tecnici SIS" }));
    expect(staff.getByText("Percorso Tecnico alla SIS")).toBeVisible();
  });

  it("offers timed Instructor courses instead of a bulk certificate purchase", () => {
    const initial = createInitialState(1_000);
    const collaborator = {
      id: "collaborator-instructor",
      contactId: initial.contacts[0].id,
      displayName: "Andrea Simonazzi",
      joinedAt: 1_000,
      lastFormTrainingYear: getFormTrainingYear(initial.school.currentMonth),
      forms: ["form-1", "course-x", "form-2", "course-y"] as FormId[],
      instructorForms: [],
      assignment: "instructor" as const,
      rarity: "legendary" as const,
      specialProfileId: "andrea-simonazzi" as const,
    };
    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, euros: 3_000 },
          collaborators: [collaborator],
          unlocks: { ...initial.unlocks, collaborators: true, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const region = screen.getByRole("region", { name: "Collaboratori delle Onde" });
    expect(within(region).getByText("Scegli la prossima formazione")).toBeVisible();
    expect(within(region).queryByRole("button", { name: "Paga attestati" })).not.toBeInTheDocument();
  });

  it("shows collaborator status and manual Form training in the members list", () => {
    const initial = createInitialState(1_000);
    const enrolled = { ...initial.contacts[0], status: "enrolled" as const, forms: [] as FormId[] };
    const onStartTraining = vi.fn();
    const state = {
      ...initial,
      school: { ...initial.school, euros: 250 },
      contacts: initial.contacts.map((contact) =>
        contact.id === enrolled.id ? enrolled : contact,
      ),
      collaborators: [
        {
          id: "collaborator-1",
          contactId: enrolled.id,
          displayName: `${enrolled.firstName} ${enrolled.lastName}`,
          joinedAt: 1_000,
          forms: ["form-1" as const],
          instructorForms: ["form-1" as const],
          assignment: "equipment" as const,
          rarity: enrolled.rarity,
        },
      ],
      unlocks: { ...initial.unlocks, collaborators: true, forms: true },
    };

    render(
      <PeopleView state={state} onAssign={() => undefined} onStartTraining={onStartTraining} />,
    );

    const collaborators = screen.getByRole("region", { name: "Collaboratori delle Onde" });
    const members = screen.getByRole("region", { name: "Iscritti" });
    expect(
      within(collaborators).getByText(`${enrolled.firstName} ${enrolled.lastName}`),
    ).toBeVisible();
    expect(within(collaborators).queryByTitle("Forma 1 · Attestato da istruttore")).toBeNull();
    const memberName = within(members).getByText(`${enrolled.firstName} ${enrolled.lastName}`);
    const memberRow = memberName.closest(".member-row");
    expect(memberName).toBeVisible();
    // Modalità Onde draws the whole path: Forma 1 is lit, with the instructor notch.
    const memberFormLogo = memberRow?.querySelector(".form-path-node");
    expect(memberFormLogo).toHaveClass("is-learned", "is-instructor");
    expect(within(members).queryByText(/Esperienza tornei/)).not.toBeInTheDocument();
    // 14/10/2026: «Collaboratore delle Onde», the assignment in the tooltip.
    expect(memberRow?.querySelector(".member-status")).toHaveTextContent("Collaboratore delle Onde");
    expect(memberRow?.querySelector(".member-permanence-tip")).toHaveTextContent("rinnova sempre");
    expect(memberRow?.querySelector(".member-permanence-tip")).toHaveTextContent("Incarico: Attrezzatura");
    const trainingCell = memberRow?.querySelector<HTMLElement>(".member-training-cell");
    expect(trainingCell).toHaveTextContent("Forma 2");
    expect(trainingCell?.querySelector(".training-control")).toHaveClass("training-roster");
    fireEvent.click(within(trainingCell!).getByRole("button", { name: /Paga e avvia/ }));
    expect(onStartTraining).toHaveBeenCalledWith(
      "collaborator-1",
      "form-2",
      "student-only",
    );
  });

  it("hides manual Form controls from an Instructor collaborator while an instructor is assigned", () => {
    const initial = createInitialState(1_000);
    const enrolled = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: [] as FormId[],
    };
    const onStartTraining = vi.fn();
    const state = {
      ...initial,
      school: { ...initial.school, currentMonth: 9, euros: 250 },
      contacts: initial.contacts.map((contact) =>
        contact.id === enrolled.id ? enrolled : contact,
      ),
      collaborators: [
        {
          id: "instructor-member",
          contactId: enrolled.id,
          displayName: `${enrolled.firstName} ${enrolled.lastName}`,
          joinedAt: 1_000,
          forms: ["form-1" as const],
          instructorForms: [] as FormId[],
          assignment: "instructor" as const,
          rarity: enrolled.rarity,
        },
      ],
      unlocks: { ...initial.unlocks, collaborators: true, forms: true },
    };

    render(
      <PeopleView state={state} onAssign={() => undefined} onStartTraining={onStartTraining} />,
    );

    const members = screen.getByRole("region", { name: "Iscritti" });
    const memberRow = within(members)
      .getByText(`${enrolled.firstName} ${enrolled.lastName}`)
      .closest(".member-row");
    const trainingCell = memberRow?.querySelector<HTMLElement>(".member-training-cell");

    // 14/10/2026: «Collaboratore delle Onde», the assignment in the tooltip.
    expect(memberRow?.querySelector(".member-status")).toHaveTextContent("Collaboratore delle Onde");
    expect(memberRow?.querySelector(".member-permanence-tip")).toHaveTextContent("Incarico: Istruttore");
    expect(trainingCell).toHaveTextContent("Forma 2");
    expect(trainingCell).not.toHaveTextContent("Forma 1");
    expect(trainingCell).not.toHaveTextContent("Corso Istruttori");
    expect(trainingCell).not.toHaveTextContent("Qualifica inclusa");
    expect(within(trainingCell!).queryByRole("button", { name: /Paga e avvia/ })).not.toBeInTheDocument();
    expect(within(trainingCell!).queryByRole("radio")).not.toBeInTheDocument();
    expect(onStartTraining).not.toHaveBeenCalled();
  });

  it("shows only the official Arena and Style values with their score colors", () => {
    const initial = withMasterEye(createInitialState(1_000));
    const enrolled = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: ["course-y"] as FormId[],
      // Corso Y adds 5% (06/10): 103,394 × 1,05 ≈ 108,56 and 47,62 × 1,05 ≈ 50.
      arenaBase: 103.394,
      styleBase: 47.62,
    };
    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1 },
          contacts: initial.contacts.map((contact) =>
            contact.id === enrolled.id ? enrolled : contact,
          ),
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const roster = screen.getByRole("region", { name: "Iscritti" });
    const arena = within(roster).getByText("109");
    const style = within(roster).getByText("50");
    expect(arena.style.getPropertyValue("--official-stat-from")).toBe("var(--official-stat-100)");
    expect(arena.style.getPropertyValue("--official-stat-to")).toBe("var(--official-stat-150)");
    expect(arena).toHaveClass("official-stat-value");
    expect(arena.tagName).toBe("STRONG");
    expect(style.style.getPropertyValue("--official-stat-from")).toBe("var(--official-stat-50)");
    expect(style.style.getPropertyValue("--official-stat-to")).toBe("var(--official-stat-100)");
    expect(style).toHaveClass("official-stat-value");
    expect(style.tagName).toBe("STRONG");
    expect(roster).not.toHaveTextContent("→");
  });

  it("lets enrolled members start a manual form training without an instructor", () => {
    const initial = createInitialState(1_000);
    const enrolled = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      enrolledMonth: 21,
    };
    const displayName = `${enrolled.firstName} ${enrolled.lastName}`;
    const onStartTraining = vi.fn();
    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1, euros: 50, currentMonth: 21 },
          contacts: initial.contacts.map((contact) =>
            contact.id === enrolled.id ? enrolled : contact,
          ),
          unlocks: { ...initial.unlocks, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={onStartTraining}
      />,
    );

    expect(getMoods()).toEqual(["Ostile"]);
    expect(document.querySelector(".member-permanence-tip")).toHaveTextContent("meno di 10 iscritti, tutti rinnovano");
    expect(
      screen.queryByRole("combobox", { name: `Formazione per ${displayName}` }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Forma 1/ })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Paga e avvia/ }));
    expect(onStartTraining).toHaveBeenCalledWith(
      enrolled.id,
      "form-1",
      "student-only",
    );
  });

  it("places cancellation at the row end and asks for confirmation in a modal", () => {
    const initial = createInitialState(1_000);
    const enrolled = { ...initial.contacts[0], status: "enrolled" as const };
    const onCancelEnrollment = vi.fn();

    render(
      <PeopleView
        state={{
          ...initial,
          contacts: [enrolled, ...initial.contacts.slice(1)],
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
        onCancelEnrollment={onCancelEnrollment}
      />,
    );

    const cancellationButton = screen.getByRole("button", {
      name: `Annulla l'iscrizione di ${enrolled.firstName} ${enrolled.lastName}`,
    });
    expect(cancellationButton.closest(".member-row")?.lastElementChild).toBe(cancellationButton);

    fireEvent.click(cancellationButton);

    const dialog = screen.getByRole("alertdialog", { name: "Annullare l'iscrizione?" });
    expect(dialog).toBeVisible();
    expect(dialog).toHaveTextContent(`${enrolled.firstName} ${enrolled.lastName}`);
    expect(onCancelEnrollment).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Mantieni iscrizione" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(onCancelEnrollment).not.toHaveBeenCalled();

    fireEvent.click(cancellationButton);
    fireEvent.click(within(
      screen.getByRole("alertdialog", { name: "Annullare l'iscrizione?" }),
    ).getByRole("button", { name: "Annulla iscrizione" }));

    expect(onCancelEnrollment).toHaveBeenCalledWith(enrolled.id);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("prevents cancelling the enrollment of a favorite athlete", () => {
    const initial = createInitialState(1_000);
    const favorite = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      favorite: true,
    };
    const onCancelEnrollment = vi.fn();

    render(
      <PeopleView
        state={{
          ...initial,
          contacts: [favorite, ...initial.contacts.slice(1)],
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
        onCancelEnrollment={onCancelEnrollment}
      />,
    );

    const protectedCancellation = screen.getByRole("button", {
      name: `Iscrizione protetta per ${favorite.firstName} ${favorite.lastName}: atleta preferito`,
    });
    expect(protectedCancellation).toBeDisabled();
    expect(protectedCancellation).toHaveAttribute(
      "title",
      "Rimuovi l'atleta dai preferiti per annullare l'iscrizione",
    );
    fireEvent.click(protectedCancellation);

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(onCancelEnrollment).not.toHaveBeenCalled();
  });

  it("replaces manual training with every possible next Form when an Instructor is assigned", () => {
    const initial = createInitialState(1_000);
    const enrolled = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: ["form-1", "course-x", "form-2", "course-y"] as FormId[],
      formBranchPreferences: [
        "Spada Lunga",
        "Staffa",
        "Doppia spada corta",
      ] as FormBranch[],
    };
    const instructor = {
      id: "assigned-instructor",
      contactId: initial.contacts[1].id,
      displayName: "Istruttore assegnato",
      joinedAt: 1_000,
      forms: ["form-1"] as FormId[],
      instructorForms: ["form-1"] as FormId[],
      assignment: "instructor" as const,
      rarity: "ultra-rare" as const,
    };

    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1, currentMonth: 21 },
          contacts: initial.contacts.map((contact) =>
            contact.id === enrolled.id ? enrolled : contact,
          ),
          collaborators: [instructor],
          unlocks: { ...initial.unlocks, forms: true, collaborators: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    const memberName = screen.getByText(`${enrolled.firstName} ${enrolled.lastName}`);
    const memberRow = memberName.closest(".member-row");
    expect(memberRow).not.toBeNull();
    const trainingCell = within(memberRow as HTMLElement).getByText("Prossime Forme possibili")
      .closest(".member-training-cell");

    expect(trainingCell).toHaveTextContent("Forma 3 Spada Lunga");
    expect(trainingCell).toHaveTextContent("Forma 3 Staffa");
    expect(trainingCell).toHaveTextContent("Forma 3 Doppie Spade Corte");
    expect(within(trainingCell as HTMLElement).queryByRole("button")).not.toBeInTheDocument();
    expect(within(trainingCell as HTMLElement).queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("does not repeat the current form label below its logo", () => {
    const initial = createInitialState(1_000);
    const enrolled = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: ["form-1"] as FormId[],
    };
    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1, euros: 50 },
          contacts: initial.contacts.map((contact) =>
            contact.id === enrolled.id ? enrolled : contact,
          ),
          unlocks: { ...initial.unlocks, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    // Modalità Onde: nessuna etichetta sopra la mappa, il nome resta nel tooltip.
    expect(screen.queryAllByText("Forma 1", { exact: true })).toHaveLength(0);
    expect(screen.getByTitle("Forme conosciute: Forma 1")).toHaveClass("form-path-map");
  });

  it("does not report Forma 7 when the member has only trained this year", () => {
    const initial = createInitialState(1_000);
    const enrolled = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: ["form-1"] as FormId[],
      lastFormTrainingYear: 1,
    };
    render(
      <PeopleView
        state={{
          ...initial,
          // January of the second calendar year: training year 1.
          school: { ...initial.school, activeMembers: 1, currentMonth: 13 },
          contacts: initial.contacts.map((contact) =>
            contact.id === enrolled.id ? enrolled : contact,
          ),
          unlocks: { ...initial.unlocks, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    expect(screen.getByText("Corsi dell'anno 1/1")).toBeVisible();
    expect(screen.getByText("Nuovo corso dal prossimo settembre")).toBeVisible();
    expect(screen.queryByText("Percorso completato alla Forma 7")).not.toBeInTheDocument();
  });

  it("shows qualitative departure risk for members without current-year form training", () => {
    const initial = createInitialState(1_000);
    const members = [
      { ...initial.contacts[0], status: "enrolled" as const, enrolledMonth: 9, forms: ["form-2"] as FormId[] },
      { ...initial.contacts[1], status: "enrolled" as const, enrolledMonth: 9, forms: ["form-3-long"] as FormId[] },
      { ...initial.contacts[2], status: "enrolled" as const, enrolledMonth: 9, forms: ["form-6"] as FormId[] },
    ];
    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 10, currentMonth: 21 },
          contacts: initial.contacts.map(
            (contact) => members.find((member) => member.id === contact.id) ?? contact,
          ),
          unlocks: { ...initial.unlocks, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    // 14/10/2026: a mood per member (C3 «Frase pulita»), no percentages on screen.
    expect(getMoods().sort()).toEqual(["Indifferente", "Infelice", "Ostile"]);
    const tip = (mood: string) => screen.getByText(mood).querySelector('[role="tooltip"]');
    expect(tip("Ostile")).toHaveTextContent("A fine giugno probabilmente lascerà la scuola.");
    expect(tip("Ostile")).toHaveTextContent("Quest’anno non ha ancora iniziato un corso.");
    expect(tip("Ostile")).toHaveTextContent("Sotto i 500 iscritti, il corso garantisce il rinnovo");
    expect(tip("Ostile")).not.toHaveTextContent("Forma 2");
    expect(tip("Infelice")).toHaveTextContent("potrebbe lasciare la scuola");
    expect(tip("Indifferente")).toHaveTextContent("decidendo se rinnovare");
    expect(screen.queryByText(/Rischio annuo se ignorato/)).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Iscritti" })).queryByText(/abbandono.*%/i),
    ).not.toBeInTheDocument();
  });

  it("shows departure immunity for a January-August enrollment until September", () => {
    const initial = createInitialState(1_000);
    const enrolled = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      enrolledMonth: 13,
    };
    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1, currentMonth: 18 },
          contacts: [enrolled],
          unlocks: { ...initial.unlocks, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    expect(getMoods()).toEqual(["Entusiasta"]);
    expect(document.querySelector(".member-permanence-tip")).toHaveTextContent(/nuova iscrizione.*fino a settembre/);
  });

  it("shows no risk after a member completes form training this school year", () => {
    const initial = createInitialState(1_000);
    const enrolled = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      enrolledMonth: 9,
      lastFormTrainingYear: 2,
    };
    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1, currentMonth: 21 },
          contacts: initial.contacts.map((contact) =>
            contact.id === enrolled.id ? enrolled : contact,
          ),
          unlocks: { ...initial.unlocks, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    expect(getMoods()).toEqual(["Entusiasta"]);
    expect(document.querySelector(".member-permanence-tip")).toHaveTextContent(/corso iniziato.*rinnovo di giugno è garantito/);
    expect(screen.queryByText(/Seguito quest'anno/)).not.toBeInTheDocument();
  });

  it("updates the renewal outlook when Network protection changes for the same member", () => {
    const initial = createInitialState(1_000);
    const state: GameState = {
      ...initial,
      school: { ...initial.school, activeMembers: 500, currentMonth: 21 },
      contacts: [{ ...initial.contacts[0], status: "enrolled", enrolledMonth: 9, rarity: "common", forms: [] }],
    };
    const view = (enrollment: number) => (
      <PeopleView state={{ ...state, network: { ...state.network, reputationUpgrades: { enrollment } } }}
        onAssign={() => undefined} onStartTraining={() => undefined} />
    );
    const { rerender } = render(view(0));
    expect(getMoods()).toEqual(["Ostile"]);
    rerender(view(50));
    expect(getMoods()).toEqual(["Infelice"]);
    const tip = document.querySelector(".member-permanence-tip");
    expect(tip).toHaveTextContent("La Reputazione del Network riduce il rischio");
    expect(tip).not.toHaveTextContent("Chat di Gruppo");
  });

  it("explains partial course protection, the group chat and the Mediator without changing the mood", () => {
    const initial = createInitialState(1_000);
    const state: GameState = {
      ...initial,
      school: { ...initial.school, activeMembers: 500, currentMonth: 21 },
      contacts: [{
        ...initial.contacts[0], status: "enrolled", enrolledMonth: 9, rarity: "rare",
        forms: ["form-2"], lastFormTrainingYear: 2,
      }],
      upgrades: { ...initial.upgrades, "group-chat": 1 },
    };
    const view = (state: GameState) => (
      <PeopleView state={state} onAssign={() => undefined} onStartTraining={() => undefined} />
    );
    const { rerender } = render(view(state));
    const tip = () => document.querySelector(".member-permanence-tip");
    expect(getMoods()).toEqual(["Felice"]);
    expect(tip()).toHaveTextContent("probabilmente rinnoverà");
    expect(tip()).toHaveTextContent("Il corso iniziato quest’anno e la Chat di Gruppo riducono il rischio");
    expect(tip()).not.toHaveTextContent(/Forma 2|Raro/);
    const tableText = tip()?.textContent;
    fireEvent.click(screen.getByRole("button", { name: /Schede/ }));
    expect(document.querySelector(".member-card .member-permanence-tip")?.textContent).toBe(tableText);
    fireEvent.click(screen.getByRole("button", { name: /Tabella/ }));

    rerender(view({ ...state, narrative: { ...state.narrative, mediatorSchoolYear: 2 } }));
    expect(getMoods()).toEqual(["Felice"]);
    expect(tip()).toHaveTextContent("Grazie al Mediatore, a fine giugno tutti rinnoveranno.");
  });

  it("shows the weapon selector after Course Y", () => {
    const initial = createInitialState(1_000);
    const enrolled = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: ["form-1", "course-x", "form-2", "course-y"] as FormId[],
      formBranchPreferences: ["Spada Lunga", "Staffa"] as Array<"Spada Lunga" | "Staffa">,
    };
    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1, euros: 600 },
          contacts: initial.contacts.map((contact) =>
            contact.id === enrolled.id ? enrolled : contact,
          ),
          unlocks: { ...initial.unlocks, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    // jsdom nasconde il menu chiuso e non sa aprirlo: lo si interroga come contenuto nascosto.
    const trainingPicker = screen.getByRole("listbox", { hidden: true });
    expect(trainingPicker).toHaveAttribute(
      "aria-label",
      `Formazione per ${enrolled.firstName} ${enrolled.lastName}`,
    );
    expect(screen.queryByRole("combobox", {
      name: `Formazione per ${enrolled.firstName} ${enrolled.lastName}`,
    })).not.toBeInTheDocument();
    const staffOption = within(trainingPicker).getByRole("option", { name: /Forma 3 Staffa/, hidden: true });
    fireEvent.click(staffOption);
    expect(staffOption).toHaveAttribute("aria-selected", "true");
  });

  it("shows the summer break instead of allowing Form training in July", () => {
    const initial = createInitialState(1_000);
    const enrolled = { ...initial.contacts[0], status: "enrolled" as const };
    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1, currentMonth: 7 },
          contacts: initial.contacts.map((contact) =>
            contact.id === enrolled.id ? enrolled : contact,
          ),
          unlocks: { ...initial.unlocks, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={() => undefined}
      />,
    );

    expect(screen.getByText("Pausa estiva")).toBeVisible();
    expect(screen.getByText("Le Forme riprendono a settembre")).toBeVisible();
    expect(screen.queryByRole("combobox", { name: /Formazione per/ })).not.toBeInTheDocument();
  });

  it("allows an instructor who already trained this year to study during summer while teaching", () => {
    const initial = createInitialState(1_000);
    const instructor = {
      id: "summer-instructor",
      contactId: initial.contacts[0].id,
      displayName: "Istruttore Estivo",
      joinedAt: 1_000,
      forms: ["form-1"] as FormId[],
      instructorForms: ["form-1"] as FormId[],
      assignment: "instructor" as const,
      rarity: "legendary" as const,
      lastFormTrainingYear: 1,
    };
    const student = {
      ...initial.contacts[1],
      status: "enrolled" as const,
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 31_000,
        instructorId: instructor.id,
      },
    };
    const onStartTraining = vi.fn();
    render(
      <PeopleView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 1, currentMonth: 19, euros: 5_000 },
          contacts: initial.contacts.map((contact) =>
            contact.id === student.id ? student : contact,
          ),
          collaborators: [instructor],
          unlocks: { ...initial.unlocks, collaborators: true, forms: true },
        }}
        onAssign={() => undefined}
        onStartTraining={onStartTraining}
      />,
    );

    // Not Corso X: it has no instructor course since 13/10.
    const region = screen.getByRole("region", { name: "Collaboratori delle Onde" });
    expect(within(region).getByRole("img", { name: /Forma 2/ })).toBeVisible();
    expect(within(region).getByRole("button", { name: /Impara e abilita/ })).toBeEnabled();
    fireEvent.click(within(region).getByRole("button", { name: /Impara e abilita/ }));

    expect(onStartTraining).toHaveBeenCalledWith(instructor.id, "form-2");
  });
});
