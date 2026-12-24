import { Sword } from "lucide-react";
import { memo, useId, type ButtonHTMLAttributes, type CSSProperties } from "react";

import {
  getAvailableSwords,
  getEffectiveDamagedSwords,
  getReservedSwords,
  type EquipmentRepairStatus,
} from "../../game/equipment";
import type { GameState } from "../../game/types";
import { describeRepair } from "./repairPresentation";

type EquipmentState = GameState["equipment"];

/** Wear is tiny next to the whole capacity: give it a sliver so it stays visible. */
const MINIMUM_VISIBLE_WEAR = 0.04;

function getBladeShares(equipment: EquipmentState) {
  const total = Math.max(1, Math.floor(equipment.totalSwords));
  const broken = getEffectiveDamagedSwords(equipment);
  const inUse = getReservedSwords(equipment);
  const free = getAvailableSwords(equipment);
  const capacity = total * 100;
  const realWear = Math.min(Math.max(0, equipment.wear), free * 100);
  const wear = realWear > 0 ? Math.min(free * 100, Math.max(realWear, capacity * MINIMUM_VISIBLE_WEAR)) : 0;
  const share = (points: number) => `${(points / capacity) * 100}%`;
  return {
    healthy: share(free * 100 - wear),
    wear: share(wear),
    inUse: share(inUse * 100),
    broken: share(broken * 100),
  };
}

/** Same segments as the blade in the equipment panel, wrapped around the phone icon. */
export function SwordGauge({ equipment }: { equipment: EquipmentState }) {
  const blade = getBladeShares(equipment);
  return (
    <i className="sword-gauge" aria-hidden="true" style={{
      "--healthy": blade.healthy, "--wear": blade.wear, "--reserved": blade.inUse,
    } as CSSProperties}>
      <Sword size={18} />
    </i>
  );
}

const RIDGES = Array.from({ length: 15 }, (_, index) => 11 + index * 3.4);

const SaberGrip = memo(function SaberGrip({ price, partial }: { price?: string; partial: boolean }) {
  const id = useId();
  const metal = `${id}-metal`;
  const grip = `${id}-grip`;

  return (
    <span className="school-saber-grip" aria-hidden="true">
      {/* Proportions approved by Andrea (04/10): cap pommel, spool emitter; drawn at 78.75 × 27 px in the 45 px bar. */}
      <svg viewBox="0 0 87.7 24" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={metal} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e3e9ee" />
            <stop offset=".45" stopColor="#7d8b97" />
            <stop offset="1" stopColor="#26313b" />
          </linearGradient>
          <linearGradient id={grip} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a5662" />
            <stop offset=".5" stopColor="#1c252e" />
            <stop offset="1" stopColor="#0d141a" />
          </linearGradient>
        </defs>
        <rect x="1" y="5" width="7" height="14" rx="2.2" fill={`url(#${metal})`} stroke="rgb(0 0 0 / 50%)" strokeWidth=".6" />
        <rect x="5.6" y="5" width=".7" height="14" fill="rgb(0 0 0 / 40%)" />
        <rect x="7.5" y="5" width="57" height="14" rx="1.5" fill={`url(#${grip})`} stroke="rgb(0 0 0 / 50%)" strokeWidth=".8" />
        {RIDGES.map((x) => (
          <g key={x} fill="rgb(0 0 0 / 55%)">
            <rect x={x} y="5" width="1.3" height="2" />
            <rect x={x} y="17" width="1.3" height="2" />
          </g>
        ))}
        <g transform="translate(69.5 0) scale(.743 1) translate(-69.5 0) translate(0 3) scale(1 .75)">
          <rect x="69.3" y="3.6" width="3.2" height="16.8" rx=".8" fill={`url(#${metal})`} stroke="rgb(0 0 0 / 50%)" strokeWidth=".7" />
          <rect x="71.2" y="3.6" width=".7" height="16.8" fill="rgb(0 0 0 / 40%)" />
          <path d="M72.4 4.6 Q81.3 9 90.2 2.2 H94 V21.8 H90.2 Q81.3 15 72.4 19.4 Z" fill={`url(#${metal})`} stroke="rgb(0 0 0 / 50%)" strokeWidth=".7" />
          <rect x="90.2" y="2.2" width="1" height="19.6" fill="rgb(0 0 0 / 35%)" />
        </g>
        {/* The ring sits on top of the emitter: no gap, no visible overlap. */}
        <rect className="school-saber-ring" x="64.5" y="3" width="5" height="18" rx="1.6" />
      </svg>
      <span className="school-saber-inlay">
        <svg className="school-saber-wrench" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M10.6 1.8a3.6 3.6 0 0 0-3.4 4.7L2.3 11.4a1.3 1.3 0 0 0 1.8 1.8L9 8.3a3.6 3.6 0 0 0 4.7-3.4l-1.9 1.9-1.9-.3-.3-1.9z" />
        </svg>
        <span className="school-saber-dot" />
        {price ? (
          <span className="school-saber-price">
            <small>{partial ? "Parziale" : "Ripara"}</small>
            {price}
          </span>
        ) : null}
      </span>
    </span>
  );
});

export function SchoolSaberBlade({ equipment }: { equipment: EquipmentState }) {
  const blade = getBladeShares(equipment);
  return (
    <span className="school-saber-blade" aria-hidden="true">
      <span className="is-healthy" style={{ width: blade.healthy }} />
      <span className="is-wear" style={{ width: blade.wear }} />
      <span className="is-in-use" style={{ width: blade.inUse }} />
      <span className="is-broken" style={{ width: blade.broken }} />
    </span>
  );
}

/** L'elsa e il comando nel dettaglio sono un unico pulsante. La lama in alto apre il menu. */
export function SchoolSaber({
  equipment,
  repair,
  onRepair,
  size = "bar",
  planning = false,
  bladeButton,
}: {
  equipment: EquipmentState;
  repair: EquipmentRepairStatus;
  onRepair: () => void;
  size?: "bar" | "large";
  planning?: boolean;
  bladeButton?: ButtonHTMLAttributes<HTMLButtonElement>;
}) {
  const id = useId();
  const { label, price, hint } = describeRepair(
    repair, getEffectiveDamagedSwords(equipment), equipment.wear, planning,
  );
  const canRepair = repair.kind === "full" || repair.kind === "partial";
  const detail = size === "large";
  const bladeBody = <SchoolSaberBlade equipment={equipment} />;
  const description = detail && hint ? (
    <span className="equipment-repair-hint" id={`${id}-hint`}>{hint}</span>
  ) : null;

  const saber = (
    <span className={`school-saber is-${size} repair-${repair.kind}`}>
      <button
        className="school-saber-hilt"
        type="button"
        aria-label={label}
        aria-describedby={description ? `${id}-hint` : undefined}
        title={hint ? `${label}. ${hint}` : label}
        disabled={!canRepair}
        onClick={onRepair}
      >
        <SaberGrip price={detail ? undefined : price} partial={repair.kind === "partial"} />
        {detail && (!planning || repair.kind !== "none") && <span className="school-saber-action">{label}</span>}
      </button>
      {bladeButton ? (
        <button className="school-saber-blade-button" type="button" {...bladeButton}>
          {bladeBody}
        </button>
      ) : (
        <span className="school-saber-meter">{bladeBody}</span>
      )}
      {planning && description}
    </span>
  );

  // Nel menu il preventivo esteso va sotto i comandi, che restano fermi anche con pochi fondi.
  return planning ? saber : <>{saber}{description}</>;
}
