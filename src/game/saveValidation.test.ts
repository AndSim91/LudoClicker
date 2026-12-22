import { describe, expect, it } from "vitest";
import { createInitialState } from "./engine";
import { isValidGameState } from "./saveValidation";
import { createInitialCollaboratorMastery } from "../content/mastery";
import { syncCourseXTitles } from "./courseXTitles";
import type { Collaborator } from "./types";

describe("save validation at extreme scale", () => {
  it("accepts safe billion-scale counters and a finite quadrillion-scale balance", () => {
    const initial = createInitialState(1_000, "", false);
    const extreme = {
      ...initial,
      school: {
        ...initial.school,
        activeMembers: 1_000_000_000,
        peakActiveMembers: 1_000_000_000,
        fame: 1_000_000_000,
        followers: 1_000_000_000,
        euros: 2_000_000_000_000_000,
      },
      statistics: {
        ...initial.statistics,
        contactsAcquired: 1_000_000_000,
      },
    };

    expect(isValidGameState(JSON.parse(JSON.stringify(extreme)))).toBe(true);
  });

  it.each([
    ["fractional members", { activeMembers: 1.5 }],
    ["negative members", { activeMembers: -1 }],
    ["unsafe members", { activeMembers: Number.MAX_SAFE_INTEGER + 1 }],
    ["fractional followers", { followers: 1.5 }],
    ["negative followers", { followers: -1 }],
    ["negative initial followers", { followersAtFoundation: -1 }],
    ["initial followers above the current audience", { followers: 3, followersAtFoundation: 4 }],
    ["infinite euros", { euros: Infinity }],
  ])("rejects %s", (_label, schoolPatch) => {
    const initial = createInitialState(1_000, "", false);
    expect(isValidGameState({
      ...initial,
      school: { ...initial.school, ...schoolPatch },
    })).toBe(false);
  });

  it("keeps a save whose Inflazione di Luce cause was rewritten since", () => {
    const initial = createInitialState(1_000, "", false);
    expect(isValidGameState({
      ...initial,
      lightInflation: {
        ...initial.lightInflation,
        event: {
          cause: "del finanziamento del \"Bonus Gestori\"",
          increase: 1,
          occurredAt: 1_000,
          visibleUntil: 61_000,
        },
      },
    })).toBe(true);
  });

  it("accepts a finite negative balance caused by Reptile completion costs", () => {
    const initial = createInitialState(1_000, "", false);
    expect(isValidGameState({
      ...initial,
      school: { ...initial.school, euros: -1 },
    })).toBe(true);
  });
});

describe("tutorial save validation", () => {
  it("accepts legacy saves without situational triggers and validates new trigger lists", () => {
    const initial = createInitialState(1_000, "", false);
    const legacyTutorial = {
      completedSceneIds: initial.tutorial.completedSceneIds,
      skippedSceneIds: initial.tutorial.skippedSceneIds,
    };

    expect(isValidGameState({ ...initial, tutorial: legacyTutorial })).toBe(true);
    expect(isValidGameState({
      ...initial,
      tutorial: { ...initial.tutorial, triggeredSceneIds: ["collaborator-teaching"] },
    })).toBe(true);
    expect(isValidGameState({
      ...initial,
      tutorial: { ...initial.tutorial, triggeredSceneIds: [42] },
    })).toBe(false);
  });
});

describe("Legendary save invariants", () => {
  it.each([-1, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    "rejects invalid Pity values (%s)",
    (legendaryPity) => {
      expect(isValidGameState({
        ...createInitialState(1_000, "", false),
        legendaryPity,
      })).toBe(false);
    },
  );

  it("rejects generic and duplicated Legendary profiles", () => {
    const initial = createInitialState(1_000, "", false);
    const base = initial.contacts[0];
    const generic = { ...base, id: "generic-legendary", rarity: "legendary" as const };
    const eva = {
      ...base,
      id: "eva-one",
      rarity: "legendary" as const,
      specialProfileId: "eva-parodi" as const,
    };
    const duplicateEva = { ...eva, id: "eva-two" };
    const duplicatedTrials = {
      ...initial,
      contacts: [{ ...eva, status: "trialScheduled" as const }],
      scheduledTrials: [
        {
          id: "eva-trial-one",
          contactId: eva.id,
          startsAt: 1_000,
          resolvesAt: 2_000,
          resultSeed: 1,
          status: "scheduled" as const,
        },
        {
          id: "eva-trial-two",
          contactId: eva.id,
          startsAt: 1_000,
          resolvesAt: 2_000,
          resultSeed: 2,
          status: "scheduled" as const,
        },
      ],
    };

    expect(isValidGameState({ ...initial, contacts: [generic] })).toBe(false);
    expect(isValidGameState({ ...initial, contacts: [eva, duplicateEva] })).toBe(false);
    expect(isValidGameState(duplicatedTrials)).toBe(false);
  });
});

describe("derived Corso X titles", () => {
  it("riconosce al Tecnico di Forma 1 e 2 anche il Corso X da allievo", () => {
    const initial = createInitialState(1_000, "", false);
    const technician = syncCourseXTitles<Collaborator>({
      id: "tech",
      contactId: "contact-tech",
      displayName: "Tecnico",
      joinedAt: 1_000,
      forms: ["form-1", "form-2"],
      instructorForms: ["form-1", "form-2"],
      technicianForms: ["form-1", "form-2"],
      eLearningInstructorForms: [],
      formBranchPreferences: [],
      assignment: "instructor",
      mastery: createInitialCollaboratorMastery(),
      rarity: "ultra-rare",
    });
    expect(technician.technicianForms).toContain("course-x");
    expect(technician.forms).toEqual(["form-1", "course-x", "form-2"]);
    expect(isValidGameState({ ...initial, collaborators: [technician] })).toBe(true);
  });
});
