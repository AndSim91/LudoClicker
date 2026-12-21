import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/initialState";
import { buyMusic } from "../../game/musicShop";
import { createChallengeGame } from "../../game/testing/finale";
import { buyUpgrade } from "../../game/upgradeFlow";
import { STORAGE_KEYS } from "../../shared/storageKeys";
import { MomentLayer } from "../moments/MomentLayer";
import { UpgradesView } from "../upgrades/UpgradesView";
import { JukeboxButton } from "./JukeboxButton";
import { MusicProvider } from "./MusicProvider";
import { MusicShop, MusicShopControls } from "./MusicShop";

vi.mock("../../content/musicAlbums.json", () => ({
  default: [
    { id: "test", title: "Test", artist: "A", tracks: [{ id: "a", title: "A", price: 0, seconds: 60 }] },
    { id: "secondo", title: "Secondo", artist: "B", tracks: [
      { id: "b", title: "Brano B", price: 1000, seconds: 60 },
      { id: "c", title: "Brano C", price: 1000, seconds: 60 },
    ] },
    { id: "terzo", title: "Terzo", artist: "D", tracks: [{ id: "d", title: "Brano D", price: 1500, seconds: 60 }] },
  ],
}));

afterEach(() => {
  cleanup();
  localStorage.removeItem(STORAGE_KEYS.jukeboxQueue);
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("apre i dettagli sul nodo e lascia entrare nel negozio solo dopo l'acquisto esplicito", () => {
  let state = createInitialState(1000, "Alex");
  state.school.euros = 5000;
  const buyUpgradeFromDialog = vi.fn();
  const switchTab = vi.fn();
  const view = (open = false) => <MusicProvider collection={state.music} completed={false} darkMode
    blocked={false} openShop={vi.fn()} favorite={vi.fn()}>
    <UpgradesView state={state} onBuyUpgrade={buyUpgradeFromDialog} section={open ? "music" : "upgrades"}
      onSectionChange={switchTab} onBuyMusic={vi.fn()} onBuyAppearance={vi.fn()} />
  </MusicProvider>;
  const node = () => screen.queryByRole("button", { name: /^Apri dettagli Jukebox:/ });
  const tab = () => screen.queryByRole("button", { name: "Negozio musicale" });
  const ui = render(view(true));
  expect(screen.getByRole("button", { name: "Negozio estetico" })).toBeVisible();
  expect(node()).toBeNull();
  expect(tab()).toBeNull();
  expect(screen.queryByRole("region", { name: "Album" })).toBeNull();
  state = buyUpgrade(state, "official-supplier");
  ui.rerender(view());
  fireEvent.click(node()!);
  expect(screen.getByRole("dialog", { name: "Jukebox" })).toHaveClass("upgrade-dialog");
  expect(screen.getByRole("region", { name: "Scrittura" })).toBeVisible();
  expect(tab()).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Compra · 2.500 €" }));
  expect(buyUpgradeFromDialog).toHaveBeenCalledWith("jukebox");
  state = buyUpgrade(state, "jukebox");
  ui.rerender(view());
  expect(screen.getByRole("dialog")).toHaveTextContent("Completato");
  fireEvent.click(screen.getByRole("button", { name: "Chiudi dettagli" }));
  expect(tab()).toHaveAttribute("aria-pressed", "false");
  expect(switchTab).not.toHaveBeenCalled();
  fireEvent.click(tab()!);
  expect(switchTab).toHaveBeenCalledWith("music");
  ui.rerender(view(true));
  expect(screen.getByRole("region", { name: "Album" })).toBeVisible();
  expect(screen.queryByRole("region", { name: "Piano degli Upgrade" })).toBeNull();
  expect(screen.queryByRole("region", { name: "Jukebox delle Onde" })).toBeNull();
  expect(node()).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Potenziamenti" }));
  expect(switchTab).toHaveBeenLastCalledWith("upgrades");
  ui.rerender(view());
  expect(screen.queryByRole("region", { name: "Album" })).toBeNull();
  fireEvent.click(node()!);
  expect(screen.getByRole("dialog", { name: "Jukebox" })).toHaveTextContent("Completato");
  expect(switchTab).toHaveBeenCalledTimes(2);
});

it("dal negozio riproduce e riprende i brani in libreria, con la sola anteprima per gli altri", () => {
  vi.useFakeTimers();
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  let state = createInitialState(1000, "Alex");
  state.school.euros = 5000;
  state = buyUpgrade(buyUpgrade(state, "official-supplier"), "jukebox");
  state = buyMusic(state, "secondo", "secondo:b");
  const buy = vi.fn();
  const save = vi.fn();
  render(<MusicProvider collection={state.music} completed={false} darkMode
    blocked={false} openShop={vi.fn()} favorite={vi.fn()} onSessionChange={save}>
    <JukeboxButton />
    <MusicShop funds={state.school.euros} onBuy={buy} />
  </MusicProvider>);
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  fireEvent.click(screen.getByRole("button", { name: /^Secondo / }));
  click("Riproduci · Brano B");
  const song = play.mock.contexts[0] as HTMLMediaElement;
  expect(song.src).toMatch(/secondo\/b\.mp3$/);
  song.currentTime = 23;
  fireEvent.timeUpdate(song);
  click("Pausa · Brano B");
  expect(pause.mock.contexts).toContain(song);
  click("Riprendi · Brano B");
  expect(play.mock.contexts[1]).toBe(song);
  expect(song.currentTime).toBe(23);
  click("Anteprima di 15 secondi · Brano C");
  expect(screen.getByRole("button", { name: "Ferma anteprima · Brano C" })).toBeVisible();
  const preview = within(screen.getByRole("group", { name: "Lettore rapido · Anteprima · Brano C" }));
  const progress = preview.getByRole("progressbar", { name: "Avanzamento anteprima" });
  expect(preview.getByText("Brano C")).toBeVisible();
  expect(progress).toHaveAttribute("aria-valuemax", "15");
  expect(progress).toHaveAttribute("aria-valuenow", "0");
  const sample = play.mock.contexts[2] as HTMLMediaElement;
  sample.currentTime = 6.5;
  fireEvent.timeUpdate(sample);
  expect(progress).toHaveAttribute("aria-valuenow", "6.5");
  expect(preview.getByText("0:09")).toBeVisible();
  expect(save).toHaveBeenLastCalledWith(expect.objectContaining({
    playing: true, elapsed: 23, queue: expect.objectContaining({ order: ["secondo:b"] }),
  }));
  expect(preview.getByRole("button", { name: "Ferma anteprima" })).toBeVisible();
  expect(preview.queryByRole("slider")).toBeNull();
  expect(preview.queryByRole("button", { name: "Brano successivo" })).toBeNull();
  act(() => { vi.advanceTimersByTime(15_000); });
  expect(progress).not.toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Lettore rapido · Brano B" })).toBeVisible();
  expect(play.mock.contexts[3]).toBe(song);
  expect(buy).not.toHaveBeenCalled();
});

it("ritrova la coda del Jukebox dopo una scena di gioco", () => {
  const state = createInitialState(1000, "Alex");
  const view = (scene: boolean) => <MusicProvider collection={state.music} completed={false} darkMode
    blocked={scene} openShop={vi.fn()} favorite={vi.fn()}>
    <JukeboxButton />
    {scene && <MomentLayer state={state} momentKey="social" onDismiss={vi.fn()} />}
  </MusicProvider>;
  const { rerender } = render(view(false));
  fireEvent.click(screen.getByRole("button", { name: "Jukebox delle Onde" }));
  const queue = screen.getByRole("button", { name: /^Coda \(/ });
  fireEvent.click(queue);
  rerender(view(true));
  expect(queue).not.toBeVisible();
  rerender(view(false));
  expect(queue).toBeVisible();
  expect(queue).toHaveAttribute("aria-pressed", "true");
});

it("mostra titolo e Play a riposo e offre comandi e volume durante l'ascolto", () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const state = createInitialState(1000, "Alex");
  state.music.purchased = ["secondo:b", "secondo:c"];
  render(<MusicProvider collection={state.music} completed={false} darkMode
    blocked={false} openShop={vi.fn()} favorite={vi.fn()}>
    <JukeboxButton />
    <MusicShopControls />
    <MusicShop funds={state.school.euros} onBuy={vi.fn()} />
  </MusicProvider>);
  const quick = () => screen.queryByRole("group", { name: /^Lettore rapido/ });
  const button = (name: string) => within(quick()!).getByRole("button", { name });
  expect(quick()).toHaveTextContent("A");
  expect(within(quick()!).getAllByRole("button")).toEqual([button("Riproduci musica")]);
  expect(play).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /^Secondo / }));
  fireEvent.click(screen.getByRole("button", { name: "Riproduci · Brano B" }));
  expect(quick()).toHaveTextContent("Brano B");
  const song = play.mock.contexts[0] as HTMLMediaElement;
  song.currentTime = 20;
  fireEvent.timeUpdate(song);
  expect(within(quick()!).getByRole("slider")).toHaveAttribute("aria-valuetext", "0:20 / 1:00");
  fireEvent.click(button("Pausa musica"));
  expect(within(quick()!).getAllByRole("button")).toEqual([button("Riprendi musica")]);
  fireEvent.click(button("Riprendi musica"));
  expect(play.mock.contexts[1]).toBe(play.mock.contexts[0]);
  const volume = () => screen.queryByRole("slider", { name: "Volume della musica nella barra" });
  expect(volume()).toBeNull();
  fireEvent.pointerEnter(button("Silenzia musica"));
  fireEvent.change(volume()!, { target: { value: "68" } });
  expect(song.volume).toBe(.68);
  expect(screen.getByRole("slider", { name: "Volume della musica nel negozio" })).toHaveValue("68");
  fireEvent.pointerLeave(button("Silenzia musica"));
  expect(volume()).toBeNull();
  fireEvent.focus(button("Silenzia musica"));
  fireEvent.keyDown(volume()!, { key: "Escape" });
  expect(volume()).toBeNull();
  fireEvent.click(button("Silenzia musica"));
  expect(screen.getByRole("slider", { name: "Volume della musica nel negozio" })).toHaveValue("0");
  fireEvent.click(button("Riattiva musica"));
  fireEvent.click(button("Brano successivo"));
  expect(quick()).toHaveTextContent("Brano C");
  expect(button("Brano successivo")).toBeDisabled();
  fireEvent.click(button("Brano precedente"));
  expect(quick()).toHaveTextContent("Brano B");
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(button("Brano successivo"));
  fireEvent.ended(play.mock.contexts.at(-1) as HTMLMediaElement);
  expect(quick()).toHaveTextContent("Brano B");
  expect(within(quick()!).getAllByRole("button")).toEqual([button("Riproduci musica")]);
  expect(screen.getByRole("button", { name: "Jukebox delle Onde" })).toBeVisible();
});

