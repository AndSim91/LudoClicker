// node scripts/scene-previews.mjs [tappa social ...] — senza argomenti aggiorna tutta la galleria.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { folder, manifest, previewPath } from "./scene-preview-auto.mjs";
import { digest, previewFingerprint, previewsCurrent, readPreviews } from "./scene-preview-cache.mjs";

const requested = process.argv.slice(2).filter(arg => arg !== "--if-changed");
const previous = readPreviews();
const source = previewFingerprint();
if (process.argv.includes("--if-changed") && previewsCurrent(previous, source)) {
  console.log("[LudoWiki] Miniature aggiornate");
  process.exit(0);
}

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

async function snapshot(page, options, w = 640, h = 360) {
  const png = await page.screenshot(options);
  const data = await page.evaluate(async ({ png, w, h }) => {
    const image = new Image();
    image.src = "data:image/png;base64," + png;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext("2d");
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, w, h);
    return canvas.toDataURL("image/webp", .9).split(",")[1];
  }, { png: png.toString("base64"), w, h });
  return Buffer.from(data, "base64");
}

// La teca in palestra espone la sola stampa del podio, prima dell'inclinazione.
async function podiumPrint(page) {
  const style = await page.addStyleTag({ content: `
    body * { visibility: hidden !important }
    .t1-print, .t1-print * { visibility: visible !important }
    .t1-print { transform: none !important }
    .t1-paper { box-shadow: none !important }
    html, body { background: transparent !important }
  ` });
  try {
    const { x, y, width, height } = await page.locator(".t1-paper").boundingBox();
    const clip = { x: x - width * .02, y: y - 10, width: width * 1.04, height: height + 10 };
    return await snapshot(page, { clip, omitBackground: true }, 280, 152);
  } finally {
    await style.evaluate(node => node.remove());
  }
}

const server = await createServer({
  configFile: false,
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
  // La regia mantiene le estrazioni casuali in partita. Le foto devono essere ripetibili.
  await page.addInitScript(() => {
    let seed = 1;
    window.resetPreviewSeed = () => { seed = 1; };
    Math.random = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 2 ** 32;
    };
    // Un ridisegno del browser anche quando l'orologio della scena è in pausa.
    const paint = requestAnimationFrame.bind(window);
    window.nextPaint = () => new Promise(resolve => paint(() => resolve()));
  });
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
  const matches = (name, prefix) => name === prefix || name.startsWith(prefix + "-");
  for (const prefix of requested) {
    if (!names.some(n => matches(n, prefix))) throw new Error(`Scena sconosciuta: ${prefix}`);
  }
  const frames = new Map();
  for (const name of names) {
    if (requested.length && !requested.some(prefix => matches(name, prefix))) continue;
    const shot = shots[name] ?? shots[name.split("-")[0]];
    if (!shot) throw new Error(`Definire il fotogramma per ${name} in scripts/scene-previews.mjs`);
    const [ms, width, y] = shot;
    await page.evaluate(name => {
      window.resetPreviewSeed();
      window.renderPreview(name);
    }, name);
    await page.clock.fastForward(ms);
    await page.evaluate(async ms => {
      await window.nextPaint();
      for (const animation of document.getAnimations()) {
        animation.pause();
        animation.currentTime = ms;
      }
      await document.fonts.ready;
      const urls = new Set([...document.querySelectorAll("image, img")].map(node =>
        node.getAttribute("href") || node.getAttribute("src")));
      await Promise.all([...urls].filter(url => url && !url.startsWith("#")).map(url => {
        const img = new Image();
        img.src = url;
        return img.decode();
      }));
    }, ms);
    await page.waitForLoadState("networkidle");
    if (errors.length) throw new Error(errors.join(", "));
    const clip = { x: (1280 - width) / 2, y, width, height: width * 9 / 16 };
    frames.set(name, await snapshot(page, { clip }));
    if (name === "tappa") frames.set("primo-podio", await podiumPrint(page));
  }
  // Mai dichiarare aggiornata una galleria ripresa a metà di una modifica.
  if (previewFingerprint() !== source) {
    console.warn("[LudoWiki] Sorgenti cambiate durante le riprese");
    process.exitCode = 2;
  } else {
    await mkdir(folder, { recursive: true });
    const images = requested.length ? { ...previous.images } : {};
    for (const [name, data] of frames) {
      const path = previewPath(name);
      images[name] = digest(data);
      const old = await readFile(path).catch(error => {
        if (error.code !== "ENOENT") throw error;
      });
      if (!old?.equals(data)) {
        await writeFile(path, data);
        console.log(`[LudoWiki] ${name}`);
      }
    }
    const next = { source: requested.length && source !== previous.source ? null : source, images };
    if (JSON.stringify(previous) !== JSON.stringify(next)) {
      await writeFile(manifest, JSON.stringify(next, null, 2) + "\n");
    }
    console.log(`[LudoWiki] Verificate ${frames.size} immagini`);
  }
} finally {
  await browser?.close();
  await server.close();
}
