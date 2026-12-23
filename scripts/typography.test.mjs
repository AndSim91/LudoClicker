import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import typography from "../src/styles/typography.module.css";
import css from "../src/styles/typography.module.css?inline";

describe("Tipografia del gioco", () => {
  it("collega ciascun ruolo a un carattere incluso nella build", () => {
    for (const [role, family] of [
      ["body", typography.bodyFamily],
      ["display", typography.displayFamily],
      ["trailer", typography.trailerFamily],
    ]) {
      expect(css).toContain(`--font-${role}: ${family},`);
      expect(css).toMatch(new RegExp(`font-family:\\s*['"]?${family}['"]?;`));
    }
  });

  it("lascia la scelta dei caratteri al foglio condiviso anche nelle scene e su mobile", () => {
    const exceptions = [];
    for (const dir of ["src", "scripts/trailer/stage"]) {
      for (const file of readdirSync(dir, { recursive: true })) {
        if (!/\.(css|[jt]sx?)$/.test(file) || file.endsWith("typography.module.css")) continue;
        const source = readFileSync(join(dir, file), "utf8");
        const localFace = /@font-face|@fontsource\/|--font-(?:body|display|trailer|code)\s*:/;
        const inlineFamily = /\.[jt]sx$/.test(file) && /\bfontFamily\s*[:=]/.test(source);
        if (localFace.test(source) || inlineFamily) exceptions.push(file);
        if (!file.endsWith(".css")) continue;
        for (const [, value] of source.matchAll(/\bfont(?:-family)?\s*:\s*([^;}]+)/g)) {
          if (!/(?:^inherit|var\(--font-(?:body|display|trailer|code)\))$/.test(value.trim())) {
            exceptions.push(`${file} — ${value.trim()}`);
          }
        }
      }
    }
    expect(exceptions).toEqual([]);
  });
});
