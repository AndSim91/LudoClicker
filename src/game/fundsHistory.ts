import { roundCurrency } from "./economy";
import { FUNDS_HISTORY_LIMIT, recordFunds, type FundCategory } from "./fundsReport";
import type { FundsMovement, GameState, IncomeSource } from "./types";

type School = GameState["school"];
export { FUNDS_HISTORY_LIMIT };

/** Record the actual change in displayed cents. Keep the simulation's original precision. */
export function withFunds(
  school: School,
  euros: number,
  category: FundCategory,
  label: string,
  { automatic, month = school.currentMonth }: { automatic?: boolean; month?: number } = {},
): School {
  if (euros === school.euros) return school;
  const balance = roundCurrency(euros);
  const amount = roundCurrency(balance - roundCurrency(school.euros));
  if (!amount) return { ...school, euros };
  const movement: FundsMovement = { month, label, amount, balance, ...(automatic ? { automatic } : {}) };
  const history = school.fundsHistory ?? [];
  return {
    ...school,
    euros,
    fundsMonths: recordFunds(school, category, movement),
    fundsHistory: [...(history.length < FUNDS_HISTORY_LIMIT ? history : history.slice(1)), movement],
  };
}

const MONTHLY_SOURCES = {
  fees: "Quote degli iscritti",
  network: "Rendita e sponsor del Network",
  social: "Bonus Social",
  sponsors: "Sponsor della palestra",
  deposit: "Interessi sul conto deposito",
} as const;

/** Round cumulative balances so the split always adds up to the amount collected. */
export function withMonthlyIncome(
  school: School,
  earned: number,
  parts: Partial<Record<IncomeSource, number>>,
): School {
  const sources = (Object.keys(MONTHLY_SOURCES) as (keyof typeof MONTHLY_SOURCES)[])
    .filter((key) => (parts[key] ?? 0) > 0);
  const finalBalance = roundCurrency(school.euros + earned);
  let next = school;
  let running = school.euros;
  for (const key of sources) {
    running += parts[key] ?? 0;
    const balance = key === sources.at(-1) ? finalBalance : roundCurrency(running);
    next = withFunds(next, balance, key, MONTHLY_SOURCES[key]);
  }
  return withFunds(next, finalBalance, "other", "Entrate mensili");
}

export function isFundsHistoryValid(history: unknown): boolean {
  return history === undefined || (Array.isArray(history) && history.length <= FUNDS_HISTORY_LIMIT &&
    history.every((row) =>
      Number.isSafeInteger(row?.month) && row.month >= 1 &&
      typeof row.label === "string" && Number.isFinite(row.amount) && Number.isFinite(row.balance) &&
      (row.automatic === undefined || typeof row.automatic === "boolean")
    ));
}
