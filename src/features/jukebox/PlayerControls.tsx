import { Heart, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from "lucide-react";
import { MusicVolume } from "./MusicVolume";
import { TrackPosition } from "./TrackPosition";
import { usePlayback } from "./usePlayback";

export function PlayerControls() {
  const playback = usePlayback();
  const { current, playing, player, queue, output, favorites, favorite, previewId, error, canSkipNext } = playback;
  const { shuffle, repeat } = queue;
  const loop = repeat === "one" ? "Ripeti brano" : repeat === "all" ? "Ripeti coda" : "Ripetizione disattivata";
  const liked = !!current && favorites.includes(current.id);
  const locked = playback.offers.find(({ album }) => album.id === current?.albumId)?.locked;
  return <>
    {current ? <>
      <div className="jukebox-current">
        <img src={locked ? "/assets/audio/vinyl.webp" : current.cover} alt="" />
        <div><strong>{current.title}</strong><span>{locked ? "Album bloccato" : current.albumTitle}</span></div>
        <button type="button" aria-label="Preferito" title={liked ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}
          aria-pressed={liked} onClick={() => favorite(current.id)}>
          <Heart size={24} fill={liked ? "currentColor" : "none"} />
        </button>
      </div>
      <TrackPosition playback={playback} />
      <div className="jukebox-transport">
        <button type="button" aria-label="Riproduzione casuale" title="Riproduzione casuale" aria-pressed={shuffle}
          onClick={() => player.shuffle()}><Shuffle /></button>
        <button type="button" aria-label="Brano precedente" onClick={() => player.skip(-1)}><SkipBack fill="currentColor" /></button>
        <button type="button" className="jukebox-play" aria-label={previewId ? "Ferma anteprima" : playing ? "Pausa musica" : "Riproduci"}
          onClick={() => player.toggle()}>{playing || previewId ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button>
        <button type="button" aria-label="Brano successivo" disabled={!canSkipNext}
          onClick={() => player.skip(1)}><SkipForward fill="currentColor" /></button>
        <button type="button" aria-label={loop} title={loop} aria-pressed={repeat !== "off"}
          onClick={() => player.cycleRepeat()}>{repeat === "one" ? <Repeat1 /> : <Repeat />}</button>
      </div>
    </> : <div className="jukebox-empty">
      <strong>La tua libreria è vuota</strong>
    </div>}
    <MusicVolume output={output} />
    {error && <p role="status">{error}</p>}
  </>;
}
