import { Pause, Play, SkipBack, SkipForward, Square } from "lucide-react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { musicTime } from "../../content/musicCatalog";
import { MusicVolume } from "./MusicVolume";
import type { usePlayback } from "./usePlayback";
import "../../styles/mini-player.css";

export function MiniPlayer({ playback }: { playback: ReturnType<typeof usePlayback> }) {
  const { current, playing, elapsed, duration, previewId, player, canSkipNext, output } = playback;
  const ready = !playing && !previewId;
  const title = previewId ? "Anteprima" : current?.title ?? "Nessun brano";
  const length = duration || current?.seconds || 0;
  const time = `${musicTime(elapsed)} / ${musicTime(Math.round(length))}`;
  const action = previewId ? "Ferma anteprima" : playing ? "Pausa musica" :
    elapsed > 0 ? "Riprendi musica" : "Riproduci musica";
  return (
    <div className="mini-player" data-ready={ready} role="group" aria-label={`Lettore rapido · ${title}`}>
      <span className="mini-player-track" title={previewId ? "Anteprima di 15 secondi" :
        current ? `${title} · ${time}` : "Scegli un brano nel negozio musicale"}>
        <strong>{title}</strong>
        {playing && !previewId && <ProgressBar key={current?.id} className="mini-player-progress"
          label="Avanzamento del brano" value={elapsed} max={length} valueText={time} />}
      </span>
      {playing && !previewId && <button className="mini-player-previous" type="button" title="Brano precedente"
        aria-label="Brano precedente" onClick={() => player.skip(-1)}>
        <SkipBack strokeWidth={1.5} fill="currentColor" />
      </button>}
      <button className="mini-player-toggle" type="button" title={action} aria-label={action}
        disabled={!current && !previewId} onClick={() => player.toggle()}>
        {previewId ? <Square fill="currentColor" /> :
          playing ? <Pause strokeWidth={1} fill="currentColor" /> : <Play strokeWidth={1.5} fill="currentColor" />}
      </button>
      {playing && !previewId && <button className="mini-player-next" type="button" title="Brano successivo"
        aria-label="Brano successivo" disabled={!canSkipNext} onClick={() => player.skip(1)}>
        <SkipForward strokeWidth={1.5} fill="currentColor" />
      </button>}
      {!ready && <MusicVolume compact output={output} />}
    </div>
  );
}
