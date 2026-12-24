import { expect, test, type Page } from "@playwright/test";
import { GADGET_MINIGAME_DIFFICULTIES } from "../../src/content/gadgets";
import { createInitialCollaboratorMastery } from "../../src/content/mastery";
import { createGadgetRhythmNotes } from "../../src/game/gadgetMinigame";
import type { Contact } from "../../src/game/types";
import { STORAGE_KEYS } from "../../src/shared/storageKeys";
import {
  createProgressedGameSave,
  E2E_PLAYER_NAME,
  installGameSave,
  readStoredGameSave,
} from "./support/gameSave";

const runtimeErrors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  runtimeErrors.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
});

test.afterEach(async ({ page }) => {
  expect(runtimeErrors.get(page) ?? [], "Errori runtime nella pagina").toEqual([]);
});

async function openProgressedGame(page: Page, pause = true) {
  const state = createProgressedGameSave();
  await installGameSave(page, state);
  await page.goto("/");
  await expect(page.getByText(`Profilo: ${E2E_PLAYER_NAME}`)).toBeVisible();
  if (pause) {
    await page.getByRole("button", { name: "Pausa" }).click();
    await expect(page.getByRole("button", { name: "Riprendi" })).toBeVisible();
  }
  return state;
}

async function saveNow(page: Page) {
  await page.getByRole("button", { name: "Impostazioni", exact: true }).click();
  await page.getByRole("button", { name: "Salva ora" }).click();
  await expect(page.getByRole("heading", { name: "Partita salvata" })).toBeVisible();
}

test("avvia una nuova partita e rende interattivo il tutorial di scrittura", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => localStorage.setItem("ludoclicker.day-panel-open", "true"));
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Come ti chiami?" })).toBeVisible();
  await page.getByRole("textbox", { name: "Come ti chiami?" }).fill("Andrea Test");
  await page.getByRole("button", { name: "Inizia" }).click();

  await expect(page.getByRole("dialog", { name: "Il primo giorno da Preside" })).toBeVisible();
  await page.getByRole("button", { name: "Continua", exact: true }).click();
  // On mobile the story stays in the welcome email and the first tap opens the draft.
  const firstInvite = page.getByRole("status", { name: "Invia la tua prima mail" });
  await expect(firstInvite).toBeVisible();
  await expect(firstInvite).toContainText("più dita");

  const composer = page.getByRole("button", {
    name: "Corpo del messaggio. Tocca per continuare a scrivere.",
  });
  const card = await firstInvite.boundingBox();
  const draft = await composer.boundingBox();
  if (!card || !draft) throw new Error("Tutorial o bozza non visibile");
  expect(card.y + card.height).toBeLessThanOrEqual(draft.y);
  await page.keyboard.press("A");
  await composer.click();
  await expect(page.getByText(/2 \/ \d+ caratteri/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Eventi", exact: true })).toHaveCount(0);
});

test("una seconda scheda non segnala un’interruzione della partita ancora aperta", async ({ page }) => {
  await openProgressedGame(page);
  const activeSession = (tab: Page) => tab.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key) ?? "null");
    return stored?.status === "running" ? stored.sessionId as string : null;
  }, STORAGE_KEYS.crashSession);
  await expect.poll(() => activeSession(page)).toBeTruthy();
  const previous = await activeSession(page);
  const other = await page.context().newPage();
  await other.goto("/");
  await expect(other.getByText(`Profilo: ${E2E_PLAYER_NAME}`)).toBeVisible();
  await page.close();
  await expect.poll(async () => {
    const active = await activeSession(other);
    return active !== null && active !== previous;
  }).toBe(true);
  expect(await other.evaluate(key => localStorage.getItem(key), STORAGE_KEYS.crashReport)).toBeNull();
  await other.close();
});

test("aprire la bozza dalla lista riattiva subito la tastiera anche con invio automatico", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const state = createProgressedGameSave();
  state.automation.autoSendEmails = true;
  await installGameSave(page, state);
  await page.goto("/");
  await page.getByRole("button", { name: "Posta", exact: true }).click();
  await page.getByRole("button", { name: /Bozza per .*Apri e scrivi la bozza/ }).click();
  await expect(page.getByRole("button", { name: /Corpo del messaggio/ })).toBeFocused();
  await page.keyboard.press("a");
  await expect(page.getByText(/^1 \/ \d+ caratteri/)).toBeVisible();
});

