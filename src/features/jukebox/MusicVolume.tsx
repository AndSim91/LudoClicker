import { useRef, useState, type CSSProperties } from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { Music } from "./usePlayback";

export function MusicVolume({ output, compact = false }: { output: Music["output"]; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const { volume, toggleMute, changeVolume } = output;
  const label = volume ? "Silenzia musica" : "Riattiva musica";
  const speaker = <button ref={button} type="button" aria-label={label} onClick={toggleMute}>
    {volume ? <Volume2 /> : <VolumeX />}
  </button>;
  const control = <>
    <input type="range" min="0" max="100" value={volume}
      aria-label={compact ? "Volume della musica nella barra" : "Volume della musica"}
      style={{ "--progress": volume + "%" } as CSSProperties}
      aria-valuetext={volume + "%"} onChange={(event) => changeVolume(event.currentTarget.valueAsNumber)} />
    <span>{volume}%</span>
  </>;
  if (!compact) return <div className="jukebox-range">{speaker}{control}</div>;

  return <div className="mini-player-volume"
    onPointerEnter={() => setOpen(true)}
    onPointerLeave={(event) => { if (!event.buttons) setOpen(false); }}
    onFocus={() => setOpen(true)}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={(event) => {
      if (event.key !== "Escape" || !open) return;
      event.stopPropagation();
      button.current?.focus();
      setOpen(false);
    }}>
    {speaker}
    {open && <div className="mini-player-popover"><div className="jukebox-range">{control}</div></div>}
  </div>;
}
