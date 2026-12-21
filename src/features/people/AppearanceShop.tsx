import { Fragment, useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { APPEARANCE_SHOP, type AppearanceItem } from "../../content/appearanceShop";
import { GYM_SABER_COLORS } from "../../content/gymStages";
import { getAppearancePrice } from "../../game/appearanceShop";
import { formatCurrency, formatPercent, formatWholeCurrency } from "../../shared/formatters";
import { AppearancePreview } from "./AppearancePreview";
import { AppearanceSwatch } from "./AppearanceSwatch";
import { AthletePortrait } from "./AthletePortrait";
import { HiltSample } from "./HiltPicker";
import { memberProfile, type MemberProfile } from "./memberProfile";
import "../../styles/appearance-editor.css";
import "../../styles/appearance-shop.css";

const ITEMS_PER_PAGE = 9;
const categories = [
  ["male", "Capelli uomo"], ["female", "Capelli donna"], ["tunic", "Sottotuniche"], ["blade", "Lame"],
  ["hilt", "Else"],
] as const;

// Le prove usano modelli accademici indipendenti dagli iscritti e dai loro sblocchi.
function fitting(item: AppearanceItem): MemberProfile {
  const gender = item.field === "hair" ? item.category : "male";
  const model = memberProfile({ id: "shop", rarity: "common", gender }, { forms: ["course-y", "form-3-long"] });
  if (item.field === "hair") return { ...model, hair: item.value };
  if (item.field === "tunic") return { ...model, uniform: item.value };
  if (item.field === "hilt") return { ...model, saber: GYM_SABER_COLORS.common, hilt: item.value };
  return { ...model, saber: item.value };
}

function Sample({ item }: { item: AppearanceItem }) {
  if (item.field === "hair") return <AthletePortrait profile={fitting(item)} />;
  if (item.field === "hilt") return <HiltSample hilt={item.value} color={GYM_SABER_COLORS.common} />;
  return <AppearanceSwatch shop={item.field} color={item.value} />;
}

function Price({ item, currentMonth }: { item: AppearanceItem; currentMonth: number }) {
  const price = getAppearancePrice(item, currentMonth);
  return <small>{formatWholeCurrency(price)}{price < item.price && ` · −${formatPercent(1 - price / item.price)}`}</small>;
}

export function AppearanceShop({ funds, currentMonth, owned = [], onBuy }: {
  funds: number;
  currentMonth: number;
  owned?: readonly string[];
  onBuy: (id: string) => void;
}) {
  const [selected, select] = useState<AppearanceItem>(APPEARANCE_SHOP[0]);
  const acquired = owned.includes(selected.id);
  const price = getAppearancePrice(selected, currentMonth);
  const affordable = funds >= price;
  const items = APPEARANCE_SHOP.filter(item => item.category === selected.category);
  const pageCount = Math.ceil(items.length / ITEMS_PER_PAGE);
  const page = Math.floor(items.indexOf(selected) / ITEMS_PER_PAGE);
  const start = page * ITEMS_PER_PAGE;
  const visible = items.slice(start, start + ITEMS_PER_PAGE);

  return (
    <section className="appearance-shop" aria-label="Negozio estetico">
      <div className="shop-categories" role="group" aria-label="Categorie">
        {categories.map(([category, title]) => (
          <button type="button" key={category} aria-pressed={category === selected.category}
            onClick={() => select(APPEARANCE_SHOP.find(item => item.category === category)!)}>{title}</button>
        ))}
      </div>
      <div className="shop-fitting" data-paged={pageCount > 1 || undefined}>
        <AppearancePreview profile={fitting(selected)} />
        <div className="shop-items" data-category={selected.category} role="group" aria-label="Articoli" key={`${selected.category}-${page}`}>
          {visible.map((item, index) => {
            const previous = visible[index - 1];
            return (
              <Fragment key={item.id}>
                {item.field === "hilt" && (previous?.field !== "hilt" || item.group !== previous.group) &&
                  <h3>{item.group}</h3>}
                <button type="button" aria-pressed={item === selected} onClick={() => select(item)}>
                  <Sample item={item} />
                  <span>{item.name}
                    {owned.includes(item.id)
                      ? <small className="shop-owned"><Check size={14} /> Acquistato</small>
                      : <Price item={item} currentMonth={currentMonth} />}
                  </span>
                </button>
              </Fragment>
            );
          })}
        </div>
        {pageCount > 1 && (
          <nav className="shop-pages" aria-label="Pagine del catalogo">
            <button type="button" aria-label="Pagina precedente" disabled={page === 0}
              onClick={() => select(items[start - ITEMS_PER_PAGE])}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <span aria-live="polite" aria-atomic="true">Pagina {page + 1} di {pageCount}</span>
            <button type="button" aria-label="Pagina successiva" disabled={page === pageCount - 1}
              onClick={() => select(items[start + ITEMS_PER_PAGE])}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>
      <footer>
        <div>
          <h2 aria-live="polite">{selected.name}{selected.field === "hilt" && ` · ${selected.finish}`}{!acquired && price < selected.price && " · Offerta di giugno"}</h2>
          <p>{selected.field === "hair" ? "Ogni acquisto sblocca le acconciature per tutta la scuola"
            : selected.field === "hilt" ? "Per i preferiti che hanno superato il Corso Y."
            : "Personalizzazioni valide solo per gli atleti nella lista preferiti che abbiano completato CorsoY"}</p>
          <p role="status">{acquired ? "Sbloccato in Personalizza." : !affordable ? "Fondi insufficienti."
            : "L’acquisto resta valido anche cambiando scuola."}</p>
        </div>
        <div className="shop-checkout">
          <span>Fondi disponibili <strong>{formatCurrency(funds)}</strong></span>
          <button type="button" disabled={acquired || !affordable} onClick={() => onBuy(selected.id)}>
            {acquired ? "Acquistato" : `Acquista · ${formatWholeCurrency(price)}`}
          </button>
        </div>
      </footer>
    </section>
  );
}
