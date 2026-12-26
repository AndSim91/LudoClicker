import { roundCurrency } from "./economy";
import type { FundsMovement, GameState } from "./types";

export const FUNDS_HISTORY_LIMIT = 300;
export const FUNDS_MONTH_LIMIT = 12;

export const FUND_CATEGORIES = {
  course: "Formazione",
  upgrade: "Upgrade",
  swords: "Acquisto spade",
  repair: "Riparazioni",
  events: "Eventi",
  gadgets: "Gadget",
  appearance: "Aspetto",
  music: "Jukebox",
  debt: "Rate del prestito",
  unexpected: "Imprevisti",
  challenges: "Sfide",
  fees: "Quote degli iscritti",
  trials: "Nuove iscrizioni",
  network: "Network",
  social: "Social",
  sponsors: "Sponsor",
  deposit: "Interessi",
  prizes: "Premi dei tornei",
  missions: "Missioni",
  advance: "Anticipi di cassa",
  refunds: "Rimborsi",
  admin: "Rettifiche",
  other: "Altro",
} as const;

export type FundCategory = keyof typeof FUND_CATEGORIES;
type Amounts = Partial<Record<FundCategory, number>>;
export interface FundsMonth {
  month: number;
  expenses: Amounts;
  income: Amounts;
  automaticExpenses: number;
  partial?: boolean;
}

function emptyMonth(month: number): FundsMonth {
  return { month, expenses: {}, income: {}, automaticExpenses: 0 };
}

/** Only old saves need to infer categories from display text. */
function legacyCategory(label: string): FundCategory {
  const name = label.replace(/^Piano di luglio · /, "").split(" · ", 1)[0];
  if (/^(Forma |Formazione|Corso |Arena Tecnica|Abilitazione|Aggiornamento)/.test(name)) return "course";
  if (/^(Acquisto|Spade nuove)/.test(name)) return "swords";
  if (name.startsWith("Riparazione")) return "repair";
  if (label === "Reptile · Rimborso sede") return "refunds";
  if (label === "Reptile · Vendite Gadget") return "gadgets";
  switch (name) {
    case "Upgrade": return "upgrade";
    case "Evento": case "Reptile": return "events";
    case "Progetto": case "Revisione": case "Vendite Gadget": return "gadgets";
    case "Capelli": case "Sottotunica": case "Lama": case "Elsa": return "appearance";
    case "Jukebox": return "music";
    case "Rata anticipo di cassa": return "debt";
    case "Imprevisto": return "unexpected";
    case "Sfida a Cthulhu": return "challenges";
    case "Quote degli iscritti": return "fees";
    case "Iscrizione": case "Nuova iscrizione": return "trials";
    case "Rendita e sponsor del Network": return "network";
    case "Bonus Social": return "social";
    case "Sponsor della palestra": return "sponsors";
    case "Interessi sul conto deposito": return "deposit";
    case "Premi": case "Premio Leggendario":
    case "La tana del Rancor": case "Trenta denari milanesi": return "prizes";
    case "Missione": return "missions";
    case "Anticipo di cassa": return "advance";
    case "Rimborso": return "refunds";
    case "Rettifica amministrativa": return "admin";
    default: return "other";
  }
}

function addAmount(target: FundsMonth, category: FundCategory, amount: number, automatic?: boolean) {
  const totals = amount < 0 ? target.expenses : target.income;
  totals[category] = roundCurrency((totals[category] ?? 0) + Math.abs(amount));
  if (automatic && amount < 0) target.automaticExpenses = roundCurrency(target.automaticExpenses - amount);
}

export function getFundsMonths(school: GameState["school"]): FundsMonth[] {
  if (school.fundsMonths) return school.fundsMonths;
  const history = school.fundsHistory ?? [];
  const months = new Map<number, FundsMonth>();
  for (const { month, amount, label, automatic } of history) {
    if (month <= school.currentMonth - FUNDS_MONTH_LIMIT || month > school.currentMonth || !amount) continue;
    const row = months.get(month) ?? emptyMonth(month);
    addAmount(row, legacyCategory(label), amount, automatic);
    months.set(month, row);
  }
  const first = months.get(history[0]?.month);
  if (first && history.length === FUNDS_HISTORY_LIMIT) first.partial = true;
  return [...months.values()].sort((a, b) => a.month - b.month);
}

/** Keep category totals even after the bounded diagnostic log rolls over. */
export function recordFunds(school: GameState["school"], category: FundCategory, entry: FundsMovement): FundsMonth[] {
  const months = getFundsMonths(school).filter(row => row.month > school.currentMonth - FUNDS_MONTH_LIMIT);
  // A loan installment can be posted to the closing month after the calendar advances.
  const index = months.findIndex(row => row.month === entry.month);
  const row = index < 0 ? emptyMonth(entry.month) : { ...months[index] };
  if (entry.amount < 0) row.expenses = { ...row.expenses };
  else row.income = { ...row.income };
  addAmount(row, category, entry.amount, entry.automatic);
  if (index >= 0) months[index] = row;
  else {
    months.push(row);
    months.sort((a, b) => a.month - b.month);
  }
  return months;
}

export function summarizeFunds(months: FundsMonth[], start: number, end: number) {
  const totals = emptyMonth(end);
  for (const row of months) {
    if (row.month < start || row.month > end) continue;
    for (const side of ["expenses", "income"] as const) {
      for (const [key, value] of Object.entries(row[side])) {
        const category = key as FundCategory;
        totals[side][category] = roundCurrency((totals[side][category] ?? 0) + value);
      }
    }
    totals.automaticExpenses = roundCurrency(totals.automaticExpenses + row.automaticExpenses);
    if (row.partial) totals.partial = true;
  }
  return totals;
}

export function isFundsMonthsValid(months: unknown, currentMonth: number): boolean {
  const validAmounts = (map: unknown) => map !== null && typeof map === "object" && !Array.isArray(map) &&
    Object.entries(map).every(([key, amount]) => Object.hasOwn(FUND_CATEGORIES, key) && Number.isFinite(amount) && amount >= 0);
  return months === undefined || (Array.isArray(months) && months.length <= FUNDS_MONTH_LIMIT &&
    months.every((row, i) => Number.isSafeInteger(row?.month) && row.month >= 1 && row.month <= currentMonth &&
      (i === 0 || row.month > months[i - 1].month) &&
      validAmounts(row.expenses) && validAmounts(row.income) &&
      Number.isFinite(row.automaticExpenses) && row.automaticExpenses >= 0 &&
      (row.partial === undefined || typeof row.partial === "boolean")));
}
