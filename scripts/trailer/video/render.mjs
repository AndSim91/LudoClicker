import { join } from "node:path";
import { loadImage } from "@napi-rs/canvas";
import { g, W, H, stage, layer, box, ease } from "./draw.mjs";
import { movement } from "./effects.mjs";
import { project } from "./camera.mjs";
import { letters } from "./titles.mjs";
import { plan, total } from "../timeline.mjs";

export async function render(dir, f) {
  const shot = plan.find((p) => p.first <= f && f < p.first + p.frames);
  const photo = await loadImage(join(dir, shot.id + "-" + (f - shot.first) + ".jpg"));
  g.reset();
  project(photo, f, shot);
  letters(f, shot);
  movement(f, shot);
  if (f >= total - 13) layer(ease(total - 13, total - 1, f), () => box(0, 0, W, H, "#000"));
  return stage;
}
