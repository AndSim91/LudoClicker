import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { isPreviewInput, manifest, previewPath, scenePreviewPlugin } from "./scene-preview-auto.mjs";
import { digest, previewsCurrent } from "./scene-preview-cache.mjs";

it("osserva scene, motori e illustrazioni senza riattivarsi sui propri file", () => {
  for (const file of ["src/features/moments/FinaleArt.tsx", "src/features/people/athletePoses.ts",
    "src\\features\\harbor\\genoaHarbor.css", "public/assets/genova-notte.webp", "scripts/scene-previews.jsx"]) {
    expect(isPreviewInput(file), file).toBe(true);
  }
  for (const file of [manifest, previewPath("primo-podio"), previewPath("finale"), "src/features/moments/FinaleScene.test.tsx"]) {
    expect(isPreviewInput(file), file).toBe(false);
  }
  vi.stubEnv("VITEST", "");
  try {
    expect(scenePreviewPlugin().apply({})).toBe(true);
    expect(scenePreviewPlugin().apply({ server: { watch: null } })).toBe(false);
  } finally {
    vi.unstubAllEnvs();
  }
});

it("riutilizza le miniature solo se sorgenti e immagini corrispondono", () => {
  const source = "prova";
  const finale = digest(readFileSync(previewPath("finale")));
  const check = (images, current = source) => previewsCurrent({ source, images }, current);
  expect(check({ finale })).toBe(true);
  expect(check({ finale }, "nuovo")).toBe(false);
  expect(check({ finale: "file alterato" })).toBe(false);
  expect(check({ finale, mancante: "assenza" })).toBe(false);
  expect(check({})).toBe(false);
});
