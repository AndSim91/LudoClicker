import { expect, test, type Page } from "@playwright/test";
import { gameReducer } from "../../src/game/engine";
import { createProgressedGameSave, installGameSave } from "./support/gameSave";

test.use({ reducedMotion: "no-preference" });

async function openTemple(page: Page, query: string) {
  const state = gameReducer(createProgressedGameSave(), { type: "ADMIN_ADD_MEMBERS", amount: 9_980 });
  state.moments.queue = [];
  await installGameSave(page, state);
  await page.goto("/" + query);
  await expect(page.locator(".gym-palace.has-dome")).toBeVisible();
  await expect(page.locator(".gym-led-scroll")).toHaveCount(1);
  await expect(page.locator(".gym-pair")).toHaveCount(4);
}

test("il Tempio standard resta vettoriale e la cache è indipendente da WebGL", async ({ page }) => {
  await openTemple(page, "");
  await expect(page.locator(".temple-layer")).toHaveCount(0);
  await expect(page.locator(".gym-gallery").first()).toBeVisible();
  await page.goto("/?tempio=cache");
  await expect(page.locator(".gym-walls[data-cached]")).toHaveCount(1);
  await expect(page.locator(".gym-sweep").first()).toBeVisible();
  await expect(page.locator(".temple-layer[data-active]")).toHaveCount(0);
});

test("WebGL 2 conserva il tabellone e ripristina i fari SVG se il contesto si perde", async ({ page }) => {
  await openTemple(page, "?tempio=webgl2");
  const layer = page.locator(".temple-layer");
  const beam = page.locator(".gym-sweep").first();
  await expect(page.locator(".gym-walls[data-cached]")).toHaveCount(1);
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
