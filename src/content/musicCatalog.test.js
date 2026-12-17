import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { MUSIC_ALBUMS, CREDITS_TRACK } from "./musicCatalog";

it("il negozio usa identificativi stabili e file presenti nella repository", () => {
  const albums = new Set(["all", "favorites", "finale"]);
  const songs = new Set();
  expect(MUSIC_ALBUMS.length).toBeGreaterThan(0);
  for (const album of MUSIC_ALBUMS) {
    expect(album.id).toMatch(/^[a-z0-9-]{1,60}$/);
    expect(albums.has(album.id)).toBe(false);
    if (album.requiresAlbum) {
      const required = MUSIC_ALBUMS.find((entry) => entry.id === album.requiresAlbum);
      expect(required?.tracks.length, album.id).toBeGreaterThan(0);
      expect(albums.has(album.requiresAlbum), album.id).toBe(true);
    }
    albums.add(album.id);
    expect(existsSync("public" + album.cover), album.cover).toBe(true);
    for (const track of album.tracks) {
      expect(track.id).toMatch(/^[a-z0-9-]{1,60}:[a-z0-9-]{1,60}$/);
      expect(songs.has(track.id)).toBe(false);
      songs.add(track.id);
      expect(track.title.trim()).not.toBe("");
      expect(track.seconds).toBeGreaterThan(0);
      expect(Number.isSafeInteger(track.price) && track.price >= 0).toBe(true);
      expect(existsSync("public" + track.src), track.src).toBe(true);
    }
  }
  expect(existsSync("public" + CREDITS_TRACK.src)).toBe(true);
});