test("ripete il primo invito senza modificare la partita e rispetta la pausa manuale", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openProgressedGame(page);
  await saveNow(page);
  const before = await readStoredGameSave(page);
  const replay = page.getByRole("button", { name: "Rivedi il tutorial" });
  await replay.click();
  await expect(page.getByRole("dialog", { name: "Il primo giorno da Preside" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(replay).toBeVisible();
  await replay.click();
  for (let step = 0; step < 3; step++) {
    await page.getByRole("button", { name: "Continua", exact: true }).click();
  }
  const draft = page.getByRole("dialog", { name: "Invia la tua prima mail" });
  await draft.getByRole("checkbox", { name: "Invio automatico" }).uncheck();
  await draft.getByRole("button", { name: /Corpo del messaggio/ }).click();
  const progress = draft.getByText(/^1 \/ \d+ caratteri/);
  const total = Number((await progress.textContent())?.match(/\/ (\d+) caratteri/)?.[1]);
  await page.keyboard.type("a".repeat(total - 1));
  await draft.getByRole("button", { name: "Invia", exact: true }).click();
  await page.getByRole("button", { name: "Torna alla partita" }).click();
  await expect(page.getByRole("button", { name: "Riprendi" })).toBeVisible();
  await saveNow(page);
  const after = await readStoredGameSave(page);
  expect(after.emails.map((e) => [e.id, e.status, e.revealedCharacters]))
    .toEqual(before.emails.map((e) => [e.id, e.status, e.revealedCharacters]));
  expect(after.statistics).toEqual(before.statistics);
  expect(after.tutorial).toEqual(before.tutorial);
  expect(after.school.fundsHistory).toEqual(before.school.fundsHistory);
});

test("azzera da Posta inviata in pausa e conta il primo invito senza dover riprendere", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1536, height: 900 });
  await openProgressedGame(page);
  await page.getByRole("button", { name: "Posta", exact: true }).click();
  await page.getByRole("button", { name: "Posta inviata", exact: true }).click();
  await page.getByRole("button", { name: "Impostazioni", exact: true }).click();
  await page.getByRole("button", { name: "Azzera partita" }).click();
  await page.getByRole("button", { name: "Azzera definitivamente" }).click();

  await page.getByRole("textbox", { name: "Come ti chiami?" }).fill("Nuovo preside");
  await page.getByRole("button", { name: "Inizia" }).click();
  for (let step = 0; step < 3; step += 1) {
    await page.getByRole("button", { name: "Continua", exact: true }).click();
  }
  await expect(page.getByRole("status", { name: "Invia la tua prima mail" })).toBeVisible();
  await page.keyboard.press("a");
  await page.getByRole("button", { name: /Corpo del messaggio/ }).click();
  const progress = page.getByText(/^2 \/ \d+ caratteri/);
  await expect(progress).toBeVisible();
  const total = Number((await progress.textContent())?.match(/\/ (\d+) caratteri/)?.[1]);
  expect(total).toBeGreaterThan(2);
  await page.keyboard.type("a".repeat(total - 2));
  await expect(page.getByRole("button", { name: "Pausa", exact: true })).toBeVisible();
  await expect(page.locator(".short-goal-footer")).toContainText("1/3");
});

test("il tutorial Spade si completa a 320 px e il menu resta utilizzabile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const state = createProgressedGameSave();
  state.tutorial.skippedSceneIds = state.tutorial.skippedSceneIds.filter((id) => id !== "sword-purchase");
  state.equipment.damagedSwords = 1;
  state.equipment.availableSwords = 5;
  await installGameSave(page, state);
  await page.goto("/");

  const next = page.getByRole("button", { name: "Continua", exact: true });
  await next.click();
  await expect(page.getByRole("status", { name: "Apri il menu delle spade" })).toBeVisible();
  const swords = page.getByRole("button", { name: /Spade disponibili:/ });
  await expect(swords).toBeInViewport({ ratio: 1 });
  await swords.click();
  const panel = page.getByRole("dialog", { name: "Spade della scuola" });
  await expect(panel).toBeInViewport({ ratio: 1 });
  const tutorial = page.getByRole("dialog", { name: "Spade nuove" });
  await expect(tutorial).toBeVisible();
  await panel.getByRole("button", { name: /Ripara tutto/ }).click();
  await expect(swords).toHaveAccessibleName(/6 su 6; 0 rotte/);
  await expect(tutorial).toBeVisible();
  await expect(panel.getByRole("button", { name: "Spade in ordine" })).toBeDisabled();
  await next.click();
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await swords.click();
  await expect(panel).toBeVisible();
  await expect(swords).toHaveAccessibleName(/6 su 6; 0 rotte/);
});

