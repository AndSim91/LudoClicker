import { useContext, useState } from "react";
import { Check, ShoppingBag, X } from "lucide-react";
import { APPEARANCE_SHOP, type AppearanceItem } from "../../content/appearanceShop";
import { BLACK_BLADE, STARTING_TUNICS, STUDENT_BLADES } from "../../content/athleteLooks";
import { getSpendableEuros } from "../../game/debt";
import { useGameSelector } from "../../game/GameStateContext";
import { formatCurrency, formatWholeCurrency } from "../../shared/formatters";
import { AppearancePreview } from "./AppearancePreview";
import { BuyAppearanceContext, useAppearancePurchases } from "./appearanceStore";
import { MemberDialog } from "./MemberDialog";
import { memberProfile, type MemberProfile } from "./memberProfile";
import { PresentationFigure } from "./PresentationFigure";
import "../../styles/appearance-editor.css";
import "../../styles/appearance-shop.css";

const categories = [
  ["male", "Capelli uomo"], ["female", "Capelli donna"], ["tunic", "Sottotuniche"], ["blade", "Lame"],
] as const;

function fitting(item: AppearanceItem, profile?: MemberProfile): MemberProfile {
  const gender = item.field === "hair" ? item.category : profile?.gender ?? "male";
  const model = profile?.gender === gender ? profile : memberProfile(
    { id: "shop", rarity: "common", gender }, { forms: ["course-y", "form-3-long"] },
  );
  if (item.field === "hair") return { ...model, hair: item.value };
  // In negozio si può provare la divisa accademica anche prima del Corso Y.
  const student = model.uniform === "novice" || model.uniform === "initiate";
  return {
    ...model,
    uniform: item.field === "tunic" ? item.value : student ? STARTING_TUNICS[0] : model.uniform,
    saber: item.field === "blade" ? item.value : student ? STUDENT_BLADES[0] : model.saber,
  };
}

function Sample({ item }: { item: AppearanceItem }) {
  if (item.field === "hair") {
    return (
      <svg className="shop-cut" viewBox="-16 77 32 35" aria-hidden="true">
        <PresentationFigure profile={fitting(item)} portrait />
      </svg>
    );
  }
  return <i aria-hidden="true" className={`shop-${item.field}${item.value === BLACK_BLADE ? " black-blade" : ""}`}
    style={{ color: item.value }} />;
}

interface FittingProps {
  profile?: MemberProfile;
  original?: MemberProfile;
}

function AppearanceShop({ profile, original, buy, close }: FittingProps & {
  buy: (id: string) => void; close: () => void;
}) {
  const owned = useAppearancePurchases() ?? [];
  const funds = useGameSelector(getSpendableEuros);
  const [selected, select] = useState(() => APPEARANCE_SHOP.find(item => item.category === (profile?.gender ?? "male"))!);
  const acquired = owned.includes(selected.id);
  const affordable = funds >= selected.price;
  const items = APPEARANCE_SHOP.filter(item => item.category === selected.category);
  const otherGender = profile && selected.field === "hair" && selected.category !== profile.gender;
  const included = original && selected.value === (selected.field === "hair" ? original.hair
    : selected.field === "tunic" ? original.uniform : original.saber);

  return (
    <MemberDialog title="appearance-shop-title" onClose={close}>
      <section className="appearance-shop">
        <header>
          <ShoppingBag size={21} aria-hidden="true" />
          <h2 id="appearance-shop-title">Shop estetico</h2>
          <div>Fondi disponibili <strong>{formatCurrency(funds)}</strong></div>
          <button type="button" onClick={close} aria-label="Chiudi shop"><X size={18} /></button>
        </header>
        <div className="shop-categories" role="group" aria-label="Categorie">
          {categories.map(([category, title]) => (
            <button type="button" key={category} aria-pressed={category === selected.category}
              onClick={() => select(APPEARANCE_SHOP.find(item => item.category === category)!)}>{title}</button>
          ))}
        </div>
        <div className="shop-fitting">
          <AppearancePreview profile={fitting(selected, profile)} />
          <div className="shop-items" role="group" aria-label="Articoli">
            {items.map(item => (
              <button type="button" key={item.id} aria-pressed={item === selected} onClick={() => select(item)}>
                <Sample item={item} />
                <span>{item.name}
                  {owned.includes(item.id)
                    ? <small className="shop-owned"><Check size={13} /> Acquistato</small>
                    : <small>{formatWholeCurrency(item.price)}</small>}
                </span>
              </button>
            ))}
          </div>
        </div>
        <footer>
          <div>
            <strong aria-live="polite">{selected.name}</strong>
            <p>{included && !acquired ? "Già di serie per questo atleta. Acquistalo per gli altri preferiti."
              : otherGender ? "Anteprima su un altro atleta." : selected.field === "hair"
              ? selected.category === "male" ? "Per tutti gli uomini tra i preferiti." : "Per tutte le donne tra i preferiti."
              : "Per tutti i preferiti che hanno superato il Corso Y."}</p>
            <p role="status">{acquired ? "Sbloccato in Personalizza." : !affordable ? "Fondi insufficienti."
              : "L’acquisto resta valido anche cambiando scuola."}</p>
          </div>
          <button type="button" disabled={acquired || !affordable} onClick={() => buy(selected.id)}>
            {acquired ? "Acquistato" : `Acquista · ${formatWholeCurrency(selected.price)}`}
          </button>
        </footer>
      </section>
    </MemberDialog>
  );
}

export function AppearanceShopButton({ profile, original }: FittingProps) {
  const buy = useContext(BuyAppearanceContext);
  const [open, setOpen] = useState(false);
  if (!buy) return null;
  return (
    <>
      <button type="button" className={profile ? "look-shop" : "list-filter-favorites"} aria-haspopup="dialog"
        onClick={() => setOpen(true)}><ShoppingBag size={14} aria-hidden="true" /> Shop estetico</button>
      {open && <AppearanceShop profile={profile} original={original} buy={buy} close={() => setOpen(false)} />}
    </>
  );
}
