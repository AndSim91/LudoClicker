import { expect, test, type Page } from "@playwright/test";
import { getEmailBuildLength } from "../../src/content/emailBuild";
import { createInitialCollaboratorMastery } from "../../src/content/mastery";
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
  await expect(button(page, "Tocca per scrivere")).toBeInViewport({ ratio: 1 });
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

test("il Torneo Nazionale completato compare solo nella giornata, anche in orizzontale", async ({ page }) => {
  const now = Date.now();
  await page.clock.setFixedTime(now);
  const state = createProgressedGameSave(now);
  state.unlocks.tournaments = true;
  state.moments.seen.push("victory:national");
  state.tournaments.results = [createOwnedFinalResult(now + 2_500)];
  await installGameSave(page, state);
  await page.goto("/");
  const calendar = page.locator(".day-panel-toggle");
  await calendar.tap();
  await button(page, "Chiudi La mia giornata").tap();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(calendar).toHaveAccessibleName("La mia giornata");
  await page.clock.setFixedTime(now + 3_000);
  await expect(calendar).toHaveAccessibleName(/La mia giornata: \d+ novità/);
  await expect(page.locator(".day-alerts")).toHaveCount(0);
  await expect(page.getByText("Torneo Nazionale completato")).toHaveCount(0);
  await calendar.tap();
  const panel = page.getByRole("complementary", { name: "La mia giornata" });
  await expect(panel.getByText("Torneo Nazionale completato")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Guarda la finale" })).toBeVisible();
});

test("il primo traguardo arriva nella giornata e lascia scrivere nella bozza successiva", async ({ page }) => {
  const state = createProgressedGameSave();
  state.automation.autoSendEmails = true;
  const email = state.emails[0];
  email.revealedCharacters = getEmailBuildLength(email) - 1;
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Posta").tap();
  const body = page.locator(".mail-body");
  await body.tap();
  const calendar = page.locator(".day-panel-toggle");
  await expect(page.locator(".phone-achievement, .achievement-toast, .sending-toast, .feedback-pop")).toHaveCount(0);
  await body.tap();
  await expect(page.locator(".composer-status-count")).toHaveText(/^1 \/ /);
  await expect(calendar).toHaveAccessibleName(/La mia giornata: \d+ novità/);
  await calendar.tap();
  const panel = page.getByRole("complementary", { name: "La mia giornata" });
  await expect(panel.getByText("Prima email inviata")).toBeVisible();
  await button(page, "Chiudi La mia giornata").tap();
  await expect(calendar).toHaveAccessibleName("La mia giornata");
});

test("ogni punto di Scrivi vale un tocco, tranne i comandi e le altre schede", async ({ page }) => {
  await openSchool(page);
  await button(page, "Posta").tap();
  const count = page.locator(".composer-status-count");
  let taps = 0;
  for (const selector of [
    ".draft-office", ".draft-recipient", ".mail-fields > div:last-of-type strong", ".mail-body",
    ".draft-key", ".composer-status-count",
  ]) {
    await page.locator(selector).tap();
    await expect(count).toHaveText(new RegExp(`^${++taps} / `));
  }
  await page.locator(".draft-action").tap({ position: { x: 9, y: 30 } });
  await page.locator(".composer-status").tap({ position: { x: 12, y: 23 } });
  await expect(count).toHaveText(/^8 \/ /);
  const points = await page.locator(".draft-office,.draft-recipient,.mail-body,.draft-key").evaluateAll(nodes =>
    nodes.map((node, id) => {
      const box = node.getBoundingClientRect();
      return { id: id + 1, x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }),
  );
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points });
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await client.detach();
  await expect(count).toHaveText(/^12 \/ /);
  const toggle = page.getByRole("checkbox", { name: "Invio automatico" });
  await toggle.tap();
  await expect(toggle).toBeChecked();
  await page.locator(".composer-auto-send-toggle span").tap();
  await expect(toggle).not.toBeChecked();
  await button(page, "Inviati").tap();
  await button(page, "Scrivi").tap();
  await expect(count).toHaveText(/^12 \/ /);
  await page.keyboard.press("F9");
  await expect(page.locator(".draft-office")).toHaveCount(0);
  await page.locator(".mail-fields strong").last().tap();
  await expect(count).toHaveText(/^13 \/ /);
  await expectFit(page);
});

