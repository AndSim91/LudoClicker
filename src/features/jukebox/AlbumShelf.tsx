import { useEffect, useRef } from "react";
import { Check, LockKeyhole } from "lucide-react";
import { ProgressBar } from "../../components/common/ProgressBar";
import type { AlbumOffer } from "../../game/musicShop";

export function AlbumShelf({ offers, selected, onSelect }: {
  offers: AlbumOffer[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const active = useRef<HTMLButtonElement>(null);
  const index = offers.findIndex(({ album }) => album.id === selected);
  const showNext = !offers[index].missing.length && offers[index + 1]?.locked === false;
  useEffect(() => {
    const record = active.current;
    if (!record || offers.length < 3) return;
    const align = () => {
      const nearest = { block: "nearest", inline: "nearest" } as const;
      if (showNext) record.nextElementSibling?.scrollIntoView?.(nearest);
      record.scrollIntoView?.(nearest);
    };
    align();
    if (typeof ResizeObserver === "undefined") return;
    const resize = new ResizeObserver(align);
    resize.observe(record);
    return () => resize.disconnect();
  }, [selected, showNext, offers.length]);

  return <section className="music-shelf" aria-label="Album">
    {offers.map(({ album, locked, available, missing }, index) => {
      const title = album.shortTitle ?? album.title;
      const count = album.tracks.length;
      const isSelected = selected === album.id;
      const hint = index === 1 ? "Completa l’album precedente" : "Completa gli album precedenti";
      const progress = !count ? "In arrivo" : missing.length ? `${available.length} di ${count} in libreria` : "Album completo";
      return <button key={album.id} type="button" className="music-record" disabled={locked}
        aria-label={locked ? `Album bloccato. ${hint}` : `${title} · ${album.artist} · ${progress}`}
        ref={isSelected ? active : null} aria-pressed={isSelected}
        onClick={() => onSelect(album.id)}>
        <span className="music-sleeve">
          <img className="music-vinyl" src="/assets/audio/vinyl.webp" alt="" />
          {locked ? <span className="music-mystery"><LockKeyhole aria-hidden="true" /></span> :
            <img className="music-cover" src={album.cover} alt="" />}
        </span>
        {locked ? <span className="music-record-info">
          <strong>Album bloccato</strong>
          <span>{hint}</span>
        </span> : <span className="music-record-info">
          <strong>{title}</strong>
          <span>{album.artist}</span>
          {!count || missing.length ? <span>{progress}</span> :
            <span className="music-complete">
              <Check aria-hidden="true" /> Album completo <span>{count}/{count}</span>
            </span>}
          {count > 0 && <ProgressBar className="music-collection-progress" value={available.length} max={count} ariaHidden />}
        </span>}
      </button>;
    })}
  </section>;
}
