// Solo per la generazione delle copertine. Dati di esempio, nessun salvataggio.
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-semi-condensed/600.css";
import "../src/styles/tokens.css";
import "../src/styles/global.css";
import "../src/styles/sector-scenes.css";
import { LUDODEX_LEGENDARIES } from "../src/content/ludowiki";
import { createInitialState } from "../src/game/engine";
import { getLightInflationEventDescription, LIGHT_INFLATION_CAUSES } from "../src/game/lightInflation";
import { GALLERY_SCENES, scenePreviewName } from "../src/features/ludowiki/sceneGallery";
import { MomentLayer } from "../src/features/moments/MomentLayer";
import { FinaleArt } from "../src/features/moments/FinaleArt";
import { HARBOR_MS } from "../src/features/moments/endingSequence";
import { COMPLETION } from "../src/features/moments/foundation/sequence";
import { describeFoundation, describeGenericMoment, describeMoment } from "../src/features/moments/momentContent";

document.documentElement.dataset.theme = "dark";
const root = createRoot(document.getElementById("root"));
const state = createInitialState(1000, "Ordine delle Onde");
const frames = new Map();
for (const key of GALLERY_SCENES) {
  const scene = describeGenericMoment(state, key);
  if (scene.kind === "foundation") {
    for (let n = 2; n <= COMPLETION + 1; n++) {
      const school = describeFoundation(state, n, { generic: true });
      frames.set(scenePreviewName(school), school);
    }
    continue;
  }
  if (scene.kind === "inflation") scene.body = getLightInflationEventDescription(LIGHT_INFLATION_CAUSES[0]);
  frames.set(scenePreviewName(scene), scene);
  if (scene.kind === "legendary") {
    for (const person of LUDODEX_LEGENDARIES) {
      const arrival = describeMoment(state, `legendary:${person.id}`);
      if (!frames.has(scenePreviewName(arrival))) frames.set(scenePreviewName(arrival), arrival);
    }
  }
}

window.previewNames = [...frames.keys()];
window.renderPreview = (name) => {
  const content = frames.get(name);
  // Solo lo sfondo dei titoli, senza riprodurre musica né avviare i ringraziamenti.
  flushSync(() => root.render(content.kind === "finale"
    ? <div className="moment-layer is-finale" style={{ "--harbor-start": HARBOR_MS + "ms" }}><FinaleArt /></div>
    : <MomentLayer key={name} state={state} content={content} onDismiss={() => {}} />));
};
