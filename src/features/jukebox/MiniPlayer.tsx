import { Pause, Play, SkipBack, SkipForward, Square } from "lucide-react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { musicTime } from "../../content/musicCatalog";
import { PREVIEW_SECONDS } from "./musicPlayer";
import { MusicVolume } from "./MusicVolume";
import { TrackPosition } from "./TrackPosition";
import type { usePlayback } from "./usePlayback";
import "../../styles/mini-player.css";

export function MiniPlayer({ playback }: { playback: ReturnType<typeof usePlayback> }) {
  const { current, playing, elapsed, duration, preview, player, canSkipNext, output } = playback;
  const ready = !playing && !preview;
  const fullTrack = playing && !preview;
  const title = preview?.track.title ?? current?.title ?? "Nessun brano";
  const length = duration || current?.seconds || 0;
  const time = `${musicTime(elapsed)} / ${musicTime(Math.round(length))}`;
  const action = preview ? "Ferma anteprima" : playing ? "Pausa musica" :
    elapsed > 0 ? "Riprendi musica" : "Riproduci musica";
  return (
    <div className="mini-player" data-ready={ready} data-preview={!!preview} role="group"
      aria-label={`Lettore rapido · ${preview ? "Anteprima · " : ""}${title}`}>
      <span className="mini-player-track" title={preview ? `Anteprima di ${PREVIEW_SECONDS} secondi · ${title}` :
        current ? `${title} · ${time}` : "Scegli un brano nel negozio musicale"}>
        {preview ? <>
          <span className="mini-preview-title">
            <span>Anteprima</span>
            <strong>{title}</strong>
            <time>{musicTime(Math.ceil(PREVIEW_SECONDS - preview.elapsed))}</time>
          </span>
          <ProgressBar key={preview.track.id} className="mini-player-progress" label="Avanzamento anteprima"
            value={preview.elapsed} max={PREVIEW_SECONDS} />
        </> : <strong>{title}</strong>}
        {fullTrack && <TrackPosition playback={playback} compact />}
      </span>
      {fullTrack && <button className="mini-player-previous" type="button" title="Brano precedente"
        aria-label="Brano precedente" onClick={() => player.skip(-1)}>
        <SkipBack strokeWidth={1.5} fill="currentColor" />
      </button>}
      <button className="mini-player-toggle" type="button" title={action} aria-label={action}
        disabled={!current && !preview} onClick={() => player.toggle()}>
        {preview ? <Square fill="currentColor" /> :
          playing ? <Pause strokeWidth={1} fill="currentColor" /> : <Play strokeWidth={1.5} fill="currentColor" />}
      </button>
      {fullTrack && <button className="mini-player-next" type="button" title="Brano successivo"
        aria-label="Brano successivo" disabled={!canSkipNext} onClick={() => player.skip(1)}>
        <SkipForward strokeWidth={1.5} fill="currentColor" />
      </button>}
      {!ready && <MusicVolume compact output={output} />}
    </div>
  );
}
