import { describe, expect, it } from "vitest";
import type { FormId, MemberGroup } from "../../game/types";
import { trainingBlade } from "./athleteEquipment";
import { gymRoster, sameGymCollaborators, sameGymContacts, sameGymPair, type GymPair } from "./gymRoster";
import { memberProfile } from "./memberProfile";
import { lessonRoster } from "./lessonRoster";
import { createInitialState } from "../../game/initialState";
import { buyAppearance } from "../../game/appearanceShop";

function member(id: string, ...forms: FormId[]) {
  return { id, status: "enrolled" as const, rarity: "common" as const, forms };
}

function group(count: number, ...forms: FormId[]): MemberGroup {
  return { count, forms, rarity: "common", source: "event" };
}

describe("gym roster", () => {
  it("ignora i contatti fuori dalla palestra e segue ingressi, ordine, dotazione e corsi", () => {
    const a = member("a", "form-1"), b = member("b", "form-2");
    const outside = { ...member("c"), status: "departed" as const };
    const updated = { ...a, tournamentExperience: 3 };
    expect(sameGymContacts([a, b], [outside, updated, b])).toBe(true);
    expect(sameGymContacts([outside, updated, b], [a, b])).toBe(true);
    expect(sameGymContacts([a, b], [b, a])).toBe(false);
    expect(sameGymContacts([a, b], [a])).toBe(false);
    expect(sameGymContacts([a], [a, b])).toBe(false);
    expect(sameGymContacts([a], [{ ...a, favorite: true }])).toBe(false);
    expect(sameGymContacts([a], [{ ...a, appearance: { hair: "curl" } }])).toBe(false);
    expect(sameGymContacts([a], [{ ...a, forms: ["form-2"] }])).toBe(false);
    expect(sameGymContacts([a], [{ ...a, training: { formId: "course-x", startedAt: 0, completesAt: 2 } }])).toBe(false);
  });

  it("aggiorna la coppia se cambia anche solo la seconda tecnica disponibile o l'elsa", () => {
    const [a, b] = gymRoster([], [], [group(50, "form-1", "form-2", "form-3-long")], 2);
    const pair: GymPair = [{ ...a(0), repertoire: [3, 2, 1] }, b(0)];
    expect(sameGymPair(pair, [{ ...pair[0], repertoire: [3, 2, 1] }, { ...pair[1] }])).toBe(true);
    expect(sameGymPair(pair, [{ ...pair[0], repertoire: [3, 1] }, pair[1]])).toBe(false);
    expect(sameGymPair(pair, [pair[0], { ...pair[1], hilt: "abisso" }])).toBe(false);
    expect(sameGymPair(pair, [pair[1], pair[0]])).toBe(false);
  });

  it("mantiene le identità e i ricambi campionando più posti nella stessa fila", () => {
    const contacts = [member("a"), { ...member("r"), rarity: "rare" as const }, member("b")];
    const seats = gymRoster(contacts, [], [group(8)], 5);
    expect(seats.map(seat => seat(0).id)).toEqual(["r", "b", "group-0-7", "group-0-6", "group-0-5"]);
    expect(seats.map(seat => seat(1).id)).toEqual(["a", "group-0-0", "group-0-1", "group-0-2", "group-0-3"]);
    expect(seats[0](2).id).toBe("group-0-4");
  });

  it("ignora la maestria ma aggiorna i posti quando cambia il percorso di un collaboratore", () => {
    const student = { contactId: "a", forms: ["form-1" as const], mastery: 1 };
    const next = { ...student, mastery: 2 };
    expect(sameGymCollaborators([student], [next])).toBe(true);
    expect(sameGymCollaborators([student], [])).toBe(false);
    expect(sameGymCollaborators([student], [{ ...next, contactId: "b" }])).toBe(false);
    expect(sameGymCollaborators([student], [{ ...next, forms: ["form-1", "form-2"] }])).toBe(false);
    expect(sameGymCollaborators([student], [{ ...next, formBranchPreferences: ["Staffa"] }])).toBe(false);
    const training = { formId: "form-2" as const, startedAt: 1, completesAt: 10 };
    expect(sameGymCollaborators([student], [{ ...next, training }])).toBe(false);
  });

  it("mostra l’elsa acquistata solo ai preferiti dopo Y e mantiene il colore della lama", () => {
    const contact = { ...member("a", "course-y"), favorite: true, appearance: { hilt: "abisso" as const, blade: "#ff6b6b" } };
    const owned = ["hilt:abisso"];
    expect(gymRoster([contact], [], [], 1, owned)[0](0)).toMatchObject({ saber: "#ff6b6b", hilt: "abisso" });
    expect(memberProfile(contact, contact).hilt).toBeUndefined();
    expect(memberProfile(contact, { forms: [] }, "lesson", owned).hilt).toBeUndefined();
    expect(memberProfile({ ...contact, favorite: false }, contact, "practice", owned).hilt).toBeUndefined();
  });

  it("mantiene lo stesso taglio in palestra, a lezione e nel ritratto anche senza stella", () => {
    const state = createInitialState(1000);
    state.school.euros = 500;
    state.contacts = Array.from({ length: 50 }, (_, i) => ({
      ...state.contacts[0], ...member(`male-${i}`, "course-y"), gender: "male" as const,
      specialProfileId: undefined, secretLegendaryId: undefined, favorite: false,
    }));
    const bought = buyAppearance(state, "hair:topknot");
    expect(bought.contacts).toBe(state.contacts);
    expect(bought.randomSeed).toBe(state.randomSeed);
    const owned = bought.appearancePurchases;
    const seats = gymRoster(state.contacts, [], [], 50, owned);
    const profiles = seats.map(seat => seat(0));
    const pupil = profiles.find(p => p.hair === "topknot")!;
    const contact = state.contacts.find(c => c.id === pupil.id)!;
    const [lesson] = lessonRoster([{
      id: pupil.id, forms: contact.forms, displayName: "Allievo", instructorId: "teacher",
      training: { formId: "form-3-long", startedAt: 1, completesAt: 10 },
    }], state.contacts, [], 1, owned);
    expect(lesson.hair).toBe(pupil.hair);
    expect(memberProfile(contact, contact, "presentation", owned).hair).toBe(pupil.hair);
    const grouped = gymRoster([], [], [group(100, "course-y")], 100, owned);
    expect(grouped.some(seat => seat(0).hair === "topknot")).toBe(true);
  });

  it("riserva la dotazione di Andrea ad Andrea fino all'acquisto e rispetta le scelte manuali", () => {
    const forms = { forms: ["course-y" as const] };
    const ordinary = { id: "male-1", rarity: "common" as const, gender: "male" as const };
    const andrea = { ...ordinary, specialProfileId: "andrea-simonazzi" as const, rarity: "legendary" as const };
    const saved = { hair: "topknot" as const, tunic: "#ffda37" as const, blade: "#ffd166" };
    const preset = { hair: "topknot", uniform: "#ffda37", saber: "#ffd166" };
    expect(memberProfile(andrea, forms)).toMatchObject(preset);
    expect(memberProfile({ ...ordinary, appearance: saved }, forms)).toEqual(memberProfile(ordinary, forms));
    const owned = ["hair:topknot", "tunic:yellow", "blade:yellow", "hair:curl"];
    expect(memberProfile({ ...ordinary, appearance: saved }, forms, "practice", owned)).toMatchObject(preset);
    expect(memberProfile(andrea, forms, "lesson", owned)).toMatchObject(preset);
    for (const member of [ordinary, andrea]) {
      expect(memberProfile({ ...member, appearance: { hair: "curl" } }, forms, "presentation", owned).hair).toBe("curl");
    }
  });

  it("mostra lo chignon basso di Elisa anche prima dello sblocco e conserva i tagli personalizzati", () => {
    const forms = { forms: ["course-y" as const] };
    const elisa = { id: "elisa", rarity: "legendary" as const, secretLegendaryId: "elisa-brondolo" as const };
    const preset = { gender: "female", hair: "lowBun", uniform: "#ef4545", saber: "#ff6b6b" };
    expect(memberProfile(elisa, forms)).toMatchObject(preset);
    expect(memberProfile(elisa, forms, "practice", ["hair:bun"])).toMatchObject(preset);
    const custom = { ...elisa, appearance: { hair: "bun" as const } };
    expect(memberProfile(custom, forms, "lesson", ["hair:bun"]).hair).toBe("bun");
  });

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

  it("assegna agli Accademici ordinari solo i colori di partenza", () => {
    for (const rarity of ["common", "rare", "ultra-rare"] as const) {
      const colors = Array.from({ length: 30 }, (_, i) => trainingBlade("#32b87c", rarity, String(i)));
      expect(new Set(colors)).toEqual(new Set(["#6fb6ff", "#6bf0b0", "#ff6b6b"]));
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
