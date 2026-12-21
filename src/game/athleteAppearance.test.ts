import { describe, expect, it } from "vitest";
import { BLACK_BLADE, HAIR, LEGENDARY_LOOKS, STARTING_HAIR } from "../content/athleteLooks";
import { APPEARANCE_SHOP } from "../content/appearanceShop";
import { buyAppearance } from "./appearanceShop";
import { SECRET_LEGENDARY_IDS } from "../content/secretLegendaries";
import { SPECIAL_COLLABORATORS } from "../content/specialCollaborators";
import { baseAppearance, validAppearance } from "./athleteAppearance";
import { createInitialState, gameReducer } from "./engine";
import { getMemberFavorites, setMemberAppearance, toggleMemberFavorite } from "./memberPreferences";
import { exportGame, importGame, loadGame } from "./save";
import { STORAGE_KEYS } from "../shared/storageKeys";
import { GYM_SABER_COLORS } from "../content/gymStages";
import { foundSchool } from "./schoolProgressionFlow";
import type { Contact, FormId } from "./types";

function member(forms: FormId[]) {
  const state = createInitialState(Date.now(), "Preside", false);
  const contact: Contact = {
    id: "greta", gender: "female", firstName: "Greta", lastName: "Riva", email: "g@esempio.it",
    source: "event", acquiredAt: Date.now(), rarity: "common", status: "enrolled", forms, favorite: true,
  };
  state.contacts.push(contact);
  state.school.activeMembers++;
  return { state, contact };
}

