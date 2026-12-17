import { useEffect, useState, type CSSProperties } from "react";
import { Lock, Music, Pause, Play, Square, Volume2 } from "lucide-react";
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

function TrackRow({ track, album, owned, price, completes, onBuy, available, funds, lockMessage }: {
  track: Track; album: Album; owned: boolean; price: number;
  completes: boolean; onBuy: Props["onBuy"]; available: Track[]; funds: number; lockMessage?: string;
}) {
  const { player, previewId, playing, current, elapsed } = usePlayback();
  const preview = !owned && previewId === track.id;
  const selected = !previewId && current?.id === track.id;
  const active = selected && playing;
  const resume = selected && !playing && elapsed > 0;
  const action = !owned ? (preview ? "Ferma anteprima" : "Anteprima di 15 secondi")
    : active ? "Pausa" : resume ? "Riprendi" : "Riproduci";
  const label = completes ? "Completa album" : "Compra";
  return <li className="music-song" data-active={preview || active}>
    <button type="button" className="music-audition"
      aria-label={`${action} · ${track.title}`}
      title={action}
      onClick={() => {
        if (!owned) player.togglePreview(track);
        else if (active || resume) player.toggle();
        else player.playList(album.id, available, track.id);
      }}>
      {preview ? <Square size={15} fill="currentColor" /> :
        active ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill={owned ? "currentColor" : "none"} />}
      <span>{track.title}</span>
    </button>
    <span>{musicTime(track.seconds)}</span>
    {owned ? <strong>In libreria</strong> :
      <button type="button" className="music-purchase" disabled={!!lockMessage || funds < price}
        title={lockMessage ?? (funds < price ? `Mancano ${formatStat(price - funds)} €` : undefined)}
        aria-label={`${label} · ${track.title} · ${formatStat(price)} €`}
        onClick={() => onBuy(album.id, track.id)}>
        {lockMessage && <Lock size={13} aria-hidden="true" />}
        {label} {formatStat(price)} €
      </button>}
  </li>;
}

export function MusicShop({ state, onBuy }: Props) {
  const [albumIndex, setAlbumIndex] = useState(0);
  const album = MUSIC_ALBUMS[albumIndex];
  const { purchased } = state.music;
  const { missing, remaining, lockedBy } = albumOffer(album, purchased);
  const lockMessage = lockedBy ? `Completa ${lockedBy} per sbloccare gli acquisti.` : undefined;
  const next = MUSIC_ALBUMS.find((entry) => entry.requiresAlbum === album.id &&
    entry.tracks.some((track) => !ownsTrack(purchased, track)));
  const available = album.tracks.filter((track) => ownsTrack(purchased, track));
  const { player, error, output, previewId } = usePlayback();
  const loaded = album.tracks.length > 0;
  useEffect(() => () => player.stopPreview(), [player, album]);
  return <div className="music-shop">
    <section className="music-album" aria-label="Album">
      <div className="music-album-info">
        <img src={album.cover} alt={`Copertina di ${album.title}`} />
        <div>
          {MUSIC_ALBUMS.length > 1 ?
            <select aria-label="Album" title={album.title} value={albumIndex} onChange={(event) => setAlbumIndex(Number(event.target.value))}>
              {MUSIC_ALBUMS.map((entry, i) => <option key={entry.id} value={i}>{entry.shortTitle ?? entry.title}</option>)}
            </select> : <strong>{album.title}</strong>}
          <h2>{album.artist}</h2>
          {loaded && <span>{album.tracks.length === 1 ? "1 brano" : album.tracks.length + " brani"} · {available.length} in libreria</span>}
          {!loaded ? <span>In arrivo</span> : missing.length ?
            <button type="button" className="music-purchase" disabled={!!lockedBy || state.school.euros < remaining}
              title={lockMessage ?? (state.school.euros < remaining ? `Mancano ${formatStat(remaining - state.school.euros)} €` : "Sconto del 20% sul totale, al netto dei brani acquistati")}
              onClick={() => onBuy(album.id)}>
              {lockedBy && <Lock size={15} aria-hidden="true" />}
              {missing.length === album.tracks.filter((t) => t.price > 0).length ? "Album" : "Completa album"} · {formatStat(remaining)} €
            </button> : <strong>Album completo</strong>}
          {lockMessage ? <small className="music-unlock">{lockMessage}</small> : next && (
            missing.length ? <small className="music-unlock">Completa l’album per sbloccare {next.shortTitle ?? next.title}.</small> :
              <button type="button" className="music-next" onClick={() => setAlbumIndex(MUSIC_ALBUMS.indexOf(next))}>
                Vai a {next.shortTitle ?? next.title}
              </button>
          )}
        </div>
      </div>
      {loaded ? <div className="music-catalog">
        <div className="music-preview">
          <span>{previewId ? "Anteprima in corso" : missing.length ? "Anteprime di 15 secondi" : "Brani in libreria"}</span>
          <Volume2 size={16} />
          <input type="range" min="0" max="100" aria-label="Volume della musica nel negozio" value={output.volume}
            style={{ "--progress": output.volume + "%" } as CSSProperties}
            onChange={(event) => output.changeVolume(event.currentTarget.valueAsNumber)} />
          {output.volume}%
        </div>
        {error && <p role="status">{error}</p>}
        <ol>{album.tracks.map((track) =>
          <TrackRow key={track.id} track={track} album={album} owned={ownsTrack(purchased, track)} lockMessage={lockMessage}
            price={Math.min(track.price, remaining)} completes={track.price >= remaining && missing.length > 1}
            onBuy={onBuy} available={available} funds={state.school.euros} />)}
        </ol>
      </div> : <div className="music-coming">
        <Music size={25} />
        <div><strong>Singoli e album</strong>
          <p>Da qui potrai ascoltare i brani in libreria e provare gli altri per 15 secondi prima di acquistarli.</p>
        </div>
      </div>}
    </section>
  </div>;
}
