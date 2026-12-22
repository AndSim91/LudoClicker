import { describe, expect, it } from "vitest";
import { createFinaleGame } from "./testing/finale";
import { describeFinale } from "../features/moments/momentContent";
import { canStartAcquisitionEvent, startAcquisitionEvent } from "./eventFlow";

describe("finale (§ 17.7)", () => {
  it("reports all stars and all secret profiles", () => {
    expect(describeFinale(createFinaleGame())).toMatchObject({
      kind: "finale", stars: 25, secretLegendaries: 24,
    });
  });

  it.each([false, true])("keeps Eldorado an ordinary event with completion = %s", (completato) => {
    const state = createFinaleGame();
    state.finale = { completato };
    expect(canStartAcquisitionEvent(state, "eldorado", 2_000)).toBe(false);
    state.school = { ...state.school, fame: 3500, euros: 500_000, activeMembers: 200 };
    state.equipment = { ...state.equipment, totalSwords: 500, availableSwords: 500 };
    expect(canStartAcquisitionEvent(state, "eldorado", 2_000)).toBe(false);
    state.network.schoolCount = 10;
    const started = startAcquisitionEvent(state, "eldorado", 2_000);
    expect(started.school.euros).toBe(0);
    expect(started.acquisitionEvents[0]?.definitionId).toBe("eldorado");
    expect(started.moments.queue).toEqual([]);
  });
});