test("una raffica sulla piuma completa la bozza senza spedirla per errore", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const state = createProgressedGameSave();
  const email = state.emails[0];
  email.revealedCharacters = getEmailBuildLength(email) - 1;
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Posta").tap();
  const key = await button(page, "Tocca per scrivere").boundingBox();
  if (!key) throw new Error("Piuma non visibile");
  const tap = () => page.touchscreen.tap(key.x + key.width / 2, key.y + key.height / 2);
  await tap();
  await tap();
  await expect(button(page, "Invia")).toBeEnabled();
  await page.locator(".draft-office").tap();
  await expect(button(page, "Invia")).toBeVisible();
  await tap();
  await expect(page.locator(".composer-status-count")).toHaveText(/^0 \/ /);
  await page.locator(".draft-recipient").tap();
  await expect(page.locator(".composer-status-count")).toHaveText(/^1 \/ /);
  await expect(page.locator("#draft-rd-flyer")).toHaveAttribute("opacity", "1");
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

test("prezzo diretto, sblocchi e dettagli degli Upgrade sul telefono", async ({ page }) => {
  await openSchool(page);
  await button(page, "Upgrade").tap();
  const price = page.getByRole("button", { name: /^Compra Tastiera comoda per/ });
  await expect(price).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("1 → 1,2 caratteri per tocco")).toBeVisible();
  const start = await price.boundingBox();
  await price.tap();
  await expect(page.getByText("1,2 → 1,4 caratteri per tocco")).toBeVisible();
  expect(await price.boundingBox()).toEqual(start);
  await price.tap();
  await expect(page.locator(".phone-upgrade-notice")).toContainText("Ritmo di battitura");
  await expect(page.getByRole("button", { name: /^Compra Ritmo di battitura/ })).toBeVisible();
  await expectFit(page);
  await page.setViewportSize({ width: 568, height: 320 });
  await page.getByRole("button", { name: /^Tastiera comoda · Dettagli/ }).tap();
  await expect(page.locator(".upgrade-dialog-buy")).toBeInViewport({ ratio: 1 });
  await expectFit(page);
});

test("Upgrade mostra tutti i negozi e aggiorna i bonus a 320 pixel", async ({ page }) => {
  const state = createProgressedGameSave();
  state.upgrades.jukebox = 1;
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Upgrade").tap();
  for (const name of ["Potenziamenti", "Negozio musicale", "Negozio estetico"]) {
    await expect(button(page, name)).toBeInViewport({ ratio: 1 });
  }
  await page.getByRole("button", { name: /^Compra Tastiera comoda per/ }).tap();
  await page.getByRole("button", { name: /^Compra Controllo ortografico per/ }).tap();
  const bonus = page.getByRole("button", { name: /^Bonus / });
  await page.locator(".phone-upgrade-row").last().scrollIntoViewIfNeeded();
  await expect(bonus).toBeInViewport({ ratio: 1 });
  await bonus.tap();
  const summary = page.getByLabel("Bonus totali", { exact: true });
  await expect(summary).toContainText("Caratteri per tocco");
  await expect(summary.getByText("1,2", { exact: true })).toBeVisible();
  await expect(summary).toContainText("Prenotazione (comune)");
  await expect(summary).toContainText("41,29%");
  await expect(page.locator(".phone-upgrade-price")).toHaveCount(0);
  await expectFit(page);
  await button(page, "Tutti i rami").tap();
  await expect(page.getByRole("button", { name: /^Scrittura / })).toBeInViewport({ ratio: 1 });
});

