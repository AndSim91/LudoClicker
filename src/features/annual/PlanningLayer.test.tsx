import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createInitialCollaboratorMastery } from "../../content/mastery";
import { GAME_CONFIG } from "../../game/config";
import { createInitialState } from "../../game/engine";
import { collectFees } from "../../game/membershipFlow";
import { PHONE_QUERY } from "../../shared/usePhone";
import { AnnualReportLayer } from "./AnnualReportLayer";
import { PlanningLayer } from "./PlanningLayer";

afterEach(cleanup);

function august() {
  let state = createInitialState(0);
  state = { ...state, school: { ...state.school, activeMembers: 20, peakActiveMembers: 20 } };
  state = collectFees(state, state.school.nextFeeAt + 6 * GAME_CONFIG.gameMonthMs, 1);
  return {
    ...state,
    school: { ...state.school, euros: 5_000 },
    upgrades: { ...state.upgrades, "official-supplier": 1 },
  };
}

describe("Fine anno su telefono", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("riporta gli anni una sola volta e conserva il confronto completo nelle materie", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === PHONE_QUERY }));
    const state = august();
    const report = state.annual!.report!;
    report.schoolYear = 2;
    report.previousNumbers = { teaching: 1.2 };
    report.previousGrades = { teaching: "A" };
    report.cancelledTrials = 3;
    render(<PlanningLayer state={state} now={0} onConfirm={vi.fn()} />);
    expect(screen.getAllByText("Anno 1")).toHaveLength(1);
    expect(screen.getAllByText("Anno 2")).toHaveLength(1);
    expect(screen.getByText("1,20")).toBeVisible();
    expect(screen.getByText(/3 prove annullate per mancanza di spade/)).toBeVisible();
    const previous = screen.getByText("Anno 1 · 1,20 Forme per iscritto · Voto A");
    expect(previous).not.toBeVisible();
    fireEvent.click(screen.getByText("Didattica"));
    expect(previous).toBeVisible();
  });

  it("mantiene la bozza, aggiorna il saldo e conferma solo le voci rimaste", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === PHONE_QUERY }));
    const state = august();
    const onConfirm = vi.fn();
    const onChange = vi.fn();
    render(<PlanningLayer state={state} now={0} onConfirm={onConfirm} planningToggle={{ enabled: true, onChange }} />);
    expect(screen.getAllByText("Materia")).toHaveLength(1);
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Impostazioni di fine anno" }));
    fireEvent.click(screen.getByRole("switch", { name: "Pianificazione a fine anno" }));
    expect(onChange).toHaveBeenCalledWith(false);
    fireEvent.click(screen.getByRole("button", { name: /Pianifica l’anno/ }));
    const add = screen.getByRole("button", { name: "Aggiungi una spada" });
    const balance = screen.getByText("Restano");
    const initial = balance.textContent;
    fireEvent.click(add);
    expect(balance.textContent).not.toBe(initial);
    fireEvent.click(screen.getByRole("button", { name: "Togli una spada" }));
    expect(balance.textContent).toBe(initial);
    fireEvent.click(add);
    fireEvent.click(screen.getByRole("button", { name: /Upgrade/, expanded: false }));
    fireEvent.click(screen.getByRole("button", { name: /Compra il prossimo/ }));
    fireEvent.click(screen.getByRole("button", { name: "Indietro" }));
    fireEvent.click(screen.getByRole("tab", { name: "Pianificazione" }));
    fireEvent.click(screen.getByRole("button", { name: "Rivedi la spesa" }));
    expect(screen.getByText(/^Upgrade · /)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Togli Spade nuove acquistate ×1/ }));
    expect(state.school.euros).toBe(5_000);
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Conferma il piano" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onConfirm.mock.calls[0][0].swords).toBe(0);
    expect(onConfirm.mock.calls[0][0].upgrades).toHaveLength(1);
  });

  it("apre le sezioni indicate dal tutorial anche quando la pagina resta la stessa", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === PHONE_QUERY }));
    const props = { state: august(), now: 0, onConfirm: vi.fn(), planningToggle: { enabled: true, onChange: vi.fn() } };
    const step = (...focusRegions: string[]) => <PlanningLayer {...props} page="plan" focusRegions={focusRegions} />;
    const { rerender } = render(step("planning-sis"));
    expect(screen.getByRole("button", { name: "Corsi SIS", expanded: true })).toBeVisible();
    rerender(step("planning-swords"));
    expect(screen.getByRole("button", { name: "Aggiungi una spada" })).toBeVisible();
    rerender(step("planning-funds", "planning-forecast"));
    expect(screen.getByRole("img", { name: /Entrate previste/ })).toBeVisible();
    expect(screen.getByText("Fondi oggi")).toBeVisible();
    rerender(step("planning-toggle", "planning-confirm"));
    expect(screen.getByRole("switch")).toBeVisible();
    expect(props.onConfirm).not.toHaveBeenCalled();
  });
});

