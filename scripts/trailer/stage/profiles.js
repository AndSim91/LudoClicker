import { APPEARANCE_SHOP } from "../../../src/content/appearanceShop";
import { athleteProfile } from "../../../src/features/people/athleteMotion";

// Solo la partita del trailer possiede gli articoli richiesti dal copione.
export function stagePurchases(looks) {
  return APPEARANCE_SHOP
    .filter(({ field, value }) => looks.some((look) => look[field] === value))
    .map((item) => item.id);
}

export const known = (w, n = 5) => [
  "form-1",
  "course-x",
  "form-2",
  "course-y",
  ...[3, 4, 5].filter((x) => x <= n).map((x) => "form-" + x + "-" + w),
  ...(n > 5 ? ["form-6"] : []),
  ...(n > 6 ? ["form-7"] : []),
];
export const profile = (w, id, r, n = 5) => ({
  ...athleteProfile(known(w, n), id, undefined, undefined, r),
  id,
  rarity: r,
});
