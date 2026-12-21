import { expect, test } from "@playwright/test";
import { recruitCollaborator } from "../../src/game/collaboratorFlow";
import { createProgressedGameSave, installGameSave } from "./support/gameSave";

test.use({ reducedMotion: "no-preference" });

test("la Bottega riusa il vicolo vettoriale e continua ad animare la barca e il gatto", async ({ page }) => {
  const initial = createProgressedGameSave();
  const member = initial.contacts.find(contact => contact.status === "enrolled")!;
  member.rarity = "legendary";
  const state = recruitCollaborator(initial, member, initial.lastSavedAt);
  state.collaborators[0].assignment = "gadget";
  state.unlocks.gadget = true;
  state.moments.queue = [];
  state.moments.seen.push("gadget");
  await installGameSave(page, state);
  await page.goto("/");
  await page.getByRole("button", { name: "Gadget", exact: true }).click();
  const shop = page.locator(".gadget-workshop .gadget-scene");
  await expect(shop.locator('image[data-cached="svg"]:visible')).toHaveCount(2);
  for (const id of ["bg-boat", "bg-tail"]) {
    const moving = shop.locator("#" + id);
    await expect(moving).toBeVisible();
    const pose = await moving.getAttribute("transform");
    await expect.poll(() => moving.getAttribute("transform")).not.toBe(pose);
  }
});
