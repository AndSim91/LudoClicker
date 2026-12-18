import { mkdir, mkdtemp, rename, rm, writeFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { bundle, output } from "./assets.mjs";
import { current, signature, manifest } from "./inputs.mjs";
import { capture } from "./capture.mjs";
import { encode, extractSport } from "./encode.mjs";

async function main() {
  const assets = await bundle();
  if (process.argv.includes("--if-changed") && current(assets)) {
    console.log("[trailer] Video già aggiornato");
    return;
  }
  const start = signature(assets, []);
  const dir = await mkdtemp(join(tmpdir(), "ludoclicker-"));
  const temp = join(dirname(output), ".trailer-" + randomUUID() + ".mp4");
  try {
    await mkdir(dirname(output), { recursive: true });
    assets.publicAssets = new Map();
    console.log("[trailer] Riprese delle scene correnti");
    extractSport(dir);
    await capture(dir, assets);
    console.log("[trailer] Montaggio e verifica");
    await encode(dir, temp, assets);
    const paths = [...assets.publicAssets.keys()].sort();
    const hash = signature(assets, paths);
    const latest = await bundle();
    if (signature(latest, []) !== start || signature(latest, paths) !== hash) {
      console.log("[trailer] Scene cambiate durante le riprese, scarto il montaggio superato");
      process.exitCode = 2;
      return;
    }
    // Nessun MP4 parziale sostituisce l'ultima versione valida.
    await rename(temp, output);
    await writeFile(
      manifest,
      JSON.stringify({ hash, paths, bytes: (await stat(output)).size }, null, 2) + "\n",
    );
    console.log("[trailer] Pronto:", output);
  } finally {
    await rm(temp, { force: true });
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
main().catch((e) => {
  console.error("[trailer]", e.message);
  process.exitCode = 1;
});