describe("Aspetto degli iscritti", () => {
  it("corregge solo la vecchia lama rossa di Andrea al carico e all'importazione, senza consumare il primo gesto", () => {
    const { state, contact } = member(["form-1", "course-x", "form-2", "course-y"]);
    const red = GYM_SABER_COLORS["secret-legendary"];
    const blue = GYM_SABER_COLORS.common;
    const look = { hair: "spike", tunic: "#ef4545", hilt: "abisso", blade: red } as const;
    state.appearancePurchases = ["hilt:abisso"];
    const andrea: Contact = { ...contact, firstName: "Andrea", lastName: "Simonazzi", gender: "male",
      specialProfileId: "andrea-simonazzi", rarity: "legendary", appearance: look };
    const other: Contact = { ...andrea, id: "other", email: "other@example.it", specialProfileId: undefined, rarity: "common" };
    state.contacts = [andrea, other];
    state.school.activeMembers = 2;
    const legacy = exportGame(state);
    localStorage.setItem(STORAGE_KEYS.gameSave, legacy);
    for (const restored of [loadGame(), importGame(legacy)!]) {
      const saved = restored.contacts.find(c => c.id === andrea.id)!;
      expect(saved.appearance).toEqual({ ...look, blade: blue });
      expect(saved.lastBladeReaction).toBeUndefined();
      expect(restored.contacts.find(c => c.id === other.id)?.appearance).toEqual(look);
      expect(setMemberAppearance(restored, other.id, look).contacts.find(c => c.id === other.id)?.appearance).toEqual(look);
    }
    const apply = (game: typeof state, blade: string) => setMemberAppearance(game, andrea.id, { ...look, blade });
    const first = apply(importGame(legacy)!, red);
    expect(first.contacts[0]).toMatchObject({ appearance: { ...look, blade: blue }, lastBladeReaction: "recoil" });
    const green = apply(first, GYM_SABER_COLORS.rare);
    const again = importGame(exportGame(green))!;
    expect(again.contacts[0].appearance?.blade).toBe(GYM_SABER_COLORS.rare);
    const second = apply(again, red);
    expect(second.contacts[0]).toMatchObject({ appearance: { ...look, blade: blue }, lastBladeReaction: "stare" });
    expect(apply(second, red).contacts[0].lastBladeReaction).toBe("recoil");
  });

  it("conserva l'aspetto al rientro e lo elimina insieme alla stella", () => {
    const { state, contact } = member(["form-1", "form-2", "course-y"]);
    const appearance = { hair: "long", blade: "#ff6b6b", tunic: "#32b87c" } as const;
    const updated = gameReducer(state, { type: "SET_MEMBER_APPEARANCE", contactId: contact.id, appearance });
    expect(updated.randomSeed).toBe(state.randomSeed);
    expect(contact.appearance).toBeUndefined();
    const restored = importGame(exportGame(updated))!;
    expect(restored.contacts.find(c => c.id === contact.id)).toMatchObject({ gender: "female", appearance });
    const removed = toggleMemberFavorite(restored, contact.id);
    expect(setMemberAppearance(removed, contact.id, appearance)).toBe(removed);
    const original = importGame(exportGame(removed))!.contacts.find(c => c.id === contact.id)!;
    expect(original.favorite).toBeFalsy();
    expect(original.appearance).toBeUndefined();
    expect(baseAppearance(original)).toEqual(baseAppearance(contact));
    expect(getMemberFavorites(toggleMemberFavorite(removed, contact.id).contacts)[0].appearance).toBeUndefined();
    expect(getMemberFavorites(setMemberAppearance(restored, contact.id, {}).contacts)[0].appearance).toBeUndefined();
  });

  it("conserva le stelle delle vecchie scuole e permette aggiunte solo sotto le 50", () => {
    const { state, contact } = member(["form-1"]);
    state.contacts = Array.from({ length: 52 }, (_, i) => ({
      ...contact, id: String(i), email: `greta${i}@esempio.it`, favorite: i < 51,
    }));
    state.school.activeMembers = state.contacts.length;
    const restored = importGame(exportGame(state))!;
    expect(getMemberFavorites(restored.contacts)).toHaveLength(51);
    const add = { type: "TOGGLE_MEMBER_FAVORITE", contactId: "51" } as const;
    expect(gameReducer(restored, add)).toBe(restored);
    const full = toggleMemberFavorite(restored, "0");
    expect(gameReducer(full, add)).toBe(full);
    const available = toggleMemberFavorite(full, "1");
    const added = gameReducer(available, add);
    expect(getMemberFavorites(added.contacts)).toHaveLength(50);
    expect(added.contacts.find(c => c.id === "51")?.favorite).toBe(true);
    expect(toggleMemberFavorite(added, "1")).toBe(added);
  });

  it("protegge sesso, divisa e lama anche quando l'azione arriva fuori dall'editor", () => {
    const { state, contact } = member(["form-1", "form-2"]);
    const id = contact.id;
    expect(setMemberAppearance(state, id, { hair: "curl" })).toBe(state);
    expect(setMemberAppearance(state, id, { blade: "#ff52cc" })).toBe(state);
    expect(setMemberAppearance(state, id, { tunic: "#32b87c" })).toBe(state);
    expect(setMemberAppearance(state, id, { hair: "bun" })).toBe(state);
    expect(setMemberAppearance(state, id, { hair: "long" })).not.toBe(state);
    expect(validAppearance(contact, JSON.parse('{"gender":"male"}'))).toBe(false);
    expect(setMemberAppearance(state, id, { blade: "#ffd166" })).toBe(state);
    expect(validAppearance(contact, { blade: "url(#custom)" })).toBe(false);
    expect(validAppearance(contact, { hair: "bob" })).toBe(true);
    expect(validAppearance({ ...contact, rarity: "legendary" }, { blade: "#ffd166" })).toBe(true);
  });

  it("ricostruisce le vecchie schede e assegna i preset per identità anche in una nuova scuola", () => {
    expect(baseAppearance({ id: "andrea", specialProfileId: "andrea-simonazzi" })).toEqual({ gender: "male", hair: "topknot" });
    expect(baseAppearance({ id: "marco", specialProfileId: "marco-gabriele-fedozzi" })).toEqual({ gender: "male", hair: "lowTail" });
    expect(baseAppearance({ id: "niccolo", specialProfileId: "niccolo-efrati" })).toEqual({ gender: "male", hair: "short" });
    expect(baseAppearance({ id: "palena", secretLegendaryId: "marco-palena" })).toEqual({ gender: "male", hair: "short" });
    expect(baseAppearance({ id: "elisa", secretLegendaryId: "elisa-brondolo" })).toEqual({ gender: "female", hair: "lowBun" });
    expect(baseAppearance({ id: "ruggero", secretLegendaryId: "ruggero-pini" })).toEqual({ gender: "male", hair: "short" });
    expect(baseAppearance({ id: "pietro", secretLegendaryId: "pietro-scarica" })).toEqual({ gender: "male", hair: "spike" });
    expect(baseAppearance({ id: "sara", secretLegendaryId: "sara-magnifico" })).toEqual({ gender: "female", hair: "bob" });
    expect(baseAppearance({ id: "daniele", secretLegendaryId: "daniele-panizza" })).toEqual({ gender: "male", hair: "shortCurls" });
    expect(baseAppearance({ id: "maggi", secretLegendaryId: "daniele-maggi" })).toEqual({ gender: "male", hair: "ringlets" });
    expect(baseAppearance({ id: "enrico", secretLegendaryId: "enrico-giovanetti" })).toEqual({ gender: "male", hair: "shortHawk" });
    expect(baseAppearance({ id: "francesco", secretLegendaryId: "francesco-d-addosio" })).toEqual({ gender: "male", hair: "shortHawk" });
    expect(baseAppearance({ id: "jacopo", secretLegendaryId: "jacopo-viola" })).toEqual({ gender: "male", hair: "part" });
    expect(baseAppearance({ id: "pierluigi", secretLegendaryId: "pierluigi-chimienti" })).toEqual({ gender: "male", hair: "shortHawk" });
    expect(baseAppearance({ id: "marcello", secretLegendaryId: "marcello-lovo" })).toEqual({ gender: "male", hair: "ringlets" });
    expect(baseAppearance({ id: "simone", secretLegendaryId: "simone-pedrazzi" })).toEqual({ gender: "male", hair: "crew" });
    expect(baseAppearance({ id: "debora", secretLegendaryId: "debora-girelli" })).toEqual({ gender: "female", hair: "ribbonPony" });
    expect(baseAppearance({ id: "pini", secretLegendaryId: "andrea-pini" })).toEqual({ gender: "male", hair: "crew" });
    expect(baseAppearance({ id: "antonio", secretLegendaryId: "antonio-rocchitelli" })).toEqual({ gender: "male", hair: "ringlets" });
    expect(baseAppearance({ id: "paolo", secretLegendaryId: "paolo-scalzulli" })).toEqual({ gender: "male", hair: "wave" });
    expect(baseAppearance({ id: "carlos", secretLegendaryId: "carlos-jimenez-moyano" })).toEqual({ gender: "male", hair: "spike" });
    expect(baseAppearance({ id: "lorenzo", secretLegendaryId: "lorenzo-ferrario" })).toEqual({ gender: "male", hair: "layeredMane" });
    const ids = [...SPECIAL_COLLABORATORS.map(person => person.id), ...SECRET_LEGENDARY_IDS];
    for (const specialProfileId of ids) {
      expect(baseAppearance({ id: "nuova-scuola", specialProfileId })).toEqual(LEGENDARY_LOOKS[specialProfileId]);
    }
    const legacy = { id: "maria-1", firstName: "Maria" };
    expect(baseAppearance(legacy)).toEqual(baseAppearance({ ...legacy, gender: "female" }));
  });
});

