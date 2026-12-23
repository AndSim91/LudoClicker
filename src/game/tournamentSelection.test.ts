import { describe, expect, it } from "vitest";
import { ratingPoints, seasonScoresForNationals, selectQualifiers } from "./tournamentSelection";
import type { TournamentParticipant, TournamentResult } from "./types";

const athlete = (id: string, ownedContactId?: string) => ({ id, ownedContactId }) as TournamentParticipant;
const arenaRanking = [..."abcdefgh"];
const participants = arenaRanking.map((id) => athlete(id, "contact-" + id));
const rankings = { participants, arenaRanking, styleRanking: [..."abedcfhg"] };

describe("hybrid qualification", () => {
  it("admits the runner-up in Style after a double gold and breaks equal sums by Style", () => {
    const entries = selectQualifiers(rankings, 6, []);
    expect(entries.map((q) => q.participantId)).toEqual([..."abedcf"]);
    expect(entries[1]).toMatchObject({ source: "style", rankingPosition: 2 });
    expect(entries[2]).toMatchObject({ source: "combined", arenaPosition: 5, stylePosition: 3 });
  });

  it("moves both ordinary slots down if champions already hold personal invitations", () => {
    const result = { ...rankings, styleRanking: [..."bacedfgh"] };
    const entries = selectQualifiers(result, 6, [participants[0], participants[1]]);
    expect(entries).toHaveLength(6);
    expect(new Set(entries.map((q) => q.participantId))).toEqual(new Set(arenaRanking.slice(2)));
    expect(selectQualifiers(result, 12, [participants[0], participants[1]])).toHaveLength(6);
  });

  it("guarantees both titles even when their seasonal scores are the lowest", () => {
    const result = { ...rankings, styleRanking: [..."hgfedcba"] };
    const scores = arenaRanking.map((participantId, i) => ({
      participantId, school: 0, academy: 0, national: 0, total: [1, 200, 200, 20, 50, 80, 5, 1][i],
    }));
    expect(selectQualifiers(result, 6, [], scores).map((q) => q.participantId)).toEqual([..."ahcbfe"]);
  });

  it("computes each discipline from field size, weight and podium bonus", () => {
    expect(ratingPoints("school", 20, 1)).toBe(26);
    expect(ratingPoints("school", 20, 5)).toBe(9);
    expect(ratingPoints("academy", 64, 3)).toBe(47);
    expect(ratingPoints("national", 64, 2)).toBe(177);
    expect(ratingPoints("national", 64, 10)).toBe(111);
  });

  it("credits only this season, links real contacts, and estimates only missing external history", () => {
    const school = {
      ...rankings, level: "school", season: 2,
      qualifiers: selectQualifiers(rankings, 6, []),
    } as TournamentResult;
    const current = {
      participants: [athlete("new-id", "contact-a"), athlete("absent", "contact-x"), athlete("external")],
      arenaRanking: ["absent", "external", "new-id"], styleRanking: ["new-id", "external", "absent"],
    };
    const scores = seasonScoresForNationals([
      school, { ...school, level: "academy", season: 1 }, { ...school, level: "chronicles" },
    ], 2, current);
    expect(scores[0]).toEqual({ participantId: "new-id", school: 40, academy: 0, national: 110, total: 150 });
    expect(scores[1]).toMatchObject({ school: 0, academy: 0 });
    expect(scores[1].estimated).toBeUndefined();
    // The six ordinary qualifiers earned 40, 29, 12, 12, 7 and 5 points.
    expect(scores[2]).toMatchObject({ estimated: true, school: 12, academy: 0, national: 110 });
  });
});
