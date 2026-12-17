import { describe, expect, it } from "vitest";
import { cameraAt, INTRO_MS } from "./firstDayCamera";
import { monitorPlane, screenHeight } from "./roomLayout";

describe("Il primo giorno in palestra", () => {
  it.each([[1440, 810], [390, 844], [1920, 800], [320, 568]])(
    "allinea nome e tutorial al centro del portatile senza salti a %i × %i", (width, height) => {
      const screen = monitorPlane(width, height);
      for (const t of [0, INTRO_MS / 1000]) {
        const { project } = cameraAt(t, width, height);
        const [cx, cy, scale] = project(0, screenHeight, 0);
        expect(cx).toBeCloseTo(width / 2);
        expect(cy).toBeCloseTo(height / 2);
        expect(scale * screen.right[0]).toBeCloseTo(1);
        expect(scale * screen.down[1]).toBeCloseTo(-1);
        expect(screen.width).toBeGreaterThanOrEqual(width - .01);
        expect(screen.height).toBeGreaterThanOrEqual(height - .01);
      }
    },
  );

  it("in verticale inquadra la chiave e la tazza in due momenti distinti", () => {
    const width = 390, height = 844;
    const keys = cameraAt(2.64, width, height).project(-.39, .74, -.16);
    const cup = cameraAt(10.27, width, height).project(.401, .868, -.18);
    for (const [x, y] of [keys, cup]) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(width);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(height);
    }
  });
});
