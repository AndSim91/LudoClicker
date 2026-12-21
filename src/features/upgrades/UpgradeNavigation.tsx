import { Layers, Music, ShoppingBag } from "lucide-react";
import "../../styles/upgrade-navigation.css";

export type UpgradeSection = "upgrades" | "music" | "appearance";

export function UpgradeNavigation({ section, music, appearance, phone, onChange }: {
  section: UpgradeSection;
  music: boolean;
  phone: boolean;
  appearance: boolean;
  onChange: (section: UpgradeSection) => void;
}) {
  if (!music && !appearance) return null;
  return (
    <nav className="upgrade-nav" aria-label="Sezioni Upgrade">
      <button type="button" aria-pressed={section === "upgrades"} onClick={() => onChange("upgrades")}>
        <Layers size={21} /> Potenziamenti
      </button>
      {music && <button type="button" aria-label="Negozio musicale" aria-pressed={section === "music"} onClick={() => onChange("music")}>
        <Music size={21} /> {phone ? "Musica" : "Negozio musicale"}
      </button>}
      {appearance && <button type="button" aria-label="Negozio estetico" aria-pressed={section === "appearance"} onClick={() => onChange("appearance")}>
        <ShoppingBag size={21} /> {phone ? "Estetica" : "Negozio estetico"}
      </button>}
    </nav>
  );
}
