import { Pause, Play, SkipBack, SkipForward, Square, Volume2, VolumeX } from "lucide-react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { musicTime } from "../../content/musicCatalog";
import type { usePlayback } from "./usePlayback";
import "../../styles/mini-player.css";

export function MiniPlayer({ playback }: { playback: ReturnType<typeof usePlayback> }) {
  const { current, playing, elapsed, duration, previewId, player, canSkipNext, output } = playback;
  const title = previewId ? "Anteprima" : current?.title;
  const length = duration || current?.seconds || 0;
  const time = `${musicTime(elapsed)} / ${musicTime(Math.round(length))}`;
  const action = previewId ? "Ferma anteprima" : playing ? "Pausa musica" : "Riprendi musica";
  const volumeAction = output.volume ? "Silenzia musica" : "Riattiva musica";
  return (
    <div className="mini-player" role="group" aria-label={`Lettore rapido · ${title}`}>
      <span className="mini-player-track" title={previewId ? "Anteprima di 15 secondi" : `${title} · ${time}`}>
        <strong>{title}</strong>
        {!previewId && <ProgressBar key={current?.id} className="mini-player-progress"
          label="Avanzamento del brano" value={elapsed} max={length} valueText={time} />}
      </span>
      {!previewId && <button className="mini-player-previous" type="button" title="Brano precedente"
        aria-label="Brano precedente" onClick={() => player.skip(-1)}>
        <SkipBack strokeWidth={1.5} fill="currentColor" />
      </button>}
      <button className="mini-player-toggle" type="button" title={action} aria-label={action}
        onClick={() => player.toggle()}>
        {previewId ? <Square fill="currentColor" /> :
          playing ? <Pause strokeWidth={1} fill="currentColor" /> : <Play strokeWidth={1.5} fill="currentColor" />}
      </button>
      {!previewId && <button className="mini-player-next" type="button" title="Brano successivo"
        aria-label="Brano successivo" disabled={!canSkipNext} onClick={() => player.skip(1)}>
        <SkipForward strokeWidth={1.5} fill="currentColor" />
      </button>}
      <button className="mini-player-volume" type="button" title={volumeAction} aria-label={volumeAction}
        onClick={output.toggleMute}>
        {output.volume ? <Volume2 /> : <VolumeX />}
      </button>
    </div>
  );
}
