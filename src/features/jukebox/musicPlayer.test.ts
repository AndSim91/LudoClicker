import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeAlbum } from "../../content/musicCatalog";
import { STORAGE_KEYS } from "../../shared/storageKeys";
import { MusicPlayer } from "./musicPlayer";
import { playlistTracks } from "./musicQueue";

const { tracks } = makeAlbum({
  id: "test", artist: "A", title: "Test",
  tracks: ["a", "b", "c", "d", "e"].map((id) => ({ id, title: id, seconds: 200, price: 0 })),
});
const ids = tracks.map(({ id }) => id);
const played: HTMLMediaElement[] = [];

beforeEach(() => {
  localStorage.removeItem(STORAGE_KEYS.jukeboxQueue);
  played.length = 0;
  vi.useFakeTimers();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (this: HTMLMediaElement) {
    played.push(this);
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Lettore musicale", () => {
  it("non avvia audio finché il giocatore non lo richiede e filtra la coda al ripristino", () => {
    const player = new MusicPlayer(tracks.slice(0, 4), []);
    player.editUpcoming(1, 3);
    player.editUpcoming(2);
    expect(player.getSnapshot().queue.order).toEqual([ids[0], ids[2], ids[1]]);
    player.enqueue(ids[1], true);
    player.enqueue(ids[2], false);
    player.enqueue("finale:credits", true);
    expect(player.getSnapshot().queue.order).toEqual(ids.slice(0, 3));
    const restored = new MusicPlayer(tracks.filter((track) => track.id !== ids[1]), []);
    expect(restored.getSnapshot().queue.order).toEqual([ids[0], ids[2], ids[4]]);
    expect(played).toHaveLength(0);
    restored.toggle();
    expect(played[0].src).toContain(tracks[0].src);
    restored.seek(14);
    restored.toggle();
    restored.toggle();
    expect(played[1]).toBe(played[0]);
    expect(played[1].currentTime).toBe(14);
    restored.dispose();
  });

  it("non ripristina la posizione o la riproduzione su un brano diverso da quello salvato", () => {
    const player = new MusicPlayer(tracks.slice(1), [], {
      queue: { index: 0, order: ids, known: ids, shuffle: false, repeat: "off", playlist: "all" },
      playing: true, elapsed: 29,
    });
    player.restorePlayback();
    expect(played).toHaveLength(0);
    expect(player.getSnapshot()).toMatchObject({ elapsed: 0, playing: false, queue: { order: ids.slice(1) } });
    player.dispose();
  });

  it("mescola senza duplicati, conserva il brano corrente e rispetta le tre modalità di ripetizione", () => {
    const player = new MusicPlayer(tracks, []);
    player.shuffle();
    player.toggle();
    player.cycleRepeat();
    const ended = () => played.at(-1)!.dispatchEvent(new Event("ended"));
    for (let i = 1; i < tracks.length; i++) ended();
    expect(new Set(played.map((audio) => audio.src)).size).toBe(tracks.length);
    expect(played[0].src).toContain(tracks[0].src);
    ended();
    expect(played.at(-1)!.src).not.toBe(played.at(-2)!.src);
    player.cycleRepeat();
    ended();
    expect(played.at(-1)!.src).toBe(played.at(-2)!.src);
    player.skip(1);
    expect(played.at(-1)!.src).not.toBe(played.at(-2)!.src);
    player.cycleRepeat();
    player.jump(4);
    ended();
    expect(player.getSnapshot()).toMatchObject({ playing: false, queue: { index: 0, repeat: "off" } });
    player.dispose();
  });

  it("riproduce i preferiti e aggiorna la libreria senza interrompere il brano", () => {
    const favorites = [ids[1], ids[4]];
    const player = new MusicPlayer(tracks, favorites);
    player.playList("favorites", playlistTracks(tracks, favorites, "favorites"));
    player.sync(tracks, [...favorites, ids[2]]);
    expect(player.getSnapshot().queue.order).toEqual([...favorites, ids[2]]);
    expect(played).toHaveLength(1);
    player.sync([tracks[4]], favorites);
    expect(player.getSnapshot()).toMatchObject({ playing: false, queue: { order: [ids[4]] } });
    player.dispose();
  });

  it("sostituisce le anteprime e dopo 15 secondi riprende la musica solo se era attiva", () => {
    const player = new MusicPlayer([tracks[0]], []);
    player.setVolume(31);
    player.toggle();
    player.togglePreview(tracks[1]);
    expect(played[1].volume).toBe(.31);
    played[1].currentTime = 7;
    played[1].dispatchEvent(new Event("timeupdate"));
    expect(player.getSnapshot().preview).toEqual({ track: tracks[1], elapsed: 7 });
    vi.advanceTimersByTime(7000);
    player.togglePreview(tracks[2]);
    played[1].dispatchEvent(new Event("timeupdate"));
    expect(player.getSnapshot().preview).toEqual({ track: tracks[2], elapsed: 0 });
    vi.advanceTimersByTime(14999);
    expect(player.getSnapshot().preview?.track.id).toBe(ids[2]);
    vi.advanceTimersByTime(1);
    expect(player.getSnapshot().preview).toBeUndefined();
    expect(played[3]).toBe(played[0]);
    player.toggle();
    player.togglePreview(tracks[3]);
    player.suspend();
    player.resume();
    expect(player.getSnapshot().playing).toBe(false);
    expect(played).toHaveLength(5);
    player.dispose();
  });

  it("l'ingresso in Outlook interrompe anche l'anteprima senza riavviare il brano sottostante", () => {
    const player = new MusicPlayer([tracks[0]], []);
    player.toggle();
    played[0].currentTime = 12.3;
    player.togglePreview(tracks[1]);
    player.pause();
    vi.advanceTimersByTime(15_000);
    expect(player.getSnapshot()).toMatchObject({ playing: false, preview: undefined, elapsed: 12.3 });
    expect(played).toHaveLength(2);
    player.toggle();
    expect(played[2]).toBe(played[0]);
    player.dispose();
  });

  it("ignora gli eventi di un brano superato e permette di ripartire dopo un errore", () => {
    const player = new MusicPlayer(tracks, []);
    player.toggle();
    player.skip(1);
    played[0].dispatchEvent(new Event("error"));
    expect(player.getSnapshot().playing).toBe(true);
    played[1].dispatchEvent(new Event("error"));
    expect(player.getSnapshot().error).toBeTruthy();
    player.skip(1);
    expect(player.getSnapshot()).toMatchObject({ playing: true, error: undefined });
    player.dispose();
  });
});
