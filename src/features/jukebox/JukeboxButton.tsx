import { usePhoneBack } from "../../shared/usePhoneBack";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { AudioLines, ChevronRight, Music, Store, X } from "lucide-react";
import { usePlayback } from "./usePlayback";
import { PlayerControls } from "./PlayerControls";
import { MusicLists } from "./MusicLists";
import { MiniPlayer } from "./MiniPlayer";

export function JukeboxButton({ compact = false }: { compact?: boolean }) {
  const playback = usePlayback();
  const { openShop, darkMode, blocked, playing, previewId } = playback;
  const [themeWhenOpened, setOpen] = useState<boolean | null>(null);
  const mounted = themeWhenOpened === darkMode;
  const open = mounted && !blocked;
  if (!mounted && themeWhenOpened !== null) setOpen(null);
  const anchor = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  function close() {
    setOpen(null);
    trigger.current?.focus({ preventScroll: true });
  }

  usePhoneBack(open, close);
  useLayoutEffect(() => {
    if (!open) return;
    function position() {
      const box = trigger.current!.getBoundingClientRect();
      const popup = panel.current!;
      const center = box.left + box.width / 2;
      const left = Math.min(window.innerWidth - popup.offsetWidth - 8, Math.max(8, center - popup.offsetWidth * .375));
      popup.style.left = left + "px";
      popup.style.setProperty("--panel-top", box.bottom + 11 + "px");
      popup.style.setProperty("--note-x", center - left + "px");
    }
    function outside(event: Event) {
      if (!anchor.current?.contains(event.target as Node)) setOpen(null);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        close();
      }
    }
    position();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(position);
    observer?.observe(anchor.current!);
    observer?.observe(bar.current!);
    panel.current?.focus({ preventScroll: true });
    window.addEventListener("resize", position);
    window.addEventListener("keydown", handleKey, true);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("keydown", handleKey, true);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  return <div ref={anchor} className="jukebox-anchor">
    <div className="jukebox-bar" ref={bar}>
      <button ref={trigger} type="button" className="jukebox-trigger" aria-expanded={open} aria-controls="jukebox-panel"
        aria-label="Jukebox delle Onde" title="Jukebox delle Onde" disabled={blocked}
        data-playing={playing || !!previewId} onClick={() => setOpen(open ? null : darkMode)}>
        {compact && (playing || previewId) ? <AudioLines size={20} aria-hidden="true" /> : <Music size={20} aria-hidden="true" />}
      </button>
      {!compact && !blocked && <MiniPlayer playback={playback} />}
    </div>
    {mounted && <div ref={panel} hidden={blocked} id="jukebox-panel" role="dialog" aria-label="Jukebox delle Onde" tabIndex={-1}
      style={{ "--note-x": "90%" } as CSSProperties}>
      <div className="jukebox-body">
        <div className="jukebox-player">
          <div className="jukebox-heading">
            <strong>Jukebox delle Onde</strong>
            <button type="button" aria-label="Chiudi Jukebox" onClick={close}><X size={21} /></button>
          </div>
          <PlayerControls />
        </div>
        <div className="jukebox-browser">
          <MusicLists />
          <button type="button" className="jukebox-store" onClick={() => { close(); openShop(); }}>
            <Store size={18} /> Negozio musicale <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>}
  </div>;
}
