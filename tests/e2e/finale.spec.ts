import { expect, test } from "@playwright/test";
import { TUTORIAL_SCENE_IDS } from "../../src/content/tutorialScenes";
import { getChallengers } from "../../src/game/cthulhu";
import { getFinaleStats } from "../../src/game/finaleStats";
import { completeChallenge, createChallengeGame } from "../../src/game/testing/finale";
import { installGameSave } from "./support/gameSave";

test("dalla vittoria alla replica in LudoWiki, il porto resta animato e il volume si conserva", async ({ page }) => {
  const state = createChallengeGame(34_000, 34_000, Date.now());
  state.tutorial.skippedSceneIds = [...TUTORIAL_SCENE_IDS];
  const team = getChallengers(state).slice(0, 6).map(({ id }) => id);
  const victory = completeChallenge(state, team, Date.now());
  expect(victory.finale?.cthulhu?.wins).toBe(1);
  await installGameSave(page, victory);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.locator(".is-cthulhu .moment-skip").click();
  const next = page.getByRole("button", { name: "Avanti", exact: true });
  await next.click();
  const finale = page.locator(".is-finale");
  const audio = page.locator("audio");
  await expect(finale).toHaveAttribute("data-music", "playing");
  await expect(finale.locator(".ending-emblem image")).toHaveCSS("opacity", "1");
  await expect(finale.locator(".harbor-star").first()).toHaveCSS("opacity", "0");
  await expect(finale.locator(".ending-athlete span")).toHaveText(getFinaleStats(victory).strongest!);
  await page.getByRole("button", { name: "Volume della musica" }).click();
  await page.getByRole("slider", { name: "Volume della canzone" }).fill("27");
  await expect(audio).toHaveJSProperty("volume", .27);

  // Leggiamo i tempi effettivi del browser anche se l'animazione non è ancora partita.
  const timings = await finale.evaluate((root) => {
    const times = (selector: string) => Array.from(root.querySelectorAll(selector), (el) =>
      el.getAnimations()[0].effect!.getComputedTiming());
    const lastArrival = Math.max(...times(".harbor-lookout").map((time) => Number(time.endTime)));
    const ignitions = times(".harbor-guard .sport-glow").map((time) => time.delay);
    return { lastArrival, ignitions };
  });
  expect(timings.ignitions).toEqual(Array(10).fill(111_680));
  expect(timings.lastArrival).toBeLessThan(timings.ignitions[0]);

  // Saltiamo alla coda del brano e lasciamo che il lettore ricominci davvero.
  await audio.evaluate((track: HTMLAudioElement) => { track.currentTime = track.duration - 1; });
  const resume = page.getByRole("button", { name: "Continua in modalità libera" });
  await expect(resume).toBeVisible();
  await expect(audio).toHaveJSProperty("loop", true);
  await expect(audio).toHaveJSProperty("paused", false);
  await expect(finale).toHaveAttribute("data-music", "playing");
  await expect(finale.locator(".ending-credits")).toBeHidden();
  await expect(finale.locator(".harbor-guard .sport-glow").filter({ visible: true })).toHaveCount(10);
  const harbor = finale.locator(".ending-harbor").locator(".genoa-beam, .genoa-ferry, .harbor-boat, .harbor-shadow, .ending-burst");
  await expect(harbor).toHaveCount(8);
  expect(await harbor.evaluateAll((elements) => elements.every((el) =>
    el.getAnimations().some((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity)
  ))).toBe(true);
  await resume.click();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "LudoWiki", exact: true }).click();
  await page.getByRole("tab", { name: "Scene" }).click();
  await page.locator(".scene-card").filter({ hasText: "Titoli di coda" }).getByRole("button").click();
  await next.click();
  await expect(finale).toHaveAttribute("data-music", "playing");
  await expect(audio).toHaveJSProperty("volume", .27);
  await expect(audio).toHaveJSProperty("loop", false);
  await finale.getByRole("button", { name: "Salta" }).click();
  await expect(audio).toHaveCount(0);
});
