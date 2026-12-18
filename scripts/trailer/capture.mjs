import { chromium } from "@playwright/test";
import { extname, join } from "node:path";
import { writeFile, readFile } from "node:fs/promises";
import { game } from "./assets.mjs";
import { plan, timeAt } from "./timeline.mjs";

const types = {
  ".js": "application/javascript",
  ".css": "text/css",
  ".otf": "font/otf",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".avif": "image/avif",
  ".json": "application/json",
};
async function mount(page, shot, files, publicAssets) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // Nessun accesso alla rete o alle partite del browser abituale.
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    const name = decodeURIComponent(url.pathname);
    try {
      if (url.origin !== "http://trailer.local" || name.includes("..") || name.includes("\\"))
        throw Error("URL non locale: " + name);
      let body = files.get(name);
      if (!body && /^\/(?:[a-z]+-)?assets\//.test(name)) {
        if (!publicAssets.has(name))
          publicAssets.set(name, await readFile(join(game, "public", name)));
        body = publicAssets.get(name);
      }
      if (!body) throw Error("Risorsa mancante: " + name);
      await route.fulfill({
        body,
        contentType:
          name === "/" ? "text/html" : (types[extname(name)] ?? "application/octet-stream"),
      });
    } catch (e) {
      errors.push(e.message);
      await route.abort();
    }
  });
  await page.goto("http://trailer.local/");
  const report = await page.evaluate((s) => window.openShot(s), shot);
  await page.evaluate(async () => {
    const sources = new Set(
      Array.from(
        document.querySelectorAll("image,img"),
        (i) => i.getAttribute("href") || i.src,
      ).filter((x) => typeof x === "string" && x),
    );
    await Promise.all(
      [...sources].map(async (src) => {
        const img = new Image();
        img.src = src;
        try {
          await img.decode();
        } catch {
          throw Error("Immagine non caricata: " + src);
        }
      }),
    );
    for (const weight of [500, 700]) {
      if (!(await document.fonts.load(weight + " 24px NeoCapture")).length)
        throw Error("Neo Sans non caricato");
    }
    await document.fonts.ready;
    window.frameAt(0);
  });
  await page.waitForLoadState("networkidle");
  const offset = await page.evaluate(() => window.preroll());
  return { errors, report, offset };
}
async function record(browser, shot, assets, dir) {
  const {
    id,
    viewport: [width, height],
  } = shot;
  const page = await browser.newPage({
    viewport: { width, height },
    locale: "it-IT",
    reducedMotion: "no-preference",
  });
  try {
    const { errors, report, offset } = await mount(page, shot, assets.files, assets.publicAssets);
    const session = await page.context().newCDPSession(page);
    for (let i = 0; i < shot.frames; i++) {
      await page.evaluate((t) => window.frameAt(t), offset + timeAt(shot, i));
      if (report) {
        await page.evaluate((expected) => {
          if (document.querySelector(".gym-led,.gym-ad,.gym-stage.is-hall"))
            throw Error("Palestra con sponsor");
          const pair =
            document.querySelector(".gym-stage .gym-pair") ??
            document.querySelector(".gym-stage .gym-actor");
          const fighters =
            expected.length === 1 ? [pair] : [...pair.querySelectorAll(".gym-fighter,.gym-actor")];
          expected.forEach(({ kind, blade, uniform }, index) => {
            const actor = fighters[index];
            const rank = ["novice", "initiate"].includes(uniform) ? uniform : "academic";
            const lights = [...actor.querySelectorAll(".sport-light")];
            if (
              !actor.querySelector('[data-uniform="' + rank + '"]') ||
              lights.length !== (kind === "dual" ? 2 : 1) ||
              lights.some(
                (light) =>
                  !light.classList.contains("is-" + kind) ||
                  light.getAttribute("color") !== blade ||
                  light.querySelectorAll(".sport-glow").length !== (kind === "staff" ? 2 : 1),
              )
            )
              throw Error("Divisa o luci diverse dal copione");
          });
        }, report);
      }
      if (errors.length) throw Error(errors.join(", "));
      const { data } = await session.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 97,
        fromSurface: true,
        optimizeForSpeed: true,
      });
      await writeFile(join(dir, id + "-" + i + ".jpg"), Buffer.from(data, "base64"));
    }
    await page.evaluate(() => window.checkScene());
    if (errors.length) throw Error(errors.join(", "));
    console.log("[trailer]", id, shot.frames);
  } catch (e) {
    throw Error(shot.id + ": " + e.message, { cause: e });
  } finally {
    await page.close();
  }
}

export async function capture(dir, assets, shots = plan) {
  const linuxBuild = process.platform === "linux" && process.env.VERCEL === "1";
  const executablePath = linuxBuild
    ? await (await import("@sparticuz/chromium")).default.executablePath()
    : undefined;
  const browser = await chromium.launch({
    executablePath,
    args: [
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "--disable-dev-shm-usage",
      "--force-color-profile=srgb",
      "--disable-gpu",
    ],
  });
  const queue = shots.filter((shot) => shot.id !== "live");
  try {
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        while (queue.length) await record(browser, queue.shift(), assets, dir);
      }),
    );
  } finally {
    await browser.close();
  }
}
