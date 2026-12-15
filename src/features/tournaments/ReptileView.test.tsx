import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialCollaboratorMastery } from "../../content/mastery";
import { createInitialState } from "../../game/engine";
import { GAME_CONFIG } from "../../game/config";
import { organizeReptile } from "../../game/reptilePreparation";
import type { Collaborator, GameState } from "../../game/types";
import { ReptileView } from "./ReptileView";

afterEach(cleanup);

function collaborator(id: string, assignment: Collaborator["assignment"]): Collaborator {
  return {
    id,
    contactId: `contact-${id}`,
    displayName: `Collaboratore ${id}`,
    joinedAt: 1_000,
    forms: [],
    instructorForms: [],
    technicianForms: [],
    formBranchPreferences: [],
    assignment,
    mastery: createInitialCollaboratorMastery(),
    rarity: "ultra-rare",
  };
}

function unlockedState(): GameState {
  const state = createInitialState(1_000, "Manager");
  return {
    ...state,
    school: { ...state.school, euros: 20_000 },
    collaborators: [
      collaborator("A", "writing"),
      collaborator("B", "equipment"),
      collaborator("D", "events"),
    ],
    tournaments: {
      ...state.tournaments,
      reptile: { ...state.tournaments.reptile, unlocked: true },
    },
  };
}

const handlers = () => ({
  onOrganize: vi.fn(),
  onOpenSchool: vi.fn(),
  onCancel: vi.fn(),
  onPlayMinigame: vi.fn(),
  onOpenTutorial: vi.fn(),
  onReplayDay: vi.fn(),
});

