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

    expect(migrated.version).toBe(119);
    expect(migrated.version).toBe(GAME_CONFIG.version);
    expect(migrated.finale).toEqual({ completato: false });
    expect(isValidGameState(migrated)).toBe(true);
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