test("i rami degli Upgrade si aprono sul posto e rispettano il movimento ridotto", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openSchool(page);
  await button(page, "Upgrade").tap();
  await button(page, "Tutti i rami").tap();
  const branch = page.getByRole("button", { name: /^Creatività / });
  const panel = page.locator("#upgrade-branch-writing");
  const scrollTop = () => page.locator(".shop-view").evaluate(el => el.scrollTop);
  const start = await scrollTop();
  await expect(panel).toHaveAttribute("inert", "");
  await expect(panel).not.toHaveCSS("transition-duration", "0s");
  await branch.tap();
  await expect(panel).not.toHaveAttribute("inert");
  await expect(panel.getByRole("button", { name: /^Compra Controllo ortografico/ })).toBeVisible();
  await panel.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  expect(await scrollTop()).toBe(start);

  await page.getByRole("button", { name: /^Carisma / }).tap();
  await expect(branch).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toHaveAttribute("inert", "");
  await expect(panel.locator("button")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(panel).toHaveCSS("transition-duration", "0s");
  await branch.tap();
  await expect(panel).toBeVisible();
  await expect(page.locator(".phone-branch[aria-expanded=true]")).toHaveCount(1);
});

test("Indietro chiude dettaglio, ramo e Upgrade senza comprare", async ({ page }) => {
  await openSchool(page);
  await button(page, "Upgrade").tap();
  await button(page, "Tutti i rami").tap();
  const branch = page.getByRole("button", { name: /^Scrittura / });
  await branch.tap();
  await page.getByRole("button", { name: /^Tastiera comoda · Dettagli/ }).tap();
  await expect(page.locator(".upgrade-dialog-buy")).toBeInViewport({ ratio: 1 });
  await page.goBack();
  await expect(page.locator(".upgrade-dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Tastiera comoda · Dettagli · livello 0/ })).toBeVisible();
  await page.goBack();
  await expect(branch).toHaveAttribute("aria-expanded", "false");
  await page.goBack();
  await expect(page.locator(".gym-scene")).toBeVisible();
});

test("il primo incasso lascia tempo per comprare prima di assegnare lo Staff", async ({ page }) => {
  const state = createProgressedGameSave();
  // Admin-created members do not count as successful trials.
  state.statistics.membersEnrolled = 1;
  state.tutorial.skippedSceneIds = state.tutorial.skippedSceneIds.filter(
    id => id !== "first-enrollment" && id !== "first-collaborator",
  );
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Continua").tap();
  await button(page, "Upgrade").tap();
  await button(page, "Continua").tap();
  await expect(page.locator(".tutorial-card")).toHaveCount(0);
  await page.getByRole("button", { name: /^Compra Tastiera comoda per/ }).tap();
  await expect(page.locator(".phone-upgrade-notice")).toContainText("Livello 1/5");
  await button(page, "Scuola").tap();
  await button(page, "Continua").tap();
  const select = page.getByLabel("Assegnazione", { exact: true }).first();
  await expect(select).toBeInViewport({ ratio: 1 });
  await expect.poll(() => select.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === element;
  })).toBe(true);
  await select.selectOption({ index: 1 });
  await expect(page.locator('[data-step="assign-first-collaborator"]')).toHaveCount(0);
});

