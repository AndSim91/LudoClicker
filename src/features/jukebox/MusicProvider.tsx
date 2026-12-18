import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { musicAlbums } from "../../content/musicCatalog";
import { albumOffers, musicLibrary } from "../../game/musicShop";
import type { MusicSession } from "../../game/musicSession";
import type { GameState } from "../../game/types";
import { useMusicOutput } from "./musicOutput";
import { MusicPlayer } from "./musicPlayer";
import { useMusicSession } from "./useMusicSession";
import { MusicContext, useOptionalMusic, type Music } from "./usePlayback";
import "../../styles/jukebox.css";

export function MusicProvider({ collection, completed, darkMode, blocked, favorite, openShop,
  unlocked = true, onSessionChange, children }: {
  collection: GameState["music"];
  completed: boolean;
  unlocked?: boolean;
  onSessionChange?: (session: MusicSession) => void;
  children: ReactNode;
} & Pick<Music, "darkMode" | "blocked" | "favorite" | "openShop">) {
  const { purchased, favorites } = collection;
  const offers = useMemo(() => albumOffers(purchased, musicAlbums(completed)), [purchased, completed]);
  const library = useMemo(() => musicLibrary(offers), [offers]);
  const [player] = useState(() => new MusicPlayer(library, favorites, unlocked ? collection.session : undefined));
  const output = useMusicOutput(darkMode);
  useLayoutEffect(() => () => player.dispose(), [player]);
  useLayoutEffect(() => player.sync(library, favorites), [player, library, favorites]);
  useLayoutEffect(() => player.setVolume(output.volume), [player, output.volume]);
  // Solo all'ingresso: Play deve restare disponibile anche in Outlook.
  useLayoutEffect(() => {
    if (output.pauseOnOutlook) player.pause("outlook");
  }, [player, output.pauseOnOutlook]);
  useMusicSession(player, {
    darkMode,
    blocked: blocked || !unlocked,
    audible: output.volume > 0,
    remember: unlocked ? onSessionChange : undefined,
  });
  return <MusicContext.Provider value={{ output, player, offers, library, favorites, favorite, openShop, darkMode, blocked }}>
    {children}
  </MusicContext.Provider>;
}

export function OutlookMusicSetting() {
  const music = useOptionalMusic();
  if (!music) return null;
  return <label className="settings-toggle-row">
    <span><strong>Metti in pausa la musica quando entri in Outlook</strong><small>La musica riprende quando torni in Onde. Puoi anche premere Play in Outlook.</small></span>
    <input type="checkbox" checked={music.output.quietOutlook}
      onChange={(event) => music.output.changeQuietOutlook(event.target.checked)} />
  </label>;
}
