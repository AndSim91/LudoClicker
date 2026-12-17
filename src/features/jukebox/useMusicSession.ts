import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import type { MusicSession } from "../../game/musicSession";
import type { MusicPlayer } from "./musicPlayer";

export function useMusicSession(player: MusicPlayer, blocked: boolean, remember?: (session: MusicSession) => void) {
  const pending = useSyncExternalStore(player.subscribe, () => player.getSnapshot().resumePending);

  useLayoutEffect(() => {
    if (!remember) return;
    let last: MusicSession | undefined;
    function save() {
      const { queue, playing, resumePending, elapsed } = player.getSnapshot();
      // L'anteprima e la pausa temporanea per i titoli non sostituiscono il brano.
      const session = { queue, playing: playing || !!resumePending, elapsed: Math.floor(elapsed) };
      if (last?.queue === queue && last.playing === session.playing && last.elapsed === session.elapsed) return;
      last = session;
      remember?.(session);
    }
    save();
    return player.subscribe(save);
  }, [player, remember]);

  useEffect(() => {
    if (blocked || !pending) return;
    if (pending === "restore") {
      // Attendi il montaggio definitivo e l'applicazione del volume, anche in Strict Mode.
      let cancelled = false;
      queueMicrotask(() => { if (!cancelled) player.restorePlayback(); });
      return () => { cancelled = true; };
    }
    // Il browser richiede un gesto. Lascia precedenza ai comandi espliciti del lettore.
    const retry = (event: Event) => {
      if (event instanceof KeyboardEvent && (event.ctrlKey || event.altKey || event.metaKey ||
        event.key === "Escape" || event.key === "Tab" || event.key === "F5" ||
        (event.target instanceof Element && event.target.closest("button, input, select")))) return;
      player.restorePlayback();
    };
    window.addEventListener("click", retry);
    window.addEventListener("keydown", retry);
    return () => {
      window.removeEventListener("click", retry);
      window.removeEventListener("keydown", retry);
    };
  }, [player, blocked, pending]);
}
