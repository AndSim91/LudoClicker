import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameTimeContext } from "../../game/GameTimeContext";
import { createInitialState } from "../../game/initialState";
import type { Collaborator, FormId, FormTraining, GameState } from "../../game/types";
import { TechnicianCourseControl, TrainingControl } from "./TrainingControl";

function instructor(
  id: string,
  forms: FormId[],
): Collaborator {
  return {
    id,
    contactId: "external-" + id,
    displayName: id,
    joinedAt: 1_000,
    forms: [...forms],
    instructorForms: [...forms],
    assignment: "instructor",
    rarity: "legendary",
  };
}

describe("TrainingControl active course", () => {
  afterEach(cleanup);

  function courseView(course: Partial<FormTraining> = {}) {
    const initial = createInitialState(24_000, "", false);
    const trainee = instructor("Giulia", ["form-1"]);
    return (
      <GameTimeContext.Provider value={{
        getNow: () => 24_000, getWallNow: () => 24_000, isPaused: true, speed: 1, updateIntervalMs: 1_000,
      }}>
        <TrainingControl
          variant="compact"
          personId={trainee.id}
          displayName={trainee.displayName}
          student={trainee}
          state={{ ...initial, unlocks: { ...initial.unlocks, forms: true } }}
          collaboratorsById={new Map()}
          course={{ formId: "form-1", trainingPhase: "instructor", startedAt: 0, completesAt: 100_000, ...course }}
          onStartTraining={vi.fn()}
        />
      </GameTimeContext.Provider>
    );
  }

  it("shows the emblem and the same progress on the ring and counter", () => {
    const { container } = render(courseView());
    expect(screen.getByText("Corso Istruttori")).toBeVisible();
    expect(screen.getByText("Forma 1")).toBeVisible();
    expect(container.querySelector("img")).toHaveAttribute("src", "/form-assets/logos/form-1.png");
    expect(container).toHaveTextContent("24%");
    const ring = screen.getByRole("progressbar", { name: "Formazione di Giulia" });
    expect(ring).toHaveAttribute("aria-valuenow", "24");
    expect(ring.querySelector("circle[pathLength]")).toHaveAttribute("stroke-dasharray", "24 100");
  });

  it("uses the current phase of a combined course and distinguishes the technical qualification", () => {
    const combined = { trainingTrack: "combined-instructor" } as const;
    const { container, rerender } = render(courseView({ ...combined, trainingPhase: "athlete" }));
    expect(container.querySelector(".training-progress.is-athlete")).toHaveTextContent("Corso Allievi");
    expect(screen.getByText("attestato incluso")).toBeVisible();
    rerender(courseView({ ...combined, trainingPhase: "instructor" }));
    expect(container.querySelector(".training-progress.is-instructor")).toHaveTextContent("Corso Istruttori");
    expect(screen.queryByText("attestato incluso")).toBeNull();
    rerender(courseView({ trainingPhase: "technician" }));
    expect(container.querySelector(".training-progress.is-technician")).toHaveTextContent("Corso Tecnico SIS");
  });

  it("shows the missing equipment instead of a misleading zero or moving bar", () => {
    const { container } = render(courseView({ status: "waitingForEquipment" }));
    expect(screen.getByText("In attesa di spade")).toBeVisible();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(container).not.toHaveTextContent("%");
  });

  it("does not reveal a locked Course X through its title or emblem", () => {
    const { container } = render(courseView({ formId: "course-x", trainingPhase: "athlete" }));
    expect(screen.getByText("Formazione precedente in corso")).toBeVisible();
    expect(container.querySelector("img")).toBeNull();
    expect(container).not.toHaveTextContent("Corso X");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "24");
  });
});

