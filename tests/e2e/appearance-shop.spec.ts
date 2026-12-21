import { expect, test, type Page } from "@playwright/test";
import type { Contact } from "../../src/game/types";
import { createProgressedGameSave, installGameSave, readStoredGameSave } from "./support/gameSave";

async function openShop(page: Page) {
  await page.getByRole("button", { name: "Upgrade", exact: true }).click();
  await page.getByRole("button", { name: "Negozio estetico" }).click();
  const shop = page.getByRole("region", { name: "Negozio estetico" });
  await expect(shop).toBeVisible();
  await expect(page.getByRole("button", { name: /^Compra tutto:/ })).toHaveCount(0);
  return shop;
}

test("mantiene fermi personaggio e acquisto tra categorie e pagine del negozio estetico", async ({ page }) => {
  await installGameSave(page, createProgressedGameSave());
  await page.goto("/");
  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  const shop = await openShop(page);
  const measure = () => shop.evaluate(el => {
    const shopBox = el.getBoundingClientRect();
    const boxes = [".look-preview", ".look-preview > svg", "footer", ".shop-checkout button"].map(selector => {
      const box = el.querySelector(selector)!.getBoundingClientRect();
      return [box.x - shopBox.x, box.y - shopBox.y, box.width, box.height].map(Math.round);
    });
    const fonts = [".shop-items button", ".shop-items small", "h2", "footer p"].map(selector =>
      getComputedStyle(el.querySelector(selector)!).fontSize);
    const cards = Array.from(el.querySelectorAll(".shop-items button"));
    return {
      size: [el.clientWidth, el.clientHeight], boxes, fonts,
      fullPage: cards.length === 9 ? [cards[0].clientWidth, cards[0].clientHeight] : null,
      clipped: cards.filter(card => card.scrollHeight > card.clientHeight + 1).map(card => card.textContent),
    };
  });
  for (const viewport of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    const click = (name: string) => shop.getByRole("button", { name, exact: true }).click();
    await click("Capelli uomo");
    await page.evaluate(() => document.fonts.ready);
    const { fullPage: fullSize, ...reference } = await measure();
    expect(reference.clipped).toEqual([]);
    for (const name of ["Pagina successiva", "Capelli donna", "Pagina successiva", "Sottotuniche", "Lame", "Pagina successiva", "Else"]) {
      await click(name);
      const { fullPage, ...current } = await measure();
      expect(current, name).toEqual(reference);
      if (fullPage) expect(fullPage, name).toEqual(fullSize);
    }
  }
});

test("l'acquisto di un taglio aggiorna anche gli iscritti senza stella e resta stabile al rientro", async ({ page }) => {
  const state = createProgressedGameSave();
  const contacts = Array.from({ length: 16 }, (_, i): Contact => ({
    id: `male-${i}`, firstName: "Luca", lastName: String(i), email: `luca-${i}@example.it`,
    rarity: "common", gender: "male", status: "enrolled", source: "event", acquiredAt: state.createdAt,
    forms: ["form-1"],
  }));
  await installGameSave(page, { ...state, contacts, collaborators: [],
    school: { ...state.school, activeMembers: contacts.length } });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const portraits = page.locator(".member-portrait .athlete-figure");
  const cuts = () => portraits.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-hair")));
  const school = async () => {
    await button("Pausa").click();
    await button("Scuola").click();
    await expect(button("Personalizza")).toBeDisabled();
    await expect(portraits.first()).toBeVisible();
  };
  await page.goto("/");
  await school();
  const before = await cuts();
  expect(new Set(before)).toEqual(new Set(["crew", "spike"]));
  const shop = await openShop(page);
  await expect(button("Negozio musicale")).toHaveCount(0);
  await shop.getByRole("button", { name: /Muccetto/ }).click();
  await shop.getByRole("button", { name: /Acquista ·/ }).click();
  await button("Scuola").click();
  await expect(portraits.first()).toBeVisible();
  const after = await cuts();
  expect(after).toContain("topknot");
  expect(after.every((hair, i) => hair === "topknot" || hair === before[i])).toBe(true);
  await page.reload();
  await school();
  expect(await cuts()).toEqual(after);
});