for (const { width, height, theme } of [
  { width: 320, height: 568, theme: "dark" },
  { width: 1440, height: 900, theme: "light" },
]) {
  test.describe(`Menu Spade a ${width} px`, () => {
    const phone = width === 320;
    test.use({ viewport: { width, height }, hasTouch: phone, isMobile: phone });

    test("riparazione, acquisto e quantità restano fermi durante le pressioni ripetute", async ({ page }) => {
      const state = createProgressedGameSave();
      state.school.euros = 1_000_000;
      state.upgrades["official-supplier"] = 1;
      state.lightInflation.priceMultiplier = 8;
      state.equipment.damagedSwords = 1;
      state.equipment.availableSwords = 5;
      state.unlocks.collaborators = true;
      state.moments.seen.push("council");
      state.collaborators = [{
        id: "repair", contactId: state.contacts[0].id, displayName: "Addetto", joinedAt: state.createdAt,
        forms: [], instructorForms: [], formBranchPreferences: [], assignment: "equipment",
        mastery: createInitialCollaboratorMastery(), rarity: "ultra-rare",
      }];
      await installGameSave(page, state);
      await page.addInitScript(({ key, theme }) => localStorage.setItem(key, theme), { key: STORAGE_KEYS.theme, theme });
      await page.goto("/");
      const swords = page.getByRole("button", { name: /Spade disponibili:/ });
      await swords.click();
      const panel = page.getByRole("dialog", { name: "Spade della scuola" });
      await expect(panel).toContainText("per spada");
      await page.evaluate(() => document.fonts.ready);
      const positions = () => panel.getByRole("button").evaluateAll(buttons => buttons.map(button => {
        const { x, y, width, height } = button.getBoundingClientRect();
        return { x, y, width, height };
      }));
      const initial = await positions();
      const [repair, buy, quantity] = initial;
      const press = ({ x, y, width, height }: typeof buy) => phone
        ? page.touchscreen.tap(x + width / 2, y + height / 2)
        : page.mouse.click(x + width / 2, y + height / 2);

      await press(quantity);
      await press(quantity);
      await expect(panel.getByRole("button", { name: /Acquista 100 spade/ })).toBeVisible();
      expect(await positions()).toEqual(initial);
      await press(repair);
      await expect(panel.getByRole("button", { name: "Spade in ordine" })).toBeDisabled();
      expect(await positions()).toEqual(initial);
      await press(repair);
      await press(buy);
      await press(buy);
      await expect(swords).toHaveAccessibleName(/206 su 206; 0 rotte/);
    });
  });
}

test("l'elsa del menu Spade addebita solo i punti di usura anticipati nel preventivo", async ({ page }) => {
  const state = createProgressedGameSave();
  state.school.euros = 172.5;
  state.equipment.wear = 94;
  await installGameSave(page, state);
  await page.goto("/");
  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  await page.getByRole("button", { name: "Dettaglio delle spade" }).click();
  const panel = page.getByRole("dialog", { name: "Spade della scuola" });
  const repair = panel.getByRole("button", { name: /Riparazione parziale · 172\s€/ });
  await expect(repair).toHaveAccessibleDescription(/86 pt su 94.*Saldo residuo 0,50/);
  await repair.locator(".school-saber-grip").click();
  await expect(panel).toContainText("8 pt di usura");
  await expect(panel.getByRole("button", { name: /Servono 2/ })).toBeDisabled();
  const funds = page.getByRole("button", { name: /Fondi: 0,50/ });
  await expect(funds).toContainText("0,50 €");
  await funds.click();
  const movement = page.getByRole("listitem").filter({ hasText: "Riparazione · 86 pt di usura" });
  await expect(movement).toContainText("−172,00 €");
  await expect(movement).toContainText("Saldo 0,50 €");
});

test("in Modalità Outlook il tutorial parte senza caricare la palestra", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => localStorage.setItem("ludoclicker.theme", "light"));
  const introAssets: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/assets/intro/")) introAssets.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("textbox", { name: "Come ti chiami?" }).fill("Elena");
  await page.getByRole("button", { name: "Inizia" }).click();

  const greeting = page.getByRole("dialog", { name: "Il primo giorno da Preside" });
  await expect(greeting).toContainText("Ciao Elena");
  await expect(greeting.getByRole("button", { name: "Continua" })).toBeFocused();
  await expect(page.getByText("Caricamento in corso")).toHaveCount(0);
  expect(introAssets).toEqual([]);
});

test("F9 durante la palestra passa a Outlook e lascia attivo il tutorial", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("textbox", { name: "Come ti chiami?" }).fill("Andrea");
  await page.keyboard.press("Enter");
  const intro = page.getByRole("dialog", { name: "Il primo giorno nella sala in affitto" });
  await expect(intro).toBeVisible();
  await page.keyboard.press("F9");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(intro).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Il primo giorno da Preside" })).toContainText("Ciao Andrea");

  await page.keyboard.press("F9");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(intro).toHaveCount(0);
  await page.getByRole("button", { name: "Continua", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Chi siamo" })).toBeVisible();
});

test("in Modalità Onde si può saltare la palestra senza saltare il tutorial", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("textbox", { name: "Come ti chiami?" }).fill("Elena");
  await page.getByRole("button", { name: "Inizia" }).click();

  const intro = page.getByRole("dialog", { name: "Il primo giorno nella sala in affitto" });
  const greeting = page.getByRole("dialog", { name: "Il primo giorno da Preside" });
  await expect(intro.getByRole("button", { name: "Salta" })).toBeFocused();
  await expect(page.getByText("Caricamento in corso")).toBeVisible();
  await expect(greeting).toHaveCount(0);
  await intro.getByRole("button", { name: "Salta" }).click();
  await expect(greeting).toContainText("Ciao Elena");
  await expect(greeting.getByRole("button", { name: "Continua" })).toBeFocused();

  await page.reload();
  await expect(greeting).toContainText("Ciao Elena");
  await expect(intro).toHaveCount(0);
});

