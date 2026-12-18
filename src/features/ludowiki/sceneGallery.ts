import { LIGHT_INFLATION_MOMENT } from "../../game/lightInflation";
import {
  CHRONICLES_KEY_MOMENT, FINALE_MOMENT, FOUNDATION_MOMENT, GADGET_MOMENT,
  SCHOOL_TOURNAMENT_MOMENT, SOCIAL_MOMENT, SUPERBA_MOMENT,
} from "../../game/moments";
import { COMPLETION } from "../moments/foundation/sequence";
import { arrivalProfile } from "../moments/legendary/arrivalMotion";
import type { MomentContent } from "../moments/momentContent";

export const GALLERY_SCENES = [
  SCHOOL_TOURNAMENT_MOMENT,
  "council",
  SOCIAL_MOMENT,
  "legendary",
  "victory:national",
  "victory:champions",
  GADGET_MOMENT,
  "victory:reptile",
  SUPERBA_MOMENT,
  CHRONICLES_KEY_MOMENT,
  "victory:chronicles",
  FOUNDATION_MOMENT,
  LIGHT_INFLATION_MOMENT,
  FINALE_MOMENT,
] as const;

/** Le immagini vengono ricavate dalle repliche con scripts/scene-previews.mjs. */
export function scenePreviewName(content: MomentContent): string {
  if (content.kind === "victory") return `victory-${content.level}`;
  if (content.kind === "foundation") {
    // Oltre il completamento, la costellazione rimane intera.
    return `foundation-${Math.min(content.number, COMPLETION + 1)}`;
  }
  if (content.kind === "legendary") {
    const profile = arrivalProfile(content.person);
    const base = content.secret ? `legendary-secret-${profile.form}` : "legendary";
    // Il rasato non aggiunge tratti alla sagoma. Per gli altri usiamo la
    // pettinatura effettiva del motore, senza una tabella di nomi per persona.
    if (profile.tail) return `${base}-tail`;
    if (!profile.hair || profile.hair === "crew") return base;
    return `${base}-${profile.hair}`;
  }
  return content.kind;
}
