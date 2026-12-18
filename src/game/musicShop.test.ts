import { describe, expect, it } from "vitest";
import { CREDITS_TRACK, makeAlbum, musicAlbums, MUSIC_ALBUMS } from "../content/musicCatalog";
import { getPermanentUpgradeLevels, getUpgradeCategoryPoints, getUpgradeCost, getUpgradeDefinition } from "../content/upgrades";
import { createInitialState } from "./initialState";
import { albumOffers, buyMusic, musicLibrary, toggleMusicFavorite } from "./musicShop";
import { exportGame, importGame } from "./save";
import { migrate } from "./saveMigrations";
import { isValidGameState } from "./saveValidation";
import { foundSchool } from "./schoolProgressionFlow";
import { buyUpgrade, planBuyAllUpgrades } from "./upgradeFlow";

const album = makeAlbum({
  id: "test", artist: "A", title: "Test",
  tracks: Array.from({ length: 12 }, (_, i) => ({
    id: String(i), title: String(i), price: i < 2 ? 0 : 1000, seconds: 200,
  })),
});
function funded() {
  const state = createInitialState(1000, "Alex");
  state.school.euros = 100_000;
  return state;
}
const unlocked = () => buyUpgrade(buyUpgrade(funded(), "official-supplier"), "jukebox");