test("il rientro dalla palestra riattiva il primo passo del tutorial", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("textbox", { name: "Come ti chiami?" }).fill("Andrea");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Il primo giorno nella sala in affitto" })).toBeVisible();
  // Finish the camera move without making the suite wait for the full shot.
  await page.locator(".pov-camera").evaluate((camera) => {
    for (const plane of camera.children) {
      for (const animation of plane.getAnimations()) animation.finish();
    }
  });
  await expect(page.getByRole("dialog", { name: "Il primo giorno da Preside" })).toBeVisible();
  await page.getByRole("button", { name: "Continua", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Chi siamo" })).toBeVisible();
});

test("in Modalità Onde le card del tutorial prendono il colore di chi parla", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The Onde card rule is more specific than a bare voice rule: dialog and objective must still show A.N.D.E.R.'s red.
  await page.addInitScript(() => localStorage.setItem("ludoclicker.theme", "dark"));
  await page.goto("/");
  await page.getByRole("textbox", { name: "Come ti chiami?" }).fill("Andrea Test");
  await page.getByRole("button", { name: "Inizia" }).click();
  const card = page.locator(".tutorial-card");
  await expect(card).toHaveCSS("border-top-color", "rgb(232, 18, 28)");
  for (let step = 0; step < 3; step += 1) {
    await page.getByRole("button", { name: "Continua", exact: true }).click();
  }
  await expect(page.getByRole("status", { name: "Invia la tua prima mail" })).toBeVisible();
  await expect(card).toHaveCSS("border-left-color", "rgb(232, 18, 28)");
});

test("il tutorial della Forma 1 riapre Scuola se l'Istruttore è già assegnato", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const state = createProgressedGameSave();
  state.tutorial.skippedSceneIds = state.tutorial.skippedSceneIds.filter((id) => id !== "forms-teaching");
  state.collaborators[0].assignment = "instructor";
  await installGameSave(page, state);
  await page.goto("/");

  await expect(page.getByRole("dialog", { name: "Dieci iscritti" })).toBeVisible();
  for (let step = 0; step < 4; step += 1) {
    await page.getByRole("button", { name: "Continua", exact: true }).click();
  }

  await expect(page.getByRole("status", { name: "Fagli imparare la Forma 1 da Istruttore" })).toBeVisible();
  const staff = page.getByRole("region", { name: "Collaboratori delle Onde" });
  const course = staff.getByRole("button", { name: "Impara e abilita · Gratis" });
  await expect(course).toBeInViewport({ ratio: 1 });
  await expect(course).toHaveAttribute("data-tutorial-pointer", "true");
  await course.click();
  await expect(page.getByRole("dialog", { name: "Gli Ander Games" })).toBeVisible();
});

test("carica il salvataggio predefinito e apre tutte le aree sbloccate", async ({ page }) => {
  const state = createProgressedGameSave();
  // Twenty new members alone do not qualify the school for tournaments.
  state.unlocks.tournaments = true;
  await installGameSave(page, state);
  await page.goto("/?admin=true");
  await expect(page.getByText(`Profilo: ${E2E_PLAYER_NAME}`)).toBeVisible();
  await page.getByRole("button", { name: "Pausa" }).click();

  await expect(page.getByLabel("Iscritti attivi: 20")).toBeVisible();
  await expect(page.locator('[aria-label^="Fondi:"]')).toHaveAttribute(
    "aria-label",
    /5\.000,00/,
  );

  const areas = [
    ["Eventi", "Eventi"],
    ["Scuola", "Scuola"],
    ["Tornei", "Tornei"],
    ["Upgrade", "Upgrade"],
    ["Impostazioni", "Impostazioni"],
    ["Admin", "Admin"],
  ] as const;

  for (const [buttonName, headingName] of areas) {
    await page.getByRole("button", { name: buttonName, exact: true }).click();
    await expect(page.getByRole("heading", { name: headingName, exact: true })).toBeVisible();
  }
});

