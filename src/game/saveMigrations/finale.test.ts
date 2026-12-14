import { describe, expect, it } from "vitest";

import { GAME_CONFIG } from "../config";
import { createInitialState } from "../initialState";
import { migrate } from "../saveMigrations";
import { isValidGameState } from "../saveValidation";

describe("finale save migration", () => {
  it("adds the uncompleted finale to a v118 save", () => {
    const legacy = JSON.parse(JSON.stringify(createInitialState(1_000)));
    legacy.version = 118;
    delete legacy.finale;

    const migrated = migrate(legacy) as ReturnType<typeof createInitialState>;

    expect(migrated.version).toBe(120);
    expect(migrated.version).toBe(GAME_CONFIG.version);
    expect(migrated.finale).toEqual({ completato: false });
    expect(isValidGameState(migrated)).toBe(true);
  });

  it("drops the old automatic ceremony without dropping other scenes", () => {
    const legacy = { ...createInitialState(1_000), version: 119,
      finale: { completato: false, sbloccatoAt: 123 },
      moments: { seen: ["council", "finale"], queue: ["foundation", "finale"] } };
    const result = migrate(legacy) as ReturnType<typeof createInitialState>;
    expect(result.moments).toEqual({ seen: ["council"], queue: ["foundation"] });
    expect(result.finale).toEqual({ completato: false });
  });

  it("keeps a finale already set in a v118 save", () => {
    const legacy = JSON.parse(JSON.stringify(createInitialState(1_000)));
    legacy.version = 118;
    legacy.finale = { completato: true, sbloccatoAt: 5_000 };

    const migrated = migrate(legacy) as ReturnType<typeof createInitialState>;

    expect(migrated.version).toBe(GAME_CONFIG.version);
    expect(migrated.finale).toEqual({ completato: true, sbloccatoAt: 5_000 });
    expect(isValidGameState(migrated)).toBe(true);
  });
});