describe("Jukebox", () => {
  it("richiede tutto LudoClicker Vol. 1 prima di acquistare singoli o album di MAGI", () => {
    const [first, magi] = MUSIC_ALBUMS;
    const initial = unlocked();
    expect(first).toMatchObject({ id: "vol-2", title: "LudoClicker Vol. 1", artist: "Ordine delle Onde" });
    expect(first.tracks).toHaveLength(5);
    expect(first.tracks.every((track) => track.price === 2500)).toBe(true);
    expect(musicLibrary(albumOffers(initial.music.purchased))).toEqual([]);
    expect(albumOffers([])[0].remaining).toBe(12_500);
    let state = initial;
    for (const track of first.tracks) {
      expect(buyMusic(state, magi.id)).toBe(state);
      expect(buyMusic(state, magi.id, magi.tracks[0].id)).toBe(state);
      state = buyMusic(state, first.id, track.id);
    }
    expect(state.music.purchased).toEqual(first.tracks.map((track) => track.id));
    expect(initial.school.euros - state.school.euros).toBe(12_500);
    const complete = buyMusic(state, magi.id);
    expect(complete.music.purchased).toHaveLength(17);
    expect(state.school.euros - complete.school.euros).toBe(60_000);
  });

  it("un disco completo di un vecchio salvataggio non sblocca da solo il terzo", () => {
    const [first, magi] = MUSIC_ALBUMS;
    const third = makeAlbum({
      id: "terzo", title: "Terzo", artist: "C", requiresAlbum: magi.id,
      tracks: [{ id: "01", title: "Singolo", seconds: 100, price: 2500 }],
    });
    const albums = [first, magi, third];
    const state = unlocked();
    state.music.purchased = magi.tracks.map((track) => track.id);
    expect(albumOffers(state.music.purchased, albums).map((entry) => entry.locked)).toEqual([false, false, true]);
    expect(buyMusic(state, third.id, undefined, albums)).toBe(state);
    expect(buyMusic(state, third.id, third.tracks[0].id, albums)).toBe(state);
    const ready = buyMusic(state, first.id, undefined, albums);
    expect(buyMusic(ready, third.id, undefined, albums).music.purchased).toContain(third.tracks[0].id);
  });

  it("fa pagare lo stesso prezzo per l'album e per i dodici singoli di The Muse", () => {
    const [first, magi] = MUSIC_ALBUMS;
    const initial = buyMusic(unlocked(), first.id);
    expect(magi.id).toBe("vol-1");
    expect(magi.tracks).toHaveLength(12);
    expect(magi.tracks.every((track) => track.price === 5000)).toBe(true);
    expect(musicLibrary(albumOffers(initial.music.purchased, [magi]))).toEqual([]);
    expect(albumOffers(initial.music.purchased)[1].remaining).toBe(60_000);
    let state = initial;
    for (const [index, track] of magi.tracks.entries()) {
      state = buyMusic(state, magi.id, track.id);
      expect(albumOffers(state.music.purchased)[1].remaining).toBe((11 - index) * 5000);
    }
    expect(initial.school.euros - state.school.euros).toBe(60_000);
    expect(state.school.euros).toBe(buyMusic(initial, magi.id).school.euros);
    expect(musicLibrary(albumOffers(state.music.purchased, [magi]))).toEqual(magi.tracks);
  });

  it("riconosce i singoli già salvati e scala il loro prezzo attuale dal costo dell'album", () => {
    const state = unlocked();
    const magi = MUSIC_ALBUMS.find((entry) => entry.id === "vol-1")!;
    state.music.purchased = ["vol-1:01-the-quiet-law"];
    const restored = importGame(exportGame(state))!;
    expect(musicLibrary(albumOffers(restored.music.purchased, [magi]))).toEqual([magi.tracks[0]]);
    expect(buyMusic(restored, magi.id, magi.tracks[0].id)).toBe(restored);
    expect(albumOffers(restored.music.purchased)[1].remaining).toBe(55_000);
    expect(buyMusic(restored, magi.id, magi.tracks[1].id)).toBe(restored);
    expect(buyMusic(restored, magi.id)).toBe(restored);
    const ready = buyMusic(restored, MUSIC_ALBUMS[0].id);
    expect(albumOffers(ready.music.purchased)[1]).toMatchObject({ remaining: 55_000, locked: false });
    ready.school.euros = 54_999;
    expect(buyMusic(ready, magi.id)).toBe(ready);
    ready.school.euros = 4999;
    expect(buyMusic(ready, magi.id, magi.tracks[1].id)).toBe(ready);
    ready.school.euros = 5000;
    expect(buyMusic(ready, magi.id, magi.tracks[1].id).school.euros).toBe(0);
  });

  it("richiede Fornitore, resta nel prestigio ed è escluso dai prezzi e dagli acquisti automatici", () => {
    const start = funded();
    expect(buyUpgrade(start, "jukebox")).toBe(start);
    const before = buyUpgrade(start, "official-supplier");
    const after = buyUpgrade(before, "jukebox");
    expect(before.school.euros - after.school.euros).toBe(2500);
    expect(planBuyAllUpgrades(before).purchases).not.toContain("jukebox");
    expect(getPermanentUpgradeLevels(after.upgrades)).toEqual({ jukebox: 1 });
    expect(getUpgradeCategoryPoints(after.upgrades, "equipment")).toBe(1);
    const kit = getUpgradeDefinition("maintenance-kit")!;
    expect(getUpgradeCost(kit, 0, after.upgrades)).toEqual(getUpgradeCost(kit, 0, before.upgrades));
    expect(buyUpgrade(after, "jukebox")).toBe(after);
  });

  it("addebita solo i brani mancanti, esclude quelli inclusi e impedisce addebiti duplicati", () => {
    const initial = unlocked();
    let state = initial;
    expect(musicLibrary(albumOffers([], [album]))).toHaveLength(2);
    for (let i = 2; i < album.tracks.length; i++) {
      const song = album.tracks[i];
      state = buyMusic(state, album.id, song.id, [album]);
      expect(buyMusic(state, album.id, song.id, [album])).toBe(state);
      if (i === 3) {
        expect(albumOffers(state.music.purchased, [album])[0].remaining).toBe(8000);
        const all = buyMusic(state, album.id, undefined, [album]);
        expect(all.school.euros).toBe(initial.school.euros - 10000);
        expect(all.music.purchased).toHaveLength(10);
      }
    }
    expect(state.music.purchased).toHaveLength(10);
    expect(state.school.euros).toBe(initial.school.euros - 10000);
    expect(buyMusic(state, album.id, undefined, [album])).toBe(state);
  });

  it("rifiuta tracce inesistenti, incluse, bloccate e troppo care", () => {
    const start = funded();
    expect(buyMusic(start, album.id, undefined, [album])).toBe(start);
    const state = unlocked();
    for (const id of ["test:0", "altro:2", "finale:credits"]) {
      expect(buyMusic(state, album.id, id, [album])).toBe(state);
    }
    state.school.euros = 999;
    expect(buyMusic(state, album.id, "test:2", [album])).toBe(state);
    expect(buyMusic(state, album.id, undefined, [album])).toBe(state);
  });

  it("mantiene acquisti e preferiti tra scuole e nel salvataggio esportato", () => {
    const state = buyMusic(unlocked(), album.id, album.tracks[2].id, [album]);
    state.music.favorites = [...state.music.purchased];
    state.tournaments.academyTitlesCurrentSchool = 1;
    const next = foundSchool(state, { name: "Ordine", city: "Genova" }, 2000);
    expect(next.network.schoolCount).toBe(1);
    const imported = importGame(exportGame(next));
    expect(imported?.upgrades.jukebox).toBe(1);
    expect(imported?.music).toEqual({ purchased: ["test:2"], favorites: ["test:2"] });
  });

  it("aggiunge la traccia del finale solo a Vol. 1, senza influire su prezzi e sblocco di The Muse", () => {
    const [first, magi] = MUSIC_ALBUMS;
    const after = musicAlbums(true);
    const bonus = after[0].tracks.at(-1)!;
    expect(bonus).toEqual({ ...CREDITS_TRACK, albumId: first.id, albumTitle: first.title, cover: first.cover });
    expect(after[0].tracks).toEqual([...first.tracks, bonus]);
    expect(after[1]).toEqual(magi);
    expect(musicAlbums(false)[0].tracks).toHaveLength(5);
    const state = unlocked();
    state.finale = { completato: true };
    expect(buyMusic(state, first.id, bonus.id)).toBe(state);
    expect(musicLibrary(albumOffers([], after))).toEqual([bonus]);
    const partial = first.tracks.slice(0, 4).map((track) => track.id);
    expect(albumOffers(partial, after)[1].locked).toBe(true);
    const next = buyMusic(state, first.id);
    expect(state.school.euros - next.school.euros).toBe(12_500);
    expect(next.music.purchased).toEqual(first.tracks.map((track) => track.id));
    const offers = albumOffers(next.music.purchased, after);
    expect(offers[1].locked).toBe(false);
    expect(musicLibrary(offers)).toEqual(after[0].tracks);
  });

  it("migra v120 e permette di aggiungere il brano segreto ai preferiti solo dopo il finale", () => {
    const state = unlocked();
    const old = JSON.parse(JSON.stringify(state));
    delete old.upgrades.jukebox;
    delete old.music;
    expect(migrate({ ...old, version: 120 })).toMatchObject({ upgrades: { jukebox: 0 }, music: { purchased: [], favorites: [] } });
    expect(isValidGameState(migrate({ ...old, version: 120 }))).toBe(true);
    expect(toggleMusicFavorite(state, CREDITS_TRACK.id)).toBe(state);
    state.finale = { completato: true };
    const next = toggleMusicFavorite(state, CREDITS_TRACK.id);
    expect(next.music.favorites).toEqual([CREDITS_TRACK.id]);
    expect(isValidGameState(next)).toBe(true);
    expect(isValidGameState({ ...next, music: { ...next.music, purchased: ["../x"] } })).toBe(false);
    const queue = { order: [CREDITS_TRACK.id], known: [CREDITS_TRACK.id], index: 0,
      playlist: "all", shuffle: false, repeat: "off" };
    const valid = (elapsed: number, order = queue.order) => isValidGameState({
      ...next, music: { ...next.music, session: { playing: true, elapsed, queue: { ...queue, order } } },
    });
    expect(valid(42)).toBe(true);
    expect(valid(-1)).toBe(false);
    expect(valid(Infinity)).toBe(false);
    expect(valid(5, ["../x"])).toBe(false);
    expect(valid(5, [CREDITS_TRACK.id, CREDITS_TRACK.id])).toBe(false);
  });
});
