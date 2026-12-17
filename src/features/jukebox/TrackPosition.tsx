import type { CSSProperties } from "react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { musicTime } from "../../content/musicCatalog";
import type { usePlayback } from "./usePlayback";

export function TrackPosition({ playback, compact = false }: {
  playback: ReturnType<typeof usePlayback>;
  compact?: boolean;
}) {
  const { current, duration, elapsed, player } = playback;
  const length = duration || current?.seconds || 0;
  const position = musicTime(elapsed);
  const total = musicTime(Math.round(length));
  const slider = <input type="range" min="0" max={length} step="0.1" value={Math.min(length, elapsed)}
    disabled={!duration} aria-label={compact ? "Posizione del brano nella barra" : "Posizione del brano"}
    aria-valuetext={compact ? `${position} / ${total}` : position}
    style={compact ? undefined : { "--progress": Math.min(100, 100 * elapsed / (length || 1)) + "%" } as CSSProperties}
    onChange={(event) => player.seek(event.currentTarget.valueAsNumber)} />;

  if (!compact) return <label className="jukebox-range">{position}{slider}{total}</label>;
  return <span className="mini-player-seek">
    <ProgressBar key={current?.id} className="mini-player-progress" ariaHidden value={elapsed} max={length} />
    {slider}
  </span>;
}
