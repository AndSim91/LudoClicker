import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { musicLibrary } from "../../game/musicShop";
import type { GameState } from "../../game/types";
import { useMusicOutput } from "./musicOutput";
import { MusicPlayer } from "./musicPlayer";
import { MusicContext, useOptionalMusic, type Music } from "./usePlayback";
import "../../styles/jukebox.css";

export function MusicProvider({ collection, completed, darkMode, blocked, favorite, openShop, children }: {
  collection: GameState["music"];
  children: ReactNode;
} & Pick<Music, "completed" | "darkMode" | "blocked" | "favorite" | "openShop">) {
  const { purchased, favorites } = collection;
  const library = useMemo(() => musicLibrary(purchased, completed), [purchased, completed]);
  const [player] = useState(() => new MusicPlayer(library, favorites));
  const output = useMusicOutput(darkMode);
  useLayoutEffect(() => () => player.dispose(), [player]);
  useLayoutEffect(() => player.sync(library, favorites), [player, library, favorites]);
  useLayoutEffect(() => player.setVolume(output.volume), [player, output.volume]);
  return <MusicContext.Provider value={{ output, player, library, favorites, favorite, openShop, darkMode, completed, blocked }}>
    {children}
  </MusicContext.Provider>;
}

export function OutlookMusicSetting() {
  const music = useOptionalMusic();
  if (!music) return null;
  return <label className="settings-toggle-row">
    <span><strong>Silenzia la musica in modalità Outlook</strong><small>Con F9 il volume si azzera temporaneamente. Puoi riattivarlo dal lettore.</small></span>
    <input type="checkbox" checked={music.output.quietOutlook}
      onChange={(event) => music.output.changeQuietOutlook(event.target.checked)} />
  </label>;
}
