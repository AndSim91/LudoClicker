import { expect, test, type Page } from "@playwright/test";
import { GAME_CONFIG } from "../../src/game/config";
import { collectFees } from "../../src/game/membershipFlow";
import { createOwnedFinalResult, createProgressedGameSave, installGameSave } from "./support/gameSave";

test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });

async function openSchool(page: Page) {
  const state = createProgressedGameSave();
  state.school.euros = 50_000;
  state.unlocks.tournaments = true;
  state.unlocks.gadget = true;
  state.tournaments.results = [createOwnedFinalResult(Date.now())];
  state.tournaments.academyTitlesCurrentSchool = 1;
  state.moments.seen.push("gadget", "victory:national");
  await installGameSave(page, state);
  await page.goto("/");
  await expect(page.getByRole("group", { name: "Scuola" })).toBeVisible();
}

async function expectFit(page: Page) {
  await expect.poll(() => page.evaluate(() => {
    const main = document.querySelector("main");
    return [
      document.documentElement.scrollWidth - innerWidth,
      window.scrollX,
      main ? main.scrollWidth - main.clientWidth : -1,
    ];
  })).toEqual([0, 0, 0]);
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("si scrive col pollice senza cambiare la forza di scrittura anche dopo la rotazione", async ({ page }) => {
  await openSchool(page);
  await button(page, "Posta").tap();
  const write = page.getByRole("button", { name: /Tocca per scrivere/ });
  await expect(write).toBeInViewport({ ratio: 1 });
  await write.tap();
  await expect(page.locator(".composer-status-count")).toHaveText(/^1 \/ /);
  await page.setViewportSize({ width: 844, height: 390 });
  await expectFit(page);
  await expect(page.getByLabel("Dimensione carattere")).toBeInViewport({ ratio: 1 });
  await write.tap();
  await expect(page.locator(".composer-status-count")).toHaveText(/^2 \/ /);
  await button(page, "Inviati").tap();
  await expect(page.locator(".message-list")).toBeVisible();
  await page.goBack();
  await expect(write).toBeVisible();
});

test("completa con soli tocchi la bozza, la invia e la trova negli Inviati", async ({ page }) => {
  await openSchool(page);
  await button(page, "Posta").tap();
  const write = page.locator(".phone-write");
  const count = await page.locator(".composer-status-count").innerText();
  const max = Number(count.match(/\/ (\d+)/)?.[1]);
  expect(max).toBeGreaterThan(0);
  for (let i = 0; i < max && await write.innerText() !== "Invia"; i++) {
    await write.tap();
  }
  await expect(write).toHaveText("Invia");
  await write.tap();
  await button(page, "Inviati").tap();
  await expect(page.locator(".sent-row")).toHaveCount(1);
});

test("Indietro chiude dettaglio, ramo e Upgrade senza comprare", async ({ page }) => {
  await openSchool(page);
  await button(page, "Upgrade").tap();
  const branch = page.getByRole("button", { name: /^Scrittura / });
  await branch.tap();
  await page.getByRole("button", { name: /^Apri dettagli Tastiera comoda/ }).tap();
  await expect(page.locator(".upgrade-dialog-buy")).toBeInViewport({ ratio: 1 });
  await page.goBack();
  await expect(page.locator(".upgrade-dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Tastiera comoda: livello 0/ })).toBeVisible();
  await page.goBack();
  await expect(branch).toHaveAttribute("aria-expanded", "false");
  await page.goBack();
  await expect(page.locator(".gym-scene")).toBeVisible();
});

test("il tutorial porta un nuovo reparto nella barra e lascia libero il pulsante", async ({ page }) => {
  const state = createProgressedGameSave();
  state.unlocks.gadget = true;
  state.unlocks.tournaments = true;
  state.moments.seen.push("gadget");
  state.tutorial.skippedSceneIds = state.tutorial.skippedSceneIds.filter(id => id !== "gadget-laboratory");
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Continua").tap();
  const target = button(page, "Gadget");
  await expect(target).toBeInViewport({ ratio: 1 });
  await target.tap();
  await expect(page.getByRole("dialog", { name: "Il motore del capitalismo" })).toBeVisible();
});

test("un secondo tocco non interrompe l'evento appena partito", async ({ page }) => {
  await openSchool(page);
  await button(page, "Eventi").tap();
  const event = page.locator(".event-action").first();
  await event.tap();
  await event.tap();
  await expect(page.getByRole("group", { name: "Interrompere l’evento?" })).toBeVisible();
  await button(page, "Continua").tap();
  await expect(event).toHaveClass(/event-cancel-button/);
  await expectFit(page);
});

test("tabellone a scorrimento locale e punteggio della finale a 320 pixel", async ({ page }) => {
  await openSchool(page);
  await button(page, "Altro").tap();
  await button(page, "Tornei").tap();
  await page.getByRole("tab", { name: "Risultati" }).tap();
  await expectFit(page);
  await button(page, "Guarda la finale").tap();
  await expect(page.locator(".fd-board-score")).toBeInViewport({ ratio: 1 });
  for (const side of ["a", "b"]) {
    await expect(page.locator(".fd-board-side.is-" + side)).toBeInViewport({ ratio: 1 });
  }
  await page.goBack();
  await expect(page.locator(".final-duel")).toHaveCount(0);
});

test("la giornata resta sopra la scuola e i dossier si aprono con un tocco", async ({ page }) => {
  await openSchool(page);
  await button(page, "La mia giornata").tap();
  await button(page, "Chiudi La mia giornata").tap();
  await expect(page.locator(".day-panel")).toHaveCount(0);
  await button(page, "Altro").tap();
  await button(page, "LudoWiki").tap();
  await page.locator(".ludodex-row").first().tap();
  await expect(page.locator(".ludodex-dossier")).toBeVisible();
  await page.goBack();
  await expect(page.locator(".ludodex-catalog")).toBeVisible();
});

test("le schede mobili sono indipendenti dalla tabella desktop", async ({ page }) => {
  await openSchool(page);
  await button(page, "Iscritti").tap();
  await expect(page.locator(".member-card-grid")).toBeVisible();
  await expectFit(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator(".member-table-rows")).toBeVisible();
  await expect(page.locator(".status-bar")).toBeVisible();
});

test("scelta delle Forme e dettaglio di un acquisto nel piano annuale", async ({ page }) => {
  let state = createProgressedGameSave(Date.now() - 6 * GAME_CONFIG.gameMonthMs);
  state.tournaments.firstSchoolTournamentMonth = 1;
  state.upgrades["official-supplier"] = 1;
  state = collectFees(state, state.school.nextFeeAt + 5 * GAME_CONFIG.gameMonthMs, 1);
  state.lastSavedAt = Date.now();
  state.automation.lastProcessedAt = Date.now();
  await installGameSave(page, state);
  await page.goto("/");
  await page.locator(".annual-nav .next").tap();
  const form = page.locator(".phone-form-map button").nth(1);
  await form.tap();
  await expect(form).toHaveAttribute("aria-pressed", "true");
  const upgrade = page.locator("button.annual-up-node").first();
  await upgrade.tap();
  await expect(page.locator(".upgrade-dialog-buy")).toBeInViewport({ ratio: 1 });
  await page.goBack();
  await expect(page.locator(".annual-nav .next")).toBeInViewport({ ratio: 1 });
});
