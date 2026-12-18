import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { boutFrame } from "../../arena/boutFrame";
import { HILT_FRONT, LIGHT_LENGTH, specialty } from "../../people/athleteEquipment";
import { CELESTIAL_CREAM, TUNICS } from "../../people/athleteUniform";
import { POSES } from "../../people/athletePoses";
import { CelestialArena } from "./CelestialArena";
import { atTime, center, left, right } from "./sequence";

describe("Arena Celeste", () => {
  it("riserva la sottotunica panna ai sei duellanti e accende anche le due estremità del bastone", () => {
    const { container } = render(<CelestialArena durationMs={5000} hidden={false} />);
    expect(TUNICS).not.toContain(CELESTIAL_CREAM);
    expect(container.querySelectorAll(".athlete-figure")).toHaveLength(6);
    expect(container.querySelectorAll(`.athlete-figure [fill="${CELESTIAL_CREAM}"]`).length).toBeGreaterThanOrEqual(6);
    expect(container.querySelectorAll(".sport-light.is-long")).toHaveLength(4);
    expect(container.querySelectorAll(".sport-light.is-staff .sport-glow")).toHaveLength(2);
    expect(container.querySelectorAll(".sport-light.is-dual")).toHaveLength(2);
    expect(container.querySelectorAll('.sport-glow path:nth-child(2)[stroke="#ffffff"]')).toHaveLength(8);
  });

  it("segue l'incrocio delle due lame bianche anche prima della battuta e lo tiene nel finale", () => {
    for (const duel of [center, left, right]) {
      for (const { strike } of duel.beats) {
        if (!strike) continue;
        const { pair, impact } = atTime(duel, (strike - 25) / 1000);
        const { steps, tips, hands } = boutFrame(pair.stage, pair.profiles, pair.view, pair.progress);
        expect(impact?.live).toBe(true);
        for (const [i, side] of (["a", "b"] as const).entries()) {
          const [hx, hy] = hands![side]!;
          const { x, y } = tips[side]!;
          const k = (impact!.y - hy) / (y - hy);
          const weapon = specialty(duel.profiles[i].branch) ?? "long";
          expect(k * LIGHT_LENGTH[weapon]).toBeGreaterThan(HILT_FRONT[weapon]);
          expect(k).toBeLessThan(1);
          expect(hx + steps[i] + k * (x - hx)).toBeCloseTo(impact!.x);
        }
      }
    }
    expect(atTime(center, .9).impact).toBeUndefined();
    expect(atTime(center, 3.15).impact).toBeUndefined();
    expect(atTime(center, 5).impact).toMatchObject({ live: true, last: true, y: 95 });
  });

  it("alterna le doppie e inverte il bastone durante i recuperi", () => {
    const hands = [2.145, 3.325].map(t => POSES.readyGuard(right.profiles[1], atTime(right, t).pair.view.attacks.b).alternate);
    expect(hands).toEqual([false, true]);
    expect(atTime(left, .8).pair.view.turns).toBe(0);
    expect(atTime(left, 1.975).pair.view.turns).toBe(1);
    expect(atTime(left, 3.13).pair.view.turns).toBe(2);
  });
});