it("sposta il brano dalla barra senza aprire il Jukebox e sincronizza lettore e salvataggio", () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const save = vi.fn();
  render(<MusicProvider collection={createInitialState(1000, "Alex").music} completed={false} darkMode
    blocked={false} openShop={vi.fn()} favorite={vi.fn()} onSessionChange={save}>
    <JukeboxButton />
  </MusicProvider>);
  const name = "Posizione del brano nella barra";
  expect(screen.queryByRole("slider", { name })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Riproduci musica" }));
  const song = play.mock.contexts[0] as HTMLMediaElement;
  const slider = screen.getByRole("slider", { name });
  expect(slider).toBeDisabled();
  Object.defineProperty(song, "duration", { value: 62 });
  fireEvent.durationChange(song);
  expect(slider).toBeEnabled();
  expect(slider).toHaveAttribute("max", "62");
  fireEvent.change(slider, { target: { value: "46.5" } });
  expect(song.currentTime).toBe(46.5);
  expect(slider).toHaveAttribute("aria-valuetext", "0:46 / 1:02");
  expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ playing: true, elapsed: 46 }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(play).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Jukebox delle Onde" }));
  const full = screen.getByRole("slider", { name: "Posizione del brano" });
  expect(full).toHaveValue("46.5");
  fireEvent.change(full, { target: { value: "10" } });
  expect(slider).toHaveValue("10");
});

