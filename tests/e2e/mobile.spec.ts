import { expect, test, type Page } from "@playwright/test";
import { getEmailBuildLength } from "../../src/content/emailBuild";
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
  const write = page.getByRole("button", { name: /Corpo del messaggio/ });
  await expect(write).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".composer-toolbar")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Tocca per scrivere/ })).toHaveCount(0);
  await write.tap();
  await expect(page.locator(".composer-status-count")).toHaveText(/^1 \/ /);
  await page.setViewportSize({ width: 844, height: 390 });
  await expectFit(page);
  await expect(page.getByLabel("Dimensione carattere")).toHaveCount(0);
  await expect(write).toBeInViewport({ ratio: 1 });
  await write.tap();
  await expect(page.locator(".composer-status-count")).toHaveText(/^2 \/ /);
  await button(page, "Inviati").tap();
  await expect(page.locator(".message-list")).toBeVisible();
  await page.goBack();
  await expect(write).toBeVisible();
});

test("ogni dito scrive una volta anche in cinque raffiche da dieci tocchi simultanei", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSchool(page);
  await button(page, "Posta").tap();
  const body = page.locator(".mail-body");
  await expect(body).toBeVisible();
  const box = await body.boundingBox();
  if (!box) throw new Error("Bozza non visibile");
  const fingers = Array.from({ length: 10 }, (_, index) => ({
    id: index + 1,
    x: box.x + ((index % 5) + 1) * box.width / 6,
    y: box.y + (Math.floor(index / 5) + 1) * box.height / 3,
  }));
  const client = await page.context().newCDPSession(page);
  for (let i = 0; i < 5; i++) {
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: fingers });
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }
  await client.detach();
  await expect(page.locator(".composer-status-count")).toHaveText(/^50 \/ /);
  await expect(page.locator(".phone-writing-effects [data-gain]")).toHaveCount(0);
  await body.tap();
  await expect(page.locator(".composer-status-count")).toHaveText(/^51 \/ /);
});

test("scorrere la bozza non scrive e il tocco successivo mostra il guadagno", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const state = createProgressedGameSave();
  state.emails[0].body = state.emails[0].body.repeat(10);
  state.emails[0].revealedCharacters = 500;
  state.player.writingPower = 4;
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Posta").tap();
  const body = page.locator(".mail-body");
  const box = await body.boundingBox();
  if (!box) throw new Error("Bozza non visibile");
  const scrollTop = () => body.evaluate(element => element.scrollTop);
  const start = await scrollTop();
  expect(start).toBeGreaterThan(0);
  const client = await page.context().newCDPSession(page);
  const point = { id: 1, x: box.x + box.width / 2, y: box.y + box.height * 0.25 };
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  for (const distance of [10, 30, 60, 90]) {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove", touchPoints: [{ ...point, y: point.y + distance }],
    });
  }
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await client.detach();
  await expect.poll(scrollTop).toBeLessThan(start);
  await expect(page.locator(".composer-status-count")).toHaveText(/^500 \/ /);
  await body.tap();
  await expect(page.locator(".composer-status-count")).toHaveText(/^504 \/ /);
  await expect(page.locator('.phone-writing-effects [data-gain="+4"]')).toHaveCount(1);
});

test("il primo traguardo lascia scrivere nella bozza successiva", async ({ page }) => {
  const state = createProgressedGameSave();
  state.automation.autoSendEmails = true;
  const email = state.emails[0];
  email.revealedCharacters = getEmailBuildLength(email) - 1;
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Posta").tap();
  const body = page.locator(".mail-body");
  await body.tap();
  const notice = page.locator(".phone-achievement");
  await expect(notice).toBeVisible();
  await expect(notice.getByRole("button")).toHaveCount(0);
  await expect(notice).toHaveCSS("pointer-events", "none");
  const bounds = await notice.boundingBox();
  const draft = await body.boundingBox();
  if (!bounds || !draft) throw new Error("Traguardo o bozza non visibile");
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(draft.y);
  await page.touchscreen.tap(draft.x + draft.width / 2, draft.y + draft.height * 0.8);
  await expect(page.locator(".composer-status-count")).toHaveText(/^1 \/ /);
  await expect(notice).toHaveCount(0);
});

test("il promemoria è temporaneo e il tocco al centro raggiunge la bozza", async ({ page }) => {
  await openSchool(page);
  await button(page, "Posta").tap();
  const hint = page.getByText("Tocca per scrivere", { exact: true });
  const body = page.locator(".mail-body");
  await expect(hint).toHaveCount(0);
  await expect(hint).toBeVisible();
  await body.tap();
  await expect(hint).toHaveCount(0, { timeout: 500 });
  await expect(page.locator(".composer-status-count")).toHaveText(/^1 \/ /);
  await expect(hint).toBeVisible();
  await expect(hint).toHaveCount(0);
});

test("completa con soli tocchi la bozza, la invia e la trova negli Inviati", async ({ page }) => {
  await openSchool(page);
  await button(page, "Posta").tap();
  const write = page.locator(".mail-body");
  const send = button(page, "Invia");
  await expect(send).toHaveCount(0);
  const count = await page.locator(".composer-status-count").innerText();
  const max = Number(count.match(/\/ (\d+)/)?.[1]);
  expect(max).toBeGreaterThan(0);
  for (let i = 0; i < max; i++) {
    await write.tap();
  }
  await expect(send).toBeInViewport({ ratio: 1 });
  await write.tap();
  await expect(send).toBeVisible();
  await send.tap();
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

test("ruotando il telefono il tutorial lascia libero Partecipa gratis", async ({ page }) => {
  const state = createProgressedGameSave();
  state.tutorial.skippedSceneIds = state.tutorial.skippedSceneIds.filter(id => id !== "first-event");
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Eventi").tap();
  await button(page, "Continua").tap();
  const action = button(page, "Partecipa gratis");
  const expectActionFree = async () => {
    await expect.poll(() => action.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const card = document.querySelector(".tutorial-card")!.getBoundingClientRect();
      const view = element.closest("main")!.getBoundingClientRect();
      return rect.top >= view.top && rect.bottom <= card.top;
    })).toBe(true);
  };
  await expectActionFree();
  await page.setViewportSize({ width: 568, height: 320 });
  await expectActionFree();
  await button(page, "Istruzioni").tap();
  await expect(page.locator(".tutorial-copy")).toBeVisible();
  await expectActionFree();
  await button(page, "Riduci").tap();
  await expectActionFree();
  await action.tap();
  await expect(page.locator('[data-step="wait-free-sparring"]')).toBeVisible();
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
