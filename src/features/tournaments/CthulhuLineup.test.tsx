import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { createChallengeGame } from "../../game/testing/finale";
import type { FormId } from "../../game/types";
import { LIGHT_LENGTH } from "../people/athleteEquipment";
import { memberProfile } from "../people/memberProfile";
import { POSES } from "../people/athletePoses";
import { CthulhuBattle } from "./CthulhuBattle";
import { cthulhuLineup } from "./cthulhuLineup";
import { actionPose, EXCHANGE_MS, firstContact, ritualMove } from "./cthulhuChoreography";
import { ritualCues } from "./cthulhuCues";

afterEach(cleanup);

function mixedTeam() {
  const state = createChallengeGame();
  state.appearancePurchases = ["hair:braid", "blade:white", "blade:fuchsia"];
  const people = state.contacts
    .filter((person) => person.status === "enrolled")
    .slice(1, 7)
    .reverse();
  const branches: FormId[] = ["form-3-double", "form-3-staff", "form-3-long"];
  people.forEach((person, i) => {
    person.forms = ["form-1", "course-x", "form-2", "course-y", branches[i % 3]];
    Object.assign(person, { gender: "female" });
    person.appearance = { hair: "braid", blade: i % 2 ? "#f7fcff" : "#ff52cc", tunic: "#ef4545" };
  });
  const team = cthulhuLineup(
    state,
    people.map((person) => person.id),
  );
  return { people, team, owned: state.appearancePurchases };
}

it.each([true, false])("preserves order, appearance, repeated colors and all weapons on outcome %s", (victory) => {
  const { team, people, owned } = mixedTeam();
  const cues = ritualCues(team);
  const { container } = render(<CthulhuBattle team={team} victory={victory} />);
  const slots = container.querySelectorAll("[data-athlete]");
  expect(slots).toHaveLength(6);
  people.forEach((person, i) => {
    const profile = memberProfile(person, person, "presentation", owned);
    const kind = ["dual", "staff", "long"][i % 3];
    expect(cues[i].branch).toBe(profile.branch);
    expect(team[i].profile).toEqual(profile);
    expect(slots[i]).toHaveAttribute("data-athlete", person.id);
    const result = slots[i].querySelector(victory ? ".abyss-salute" : ".abyss-escape")!;
    expect(result.querySelector(".athlete-figure")).toHaveAttribute("data-hair", "braid");
    const lights = slots[i].querySelectorAll(`${victory ? ".abyss-salute" : ".abyss-drop"} .sport-light`);
    expect(lights).toHaveLength(kind === "dual" ? 2 : 1);
    lights.forEach((light) => {
      expect(light).toHaveClass("is-" + kind);
      expect(light).toHaveAttribute("color", profile.saber);
    });
  });
});

it("reaches the tentacle with each weapon, including both hits of the exchange", () => {
  const { team } = mixedTeam();
  for (const { profile } of team.slice(0, 3)) {
    for (let turn = 0; turn < 18; turn++) {
      const move = ritualMove(turn);
      const strikes = [{ ms: move.duration, point: move.contact }];
      if (move.opening) strikes.push({ ms: EXCHANGE_MS, point: firstContact(move.opening) });
      for (const { ms, point } of strikes) {
        const pose = actionPose(move, "perfect", ms, false);
        const {
          blade: [x, y, tx, ty],
          advance,
          kind,
        } = POSES.armedGesture(pose, profile, turn % 2 === 1);
        expect(Math.hypot(tx - x, ty - y)).toBeLessThanOrEqual(LIGHT_LENGTH[kind] + 1e-6);
        expect(pose.step + advance + tx).toBeCloseTo(point.x);
        expect(ty).toBeCloseTo(point.y);
      }
    }
  }
});