it("ripristina brano, tempo e stato senza far ripartire un brano in pausa", async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const music = createInitialState(1000, "Alex").music;
  music.purchased = ["secondo:b"];
  const view = () => <MusicProvider collection={music} completed={false} darkMode blocked={false}
    openShop={vi.fn()} favorite={vi.fn()} onSessionChange={(session) => { music.session = session; }}>
    <JukeboxButton />
  </MusicProvider>;
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  const first = render(view());
  click("Riproduci musica");
  click("Brano successivo");
  const song = play.mock.contexts[1] as HTMLMediaElement;
  song.currentTime = 31.7;
  fireEvent.timeUpdate(song);
  first.unmount();
  expect(music.session).toMatchObject({ elapsed: 31, playing: true, queue: { index: 1 } });
  const second = render(view(), { reactStrictMode: true });
  await act(async () => {});
  expect(play).toHaveBeenCalledTimes(3);
  const restored = play.mock.contexts[2] as HTMLMediaElement;
  expect(restored.src).toEqual(song.src);
  expect(restored.currentTime).toBe(31);
  click("Pausa musica");
  second.unmount();
  expect(music.session?.playing).toBe(false);
  render(view());
  await act(async () => {});
  expect(play).toHaveBeenCalledTimes(3);
  expect(screen.getByRole("group", { name: "Lettore rapido · Brano B" })).toBeVisible();
  click("Riprendi musica");
  expect((play.mock.contexts[3] as HTMLMediaElement).currentTime).toBe(31);
});

