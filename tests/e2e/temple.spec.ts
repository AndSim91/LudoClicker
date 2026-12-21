import { expect, test, type Page } from "@playwright/test";
import { gameReducer } from "../../src/game/engine";
import { createProgressedGameSave, installGameSave } from "./support/gameSave";

test.use({ reducedMotion: "no-preference" });

async function openHall(page: Page, members: number, query = "") {
  const state = createProgressedGameSave();
  const school = gameReducer(state, { type: "ADMIN_ADD_MEMBERS", amount: members - state.school.activeMembers });
  school.moments.queue = [];
  await installGameSave(page, school);
  await page.goto("/" + query);
  await expect(page.locator(".gym-palace")).toBeVisible();
  await expect(page.locator(".gym-palace.has-dome")).toHaveCount(members >= 10_000 ? 1 : 0);
  await expect(page.locator(".gym-led-scroll")).toHaveCount(members >= 5_000 ? 1 : 0);
  await expect(page.locator(".gym-pair")).toHaveCount(4);
}

const crowd = '.gym-palace image[data-cached="png"]';

for (const members of [3_000, 5_000, 10_000]) {
  test(`a ${members} iscritti le tribune sono riutilizzate senza WebGL`, async ({ page }) => {
    await openHall(page, members);
    await expect(page.locator(crowd)).toBeVisible();
    await expect(page.locator(".gym-gallery").first()).toBeHidden();
    await expect(page.locator(".temple-layer")).toHaveCount(0);
    await expect(page.locator(".gym-sweep").first()).toBeVisible();
  });
}

test("il Palasport aggiorna una sola immagine quando cambiano pubblico e risoluzione", async ({ page }) => {
  await openHall(page, 5_000);
  const image = page.locator(crowd);
  const source = await image.getAttribute("href");
  await page.locator("#gym-audience image").evaluate(node => node.replaceWith(node.cloneNode(true)));
  await expect.poll(() => image.getAttribute("href")).not.toBe(source);
  const updated = await image.getAttribute("href");
  await page.setViewportSize({ width: 1920, height: 900 });
  await expect.poll(() => image.getAttribute("href")).not.toBe(updated);
  await expect(image).toBeVisible();
});

test("se la preparazione fallisce entrambe le gradinate restano vettoriali", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      callback(null);
      document.documentElement.dataset.failedSnapshot = "true";
    };
  });
  await openHall(page, 3_000);
  await expect(page.locator("html")).toHaveAttribute("data-failed-snapshot", "true");
  await expect(page.locator(".gym-gallery")).toHaveCount(2);
  for (const gallery of await page.locator(".gym-gallery").all()) await expect(gallery).toBeVisible();
  await expect(page.locator(crowd)).toHaveCount(0);
});

test("WebGL 2 conserva il tabellone e ripristina i fari SVG se il contesto si perde", async ({ page }) => {
  await openHall(page, 10_000, "?tempio=webgl2");
  const layer = page.locator(".temple-layer");
  const beam = page.locator(".gym-sweep").first();
  await expect(page.locator(crowd)).toBeVisible();
  const supported = await layer.evaluate((canvas: HTMLCanvasElement) => !!canvas.getContext("webgl2"));
  if (!supported) {
    await expect(beam).toBeVisible();
    return;
  }
  await expect(layer).toBeVisible();
  await expect(beam).toBeHidden();
  await expect(page.locator(".gym-cone")).toHaveCount(6);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(beam).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(layer).toBeVisible();
  const loss = await layer.evaluateHandle((canvas: HTMLCanvasElement) =>
    canvas.getContext("webgl2")!.getExtension("WEBGL_lose_context"));
  if (await loss.evaluate(ext => !!ext)) {
    await loss.evaluate(ext => ext!.loseContext());
    await expect(beam).toBeVisible();
    await expect(layer).toBeHidden();
    await loss.evaluate(ext => ext!.restoreContext());
    await expect(layer).toBeVisible();
    await expect(beam).toBeHidden();
  }
  await expect(page.locator(".gym-led-scroll")).toBeVisible();
});
