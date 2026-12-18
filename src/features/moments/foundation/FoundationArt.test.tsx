import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { addAdminMembers } from "../../../game/adminFlow";
import { createInitialState, gameReducer } from "../../../game/engine";
import { getReachedMomentKeys } from "../../../game/moments";
import { MomentLayer } from "../MomentLayer";
import { describeFoundation, getFoundationSceneNumbers } from "../momentContent";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.documentElement.classList.remove("reduce-motion");
});

function career(count: number) {
  const state = createInitialState(1_000);
  state.school.name = "Ordine dei Venti";
  state.school.city = "Trieste";
  state.network.schoolCount = count;
  state.network.schools = Array.from({ length: count }, (_, i) => ({
    name: `Scuola ${i + 1}`, city: `Città ${i + 1}`, fame: 100 * (i + 1),
  }));
  return state;
}

it("porta in scena il passaggio reale dalla sesta sede alla settima e conserva la Fama archiviata", () => {
  vi.useFakeTimers();
  const before = addAdminMembers(career(5), 125);
  before.school.fame = 12_345;
  before.tournaments.nationalTitlesCurrentSchool = 1;
  before.moments = { seen: [...getReachedMomentKeys(before), "victory:national", "council"], queue: [] };
  const state = gameReducer(before, {
    type: "FOUND_SCHOOL", now: 2_000, details: { name: "Scuola dello Stretto", city: "Messina" },
    spending: { upgrades: {}, rent: 0 },
  });
  const { container } = render(<MomentLayer momentKey={state.moments.queue[0]} state={state} onDismiss={vi.fn()} />);
  const scene = container.querySelector(".fn-scene")!;
  expect(scene.querySelector(".genoa-harbor image")).toHaveAttribute("href", "/assets/genova-notte.webp");
  expect(scene.querySelector(".genoa-beam")).toBeNull();
  expect(scene.querySelector("#fn-beam")).not.toBeNull();
  expect(scene.querySelector(".fn-previous")).toHaveTextContent("Trieste12.345 di FamaOrdine dei Venti");
  expect(scene.querySelector(".fn-next")).toHaveTextContent("MessinaScuola dello Stretto");
  expect(scene.querySelectorAll(".moment-star")).toHaveLength(13);
  expect(scene.querySelectorAll(".moment-star-new")).toHaveLength(4);
  expect(scene.querySelectorAll(".moment-constellation-ghost circle")).toHaveLength(8);
  expect(scene.querySelector("#fn-symbol")).toBeNull();
  act(() => { vi.advanceTimersByTime(7_500); });
  expect(scene).toHaveTextContent("17 stelle su 25");
  expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
});

it("nella replica dell'undicesima sede mostra le 25 stelle prima dello stemma, poi aspetta il clic", () => {
  vi.useFakeTimers();
  const state = career(11);
  const dismiss = vi.fn();
  const { container } = render(<MomentLayer content={describeFoundation(state, 11)} state={state} onDismiss={dismiss} />);
  const scene = container.querySelector(".fn-scene")!;
  expect(scene.querySelector(".genoa-harbor")).not.toBeNull();
  act(() => { vi.advanceTimersByTime(5_000); });
  expect(scene.querySelector(".genoa-harbor")).toBeNull();
  expect(scene.querySelector(".fn-previous")).toHaveTextContent("Città 101.000 di FamaScuola 10");
  expect(scene.querySelector(".fn-next")).toHaveTextContent("Città 11Scuola 11");
  expect(scene).not.toHaveTextContent("Trieste");
  expect(Number(scene.querySelector(".moment-star-new")?.getAttribute("opacity"))).toBeGreaterThan(.9);
  expect(scene.querySelector(".fn-complete small")).toHaveTextContent("25 stelle su 25");
  act(() => { vi.advanceTimersByTime(2_500); });
  expect(screen.getByRole("button", { name: "Salta" })).toBeVisible();
  expect(scene.querySelector(".fn-labels")).toBeNull();
  expect(scene.querySelector("#fn-symbol image")).toHaveAttribute("href", "/assets/ordine-emblem.webp");
  act(() => { vi.advanceTimersByTime(1_600); });
  expect(scene).toHaveTextContent("La costellazione è completa");
  expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
  fireEvent.click(scene);
  expect(dismiss).toHaveBeenCalledOnce();
});

it("mostra subito stemma e dati di entrambe le sedi con le animazioni ridotte", () => {
  document.documentElement.classList.add("reduce-motion");
  const { container } = render(<MomentLayer state={career(10)} momentKey="foundation" onDismiss={vi.fn()} />);
  expect(container.querySelector(".fn-previous")).toHaveTextContent("1.000 di Fama");
  expect(container.querySelector(".fn-next")).toHaveTextContent("TriesteOrdine dei Venti");
  expect(container.querySelector(".fn-complete")).toHaveTextContent("La costellazione è completa");
  expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
});

it("oltre l'undicesima accende una stella sopra il simbolo senza ripetere il finale", () => {
  document.documentElement.classList.add("reduce-motion");
  const { container } = render(<MomentLayer state={career(11)} momentKey="foundation" onDismiss={vi.fn()} />);
  const scene = container.querySelector(".fn-scene")!;
  expect(scene.querySelectorAll(".moment-star")).toHaveLength(25);
  expect(scene.querySelectorAll(".moment-star-new")).toHaveLength(1);
  expect(scene).toHaveTextContent("25 stelle su 25");
  expect(scene.querySelector("#fn-symbol")).toBeNull();
  expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
});

it("mantiene la Fama a zero, omette quella sconosciuta e rispetta la replica anonima", () => {
  const state = career(2);
  state.network.schools[0].fame = 0;
  delete state.network.schools[1].fame;
  expect(describeFoundation(state, 2)).toMatchObject({ previousFame: 0 });
  expect(describeFoundation(state, 3)).toMatchObject({ previousFame: undefined, previousName: "Scuola 2" });
  expect(describeFoundation(state, 2, { generic: true })).toMatchObject({
    previousFame: undefined, previousName: "", previousCity: "", newcomerName: "Nuova sede", newcomerCity: "",
  });
});

it("non rimpiazza una sede uscita dalla mappa con quella attuale e conserva le luminosità delle sedi note", () => {
  const state = career(60);
  state.network.schools = [state.network.schools[0], ...state.network.schools.slice(-49)];
  expect(getFoundationSceneNumbers(state).at(-1)).toBe(13);
  expect(describeFoundation(state, 2)).toMatchObject({ newcomerCity: "", newcomerName: "Nuova sede" });
  const replay = describeFoundation(state, 13);
  expect(replay).toMatchObject({ previousName: "Scuola 12", newcomerName: "Scuola 13", previousFame: 1200 });
  expect(replay.kind === "foundation" && replay.stars.at(-1)?.light).toBe(1);
});