describe("ReptileView", () => {
  it("spiega il blocco del debito anche con fondi sufficienti", () => {
    const state = unlockedState();
    state.debt = { principal: 1_000, monthsLeft: 0, firstMonth: 1 };
    render(<ReptileView state={state} {...handlers()} />);
    expect(screen.getByRole("button", { name: /Organizza comunque/ })).toBeDisabled();
    expect(screen.getByText(/Salda il debito scaduto/)).toBeVisible();
    expect(screen.queryByText(/Puoi già prenotare/)).not.toBeInTheDocument();
  });

  it("mostra il requisito nazionale finché l'Open è bloccato", () => {
    render(<ReptileView state={createInitialState(1_000, "Manager")} {...handlers()} />);
    expect(screen.getByRole("heading", { name: "Torneo Reptile" })).toBeVisible();
    expect(screen.getByText(/Vinci il Torneo Nazionale sia in Arena sia in Stile/)).toBeVisible();
  });

  it("organizza con un clic, senza stepper né menu per collaboratore", () => {
    const actions = handlers();
    render(<ReptileView state={unlockedState()} {...actions} />);
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByText("Da fissare")).toBeVisible();
    expect(screen.getByText("Senza incaricati · Istruttori")).toBeVisible();
    expect(screen.getByText(/Spade libere oggi/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Gestisci collaboratori" }));
    expect(actions.onOpenSchool).toHaveBeenCalledOnce();
    expect(actions.onOrganize).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^Organizza comunque ·/ }));
    expect(actions.onOrganize).toHaveBeenCalledOnce();
  });

  it("mostra il saldo previsto e le conseguenze prima di spostare un collaboratore", () => {
    const state = unlockedState();
    state.unlocks.forms = true;
    state.collaborators.push(collaborator("C", null));
    const actions = handlers();
    const onAssign = vi.fn();
    render(<ReptileView state={state} {...actions} onAssign={onAssign} />);

    expect(screen.getByText(/Dopo l’affitto/)).toHaveTextContent("10.000 €");
    fireEvent.click(screen.getByRole("button", { name: "Assegna qui" }));
    const confirm = screen.getByRole("button", { name: "Conferma incarico" });
    expect(confirm).toBeDisabled();
    const person = screen.getByRole("combobox", { name: "Collaboratore da assegnare" });
    fireEvent.change(person, { target: { value: "D" } });
    expect(screen.getByText(/Eventi resterà scoperto/)).toBeVisible();
    expect(screen.getByText(/evento automatico in corso/)).toBeVisible();
    expect(onAssign).not.toHaveBeenCalled();
    fireEvent.change(person, { target: { value: "C" } });
    expect(screen.queryByText(/resterà scoperto/)).not.toBeInTheDocument();
    fireEvent.click(confirm);
    expect(onAssign).toHaveBeenCalledWith("C", "instructor");
    expect(actions.onOrganize).not.toHaveBeenCalled();
  });

  it("permette di scegliere il settore anche dopo la prenotazione", () => {
    const state = unlockedState();
    state.unlocks.forms = true;
    state.collaborators[1].assignment = null;
    const onAssign = vi.fn();
    render(<ReptileView state={organizeReptile(state, 1_000)} {...handlers()} onAssign={onAssign} />);
    fireEvent.click(screen.getByRole("button", { name: "Assegna qui" }));
    fireEvent.change(screen.getByLabelText("Settore da coprire"), { target: { value: "instructors" } });
    fireEvent.change(screen.getByLabelText("Collaboratore da assegnare"), { target: { value: "B" } });
    fireEvent.click(screen.getByRole("button", { name: "Conferma incarico" }));
    expect(onAssign).toHaveBeenCalledWith("B", "instructor");
  });

  it("rispetta i ruoli bloccati e rimanda alla Scuola per le quote automatiche", () => {
    const state = unlockedState();
    const actions = handlers();
    const onAssign = vi.fn();
    const { rerender } = render(<ReptileView state={state} {...actions} onAssign={onAssign} />);
    expect(screen.queryByRole("button", { name: "Assegna qui" })).toBeNull();
    state.unlocks.forms = true;
    state.collaboratorManagement.automaticShares = { events: 1 };
    rerender(<ReptileView state={{ ...state }} {...actions} onAssign={onAssign} />);
    expect(screen.getByText(/Assegnazione automatica attiva/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Assegna qui" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Gestisci collaboratori" }));
    expect(actions.onOpenSchool).toHaveBeenCalledOnce();
    expect(onAssign).not.toHaveBeenCalled();
  });

  it("distingue il personale dal materiale e mantiene il limite di spesa", () => {
    const state = unlockedState();
    state.school.euros = 9999;
    state.collaborators.push(collaborator("C", "instructor"));
    state.equipment.totalSwords = state.equipment.availableSwords = 23;
    render(<ReptileView state={state} {...handlers()} />);
    expect(screen.getByText("Tutti i settori sono coperti")).toBeVisible();
    expect(screen.getByText(/Al ritmo attuale la gara/)).toBeVisible();
    expect(screen.getByText("Spade libere oggi · 23 su 32")).toBeVisible();
    expect(screen.getByText(/Ne mancano 9/)).toBeVisible();
    expect(screen.queryByText(/Dopo l’affitto/)).toBeNull();
    expect(screen.getByText(/Fondi insufficienti/)).toBeVisible();
    expect(screen.getByRole("button", { name: /^Organizza ·/ })).toBeDisabled();
  });

  it("distingue il massimo della preparazione dalla penalità e offre l’allenamento", () => {
    const state = organizeReptile(unlockedState(), 1000);
    state.equipment.totalSwords = state.equipment.availableSwords = 23;
    for (const bar of Object.values(state.tournaments.reptile.activeEdition!.bars)) {
      bar.progress = bar.required;
      bar.completedAfterMs = GAME_CONFIG.gameMonthMs;
    }
    const actions = handlers();
    render(<ReptileView state={state} {...actions} />);
    expect(screen.getByText("Preparazione al massimo")).toBeVisible();
    expect(screen.getByText("86 → 86")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Gioca" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Allenati" }));
    expect(actions.onOpenTutorial).toHaveBeenCalledOnce();
    expect(actions.onPlayMinigame).not.toHaveBeenCalled();
  });

  it("mostra l’effetto del tentativo già giocato e consente solo allenamento se poi si arriva a 100", () => {
    const state = organizeReptile(unlockedState(), 1000);
    const edition = state.tournaments.reptile.activeEdition!;
    edition.minigame = { ...edition.minigame, status: "completed", bonusPercent: 5 };
    state.equipment.totalSwords = state.equipment.availableSwords = 23;
    const actions = handlers();
    for (const bar of Object.values(edition.bars)) {
      bar.progress = bar.required;
      bar.completedAfterMs = 6 * GAME_CONFIG.gameMonthMs;
    }
    const { rerender } = render(<ReptileView state={state} {...actions} />);
    expect(screen.getByText("43 → 45")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Gioca" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Allenati" })).toBeNull();

    for (const bar of Object.values(edition.bars)) bar.completedAfterMs = GAME_CONFIG.gameMonthMs;
    rerender(<ReptileView state={{ ...state }} {...actions} />);
    expect(screen.getByText("86 → 86")).toBeVisible();
    expect(screen.getByText("Tentativo usato")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Allenati" }));
    expect(actions.onOpenTutorial).toHaveBeenCalledOnce();
    expect(actions.onPlayMinigame).not.toHaveBeenCalled();
  });

  it("in preparazione mostra le barre, la barra ferma, il minigioco e annulla con conferma", () => {
    const actions = handlers();
    const organized = organizeReptile(unlockedState(), 1_000);
    render(<ReptileView state={organized} {...actions} />);
    expect(screen.getAllByRole("progressbar")).toHaveLength(4);
    expect(screen.getByText(/Settori scoperti · Istruttori/)).toBeVisible();
    expect(screen.getByText(/La stima sarà disponibile/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Tutorial" }));
    expect(actions.onOpenTutorial).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Gioca" }));
    expect(actions.onPlayMinigame).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: /Annulla il torneo/ }));
    expect(actions.onCancel).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Sì, annulla" }));
    expect(actions.onCancel).toHaveBeenCalledOnce();
  });
});
