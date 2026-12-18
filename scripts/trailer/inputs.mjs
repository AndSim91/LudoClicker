import { createHash } from "node:crypto";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { base, game, song, output, artwork } from "./assets.mjs";

export const manifest = join(dirname(output), "trailer.json");

// Si confrontano la build effettiva delle scene, gli asset richiesti da Chromium
// e la regia. I test o una schermata del gioco non importata non cambiano la firma.
export function signature(assets, paths) {
  const hash = createHash("sha256");
  function add(name, content) {
    hash.update(name).update("\0").update(createHash("sha256").update(content).digest());
  }
  for (const name of [...assets.files.keys()].sort()) add(name, assets.files.get(name));
  for (const name of readdirSync(base, { recursive: true }).sort()) {
    if (!/\.(?:mjs|js|jsx|css|mp4)$/.test(name) || name.includes(".test.")) continue;
    add(name, readFileSync(join(base, name)));
  }
  for (const file of [assets.faces.headline ?? artwork, song]) add("source", readFileSync(file));
  for (const name of paths) {
    if (!/^\/(?:[a-z]+-)?assets\//.test(name) || name.includes("..") || name.includes("\\"))
      throw Error("Percorso risorsa non valido");
    add(name, assets.publicAssets?.get(name) ?? readFileSync(join(game, "public", name)));
  }
  return hash.digest("hex");
}
export function current(assets) {
  if (!existsSync(output) || !existsSync(manifest)) return false;
  try {
    const state = JSON.parse(readFileSync(manifest, "utf8"));
    return statSync(output).size === state.bytes && signature(assets, state.paths) === state.hash;
  } catch {
    return false;
  }
}
