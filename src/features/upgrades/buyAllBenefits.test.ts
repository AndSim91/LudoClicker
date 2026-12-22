import { describe, expect, it } from "vitest";
import { createInitialUpgradeLevels, isPermanentUpgrade, UPGRADE_DEFINITIONS } from "../../content/upgrades";
import { getBuyAllBenefits } from "./buyAllBenefits";

describe("Compra tutto benefits", () => {
  const initial = createInitialUpgradeLevels();

  it("combines levels and different sources of the same bonus, excluding what was already owned", () => {
    const before = { ...initial, "comfortable-keyboard": 2, "prepared-presentation": 1 };
    const after = { ...before, "comfortable-keyboard": 4, "quick-phrases": 1, "qr-cards": 2 };
    expect(getBuyAllBenefits(before, after, 0)).toEqual([
      { label: "Caratteri per tasto", value: "+0,8" },
      { label: "Contatti per evento", value: "+8%" },
    ]);
  });

  it("mostra l'esperienza del Tutoraggio e la produttività per ogni altra Leggenda", () => {
    const after = { ...initial, "collaborator-shifts": 3, "operational-priorities": 1 };
    expect(getBuyAllBenefits(initial, after, 0)).toEqual([
      { label: "Esperienza con un collega di grado superiore", value: "+60%" },
      { label: "Produttività per collega di grado Leggenda", value: "+2% (max +20%)" },
    ]);
  });

  it("shows secondary effects at their real rates and reductions with a minus sign", () => {
    const before = { ...initial, "winning-advertising": 3 };
    const after = { ...before, "winning-advertising": 4, "all-fixed": 1 };
    expect(getBuyAllBenefits(before, after, 0)).toEqual([
      { label: "Creatività delle email", value: "+1 punto" },
      { label: "Probabilità di un follower per post", value: "80% → 90%" },
      { label: "Usura delle spade", value: "−4%" },
    ]);
  });

  it("combines speed and the additional funds bonus with other unlocks", () => {
    const before = { ...initial, "time-is-money": 2, "promiscuous-instructor": 5, "instructor-versatility": 4 };
    const after = { ...initial, "time-is-money": 4, "promiscuous-instructor": 6, "instructor-versatility": 5 };
    expect(getBuyAllBenefits(before, after, 5)).toEqual([
      { label: "Velocità di gioco", value: "fino a ×5" },
      { label: "Fondi guadagnati", value: "+10%" },
      { label: "Rami dopo il Corso Y", value: "Tutti" },
      { label: "Corsi annui per persona", value: "+1" },
    ]);
  });

  it("describes every buyable level without using its title as the benefit", () => {
    for (const definition of UPGRADE_DEFINITIONS) {
      if (definition.hidden || definition.optional || (definition.category === "secrets" && !isPermanentUpgrade(definition.id))) continue;
      for (let level = 1; level <= definition.maxLevel; level++) {
        const before = { ...initial, [definition.id]: level - 1 };
        const after = { ...initial, [definition.id]: level };
        const rows = getBuyAllBenefits(before, after, 5);
        expect(rows.length, `${definition.id} level ${level}`).toBeGreaterThan(0);
        for (const row of rows) {
          expect(row.label).not.toBe(definition.title);
          expect(row.value).toBeTruthy();
        }
      }
    }
  });
});