describe("PlanningLayer", () => {
  it("programma solo la riparazione completa e la applica alla conferma", () => {
    const state = august();
    state.equipment.damagedSwords = 2;
    state.equipment.availableSwords = 4;
    state.school.euros = 400;
    const onConfirm = vi.fn();
    const { rerender } = render(<PlanningLayer state={state} now={0} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("tab", { name: "Pianificazione" }));
    expect(screen.getByRole("button", { name: /Servono 500\s€ per la riparazione completa/ })).toBeDisabled();
    expect(screen.queryByText(/Riparazione parziale/)).not.toBeInTheDocument();

    const funded = { ...state, school: { ...state.school, euros: 500 } };
    rerender(<PlanningLayer state={funded} now={0} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: /Programma riparazione · 500/ }));
    expect(screen.getByText("Riparazione in programma")).toBeVisible();
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Conferma il piano" }));
    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ repair: true }));
  });

  it("keeps the same planning window and keyboard focus when switching between grades and plan", () => {
    const onConfirm = vi.fn();
    render(<PlanningLayer state={august()} now={0} onConfirm={onConfirm} />);
    const dialog = screen.getByRole("dialog", { name: "Pianificazione delle Onde" });
    const grades = screen.getByRole("tab", { name: "Pagella", selected: true });
    const plan = screen.getByRole("tab", { name: "Pianificazione" });
    fireEvent.keyDown(grades, { key: "ArrowRight" });
    expect(plan).toHaveFocus();
    expect(screen.getByRole("dialog")).toBe(dialog);
    expect(screen.getByRole("button", { name: "Conferma il piano" })).toBeVisible();
    fireEvent.keyDown(plan, { key: "Home" });
    expect(grades).toHaveFocus();
    expect(screen.getByText("Iscrizioni")).toBeVisible();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("shows the pagella, then the plan, and confirms what was planned", () => {
    const onConfirm = vi.fn();
    render(<PlanningLayer state={august()} now={0} onConfirm={onConfirm} />);
    expect(screen.getByText("Iscrizioni")).toBeVisible();
    expect(screen.queryByText(/Ammesso/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pianifica il nuovo anno" }));
    // Forme ancora chiuse: la SIS è solo «Prossimamente».
    expect(screen.getByText("Prossimamente")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Acquista 1 spada/ }));
    expect(screen.getByText("Spade nuove acquistate ×1")).toBeVisible();
    expect(screen.getByText("Spese provvisorie ancora da confermare")).toBeVisible();

    // Upgrade nella Pianificazione: the cheapest node joins the provisional voci.
    fireEvent.click(screen.getByRole("button", { name: /Compra il prossimo/ }));
    expect(screen.getByText(/^Upgrade · /)).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /Indietro/ }));
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("tab", { name: "Pianificazione" }));
    expect(screen.getByText("Spade nuove acquistate ×1")).toBeVisible();
    expect(screen.getByText(/^Upgrade · /)).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Conferma il piano" }));
    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ courses: [], repair: false, swords: 1 }));
    expect(onConfirm.mock.calls[0][0].upgrades).toHaveLength(1);
  });

  function openInstructorPlan() {
    const state = august();
    state.unlocks.forms = true;
    state.school.euros = 100_000;
    state.collaborators = state.contacts.slice(0, 3).map((contact) => ({
      id: `instructor-${contact.id}`, contactId: contact.id, displayName: contact.firstName, joinedAt: 1,
      forms: ["form-1", "course-x", "form-2"], instructorForms: ["form-1"], formBranchPreferences: [],
      assignment: "instructor", mastery: createInitialCollaboratorMastery(), rarity: "ultra-rare",
    }));
    const onConfirm = vi.fn();
    render(<PlanningLayer state={state} now={5000} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("tab", { name: "Pianificazione" }));
    return onConfirm;
  }

  it.each(["Enter", " "])("does not add an instructor when pressing %j on the minus button", (key) => {
    openInstructorPlan();
    const course = screen.getByRole("button", { name: "Iscrivi un candidato al Corso Istruttori" });
    fireEvent.keyDown(course, { key });
    const minus = screen.getByRole("button", { name: "Un partecipante in meno" });
    expect(minus).toBeEnabled();
    // jsdom does not synthesize the native button click after keydown.
    expect(fireEvent.keyDown(minus, { key })).toBe(true);
    fireEvent.click(minus);
    expect(minus).toBeDisabled();
    expect(screen.getByText("Nessuna spesa in programma.")).toBeVisible();
  });

  it("retains the instructor course in the draft when the pagella is revisited", () => {
    const onConfirm = openInstructorPlan();
    fireEvent.click(screen.getByRole("button", { name: "Iscrivi un candidato al Corso Istruttori" }));
    fireEvent.click(screen.getByRole("tab", { name: /Pagella/ }));
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Pianifica il nuovo anno" }));
    fireEvent.click(screen.getByRole("button", { name: "Conferma il piano" }));
    expect(onConfirm.mock.calls[0][0].courses).toEqual([{ formId: "form-2", track: "instructor", count: 1 }]);
  });

  it("opens the Report annuale on the year so far, without grades", () => {
    const close = vi.fn();
    render(<AnnualReportLayer state={august()} now={0} onClose={close} />);
    expect(screen.getByRole("tab", { name: "Panoramica", selected: true })).toBeVisible();
    expect(screen.queryByLabelText(/^Voto /)).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("tab", { name: "Panoramica" }), { key: "End" });
    expect(screen.getByRole("tab", { name: "Ultima pagella", selected: true })).toHaveFocus();
    expect(screen.getAllByLabelText(/^Voto /).length).toBeGreaterThan(0);
    expect(screen.queryByText("Pianifica il nuovo anno")).not.toBeInTheDocument();
    expect(screen.getByText("Nessun piano confermato.")).toBeVisible();
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(close).toHaveBeenCalledOnce();
  });

  it("shows a confirmed plan in read-only mode and returns to the archived grades", () => {
    const state = august();
    state.annual!.report!.plan = { courses: [], swordsBought: 2, repaired: false, upgrades: 1, spent: 665, borrowed: 0 };
    render(<AnnualReportLayer state={state} now={0} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("tab", { name: "Ultima pagella" }));
    fireEvent.click(screen.getByRole("button", { name: "Piano di luglio" }));
    expect(screen.getByText("2 spade nuove")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Conferma il piano" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Torna alla pagella" }));
    expect(screen.getByText("Iscrizioni")).toBeVisible();
  });

  it("keeps the first year readable before a pagella exists", () => {
    render(<AnnualReportLayer state={createInitialState(0)} now={0} onClose={vi.fn()} />);
    expect(screen.queryByRole("tab", { name: "Ultima pagella" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Andamento" }));
    expect(screen.getByText("Iscrizioni")).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Tornei" }));
    expect(screen.getByText(/Nessun torneo disputato/)).toBeVisible();
  });
});