test("completa il collaudo Gadget con controlli touch accessibili", async ({ page }) => {
  const state = createProgressedGameSave();
  state.school.euros = 50_000;
  state.unlocks.gadget = true;
  state.gadgets.products.wristband = {
    ...state.gadgets.products.wristband,
    unlocked: true,
    projectPurchased: true,
  };
  state.gadgets.minigame = {
    productId: "wristband",
    kind: "development",
    rarity: "common",
    seed: 12_345,
    previousQuality: 0,
    status: "ready",
  };
  await page.setViewportSize({ width: 390, height: 844 });
  await installGameSave(page, state);
  await page.goto("/");
  await expect(page.getByRole("group", { name: "Scuola" })).toBeVisible();

  const gadget = page.getByRole("button", { name: "Gadget", exact: true });
  if (!await gadget.isVisible()) await page.getByRole("button", { name: "Altro" }).click();
  await gadget.click();
  await page.getByRole("button", { name: "Avvia collaudo" }).click();

  const minigame = page.getByRole("dialog", { name: "Polsino" });
  await expect(minigame).toBeVisible();
  const laneControls = minigame.getByRole("button", { name: /^Corsia/ });
  await expect(laneControls).toHaveCount(4);
  for (let lane = 0; lane < 4; lane += 1) {
    const box = await laneControls.nth(lane).boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(50);
    expect(box?.height).toBeGreaterThanOrEqual(50);
  }

  const board = minigame.getByLabel("Quattro corsie del collaudo");
  // Anche lontano dal disco, entrambi i bordi della fascia devono attivare la corsia corretta.
  const lanesRespond = await laneControls.evaluateAll(buttons => {
    const strip = buttons[0].parentElement!.getBoundingClientRect();
    const width = strip.width / buttons.length;
    return buttons.map((button, lane) => [0.05, 0.95].every(offset => {
      const target = document.elementFromPoint(strip.x + (lane + offset) * width, strip.y + strip.height / 2);
      return target?.closest("button") === button;
    }));
  });
  expect(lanesRespond).toEqual([true, true, true, true]);
  const fallingNote = minigame.getByRole("button", { name: /^Nota corsia/ }).first();
  await expect(fallingNote).toBeVisible({ timeout: 4_000 });
  await expect
    .poll(async () => (await fallingNote.getAttribute("style")) ?? "")
    .not.toContain("--note-top: -6%");
  const spawnClass = await fallingNote.getAttribute("class");
  const spawnPosition = await fallingNote.getAttribute("style");
  const noteArrow = fallingNote.locator(".gadget-note-arrow .gadget-direction-icon");
  await expect(noteArrow).toBeVisible();
  const boardBox = await board.boundingBox();
  const noteBox = await fallingNote.boundingBox();
  const arrowBox = await noteArrow.boundingBox();
  expect(boardBox).not.toBeNull();
  expect(noteBox).not.toBeNull();
  expect(arrowBox?.width).toBeGreaterThanOrEqual(28);
  expect(arrowBox?.height).toBeGreaterThanOrEqual(28);
  expect(noteBox!.x + noteBox!.width / 2).toBeGreaterThan(boardBox!.x);
  expect(noteBox!.x + noteBox!.width / 2).toBeLessThan(boardBox!.x + boardBox!.width);

  await page.waitForTimeout(1_200);
  await expect(fallingNote).toHaveAttribute("class", spawnClass ?? "");
  expect(await fallingNote.getAttribute("style")).not.toBe(spawnPosition);

  await minigame.getByRole("button", { name: "Pausa collaudo" }).click();
  await expect(minigame.getByRole("button", { name: "Riprendi" })).toBeVisible();
  await minigame.getByRole("button", { name: "Abbandona il tentativo" }).click();
  await expect(page.getByText("La qualità massima resta al 0%.")).toBeVisible();
  // 15/10/2026: the collaudo puts the product on sale at once; the result only closes.
  await page.getByRole("button", { name: "Continua" }).click();

  await expect(page.getByText("Non vendibile")).toBeVisible();
  await expect(page.getByText("Venduti")).toBeVisible();
  await expect(page.getByText("Guadagnato")).toBeVisible();
});

test("mostra accordi su corsie diverse alle rarità Gadget più alte", async ({ page }) => {
  const earlyChordSeed = Array.from({ length: 500 }, (_, index) => index + 1).find((seed) => {
    const targetCounts = new Map<number, number>();
    for (const note of createGadgetRhythmNotes(seed, "secret-legendary")) {
      targetCounts.set(note.targetAtMs, (targetCounts.get(note.targetAtMs) ?? 0) + 1);
    }
    return [...targetCounts].some(
      ([targetAtMs, count]) =>
        count > 1 && targetAtMs <= GADGET_MINIGAME_DIFFICULTIES["secret-legendary"].travelMs + 600,
    );
  });
  expect(earlyChordSeed).toBeDefined();

  const state = createProgressedGameSave();
  state.unlocks.gadget = true;
  state.gadgets.products.wristband = {
    ...state.gadgets.products.wristband,
    unlocked: true,
    projectPurchased: true,
  };
  state.gadgets.minigame = {
    productId: "wristband",
    kind: "revision",
    rarity: "legendary",
    opportunityRarity: "secret-legendary",
    seed: earlyChordSeed!,
    previousQuality: 80,
    status: "ready",
  };
  await page.setViewportSize({ width: 1280, height: 820 });
  await installGameSave(page, state);
  await page.goto("/");

  await page.getByRole("button", { name: "Gadget", exact: true }).click();
  await page.getByRole("button", { name: "Avvia collaudo" }).click();

  const minigame = page.getByRole("dialog", { name: "Polsino" });
  await expect(minigame).toHaveClass(/rarity-secret-legendary/);
  const fallingNotes = minigame.getByRole("button", { name: /^Nota corsia/ });
  await expect
    .poll(
      async () =>
        fallingNotes.evaluateAll((elements) => {
          const groups = new Map<string, Set<string>>();
          for (const element of elements) {
            const htmlElement = element as HTMLElement;
            const top = htmlElement.style.getPropertyValue("--note-top");
            const left = htmlElement.style.getPropertyValue("--note-left");
            if (!top || top === "-6%") continue;
            const lanes = groups.get(top) ?? new Set<string>();
            lanes.add(left);
            groups.set(top, lanes);
          }
          return Math.max(0, ...[...groups.values()].map((lanes) => lanes.size));
        }),
      { timeout: 5_000 },
    )
    .toBe(2);

  await minigame.getByRole("button", { name: "Abbandona il tentativo" }).click();
});

