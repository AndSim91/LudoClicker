import { CREDITS_TRACK, type Track } from "../../content/musicCatalog";
import { validMusicQueue, type MusicQueue } from "../../game/musicSession";
import { STORAGE_KEYS } from "../../shared/storageKeys";

export function playlistTracks(tracks: Track[], favorites: string[], playlist: string) {
  if (playlist === "all") return tracks;
  if (playlist === "favorites") return tracks.filter((track) => favorites.includes(track.id));
  return tracks.filter((track) => track.albumId === playlist);
}

function shuffled(ids: string[]) {
  const result = [...ids];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function startList(queue: MusicQueue, playlist: string, ids: string[], first?: string): MusicQueue {
  const order = queue.shuffle
    ? first ? [first, ...shuffled(ids.filter((id) => id !== first))] : shuffled(ids)
    : ids;
  return { ...queue, order, index: first ? Math.max(0, order.indexOf(first)) : 0, playlist, known: ids };
}

export function toggleShuffle(queue: MusicQueue): MusicQueue {
  const index = queue.index + 1;
  const upcoming = queue.order.slice(index);
  const rest = queue.shuffle
    ? upcoming.sort((a, b) => queue.known.indexOf(a) - queue.known.indexOf(b))
    : shuffled(upcoming);
  return { ...queue, order: [...queue.order.slice(0, index), ...rest], shuffle: !queue.shuffle };
}

export function nextSong(queue: MusicQueue, direction: 1 | -1, ended = false): MusicQueue | null {
  if (ended && queue.repeat === "one") return queue;
  const index = queue.index + direction;
  if (index >= 0 && index < queue.order.length) return { ...queue, index };
  if (queue.repeat !== "all") return null;
  if (direction === -1) return { ...queue, index: queue.order.length - 1 };
  const order = queue.shuffle ? shuffled(queue.order) : queue.order;
  if (queue.shuffle && order.length > 1 && order[0] === queue.order[queue.index]) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  return { ...queue, order, index: 0 };
}

export function refreshQueue(queue: MusicQueue, library: Track[], favorites: string[]): MusicQueue {
  const allowed = new Set(library.map((track) => track.id));
  const order = queue.order.filter((id) => allowed.has(id));
  if (!order.length) return startList(queue, "all", [...allowed]);
  // La vecchia playlist dei titoli ora apre il primo album senza allungare la coda salvata.
  const playlist = queue.playlist === "finale" ? CREDITS_TRACK.albumId : queue.playlist;
  const known = playlistTracks(library, favorites, playlist).map((track) => track.id);
  const additions = playlist !== queue.playlist ? [] : known.filter((id) => !queue.known.includes(id) && !order.includes(id));
  const index = Math.max(0, order.indexOf(queue.order[queue.index]));
  return { ...queue, playlist, order: order.concat(queue.shuffle ? shuffled(additions) : additions), index, known };
}

export function readQueue(library: Track[], favorites: string[]) {
  const empty: MusicQueue = { order: [], index: 0, repeat: "off", shuffle: false, playlist: "all", known: [] };
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEYS.jukeboxQueue) ?? "null");
    if (validMusicQueue(saved)) return refreshQueue(saved, library, favorites);
  } catch { /* Preferenze assenti o memoria locale non disponibile. */ }
  return refreshQueue(empty, library, favorites);
}

export function saveQueue(queue: MusicQueue) {
  try {
    localStorage.setItem(STORAGE_KEYS.jukeboxQueue, JSON.stringify(queue));
  } catch { /* La coda resta in memoria. */ }
}
