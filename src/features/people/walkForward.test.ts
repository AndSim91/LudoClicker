import { describe, expect, it } from "vitest";
import { POSES } from "./athletePoses";

const track = (d: number) => ({ x: 219 + 61 * d, y: 428 + 68 * d, size: 2.72 + 1.59 * d });

describe("Passo verso la camera", () => {
  it.each([-1, 1] as const)("tiene fermo il piede di appoggio con partenza %i", (lead) => {
    for (let step = 0; step < 5; step++) {
      const planted = step % 2 ? lead : -lead;
      const at = track(step / 4);
      for (let i = 0; i < 21; i++) {
        const pose = POSES.walkForward((step + i / 20) / 5, track, 4, lead);
        const foot = pose.feet(planted);
        expect(foot.lift).toBeCloseTo(0);
        const x = pose.x + (planted * 9.6 + foot.shift) * pose.size;
        expect(x).toBeCloseTo(at.x + planted * (step === 4 ? 9.6 : 5.25) * at.size);
        expect(pose.y + foot.depth * pose.size).toBeCloseTo(at.y);
      }
    }
  });

  it("quando termina il passo il peso è distribuito e la posa è frontale", () => {
    const pose = POSES.walkForward(1, track);
    expect(pose.shape.frontal).toBe(true);
    for (const side of [-1, 1]) {
      expect(pose.feet(side).lift).toBeCloseTo(0);
      expect(pose.feet(side).depth).toBeCloseTo(0);
      expect(pose.feet(side).shift).toBeCloseTo(0);
    }
  });
});
