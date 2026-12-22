import { describe, expect, it } from "vitest";
import { LIGHT_LENGTH } from "./athleteEquipment";
import { NOVICE } from "./athleteMotion";
import { POSES } from "./athletePoses";
import { HEAD_CUT } from "./headCut";

describe("Guardie di spada lunga a una mano", () => {
  it.each([1, -1] as const)("conserva presa e diagonale della derivata in Forma 4, verso %s", facing => {
    const { hand, tip } = POSES.derivedGuard();
    const stance = POSES.stance(25, facing, "guard", { form: 4 });
    expect(stance.blade).toEqual([25 + facing * hand[0], hand[1], 25 + facing * tip[0], tip[1]]);
    expect(stance.arms).toHaveLength(1);
    expect(stance.joined).toBe(false);
  });

  it.each([1, -1] as const)("in Forma 5 abbassa solo la lama della guardia normale, verso %s", facing => {
    const normal = POSES.stance(25, facing, "guard", { form: 1 });
    const stance = POSES.stance(25, facing, "guard", { form: 5 });
    const [x, y, tx, ty] = stance.blade;
    expect([x, y]).toEqual(normal.blade.slice(0, 2));
    expect(Math.atan2(y - ty, (tx - x) * facing) * 180 / Math.PI).toBeCloseTo(8);
    expect(Math.hypot(tx - x, ty - y)).toBeCloseTo(LIGHT_LENGTH.long);
    expect(stance.arms).toHaveLength(1);
    expect(stance.joined).toBe(false);
  });

  it("parte e rientra alla guancia nel rin senza chiudere il gomito sulla spalla", () => {
    const stance = POSES.stance(0, 1, "guard", { form: 4 });
    const { ms } = HEAD_CUT[4];
    for (const t of [0, ms]) {
      const pose = POSES.headCut(4, t);
      [...pose.hand, ...pose.tip].forEach((value, i) => expect(value).toBeCloseTo(stance.blade[i]));
    }
    let shortest = Infinity;
    for (let t = 0; t <= ms; t += 10) {
      const [shoulder, elbow, wrist] = POSES.headCut(4, t).shape.arms[0];
      for (const point of [shoulder, wrist!]) {
        shortest = Math.min(shortest, Math.hypot(elbow[0] - point[0], elbow[1] - point[1]));
      }
    }
    expect(shortest).toBeGreaterThan(6);
  });

  it("la Forma 6 riprende la linea della Forma 1 a una mano anche ai due estremi del rin", () => {
    const normal = POSES.stance(0, 1, "guard", { form: 1 });
    const single = POSES.stance(0, 1, "guard", { form: 6 });
    expect(single.blade).toEqual(normal.blade);
    expect(single.joined).toBe(false);
    expect(single.arms).toHaveLength(1);
    const [x, y, tx, ty] = single.blade;
    for (const t of [0, HEAD_CUT[6].ms]) {
      const { shape, hand, angle } = POSES.headCut(6, t);
      expect(shape.joined).toBe(false);
      expect(hand).toEqual([x, y]);
      expect(angle % 360).toBeCloseTo(Math.atan2(tx - x, y - ty) * 180 / Math.PI);
      expect(shape.arms[0][1][1]).toBeCloseTo(single.arms[0][1][1]);
    }
    expect(POSES.stance(0, 1, "attack", { form: 6 }).joined).toBe(true);
  });

  it.each([4, 5, 6] as const)("riprende la stessa guardia dopo ogni colpo solo con la lunga in Forma %s", form => {
    const profile = { ...NOVICE, form };
    for (const count of [0, 1, 2]) expect(POSES.readyGuard(profile, count).single).toBe(true);
    for (const branch of ["Staffa", "Doppia spada corta"] as const) {
      expect(POSES.readyGuard({ ...profile, branch }).single).toBeFalsy();
    }
    expect(POSES.stance(0, 1, "guard", { form, special: "staff" }).joined).toBe(true);
  });
});
