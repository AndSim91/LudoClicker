import albums from "./musicAlbums.json" with { type: "json" };

export interface Song {
  id: string;
  title: string;
  seconds: number;
  price: number;
}

export interface Track extends Song {
  albumId: string;
  albumTitle: string;
  cover: string;
  src: string;
}

export interface Album {
  id: string;
  title: string;
  shortTitle?: string;
  requiresAlbum?: string;
  artist: string;
  cover: string;
  tracks: Track[];
}

// Autori e tracce vivono nel catalogo. I salvataggi non possono indicare file da caricare.
export function makeAlbum(data: Omit<Album, "cover" | "tracks"> & { tracks: Song[] }): Album {
  const base = `/assets/audio/albums/${data.id}`;
  const cover = `${base}/cover.webp`;
  return {
    ...data, cover,
    tracks: data.tracks.map((song) => ({
      ...song, id: `${data.id}:${song.id}`, albumId: data.id, albumTitle: data.title,
      cover, src: `${base}/${song.id}.mp3`,
    })),
  };
}

// Un nuovo disco segue il precedente, salvo un requisito esplicito nel catalogo.
export const MUSIC_ALBUMS = albums.map((album, index) => makeAlbum({
  ...album, requiresAlbum: album.requiresAlbum ?? albums[index - 1]?.id,
}));

// Manteniamo l'ID dei vecchi salvataggi anche nel disco di LudoClicker.
export const CREDITS_TRACK = {
  id: "finale:credits", title: "A Story of LudoClicker", seconds: 155, price: 0,
  albumId: "vol-2",
  src: "/assets/audio/a-story-of-ludoclicker.mp3",
};

const albumsAfterFinale = MUSIC_ALBUMS.map((album) => {
  if (album.id !== CREDITS_TRACK.albumId) return album;
  const credits = { ...CREDITS_TRACK, albumTitle: album.title, cover: album.cover };
  return { ...album, tracks: [...album.tracks, credits] };
});

export function musicAlbums(completed: boolean): Album[] {
  return completed ? albumsAfterFinale : MUSIC_ALBUMS;
}

export function musicTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