describe("Shop estetico", () => {
  it("applica il listino per categoria e le stesse fasce per i tagli uomo e donna", () => {
    expect(Object.keys(HAIR.female)).toHaveLength(Object.keys(HAIR.male).length);
    const prices = (category: string) => APPEARANCE_SHOP.filter(item => item.category === category).map(item => item.price);
    expect(prices("male")).toEqual([50, 50, 100, 100, 150, 150, 300, 300, 500, 500, 1_000, 1_000, 2_500, 2_500]);
    expect(prices("female")).toEqual(prices("male"));
    expect(prices("tunic")).toEqual([500, 500, 500, 1_000, 2_500, 5_000, 5_000]);
    for (const blade of APPEARANCE_SHOP.filter(item => item.field === "blade")) {
      const special = blade.id === "blade:black" || blade.id === "blade:rainbow";
      expect(blade.price).toBe(special ? 25_000 : blade.id === "blade:white" ? 1_000 : 500);
    }
  });

  it("offre due tagli iniziali per sesso e vende tutti gli altri una volta sola", () => {
    expect(Object.keys(STARTING_HAIR.male)).toEqual(["crew", "spike"]);
    expect(STARTING_HAIR.female).toEqual({ ponytail: "Wolf cut", long: "Lunghi" });
    for (const gender of ["male", "female"] as const) {
      const paid = APPEARANCE_SHOP.filter(item => item.category === gender).map(item => item.value);
      expect(paid).toEqual(Object.keys(HAIR[gender]).filter(hair => !Object.hasOwn(STARTING_HAIR[gender], hair)));
    }
    const { state } = member(["form-1"]);
    state.appearancePurchases = ["hair:long", "hair:pixie"];
    const previous = importGame(exportGame(state))!;
    expect(previous.appearancePurchases).toEqual(state.appearancePurchases);
    expect(buyAppearance(previous, "hair:long")).toBe(previous);
  });

  it.each([
    ["ponytail", "Wolf cut", 0],
    ["braid", "Doppie code", 300],
    ["lowBun", "Hime cut", 500],
    ["sideTail", "Coda a bolle", 500],
    ["doubleBun", "Onde rétro", 1_000],
    ["crownBraid", "Bixie", 2_500],
  ] as const)("aggiorna il taglio femminile %s senza perdere personalizzazioni o acquisti", (hair, name, price) => {
    const { state, contact } = member(["form-1"]);
    const id = `hair:${hair}`;
    state.school.euros = 5_000;
    contact.appearance = { hair };
    state.appearancePurchases = price ? [id] : [];
    const restored = importGame(exportGame(state))!;
    expect(getMemberFavorites(restored.contacts)[0].appearance).toEqual({ hair });
    expect(HAIR.female[hair]).toBe(name);
    expect(APPEARANCE_SHOP.find(item => item.id === id)?.price ?? 0).toBe(price);
    expect(buyAppearance(restored, id)).toBe(restored);
  });

  it.each([
    ["curl", "Ricci ribelli"],
    ["hawk", "Cresta"],
    ["mane", "Chioma liscia"],
  ] as const)("conserva acquisto e taglio dei preferiti nei salvataggi con hair:%s", (hair, name) => {
    const { state, contact } = member(["form-1"]);
    state.contacts = [{ ...contact, firstName: "Luca", gender: "male", appearance: { hair } }];
    state.appearancePurchases = [`hair:${hair}`];
    state.school.euros = 10_000;
    const restored = importGame(exportGame(state))!;
    expect(getMemberFavorites(restored.contacts)[0].appearance).toEqual({ hair });
    expect(APPEARANCE_SHOP.find(item => item.id === `hair:${hair}`)?.name).toBe(name);
    expect(buyAppearance(restored, `hair:${hair}`)).toBe(restored);
    for (const cut of ["shortCurls", "afro", "ringlets", "shortHawk", "layeredMane", "windsweptMane"] as const) {
      expect(setMemberAppearance(restored, contact.id, { hair: cut })).toBe(restored);
      const bought = buyAppearance(restored, `hair:${cut}`);
      const updated = setMemberAppearance(bought, contact.id, { hair: cut });
      expect(getMemberFavorites(updated.contacts)[0].appearance).toEqual({ hair: cut });
    }
  });

  it("rende disponibile ogni acquisto a una parte degli allievi, senza rimescolare gli altri", () => {
    const ids = APPEARANCE_SHOP.map(item => item.id);
    for (const gender of ["male", "female"] as const) {
      const pupils = Array.from({ length: 240 }, (_, i) => ({ id: `pupil-${i}`, gender }));
      const initial = pupils.map(p => baseAppearance(p).hair);
      expect(new Set(initial)).toEqual(new Set(Object.keys(STARTING_HAIR[gender])));
      const all = pupils.map(p => baseAppearance(p, ids).hair);
      expect(new Set(all)).toEqual(new Set(Object.keys(HAIR[gender])));
      expect(pupils.map(p => baseAppearance(p, [...ids].reverse()).hair)).toEqual(all);
      for (const item of APPEARANCE_SHOP) {
        const after = pupils.map(p => baseAppearance(p, [item.id]).hair);
        if (item.category === gender) {
          expect(after).toContain(item.value);
          expect(after.every((hair, i) => hair === initial[i] || hair === item.value)).toBe(true);
        } else expect(after).toEqual(initial);
      }
    }
    for (const [special, preset] of Object.entries(LEGENDARY_LOOKS)) {
      expect(baseAppearance({ id: "legend", specialProfileId: special as keyof typeof LEGENDARY_LOOKS }, ids)).toEqual(preset);
    }
  });

  it("addebita una sola volta il prezzo di catalogo", () => {
    const { state } = member(["course-y"]);
    state.school.euros = 500;
    expect(new Set(APPEARANCE_SHOP.map(item => item.id)).size).toBe(APPEARANCE_SHOP.length);
    expect(buyAppearance(state, "tunic:black")).toBe(state);
    expect(buyAppearance(state, "tunic:free")).toBe(state);
    const bought = gameReducer(state, { type: "BUY_APPEARANCE", itemId: "tunic:yellow", now: state.lastSavedAt });
    expect(bought.school.euros).toBe(0);
    expect(bought.appearancePurchases).toEqual(["tunic:yellow"]);
    const restored = importGame(exportGame(bought))!;
    restored.school.euros = 1_000;
    expect(buyAppearance(restored, "tunic:yellow")).toBe(restored);
    for (const ids of [["unknown"], ["blade:black", "blade:black"]]) {
      expect(importGame(exportGame({ ...state, appearancePurchases: ids }))).toBeNull();
    }
  });

  it.each([[5, 25_000], [6, 12_500], [7, 25_000], [18, 12_500], [19, 25_000]])(
    "al mese %i addebita %i € per l'Arcobaleno e lascia la Nera a prezzo pieno", (month, price) => {
      const { state } = member(["course-y"]);
      state.school.currentMonth = month;
      state.school.euros = price - 1;
      expect(buyAppearance(state, "blade:rainbow")).toBe(state);
      state.school.euros = price;
      const bought = buyAppearance(state, "blade:rainbow");
      expect(bought.appearancePurchases).toEqual(["blade:rainbow"]);
      expect(bought.school.euros).toBe(0);
      expect(bought.school.fundsHistory?.at(-1)).toMatchObject({ month, amount: -price, label: "Lama · Arcobaleno" });
      state.school.euros = 25_000;
      expect(buyAppearance(state, "blade:black").school.euros).toBe(0);
    },
  );

  it.each([
    ["orange", "Arancione"], ["turquoise", "Turchese"], ["magenta", "Magenta"], ["lime", "Lime"], ["rainbow", "Arcobaleno"],
  ])("conserva la lama %s solo dopo l'acquisto e il Corso Y", (id, name) => {
    const item = APPEARANCE_SHOP.find(entry => entry.id === `blade:${id}`)!;
    expect(item.name).toBe(name);
    const { state, contact } = member(["form-1", "course-y"]);
    state.school.euros = item.price;
    const look = { blade: item.value };
    expect(setMemberAppearance(state, contact.id, look)).toBe(state);
    const bought = buyAppearance(state, item.id);
    const novice = { ...bought, contacts: [{ ...contact, forms: [] }] };
    expect(setMemberAppearance(novice, contact.id, look)).toBe(novice);
    const saved = importGame(exportGame(setMemberAppearance(bought, contact.id, look)))!;
    expect(saved.appearancePurchases).toEqual([item.id]);
    expect(getMemberFavorites(saved.contacts)[0].appearance).toEqual(look);
  });

  it("addebita le sei else una sola volta e conserva la scelta separatamente dalla lama", () => {
    const { state, contact } = member(["form-1", "course-y"]);
    const hilts = APPEARANCE_SHOP.filter(item => item.field === "hilt");
    expect(hilts.map(item => [item.value, item.price])).toEqual([
      ["cobalt-nebula", 10_000], ["blood-moon", 10_000], ["dark-matter", 15_000],
      ["lanterna", 25_000], ["abisso", 25_000], ["meridiana", 25_000],
    ]);
    state.school.euros = 110_000;
    const look = { hilt: "abisso" } as const;
    expect(setMemberAppearance(state, contact.id, look)).toBe(state);
    expect(validAppearance(contact, JSON.parse('{"hilt":"constructor"}'))).toBe(false);
    const bought = hilts.reduce((current, item) => {
      const next = buyAppearance(current, item.id);
      expect(next.school.euros).toBe(current.school.euros - item.price);
      expect(buyAppearance(next, item.id)).toBe(next);
      return next;
    }, state);
    const novice = { ...bought, contacts: [{ ...contact, forms: [] }] };
    expect(setMemberAppearance(novice, contact.id, look)).toBe(novice);
    const saved = importGame(exportGame(setMemberAppearance(bought, contact.id, look)))!;
    expect(saved.appearancePurchases).toEqual(hilts.map(item => item.id));
    expect(getMemberFavorites(saved.contacts)[0].appearance).toEqual(look);
    const reset = setMemberAppearance(saved, contact.id, {});
    expect(getMemberFavorites(reset.contacts)[0].appearance).toBeUndefined();
    expect(reset.appearancePurchases).toEqual(saved.appearancePurchases);
  });

  it("condivide gli acquisti tra i preferiti e mantiene i vincoli di sesso e Corso Y", () => {
    const { state, contact } = member(["form-1", "course-y"]);
    state.school.euros = 50_000;
    state.contacts.push({ ...contact, id: "student", forms: ["form-1"] }, { ...contact, id: "other" });
    const look = { hair: "doubleBun", tunic: "#8e2346", blade: BLACK_BLADE } as const;
    expect(setMemberAppearance(state, contact.id, { blade: BLACK_BLADE })).toBe(state);
    expect(setMemberAppearance(state, contact.id, { tunic: "#8e2346" })).toBe(state);
    expect(setMemberAppearance(state, contact.id, { hair: "doubleBun" })).toBe(state);
    const bought = ["hair:doubleBun", "hair:topknot", "tunic:burgundy", "blade:black"].reduce(buyAppearance, state);
    expect(setMemberAppearance(bought, "student", look)).toBe(bought);
    expect(setMemberAppearance(bought, "student", { hair: "topknot" })).toBe(bought);
    expect(setMemberAppearance(bought, "student", { hair: "doubleBun" })).not.toBe(bought);
    const first = setMemberAppearance(bought, contact.id, look);
    const second = setMemberAppearance(toggleMemberFavorite(first, contact.id), "other", look);
    expect(second.contacts.find(c => c.id === "other")?.appearance).toEqual(look);
    expect(second.appearancePurchases).toEqual(bought.appearancePurchases);
  });

  it("mantiene gli articoli in una nuova scuola", () => {
    const state = createInitialState(1000, "Preside", false);
    state.school.euros = 500;
    state.tournaments.academyTitlesCurrentSchool = 1;
    const next = foundSchool(buyAppearance(state, "hair:topknot"), { name: "Ordine", city: "Genova" }, 2000);
    expect(next.network.schoolCount).toBe(1);
    expect(importGame(exportGame(next))?.appearancePurchases).toEqual(["hair:topknot"]);
  });

  it("conserva un colore già salvato senza regalarlo agli altri iscritti", () => {
    const { state, contact } = member(["course-y"]);
    state.contacts.push({ ...contact, id: "other", email: "other@example.it" });
    state.school.activeMembers++;
    contact.appearance = { blade: "#ff52cc" };
    const loaded = importGame(exportGame(state))!;
    const updated = setMemberAppearance(loaded, contact.id, { blade: "#ff52cc", hair: "long" });
    expect(updated).not.toBe(loaded);
    expect(setMemberAppearance(updated, "other", { blade: "#ff52cc" })).toBe(updated);
  });
});
