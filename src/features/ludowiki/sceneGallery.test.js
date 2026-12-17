import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { LUDODEX_LEGENDARIES } from "../../content/ludowiki";
import { createInitialState } from "../../game/engine";
import { COMPLETION } from "../moments/foundation/sequence";
import { describeFoundation, describeGenericMoment, describeMoment } from "../moments/momentContent";
import { GALLERY_SCENES, scenePreviewName } from "./sceneGallery";

it("ogni scena ha una copertina distinta e tutte le varianti hanno un'immagine", () => {
  const state = createInitialState(1000, "Verifica");
  state.network.schoolCount = 1;
  const names = new Set(GALLERY_SCENES.map(key => scenePreviewName(describeGenericMoment(state, key))));
  expect(names.size).toBe(GALLERY_SCENES.length);
  for (const person of LUDODEX_LEGENDARIES) {
    names.add(scenePreviewName(describeMoment(state, `legendary:${person.id}`)));
  }
  for (let number = 2; number <= COMPLETION + 2; number++) {
    names.add(scenePreviewName(describeFoundation(state, number)));
  }
  for (const name of names) {
    expect(existsSync(`public/assets/scenes/${name}.webp`), name).toBe(true);
  }
});
