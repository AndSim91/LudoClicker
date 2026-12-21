import { expect, it } from "vitest";
import { vedettaPose } from "./pose";
import { cycle } from "./route";

it("raccoglie la medaglia, la porta via e torna al punto di partenza", () => {
  const start = vedettaPose(0);
  expect(start.medal.layer).toBe("ground");
  const sitting = vedettaPose(6.4);
  expect(sitting.medal.layer).toBe("paws");
  expect(sitting.hold).toBe(1);
  const jump = vedettaPose(10.6);
  expect(jump.air).toBeGreaterThan(.9);
  expect(jump.medal.layer).toBe("mouth");
  const drop = vedettaPose(16);
  expect(drop.x).toBeLessThan(start.x);
  expect(drop.medal.layer).toBe("ground");
  const end = vedettaPose(cycle - .001);
  expect(end.x).toBeCloseTo(start.x);
  expect(end.y).toBeCloseTo(start.y, 1);
  expect(end.medal.x).toBeCloseTo(start.medal.x);
  expect(vedettaPose(cycle).paws).toEqual(start.paws);
});
