import { describe, expect, it } from "vitest";
import type { FormId, MemberGroup } from "../../game/types";
import { trainingBlade } from "./athleteEquipment";
import { gymRoster } from "./gymRoster";

function member(id: string, ...forms: FormId[]) {
  return { id, status: "enrolled" as const, rarity: "common" as const, forms };
}

function group(count: number, ...forms: FormId[]): MemberGroup {
  return { count, forms, rarity: "common", source: "event" };
}

describe("gym roster", () => {
  it("counts grouped members in proportion, both on the floor and on the sides", () => {
    const people = Array.from({ length: 50 }, (_, i) => member(String(i), "form-1"));
    const seats = gymRoster(people, [], [group(50, "form-2"), group(100, "course-y")], 20);
    const uniforms = seats.map((seat) => seat(0).uniform);
    for (const sample of [uniforms.slice(0, 4), uniforms.slice(4)]) {
      expect(sample.filter((kit) => kit === "novice")).toHaveLength(sample.length / 4);
      expect(sample.filter((kit) => kit === "initiate")).toHaveLength(sample.length / 4);
    }
  });

  it("samples different weapons even at equal rank and rarity", () => {
    const seats = gymRoster([], [], [group(3000, "form-3-long"), group(1000, "form-4-double")], 4);
    expect(seats.map((seat) => seat(0).branch)).toEqual([
      "Spada Lunga", "Spada Lunga", "Spada Lunga", "Doppia spada corta",
    ]);
  });

  it("uses the current collaborator's first known preference and its own level, without counting them twice", () => {
    const seats = gymRoster([
      { ...member("former", "form-7"), status: "departed" },
      { ...member("student"), rarity: "legendary" },
      member("other", "form-1"),
    ], [{
      contactId: "student", forms: ["course-y", "form-3-staff", "form-4-long", "form-5-long"],
      formBranchPreferences: ["Doppia spada corta", "Staffa", "Spada Lunga"],
    }], [], 2);
    expect(seats.map((seat) => seat(0))).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "student", form: 3, branch: "Staffa", saber: "#ffd166", uniform: "#ffda37" }),
      expect.objectContaining({ id: "other", uniform: "novice", saber: "#6fb6ff" }),
    ]));
    expect(seats.map((seat) => seat(1))).toEqual(seats.map((seat) => seat(0)));
  });

  it("keeps every rarity blue through the last lesson of Y, then unlocks red and yellow", () => {
    const secret = { ...member("secret", "form-2"), rarity: "legendary" as const, secretLegendaryId: "marco-palena" as const };
    const student = { ...member("gold", "form-1"), rarity: "legendary" as const };
    const training = { formId: "course-y" as const, startedAt: 1, completesAt: 10 };
    const before = gymRoster([student, { ...secret, training }], [], [], 2);
    expect(before.map((seat) => seat(0).saber)).toEqual(["#6fb6ff", "#6fb6ff"]);
    expect(before.map((seat) => seat(0).uniform)).toEqual(["novice", "initiate"]);
    const after = gymRoster([{ ...student, forms: ["course-y"] }, { ...secret, forms: ["course-y"] }], [], [], 2);
    expect(after.map((seat) => seat(0).saber)).toEqual(["#ff6b6b", "#ffd166"]);
    expect(after.map((seat) => seat(0).uniform)).toEqual(["#ef4545", "#ffda37"]);
  });

  it("only gives ordinary academics blue, green, fuchsia or white", () => {
    for (const rarity of ["common", "rare", "ultra-rare"] as const) {
      const colors = Array.from({ length: 30 }, (_, i) => trainingBlade("#32b87c", rarity, String(i)));
      expect(new Set(colors)).toEqual(new Set(["#6fb6ff", "#6bf0b0", "#ff52cc", "#f7fcff"]));
    }
  });

  it("rotates complete, distinct profiles at the rack, including the last member of a group", () => {
    const seats = gymRoster([member("first", "course-y")], [], [group(7, "form-4-staff")], 2);
    const all = Array.from({ length: 4 }, (_, turn) => seats.map((seat) => seat(turn))).flat();
    expect(new Set(all.map(({ id }) => id)).size).toBe(8);
    expect(all.filter(({ branch }) => branch === "Staffa")).toHaveLength(7);
    expect(seats[0](4)).toEqual(seats[0](0));
    expect(seats[0](1).id).not.toEqual(seats[1](0).id);
  });
});
