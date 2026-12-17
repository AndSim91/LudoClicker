// node scripts/scene-previews.mjs [tappa social ...] — senza argomenti aggiorna tutta la galleria.
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

// Millisecondi della replica, larghezza e bordo superiore del ritaglio 16:9 su 1280 × 800.
const shots = {
  tappa: [8100, 1120, 32],
  council: [5700, 1184, 0],
  social: [3800, 992, 0],
  legendary: [5200, 1120, 0],
  "victory-national": [2800, 1280, 0],
  "victory-champions": [5300, 1184, 0],
  gadget: [4450, 1120, 0],
  "victory-reptile": [4620, 1168, 0],
  superba: [5260, 1152, 0],
  chronicles: [1410, 1280, 8],
  "victory-chronicles": [5100, 1168, 0],
  foundation: [7500, 1056, 0],
  inflation: [6310, 1280, 34],
  finale: [124500, 1280, 80],
};

const server = await createServer({
  cacheDir: "node_modules/.vite-scene-previews",
  plugins: [{
    name: "scene-previews",
    transformIndexHtml: html => html.replace("/src/main.tsx", "/scripts/scene-previews.jsx"),
  }],
  server: { host: "127.0.0.1", port: 0, watch: null, hmr: false, open: false },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  await page.goto(server.resolvedUrls.local[0]);
  const names = await page.evaluate(() => window.previewNames);
  if (!names) throw new Error(errors.join(", ") || "Galleria non caricata");
  await page.addStyleTag({ content: ".moment-card, .fn-caption, .fn-labels, .fn-pointer { visibility: hidden }" });
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(10000);
  const requested = process.argv.slice(2);
  const matches = (name, prefix) => name === prefix || name.startsWith(prefix + "-");
  for (const prefix of requested) {
    if (!names.some(n => matches(n, prefix))) throw new Error(`Scena sconosciuta: ${prefix}`);
  }
  const dir = "public/assets/scenes";
  await mkdir(dir, { recursive: true });

  for (const name of names) {
    if (requested.length && !requested.some(prefix => matches(name, prefix))) continue;
    const [ms, width, y] = shots[name] ?? shots[name.split("-")[0]];
    await page.evaluate(name => window.renderPreview(name), name);
    await page.clock.fastForward(ms);
    await page.evaluate(async ms => {
      for (const animation of document.getAnimations()) {
        animation.pause();
        animation.currentTime = ms;
      }
      await document.fonts.ready;
    }, ms);
    await page.waitForLoadState("networkidle");
    if (errors.length) throw new Error(errors.join(", "));
    const png = await page.screenshot({ clip: { x: (1280 - width) / 2, y, width, height: width * 9 / 16 } });
    const data = await page.evaluate(async png => {
      const image = new Image();
      image.src = "data:image/png;base64," + png;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 360;
      const context = canvas.getContext("2d");
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", .9).split(",")[1];
    }, png.toString("base64"));
    await writeFile(`${dir}/${name}.webp`, Buffer.from(data, "base64"));
    console.log(name);
  }
} finally {
  await browser?.close();
  await server.close();
}