it.each(["muto", "volume zero", "Outlook"])("non fa avanzare una sessione silenziosa al rientro (%s)", async (mode) => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  if (mode === "muto") localStorage.setItem(STORAGE_KEYS.musicMuted, "true");
  if (mode === "volume zero") localStorage.setItem(STORAGE_KEYS.creditsVolume, "0");
  const music = createInitialState(1000, "Alex").music;
  music.session = {
    queue: { order: ["test:a"], index: 0, known: ["test:a"], playlist: "all", repeat: "off", shuffle: false },
    playing: true, elapsed: 17,
  };
  const save = vi.fn();
  render(<MusicProvider collection={music} completed={false} darkMode={mode !== "Outlook"} blocked={false}
    openShop={vi.fn()} favorite={vi.fn()} onSessionChange={save}><JukeboxButton /></MusicProvider>);
  await act(async () => {});
  fireEvent.click(document.body);
  expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ playing: false, elapsed: 17 }));
  if (mode !== "Outlook") {
    fireEvent.click(screen.getByRole("button", { name: "Jukebox delle Onde" }));
    fireEvent.click(screen.getByRole("button", { name: "Riattiva musica" }));
  }
  fireEvent.click(document.body);
  expect(play).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Riprendi musica" }));
  expect(play.mock.contexts[0]).toMatchObject({ currentTime: 17, muted: false, volume: .4 });
});

it("riprende in Onde solo l'ascolto fermato da F9 senza interrompere chi ha già premuto Play in Outlook", () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const save = vi.fn();
  const music = createInitialState(1000, "Alex").music;
  const view = (darkMode: boolean) => <MusicProvider collection={music} completed={false} darkMode={darkMode}
    blocked={false} openShop={vi.fn()} favorite={vi.fn()} onSessionChange={save}><JukeboxButton /></MusicProvider>;
  localStorage.setItem(STORAGE_KEYS.creditsVolume, "62");
  const ui = render(view(true));
  fireEvent.click(screen.getByRole("button", { name: "Riproduci musica" }));
  const song = play.mock.contexts[0] as HTMLMediaElement;
  song.currentTime = 27.5;
  ui.rerender(view(false));
  expect(pause.mock.contexts).toContain(song);
  expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ playing: false, elapsed: 27 }));
  fireEvent.click(document.body);
  expect(play).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Riprendi musica" }));
  expect(play.mock.contexts[1]).toBe(song);
  expect(song).toMatchObject({ currentTime: 27.5, muted: false, volume: .62 });
  ui.rerender(view(false));
  expect(screen.getByRole("button", { name: "Pausa musica" })).toBeVisible();
  ui.rerender(view(true));
  expect(play).toHaveBeenCalledTimes(2);
  expect(pause).toHaveBeenCalledTimes(1);
  song.currentTime = 31.7;
  ui.rerender(view(false));
  expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ playing: false, elapsed: 31 }));
  ui.rerender(view(true));
  expect(play).toHaveBeenCalledTimes(3);
  expect(play.mock.contexts[2]).toBe(song);
  expect(song).toMatchObject({ currentTime: 31.7, muted: false, volume: .62 });
  expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ playing: true, elapsed: 31 }));
  expect(screen.getByRole("button", { name: "Pausa musica" })).toBeVisible();
});

it.each(["pausa in Onde", "pausa in Outlook", "muto"])("rispetta la scelta del giocatore tornando in Onde (%s)", (choice) => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const music = createInitialState(1000, "Alex").music;
  const view = (darkMode: boolean) => <MusicProvider collection={music} completed={false} darkMode={darkMode}
    blocked={false} openShop={vi.fn()} favorite={vi.fn()}><JukeboxButton /></MusicProvider>;
  const ui = render(view(true));
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  click("Riproduci musica");
  (play.mock.contexts[0] as HTMLMediaElement).currentTime = 14;
  if (choice === "pausa in Onde") click("Pausa musica");
  if (choice === "muto") click("Silenzia musica");
  ui.rerender(view(false));
  if (choice === "pausa in Outlook") {
    click("Riprendi musica");
    click("Pausa musica");
  }
  ui.rerender(view(true));
  fireEvent.click(document.body);
  expect(play).toHaveBeenCalledTimes(choice === "pausa in Outlook" ? 2 : 1);
  expect(screen.getByRole("button", { name: "Riprendi musica" })).toBeVisible();
});

