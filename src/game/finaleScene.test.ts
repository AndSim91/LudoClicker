import { describe, expect, it } from "vitest";

import { SECRET_LEGENDARY_IDS } from "../content/secretLegendaries";
import { SPECIAL_COLLABORATORS } from "../content/specialCollaborators";
import { describeFinale } from "../features/moments/momentContent";
import { createInitialState } from "./initialState";
import { FINALE_MOMENT } from "./moments";
import { startAcquisitionEvent } from "./eventFlow";
import type { GameState } from "./types";

function unlockedState(): GameState {
  const initial = createInitialState(1_000);
  return {
    ...initial,
    network: { ...initial.network, schoolCount: 20 },
    legendaryCollaborators: {
      ...initial.legendaryCollaborators,
      enrolledProfileIds: [
        ...SPECIAL_COLLABORATORS.map((profile) => profile.id),
        ...SECRET_LEGENDARY_IDS.slice(0, 14),
      ],
    },
  };
}

describe("finale scene (§ 17.7)", () => {
  it("describes the finale with the provisional completion text", () => {
    const content = describeFinale(unlockedState());
    expect(content.kind).toBe("finale");
    if (content.kind !== "finale") throw new Error("not a finale");
    expect(content.title).toBe("Avete raggiunto il traguardo");
    expect(content.body).toBe("Avete completato il gioco.");
    expect(content.schools).toBe(20);
    expect(content.legendaries).toBe(22);
    expect(content.secretLegendaries).toBe(14);
  });

  it("opens the finale scene instead of starting Eldorado when the Ordine is complete", () => {
    const state = unlockedState();
    const started = startAcquisitionEvent(state, "eldorado", 2_000);
    expect(started.moments.queue).toContain(FINALE_MOMENT);
    expect(started.acquisitionEvents).toEqual(state.acquisitionEvents);
    expect(started.school.euros).toBe(state.school.euros);
  });

  it("leaves Eldorado a normal event when the Ludodex is incomplete", () => {
    const state = createInitialState(1_000);
    expect(startAcquisitionEvent(state, "eldorado", 2_000)).toBe(state);
  });
});
