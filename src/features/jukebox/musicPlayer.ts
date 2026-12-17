import type { Track } from "../../content/musicCatalog";
import { applyVolume } from "./musicOutput";
import { nextSong, readQueue, refreshQueue, saveQueue, startList, toggleShuffle, type MusicQueue } from "./musicQueue";

interface Playback {
  queue: MusicQueue;
  started: boolean;
  playing: boolean;
  elapsed: number;
  duration: number;
  previewId?: string;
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
  constructor(library: Track[], favorites: string[]) {
    this.library = library;
    this.snapshot = { queue: readQueue(library, favorites), started: false, playing: false, elapsed: 0, duration: 0 };
  }

  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private update(patch: Partial<Playback>) {
    if (patch.queue) saveQueue(patch.queue);
    // Una coda ripristinata ha già un titolo, ma il lettore si attiva solo al primo ascolto.
    this.snapshot = { ...this.snapshot, ...patch, started: !!this.main };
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
      this.update({ playing: false, elapsed: 0, duration: 0 });
    }
    this.update({ queue });
  }

  setVolume(volume: number) {
    this.volume = volume;
    if (this.main) applyVolume(this.main, volume);
    if (this.preview) applyVolume(this.preview, volume);
  }

  private dropMain() {
    this.main?.pause();
    this.main = undefined;
  }

  private playMain() {
    const track = this.library.find((entry) => entry.id === this.current());
    if (!track || this.suspended || this.preview) return;
    if (!this.main) {
      const audio = new Audio(track.src);
      this.main = audio;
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
    const failed = () => {
      if (this.main !== audio || audio.onerror !== failed || !this.snapshot.playing || this.suspended || this.preview) return;
      this.dropMain();
      this.update({ playing: false, error: "Brano non disponibile. Riprova o scegli un altro brano." });
    };
    audio.onerror = failed;
    applyVolume(audio, this.volume);
    this.update({ playing: true, error: undefined });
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
    this.update({ playing: false });
    this.main?.pause();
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
    this.update({ playing: false, queue: { ...this.snapshot.queue, index: 0 }, elapsed: 0, duration: 0 });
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
    if (this.snapshot.previewId === track.id) return this.stopPreview();
    this.stopPreview(false);
    const audio = new Audio(track.src);
    this.preview = audio;
    this.main?.pause();
    applyVolume(audio, this.volume);
    this.update({ previewId: track.id, error: undefined });
    const finish = () => { if (this.preview === audio) this.stopPreview(); };
    const fail = () => {
      if (this.preview !== audio) return;
      finish();
      this.update({ error: "Anteprima non disponibile." });
    };
    audio.onended = finish;
    audio.onerror = fail;
    audio.ontimeupdate = () => { if (audio.currentTime >= 15) finish(); };
    this.previewTimer = window.setTimeout(finish, 15_000);
    void audio.play().catch(fail);
  }

  stopPreview(resume = true) {
    if (!this.preview) return;
    window.clearTimeout(this.previewTimer);
    this.preview.pause();
    this.preview = undefined;
    this.update({ previewId: undefined });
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
