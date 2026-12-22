import { describe, expect, it } from "vitest";
import { FORM_BRANCHES } from "../../../content/forms";
import { boutProfiles } from "../../arena/boutGeometry";
import { changeForms, PRACTICE, techniques, weaponForms, type Lineup } from "./duelFighter";
import { planDuel } from "./duelPlan";

const lineup: Lineup = {
  a: { ...PRACTICE.a, sequence: ["Fendente alla testa · F1", "Mano Fantasma · F4", "Taglio alla gamba"] },
  b: { ...PRACTICE.b, sequence: ["Disarmo"] },
};

describe("Arena di prova della LudoWiki", () => {
  it("offre i nuovi tagli solo in Forma 1 e li mantiene in Forma 1 anche nel repertorio misto", () => {
    const first = techniques(["form-1"]).map(option => option.label);
    expect(first).toEqual(["Diagonale", "Laterale", "Montante", "Laterale inverso", "Disarmo",
      "Fendente alla testa · F1", "Settima · F1", "Ottava · F1"]);
    const other = techniques(["form-4-long"]).map(option => option.label);
    expect(other).toContain("Taglio alla gamba");
    expect(other).not.toContain("Montante");
    const a = { ...PRACTICE.a, sequence: ["Montante", "Taglio alla gamba", "Laterale inverso"] };
    const { beats } = planDuel({ ...lineup, a }, "misto", "a");
    const captions = beats.filter(beat => beat.view.action?.kind === "finish").map(beat => beat.caption);
    expect([...new Set(captions)]).toEqual(["Viola · Montante · F1", "Viola · Taglio alla gamba · F4", "Viola · Laterale inverso · F1"]);
  });

  it("distingue il rin dal disarmo classico anche con entrambe le Forme portate", () => {
    const a = { ...PRACTICE.a, sequence: ["Disarmo · F1", "Disarmo"] };
    const { beats } = planDuel({ ...lineup, a }, "disarmi", "a");
    const drops = beats.filter((beat, i) => beat.view.dropped && !beats[i - 1].view.dropped);
    expect(drops.map(beat => [beat.caption, beat.view.dropped?.down])).toEqual([
      ["Viola · Disarmo · F1", true], ["Viola · Disarmo · F4", false],
    ]);
    expect(beats.at(-1)?.score).toEqual({ a: 2, b: 0 });
    const novice = changeForms(a, "Spada Lunga", ["form-1"]);
    expect(novice.sequence[0]).toBe("Disarmo");
    expect(changeForms(novice, "Spada Lunga", a.forms).sequence[0]).toBe("Disarmo · F1");
  });

  it("filtra le tecniche per arma e Forma senza perdere le scelte ancora valide", () => {
    const next = changeForms(lineup.a, "Spada Lunga", ["form-4-long"]);
    expect(next.sequence).toEqual(["", "Mano Fantasma · F4", "Taglio alla gamba"]);
    const staff = changeForms(next, "Staffa", next.forms);
    expect(staff.forms).toEqual(["form-4-staff"]);
    expect(staff.sequence).toEqual(["", "", "Taglio alla gamba"]);
    expect(techniques(staff.forms).map(choice => choice.label)).toContain("Schivata in Copertura · F4");
    for (const weapon of FORM_BRANCHES) {
      const choices = techniques(weaponForms(weapon)).map(choice => choice.label);
      expect(new Set(choices).size).toBe(choices.length);
      expect(choices.filter(name => name.startsWith("Fendente alla testa"))).toHaveLength(weapon === "Spada Lunga" ? 3 : 0);
    }
  });

  it("esegue in ordine i colpi scelti anche se la Forma del fendente non è la più alta", () => {
    const { beats, profiles } = planDuel(lineup, "prova", "a");
    const cuts = beats.filter(beat => beat.view.action?.kind === "finish" && beat.t === beat.moveAt);
    expect([...new Set(cuts.map(beat => beat.caption))]).toEqual([
      "Viola · Fendente alla testa · F1", "Viola · Mano Fantasma · F4",
      "Viola · Taglio alla gamba · F4",
    ]);
    expect(boutProfiles(profiles, cuts[0].view.action)[0].form).toBe(1);
    expect(beats.at(-1)?.score).toEqual({ a: 3, b: 0 });
    const drop = planDuel(lineup, "prova", "b").beats;
    expect(drop.some(beat => beat.view.dropped?.side === "a")).toBe(true);
    expect(drop.at(-1)?.view.dropped).toBeUndefined();
    expect(drop.at(-1)?.score).toEqual({ a: 0, b: 1 });
  });

  it("mostra entrambi gli atleti e ripete esattamente il duello fino al terzo punto", () => {
    const match = planDuel(lineup, "replica");
    const { beats, winner } = match;
    expect(beats.every(({ t }, i) => !i || t >= beats[i - 1].t)).toBe(true);
    expect(beats.some(({ score }) => score.a === 1 && score.b === 1)).toBe(true);
    expect(beats.at(-1)?.score[winner]).toBe(3);
    expect(beats.at(-1)?.view.poses[winner].body).toMatch(/^win-/);
    expect(planDuel(lineup, "replica")).toEqual(match);
  });
});
