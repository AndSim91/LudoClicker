import { describe, expect, it } from "vitest";
import { withFunds } from "./fundsHistory";
import { FUNDS_HISTORY_LIMIT, getFundsMonths, summarizeFunds } from "./fundsReport";
import { createInitialState } from "./initialState";
import { exportGame, importGame } from "./save";

describe("Bilancio della scuola", () => {
  it("ricostruisce le categorie del vecchio piano e le conserva senza contare due volte", () => {
    const state = createInitialState(0);
    state.school.fundsHistory = [
      { month: 1, label: "Piano di luglio · Riparazione spade", amount: -100, balance: 900 },
      { month: 1, label: "Piano di luglio · Spade nuove acquistate ×2", amount: -200, balance: 700 },
      { month: 1, label: "Piano di luglio · Corso Istruttori · Forma 1", amount: -50, balance: 650 },
      { month: 1, label: "Voce sconosciuta", amount: -10, balance: 640 },
    ];
    state.school.euros = 640;
    const previous = getFundsMonths(state.school);
    const school = withFunds(state.school, 540, "course", "Corso X · Paolo", { automatic: true });
    const saved = importGame(exportGame({ ...state, school }))!;
    expect(getFundsMonths(saved.school)).toEqual([{
      month: 1, expenses: { repair: 100, swords: 200, course: 150, other: 10 },
      income: {}, automaticExpenses: 100,
    }]);
    expect(previous[0].expenses.course).toBe(50);
    expect(getFundsMonths(state.school)).toEqual(previous);
  });

  it("segnala solo i periodi che includono il mese più vecchio di un registro saturo", () => {
    const state = createInitialState(0);
    state.school.currentMonth = 2;
    state.school.fundsHistory = Array.from({ length: FUNDS_HISTORY_LIMIT }, (_, i) => ({
      month: i === 0 ? 1 : 2, label: "Rimborso · Evento", amount: 1, balance: i + 1,
    }));
    const months = getFundsMonths(state.school);
    expect(summarizeFunds(months, 1, 2)).toMatchObject({ income: { refunds: 300 }, partial: true });
    expect(summarizeFunds(months, 2, 2).partial).toBeUndefined();
  });

  it("mantiene dodici mesi e accredita al mese chiuso la rata anche dopo un nuovo incasso", () => {
    let school = createInitialState(0).school;
    for (let month = 1; month <= 13; month++) {
      school = withFunds({ ...school, currentMonth: month }, month * 100, "fees", "Quote degli iscritti");
    }
    const next = withFunds(school, 1299.99, "debt", "Rata anticipo di cassa", { automatic: true, month: 12 });
    const months = getFundsMonths(next);
    expect(months).toHaveLength(12);
    expect(months[0].month).toBe(2);
    expect(summarizeFunds(months, 2, 13).income).toEqual({ fees: 1200 });
    expect(summarizeFunds(months, 12, 12).expenses).toEqual({ debt: 0.01 });
    expect(summarizeFunds(months, 13, 13).expenses).toEqual({});
    expect(summarizeFunds(getFundsMonths(school), 12, 12).expenses).toEqual({});
  });

  it("rifiuta importi negativi, categorie sconosciute e mesi duplicati o futuri nei salvataggi", () => {
    const state = createInitialState(0);
    const row = { month: 1, income: {}, expenses: {}, automaticExpenses: 0 };
    for (const fundsMonths of [[{ ...row, income: { fees: -5 } }], [{ ...row, expenses: { bogus: 5 } }], [row, row], [{ ...row, month: 2 }]]) {
      expect(importGame(JSON.stringify({ ...state, school: { ...state.school, fundsMonths } }))).toBeNull();
    }
  });
});