test("prova e acquista un aspetto per i preferiti senza modificare il preset del Leggendario", async ({ page }) => {
  const state = createProgressedGameSave();
  const andrea: Contact = {
    id: "andrea", firstName: "Andrea", lastName: "Simonazzi", email: "andrea@example.it",
    specialProfileId: "andrea-simonazzi", rarity: "legendary", gender: "male",
    status: "enrolled", source: "event", acquiredAt: state.createdAt, favorite: true,
    forms: ["form-1", "course-x", "form-2", "course-y", "form-3-long"],
  };
  const contacts: Contact[] = [
    andrea,
    { ...andrea, id: "luca", firstName: "Luca", lastName: "Riva", email: "luca@example.it",
      specialProfileId: undefined, rarity: "common" },
  ];
  await installGameSave(page, { ...state, contacts, collaborators: [],
    moments: { seen: [...state.moments.seen, "legendary:andrea-simonazzi"], queue: [] },
    school: { ...state.school, activeMembers: contacts.length, euros: 25_000 } });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const editor = page.getByRole("region", { name: "Personalizzazione preferiti" });
  const hair = editor.getByRole("button", { name: /^Taglio di capelli/ });
  const picker = page.getByRole("dialog", { name: "Taglio di capelli" });
  await page.setViewportSize({ width: 1512, height: 980 });
  await page.goto("/");
  await button("Pausa").click();
  await button("Scuola").click();
  await expect(button("Shop estetico")).toHaveCount(0);
  await button("Personalizza Andrea Simonazzi").click();
  await expect(hair).toHaveText("Muccetto");
  await hair.click();
  await expect(picker.getByRole("button", { name: "Muccetto" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(hair).toBeFocused();
  await expect(button("Lama Giallo")).toHaveAttribute("aria-pressed", "true");
  const shop = await openShop(page);
  await shop.getByRole("button", { name: /Muccetto/ }).click();
  await expect(shop.locator(".look-preview .athlete-figure")).toHaveAttribute("data-hair", "topknot");
  await button("Capelli donna").click();
  await button("Pagina successiva").click();
  await shop.getByRole("button", { name: /Onde rétro/ }).click();
  await expect(shop.locator(".look-preview .athlete-figure")).toHaveAttribute("data-hair", "doubleBun");
  await button("Sottotuniche").click();
  await shop.getByRole("button", { name: /Bordeaux/ }).click();
  await expect(shop.locator('.look-preview [fill="#8e2346"]').first()).toBeVisible();
  await button("Lame").click();
  const light = shop.locator(".look-preview .sport-light");
  for (const name of ["Arancione", "Turchese", "Magenta", "Lime"]) {
    const item = shop.getByRole("button", { name: new RegExp(name) });
    await item.click();
    const color = await item.locator(".shop-blade").evaluate(el => getComputedStyle(el).color);
    await expect(light).toHaveCSS("color", color);
  }
  await button("Pagina successiva").click();
  await shop.getByRole("button", { name: /Arcobaleno/ }).click();
  await expect(light.locator("linearGradient stop")).toHaveCount(7);
  await shop.getByRole("button", { name: /Nera/ }).click();
  await expect(light.locator("linearGradient")).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await shop.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await shop.getByRole("button", { name: /Acquista ·/ }).click();
  await expect(shop.getByRole("button", { name: "Acquistato", exact: true })).toBeDisabled();
  await expect(shop.getByText("Pagina 2 di 2")).toBeVisible();
  await button("Pagina precedente").click();
  await shop.getByRole("button", { name: /Viola/ }).click();
  await expect(shop.getByRole("button", { name: /Acquista ·/ })).toBeDisabled();
  await page.setViewportSize({ width: 1512, height: 980 });
  await button("Scuola").click();
  await button("Personalizza Andrea Simonazzi").click();
  await expect(button("Lama Giallo")).toHaveAttribute("aria-pressed", "true");
  await button("Personalizza Luca Riva").click();
  await hair.click();
  await expect(picker.locator(".hair-options button")).toHaveText(["Rasato", "Ciuffo"]);
  await button("Chiudi selezione taglio").click();
  await expect(editor.getByRole("group", { name: "Sottotunica" }).getByRole("button")).toHaveCount(2);
  await expect(editor.getByRole("group", { name: "Lama" }).getByRole("button")).toHaveCount(4);
  await button("Lama Nera").click();
  await button("Applica").click();
  await expect(editor).toContainText("Aspetto aggiornato");
  await button("Impostazioni").click();
  await button("Salva ora").click();
  await expect(page.getByRole("heading", { name: "Partita salvata" })).toBeVisible();
  const saved = await readStoredGameSave(page);
  expect(saved.contacts.find(c => c.id === "luca")?.appearance?.blade).toBe("#050509");
  expect(saved.appearancePurchases).toEqual(["blade:black"]);
  expect(saved.contacts.find(c => c.id === "andrea")?.appearance).toBeUndefined();
  await page.reload();
  await button("Pausa").click();
  await button("Scuola").click();
  await button("Personalizza Luca Riva").click();
  await expect(button("Lama Nera")).toHaveAttribute("aria-pressed", "true");
  await openShop(page);
  await button("Lame").click();
  await button("Pagina successiva").click();
  await expect(shop.getByRole("button", { name: /Nera Acquistato/ })).toBeVisible();
});

test("prova e acquista un’elsa, la equipaggia dopo il Corso Y e può tornare a quella di serie", async ({ page }) => {
  const state = createProgressedGameSave();
  const member: Contact = {
    id: "anna", firstName: "Anna", lastName: "Riva", email: "anna@example.it",
    rarity: "common", gender: "female", status: "enrolled", source: "event", acquiredAt: state.createdAt,
    favorite: true, forms: ["form-1", "course-x", "form-2", "course-y", "form-3-double"],
  };
  await installGameSave(page, { ...state, contacts: [member], collaborators: [],
    school: { ...state.school, activeMembers: 1, euros: 25_000 } });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const editor = page.getByRole("region", { name: "Personalizzazione preferiti" });
  await page.goto("/");
  await button("Pausa").click();
  const shop = await openShop(page);
  await button("Else").click();
  const samples = shop.locator(".shop-items button");
  await expect(samples).toHaveCount(6);
  for (const sample of await samples.all()) {
    await sample.click();
    const hilt = await sample.locator(".sport-hilt").getAttribute("data-hilt");
    await expect(shop.locator(".look-preview .sport-hilt")).toHaveAttribute("data-hilt", hilt!);
  }
  await expect(shop.getByRole("heading", { name: "Meridiana · Eclissi" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await shop.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await shop.getByRole("button", { name: /Acquista · 25\.000/ }).click();
  await expect(button("Acquistato")).toBeDisabled();
  await samples.first().click();
  await expect(shop.getByRole("button", { name: /Acquista · 10\.000/ })).toBeDisabled();
  await page.setViewportSize({ width: 1512, height: 980 });
  await button("Scuola").click();
  await button("Personalizza Anna Riva").click();
  await expect(editor.getByRole("group", { name: "Elsa" }).getByRole("button")).toHaveCount(2);
  await button("Elsa Meridiana").click();
  await expect(editor.locator(".look-preview .sport-hilt")).toHaveAttribute("data-hilt", "meridiana");
  await button("Applica").click();
  await button("Impostazioni").click();
  await button("Salva ora").click();
  await expect(page.getByRole("heading", { name: "Partita salvata" })).toBeVisible();
  const saved = await readStoredGameSave(page);
  expect(saved.contacts.find(c => c.id === member.id)?.appearance).toEqual({ hilt: "meridiana" });
  expect(saved.appearancePurchases).toEqual(["hilt:meridiana"]);
  await page.reload();
  await button("Pausa").click();
  await button("Scuola").click();
  await button("Personalizza Anna Riva").click();
  await expect(button("Elsa Meridiana")).toHaveAttribute("aria-pressed", "true");
  await button("Elsa Di serie").click();
  await button("Applica").click();
  await expect(editor.locator(".look-preview .sport-hilt")).not.toHaveAttribute("data-hilt");
  await expect(button("Elsa Meridiana")).toBeEnabled();
});

test("passa tra le sezioni Upgrade e prova solo i tagli disponibili sul ritratto della preferita", async ({ page }) => {
  const state = createProgressedGameSave();
  const eva: Contact = {
    id: "eva", firstName: "Eva", lastName: "Parodi", email: "eva@example.it",
    specialProfileId: "eva-parodi", rarity: "legendary", gender: "female",
    status: "enrolled", source: "event", acquiredAt: state.createdAt, favorite: true, forms: ["form-1"],
  };
  await installGameSave(page, { ...state, contacts: [eva], collaborators: [],
    moments: { seen: [...state.moments.seen, "legendary:eva-parodi"], queue: [] },
    upgrades: { ...state.upgrades, "official-supplier": 1, jukebox: 1 },
    school: { ...state.school, activeMembers: 1 } });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await button("Pausa").click();
  const shop = await openShop(page);
  await button("Negozio musicale").click();
  await expect(shop).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Album" })).toBeVisible();
  await button("Negozio estetico").click();
  await button("Capelli donna").click();
  await shop.getByRole("button", { name: /Doppie code/ }).click();
  await shop.getByRole("button", { name: /Acquista ·/ }).click();
  await expect(shop.getByRole("button", { name: "Acquistato", exact: true })).toBeDisabled();
  await button("Potenziamenti").click();
  await expect(page.getByRole("button", { name: /^Compra tutto:/ })).toBeVisible();
  await button("Scuola").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".school-tabs").getByText("Iscritti", { exact: true }).click();
  await button("Dettagli e corsi di Eva Parodi").click();
  await button("Personalizza Eva Parodi").click();
  const editor = page.getByRole("region", { name: "Personalizzazione preferiti" });
  await button("Taglio di capelli · Lunghi").click();
  const picker = page.getByRole("dialog", { name: "Taglio di capelli" });
  await expect(picker.locator(".hair-options button")).toHaveText(["Wolf cut", "Lunghi", "Doppie code"]);
  await expect(picker.locator(".athlete-figure")).toHaveCount(3);
  await expect(picker.getByRole("button", { name: "Doppie code" }).locator(".athlete-figure")).toHaveAttribute("data-hair", "braid");
  expect(await picker.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  // Anche i ritratti senza la spunta devono restare dentro il proprio pulsante.
  expect(await picker.locator(".hair-options .athlete-portrait").evaluateAll(icons => icons.every(icon => {
    const portrait = icon.getBoundingClientRect();
    const card = icon.parentElement!.getBoundingClientRect();
    return portrait.height > 0 && portrait.top >= card.top && portrait.bottom <= card.bottom;
  }))).toBe(true);
  await button("Doppie code").click();
  await expect(picker).toHaveCount(0);
  await expect(editor.locator(".look-preview .athlete-figure")).toHaveAttribute("data-hair", "braid");
  await expect(editor.getByRole("group", { name: "Lama" }).getByRole("button")).toBeDisabled();
  await expect(editor.getByRole("group", { name: "Elsa" }).getByRole("button")).toBeDisabled();
  await button("Applica").click();
  await expect(editor).toContainText("Aspetto aggiornato");
  await button("Chiudi personalizzazione").click();
  await button("Personalizza Eva Parodi").click();
  await expect(button("Taglio di capelli · Doppie code")).toBeVisible();
  await button("Ripristina aspetto").click();
  await expect(button("Taglio di capelli · Lunghi")).toBeVisible();
  await expect(editor.locator(".look-preview .athlete-figure")).toHaveAttribute("data-hair", "long");
});
