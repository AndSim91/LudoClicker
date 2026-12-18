import { expect, test } from "@playwright/test";
import type { Contact } from "../../src/game/types";
import { createProgressedGameSave, installGameSave, readStoredGameSave } from "./support/gameSave";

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
  await expect(hair.locator("option")).toHaveCount(4);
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
