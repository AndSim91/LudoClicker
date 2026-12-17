import { CREDITS_TRACK, MUSIC_ALBUMS, type Album, type Track } from "../content/musicCatalog";
import { roundCurrency } from "./economy";
import type { GameState } from "./types";

export function ownsTrack(purchased: string[], track: Track) {
  return track.price === 0 || purchased.includes(track.id);
}

export function musicLibrary(purchased: string[], completed: boolean, albums = MUSIC_ALBUMS) {
  const tracks = albums.flatMap((album) => album.tracks.filter((track) => ownsTrack(purchased, track)));
  if (completed) tracks.push(CREDITS_TRACK);
  return tracks;
}

export function albumOffer(album: Album, purchased: string[], albums = MUSIC_ALBUMS) {
  const missing = album.tracks.filter((track) => !ownsTrack(purchased, track));
  // Il requisito riguarda i nuovi acquisti. La libreria conserva anche i brani dei vecchi salvataggi.
  const required = albums.find((entry) => entry.id === album.requiresAlbum);
  const completed = required?.tracks.length && required.tracks.every((track) => ownsTrack(purchased, track));
  const lockedBy = missing.length && album.requiresAlbum && !completed ? required?.title ?? album.requiresAlbum : undefined;
  const sum = (tracks: Track[]) => tracks.reduce((total, track) => total + track.price, 0);
  const total = sum(album.tracks);
  const paid = total - sum(missing);
  return { missing, lockedBy, remaining: Math.max(0, Math.round(total * 0.8) - paid) };
}

/** L'ultimo acquisto che raggiunge il prezzo scontato completa anche l'album. */
export function buyMusic(state: GameState, albumId: string, trackId?: string, albums = MUSIC_ALBUMS): GameState {
  if (!state.upgrades.jukebox) return state;
  const album = albums.find((entry) => entry.id === albumId);
  if (!album) return state;
  const { missing, remaining, lockedBy } = albumOffer(album, state.music.purchased, albums);
  if (lockedBy) return state;
  const track = missing.find((entry) => entry.id === trackId);
  if (!missing.length || (trackId !== undefined && !track)) return state;
  const complete = !track || track.price >= remaining;
  const cost = complete ? remaining : track.price;
  if (state.school.euros < cost) return state;
  const ids = complete ? missing.map((entry) => entry.id) : [track.id];
  return {
    ...state,
    school: { ...state.school, euros: roundCurrency(state.school.euros - cost) },
    music: { ...state.music, purchased: [...state.music.purchased, ...ids] },
  };
}

export function toggleMusicFavorite(state: GameState, id: string): GameState {
  const { favorites, purchased } = state.music;
  if (!state.upgrades.jukebox || !musicLibrary(purchased, !!state.finale?.completato).some((track) => track.id === id)) return state;
  return {
    ...state,
    music: { ...state.music, favorites: favorites.includes(id)
      ? favorites.filter((key) => key !== id)
      : [...favorites, id] },
  };
}
