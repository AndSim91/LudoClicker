import { createInitialState } from "../../../src/game/initialState";
import { GymScene } from "../../../src/features/people/GymScene";
import { InterpolateGymBouts } from "../../../src/features/people/gymBoutRenderer";
import { known, stagePurchases } from "./profiles.js";
import { getGymFighterCount, GYM_SABER_COLORS } from "../../../src/content/gymStages";
import { gymRoster } from "../../../src/features/people/gymRoster";
import { gymSeating } from "../../../src/features/people/gymSeating";
import { BRANCH_WEAPON } from "../../../src/features/people/athleteEquipment";

const paths = (w, f) =>
  f === 1 ? ["form-1"] : f === 2 ? ["form-1", "course-x", "form-2"] : known(w, f);
const blue = GYM_SABER_COLORS.common,
  green = GYM_SABER_COLORS.rare,
  red = GYM_SABER_COLORS["secret-legendary"],
  yellow = GYM_SABER_COLORS.legendary,
  purple = "#b474ff";
const subGreen = "#32b87c",
  subRed = "#ef4545",
  subBlue = "#45cdff",
  subYellow = "#ffda37";
const cast = {
  1: [["long", 1, blue, "spike"]],
  25: [
    ["long", 1, blue, "spike"],
    ["long", 1, blue, "ponytail"],
  ],
  50: [
    ["long", 2, blue, "bob"],
    ["long", 2, blue, "curl"],
  ],
  100: [
    ["long", 3, green, "wave", subGreen],
    ["long", 3, red, "bun", subRed],
  ],
  250: [
    ["double", 4, blue, "ponytail", subBlue],
    ["staff", 3, yellow, "crew", subYellow],
  ],
  500: [
    ["long", 4, green, "curl", subGreen],
    ["staff", 5, blue, "braid", subBlue],
  ],
  1000: [
    ["double", 5, purple, "bun", subBlue],
    ["long", 5, red, "spike", subRed],
  ],
};
export function gym(n) {
  const state = createInitialState(1780000000000, "Preside", false);
  const script = cast[n];
  if (!script) throw Error("palestra imprevista");
  state.school.activeMembers = n;
  state.upgrades["sponsor-contracts"] = 0;
  state.memberGroups = [];
  state.collaborators =
    n < 500
      ? []
      : [
          {
            assignment: "instructor",
            id: "T",
            contactId: "T",
            instructorForms: known("long", 7),
            forms: known("long", 7),
          },
        ];
  const slots = getGymFighterCount(n) + (n >= 250 ? gymSeating(n).seats.length * 2 : 0);
  state.appearancePurchases = stagePurchases(script.map(([, , blade, hair, tunic]) => ({ blade, hair, tunic })));
  const seats = () => gymRoster(state.contacts, state.collaborators, [], slots, state.appearancePurchases);
  state.contacts = Array.from({ length: n }, (_, i) => ({
    id: "athlete-" + n + "-" + i,
    rarity: "common",
    status: "enrolled",
    forms: paths("long", script[0][1]),
  }));
  const booked = seats();
  for (let j = 0; j < script.length; j++) {
    const [weapon, level, blade, hair, tunic] = script[j];
    const person = state.contacts.find((c) => c.id === booked[j](0).id);
    person.gender = ["bun", "ponytail", "bob", "braid"].includes(hair) ? "female" : "male";
    person.forms = paths(weapon, level);
    person.appearance = level < 3 ? { hair } : { hair, tunic, blade };
  }
  const report = seats()
    .slice(0, script.length)
    .map((slot, i) => {
      const p = slot(0),
        spec = script[i],
        kind = BRANCH_WEAPON[p.branch] ?? "long";
      if (
        p.saber !== spec[2] ||
        p.hair !== spec[3] ||
        kind !== (spec[0] === "double" ? "dual" : spec[0]) ||
        p.form !== spec[1] ||
        p.uniform !== (spec[4] ?? (spec[1] === 1 ? "novice" : "initiate"))
      )
        throw Error(JSON.stringify(p));
      return { uniform: p.uniform, form: p.form, kind, blade: p.saber, hair: p.hair };
    });
  return {
    report,
    node: (
      <InterpolateGymBouts.Provider value={true}>
        <GymScene state={state} />
      </InterpolateGymBouts.Provider>
    ),
  };
}
