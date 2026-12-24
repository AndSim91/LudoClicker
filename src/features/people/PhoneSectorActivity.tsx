import { CalendarCheck, Coins, ContactRound, Gauge, Package, Sword, Wrench } from "lucide-react";
import { SchoolSaberBlade } from "../../components/equipment/SchoolSaber";
import { formatCompactBalance, formatCompactNumber, formatExactCurrency, formatExactNumber } from "../../components/outlook-shell/resourceFormatting";
import { GADGET_DEFINITIONS } from "../../content/gadgets";
import { getReservedSwords } from "../../game/equipment";
import { useGameState } from "../../game/GameStateContext";
import { getSocialEventPromotionBonus } from "../../game/social";
import { formatPercent } from "../../shared/formatters";
import type { ShopSetup } from "./gadget/shopModel";
import { SectorDetails, SectorProgress, SectorResult } from "./PhoneSectorStats";
import { eventConversion, swordMetrics } from "./sectorMetrics";

export function PhoneEventStats() {
  const { statistics, unlocks, school } = useGameState();
  const { eventsCompleted, contactsAcquired, peopleMet, demonstrationsGiven } = statistics;
  return (
    <>
      <div className="phone-sector-results">
        <SectorResult icon={CalendarCheck} label="Eventi completati" value={eventsCompleted} />
        <SectorResult icon={ContactRound} label="Contatti ottenuti" value={contactsAcquired} />
      </div>
      <SectorDetails first={{ label: "Conversione", value: formatPercent(eventConversion(statistics)) }}
        second={unlocks.social
          ? { label: "Bonus Social", value: `+${formatPercent(getSocialEventPromotionBonus(school.followers))}` }
          : { label: "Persone", value: formatCompactNumber(peopleMet) }}>
        <p>Persone incontrate <strong>{formatExactNumber(peopleMet)}</strong> · Dimostrazioni <strong>{formatExactNumber(demonstrationsGiven)}</strong></p>
        <p>La conversione confronta i contatti totali della scuola con le dimostrazioni svolte.
          Il conteggio del mese include solo i contatti raccolti agli eventi.</p>
      </SectorDetails>
    </>
  );
}

export function PhoneEquipmentStats({ task, progress, detail, broken }: {
  task: string;
  progress?: number;
  detail?: string;
  broken: number;
}) {
  const { equipment, statistics } = useGameState();
  const { available, ready, wear } = swordMetrics(equipment);
  const used = getReservedSwords(equipment);
  const total = equipment.totalSwords;
  const count = total < 10_000 ? formatExactNumber : formatCompactNumber;
  return (
    <>
      <div className="phone-sector-results">
        <SectorResult icon={Sword} label="Spade libere" value={`${count(available)} / ${count(total)}`} />
        <SectorResult icon={Wrench} label="Spade riparate" value={statistics.maintenanceCompleted} />
      </div>
      <SectorDetails first={{ label: "In uso", value: formatExactNumber(used) }}
        second={{ label: "Rotte", value: formatExactNumber(broken) }}>
        <p>Spade pronte <strong>{formatPercent(ready)}</strong> · {formatExactNumber(available)} su {formatExactNumber(total)}</p>
        <SchoolSaberBlade equipment={equipment} />
        {detail && <p>{detail}</p>}
      </SectorDetails>
      <div className="phone-sector-work">
        <SectorProgress icon={Wrench} label={task} value={progress} status="" />
        <SectorProgress icon={Gauge} label="Usura" value={wear * 100} />
      </div>
    </>
  );
}

export function PhoneGadgetStats({ shop, sold, earned, value, months }: {
  shop: ShopSetup;
  sold?: number;
  earned: number;
  value: number;
  months: number;
}) {
  return (
    <>
      <div className="phone-sector-results">
        <SectorResult icon={Package} label="Pezzi del mese" value={sold ?? "—"} />
        <SectorResult icon={Coins} label="Ricavi del mese" value={formatCompactBalance(earned)} />
      </div>
      <SectorDetails first={{ label: "Prodotti attivi", value: shop.catalog.length }}
        second={{ label: months ? "Media mensile" : "Stima mensile", value: formatCompactBalance(value) }}>
        {shop.featured && <p>Primo per ricavi <strong>{GADGET_DEFINITIONS[shop.featured].name}</strong></p>}
        <p>Ricavi di questo mese <strong>{formatExactCurrency(earned)}</strong>.
          {months ? ` Il confronto usa ${months === 1 ? "l’ultimo mese concluso" : `la media degli ultimi ${months} mesi conclusi`}.`
            : " Fino a fine mese la stima si basa sui prodotti in vendita."}</p>
        {sold === undefined && <p>Il salvataggio contiene solo i ricavi, senza il numero dei pezzi venduti.</p>}
      </SectorDetails>
    </>
  );
}
