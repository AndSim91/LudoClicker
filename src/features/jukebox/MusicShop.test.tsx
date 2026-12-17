import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/initialState";
import { buyMusic } from "../../game/musicShop";
import { MusicProvider } from "./MusicProvider";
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
    <MusicShop state={state} onBuy={buy} />
  </MusicProvider>;
  const ui = render(view());
  const album = screen.getByRole("combobox", { name: "Album" });
  const button = (name: RegExp) => screen.getByRole("button", { name });
  expect(album).toHaveDisplayValue("LudoClicker Vol. 1");
  expect(screen.getByText("Ordine delle Onde")).toBeVisible();
  expect(screen.getAllByRole("listitem")).toHaveLength(5);
  fireEvent.change(album, { target: { value: "1" } });
  expect(screen.getByText("Completa LudoClicker Vol. 1 per sbloccare gli acquisti.")).toBeVisible();
  expect(button(/Completa album · 55\.000/)).toBeDisabled();
  expect(button(/Compra · The Quiet Law · 5\.000/)).toBeDisabled();
  fireEvent.click(button(/Riproduci · The First Note/));
  expect((play.mock.contexts[0] as HTMLMediaElement).src).toContain("vol-1/02-the-first-note.mp3");
  expect(buy).not.toHaveBeenCalled();
  fireEvent.change(album, { target: { value: "0" } });
  fireEvent.click(button(/Album · 12\.500/));
  ui.rerender(view());
  fireEvent.click(button(/Vai a The Muse/));
  expect(album).toHaveDisplayValue("The Muse");
  expect(button(/Completa album · 55\.000/)).toBeEnabled();
  fireEvent.click(button(/Compra · The Quiet Law · 5\.000/));
  ui.rerender(view());
  expect(state.school.euros).toBe(50_000);
  fireEvent.click(button(/Completa album · 50\.000/));
  ui.rerender(view());
  expect(state.school.euros).toBe(0);
  expect(screen.getByText("Album completo")).toBeVisible();
  expect(play).toHaveBeenCalledTimes(1);
});
