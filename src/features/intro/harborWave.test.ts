import { describe, expect, it } from "vitest";
import { CAMERA_DELAY_MS, COVERED_AT, crestAt } from "./harborWave";
import { cameraAt } from "./firstDayCamera";
import { monitorPlane } from "./roomLayout";

describe("Dal porto al portatile", () => {
  it.each([[1440, 810], [390, 844], [1920, 800], [320, 568]])(
    "copre il porto prima del cambio di sfondo a %i × %i", (width, height) => {
      const monitor = monitorPlane(width, height);
      const visible = height * 810 / monitor.height;
      const heights = (time: number) => Array.from({ length: 721 }, (_, i) => crestAt(i * 2, time, visible));
      expect(Math.min(...heights(1))).toBeGreaterThan(visible);
      expect(Math.max(...heights(COVERED_AT))).toBeLessThan(0);
      expect(COVERED_AT * 1000).toBeLessThan(CAMERA_DELAY_MS);
      expect(cameraAt(0, width, height).transform(monitor)).toBe(cameraAt(.4, width, height).transform(monitor));
    },
  );
});
