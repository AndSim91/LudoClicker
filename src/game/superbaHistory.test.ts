import { expect, it } from "vitest";
import { createInitialState } from "./initialState";
import { exportGame, importGame } from "./save";
import { foundSchool } from "./schoolProgressionFlow";
import { currentSuperbaEdition, getReptileArchive } from "./superbaHistory";
import type { ReptileHallEntry } from "./types";

const winner: ReptileHallEntry = {
  schoolYear: 1, teamId: "reptile-home-1", schoolName: "Ordine delle Onde",
  athleteNames: ["A", "B"], superba: true,
};

it("ricostruisce l'albo prima di logoYear e distingue gli ospiti con lo stesso nome", () => {
  const state = createInitialState(1000, "Alex");
  state.tournaments.reptile.hall = [
    { ...winner, superba: false }, { ...winner, teamId: "reptile-external-1" }, winner,
    { ...winner, home: false }, { ...winner, home: true }, { ...winner, home: true },
  ];
  expect(getReptileArchive(state).map(({ edition }) => edition?.year))
    .toEqual([undefined, 2024, 2024, 2025, 2025, 2026]);
  expect(currentSuperbaEdition(state).year).toBe(2026);
});

it("conserva la progressione quando si fonda una scuola e si ricarica la partita", () => {
  const first = createInitialState(1000, "Alex");
  first.network.superbaTournament = true;
  first.tournaments.academyTitlesCurrentSchool = 1;
  first.school.currentMonth = 24;
  first.tournaments.reptile.hall = [winner];
  const second = foundSchool(first, { name: "Ordine del Faro", city: "Genova" }, 2000);
  expect(second.tournaments.reptile.hall).toHaveLength(0);
  expect(currentSuperbaEdition(second).year).toBe(2025);
  second.tournaments.reptile.hall = [{ ...winner, home: true, logoYear: 2025 }];
  const resumed = importGame(exportGame(second))!;
  expect(currentSuperbaEdition(resumed).year).toBe(2026);
  expect(getReptileArchive(resumed)[0].edition?.year).toBe(2025);
  expect(resumed.tournaments.reptile.hall[0].logoYear).toBe(2025);
});
