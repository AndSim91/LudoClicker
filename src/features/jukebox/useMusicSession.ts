import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import type { MusicSession } from "../../game/musicSession";
import type { MusicPlayer } from "./musicPlayer";

interface SessionOptions {
  darkMode: boolean;
  blocked: boolean;
  audible: boolean;
  remember?: (session: MusicSession) => void;
}

export function useMusicSession(player: MusicPlayer, { darkMode, blocked, audible, remember }: SessionOptions) {
  const pending = useSyncExternalStore(player.subscribe, () => {
    const { previewId, resumePending } = player.getSnapshot();
    return previewId ? false : resumePending;
  });

  useLayoutEffect(() => {
    if (!remember) return;
    let last: MusicSession | undefined;
    function save() {
      const { queue, playing, resumePending, elapsed } = player.getSnapshot();
      // L'anteprima e la pausa temporanea per i titoli non sostituiscono il brano.
      // Solo il ritorno in Onde può annullare la pausa di F9. Ricaricando si resta in pausa.
      const active = playing || resumePending === "restore" || resumePending === "gesture";
      const session = { queue, playing: audible && active, elapsed: Math.floor(elapsed) };
      if (last?.queue === queue && last.playing === session.playing && last.elapsed === session.elapsed) return;
      last = session;
      remember?.(session);
    }
    save();
    return player.subscribe(save);
  }, [player, remember, audible]);

  useEffect(() => {
    if (blocked || !pending || !audible) return;
    if (pending === "outlook") {
      if (darkMode) player.restorePlayback();
      return;
    }
    if (pending === "restore") {
      // Attendi il montaggio definitivo e l'applicazione del volume, anche in Strict Mode.
      let cancelled = false;
      queueMicrotask(() => { if (!cancelled) player.restorePlayback(); });
      return () => { cancelled = true; };
    }
    // Intercetta il primo gesto anche se la pagina ne ferma la propagazione.
    // I pulsanti del lettore gestiscono già il clic, evitando un doppio Play/Pausa.
    const retry = (event: Event) => {
      if (event.target instanceof Element && event.target.closest(".jukebox-anchor button, .music-shop button")) return;
      if (event instanceof KeyboardEvent && (event.ctrlKey || event.altKey || event.metaKey ||
        event.key === "Escape" || event.key === "Tab" || event.key === "F5" || event.key === "F9" ||
        (event.target instanceof Element && event.target.closest("button, input, select")))) return;
      player.restorePlayback();
    };
    window.addEventListener("click", retry, true);
    window.addEventListener("keydown", retry, true);
    return () => {
      window.removeEventListener("click", retry, true);
      window.removeEventListener("keydown", retry, true);
    };
  }, [player, blocked, pending, audible, darkMode]);
}
