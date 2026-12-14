import { describe, expect, it } from "vitest";
import { GAME_CONFIG } from "./config";
import { getChallengers } from "./cthulhu";
import { getFinaleStats } from "./finaleStats";
import { createInitialState } from "./initialState";
import { exportGame, importGame } from "./save";
import { foundSchool } from "./schoolProgressionFlow";
import { createChallengeGame, createFinaleGame } from "./testing/finale";
import type { ReptileHallEntry } from "./types";

const details = { name: "Ordine del Faro", city: "Genova" };
const entry: ReptileHallEntry = {
  teamId: "reptile-home-1-123", schoolName: "Ordine delle Onde",
  schoolYear: 1, athleteNames: ["A", "B"], superba: true,
};

describe("statistiche dei titoli di coda", () => {
  it("somma anche le frazioni di mese, conserva le vittorie e non conta le pause", () => {
    const first = createInitialState(1_000, "Alex");
    expect(getFinaleStats(first)).toMatchObject({ months: 0, schools: 1, strongest: undefined });
    first.tournaments.academyTitlesCurrentSchool = 1;
    first.school.currentMonth = 24;
    first.tournaments.reptile.hall = [
      { ...entry, superba: false }, entry,
      { ...entry, teamId: "reptile-external-1-456" },
    ];
    const halfMonth = GAME_CONFIG.gameMonthMs / 2;
    const second = foundSchool(first, details, 1_000 + halfMonth);
    second.tournaments.academyTitlesCurrentSchool = 1;
    second.school.currentMonth = 13;
    second.tournaments.reptile.hall = [{ ...entry, home: true }, { ...entry, home: false }];
    expect(getFinaleStats(second)).toMatchObject({ months: 35, superbaWins: 2, schools: 2 });
    const third = foundSchool(second, details, 1_000 + 2 * halfMonth);
    const resumed = importGame(exportGame(third))!;
    expect(getFinaleStats(resumed)).toMatchObject({
      months: 36, superbaWins: 2, schools: 3, firstTrackedSchool: 1,
    });
  });

  it("segnala da dove parte lo storico nei salvataggi già avanzati", () => {
    const legacy = createFinaleGame(4);
    legacy.tournaments.academyTitlesCurrentSchool = 1;
    legacy.school.currentMonth = 37;
    legacy.statistics.career!.reptileWins = 12;
    legacy.tournaments.reptile.hall = [entry];
    const tracked = { firstTrackedSchool: 5, months: 36, superbaWins: 1 };
    expect(getFinaleStats(legacy)).toMatchObject(tracked);
    expect(getFinaleStats(foundSchool(legacy, details, 1_000))).toMatchObject(tracked);
  });

  it("confronta tutti gli iscritti per Arena più Stile, inclusa l'esperienza", () => {
    const state = createChallengeGame(100, 100);
    const members = state.contacts.filter((person) => person.status === "enrolled");
    members[0].arenaBase = 190;
    members[6].styleBase = 150;
    members[6].tournamentExperience = 20;
    members[7].status = "available";
    members[7].arenaBase = 99_000;
    const winner = getChallengers(state).find((athlete) => athlete.id === members[6].id)!;
    expect(getFinaleStats(state).strongest).toBe(winner.name);
  });
});
