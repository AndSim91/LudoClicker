import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { build } from "vite";

export const base = import.meta.dirname;
export const game = resolve(base, "../..");
export const clip = join(base, "media/atleti.mp4");
export const artwork = join(base, "media/titoli.json.gz");
const logoPath = join(game, "public/assets/ludoclicker-logo.png");
export const song = join(game, "public/assets/audio/a-story-of-ludoclicker.mp3");
// Le riprese per la pubblicazione usano font diversi e una cache separata dall'anteprima.
const dir = join(game, "outputs/trailer");
const filename = "LudoClicker-trailer-9x16-45s.mp4";
export const portableOutput = join(dir, "portable", filename);
export const output = process.env.TRAILER_PORTABLE === "1" ? portableOutput : join(dir, filename);

function font(weight) {
  const file = "Neo Sans Std " + weight + ".otf";
  const slug = "neo-sans-std-" + weight.toLowerCase().replaceAll(" ", "-") + ".otf";
  const dirs = [
    process.env.LUDO_TRAILER_FONTS,
    join(game, ".trailer/fonts"),
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Microsoft/Windows/Fonts"),
    process.env.WINDIR && join(process.env.WINDIR, "Fonts"),
  ].filter(Boolean);
  for (const dir of dirs) {
    for (const name of [file, slug]) {
      const path = join(dir, name);
      if (existsSync(path)) return path;
    }
  }
  throw Error(
    "Manca " +
      file +
      ". Indica la cartella dei font con LUDO_TRAILER_FONTS oppure usa .trailer/fonts.",
  );
}
export function fonts() {
  if (process.env.TRAILER_PORTABLE === "1") {
    // I titoli in Neo Sans sono già tracciati. Nei disegni usiamo il font del gioco.
    const barlow = (weight) =>
      join(game, "node_modules/@fontsource/barlow/files", `barlow-latin-${weight}-normal.woff2`);
    return { body: barlow(600), medium: barlow(500) };
  }
  return { headline: font("Black Italic"), body: font("Bold"), medium: font("Medium") };
}

// La build della regia è solo in memoria, separata da quella distribuita ai giocatori.
export async function bundle() {
  const { output } = await build({
    configFile: false,
    root: game,
    logLevel: "error",
    define: { __APP_VERSION__: '"trailer"' },
    build: {
      write: false,
      copyPublicDir: false,
      minify: false,
      cssCodeSplit: false,
      rollupOptions: {
        input: join(base, "stage/index.jsx"),
        output: { entryFileNames: "stage.js", assetFileNames: "[name]-[hash][extname]" },
      },
    },
  });
  const files = new Map();
  for (const entry of output)
    files.set("/" + entry.fileName, entry.type === "chunk" ? entry.code : entry.source);
  const css = [...files.keys()].find((name) => name.endsWith(".css"));
  if (!css || !files.has("/stage.js")) throw Error("La regia non è stata compilata");
  const faces = fonts();
  // Il portatile e i titoli finali condividono la stessa copia del logo per tutta la ripresa.
  const logo = readFileSync(logoPath);
  files.set("/ludoclicker-logo.png", logo);
  files.set("/neo-medium.otf", readFileSync(faces.medium));
  files.set("/neo-bold.otf", readFileSync(faces.body));
  files.set(
    "/",
    `<!doctype html><html data-theme="dark" lang="it"><meta charset="utf-8"><link rel="stylesheet" href="${css}"><body><div id="root"></div><script type="module" src="/stage.js"></script></body></html>`,
  );
  return { files, faces, logo };
}
