import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { GAME_CONFIG } from "../../game/config";
import { getChallengers } from "../../game/cthulhu";
import { GameTimeContext } from "../../game/GameTimeContext";
import { organizeReptile } from "../../game/reptilePreparation";
import { completeChallenge, createChallengeGame } from "../../game/testing/finale";
import { TournamentsView } from "./TournamentsView";

const tab = (name: string) => screen.getByRole("tab", { name });

afterEach(cleanup);

it("segue il cambio di nome senza contare settori già completati o aggiunti dopo la prenotazione", () => {
  const initial = createChallengeGame();
  initial.school.euros = GAME_CONFIG.reptileVenueCost;
  initial.tournaments.reptile.unlocked = true;
  const { rerender } = render(<TournamentsView state={initial} tutorialTab="reptile" />);
  expect(tab("Reptile")).toHaveAccessibleDescription("4 settori scoperti");

  const state = organizeReptile(initial, 1_000);
  const bars = state.tournaments.reptile.activeEdition!.bars;
  bars.social!.completedAfterMs = 100;
  state.unlocks.gadget = true;
  state.network.superbaTournament = true;
  rerender(<TournamentsView state={state} tutorialTab="reptile" />);
  expect(screen.queryByRole("tab", { name: "Reptile" })).not.toBeInTheDocument();
  expect(tab("Superba")).toHaveAccessibleDescription("3 settori scoperti");
  expect(tab("Superba")).toHaveAttribute("aria-selected", "true");
  for (const bar of Object.values(bars)) bar.completedAfterMs = 100;
  rerender(<TournamentsView state={state} tutorialTab="reptile" />);
  expect(tab("Superba")).toHaveAccessibleDescription("Pronto per luglio");
});

it("naviga solo tra gli Open sbloccati e dà priorità alla sfida sulle chiavi", () => {
  const state = createChallengeGame();
  state.tournaments.chronicles = { unlocked: true, keys: 1 };
  const { rerender } = render(<TournamentsView state={state} focusCthulhu />);
  expect(tab("Chronicles")).toHaveAccessibleDescription("1 chiave");
  fireEvent.keyDown(tab("Cthulhu"), { key: "ArrowRight" });
  expect(tab("Chronicles")).toHaveFocus();
  expect(tab("Chronicles")).toHaveAttribute("aria-selected", "true");
  fireEvent.keyDown(tab("Chronicles"), { key: "ArrowLeft" });
  expect(tab("Cthulhu")).toHaveFocus();

  state.tournaments.chronicles.activeChallenge = {
    legendaryId: "enrico-giovanetti", tournamentResultId: "finale", discipline: "arena",
    queuedDisciplines: ["style"], playerWins: 0, legendaryWins: 0, hands: [],
  };
  rerender(<TournamentsView state={state} focusCthulhu />);
  expect(tab("Chronicles")).toHaveAccessibleDescription("2 sfide");
  state.tournaments.chronicles.activeChallenge.playerWins = 1;
  state.tournaments.chronicles.activeChallenge.hands.push({
    playerChoice: "paper", legendaryChoice: "rock", outcome: "player",
  });
  rerender(<TournamentsView state={state} focusCthulhu />);
  expect(tab("Chronicles")).toHaveAccessibleDescription("Duello · 1–0");
});

it("mostra l’attesa di Cthulhu fino alla scadenza effettiva, anche a metà mese", () => {
  const state = createChallengeGame(100, 100);
  const team = getChallengers(state).slice(0, 6).map(({ id }) => id);
  const now = 1_000 + GAME_CONFIG.gameMonthMs / 2;
  const lost = completeChallenge(state, team, now);
  const at = (time: number) => (
    <GameTimeContext.Provider value={{
      isPaused: true, getNow: () => time, getWallNow: () => time, speed: 1, updateIntervalMs: 500,
    }}>
      <TournamentsView state={lost} focusCthulhu />
    </GameTimeContext.Provider>
  );
  const { rerender } = render(at(now));
  expect(tab("Cthulhu")).toHaveAccessibleDescription("Tra 6 mesi");
  lost.school.currentMonth += 6;
  lost.school.nextFeeAt += 6 * GAME_CONFIG.gameMonthMs;
  const deadline = now + 6 * GAME_CONFIG.gameMonthMs;
  fireEvent.click(screen.getByRole("button", { name: "Prepara la rivincita" }));
  rerender(at(deadline - 1));
  expect(tab("Cthulhu")).toHaveAccessibleDescription("Tra 1 mese");
  expect(screen.getByRole("button", { name: "Riprova tra 1 mese" })).toBeDisabled();
  rerender(at(deadline));
  expect(tab("Cthulhu")).toHaveAccessibleDescription("Rivincita");
});