test("dopo Compra tutto mostra le cifre mancanti e protegge i segreti", async ({ page }) => {
  const state = createProgressedGameSave();
  state.school.euros = 200;
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Upgrade").tap();
  await page.getByRole("button", { name: /^Compra tutto:/ }).tap();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("alertdialog").getByRole("button", { name: /^Compra / }).tap();
  await expect(page.locator(".phone-upgrade-price").first()).toBeDisabled();
  await expect(page.locator(".phone-upgrade-price").first()).toContainText("Mancano");
  await button(page, "Tutti i rami").tap();
  await page.getByRole("button", { name: /^Percorsi Segreti/ }).tap();
  await expect(page.locator(".phone-upgrade-group[data-branch=secrets]")).not.toContainText("ToccoDiGilo");
  await button(page, "Percorso segreto · Indizio").first().tap();
  await expect(page.getByRole("dialog")).toContainText("Indizio");
  await expect(page.locator(".upgrade-dialog-buy")).toHaveCount(0);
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

test("Eventi tiene fisso il Porto e conserva elenco, filtro e pausa alla chiusura dei dettagli", async ({ page }) => {
  const state = createProgressedGameSave();
  state.school.fame = 100;
  state.unlocks.collaborators = true;
  state.collaboratorManagement.aggregateViewUnlocked = true;
  state.moments.seen.push("council");
  state.upgrades["event-multiverse"] = 1;
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Eventi").tap();
  const port = page.locator(".events-view .port-event");
  const list = page.locator(".event-list");
  const month = page.locator(".phone-month");
  const dialog = page.locator(".phone-event-dialog");
  await expect(port).toBeVisible();
  const portTop = await port.evaluate(el => el.getBoundingClientRect().top);
  await list.evaluate(el => { el.scrollTop = el.scrollHeight; });
  const offset = await list.evaluate(el => el.scrollTop);
  expect(offset).toBeGreaterThan(0);
  expect(await port.evaluate(el => el.getBoundingClientRect().top)).toBe(portTop);
  await list.locator(".phone-event-heading button").last().tap();
  await expect(dialog.getByRole("meter", { name: "Potenziale" })).toBeVisible();
  await expect(month).toHaveAccessibleName(/in pausa/);
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(month).not.toHaveAccessibleName(/in pausa/);
  expect(await list.evaluate(el => el.scrollTop)).toBe(offset);

  await list.evaluate(el => { el.scrollTop = 0; });
  await button(page, "Partecipa gratis").tap();
  const filter = page.locator(".phone-event-stats button");
  await filter.tap();
  await expect(list.getByRole("article")).toHaveCount(1);
  await month.tap();
  await button(page, "Pausa").tap();
  await button(page, "Volantinaggio").tap();
  await dialog.getByRole("button", { name: /Altra copia/ }).tap();
  await expect(dialog).toContainText("−25%");
  await button(page, "Avvia copia").tap();
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await expect(list).toContainText("In corso ×2");
  await expect(month).toHaveAccessibleName(/in pausa/);
  await expectFit(page);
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

test("il mese riunisce pausa e velocità senza interferire con Jukebox e giornata", async ({ page }) => {
  const state = createProgressedGameSave();
  state.upgrades.jukebox = 1;
  state.upgrades["time-is-money"] = 4;
  await installGameSave(page, state);
  await page.goto("/");
  const bar = page.locator(".title-bar");
  const month = bar.locator(".phone-month");
  const menu = page.getByRole("dialog", { name: "Tempo di gioco" });
  await bar.locator(".jukebox-trigger").tap();
  await expect(page.getByRole("dialog", { name: "Jukebox delle Onde" })).toBeVisible();
  await button(page, "Chiudi Jukebox").tap();
  await expect(bar.locator(".title-pause, .title-speed")).toHaveCount(0);
  await month.tap();
  await expect(menu.locator(".phone-speeds button")).toHaveText(["1×", "2×", "3×", "4×", "5×"]);
  await button(page, "3×").tap();
  await expect(menu).toBeHidden();
  await expect(month).toContainText("3×");
  await month.tap();
  await button(page, "Pausa").tap();
  await expect(month).toHaveAccessibleName(/in pausa, velocità 3×/);
  await month.tap();
  await button(page, "2×").tap();
  await expect(month).toHaveAccessibleName(/in pausa, velocità 2×/);
  await expect(button(page, "2×")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Riprendi").tap();
  await expect(menu).toBeHidden();
  await expect(month).not.toHaveAccessibleName(/in pausa/);
  await expect(bar.locator(".month-dial")).toBeVisible();
  await expect(bar.locator(".title-equipment-toggle")).toHaveText("6/6");
  await bar.locator(".day-panel-toggle").tap();
  await expect(page.locator(".day-panel")).toBeVisible();
  await expectFit(page);
});

test("la barra compatta apre riepilogo, contatti e iscritti anche prima delle accelerazioni", async ({ page }) => {
  await openSchool(page);
  const bar = page.locator(".title-bar");
  const people = bar.locator(".phone-people");
  await expect(people).toHaveAccessibleName(/Iscritti attivi: 20, Contatti in attesa di email:/);
  await bar.locator(".phone-month").tap();
  await expect(bar.locator(".phone-speeds button")).toHaveText(["1×"]);
  await button(page, "Riepilogo").tap();
  const summary = page.getByRole("dialog", { name: "Riepilogo scuola" });
  await expect(summary).toContainText("Iscritti attivi");
  await page.goBack();
  await expect(summary).toBeHidden();
  await people.tap();
  await bar.getByRole("button", { name: /^Contatti in attesa di email/ }).tap();
  const queue = page.getByRole("dialog", { name: /^Contatti/ });
  await expect(queue).toBeVisible();
  await page.goBack();
  await expect(queue).toBeHidden();
  await people.tap();
  await bar.getByRole("dialog").getByRole("button", { name: /^Iscritti attivi/ }).tap();
  await expect(page.getByRole("heading", { name: "Iscritti attivi" })).toBeVisible();
  await expectFit(page);
});

test("in palestra il ritratto apre i dettagli e un solo allievo affianca il progresso", async ({ page }) => {
  const state = createProgressedGameSave();
  state.upgrades["sis-accreditation"] = 1;
  state.contacts = state.contacts.filter(c => c.status === "enrolled" && c.rarity !== "legendary");
  state.school.activeMembers = state.contacts.length;
  const [teacher, student] = state.contacts;
  state.collaborators = [{
    id: "teacher", contactId: teacher.id, displayName: "Andrea Simonazzi", joinedAt: state.createdAt,
    rarity: "ultra-rare", assignment: "instructor", forms: ["form-1"], instructorForms: ["form-1"],
    lastFormTrainingYear: 0, formBranchPreferences: [], mastery: createInitialCollaboratorMastery(),
  }];
  student.training = {
    formId: "form-1", instructorId: "teacher", startedAt: state.createdAt, completesAt: state.createdAt + 60_000,
  };
  await installGameSave(page, state);
  await page.goto("/");
  const portrait = page.locator(".collaborator-table .collaborator-arena");
  await expect(portrait).toContainText("Andrea Simonazzi");
  await expect(portrait.locator(".collaborator-mastery-level")).toBeVisible();
  const trainee = page.locator(".card-student");
  await expect(trainee.locator("button")).toContainText(`${student.firstName} ${student.lastName}`);
  const ring = await trainee.getByRole("progressbar").boundingBox();
  const name = await trainee.locator(".game-title").boundingBox();
  expect(name!.x + name!.width).toBeLessThanOrEqual(ring!.x);
  await portrait.tap({ position: { x: 30, y: 40 } });
  await expect(page.locator(".collaborator-detail-drawer")).toBeVisible();
});

for (const count of [2, 7]) {
  test(`dispone ${count} collaboratori su due colonne anche a 320 px`, async ({ page }) => {
    const state = createProgressedGameSave();
    state.upgrades["sis-accreditation"] = 1;
    state.upgrades["project-x"] = 1;
    state.upgrades["promiscuous-instructor"] = 5;
    // Un Leggendario casuale verrebbe reclutato e con otto si aprirebbe il Consiglio.
    state.contacts = state.contacts.filter(c => c.status === "enrolled" && c.rarity !== "legendary");
    state.school.activeMembers = state.contacts.length;
    state.collaborators = state.contacts.slice(0, count).map((contact, i) => ({
      id: `staff-${contact.id}`, contactId: contact.id, displayName: i ? "Alessandra De Santis" : "Lorenzo Todaro",
      joinedAt: state.createdAt, rarity: "ultra-rare", assignment: "instructor",
      forms: ["form-1", "course-x", "form-2", "course-y"], instructorForms: ["form-1"],
      formBranchPreferences: [], mastery: createInitialCollaboratorMastery(),
    }));
    for (const student of state.contacts.slice(-6)) {
      student.training = {
        formId: "form-1", instructorId: state.collaborators[0].id,
        startedAt: state.createdAt, completesAt: state.createdAt + 60_000,
      };
    }
    await installGameSave(page, state);
    await page.goto("/");
    const cards = page.locator(".collaborator-table .collaborator-row");
    await expect(cards).toHaveCount(count);
    await expect(page.getByRole("progressbar", { name: "Verso il Consiglio delle Onde" }))
      .toHaveAttribute("aria-valuenow", String(count));
    await expect(page.locator(".collaborator-table > *")).toHaveCount(count);
    await page.evaluate(() => document.fonts.ready);
    const boxes = await cards.evaluateAll(rows => rows.map(row => {
      const { top, left, right } = row.getBoundingClientRect();
      return { top, left, right, overflow: row.scrollWidth - row.clientWidth };
    }));
    expect(boxes[0].top).toBe(boxes[1].top);
    expect(boxes[0].right).toBeLessThan(boxes[1].left);
    expect(boxes.every(box => box.overflow === 0)).toBe(true);
    const students = cards.first().locator(".card-student button");
    await expect(students).toHaveCount(6);
    await students.last().tap();
    await expect(students.last()).toHaveAttribute("aria-expanded", "true");
    await expectFit(page);
    await cards.last().locator(".collaborator-arena").tap();
    const sheet = page.getByRole("dialog", { name: "Scheda collaboratore" });
    await expect(sheet.locator(".collaborator-official-stats > span")).toContainText(["Arena", "Stile"]);
    await expect(sheet.locator(".form-path-map")).toBeVisible();
    await expectFit(page);
  });
}

test("i vecchi acquisti mostrano i bonus nei dettagli della Maestria senza Turni", async ({ page }) => {
  const state = createProgressedGameSave();
  state.unlocks.collaborators = true;
  state.upgrades["collaborator-shifts"] = 2;
  state.upgrades["operational-priorities"] = 1;
  state.collaborators = ["Ada Bianchi", "Aldo Rossi"].map((displayName, i) => ({
    id: `writer-${i}`, contactId: state.contacts[i].id, displayName, joinedAt: state.createdAt + i,
    forms: [], instructorForms: [], formBranchPreferences: [], assignment: "writing", rarity: "ultra-rare",
    mastery: { writing: i ? 7200 : 0, events: 0, equipment: 0, instructor: 0 },
  }));
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Dettagli di Ada Bianchi").tap();
  const details = page.locator(".collaborator-mastery");
  await details.locator("summary").tap();
  await expect(details.getByText("Tutoraggio · +40% esperienza")).toBeVisible();
  await expect(details.getByText("Scuola di eccellenza · +2% produttività")).toBeVisible();
  await expect(page.locator(".shift-control")).toHaveCount(0);
  await expectFit(page);
});

test("in palestra le barre di impegno restano disponibili senza la sezione Turni", async ({ page }) => {
  const state = createProgressedGameSave();
  state.unlocks.collaborators = true;
  state.collaboratorManagement.aggregateViewUnlocked = true;
  state.moments.seen.push("council");
  state.upgrades["collaborator-shifts"] = 2;
  state.upgrades["operational-priorities"] = 1;
  await installGameSave(page, state);
  await page.goto("/");
  const gym = page.locator(".phone-gym-hero");
  await expect(gym.getByRole("button", { name: "Corsi" })).toBeVisible();
  await expect(gym.getByRole("button", { name: "Iscritti" })).toBeVisible();
  await expect(page.locator(".phone-sector-grid .sector-scene")).toHaveCount(3);
  const scene = page.locator('.phone-sector-card[data-sector="events"] .sector-scene');
  const bounds = await scene.boundingBox();
  if (!bounds) throw new Error("Scena Eventi mancante");
  await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await expect(page.getByRole("dialog", { name: "Eventi" })).toBeVisible();
  await page.goBack();
  await expect(scene).toBeVisible();
  await page.locator(".automatic-assignment input").tap();
  await page.getByRole("button", { name: /Impegno di Eventi/ }).tap();
  const levels = page.getByRole("dialog", { name: "Livelli dei settori" });
  await levels.getByRole("radio", { name: "Eventi: livello 5" }).tap();
  await page.goBack();
  await expect(levels).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Impegno di Eventi: 5 su 5/ })).toBeVisible();
  await expect(page.locator(".shift-control")).toHaveCount(0);
  await expect(page.getByText(/^(Turni|Turni e precedenza|Precedenza)$/)).toHaveCount(0);
  await expectFit(page);
  await button(page, "Corsi").tap();
  await expect(page.locator(".instructor-sector-card")).toBeVisible();
  await button(page, "Eventi").tap();
  await expect(page.locator(".events-view .port-event")).toBeVisible();
});

test("da Corsi avvia la formazione e prenota la SIS senza aprire il Centro didattico", async ({ page }) => {
  const state = createProgressedGameSave();
  state.unlocks.collaborators = true;
  state.collaboratorManagement.aggregateViewUnlocked = true;
  state.collaboratorManagement.targets.instructor = 2;
  state.automation.autoTeachingEnabled = false;
  state.moments.seen.push("council");
  state.upgrades["sis-accreditation"] = 1;
  state.collaborators = ["Paola Bianchi", "Valerio Rossi"].map((displayName, i) => ({
    id: `teacher-${i}`, contactId: `teacher-contact-${i}`, displayName, joinedAt: state.createdAt + i,
    forms: ["form-1", "form-2", "course-y"], instructorForms: i ? ["form-1", "form-2"] : ["form-1", "course-y"],
    assignment: "instructor", rarity: "ultra-rare", formBranchPreferences: [],
    mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
  }));
  await installGameSave(page, state);
  await page.goto("/");
  await expect(button(page, "Corsi")).toBeVisible();
  await button(page, "Corsi").tap();
  await expect(page.locator(".instructor-sector-card > .iscene:first-child")).toBeInViewport({ ratio: 1 });
  const planner = page.getByRole("region", { name: "Organizza corsi" });
  const instructor = planner.getByRole("group", { name: "Corsi Istruttori" });
  const technician = planner.getByRole("group", { name: "Corsi Tecnici SIS" });
  await expect(planner).not.toContainText(/Paola|Valerio/);
  await instructor.getByRole("button", { name: "Forma 2" }).tap();
  await technician.getByRole("button", { name: "Forma 2" }).tap();
  await instructor.getByRole("button", { name: /Abilita.*625/ }).tap();
  await technician.getByRole("button", { name: /Prenota.*2.500/ }).tap();
  await expect(technician).toContainText("Tecnici SIS 1");
  await expect(planner).not.toContainText(/Paola|Valerio/);
  const panel = page.locator(".collaborator-sector-panel");
  await expect(panel).toHaveCount(0);
  await expectFit(page);
  await button(page, "Centro didattico").tap();
  await expect(panel.getByRole("status", { name: /prenotato: Forma 2/ })).toBeVisible();
  await expect(panel.locator(".is-instructor-training").getByRole("progressbar")).toBeVisible();
  await panel.locator(".is-technician-training").getByRole("button", { name: /Formazione per/ }).tap();
  await expect(panel.getByRole("listbox")).toBeInViewport({ ratio: 1 });
  await page.goBack();
  await expect(panel.getByRole("listbox")).toBeHidden();
  for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => panel.locator(".sector-panel-content").evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  }
  await page.goBack();
  await expect(panel).toHaveCount(0);
  await expect(planner).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  const left = await instructor.boundingBox();
  const right = await technician.boundingBox();
  if (!left || !right) throw new Error("Mancano le colonne dei corsi");
  expect(left.y).toBe(right.y);
  expect(left.x + left.width).toBeLessThan(right.x);
  await expect(planner.getByRole("button", { name: /^Max/ })).toHaveCount(0);
});

test("da Corsi l’Ufficio aggiorna la proposta dopo ogni tocco e Max completa i due ruoli", async ({ page }) => {
  const state = createProgressedGameSave();
  state.unlocks.collaborators = true;
  state.collaboratorManagement.aggregateViewUnlocked = true;
  state.collaboratorManagement.targets.instructor = 4;
  state.automation.autoTeachingEnabled = false;
  state.moments.seen.push("council");
  state.upgrades["sis-accreditation"] = 1;
  state.upgrades["training-office"] = 1;
  state.collaborators = Array.from({ length: 4 }, (_, i) => ({
    id: `teacher-${i}`, contactId: `teacher-contact-${i}`, displayName: `Persona ${i}`, joinedAt: state.createdAt + i,
    forms: ["form-1", "form-2"], instructorForms: i < 2 ? [] : ["form-1", "form-2"],
    assignment: "instructor", rarity: "ultra-rare", lastFormTrainingYear: 0, formTrainingYearCount: 1,
    formBranchPreferences: [], mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
  }));
  await installGameSave(page, state);
  await page.goto("/");
  await button(page, "Corsi").tap();
  const planner = page.getByRole("region", { name: "Organizza corsi" });
  const instructor = planner.getByRole("group", { name: "Corsi Istruttori" });
  const technician = planner.getByRole("group", { name: "Corsi Tecnici SIS" });
  const panel = page.locator(".collaborator-sector-panel");
  await expect(button(page, "Ufficio formazione")).toHaveCount(0);
  await expect(planner.getByRole("group", { name: "Scegli la Forma" })).toHaveCount(0);
  await expect(planner).not.toContainText("Persona");
  await expect(instructor).toContainText("Istruttori 2");
  await expect(technician).toContainText("Tecnici SIS 2");
  await instructor.getByRole("button", { name: /Abilita F1.*125/ }).tap();
  await expect(instructor).toContainText("Istruttori 1");
  await expect(instructor.getByRole("button", { name: /Abilita F2.*625/ })).toBeEnabled();
  await technician.getByRole("button", { name: /Prenota F1.*500/ }).tap();
  await expect(technician).toContainText("Tecnici SIS 1");
  await expect(technician.getByRole("button", { name: /Prenota F2.*2.500/ })).toBeEnabled();
  const maxInstructor = instructor.getByRole("button", { name: /^Max/ });
  const maxSIS = technician.getByRole("button", { name: /^Max/ });
  await expectFit(page);
  await maxInstructor.tap();
  await expect(maxInstructor).toBeDisabled();
  await maxSIS.tap();
  await expect(maxSIS).toBeDisabled();
  await expect(instructor).toContainText("Istruttori 0");
  await expect(technician).toContainText("Tecnici SIS 0");
  await expect(technician.getByRole("status")).toHaveText("2 prenotati");
  await expect(panel).toHaveCount(0);
  await expectFit(page);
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
  const first = page.locator(".member-card").first();
  await expect(first.locator(".member-card-training")).toHaveCount(0);
  await first.locator(".member-expand").tap();
  await expect(first.locator(".member-card-training")).toBeVisible();
  await first.locator(".member-expand").tap();
  await page.locator(".list-filter-toggle").first().tap();
  await expect(page.locator(".member-view-switch")).toBeVisible();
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
