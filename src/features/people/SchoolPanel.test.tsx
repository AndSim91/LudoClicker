import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, onTestFinished, vi } from "vitest";
import { GameStateProvider, useGameSelector } from "../../game/GameStateContext";
import { createInitialState } from "../../game/initialState";
import { SchoolPanel } from "./SchoolPanel";
import { useOnScreen } from "./useOnScreen";

it("anticipa il rientro nella Scuola e non smonta la scena quando lo scroll si inverte", () => {
  vi.useFakeTimers();
  onTestFinished(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  let visible: (value: boolean) => void;
  let options: IntersectionObserverInit | undefined;
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void, init: IntersectionObserverInit) {
      visible = value => callback([{ isIntersecting: value }]);
      options = init;
    }
    observe() {}
    disconnect() {}
  });
  function Scene() {
    const [ref, visible, active] = useOnScreen(100, 900);
    return <div ref={ref} hidden={!visible}>{active && <span>Attiva</span>}</div>;
  }
  const { container, unmount } = render(<main className="people-view"><Scene /></main>);
  expect(options).toMatchObject({ root: container.firstChild, rootMargin: "100px 0px" });
  act(() => visible(false));
  expect(screen.queryByText("Attiva")).toBeNull();
  act(() => visible(true));
  const first = screen.getByText("Attiva");
  act(() => { visible(false); vi.advanceTimersByTime(300); });
  expect(screen.getByText("Attiva")).toBe(first);
    expect(first).not.toBeVisible();
  act(() => { visible(true); vi.advanceTimersByTime(1_000); });
  expect(screen.getByText("Attiva")).toBe(first);
    expect(first).toBeVisible();
  act(() => { visible(false); vi.advanceTimersByTime(1_000); });
  expect(screen.queryByText("Attiva")).toBeNull();
  act(() => { visible(true); visible(false); });
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

function Counter({ label }: { label: string }) {
  const name = useGameSelector(state => state.profile.displayName);
  return <span>{label} {name}</span>;
}

it("prepara la lista al primo avvicinamento e la conserva quando torna fuori campo", () => {
  let visible!: (active: boolean) => void;
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      visible = value => callback([{ isIntersecting: value }]);
    }
    observe() {}
    disconnect() {}
  });
  onTestFinished(() => { vi.unstubAllGlobals(); });
  const view = render(<SchoolPanel as="section" className="people-section" defer><input aria-label="Elenco" /></SchoolPanel>);
  act(() => visible(false));
  expect(screen.queryByLabelText("Elenco")).toBeNull();
  act(() => visible(true));
  const first = screen.getByLabelText("Elenco");
  act(() => visible(false));
  expect(screen.getByLabelText("Elenco")).toBe(first);
  view.unmount();
});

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
