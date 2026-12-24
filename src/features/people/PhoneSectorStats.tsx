import { ChevronDown, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { formatCompactNumber, formatExactNumber } from "../../components/outlook-shell/resourceFormatting";

export function SectorResult({ label, value, icon: Icon }: {
  label: string;
  value: string | number;
  icon: LucideIcon;
}) {
  return (
    <div>
      <Icon aria-hidden="true" />
      <span>{label}</span>
      <strong>{typeof value === "number"
        ? value < 1_000_000 ? formatExactNumber(value) : formatCompactNumber(value)
        : value}</strong>
    </div>
  );
}

type Metric = { label: string; value: string | number };

export function SectorDetails({ first, second, children }: {
  first: Metric;
  second: Metric;
  children: ReactNode;
}) {
  return (
    <details className="phone-sector-details">
      <summary>
        <span>{first.label} <strong>{first.value}</strong></span>
        <span>{second.label} <strong>{second.value}</strong></span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      {children}
    </details>
  );
}

export function SectorProgress({ label, value, icon: Icon, status = "In attesa" }: {
  label: string;
  value?: number;
  icon: LucideIcon;
  status?: string;
}) {
  const text = value === undefined ? status : `${Math.round(value)}%`;
  return (
    <div>
      <span><Icon size={15} aria-hidden="true" /><span>{label}</span><strong>{text}</strong></span>
      <ProgressBar label={label} value={value ?? 0} valueText={text || label} />
    </div>
  );
}
