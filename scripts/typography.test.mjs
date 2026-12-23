import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import css from "../src/styles/global.css?inline";

describe("Tipografia del gioco", () => {
  it("mantiene badge e dati delle schede sulla scala dei dettagli della Scuola", () => {
    expect(css).toContain("--font-size-caption: 11px");
    expect(css).toContain("--font-size-detail: 12px");
    const cards = readFileSync("src/styles/sector-scenes.css", "utf8");
    expect(cards).toMatch(/\.sector-scene-chip\s*\{[^}]*font-size:\s*var\(--font-size-caption\)/);
    expect(cards).toMatch(/\.sector-scene-data\s*\{[^}]*var\(--font-size-detail\)/);
    for (const [, value] of cards.matchAll(/\bfont(?:-size)?\s*:\s*([^;}]+)/g)) {
      expect(value.trim()).toMatch(/^(?:inherit$|(?:\d+\s+)?var\(--font-size-(?:caption|detail)\)(?:\/|$))/);
    }
  });

  it("include i tre caratteri nel foglio globale anche senza import dall'editor", () => {
    for (const [role, family] of [
      ["body", "Titillium Web"],
      ["display", "IBM Plex Sans Condensed"],
      ["trailer", "Neo Sans Std"],
    ]) {
      expect(css).toContain(`--font-${role}: "${family}",`);
      expect(css).toMatch(new RegExp(`font-family:\\s*['"]?${family}['"]?;`));
    }
  });

  it("lascia la scelta dei caratteri al foglio condiviso anche nelle scene e su mobile", () => {
    const exceptions = [];
    for (const dir of ["src", "scripts/trailer/stage"]) {
      for (const file of readdirSync(dir, { recursive: true })) {
        if (!/\.(css|[jt]sx?)$/.test(file) || file.endsWith("typography.css")) continue;
        const source = readFileSync(join(dir, file), "utf8");
        const localFace = /@font-face|@fontsource\/|--font-(?:body|display|trailer|code)\s*:/;
        const inlineFamily = /\.[jt]sx$/.test(file) && /\bfontFamily\s*[:=]/.test(source);
        if (localFace.test(source) || inlineFamily) exceptions.push(file);
        if (!file.endsWith(".css")) continue;
        for (const [, value] of source.matchAll(/\bfont(?:-family)?\s*:\s*([^;}]+)/g)) {
          if (!/(?:^inherit|var\(--font-(?:body|display|trailer)\))$/.test(value.trim())) {
            exceptions.push(`${file} — ${value.trim()}`);
          }
        }
      }
    }
    expect(exceptions).toEqual([]);
  });
});
