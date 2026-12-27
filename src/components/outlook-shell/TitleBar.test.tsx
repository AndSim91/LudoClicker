import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GAME_CONFIG } from "../../game/config";
import { createInitialState } from "../../game/engine";
import { GameStateProvider } from "../../game/GameStateContext";
import { PHONE_QUERY } from "../../shared/usePhone";
import { TitleBar } from "./TitleBar";
import { RecentExpenses } from "./RecentExpenses";
import {
  formatCompactBalance,
  formatCompactNumber,
  formatExactCurrency,
  formatExactNumber,
} from "./resourceFormatting";
const equipment = {
  totalSwords: 6,
  availableSwords: 6,
  damagedSwords: 0,
  wear: 0,
};
const monthlyIncomeState = createInitialState(1_000, "Test", false);

afterEach(cleanup);

describe("TitleBar", () => {
  it("mostra sotto i fondi la stima mensile aggiornata e mantiene un solo tocco per il bilancio", ({ onTestFinished }) => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === PHONE_QUERY }));
    onTestFinished(() => { vi.unstubAllGlobals(); });
    const state = createInitialState(1_000, "Test", false);
    state.school.activeMembers = 20;
    state.unlocks.gadget = true;
    state.gadgets.monthlyRevenue.recentIncome = [600, 0, 900];
    const bar = (
      <TitleBar currentMonth={1} nextMonthAt={61_000} now={1_000} contactsAwaitingEmail={0}
        activeMembers={20} fame={0} euros={9_500_000} equipment={equipment} isPaused={false}
        onTogglePause={() => undefined} />
    );
    const view = render(<GameStateProvider state={state}>{bar}</GameStateProvider>);
    const funds = screen.getByRole("button", { name: /^Fondi:/ });
    expect(funds).toHaveTextContent("+1,3K €/mese");
    expect(funds).toHaveAccessibleDescription(/Entrate mensili stimate: 1\.300,00/);
    expect(funds.querySelector("button, [tabindex]")).toBeNull();

    view.rerender(<GameStateProvider state={{ ...state, unlocks: { ...state.unlocks, gadget: false } }}>
      {bar}
    </GameStateProvider>);
    expect(funds).toHaveTextContent("+800 €/mese");
    fireEvent.click(funds);
    expect(screen.getByRole("dialog", { name: "Bilancio della scuola" })).toBeVisible();
    expect(screen.getByText("Nessuna spesa in questo periodo.")).toBeVisible();
  });

  it("apre da Fondi la classifica per categoria e distingue incassi e pagamenti del periodo", () => {
    const state = createInitialState(1_000);
    state.school = {
      ...state.school, euros: 102, currentMonth: 4,
      fundsHistory: [
        { month: 1, label: "Quote degli iscritti", amount: 340, balance: 439.5 },
        { month: 2, label: "Evento · Kata", amount: -50, balance: 389.5 },
        { month: 2, label: "Forma 2 · Anna", amount: -187.5, balance: 202, automatic: true },
        { month: 3, label: "Corso X · Luca", amount: -100, balance: 102 },
      ],
    };
    render(
      <GameStateProvider state={state}>
        <TitleBar currentMonth={4} nextMonthAt={61_000} now={1_000} contactsAwaitingEmail={0}
          activeMembers={6} fame={6} euros={102} equipment={equipment} isPaused={false}
          onTogglePause={() => undefined} />
      </GameStateProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Fondi:/ }));
    const dialog = screen.getByRole("dialog", { name: "Bilancio della scuola" });
    const period = screen.getByLabelText("Periodo del bilancio");
    expect(period).toHaveDisplayValue("Ultimi 3 mesi");
    const recent = within(dialog).getByRole("region", { name: "Ultime uscite" });
    expect(recent).toHaveTextContent(/Luca.*Automatica.*Anna.*Kata/);
    expect(within(recent).getAllByText("Automatica")).toHaveLength(1);
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Formazione85,2%287,50 €");
    expect(rows[1]).toHaveTextContent("Eventi14,8%50,00 €");
    expect(dialog).toHaveTextContent("Spese automatiche incluse187,50 €");
    expect(dialog).toHaveTextContent("Differenza−337,50 €");
    fireEvent.change(period, { target: { value: "-12" } });
    expect(dialog).toHaveTextContent("Differenza+2,50 €");
    fireEvent.click(screen.getByRole("button", { name: "Entrate" }));
    expect(dialog).not.toHaveTextContent("Ultime uscite");
    fireEvent.click(screen.getByRole("button", { name: "Uscite" }));
    fireEvent.change(period, { target: { value: "3" } });
    expect(dialog).toHaveTextContent("Corso X · Luca");
    expect(dialog).not.toHaveTextContent(/Anna|Kata/);
    fireEvent.change(period, { target: { value: "1" } });
    expect(dialog).toHaveTextContent("Nessuna spesa in questo periodo.");
    fireEvent.click(screen.getByRole("button", { name: "Entrate" }));
    expect(screen.getByRole("listitem")).toHaveTextContent("Quote degli iscritti100%340,00 €");
    expect(dialog).toHaveTextContent("Differenza+340,00 €");
    fireEvent.click(screen.getByRole("button", { name: "Chiudi il bilancio" }));
    expect(dialog).not.toBeInTheDocument();
  });

  it("raggruppa solo le riparazioni automatiche consecutive dello stesso mese nelle ultime cinque uscite", () => {
    const repair = { month: 3, label: "Riparazione · usura", amount: -1.5, automatic: true, balance: 200 };
    render(<RecentExpenses history={[
      { ...repair, label: "Voce vecchia" }, { ...repair, month: 2 },
      repair, repair, { ...repair, automatic: false }, repair,
      { ...repair, label: "Quote", amount: 40 }, repair,
    ]} start={2} end={3} />);
    const recent = screen.getByRole("region", { name: "Ultime uscite" });
    expect(recent).toHaveTextContent("2 riparazioni−3,00 €");
    expect(recent).toHaveTextContent("Febbraio");
    expect(recent).not.toHaveTextContent(/Voce vecchia|Quote/);
    expect(within(recent).getAllByText("Automatica")).toHaveLength(4);
  });

  it("sul telefono mostra il tempo reale al prossimo mese e segnala la pausa", ({ onTestFinished }) => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === PHONE_QUERY }));
    onTestFinished(() => { vi.unstubAllGlobals(); });
    const bar = (speed: number, paused = false) => (
      <TitleBar currentMonth={12} nextMonthAt={61_000} now={31_000} contactsAwaitingEmail={0}
        activeMembers={10} fame={0} euros={200} equipment={equipment} isPaused={paused}
        monthlyIncomeState={monthlyIncomeState} gameSpeed={speed} maxGameSpeed={2}
        onTogglePause={() => undefined} />
    );
    const { container, rerender } = render(bar(1));
    expect(container.querySelector(".phone-month-track > span")).toHaveStyle({ transform: "scaleX(0.5)" });
    fireEvent.click(screen.getByRole("button", { name: /^Dicembre/ }));
    expect(screen.getByText("Gennaio tra 30 s")).toBeVisible();
    rerender(bar(2));
    expect(screen.getByText("Gennaio tra 15 s")).toBeVisible();
    expect(screen.getByText("50% del mese")).toBeVisible();
    rerender(bar(2, true));
    expect(screen.getByText("In pausa")).toBeVisible();
    expect(screen.queryByText(/Gennaio tra/)).toBeNull();
  });

  it("keeps the sword menu open when the tutorial card is pressed", () => {
    const onEquipmentOpenChange = vi.fn();
    render(
      <GameStateProvider state={monthlyIncomeState}>
        <TitleBar
          currentMonth={9}
          nextMonthAt={1_000 + GAME_CONFIG.gameMonthMs}
          now={1_000}
          contactsAwaitingEmail={0}
          activeMembers={15}
          fame={0}
          euros={0}
          monthlyIncomeState={monthlyIncomeState}
          equipment={equipment}
          isPaused={false}
          onTogglePause={() => undefined}
          equipmentOpen
          onEquipmentOpenChange={onEquipmentOpenChange}
        />
        <div className="tutorial-card"><button type="button">Continua</button></div>
      </GameStateProvider>,
    );

    fireEvent.pointerDown(screen.getByRole("button", { name: "Continua" }));
    expect(onEquipmentOpenChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(document.body);
    expect(onEquipmentOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows the month, school year, and progress toward the next month", () => {
    const { container, rerender } = render(
      <TitleBar
        currentMonth={9}
        nextMonthAt={1_000 + GAME_CONFIG.gameMonthMs}
        now={1_000 + GAME_CONFIG.gameMonthMs / 2}
        contactsAwaitingEmail={4}
        activeMembers={3}
        fame={7}
        euros={120}
        monthlyIncomeState={monthlyIncomeState}
        equipment={equipment}
        isPaused={false}
        onTogglePause={() => undefined}
      />,
    );

    expect(screen.getByLabelText("Situazione del gioco")).toHaveTextContent(
      formatCompactBalance(120).replace(/\u00a0/g, " "),
    );
    expect(screen.getByText("Iscritti")).toBeVisible();
    const availability = screen.getByLabelText(/^Fondi:/);
    const monthlyIncome = screen.getByLabelText(/^Entrate mensili:/);
    expect(availability.closest(".title-resources")).toBeInTheDocument();
    expect(monthlyIncome).toHaveTextContent("al mese");
    const fame = screen.getByLabelText("Fama della scuola: 7");
    const equipmentIndicator = screen.getByLabelText(
      "Spade disponibili: 6 su 6; 0 rotte; 0 punti di usura",
    );
    const pause = screen.getByRole("button", { name: "Pausa" });
    expect(fame).toHaveTextContent("Fama7");
    expect(equipmentIndicator).toHaveTextContent("Spade6su 6");
    const swords = equipmentIndicator.closest(".title-equipment");
    expect(swords?.querySelector(".school-saber.repair-none")).toBeInTheDocument();
    expect(swords?.nextElementSibling).toBe(fame);
    // Fondi and «al mese» read together (Fase 8).
    expect(availability.nextElementSibling).toBe(monthlyIncome.closest(".title-monthly-income"));
    expect(fame.nextElementSibling).toBe(pause.parentElement);
    expect(pause.parentElement?.nextElementSibling).toBe(container.querySelector(".title-month"));
    // Without «Il tempo è denaro» there is no speed button.
    expect(screen.queryByRole("button", { name: /Velocità del gioco/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Mese corrente: Settembre, anno scolastico 1")).toHaveTextContent(
      "SettembreAnno scolastico 1",
    );
    expect(
      screen.getByRole("progressbar", {
        name: "Avanzamento di Settembre, anno scolastico 1",
      }),
    ).toHaveAttribute("aria-valuenow", "50");

    rerender(
      <TitleBar
        currentMonth={20}
        nextMonthAt={1_000 + GAME_CONFIG.gameMonthMs}
        now={1_000}
        contactsAwaitingEmail={0}
        activeMembers={0}
        fame={7}
        euros={0}
        monthlyIncomeState={monthlyIncomeState}
        equipment={equipment}
        isPaused={false}
        onTogglePause={() => undefined}
      />,
    );
    expect(screen.getByLabelText("Mese corrente: Agosto, anno scolastico 1")).toBeVisible();

    rerender(
      <TitleBar
        currentMonth={21}
        nextMonthAt={1_000 + GAME_CONFIG.gameMonthMs}
        now={1_000}
        contactsAwaitingEmail={0}
        activeMembers={0}
        fame={7}
        euros={0}
        monthlyIncomeState={monthlyIncomeState}
        equipment={equipment}
        isPaused={false}
        onTogglePause={() => undefined}
      />,
    );
    expect(screen.getByLabelText("Mese corrente: Settembre, anno scolastico 2")).toHaveTextContent(
      "SettembreAnno scolastico 2",
    );
  });

  it("compacts large resources without losing the exact accessible value", () => {
    const euros = 99_999_999_088;
    const { container } = render(
      <TitleBar
        currentMonth={9}
        nextMonthAt={1_000 + GAME_CONFIG.gameMonthMs}
        now={1_000 + GAME_CONFIG.gameMonthMs / 2}
        contactsAwaitingEmail={1_200_000}
        activeMembers={999_999}
        fame={1_250_000}
        euros={euros}
        monthlyIncomeState={monthlyIncomeState}
        equipment={equipment}
        isPaused={false}
        onTogglePause={() => undefined}
      />,
    );

    expect(container.querySelector(".title-resources")).toHaveTextContent(
      formatCompactBalance(euros).replace(/\u00a0/g, " "),
    );
    expect(container.querySelectorAll(".title-resource")[2]).toHaveAttribute(
      "aria-label",
      expect.stringContaining(formatExactCurrency(euros)),
    );
    expect(
      container.querySelector(`strong[title="${formatExactCurrency(euros)}"]`),
    ).toHaveTextContent(formatCompactBalance(euros).replace(/\u00a0/g, " "));
  });

  it("keeps one decimal on the Fondi so the figure keeps its width", () => {
    expect(formatCompactBalance(139_000)).toBe("139,0K €");
    expect(formatCompactBalance(139_500)).toBe("139,5K €");
    expect(formatCompactBalance(999_960)).toBe("1,0 Mln €");
    expect(formatCompactBalance(950)).toBe("950 €");
    expect(formatCompactBalance(172.5)).toBe(formatExactCurrency(172.5));
    expect(formatCompactBalance(0.5)).toBe(formatExactCurrency(0.5));
  });

  it("exposes the contacts counter as a dedicated tutorial region", () => {
    render(
      <TitleBar
        currentMonth={9}
        nextMonthAt={61_000}
        now={1_000}
        contactsAwaitingEmail={2}
        activeMembers={0}
        fame={0}
        euros={25}
        monthlyIncomeState={monthlyIncomeState}
        equipment={equipment}
        isPaused={false}
        onTogglePause={() => undefined}
      />,
    );

    expect(screen.getByLabelText("Contatti da contattare: 2")).toHaveAttribute(
      "data-tutorial-region",
      "contacts-counter",
    );
  });

  it("shows Follower only after Social is available", () => {
    const { rerender } = render(
      <TitleBar
        currentMonth={9}
        nextMonthAt={61_000}
        now={1_000}
        contactsAwaitingEmail={0}
        activeMembers={0}
        fame={0}
        followers={1_250}
        euros={0}
        monthlyIncomeState={monthlyIncomeState}
        equipment={equipment}
        isPaused={false}
        onTogglePause={() => undefined}
      />,
    );

    expect(screen.getByLabelText(`Follower Social: ${formatExactNumber(1_250)}`)).toHaveTextContent(
      `Follower${formatCompactNumber(1_250)}`,
    );

    rerender(
      <TitleBar
        currentMonth={9}
        nextMonthAt={61_000}
        now={1_000}
        contactsAwaitingEmail={0}
        activeMembers={0}
        fame={0}
        euros={0}
        monthlyIncomeState={monthlyIncomeState}
        equipment={equipment}
        isPaused={false}
        onTogglePause={() => undefined}
      />,
    );
    expect(screen.queryByText("Follower")).not.toBeInTheDocument();
  });

  it("toggles the pause control between pause and resume", () => {
    const onTogglePause = vi.fn();
    const { rerender } = render(
      <TitleBar
        currentMonth={9}
        nextMonthAt={1_000 + GAME_CONFIG.gameMonthMs}
        now={1_000}
        contactsAwaitingEmail={0}
        activeMembers={0}
        fame={0}
        euros={0}
        monthlyIncomeState={monthlyIncomeState}
        equipment={equipment}
        isPaused={false}
        onTogglePause={onTogglePause}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Pausa" }));
    expect(onTogglePause).toHaveBeenCalledOnce();

    rerender(
      <TitleBar
        currentMonth={9}
        nextMonthAt={1_000 + GAME_CONFIG.gameMonthMs}
        now={1_000}
        contactsAwaitingEmail={0}
        activeMembers={0}
        fame={0}
        euros={0}
        monthlyIncomeState={monthlyIncomeState}
        equipment={equipment}
        isPaused
        onTogglePause={onTogglePause}
      />,
    );
    expect(screen.getByRole("button", { name: "Riprendi" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("shows the «Il tempo è denaro» button next to the pause: a toggle with 2×, a menu from 3×", () => {
    const onChangeGameSpeed = vi.fn();
    const props = {
      currentMonth: 9,
      nextMonthAt: 1_000 + GAME_CONFIG.gameMonthMs,
      now: 1_000,
      contactsAwaitingEmail: 0,
      activeMembers: 3,
      fame: 7,
      euros: 120,
      monthlyIncomeState,
      equipment,
      isPaused: false,
      onTogglePause: () => undefined,
      onChangeGameSpeed,
    };
    const { rerender } = render(<TitleBar {...props} gameSpeed={1} maxGameSpeed={2} />);
    const pause = screen.getByRole("button", { name: "Pausa" });
    const toggle = screen.getByRole("button", { name: "Velocità del gioco 1×: passa a 2×" });
    expect(pause.nextElementSibling).toBe(toggle);
    fireEvent.click(toggle);
    expect(onChangeGameSpeed).toHaveBeenLastCalledWith(2);
    rerender(<TitleBar {...props} gameSpeed={2} maxGameSpeed={2} />);
    expect(screen.getByRole("button", { name: "Velocità del gioco 2×: passa a 1×" })).toHaveClass("fast");

    // Concept S2 «Tendina»: from 3× the button opens the unlocked speeds.
    rerender(<TitleBar {...props} gameSpeed={2} maxGameSpeed={4} />);
    const menuButton = screen.getByRole("button", { name: "Velocità del gioco 2×: scegli la velocità" });
    expect(menuButton).toHaveTextContent("2×");
    fireEvent.click(menuButton);
    const items = screen.getAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual(["1×Normale", "✓2×Doppia", "3×Tripla", "4×Quadrupla"]);
    expect(items[1]).toHaveAttribute("aria-checked", "true");
    fireEvent.click(items[3]);
    expect(onChangeGameSpeed).toHaveBeenLastCalledWith(4);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
