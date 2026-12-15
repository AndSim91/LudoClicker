import { useRef, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { SUPERBA_EDITIONS, nextSuperbaEdition, type SuperbaEdition } from "../../content/superbaEditions";

/** Sfogliare i loghi non cambia l'edizione in gioco. */
function SuperbaGallery({ active }: { active: SuperbaEdition }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState(active);
  const distance = SUPERBA_EDITIONS.indexOf(preview) - SUPERBA_EDITIONS.indexOf(active);
  const status = distance < 0 ? "Già sbloccato" : distance === 0 ? "Logo attuale"
    : distance === 1 ? "Alla prossima vittoria" : `Tra ${distance} vittorie`;
  return (
    <>
      <button type="button" className="superba-history-button" aria-haspopup="dialog"
        onClick={() => { setPreview(active); dialog.current?.showModal(); }}>
        Storia dei loghi <Icon name="arrowRight" />
      </button>
      <dialog className="superba-gallery" ref={dialog} aria-labelledby="superba-history-title">
        <header>
          <h3 id="superba-history-title">Storia dei loghi</h3>
          <button type="button" aria-label="Chiudi lo storico" onClick={() => dialog.current?.close()}>×</button>
        </header>
        <div className="superba-years" role="group" aria-label="Edizioni della Superba">
          {SUPERBA_EDITIONS.map((edition) => (
            <button type="button" key={edition.year} aria-pressed={preview === edition}
              onClick={() => setPreview(edition)}>
              <img src={edition.logo} alt="" loading="lazy" />
              {edition.year}
            </button>
          ))}
        </div>
        <section aria-live="polite">
          <img src={preview.logo} alt={`Logo della Superba ${preview.year}`} />
          <div>
            <span>{preview.year} · {status}</span>
            <h4>{preview.title}</h4>
            <p>{preview.story}</p>
          </div>
        </section>
      </dialog>
    </>
  );
}

export function SuperbaHero({ edition, city }: { edition: SuperbaEdition; city: string }) {
  const next = nextSuperbaEdition(edition);
  return (
    <div className="superba-heading">
      <div>
        <h2 id="reptile-title">Torneo della <span>Superba <em>{edition.year}</em></span></h2>
        <strong>{edition.title}</strong>
        <p>{next ? `Vinci la Superba per sbloccare il logo ${next.year}.` : "Hai sbloccato tutti i loghi della Superba."}</p>
        <SuperbaGallery active={edition} />
      </div>
      <img src={edition.logo} alt={`Torneo della Superba · ${city} · ${edition.title}`} />
    </div>
  );
}
