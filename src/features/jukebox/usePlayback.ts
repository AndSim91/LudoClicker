import { createContext, useContext, useSyncExternalStore } from "react";
import type { Track } from "../../content/musicCatalog";
import type { AlbumOffer } from "../../game/musicShop";
import type { useMusicOutput } from "./musicOutput";
import type { MusicPlayer } from "./musicPlayer";

export interface Music {
  output: ReturnType<typeof useMusicOutput>;
  player: MusicPlayer;
  offers: AlbumOffer[];
  library: Track[];
  favorites: string[];
  favorite: (id: string) => void;
  openShop: () => void;
  completed: boolean;
  darkMode: boolean;
  blocked: boolean;
}

export const MusicContext = createContext<Music | null>(null);

export function useOptionalMusic() {
  return useContext(MusicContext);
}

export function usePlayback() {
  const music = useContext(MusicContext)!;
  const { player, library } = music;
  const playback = useSyncExternalStore(player.subscribe, player.getSnapshot);
  const { order, index, repeat } = playback.queue;
  const current = library.find((entry) => entry.id === order[index]);
  const canSkipNext = index < order.length - 1 || repeat === "all";
  return { ...music, ...playback, previewId: playback.preview?.track.id, current, canSkipNext };
}
