import { withFunds } from "./fundsHistory";
import { CREDITS_TRACK, MUSIC_ALBUMS, type Album, type Track } from "../content/musicCatalog";
import { roundCurrency } from "./economy";
import type { GameState } from "./types";

export interface AlbumOffer {
  album: Album;
  available: Track[];
  missing: Track[];
  remaining: number;
  locked: boolean;
}

export function albumOffers(purchased: string[], albums = MUSIC_ALBUMS): AlbumOffer[] {
  const owned = new Set(purchased);
  const completed = new Set<string>();
  return albums.map((album) => {
    const available: Track[] = [];
    const missing: Track[] = [];
    for (const track of album.tracks) {
      if (track.price === 0 || owned.has(track.id)) available.push(track);
      else missing.push(track);
    }
    const ready = !album.requiresAlbum || completed.has(album.requiresAlbum);
    const full = available.length > 0 && !missing.length;
    // Un disco già acquistato resta accessibile, ma non salta i requisiti dei successivi.
    if (ready && full) completed.add(album.id);
    const remaining = missing.reduce((total, track) => total + track.price, 0);
    return { album, available, missing, remaining, locked: !ready && !full };
  });
}

export function musicLibrary(offers: AlbumOffer[], completed: boolean) {
  const tracks = offers.flatMap(({ available }) => available);
  if (completed) tracks.push(CREDITS_TRACK);
  return tracks;
}

export function buyMusic(state: GameState, albumId: string, trackId?: string, albums = MUSIC_ALBUMS): GameState {
  if (!state.upgrades.jukebox) return state;
  const offer = albumOffers(state.music.purchased, albums).find(({ album }) => album.id === albumId);
  if (!offer || offer.locked) return state;
  const { missing, remaining } = offer;
  const track = missing.find((entry) => entry.id === trackId);
  if (!missing.length || (trackId !== undefined && !track)) return state;
  const cost = track?.price ?? remaining;
  if (state.school.euros < cost) return state;
  const ids = track ? [track.id] : missing.map((entry) => entry.id);
  return {
    ...state,
    school: withFunds(state.school, roundCurrency(state.school.euros - cost), `Jukebox · ${track?.title ?? offer.album.title}`),
    music: { ...state.music, purchased: [...state.music.purchased, ...ids] },
  };
}

export function toggleMusicFavorite(state: GameState, id: string): GameState {
  const { favorites, purchased } = state.music;
  if (!state.upgrades.jukebox || !musicLibrary(albumOffers(purchased), !!state.finale?.completato).some((track) => track.id === id)) return state;
  return {
    ...state,
    music: { ...state.music, favorites: favorites.includes(id)
      ? favorites.filter((key) => key !== id)
      : [...favorites, id] },
  };
}
