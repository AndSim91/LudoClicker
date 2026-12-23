import { describe, expect, it } from "vitest";
import { estimatePlacements } from "./tournamentSeasonEstimate";
import { ratingPoints, seasonScoresForNationals, selectQualifiers } from "./tournamentSelection";
import type { TournamentParticipant, TournamentResult } from "./types";

const athlete = (id: string, ownedContactId?: string) => ({
  id, ownedContactId, arenaPreparation: 200, stylePreparation: 200, experience: 8, qualificationDiscipline: "arena",
}) as TournamentParticipant;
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
    expect(scores[2]).toMatchObject({ estimated: true, national: 110 });
    for (const level of ["school", "academy"] as const) {
      const { arena, style, fieldSize } = scores[2].placements![level]!;
      expect(fieldSize).toBe(level === "school" ? 8 : 64);
      expect(scores[2][level]).toBe(ratingPoints(level, fieldSize, arena) + ratingPoints(level, fieldSize, style));
    }
    expect(scores[2].total).toBe(scores[2].school + scores[2].academy + 110);
  });

  it("uses a known external result and estimates only the missing stage", () => {
    const external = athlete("secret-returning");
    const single = { participants: [external], arenaRanking: [external.id], styleRanking: [external.id] };
    const academy = { ...single, level: "academy", season: 3 } as TournamentResult;
    const [score] = seasonScoresForNationals([academy], 3, single);
    expect(score.placements?.school).toBeDefined();
    expect(score.placements?.academy).toBeUndefined();
    expect(score.academy).toBe(2 * ratingPoints("academy", 1, 1));
  });

  it("gives individuals distinct histories independent of the national draw and results", () => {
    const field = Array.from({ length: 58 }, (_, i) => athlete(`opponent-${i}`));
    const ids = field.map((p) => p.id);
    const scores = (season: number, participants: TournamentParticipant[], ranking: string[]) =>
      seasonScoresForNationals([], season, { participants, arenaRanking: ranking, styleRanking: ranking });
    const first = scores(1, field, ids);
    const reversed = scores(1, [...field].reverse(), [...ids].reverse()).reverse();
    expect(first.map((s) => s.placements)).toEqual(reversed.map((s) => s.placements));
    expect(new Set(first.map((s) => s.school + s.academy)).size).toBeGreaterThan(30);
    expect(scores(2, field, ids).map((s) => s.placements)).not.toEqual(first.map((s) => s.placements));
  });

  it("favours preparation and specialisation while allowing upsets and respecting field size", () => {
    const reference = { participants, qualificationAllocation: { slotCount: 6 } } as TournamentResult;
    const ranks = (power: number, specialty: "arena" | "style") => {
      const field = Array.from({ length: 100 }, (_, i) => ({
        ...athlete(`p-${i}`), arenaPreparation: power, qualificationDiscipline: specialty,
      }));
      return [...estimatePlacements(field, 1, "school", reference).values()];
    };
    const weak = ranks(110, "arena");
    const strong = ranks(300, "arena");
    const style = ranks(300, "style");
    expect(strong.every((p, i) => p.arena <= weak[i].arena && p.style === weak[i].style)).toBe(true);
    expect(strong.some((p, i) => p.arena < weak[i].arena)).toBe(true);
    expect(strong.some((p, i) => p.arena < style[i].arena && p.style > style[i].style)).toBe(true);
    expect(strong.every((p) => p.arena >= 1 && p.arena <= 6 && p.style >= 1 && p.style <= 8)).toBe(true);
    expect(weak.some((p) => p.arena === 1)).toBe(true);
    expect(strong.some((p) => p.arena > 3)).toBe(true);
  });

  it("avoids duplicate academy places even with a large delegation and uncatalogued guests", () => {
    const field = Array.from({ length: 64 }, (_, i) => ({
      ...athlete(`guest-${i}`), schoolName: "LudoSport Roma",
      schoolId: i % 2 ? "italia-roma" as const : undefined,
    }));
    const placements = estimatePlacements(field, 1, "academy", undefined);
    expect(estimatePlacements([...field].reverse(), 1, "academy", undefined)).toEqual(placements);
    for (const discipline of ["arena", "style"] as const) {
      const positions = [...placements.values()].map((p) => p[discipline]);
      expect(new Set(positions).size).toBe(64);
      expect(Math.min(...positions)).toBe(1);
      expect(Math.max(...positions)).toBe(64);
    }
  });
});