it("rispetta la scelta di continuare l'ascolto passando in Outlook", () => {
  localStorage.setItem(STORAGE_KEYS.quietOutlook, "false");
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const music = createInitialState(1000, "Alex").music;
  const view = (darkMode: boolean) => <MusicProvider collection={music} completed={false} darkMode={darkMode}
    blocked={false} openShop={vi.fn()} favorite={vi.fn()}><JukeboxButton /></MusicProvider>;
  const ui = render(view(true));
  fireEvent.click(screen.getByRole("button", { name: "Riproduci musica" }));
  ui.rerender(view(false));
  expect(pause).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Pausa musica" })).toBeVisible();
});

it("salva come ferma la musica silenziata e ricorda il punto di ascolto", () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const save = vi.fn();
  render(<MusicProvider collection={createInitialState(1000, "Alex").music} completed={false} darkMode
    blocked={false} openShop={vi.fn()} favorite={vi.fn()} onSessionChange={save}><JukeboxButton /></MusicProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Riproduci musica" }));
  const song = play.mock.contexts[0] as HTMLMediaElement;
  song.currentTime = 18.5;
  fireEvent.timeUpdate(song);
  fireEvent.click(screen.getByRole("button", { name: "Silenzia musica" }));
  expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ playing: false, elapsed: 18 }));
  fireEvent.click(screen.getByRole("button", { name: "Riattiva musica" }));
  expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ playing: true, elapsed: 18 }));
});

it("attende il primo gesto se il browser blocca l'avvio e non parte sotto il finale", async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play")
    .mockRejectedValueOnce(new DOMException("Autoplay", "NotAllowedError")).mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const music = createInitialState(1000, "Alex").music;
  music.session = {
    queue: { order: ["test:a"], index: 0, known: ["test:a"], playlist: "all", repeat: "off", shuffle: false },
    playing: true, elapsed: 12,
  };
  const save = vi.fn();
  const view = (blocked: boolean) => <MusicProvider collection={music} completed={false} darkMode blocked={blocked}
    openShop={vi.fn()} favorite={vi.fn()} onSessionChange={save}>
    <JukeboxButton />
    <button onClick={(event) => event.stopPropagation()}>Posta</button>
  </MusicProvider>;
  const ui = render(view(true));
  await act(async () => {});
  expect(play).not.toHaveBeenCalled();
  ui.rerender(view(false));
  await act(async () => {});
  expect(play).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Riprendi musica" })).toBeVisible();
  expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ playing: true, elapsed: 12 }));
  fireEvent.click(screen.getByRole("button", { name: "Posta" }));
  expect(play).toHaveBeenCalledTimes(2);
  expect((play.mock.contexts[1] as HTMLMediaElement).currentTime).toBe(12);
  fireEvent.click(screen.getByRole("button", { name: "Pausa musica" }));
  fireEvent.click(document.body);
  expect(play).toHaveBeenCalledTimes(2);
});

it("aggiorna il disco selezionato e sblocca il terzo solo al completamento del secondo", () => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  let state = createInitialState(1000, "Alex");
  state.school.euros = 10_000;
  state = buyUpgrade(buyUpgrade(state, "official-supplier"), "jukebox");
  const buy = vi.fn();
  const view = () => <MusicProvider collection={state.music} completed={false} darkMode
    blocked={false} openShop={vi.fn()} favorite={vi.fn()}>
    <MusicShop funds={state.school.euros} onBuy={buy} />
  </MusicProvider>;
  const ui = render(view());
  fireEvent.click(screen.getByRole("button", { name: /^Secondo / }));
  fireEvent.click(screen.getByRole("button", { name: /Anteprima di 15 secondi · Brano B/ }));
  expect(screen.getByRole("button", { name: /Ferma anteprima · Brano B/ })).toBeVisible();
  const song = () => screen.getByRole("button", { name: /Compra · Brano B/ });
  fireEvent.click(song());
  expect(buy).toHaveBeenCalledWith("secondo", "secondo:b");
  state = buyMusic(state, "secondo", "secondo:b");
  ui.rerender(view());
  expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  expect(screen.getByRole("button", { name: /Riproduci · Brano B/ })).toBeVisible();
  expect(screen.getByRole("button", { name: /Completa album · 1\.000/ })).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: /^Test / }));
  expect(screen.getByText("Album completo")).toBeVisible();
  expect(screen.queryByText("Brano B")).toBeNull();
  expect(screen.getByRole("button", { name: /Album bloccato/ })).toBeDisabled();
  expect(screen.queryByText("Terzo")).toBeNull();
  state = buyMusic(state, "secondo", "secondo:c");
  ui.rerender(view());
  fireEvent.click(screen.getByRole("button", { name: /^Terzo / }));
  expect(screen.getByRole("button", { name: /Compra · Brano D/ })).toBeEnabled();
});

