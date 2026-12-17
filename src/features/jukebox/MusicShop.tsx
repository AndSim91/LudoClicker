import { useEffect, useState, type CSSProperties } from "react";
import { Check, Music, Play, Square, Volume2 } from "lucide-react";
import { MUSIC_ALBUMS, musicTime, type Album, type Track } from "../../content/musicCatalog";
import { albumOffer, ownsTrack } from "../../game/musicShop";
import type { GameState } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { usePlayback } from "./usePlayback";
import "../../styles/music-shop.css";

interface Props {
  state: GameState;
  onBuy: (albumId: string, trackId?: string) => void;
}

function JukeboxHeader() {
  const tracks = MUSIC_ALBUMS.flatMap((album) => album.tracks);
  const included = tracks.filter((song) => !song.price).length;
  return <section className="music-offer" aria-label="Jukebox delle Onde">
    <img src="/assets/audio/jukebox.webp" alt="" />
    <div>
      <strong>Attrezzatura · Permanente</strong>
      <h2>Jukebox delle Onde</h2>
      <p>Ascolta la tua musica mentre giochi.</p>
      <p>{!tracks.length ? "Il primo album è in preparazione." : included ?
        `${included === 1 ? "Un brano incluso" : included + " brani inclusi"} con il Jukebox.` :
        "Scegli i tuoi brani nel negozio."}</p>
    </div>
    <div className="music-status">
      <strong><Check /> Jukebox attivo</strong>
      <span>Apri la nota musicale nella barra in alto</span>
    </div>
  </section>;
}

function TrackRow({ track, album, owned, price, completes, onBuy, available, funds }: {
  track: Track; album: Album; owned: boolean; price: number;
  completes: boolean; onBuy: Props["onBuy"]; available: Track[]; funds: number;
}) {
  const { player, previewId, playing, current } = usePlayback();
  const preview = previewId === track.id;
  const active = preview || (!previewId && playing && current?.id === track.id);
  const action = owned ? "Riproduci" : "Anteprima di 15 secondi";
  const label = completes ? "Completa album" : "Compra";
  return <li className="music-song" data-active={active}>
    <button type="button" className="music-audition"
      aria-label={`${active ? "Ferma" : action} · ${track.title}`}
      title={active ? "Ferma" : action}
      onClick={() => {
        if (!owned) player.togglePreview(track);
        else if (active) player.toggle();
        else player.playList(album.id, available, track.id);
      }}>
      {active ? <Square size={15} fill="currentColor" /> : <Play size={16} />}
      {track.title}
    </button>
    <span>{musicTime(track.seconds)}</span>
    {owned ? <strong>In libreria</strong> :
      <button type="button" className="music-purchase" disabled={funds < price}
        title={funds < price ? `Mancano ${formatStat(price - funds)} €` : undefined}
        aria-label={`${label} · ${track.title} · ${formatStat(price)} €`}
        onClick={() => onBuy(album.id, track.id)}>
        {label} {formatStat(price)} €
      </button>}
  </li>;
}

export function MusicShop({ state, onBuy }: Props) {
  const [albumIndex, setAlbumIndex] = useState(0);
  const album = MUSIC_ALBUMS[albumIndex];
  const { purchased } = state.music;
  const { missing, remaining } = albumOffer(album, purchased);
  const available = album.tracks.filter((track) => ownsTrack(purchased, track));
  const { player, error, output, previewId } = usePlayback();
  const loaded = album.tracks.length > 0;
  useEffect(() => () => player.stopPreview(), [player, album]);
  return <div className="music-shop">
    <JukeboxHeader />
    <section className="music-album" aria-label="Album">
      <div className="music-album-info">
        <img src={album.cover} alt={`Copertina di ${album.title}`} />
        <div>
          {MUSIC_ALBUMS.length > 1 ?
            <select aria-label="Album" value={albumIndex} onChange={(event) => setAlbumIndex(Number(event.target.value))}>
              {MUSIC_ALBUMS.map((entry, i) => <option key={entry.id} value={i}>{entry.title}</option>)}
            </select> : <strong>{album.title}</strong>}
          <h3>{album.artist}</h3>
          {loaded && <span>{album.tracks.length === 1 ? "1 brano" : album.tracks.length + " brani"} · {available.length} in libreria</span>}
          {!loaded ? <span>In arrivo</span> : missing.length ?
            <button type="button" className="music-purchase" disabled={state.school.euros < remaining}
              title={state.school.euros < remaining ? `Mancano ${formatStat(remaining - state.school.euros)} €` : "Sconto del 20% sul totale, al netto dei brani acquistati"}
              onClick={() => onBuy(album.id)}>
              {missing.length === album.tracks.filter((t) => t.price > 0).length ? "Album" : "Completa album"} · {formatStat(remaining)} €
            </button> : <strong>Album completo</strong>}
        </div>
      </div>
      {loaded ? <div className="music-catalog">
        <div className="music-preview">
          <span>{previewId ? "Anteprima in corso" : "Anteprime di 15 secondi"}</span>
          <Volume2 size={16} />
          <input type="range" min="0" max="100" aria-label="Volume delle anteprime" value={output.volume}
            style={{ "--progress": output.volume + "%" } as CSSProperties}
            onChange={(event) => output.changeVolume(event.currentTarget.valueAsNumber)} />
          {output.volume}%
        </div>
        {error && <p role="status">{error}</p>}
        <ol>{album.tracks.map((track) =>
          <TrackRow key={track.id} track={track} album={album} owned={ownsTrack(purchased, track)}
            price={Math.min(track.price, remaining)} completes={track.price >= remaining && missing.length > 1}
            onBuy={onBuy} available={available} funds={state.school.euros} />)}
        </ol>
      </div> : <div className="music-coming">
        <Music size={25} />
        <div><strong>Singoli e album</strong>
          <p>Qui potrai ascoltare 15 secondi di ogni brano e scegliere se acquistarlo da solo o insieme all’album.</p>
        </div>
      </div>}
    </section>
  </div>;
}
