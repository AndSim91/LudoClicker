import { usePhone } from "../../shared/usePhone";
import { useEffect, useLayoutEffect, useRef } from "react";

import { EquipmentDetailPanel } from "../equipment/EquipmentDetailPanel";
import { SchoolSaber, SwordGauge } from "../equipment/SchoolSaber";
import { getAvailableSwords, getEffectiveDamagedSwords, getEquipmentRepairStatus, getReservedSwords } from "../../game/equipment";
import type { GameState } from "../../game/types";
import { formatCompactNumber, formatExactNumber } from "./resourceFormatting";

/**
 * Swords in the title bar: the hilt repairs, the label and the blade open the
 * detail with the purchase, which closes on Esc or a click elsewhere.
 */
export function TitleEquipment({
  equipment,
  euros,
  onMaintainEquipment,
  onBuyOfficialSwords,
  isOpen,
  onOpenChange,
}: {
  equipment: GameState["equipment"];
  euros: number;
  onMaintainEquipment: () => void;
  onBuyOfficialSwords: (amount: 1 | 10 | 100) => void;
  /** Lifted so the tutorial can see and hold the menu open. */
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const phone = usePhone();
  const setIsOpen = onOpenChange;
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const availableSwords = getAvailableSwords(equipment);
  const damagedSwords = getEffectiveDamagedSwords(equipment);
  const reservedSwords = getReservedSwords(equipment);
  const wear = Math.ceil(equipment.wear);
  const status = damagedSwords > 0 ? "critical" : equipment.wear > 0 ? "warning" : "healthy";
  const toggle = () => setIsOpen(!isOpen);
  // Le spade prenotate non si vedono dal numero in alto: il dettaglio
  // spiega dove sono finite. Possono essere prove, eventi o allenamenti,
  // quindi senza attribuirle a una sola causa.
  const reservedLabel = reservedSwords > 0
    ? `; ${reservedSwords} ${reservedSwords === 1 ? "spada in uso" : "spade in uso"}`
    : "";

  // Blocca il menu sul punto di apertura anche quando cambiano il prezzo sull'elsa o il mese.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const panel = panelRef.current;
    if (!isOpen || phone || !root || !panel) return;
    const position = () => {
      const { left, bottom } = root.getBoundingClientRect();
      const maxLeft = window.innerWidth - panel.offsetWidth - 8;
      panel.style.setProperty("--equipment-left", `${Math.max(8, Math.min(left, maxLeft))}px`);
      panel.style.setProperty("--equipment-top", `${bottom + 6}px`);
    };
    position();
    window.addEventListener("resize", position);
    return () => window.removeEventListener("resize", position);
  }, [isOpen, phone]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Element;
      // The tutorial card talks about this menu: pressing «Continua» must not close it.
      if (rootRef.current?.contains(target) || target.closest?.(".tutorial-card")) return;
      setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen, setIsOpen]);

  return (
    <div className={`title-equipment is-${status}`} ref={rootRef} data-tutorial-region="title-equipment">
      <button
        className="title-equipment-toggle"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`Spade disponibili: ${availableSwords} su ${equipment.totalSwords}; ${damagedSwords} ${damagedSwords === 1 ? "rotta" : "rotte"}; ${wear} ${wear === 1 ? "punto" : "punti"} di usura${reservedLabel}`}
        title={`Spade disponibili: ${availableSwords} su ${equipment.totalSwords}${reservedLabel}`}
        onClick={toggle}
      >
        {phone ? <>
          <SwordGauge equipment={equipment} />
          <strong className={equipment.totalSwords >= 100 ? "many-swords" : undefined}>
            {formatCompactNumber(availableSwords)}/<wbr />{formatCompactNumber(equipment.totalSwords)}
          </strong>
        </> : <>
          <small>Spade</small>
          <strong>{formatExactNumber(availableSwords)}</strong>
          <span>su {formatExactNumber(equipment.totalSwords)}</span>
        </>}
      </button>
      {!phone && <SchoolSaber
        equipment={equipment}
        repair={getEquipmentRepairStatus(equipment, euros)}
        onRepair={onMaintainEquipment}
        bladeButton={{
          "aria-label": "Dettaglio delle spade",
          "aria-expanded": isOpen,
          onClick: toggle,
        }}
      />}
      {isOpen ? (
        <div ref={panelRef} className="title-equipment-popover" role="dialog" aria-label="Spade della scuola" data-tutorial-anchor>
          <EquipmentDetailPanel
            onMaintainEquipment={onMaintainEquipment}
            onBuyOfficialSwords={onBuyOfficialSwords}
          />
        </div>
      ) : null}
    </div>
  );
}