test("completa e invia una mail senza invio automatico", async ({ page }) => {
  await openProgressedGame(page);
  await page.getByRole("button", { name: "Posta", exact: true }).click();
  await page.getByRole("button", { name: "Riprendi" }).click();

  const progressLabel = await page.getByText(/\d+ \/ \d+ caratteri/).textContent();
  const totalCharacters = Number(progressLabel?.match(/\/ (\d+) caratteri/)?.[1]);
  expect(totalCharacters).toBeGreaterThan(0);
  const composer = page.getByRole("button", {
    name: "Corpo del messaggio. Premi un tasto o fai clic per continuare a scrivere.",
  });
  await composer.click();
  const completedComposer = page.getByRole("button", {
    name: "Corpo del messaggio. Email completata. Premi Invia per spedirla.",
  });
  // Flusso writes more than one character per key: type until the draft is complete.
  for (let typed = 1; typed < totalCharacters && !(await completedComposer.isVisible()); typed += 1) {
    await page.keyboard.press("a");
  }
  await expect(completedComposer).toBeVisible();
  // Tasti e clic non la spediscono: serve il pulsante Invia.
  await completedComposer.click();
  await expect(completedComposer).toBeVisible();
  await page.getByRole("button", { name: "Invia", exact: true }).click();
  await expect(page.getByText(/Bozza per/).first()).toBeVisible();
  await page.getByRole("button", { name: "Posta inviata", exact: true }).click();
  await expect(page.locator(".sent-row")).toHaveCount(1);
});

test("avvia un evento e aggiorna il progresso usando il tempo reale del gioco", async ({
  page,
}) => {
  await openProgressedGame(page, false);
  await page.getByRole("button", { name: "Eventi", exact: true }).click();
  await page.getByRole("button", { name: "Partecipa gratis" }).click();

  const sparring = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Volantinaggio" }),
  });
  await expect(sparring.getByRole("button", { name: "Annulla" })).toBeVisible();
  // The progress fills the Annulla button itself.
  // The bar moves with a transform: its value is the --progress of the track.
  const fill = sparring.locator(".event-action-fill");
  const progress = async () => fill.evaluate((element) =>
    Number.parseFloat((element as HTMLElement).style.getPropertyValue("--progress")));
  const initialProgress = await progress();
  expect(initialProgress).not.toBeNaN();
  await expect.poll(progress, { timeout: 3_000 }).toBeGreaterThan(initialProgress);
});