describe("TrainingControl Instructor students", () => {
  it("shows the Instructor discount when a qualified colleague can teach the next Form", () => {
    const initial = createInitialState(1_000, "", false);
    const teacher = instructor(
      "senior-instructor",
      ["form-1", "course-x", "form-2"],
    );
    const trainee = instructor(
      "junior-instructor",
      ["form-1", "course-x"],
    );
    const state: GameState = {
      ...initial,
      contacts: [],
      collaborators: [teacher, trainee],
      school: {
        ...initial.school,
        currentMonth: 9,
        euros: 10_000,
      },
      unlocks: {
        ...initial.unlocks,
        collaborators: true,
        forms: true,
      },
    };
    const collaboratorsById = new Map(
      state.collaborators.map((collaborator) => [collaborator.id, collaborator]),
    );

    render(
      <TrainingControl
        personId={trainee.id}
        displayName={trainee.displayName}
        student={trainee}
        state={state}
        collaboratorsById={collaboratorsById}
        onStartTraining={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: /Paga e avvia/ }))
      .toHaveTextContent("187,50");
  });

  it("shows every weapon branch after Course Y at Master of none level five", () => {
    const initial = createInitialState(1_000, "", false);
    const student = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: ["form-1", "course-x", "form-2", "course-y"] as FormId[],
      formBranchPreferences: ["Spada Lunga" as const],
      lastFormTrainingYear: 1,
    };
    const state: GameState = {
      ...initial,
      contacts: [student],
      school: {
        ...initial.school,
        activeMembers: 1,
        currentMonth: 21,
        euros: 10_000,
      },
      unlocks: { ...initial.unlocks, forms: true },
      upgrades: { ...initial.upgrades, "instructor-versatility": 5 },
    };

    render(
      <TrainingControl
        personId={student.id}
        displayName={`${student.firstName} ${student.lastName}`}
        student={student}
        state={state}
        collaboratorsById={new Map()}
        onStartTraining={vi.fn()}
      />,
    );

    expect(screen.getByRole("option", { name: /Forma 3 Spada Lunga/, hidden: true })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Forma 3 Staffa/, hidden: true })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Forma 3 Doppie Spade Corte/, hidden: true })).toBeInTheDocument();
  });

  it("highlights Instructor courses for Forms without school coverage", () => {
    const initial = createInitialState(1_000, "", false);
    const teacher = instructor("senior-instructor", ["form-1"]);
    const trainee = {
      ...instructor("junior-instructor", ["form-1", "course-x", "form-2"]),
      instructorForms: [] as FormId[],
    };
    const state: GameState = {
      ...initial,
      contacts: [],
      collaborators: [teacher, trainee],
      school: { ...initial.school, currentMonth: 9, euros: 10_000 },
      unlocks: { ...initial.unlocks, collaborators: true, forms: true },
      upgrades: { ...initial.upgrades, "project-x": 1 },
    };

    const view = render(
      <TrainingControl
        personId={trainee.id}
        displayName={trainee.displayName}
        student={trainee}
        state={state}
        collaboratorsById={new Map(state.collaborators.map((collaborator) => [collaborator.id, collaborator]))}
        onStartTraining={vi.fn()}
      />,
    );

    // Corso X has no instructor course (titles from Forma 1 + 2): Forma 2 is the uncovered one.
    expect(within(view.container).getByRole("button", { name: /Formazione per .*: Forma 2/ })).toBeVisible();
    expect(within(view.container).queryByRole("option", { name: /Corso X/, hidden: true })).toBeNull();
    expect(within(view.container).getByRole("option", { name: /Forma 1/, hidden: true })).not.toHaveClass("is-uncovered");
    expect(within(view.container).getByRole("option", { name: /Forma 1.*1 Istruttore qualificato/, hidden: true })).toBeInTheDocument();
    expect(within(view.container).getByRole("option", { name: /Corso Y.*Nessun Istruttore qualificato/, hidden: true })).toBeInTheDocument();
    const uncoveredInstructorOption = within(view.container).getByRole("option", { name: /Forma 2/, hidden: true });
    expect(uncoveredInstructorOption).toHaveClass("is-uncovered");
    fireEvent.click(uncoveredInstructorOption);
    expect(uncoveredInstructorOption).toHaveClass("is-selected", "is-uncovered");
    expect(within(view.container).getByText(/formazioni possibili, \d+ non copert[ae]/)).toBeVisible();
  });

  it("highlights Technician courses without technical coverage", () => {
    const initial = createInitialState(1_000, "", false);
    const coveredTechnician = {
      ...instructor("covered-technician", ["form-1"]),
      technicianForms: ["form-1"] as FormId[],
    };
    const candidate = {
      ...instructor("candidate-technician", ["form-1", "course-x", "form-2"]),
      technicianForms: [] as FormId[],
    };
    const state: GameState = {
      ...initial,
      contacts: [],
      collaborators: [coveredTechnician, candidate],
      school: { ...initial.school, euros: 10_000 },
      unlocks: { ...initial.unlocks, collaborators: true, forms: true },
      upgrades: {
        ...initial.upgrades,
        "instructor-versatility": 5,
        "sis-accreditation": 1,
        "project-x": 1,
      },
    };

    const view = render(
      <TechnicianCourseControl
        collaborator={candidate}
        state={state}
        onBookTechnicianCourse={vi.fn()}
      />,
    );

    fireEvent.click(within(view.container).getByRole("button", { name: /Corso Tecnici/ }));
    expect(within(view.container).getByRole("option", { name: /Forma 1/, hidden: true })).not.toHaveClass("is-uncovered");
    expect(within(view.container).getByRole("option", { name: /Forma 1.*1 Tecnico qualificato/, hidden: true })).toBeInTheDocument();
    // Corso X is never a Tecnico course: its title comes from Forma 1 + Forma 2.
    expect(within(view.container).queryByRole("option", { name: /Corso X/, hidden: true })).toBeNull();
    const uncoveredTechnicianOption = within(view.container).getByRole("option", { name: /Forma 2/, hidden: true });
    expect(uncoveredTechnicianOption).toHaveClass("is-uncovered");
    fireEvent.click(uncoveredTechnicianOption);
    expect(uncoveredTechnicianOption).toHaveClass("is-selected", "is-uncovered");
    expect(within(view.container).getByText(/formazioni possibili, \d+ non copert[ae]/)).toBeVisible();
  });
});
