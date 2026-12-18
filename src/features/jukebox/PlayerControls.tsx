import { Heart, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Square } from "lucide-react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { musicTime } from "../../content/musicCatalog";
import { PREVIEW_SECONDS } from "./musicPlayer";
import { MusicVolume } from "./MusicVolume";
import { RecordSleeve } from "./RecordSleeve";
import { TrackPosition } from "./TrackPosition";
import { usePlayback } from "./usePlayback";

export function PlayerControls() {
  const playback = usePlayback();
  const { current, playing, player, queue, output, favorites, favorite, preview, error, canSkipNext } = playback;
  const { shuffle, repeat } = queue;
  const loop = repeat === "one" ? "Ripeti brano" : repeat === "all" ? "Ripeti coda" : "Ripetizione disattivata";
  const track = preview?.track ?? current;
  const liked = !!track && favorites.includes(track.id);
  const offer = playback.offers.find(({ album }) => album.id === track?.albumId);
  const albumTitle = offer?.locked ? "Album bloccato" : offer?.album.shortTitle ?? track?.albumTitle;
  return <>
    {track ? <>
      <div className="jukebox-current">
        <RecordSleeve cover={track.cover} locked={offer?.locked} />
        <div className="jukebox-meta">
          <strong>{track.title}</strong>
          {!preview && <button type="button" aria-label="Preferito" title={liked ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}
            aria-pressed={liked} onClick={() => favorite(track.id)}>
            <Heart size={20} fill={liked ? "currentColor" : "none"} />
          </button>}
          <span>{preview && "Anteprima · "}{albumTitle}</span>
        </div>
      </div>
      {preview ? <div className="jukebox-range">
        {musicTime(preview.elapsed)}
        <ProgressBar key={track.id} label="Avanzamento anteprima" value={preview.elapsed} max={PREVIEW_SECONDS} />
        {musicTime(PREVIEW_SECONDS)}
      </div> : <TrackPosition playback={playback} />}
      <div className="jukebox-transport">
        <button type="button" aria-label="Riproduzione casuale" title="Riproduzione casuale" aria-pressed={shuffle}
          disabled={!!preview} onClick={() => player.shuffle()}><Shuffle /></button>
        <button type="button" aria-label="Brano precedente" disabled={!!preview} onClick={() => player.skip(-1)}><SkipBack fill="currentColor" /></button>
        <button type="button" className="jukebox-play" aria-label={preview ? "Ferma anteprima" : playing ? "Pausa musica" : "Riproduci"}
          onClick={() => player.toggle()}>{preview ? <Square fill="currentColor" /> :
            playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button>
        <button type="button" aria-label="Brano successivo" disabled={!!preview || !canSkipNext} onClick={() => player.skip(1)}><SkipForward fill="currentColor" /></button>
        <button type="button" aria-label={loop} title={loop} aria-pressed={repeat !== "off"}
          disabled={!!preview} onClick={() => player.cycleRepeat()}>{repeat === "one" ? <Repeat1 /> : <Repeat />}</button>
      </div>
    </> : <div className="jukebox-empty">
      <strong>La tua libreria è vuota</strong>
    </div>}
    <MusicVolume output={output} />
    {error && <p role="status">{error}</p>}
  </>;
}