test("gestisce direttamente l'organico aggregato dei collaboratori", async ({ page }) => {
  const state = createProgressedGameSave();
  const andrea = state.contacts.find((contact) => contact.specialProfileId === "andrea-simonazzi");
  if (!andrea) throw new Error("La fixture deve contenere Andrea Simonazzi");
  state.collaborators = Array.from({ length: 9 }, (_, index) => ({
    id: `aggregate-${index}`,
    contactId: index === 0 ? andrea.id : `aggregate-contact-${index}`,
    displayName:
      index === 0 ? `${andrea.firstName} ${andrea.lastName}` : `Collaboratore Aggregato ${index}`,
    joinedAt: state.createdAt + index,
    forms: [],
    instructorForms: [],
    formBranchPreferences: [],
    assignment: null,
    mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
    rarity: index === 0 ? ("legendary" as const) : ("ultra-rare" as const),
    specialProfileId: index === 0 ? ("andrea-simonazzi" as const) : undefined,
  }));
  state.unlocks.collaborators = true;
  state.collaboratorManagement.aggregateViewUnlocked = true;
  // The Consiglio scene is already seen: it now waits for «Chiudi» and would cover the page.
  state.moments = { seen: [...state.moments.seen, "council"], queue: [] };
  state.collaboratorManagement.targets = {
    writing: 0,
    events: 0,
    equipment: 0,
    instructor: 0,
  };
  await installGameSave(page, state);
  await page.goto("/");
  await expect(page.getByText(`Profilo: ${E2E_PLAYER_NAME}`)).toBeVisible();
  await page.getByRole("button", { name: "Scuola", exact: true }).click();

  const aggregateView = page.getByRole("region", {
    name: "Gestione aggregata dei collaboratori",
  });
  await expect(aggregateView).toBeVisible();
  await expect(aggregateView.getByText(/Preset/)).toHaveCount(0);
  await aggregateView.getByRole("button", { name: "Aumenta collaboratori in Redazione" }).click();
  await aggregateView.getByRole("button", { name: "Aumenta collaboratori in Redazione" }).click();
  await aggregateView.getByRole("button", { name: "Aumenta collaboratori in Eventi" }).click();
  await aggregateView.getByRole("button", { name: "Aumenta collaboratori in Istruttori" }).click();

  await aggregateView.getByRole("button", { name: "Centro didattico" }).click();
  const instructorPanel = page.getByRole("dialog", { name: "Istruttori" });
  await expect(instructorPanel).toBeVisible();
  await expect(
    instructorPanel.getByRole("button", {
      name: "Ordina collaboratori per Formazione Istruttore",
    }),
  ).toBeVisible();
  await expect(instructorPanel.getByLabel("Formazione Istruttore", { exact: true })).toBeVisible();
  await expect(
    instructorPanel.getByRole("button", {
      name: "Ordina collaboratori per Formazione Tecnici",
    }),
  ).toHaveCount(0);
  await instructorPanel.getByRole("button", { name: /^Filtri/ }).click();
  await expect(instructorPanel.getByRole("group", { name: "Rarità" })).toBeVisible();
  await instructorPanel.getByRole("button", { name: "Chiudi pannello Istruttori" }).click();

  const collaboratorCount = page.getByText(/\d+\/\d+ liberi/);
  await expect(collaboratorCount).toHaveText(/\d+\/\d+ liberi/);
  const countMatch = (await collaboratorCount.textContent())?.match(/(\d+)\/(\d+)/);
  expect(countMatch).not.toBeNull();
  expect(Number(countMatch?.[2]) - Number(countMatch?.[1])).toBe(4);
  await expect(
    aggregateView.locator(".collaborator-sector-card").filter({ hasText: "Redazione" }),
  ).toContainText("2");
  await expect(
    aggregateView.locator(".collaborator-sector-card").filter({ hasText: "Eventi" }),
  ).toContainText("1");
});

test("acquista un Upgrade, salva e mantiene il livello dopo il reload", async ({ page }) => {
  await openProgressedGame(page);
  await page.getByRole("button", { name: "Upgrade", exact: true }).click();
  await page.getByRole("button", { name: /Apri dettagli Tastiera comoda: livello 0 di 5/ }).click();

  const dialog = page.getByRole("dialog", { name: "Tastiera comoda" });
  await expect(dialog).toContainText("Livello0 di 5");
  await dialog.getByRole("button", { name: "Compra · 15 €", exact: true }).click();
  await expect(dialog).toContainText("Livello1 di 5");

  await saveNow(page);
  const stored = await readStoredGameSave(page);
  expect(stored.upgrades["comfortable-keyboard"]).toBe(1);
  expect(stored.school.euros).toBe(5_000 - 15);

  await page.reload();
  await expect(page.getByText(`Profilo: ${E2E_PLAYER_NAME}`)).toBeVisible();
  await page.getByRole("button", { name: "Pausa" }).click();
  await page.getByRole("button", { name: "Upgrade", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Apri dettagli Tastiera comoda: livello 1 di 5/ }),
  ).toBeVisible();
});

test("personalizza i preferiti e libera un posto solo dopo la conferma", async ({ page }) => {
  const state = createProgressedGameSave();
  const contacts = Array.from({ length: 51 }, (_, i): Contact => ({
    id: `atleta-${i}`, firstName: "Greta", lastName: String(i), email: `greta${i}@esempio.it`,
    source: "event", acquiredAt: state.createdAt, rarity: "common", status: "enrolled",
    gender: "female", favorite: i !== 1 && i !== 2, forms: ["form-1", "course-x", "form-2", "course-y"],
  }));
  await installGameSave(page, {
    ...state, contacts, collaborators: [], school: { ...state.school, activeMembers: contacts.length },
  });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Pausa").click();
  await button("Scuola").click();
  await button("Aggiungi Greta 1 ai preferiti").click();
  await expect(button("Preferiti 50 / 50")).toBeVisible();
  await expect(button("Aggiungi Greta 2 ai preferiti")).toBeDisabled();
  await button("Personalizza").click();
  const editor = page.getByRole("region", { name: "Personalizzazione preferiti" });
  await button("Preferito precedente").click();
  await expect(editor).toContainText("Greta 50");
  await button("Personalizza Greta 0").click();
  const hair = editor.getByRole("button", { name: /^Taglio di capelli/ });
  const original = await hair.innerText();
  const changed = original === "Lunghi" ? "Coda alta" : "Lunghi";
  await hair.click();
  await page.getByRole("dialog", { name: "Taglio di capelli" }).getByRole("button", { name: changed }).click();
  await button("Applica").click();
  await expect(editor).toContainText("Aspetto aggiornato");
  await button("Schede").click();
  await expect(button("Aggiungi Greta 2 ai preferiti")).toBeDisabled();
  await button("Rimuovi Greta 0 dai preferiti").click();
  await expect(page.getByRole("alertdialog")).toContainText("aspetto originale");
  await button("Annulla").click();
  await button("Chiudi personalizzazione").click();
  await button("Personalizza Greta 0").click();
  await expect(hair).toHaveText(changed);
  await button("Rimuovi Greta 0 dai preferiti").click();
  await button("Rimuovi dai preferiti").click();
  await expect(button("Aggiungi Greta 2 ai preferiti")).toBeEnabled();
  await button("Aggiungi Greta 0 ai preferiti").click();
  await button("Personalizza Greta 0").click();
  await expect(hair).toHaveText(original);
});