it("mette in pausa anche i titoli entrando in Outlook e consente di riprenderli", () => {
  vi.useFakeTimers();
  vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue("probably");
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const state = createChallengeGame();
  const view = (darkMode: boolean) => <MusicProvider collection={state.music} completed={false} darkMode={darkMode}
    blocked openShop={vi.fn()} favorite={vi.fn()}>
    <MomentLayer state={state} momentKey="finale" onDismiss={vi.fn()} />
  </MusicProvider>;
  const ui = render(view(true));
  act(() => { vi.advanceTimersByTime(4_000); });
  fireEvent.click(screen.getByRole("button", { name: "Avanti" }));
  const credits = ui.container.querySelector("audio")!;
  fireEvent.playing(credits);
  credits.currentTime = 21;
  ui.rerender(view(false));
  expect(pause.mock.contexts).toContain(credits);
  fireEvent.pause(credits);
  fireEvent.click(screen.getByRole("button", { name: "Riprendi" }));
  expect(play.mock.contexts[1]).toBe(credits);
  expect(credits.currentTime).toBe(21);
  fireEvent.playing(credits);
  ui.rerender(view(true));
  expect(play).toHaveBeenCalledTimes(2);
  expect(pause).toHaveBeenCalledTimes(1);
  credits.currentTime = 24;
  ui.rerender(view(false));
  fireEvent.pause(credits);
  ui.rerender(view(true));
  expect(play.mock.contexts[2]).toBe(credits);
  expect(credits.currentTime).toBe(24);
});

it("condivide il volume con i titoli e riprende dal punto lasciato, anche a volume zero", () => {
  vi.useFakeTimers();
  const played: HTMLMediaElement[] = [];
  vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue("probably");
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (this: HTMLMediaElement) {
    played.push(this);
    return Promise.resolve();
  });
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const state = createChallengeGame();
  function view(darkMode = true, finale = false) {
    return <MusicProvider collection={state.music} completed={false} darkMode={darkMode}
      blocked={finale} openShop={vi.fn()} favorite={vi.fn()}>
      <JukeboxButton />
      {finale && <MomentLayer state={state} momentKey="finale" onDismiss={vi.fn()} />}
    </MusicProvider>;
  }
  const ui = render(view());
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  click("Jukebox delle Onde");
  fireEvent.change(screen.getByRole("slider", { name: "Volume della musica" }), { target: { value: "62" } });
  click("Riproduci");
  const song = played[0];
  song.currentTime = 27;
  expect(song.volume).toBe(.62);
  expect(localStorage.getItem(STORAGE_KEYS.creditsVolume)).toBe("62");
  click("Chiudi Jukebox");
  ui.rerender(view(true, true));
  expect(screen.queryByRole("group", { name: /^Lettore rapido/ })).toBeNull();
  act(() => { vi.advanceTimersByTime(160); });
  expect(song.volume).toBeCloseTo(.31);
  act(() => { vi.advanceTimersByTime(3840); });
  expect(pause.mock.contexts).toContain(song);
  click("Avanti");
  const credits = ui.container.querySelector("audio")!;
  expect(played[1]).toBe(credits);
  expect(credits.volume).toBe(.62);
  fireEvent.playing(credits);
  click("Volume della musica");
  fireEvent.change(screen.getByRole("slider", { name: "Volume della canzone" }), { target: { value: "0" } });
  expect(credits.muted).toBe(true);
  ui.rerender(view());
  expect(pause.mock.contexts).toContain(credits);
  expect(played[2]).toBe(song);
  expect(song.currentTime).toBe(27);
  expect(song.muted).toBe(true);
  click("Jukebox delle Onde");
  expect(screen.getByRole("slider", { name: "Volume della musica" })).toHaveValue("0");
});
