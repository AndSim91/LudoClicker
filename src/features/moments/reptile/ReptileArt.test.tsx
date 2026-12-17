import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GYM_SABER_COLORS } from "../../../content/gymStages";
import { addAdminMembers } from "../../../game/adminFlow";
import { createInitialState } from "../../../game/engine";
import { applyReptileResult } from "../../../game/reptileFlow";
import { organizeReptile } from "../../../game/reptilePreparation";
import { simulateReptileTournament } from "../../../game/reptileSimulation";
import { MOMENT_DURATION_MS, MomentLayer } from "../MomentLayer";
import { describeGenericMoment, describeMoment } from "../momentContent";
import { reptileWinners, SAMPLE_PAIR } from "./winners";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.documentElement.classList.remove("reduce-motion");
});

function victory() {
  const state = addAdminMembers(createInitialState(1000, "Test"), 2);
  state.school.euros = 20000;
  state.tournaments.reptile.unlocked = true;
  const [a, b] = state.contacts.filter(c => c.status === "enrolled");
  a.forms = ["form-1"];
  b.forms = ["form-1", "course-y", "form-4-long"];
  b.rarity = "legendary";
  const organized = organizeReptile(state, 1100);
  const { result } = simulateReptileTournament(organized, 1200)!;
  const home = result.teams.find(t => t.home)!;
  result.podiumTeamIds[0] = home.id;
  return applyReptileResult(organized, result, 1200);
}

it("premia i due vincitori in divisa e accende le lame solo dopo l'ingresso", () => {
  vi.useFakeTimers();
  const state = victory();
  const [a, b] = state.tournaments.reptile.hall[0].athleteNames;
  const { container } = render(<MomentLayer state={state} momentKey="victory:reptile" onDismiss={vi.fn()} />);
  expect(screen.getByText(`Titolo per ${a} e ${b}`)).toBeVisible();
  expect(container.querySelectorAll(".reptile-winner .athlete-figure")).toHaveLength(2);
  expect(container.querySelector('[data-uniform="novice"]')).toBeInTheDocument();
  expect(container.querySelector('[data-uniform="academic"]')).toBeInTheDocument();
  expect(container.querySelector(".sport-glow")).toBeNull();
  act(() => vi.advanceTimersByTime(MOMENT_DURATION_MS));
  expect(container.querySelectorAll(".sport-glow")).toHaveLength(2);
  for (const color of [GYM_SABER_COLORS.common, GYM_SABER_COLORS.legendary]) {
    expect(container.querySelector(`.sport-light[color="${color}"]`)).toBeInTheDocument();
  }
  expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
});

it("mantiene il primo titolo se cambia il torneo e ignora riepiloghi di altre stagioni", () => {
  const state = victory();
  const { hall, latestRecap } = state.tournaments.reptile;
  hall.push({ ...hall[0], superba: true, schoolYear: hall[0].schoolYear + 1, athleteNames: ["Altra", "Squadra"] });
  latestRecap!.schoolYear++;
  expect(describeMoment(state, "victory:reptile").title).toBe("Il Reptile è nostro");
  expect(reptileWinners(state)).toMatchObject({ names: hall[0].athleteNames, pair: SAMPLE_PAIR });
  const replay = describeGenericMoment(state, "victory:reptile");
  expect(replay.body).not.toContain(hall[0].athleteNames[0]);
});

it("con movimento ridotto mostra subito il logo della Superba se è la prima vittoria della scuola", () => {
  document.documentElement.classList.add("reduce-motion");
  const state = victory();
  Object.assign(state.tournaments.reptile.hall[0], { superba: true, logoYear: 2025 });
  const { container } = render(<MomentLayer state={state} momentKey="victory:reptile" onDismiss={vi.fn()} />);
  expect(screen.getByRole("dialog", { name: "La Superba è nostra" })).toHaveClass("is-finished");
  expect(container.querySelector(".reptile-medal image")).toHaveAttribute("href", "/assets/superba/2025.webp");
  expect(container.querySelectorAll(".sport-glow")).toHaveLength(2);
});
