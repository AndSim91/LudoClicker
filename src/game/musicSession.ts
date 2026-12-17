export interface MusicQueue {
  order: string[];
  index: number;
  shuffle: boolean;
  repeat: "off" | "all" | "one";
  playlist: string;
  // Distingue i brani tolti a mano da quelli comprati dopo l'ultimo ascolto.
  known: string[];
}

export interface MusicSession {
  queue: MusicQueue;
  elapsed: number;
  playing: boolean;
}

// Gli ID possono appartenere a un album non più in catalogo. Non sono URL.
export function validMusicIds(ids: unknown): ids is string[] {
  return Array.isArray(ids) && ids.length <= 10_000 && new Set(ids).size === ids.length &&
    ids.every((id) => typeof id === "string" && /^[a-z0-9-]{1,60}:[a-z0-9-]{1,60}$/.test(id));
}

export function validMusicQueue(value: unknown): value is MusicQueue {
  if (!value || typeof value !== "object") return false;
  const queue = value as MusicQueue;
  return validMusicIds(queue.order) && validMusicIds(queue.known) &&
    Number.isSafeInteger(queue.index) && queue.index >= 0 && queue.index < Math.max(1, queue.order.length) &&
    typeof queue.playlist === "string" && /^[a-z0-9-]{1,60}$/.test(queue.playlist) &&
    typeof queue.shuffle === "boolean" && ["off", "all", "one"].includes(queue.repeat);
}

export function validMusicSession(session: MusicSession) {
  return !!session && validMusicQueue(session.queue) && typeof session.playing === "boolean" &&
    Number.isFinite(session.elapsed) && session.elapsed >= 0;
}
