import { useEffect, useState, type CSSProperties } from "react";
import { AudioLines, Check, Pause, Play, Square, Volume2, VolumeX } from "lucide-react";
import { musicTime, type Track } from "../../content/musicCatalog";
import type { AlbumOffer } from "../../game/musicShop";
import { formatStat } from "../../shared/formatters";
import { AlbumShelf } from "./AlbumShelf";
import { PREVIEW_SECONDS } from "./musicPlayer";
import { usePlayback } from "./usePlayback";
import "../../styles/music-shop.css";

interface Props {
  funds: number;
  onBuy: (albumId: string, trackId?: string) => void;
}

export function MusicShopControls() {
  const { output, previewId } = usePlayback();
  return <div className="music-preview">
    <button type="button" onClick={output.toggleMute}
      aria-label={output.volume ? "Silenzia musica nel negozio" : "Riattiva musica nel negozio"}>
      {output.volume ? <Volume2 /> : <VolumeX />}
    </button>
    <input type="range" min="0" max="100" aria-label="Volume della musica nel negozio" value={output.volume}
      style={{ "--progress": output.volume + "%" } as CSSProperties}
      onChange={(event) => output.changeVolume(event.currentTarget.valueAsNumber)} />
    <span>{output.volume}%</span>
    <span>{previewId ? "Anteprima in corso" : `Anteprime di ${PREVIEW_SECONDS} s`}</span>
  </div>;
}

function TrackRow({ track, index, offer, onBuy, funds }: Props & {
  track: Track; index: number; offer: AlbumOffer;
}) {
  const { player, previewId, playing, current, elapsed } = usePlayback();
  const owned = offer.available.includes(track);
  const preview = !owned && previewId === track.id;
  const selected = !previewId && current?.id === track.id;
  const active = selected && playing;
  const resume = selected && !playing && elapsed > 0;
  const action = !owned ? (preview ? "Ferma anteprima" : `Anteprima di ${PREVIEW_SECONDS} secondi`)
    : active ? "Pausa" : resume ? "Riprendi" : "Riproduci";
  const { price } = track;
  return <li className="music-song" data-active={preview || active}>
    <button type="button" className="music-audition"
      aria-label={`${action} · ${track.title}`} title={action}
      onClick={() => {
        if (!owned) player.togglePreview(track);
        else if (active || resume) player.toggle();
        else player.playList(offer.album.id, offer.available, track.id);
      }}>
      <span className="music-song-icon" aria-hidden="true">
        {(preview || active) && <AudioLines />}
        {preview ? <Square fill="currentColor" /> : active ? <Pause fill="currentColor" /> : <Play />}
      </span>
      <span>{String(index + 1).padStart(2, "0")}</span>
      <strong>{track.title}</strong>
    </button>
    <span>{musicTime(track.seconds)}</span>
    {owned ? <strong className="music-owned"><Check aria-hidden="true" /> In libreria</strong> :
      <button type="button" className="music-purchase" disabled={funds < price}
        title={funds < price ? `Mancano ${formatStat(price - funds)} €` : undefined}
        aria-label={`Compra · ${track.title} · ${formatStat(price)} €`}
        onClick={() => onBuy(offer.album.id, track.id)}>
        Compra · {formatStat(price)} €
      </button>}
  </li>;
}

export function MusicShop({ funds, onBuy }: Props) {
  const { player, error, offers } = usePlayback();
  const [selected, setSelected] = useState(() => offers.find((entry) => !entry.locked && entry.missing.length)?.album.id);
  const offer = offers.find((entry) => !entry.locked && entry.album.id === selected)
    ?? offers.find((entry) => !entry.locked);
  const album = offer?.album;
  useEffect(() => () => player.stopPreview(), [player, album]);
  if (!offer || !album) return <p>Nuovi album in arrivo.</p>;
  const { remaining, available } = offer;
  return <div className="music-shop">
    <div className="music-layout">
      <AlbumShelf offers={offers} selected={album.id} onSelect={setSelected} />
      <section key={album.id} className="music-catalog" aria-labelledby="music-title">
        <div className="music-heading">
          <div>
            <h2 id="music-title">{album.shortTitle ?? album.title}</h2>
            <span>{album.artist} · {album.tracks.length === 1 ? "1 brano" : `${album.tracks.length} brani`}</span>
          </div>
          {remaining > 0 && <button type="button" className="music-purchase" disabled={funds < remaining}
            title={funds < remaining ? `Mancano ${formatStat(remaining - funds)} €` : "Acquista tutti i brani che mancano in libreria"}
            onClick={() => onBuy(album.id)}>
            {available.length ? "Completa album" : "Album"} · {formatStat(remaining)} €
          </button>}
        </div>
        {error && <p role="status">{error}</p>}
        {album.tracks.length ? <ol>{album.tracks.map((track, index) =>
          <TrackRow key={track.id} track={track} index={index} offer={offer} onBuy={onBuy} funds={funds} />)}
        </ol> : <p>I brani di questo album saranno disponibili a breve.</p>}
      </section>
    </div>
  </div>;
}
