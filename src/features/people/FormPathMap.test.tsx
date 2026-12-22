import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GameStateProvider } from "../../game/GameStateContext";
import { syncCourseXTitles } from "../../game/courseXTitles";
import { createInitialState } from "../../game/initialState";
import { FormCoverageMap, FormPathMap } from "./FormPathMap";
import { FormLogoStrip } from "./PersonPresentation";

afterEach(cleanup);

describe("Rami della scheda Istruttori", () => {
  it("mostra il Corso X dell'istruttore anche da allievo solo dopo lo sblocco", () => {
    const state = createInitialState(1_000);
    const person = syncCourseXTitles({ forms: ["form-1", "form-2"], instructorForms: ["form-1", "form-2"] });
    const map = <FormPathMap {...person} />;
    const view = render(<GameStateProvider state={state}>{map}</GameStateProvider>);
    expect(screen.getByLabelText("Forme conosciute: Forma 1, Forma 2")).toBeInTheDocument();
    expect(screen.queryByTitle(/Corso X/)).toBeNull();
    const upgraded = { ...state, upgrades: { ...state.upgrades, "project-x": 1 } };
    view.rerender(<GameStateProvider state={upgraded}>{map}</GameStateProvider>);
    expect(screen.getByTitle("Corso X · Attestato da istruttore")).toHaveClass("is-instructor", "is-learned");
    expect(screen.getByLabelText("Forme conosciute: Forma 1, Corso X, Forma 2")).toBeInTheDocument();
  });

  it("mostra lo sblocco del Corso X anche se le Forme della persona non cambiano", () => {
    const state = createInitialState(1_000);
    const map = <FormPathMap forms={["form-1"]} />;
    const view = render(<GameStateProvider state={state}>{map}</GameStateProvider>);
    expect(screen.queryByTitle("Corso X · da fare")).toBeNull();
    const upgraded = { ...state, upgrades: { ...state.upgrades, "project-x": 1 } };
    view.rerender(<GameStateProvider state={upgraded}>{map}</GameStateProvider>);
    expect(screen.getByTitle("Corso X · da fare")).toBeInTheDocument();
  });

  it("disegna Corso X tra F1 e F2 anche nella scheda Istruttori", () => {
    const { container } = render(
      <FormCoverageMap
        trunkAbove={<span>Arena Tecnica</span>}
        counts={new Map()}
        activity={new Map()}
        showTechnicians
      />,
    );
    const labels = container.querySelectorAll(".form-path-trunk .form-cover-label");
    expect(Array.from(labels, label => label.textContent)).toEqual(["F1", "CX", "F2", "CY"]);
  });

  it("riduce solo i conteggi delle Forme con almeno tre cifre, anche per chi è in corso", () => {
    const counts = { instructors: 99, technicians: 45, studyingInstructors: 0, studyingTechnicians: 0 };
    render(
      <FormCoverageMap
        trunkAbove={<span>Arena Tecnica</span>}
        counts={new Map([
          ["form-1", counts],
          ["form-2", { ...counts, instructors: 100 }],
          ["course-y", { ...counts, studyingInstructors: 100 }],
        ])}
        activity={new Map()}
        showTechnicians
      />,
    );

    const numbers = (label: string) => screen.getByText(label).closest(".form-cover-numbers");
    expect(numbers("F1")).not.toHaveClass("is-compact");
    expect(numbers("F2")).toHaveClass("is-compact");
    expect(numbers("CY")).toHaveClass("is-compact");
    expect(numbers("CY")).toHaveTextContent("99+100");
  });

  it("affianca a ogni arma la sua sigla e illumina solo i tratti insegnabili", () => {
    const qualified = { instructors: 2, technicians: 1, studyingInstructors: 0, studyingTechnicians: 0 };
    const { container } = render(
      <FormCoverageMap
        trunkAbove={<span>Arena Tecnica</span>}
        counts={new Map([
          ["form-3-long", qualified],
          ["form-4-long", qualified],
          ["form-5-long", qualified],
          ["form-3-staff", qualified],
          ["form-3-double", { ...qualified, instructors: 0, technicians: 0, studyingInstructors: 1 }],
        ])}
        activity={new Map()}
        showTechnicians
      />,
    );

    for (const [label, kind, blades] of [["Long", "long", 1], ["Staff", "staff", 1], ["Dual", "dual", 2]] as const) {
      expect(screen.getByText(label).querySelectorAll(`.sport-light.is-${kind}`)).toHaveLength(blades);
    }
    expect(screen.getAllByText("F3")).toHaveLength(3);
    const [start, end] = container.querySelectorAll(".form-path-fork");
    expect(start.querySelector(".is-long")).toBeInTheDocument();
    expect(start.querySelector(".is-staff")).toBeInTheDocument();
    expect(start.querySelector(".is-dual")).toBeNull();
    expect(end.querySelector(".is-long")).toBeInTheDocument();
    expect(end.querySelector(".is-staff")).toBeNull();
  });

  it("mantiene compatta la mappa selezionabile della pianificazione", () => {
    const { container } = render(
      <FormCoverageMap counts={new Map()} activity={new Map()} showTechnicians={false}
        selected="form-3-long" onSelect={() => undefined} />,
    );
    expect(screen.getByTitle("Spada Lunga")).toHaveTextContent("L");
    expect(container.querySelector(".form-path-fork")).toBeNull();
    expect(screen.getByRole("button", { pressed: true })).toHaveAttribute("title", "Forma 3 Spada Lunga · 0 Istruttori");
    expect(screen.queryByTitle(/^Corso X/)).toBeNull();
    expect(screen.getAllByRole("button")[1]).toHaveAttribute("title", "Forma 2 · 0 Istruttori");
  });
});

describe("Istruttori in e-Learning", () => {
  const E_LEARNING = "Forma 1 · Attestato da istruttore (e-Learning) · in attesa di un Tecnico";

  it("Onde: Wi-Fi on the e-Learning Form, plain notch elsewhere, none once Tecnico", () => {
    render(
      <FormPathMap
        forms={["form-1", "form-2", "course-y"]}
        instructorForms={["form-1", "form-2", "course-y"]}
        technicianForms={["course-y"]}
        eLearningForms={["form-1", "course-y"]}
      />,
    );
    expect(screen.getByTitle(E_LEARNING)).toHaveClass("is-instructor", "is-elearning");
    expect(screen.getByTitle("Forma 2 · Attestato da istruttore")).not.toHaveClass("is-elearning");
    expect(screen.getByTitle("Corso Y · Qualifica da Tecnico")).not.toHaveClass("is-elearning");
  });

  it("Outlook strip: half dot class and the same tooltip", () => {
    const { container } = render(
      <FormLogoStrip forms={["form-1"]} instructorForms={["form-1"]} eLearningForms={["form-1"]} />,
    );
    expect(screen.getByTitle(E_LEARNING)).toBeInTheDocument();
    expect(container.querySelector(".form-instructor-crown")).toHaveClass("is-elearning");
  });
});
