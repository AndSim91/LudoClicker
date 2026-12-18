import type { Track } from "../../content/musicCatalog";
import type { MusicQueue, MusicSession } from "../../game/musicSession";
import { applyVolume } from "./musicOutput";
import { nextSong, readQueue, refreshQueue, saveQueue, startList, toggleShuffle } from "./musicQueue";

export const PREVIEW_SECONDS = 15;

interface Playback extends MusicSession {
  resumePending: false | "restore" | "gesture" | "outlook";
  duration: number;
  preview?: { track: Track; elapsed: number };
  error?: string;
}

/** Un solo lettore per partita. I suoi eventi non passano dal motore di gioco. */
export class MusicPlayer {
  private snapshot: Playback;
  private listeners = new Set<() => void>();
  private main?: HTMLAudioElement;
  private preview?: HTMLAudioElement;
  private previewTimer?: number;
  private fadeTimer?: number;
  private volume = 0;
  private suspended = false;
  private library: Track[];
  constructor(library: Track[], favorites: string[], session?: MusicSession) {
    this.library = library;
    const queue = session ? refreshQueue(session.queue, library, favorites) : readQueue(library, favorites);
    // Se il brano salvato non è più disponibile, non avviare il suo sostituto.
    const track = session && library.find((entry) => entry.id === this.current(session.queue));
    this.snapshot = {
      queue, playing: false, duration: 0,
      elapsed: track && session ? Math.min(session.elapsed, track.seconds - 1) : 0,
      resumePending: track && session?.playing ? "restore" : false,
    };
  }

  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private update(patch: Partial<Playback>) {
    if (patch.queue) saveQueue(patch.queue);
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((listener) => listener());
  }

  private current(queue = this.snapshot.queue) {
    return queue.order[queue.index];
  }

  sync(library: Track[], favorites: string[]) {
    this.library = library;
    const queue = refreshQueue(this.snapshot.queue, library, favorites);
    if (this.current(queue) !== this.current()) {
      this.dropMain();
      this.update({ playing: false, resumePending: false, elapsed: 0, duration: 0 });
    }
    this.update({ queue });
    const previewId = this.snapshot.preview?.track.id;
    if (previewId && library.some((track) => track.id === previewId)) this.stopPreview();
  }

  setVolume(volume: number) {
    this.volume = volume;
    // Anche i vecchi salvataggi possono segnare come attivo un brano silenziato.
    // Annulla la ripresa, così un clic successivo non lo fa partire in ritardo.
    if (!volume && this.snapshot.resumePending) this.update({ resumePending: false });
    if (this.main) applyVolume(this.main, volume);
    if (this.preview) applyVolume(this.preview, volume);
  }

  private dropMain() {
    this.main?.pause();
    this.main = undefined;
  }

  restorePlayback() {
    if (this.snapshot.resumePending) this.playMain(true);
  }

  private playMain(restoring = false) {
    const track = this.library.find((entry) => entry.id === this.current());
    if (!track || this.suspended || this.preview) return;
    if (!this.main) {
      const audio = new Audio(track.src);
      this.main = audio;
      if (this.snapshot.elapsed > 0) audio.currentTime = this.snapshot.elapsed;
      audio.ontimeupdate = () => {
        if (audio === this.main) this.update({ elapsed: audio.currentTime });
      };
      audio.ondurationchange = () => {
        if (audio === this.main && Number.isFinite(audio.duration)) this.update({ duration: audio.duration });
      };
      audio.onended = () => {
        if (audio === this.main && !this.suspended) this.skip(1, true);
      };
      audio.onpause = () => {
        if (audio === this.main && audio.paused && !audio.ended && !this.preview && !this.suspended) {
          this.update({ playing: false });
        }
      };
    }
    const audio = this.main;
    const failed = (error: unknown) => {
      if (this.main !== audio || audio.onerror !== failed || !this.snapshot.playing || this.suspended || this.preview) return;
      this.dropMain();
      if (restoring && error instanceof DOMException && error.name === "NotAllowedError") {
        this.update({ playing: false, resumePending: "gesture" });
        return;
      }
      this.update({ playing: false, error: "Brano non disponibile. Riprova o scegli un altro brano." });
    };
    audio.onerror = failed;
    applyVolume(audio, this.volume);
    this.update({ playing: true, resumePending: false, error: undefined });
    void audio.play().catch(failed);
  }

  private start(queue: MusicQueue) {
    this.stopPreview(false);
    this.dropMain();
    this.update({ queue, elapsed: 0, duration: 0 });
    this.playMain();
  }

  playList(playlist: string, tracks: Track[], first?: string) {
    if (tracks.length) this.start(startList(this.snapshot.queue, playlist, tracks.map((track) => track.id), first));
  }

