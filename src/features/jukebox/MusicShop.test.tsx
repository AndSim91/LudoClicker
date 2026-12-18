import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CREDITS_TRACK, MUSIC_ALBUMS } from "../../content/musicCatalog";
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

it("non anticipa la sorpresa e mostra il brano nel primo album appena finisce la storia", () => {
  const collection = createInitialState(1000, "Alex").music;
  const first = MUSIC_ALBUMS[0];
  collection.purchased = first.tracks.map((track) => track.id);
  const view = (completed: boolean) => <MusicProvider collection={collection} completed={completed}
    darkMode blocked={false} openShop={vi.fn()} favorite={vi.fn()}>
    <JukeboxButton /><MusicShop funds={0} onBuy={vi.fn()} />
  </MusicProvider>;
  const ui = render(view(false));
  fireEvent.click(screen.getByRole("button", { name: /^LudoClicker Vol/ }));
  fireEvent.click(screen.getByRole("button", { name: "Jukebox delle Onde" }));
  const panel = within(screen.getByRole("dialog"));
  const album = within(screen.getByRole("region", { name: first.title }));
  expect(ui.container).not.toHaveTextContent(/Traccia segreta|Completa la storia|Titoli di coda|A Story of LudoClicker/i);
  expect(album.getAllByRole("listitem")).toHaveLength(5);
  fireEvent.change(panel.getByRole("combobox"), { target: { value: first.id } });
  ui.rerender(view(true));
  expect(panel.queryByRole("option", { name: "Titoli di coda" })).toBeNull();
  expect(panel.getByRole("button", { name: CREDITS_TRACK.title })).toBeVisible();
  expect(album.getAllByRole("listitem")).toHaveLength(6);
  expect(album.getAllByRole("listitem")[5]).toHaveTextContent("A Story of LudoClicker");
  expect(album.getByRole("button", { name: "Riproduci · A Story of LudoClicker" })).toBeEnabled();
  fireEvent.change(panel.getByRole("combobox"), { target: { value: "all" } });
  expect(panel.getAllByText(CREDITS_TRACK.title)).toHaveLength(1);
});

it("riapre la vecchia playlist del finale in Vol. 1 conservando posizione, preferito e coda", () => {
  const collection = createInitialState(1000, "Alex").music;
  const first = MUSIC_ALBUMS[0];
  const id = CREDITS_TRACK.id;
  collection.purchased = first.tracks.map((track) => track.id);
  collection.favorites = [id];
  collection.session = {
    queue: { order: [id], known: [id], index: 0, playlist: "finale", shuffle: false, repeat: "off" },
    elapsed: 29, playing: false,
  };
  render(<MusicProvider collection={collection} completed darkMode blocked={false}
    openShop={vi.fn()} favorite={vi.fn()}><JukeboxButton /></MusicProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Jukebox delle Onde" }));
  const panel = within(screen.getByRole("dialog"));
  expect(panel.getByRole("combobox")).toHaveValue(first.id);
  expect(panel.getByRole("button", { name: "Preferito" })).toHaveAttribute("aria-pressed", "true");
  expect(panel.getByRole("slider", { name: "Posizione del brano" })).toHaveValue("29");
  expect(panel.getByRole("button", { name: "Coda (0)" })).toBeVisible();
  expect(panel.getByRole("button", { name: CREDITS_TRACK.title })).toHaveAttribute("aria-current", "true");
});

it("mostra il vinile, conserva il filtro tra Libreria e Coda e permette di ordinare i brani", () => {
  const state = createInitialState(1000, "Alex");
  state.school.euros = 20_000;
  state.upgrades.jukebox = 1;
  const collection = buyMusic(state, "vol-2").music;
  const openShop = vi.fn();
  const favorite = vi.fn();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  render(<MusicProvider collection={collection} completed={false} darkMode blocked={false}
    openShop={openShop} favorite={favorite}><JukeboxButton /></MusicProvider>);
  const trigger = screen.getByRole("button", { name: "Jukebox delle Onde" });
  fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog");
  const panel = within(dialog);
  const button = (name: string) => panel.getByRole("button", { name });
  expect(button("Libreria")).toHaveAttribute("aria-pressed", "true");
  expect(dialog.querySelector(".music-cover")).toHaveAttribute("src", "/assets/audio/albums/vol-2/cover.webp");
  expect(dialog.querySelector(".music-vinyl")).toBeVisible();
  fireEvent.change(panel.getByRole("combobox"), { target: { value: "vol-2" } });
  fireEvent.click(button("Riproduci playlist"));
  expect(button("A Story of Light - Overture")).toHaveAttribute("aria-current", "true");
  fireEvent.click(button("Preferito · Maestro"));
  expect(favorite).toHaveBeenCalledWith("vol-2:03-maestro");
  fireEvent.click(button("Riproduci dopo · Maestro"));
  fireEvent.click(button("Coda (4)"));
  expect(panel.getAllByRole("button", { name: /^Sposta / })[0]).toHaveAccessibleName(/^Sposta Maestro /);
  fireEvent.click(button("Rimuovi Maestro dalla coda"));
  fireEvent.click(button("Libreria"));
  expect(panel.getByRole("combobox")).toHaveValue("vol-2");
  fireEvent.click(button("Aggiungi in coda · Maestro"));
  fireEvent.click(button("Coda (4)"));
  expect(panel.getAllByRole("button", { name: /^Sposta / }).at(-1)).toHaveAccessibleName(/^Sposta Maestro /);
  fireEvent.click(button("Negozio musicale"));
  expect(openShop).toHaveBeenCalledOnce();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(trigger).toHaveFocus();
});

it("rappresenta l'anteprima anche a libreria vuota, senza rendere acquistato il brano", () => {
  const state = createInitialState(1000, "Alex");
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  render(<MusicProvider collection={state.music} completed={false} darkMode blocked={false}
    openShop={vi.fn()} favorite={vi.fn()}><JukeboxButton /><MusicShop funds={0} onBuy={vi.fn()} /></MusicProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Anteprima di 15 secondi · Maestro" }));
  fireEvent.click(screen.getByRole("button", { name: "Jukebox delle Onde" }));
  const panel = within(screen.getByRole("dialog"));
  expect(panel.getByText("Maestro")).toBeVisible();
  expect(panel.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "15");
  expect(panel.queryByRole("button", { name: "Preferito" })).toBeNull();
  fireEvent.click(panel.getByRole("button", { name: "Ferma anteprima" }));
  expect(panel.getByText("La tua libreria è vuota")).toBeVisible();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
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
