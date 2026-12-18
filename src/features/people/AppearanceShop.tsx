import { useState } from "react";
import { Check } from "lucide-react";
import { APPEARANCE_SHOP, type AppearanceItem } from "../../content/appearanceShop";
import { BLACK_BLADE } from "../../content/athleteLooks";
import { formatCurrency, formatWholeCurrency } from "../../shared/formatters";
import { AppearancePreview } from "./AppearancePreview";
import { AthletePortrait } from "./AthletePortrait";
import { memberProfile, type MemberProfile } from "./memberProfile";
import "../../styles/appearance-editor.css";
import "../../styles/appearance-shop.css";

const categories = [
  ["male", "Capelli uomo"], ["female", "Capelli donna"], ["tunic", "Sottotuniche"], ["blade", "Lame"],
] as const;

// Le prove usano modelli accademici indipendenti dagli iscritti e dai loro sblocchi.
function fitting(item: AppearanceItem): MemberProfile {
  const gender = item.field === "hair" ? item.category : "male";
  const model = memberProfile({ id: "shop", rarity: "common", gender }, { forms: ["course-y", "form-3-long"] });
  if (item.field === "hair") return { ...model, hair: item.value };
  if (item.field === "tunic") return { ...model, uniform: item.value };
  return { ...model, saber: item.value };
}

function Sample({ item }: { item: AppearanceItem }) {
  if (item.field === "hair") return <AthletePortrait profile={fitting(item)} />;
  return <i aria-hidden="true" className={`shop-${item.field}${item.value === BLACK_BLADE ? " black-blade" : ""}`}
    style={{ color: item.value }} />;
}

export function AppearanceShop({ funds, owned = [], onBuy }: {
  funds: number;
  owned?: readonly string[];
  onBuy: (id: string) => void;
}) {
  const [selected, select] = useState<AppearanceItem>(APPEARANCE_SHOP[0]);
  const acquired = owned.includes(selected.id);
  const affordable = funds >= selected.price;
  const items = APPEARANCE_SHOP.filter(item => item.category === selected.category);

  return (
    <section className="appearance-shop" aria-label="Negozio estetico">
      <div className="shop-categories" role="group" aria-label="Categorie">
        {categories.map(([category, title]) => (
          <button type="button" key={category} aria-pressed={category === selected.category}
            onClick={() => select(APPEARANCE_SHOP.find(item => item.category === category)!)}>{title}</button>
        ))}
      </div>
      <div className="shop-fitting">
        <AppearancePreview profile={fitting(selected)} />
        <div className="shop-items" role="group" aria-label="Articoli">
          {items.map(item => (
            <button type="button" key={item.id} aria-pressed={item === selected} onClick={() => select(item)}>
              <Sample item={item} />
              <span>{item.name}
                {owned.includes(item.id)
                  ? <small className="shop-owned"><Check size={14} /> Acquistato</small>
                  : <small>{formatWholeCurrency(item.price)}</small>}
              </span>
            </button>
          ))}
        </div>
      </div>
      <footer>
        <div>
          <h2 aria-live="polite">{selected.name}</h2>
          <p>{selected.field === "hair" ? "Può comparire anche sugli allievi senza stella."
            : "Per tutti i preferiti che hanno superato il Corso Y."}</p>
          <p role="status">{acquired ? "Sbloccato in Personalizza." : !affordable ? "Fondi insufficienti."
            : "L’acquisto resta valido anche cambiando scuola."}</p>
        </div>
        <div className="shop-checkout">
          <span>Fondi disponibili <strong>{formatCurrency(funds)}</strong></span>
          <button type="button" disabled={acquired || !affordable} onClick={() => onBuy(selected.id)}>
            {acquired ? "Acquistato" : `Acquista · ${formatWholeCurrency(selected.price)}`}
          </button>
        </div>
      </footer>
    </section>
  );
}
