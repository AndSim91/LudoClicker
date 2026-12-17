import type { CSSProperties } from "react";
import { Heart, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { musicTime } from "../../content/musicCatalog";
import { usePlayback } from "./usePlayback";

export function PlayerControls() {
  const { current, playing, player, elapsed, duration, queue, output, favorites, favorite, previewId, error } = usePlayback();
  const { shuffle, repeat, index, order } = queue;
  const length = duration || current?.seconds || 0;
  const loop = repeat === "one" ? "Ripeti brano" : repeat === "all" ? "Ripeti coda" : "Ripetizione disattivata";
  const liked = !!current && favorites.includes(current.id);
  return <>
    {current ? <>
      <div className="jukebox-current">
        <img src={current.cover} alt="" />
        <div><strong>{current.title}</strong><span>{current.albumTitle}</span></div>
        <button type="button" aria-label="Preferito" title={liked ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}
          aria-pressed={liked} onClick={() => favorite(current.id)}>
          <Heart size={24} fill={liked ? "currentColor" : "none"} />
        </button>
      </div>
      <label className="jukebox-range">
        {musicTime(elapsed)}
        <input type="range" min="0" max={length} step="0.1" value={Math.min(length, elapsed)}
          style={{ "--progress": Math.min(100, 100 * elapsed / length) + "%" } as CSSProperties}
          disabled={!duration} aria-label="Posizione del brano" aria-valuetext={musicTime(elapsed)}
          onChange={(event) => player.seek(event.currentTarget.valueAsNumber)} />
        {musicTime(length)}
      </label>
      <div className="jukebox-transport">
        <button type="button" aria-label="Riproduzione casuale" title="Riproduzione casuale" aria-pressed={shuffle}
          onClick={() => player.shuffle()}><Shuffle /></button>
        <button type="button" aria-label="Brano precedente" onClick={() => player.skip(-1)}><SkipBack fill="currentColor" /></button>
        <button type="button" className="jukebox-play" aria-label={previewId ? "Ferma anteprima" : playing ? "Pausa musica" : "Riproduci"}
          onClick={() => player.toggle()}>{playing || previewId ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button>
        <button type="button" aria-label="Brano successivo" disabled={index === order.length - 1 && repeat !== "all"}
          onClick={() => player.skip(1)}><SkipForward fill="currentColor" /></button>
        <button type="button" aria-label={loop} title={loop} aria-pressed={repeat !== "off"}
          onClick={() => player.cycleRepeat()}>{repeat === "one" ? <Repeat1 /> : <Repeat />}</button>
      </div>
    </> : <div className="jukebox-empty"><img src="/assets/audio/jukebox.webp" alt="" />
      <strong>La tua libreria è vuota</strong>
    </div>}
    <div className="jukebox-range">
      <button type="button" aria-label={output.volume ? "Silenzia musica" : "Riattiva musica"}
        onClick={output.toggleMute}>{output.volume ? <Volume2 /> : <VolumeX />}</button>
      <input type="range" min="0" max="100" value={output.volume} aria-label="Volume della musica"
        style={{ "--progress": output.volume + "%" } as CSSProperties}
        aria-valuetext={output.volume + "%"} onChange={(event) => output.changeVolume(event.currentTarget.valueAsNumber)} />
      {output.volume}%
    </div>
    {error && <p role="status">{error}</p>}
  </>;
}