test("gestisce preferiti e cancellazione iscrizione con conferma accessibile", async ({ page }) => {
  const state = await openProgressedGame(page);
  const member = state.contacts.find(
    (contact) => contact.status === "enrolled" && contact.rarity !== "legendary",
  );
  if (!member) throw new Error("La fixture deve contenere almeno un iscritto cancellabile");
  const displayName = `${member.firstName} ${member.lastName}`;

  await page.getByRole("button", { name: "Scuola", exact: true }).click();
  const favorite = page.getByRole("button", {
    name: `Aggiungi ${displayName} ai preferiti`,
  });
  await favorite.click();
  const removeFavorite = page.getByRole("button", {
    name: `Rimuovi ${displayName} dai preferiti`,
  });
  await expect(removeFavorite).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", {
      name: `Iscrizione protetta per ${displayName}: atleta preferito`,
    }),
  ).toBeDisabled();
  await removeFavorite.click();
  const removeDialog = page.getByRole("alertdialog", { name: `Rimuovere ${displayName} dai preferiti?` });
  await expect(removeDialog.getByRole("button", { name: "Annulla" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(removeFavorite).toBeFocused();
  await removeFavorite.click();
  await removeDialog.getByRole("button", { name: "Rimuovi dai preferiti" }).click();

  const cancelEnrollment = page.getByRole("button", {
    name: `Annulla l'iscrizione di ${displayName}`,
  });
  await cancelEnrollment.click();
  const confirmation = page.getByRole("alertdialog", { name: "Annullare l'iscrizione?" });
  await expect(confirmation.getByRole("button", { name: "Mantieni iscrizione" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(confirmation).toBeHidden();
  await expect(cancelEnrollment).toBeFocused();

  await cancelEnrollment.click();
  await confirmation.getByRole("button", { name: "Annulla iscrizione" }).click();
  await expect(page.getByLabel("Iscritti attivi: 19")).toBeVisible();
  await expect(page.getByText(displayName, { exact: true })).toHaveCount(0);
});

test("salva profilo e preferenze e li ripristina dopo il reload", async ({ page }) => {
  await openProgressedGame(page);
  await page.getByRole("button", { name: "Impostazioni", exact: true }).click();

  const displayName = page.getByRole("textbox", { name: "Nome e cognome" });
  await displayName.fill("Profilo Persistente");
  await page.getByRole("button", { name: "Aggiorna nome" }).click();
  await page.getByLabel("Tema scuro").check();
  await page.getByLabel("Riduci animazioni").check();
  await page.getByRole("button", { name: "Salva ora" }).click();
  await expect(page.getByRole("heading", { name: "Partita salvata" })).toBeVisible();

  await page.reload();
  await expect(page.getByText("Profilo: Profilo Persistente")).toBeVisible();
  await page.getByRole("button", { name: "Impostazioni", exact: true }).click();
  await expect(page.getByLabel("Tema scuro")).toBeChecked();
  await expect(page.getByLabel("Riduci animazioni")).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("fonda una nuova scuola dal Network delle Onde dopo il titolo nazionale", async ({ page }) => {
  const state = createProgressedGameSave();
  state.tournaments.nationalTitlesCurrentSchool = 1;
  await installGameSave(page, state);
  await page.goto("/");
  await page.getByRole("button", { name: "Pausa" }).click();
  await page.getByRole("button", { name: "Network", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Network delle Onde" })).toBeVisible();
  await page.getByRole("button", { name: "Prepara la nuova scuola" }).click();
  await page.getByLabel("Nome della scuola").fill("Onde di Levante");
  await page.getByLabel("Città").fill("La Spezia");
  await page.getByRole("button", { name: "Fonda Onde di Levante" }).click();

  // The new school starts back on the email composer.
  await expect(page.getByRole("heading", { name: "Network delle Onde" })).toHaveCount(0);
  await page.locator(".moment-layer").getByRole("button", { name: /Salta|Chiudi/ }).click();
  await page.getByRole("button", { name: "Network", exact: true }).click();
  await expect(page.getByText(/Onde di Levante · v/)).toBeVisible();
  await page.getByRole("button", { name: /Scuola 1, .*sede madre/ }).click();
  const school = page.getByRole("region", { name: "Mappa del Network" });
  await expect(school.getByText(state.school.name, { exact: true })).toBeVisible();
  await expect(school.getByText(`${state.school.city} · Sede madre`, { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Prepara la nuova scuola" })).toBeDisabled();
});
