import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createInitialState } from "../../game/engine";
import { shopSetup } from "./gadget/shopModel";
import { TUNICS } from "./athleteUniform";
import { SectorScene } from "./SectorScene";
import { createSectorStaff, sectorStaff } from "./sectorStaff";

describe("Personale della Scuola", () => {
  it("varia le persone e le sottotuniche al caricamento senza cambiare le Forme", () => {
    const first = createSectorStaff(() => 0);
    const second = createSectorStaff(() => 0.99);
    for (const { editor, host, helper, technician, seller, demo } of [first, second]) {
      const staff = [editor, host, helper, technician, seller];
      expect(new Set(staff.map((person) => person.uniform))).toEqual(new Set(TUNICS));
      expect(staff.map((person) => person.form)).toEqual([2, 2, 3, 4, 3]);
      expect(new Set(staff.map((person) => person.gender))).toEqual(new Set(["male", "female"]));
      expect(demo.map((person) => person.form)).toEqual([3, 5]);
      expect(demo[0].uniform).not.toBe(demo[1].uniform);
    }
    expect(first.seller.gender).not.toBe(second.seller.gender);
    expect(first.seller.uniform).not.toBe(second.seller.uniform);
  });

  it("conserva il personale riaprendo Scuola e collega i Social alla dimostrazione di Eventi", () => {
    const writing = (social: boolean) => <SectorScene role="writing" idle social={social} />;
    const { container, rerender } = render(writing(false));
    const check = (selector: string, person: typeof sectorStaff.demo[number]) => {
      const figure = container.querySelector(selector);
      expect(figure).toHaveAttribute("data-gender", person.gender);
      expect(figure?.querySelector(`[data-uniform="academic"] [fill="${person.uniform}"]`)).toBeTruthy();
    };
    check(".athlete-at-desk", sectorStaff.editor);
    rerender(<SectorScene role="gadget" idle shop={shopSetup(createInitialState(1000), false)} />);
    check(".athlete-at-desk", sectorStaff.seller);
    rerender(<SectorScene role="events" idle upgrades={{ "demo-set": 1 }} />);
    check("#pa-host .athlete-figure", sectorStaff.host);
    check("#pa-helper .athlete-figure", sectorStaff.helper);
    check("#pa-duel .gym-fighter .athlete-figure", sectorStaff.demo[0]);
    rerender(writing(true));
    check(".athlete-at-desk", sectorStaff.editor);
    check("#rd-bout-art .gym-fighter .athlete-figure", sectorStaff.demo[0]);
  });
});
