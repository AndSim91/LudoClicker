import { useRef, useState } from "react";
import { GripVertical, Heart, ListEnd, ListPlus, Lock, Play, X } from "lucide-react";
import { musicTime } from "../../content/musicCatalog";
import { usePlayback } from "./usePlayback";
import { playlistTracks } from "./musicQueue";

function Library() {
  const { player, queue, library, offers, completed, favorite, favorites, current } = usePlayback();
  const [list, setList] = useState(queue.playlist);
  const tracks = playlistTracks(library, favorites, list);
  return <>
    {library.length > 0 && <div className="jukebox-filter">
      <select aria-label="Playlist" value={list} onChange={(event) => setList(event.target.value)}>
        <option value="all">Tutta la mia musica</option>
        <option value="favorites">Preferiti</option>
        {offers.map(({ album, available, locked }) => available.length > 0 &&
          <option key={album.id} value={album.id}>{locked ? "Album bloccato" : album.shortTitle ?? album.title}</option>)}
        {completed && <option value="finale">Titoli di coda</option>}
      </select>
      <button type="button" disabled={!tracks.length} aria-label="Riproduci playlist"
        onClick={() => player.playList(list, tracks)}><Play size={16} /> Ascolta</button>
    </div>}
    <div className="jukebox-rows">
      {tracks.map((track) => {
        const liked = favorites.includes(track.id);
        return <div className="jukebox-row" key={track.id}>
          <button type="button" className="jukebox-track" title={track.title} onClick={() => player.playList(list, tracks, track.id)}>
            <Play size={15} /><span>{track.title}</span>
          </button>
          <button type="button" title="Preferito" aria-label={`Preferito · ${track.title}`} aria-pressed={liked}
            onClick={() => favorite(track.id)}><Heart fill={liked ? "currentColor" : "none"} /></button>
          <button type="button" title="Riproduci dopo" aria-label={`Riproduci dopo · ${track.title}`} disabled={track === current}
            onClick={() => player.enqueue(track.id, true)}><ListPlus /></button>
          <button type="button" title="Aggiungi in coda" aria-label={`Aggiungi in coda · ${track.title}`} disabled={track === current}
            onClick={() => player.enqueue(track.id, false)}><ListEnd /></button>
        </div>;
      })}
      {!tracks.length && <p>{!library.length ? "Scegli un brano o un album nel negozio musicale." :
        list === "favorites" ? "Usa il cuore per aggiungere i tuoi preferiti." : "Nessun brano disponibile."}</p>}
      {!completed && list === "all" && <p className="jukebox-secret"><Lock size={15} /> Traccia segreta · Completa la storia</p>}
    </div>
  </>;
}

function Upcoming() {
  const { player, library, queue } = usePlayback();
  const rows = useRef<HTMLDivElement>(null);
  const dragging = useRef<number | null>(null);
  return <div className="jukebox-rows" ref={rows}
    onPointerMove={(event) => {
      if (dragging.current === null) return;
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-queue-index]");
      if (!target || !event.currentTarget.contains(target)) return;
      const to = Number(target.dataset.queueIndex);
      if (to !== dragging.current) {
        player.editUpcoming(dragging.current, to);
        dragging.current = to;
      }
    }}
    onLostPointerCapture={() => { dragging.current = null; }}>
    {queue.order.slice(queue.index + 1).map((id, offset) => {
      const track = library.find((entry) => entry.id === id);
      if (!track) return null;
      const index = queue.index + 1 + offset;
      return <div className="jukebox-row" data-queue-index={index} key={id}>
        <button type="button" className="jukebox-grip" title="Trascina o usa le frecce su e giù"
          aria-label={`Sposta ${track.title} con le frecce su e giù`}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            dragging.current = index;
            // La lista rimane al suo posto anche mentre React sposta il pulsante.
            rows.current?.setPointerCapture(event.pointerId);
          }}
          onKeyDown={(event) => {
            if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
            event.preventDefault();
            player.editUpcoming(index, index + (event.key === "ArrowUp" ? -1 : 1));
          }}><GripVertical /></button>
        <button type="button" className="jukebox-track" title={track.title} onClick={() => player.jump(index)}>
          <span>{track.title}</span>
        </button>
        <span>{musicTime(track.seconds)}</span>
        <button type="button" aria-label={`Rimuovi ${track.title} dalla coda`} onClick={() => player.editUpcoming(index)}><X /></button>
      </div>;
    })}
    {queue.index + 1 >= queue.order.length && <p>Nessun altro brano in coda.</p>}
  </div>;
}

export function MusicLists() {
  const { queue } = usePlayback();
  const count = Math.max(0, queue.order.length - queue.index - 1);
  const [upcoming, setUpcoming] = useState(count > 0);
  return <>
    <div className="jukebox-tabs">
      <button type="button" aria-pressed={!upcoming} onClick={() => setUpcoming(false)}>Libreria</button>
      <button type="button" aria-pressed={upcoming} onClick={() => setUpcoming(true)}>Coda ({count})</button>
    </div>
    {upcoming ? <Upcoming /> : <Library />}
  </>;
}
