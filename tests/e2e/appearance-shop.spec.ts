import { expect, test } from "@playwright/test";
import type { Contact } from "../../src/game/types";
import { createProgressedGameSave, installGameSave, readStoredGameSave } from "./support/gameSave";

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
  await button("Shop estetico").click();
  const shop = page.getByRole("dialog", { name: "Shop estetico" });
  await shop.getByRole("button", { name: /Muccetto/ }).click();
  await shop.getByRole("button", { name: /Acquista ·/ }).click();
  await button("Chiudi shop").click();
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
    school: { ...state.school, activeMembers: contacts.length, euros: 25_000 } });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const editor = page.getByRole("region", { name: "Personalizzazione preferiti" });
  const shop = page.getByRole("dialog", { name: "Shop estetico" });
  const hair = editor.getByRole("combobox", { name: "Taglio di capelli" });
  await page.setViewportSize({ width: 1512, height: 980 });
  await page.goto("/");
  await button("Pausa").click();
  await button("Scuola").click();
  await expect(button("Shop estetico")).toBeVisible();
  await button("Personalizza Andrea Simonazzi").click();
  await expect(hair).toHaveValue("topknot");
  await expect(button("Lama Giallo")).toHaveAttribute("aria-pressed", "true");
  await button("Shop estetico").click();
  await shop.getByRole("button", { name: /Muccetto/ }).click();
  await expect(shop).toContainText("Già di serie");
  await button("Capelli donna").click();
  await shop.getByRole("button", { name: /Doppio chignon/ }).click();
  await expect(shop.locator(".look-preview .athlete-figure")).toHaveAttribute("data-hair", "doubleBun");
  await button("Sottotuniche").click();
  await shop.getByRole("button", { name: /Bordeaux/ }).click();
  await expect(shop.locator('.look-preview [fill="#8e2346"]').first()).toBeVisible();
  await button("Lame").click();
  await shop.getByRole("button", { name: /Nera/ }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await shop.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await shop.getByRole("button", { name: /Acquista ·/ }).click();
  await expect(shop.getByRole("button", { name: "Acquistato", exact: true })).toBeDisabled();
  await shop.getByRole("button", { name: /Viola/ }).click();
  await expect(shop.getByRole("button", { name: /Acquista ·/ })).toBeDisabled();
  await button("Chiudi shop").click();
  await page.setViewportSize({ width: 1512, height: 980 });
  await expect(button("Lama Giallo")).toHaveAttribute("aria-pressed", "true");
  await button("Personalizza Luca Riva").click();
  await expect(hair.locator("option")).toHaveText(["Rasato", "Ciuffo"]);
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
  await button("Shop estetico").click();
  await button("Lame").click();
  await expect(shop.getByRole("button", { name: /Nera Acquistato/ })).toBeVisible();
});