  toggle() {
    if (this.preview) return this.stopPreview();
    if (!this.snapshot.playing) return this.playMain();
    this.pause();
  }

  pause(reason: "manual" | "outlook" = "manual") {
    this.stopPreview(false);
    if (!this.snapshot.playing && !this.snapshot.resumePending) return;
    const resumeOnReturn = reason === "outlook" && this.volume > 0 &&
      (this.snapshot.playing || this.snapshot.resumePending === "outlook");
    window.clearInterval(this.fadeTimer);
    this.main?.pause();
    this.update({
      playing: false,
      resumePending: resumeOnReturn ? "outlook" : false,
      elapsed: this.main?.currentTime ?? this.snapshot.elapsed,
    });
  }

  seek(seconds: number) {
    if (this.main) this.main.currentTime = seconds;
    this.update({ elapsed: seconds });
  }

  skip(direction: 1 | -1, ended = false) {
    const next = nextSong(this.snapshot.queue, direction, ended);
    if (next) return this.start(next);
    if (direction === -1) {
      this.stopPreview();
      return this.seek(0);
    }
    this.stopPreview(false);
    this.dropMain();
    this.update({ playing: false, resumePending: false, queue: { ...this.snapshot.queue, index: 0 }, elapsed: 0, duration: 0 });
  }

  jump(index: number) {
    this.start({ ...this.snapshot.queue, index });
  }

  shuffle() {
    this.update({ queue: toggleShuffle(this.snapshot.queue) });
  }

  cycleRepeat() {
    const queue = this.snapshot.queue;
    this.update({ queue: { ...queue, repeat: queue.repeat === "off" ? "all" : queue.repeat === "all" ? "one" : "off" } });
  }

  enqueue(id: string, next: boolean) {
    const queue = this.snapshot.queue;
    if (this.current() === id || !this.library.some((track) => track.id === id)) return;
    const before = queue.order.slice(0, queue.index + 1).filter((entry) => entry !== id);
    const after = queue.order.slice(queue.index + 1).filter((entry) => entry !== id);
    after.splice(next ? 0 : after.length, 0, id);
    this.update({ queue: { ...queue, index: before.length - 1, order: before.concat(after) } });
  }

  editUpcoming(from: number, to?: number) {
    const queue = this.snapshot.queue;
    if (from <= queue.index || !queue.order[from] || (to !== undefined && (to <= queue.index || !queue.order[to]))) return;
    const order = [...queue.order];
    const [id] = order.splice(from, 1);
    if (to !== undefined) order.splice(to, 0, id);
    this.update({ queue: { ...queue, order } });
  }

  togglePreview(track: Track) {
    if (this.suspended) return;
    if (this.snapshot.preview?.track.id === track.id) return this.stopPreview();
    this.stopPreview(false);
    const audio = new Audio(track.src);
    this.preview = audio;
    this.main?.pause();
    applyVolume(audio, this.volume);
    this.update({ preview: { track, elapsed: 0 }, error: undefined });
    const finish = () => { if (this.preview === audio) this.stopPreview(); };
    const fail = () => {
      if (this.preview !== audio) return;
      finish();
      this.update({ error: "Anteprima non disponibile." });
    };
    audio.onended = finish;
    audio.onerror = fail;
    audio.ontimeupdate = () => {
      if (this.preview !== audio) return;
      if (audio.currentTime >= PREVIEW_SECONDS) return finish();
      this.update({ preview: { track, elapsed: audio.currentTime } });
    };
    this.previewTimer = window.setTimeout(finish, PREVIEW_SECONDS * 1000);
    void audio.play().catch(fail);
  }

  stopPreview(resume = true) {
    if (!this.preview) return;
    window.clearTimeout(this.previewTimer);
    this.preview.pause();
    this.preview = undefined;
    this.update({ preview: undefined });
    if (resume && this.snapshot.playing) this.playMain();
  }

  // Il saluto sfuma il brano. «Avanti» può interrompere la sfumatura in anticipo.
  suspend() {
    this.suspended = true;
    this.stopPreview(false);
    const audio = this.main;
    if (!audio || !this.snapshot.playing) return;
    let steps = 8;
    this.fadeTimer = window.setInterval(() => {
      applyVolume(audio, this.volume * --steps / 8);
      if (!steps) this.finishFade();
    }, 40);
  }

  finishFade() {
    window.clearInterval(this.fadeTimer);
    this.main?.pause();
  }

  resume() {
    this.finishFade();
    this.suspended = false;
    if (this.snapshot.playing) this.playMain();
  }

  dispose() {
    window.clearInterval(this.fadeTimer);
    this.stopPreview(false);
    this.dropMain();
  }
}
