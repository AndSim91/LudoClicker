import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, onTestFinished, vi } from "vitest";
import { GameStateProvider, useGameSelector } from "../../game/GameStateContext";
import { createInitialState } from "../../game/initialState";
import { SchoolPanel } from "./SchoolPanel";

function Counter({ label }: { label: string }) {
  const name = useGameSelector(state => state.profile.displayName);
  return <span>{label} {name}</span>;
}

it("mantiene filtri e posizione fuori schermo e recupera dati e prop al rientro o al focus", () => {
  let visible: (active: boolean) => void;
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      visible = active => callback([{ isIntersecting: active }]);
    }
    observe() {}
    disconnect() {}
  });
  onTestFinished(() => { vi.unstubAllGlobals(); });
  const panel = (label: string, name: string) => (
    <GameStateProvider state={createInitialState(1_000, name)}>
      <SchoolPanel as="section" className="people-section">
        <input aria-label="Ricerca" />
        <Counter label={label} />
      </SchoolPanel>
    </GameStateProvider>
  );
  const view = render(panel("Primo", "Andrea"));
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "Arena" } });
  act(() => visible(false));
  view.rerender(panel("Secondo", "Giulia"));
  expect(screen.getByText("Primo Andrea")).toBeInTheDocument();
  act(() => visible(true));
  expect(screen.getByText("Secondo Giulia")).toBeInTheDocument();
  expect(screen.getByRole("textbox")).toBe(input);
  expect(input).toHaveValue("Arena");
  act(() => visible(false));
  view.rerender(panel("Terzo", "Marco"));
  fireEvent.focus(input);
  expect(screen.getByText("Terzo Marco")).toBeInTheDocument();
});
