import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/initialState";
import { buyMusic } from "../../game/musicShop";
import { MusicProvider } from "./MusicProvider";
import { JukeboxButton } from "./JukeboxButton";
import { MusicShop } from "./MusicShop";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

it("mostra prima Ordine delle Onde e sblocca gli acquisti di The Muse senza perdere i brani già comprati", () => {
  let state = createInitialState(1000, "Alex");
  state.school.euros = 67_500;
  state.upgrades.jukebox = 1;
  state.music.purchased = ["vol-1:02-the-first-note"];
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const buy = vi.fn((id: string, track?: string) => { state = buyMusic(state, id, track); });
  const view = () => <MusicProvider collection={state.music} completed={false} darkMode
    blocked={false} openShop={vi.fn()} favorite={vi.fn()}>
    <JukeboxButton />
    <MusicShop funds={state.school.euros} onBuy={buy} />
  </MusicProvider>;
  const ui = render(view());
  const button = (name: RegExp) => screen.getByRole("button", { name });
  expect(screen.queryByRole("combobox", { name: "Album" })).toBeNull();
  expect(button(/^LudoClicker Vol/)).toHaveAttribute("aria-pressed", "true");
  expect(screen.getAllByRole("listitem")).toHaveLength(5);
  expect(button(/Album bloccato/)).toBeDisabled();
  expect(screen.queryByText("The First Note", { selector: ".music-audition strong" })).toBeNull();
  expect(screen.queryByRole("button", { name: /The Quiet Law/ })).toBeNull();
  fireEvent.click(button(/Jukebox delle Onde/));
  fireEvent.click(button(/^Libreria$/));
  expect(ui.container.innerHTML).not.toMatch(/The Muse|MAGI|vol-1\/cover/);
  fireEvent.click(button(/^The First Note$/));
  expect((play.mock.contexts[0] as HTMLMediaElement).src).toContain("vol-1/02-the-first-note.mp3");
  expect(buy).not.toHaveBeenCalled();
  fireEvent.click(button(/Jukebox delle Onde/));
  fireEvent.click(button(/Album · 12\.500/));
  ui.rerender(view());
  fireEvent.click(button(/^The Muse /));
  expect(screen.getByRole("heading", { name: "The Muse" })).toBeVisible();
  expect(ui.container.querySelector('img[src*="vol-1/cover"]')).toBeVisible();
  expect(button(/Completa album · 55\.000/)).toBeEnabled();
  fireEvent.click(button(/Compra · The Quiet Law · 5\.000/));
  ui.rerender(view());
  expect(state.school.euros).toBe(50_000);
  fireEvent.click(button(/Completa album · 50\.000/));
  ui.rerender(view());
  expect(state.school.euros).toBe(0);
  expect(screen.getAllByText("Album completo")).toHaveLength(2);
  expect(play).toHaveBeenCalledTimes(1);
});
