import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import previews from "./scenePreviews.json";
import { previewUrl } from "./previewUrl";
import { expect, it } from "vitest";
import { LUDODEX_LEGENDARIES } from "../../content/ludowiki";
import { createInitialState } from "../../game/engine";
import { COMPLETION } from "../moments/foundation/sequence";
import { arrivalProfile } from "../moments/legendary/arrivalMotion";
import { describeFoundation, describeGenericMoment, describeMoment } from "../moments/momentContent";
import { GALLERY_SCENES, scenePreviewName } from "./sceneGallery";

it("ogni scena ha una copertina distinta e tutte le varianti hanno un'immagine", () => {
  const state = createInitialState(1000, "Verifica");
  state.network.schoolCount = 1;
  const names = new Set(GALLERY_SCENES.map(key => scenePreviewName(describeGenericMoment(state, key))));
  expect(names.size).toBe(GALLERY_SCENES.length);
  const looks = new Map();
  for (const person of LUDODEX_LEGENDARIES) {
    const name = scenePreviewName(describeMoment(state, `legendary:${person.id}`));
    const { hair, form, uniform } = arrivalProfile(person);
    if (looks.has(name)) expect(looks.get(name), name).toEqual({ hair, form, uniform });
    looks.set(name, { hair, form, uniform });
    names.add(name);
  }
  for (let number = 2; number <= COMPLETION + 2; number++) {
    names.add(scenePreviewName(describeFoundation(state, number)));
  }
  names.add("primo-podio");
  expect(new Set(Object.keys(previews.images))).toEqual(names);
  for (const name of names) {
    const data = readFileSync("public" + previewUrl(name).split("?")[0]);
    expect(previews.images[name], name).toBe(createHash("sha256").update(data).digest("hex").slice(0, 16));
  }
});
