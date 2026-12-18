import { athleteProfile } from "../../../src/features/people/athleteMotion";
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
