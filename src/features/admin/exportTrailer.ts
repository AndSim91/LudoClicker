type Track = { name: string; bytes: number };
type Progress = (status: string) => void;

async function load(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, cache: "no-cache" });
  if (!response.ok) throw Error("Risorsa non disponibile");
  return response;
}

async function loadTracks(signal: AbortSignal, progress: Progress) {
  // Finché manca l'anteprima locale, anche in sviluppo è disponibile il trailer pubblicato.
  if (import.meta.env.DEV) {
    const response = await fetch("/outputs/trailer/LudoClicker-trailer-9x16-45s.mp4", { signal, cache: "no-cache" });
    if (response.ok && response.headers.get("content-type")?.startsWith("video/mp4")) {
      const file = await response.arrayBuffer();
      return { video: file, audio: file };
    }
  }
  const manifest = await load("/trailer/tracks.json", signal);
  const tracks: { video: Track; audio: Track } = await manifest.json();
  const total = tracks.video.bytes + tracks.audio.bytes;
  let downloaded = 0;
  async function read({ name, bytes }: Track) {
    if (!/^[a-f0-9]{20}\.(mp4|m4a)$/.test(name) || !Number.isSafeInteger(bytes) || bytes < 1 || bytes > 80_000_000) {
      throw Error("Traccia non valida");
    }
    const response = await load("/trailer/" + name, signal);
    const reader = response.body?.getReader();
    if (!reader) throw Error("Traccia vuota");
    const data = new Uint8Array(bytes);
    let offset = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      data.set(value, offset);
      offset += value.byteLength;
      downloaded += value.byteLength;
      progress("Caricamento video e musica… " + Math.floor(100 * downloaded / total) + "%");
    }
    if (offset !== bytes) throw Error("Traccia incompleta");
    return data.buffer;
  }
  const [video, audio] = await Promise.all([read(tracks.video), read(tracks.audio)]);
  return { video, audio };
}

export async function exportTrailer(signal: AbortSignal, progress: Progress) {
  const [{ assembleTrailer }, { video, audio }] = await Promise.all([
    import("./trailerMux"),
    loadTracks(signal, (message) => { if (!signal.aborted) progress(message); }),
  ]);
  signal.throwIfAborted();
  progress("Montaggio del trailer…");
  return assembleTrailer(video, audio, signal);
}
