import { formatCompactNumber, formatExactCurrency } from "./resourceFormatting";

/** Keep the exact figure for assistive technology even when the visible amount is shortened. */
export function FundsAmount({ amount, signed, compactAt = 1_000_000 }: {
  amount: number;
  signed?: boolean;
  compactAt?: number;
}) {
  const sign = amount < 0 ? "−" : signed && amount > 0 ? "+" : "";
  const value = Math.abs(amount);
  const exact = sign + formatExactCurrency(value);
  if (value < compactAt) return exact;

  return (
    <span title={exact}>
      <span className="funds-exact">{exact}</span>
      <span className="funds-short" aria-hidden="true">{sign + formatCompactNumber(value)} €</span>
    </span>
  );
}
