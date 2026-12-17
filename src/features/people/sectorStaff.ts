import type { FormId } from "../../game/types";
import { athleteProfile, type AthleteProfile, type PairProfiles } from "./athleteMotion";
import { TUNICS } from "./athleteUniform";

const editorial = ["form-1", "course-x", "form-2", "course-y"] as const;
const third = [...editorial, "form-3-long"] as const;
const fourth = [...third, "form-4-long"] as const;

export function createSectorStaff(random = Math.random) {
  function shuffle<T>(pool: T[]) {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool;
  }

  // Con lo stesso prefisso e cifre consecutive athleteUniform distribuisce
  // i cinque colori fra i cinque addetti. Il percorso tecnico resta quello del ruolo.
  const ids = shuffle(TUNICS.map((_, i) => "staff-" + i));
  const genders = shuffle<NonNullable<AthleteProfile["gender"]>>([
    "male", "female", "male", "female", random() < 0.5 ? "male" : "female",
  ]);
  const worker = (slot: number, forms: readonly FormId[], gender = genders[slot]) => ({
    ...athleteProfile(forms, ids[slot]),
    gender,
  });

  // Nel filmato Social e al porto compare la stessa coppia di dimostratori.
  // Riutilizziamo due colori senza ripetere lo stesso personaggio.
  const demo: PairProfiles = [
    worker(3, third, genders[3] === "male" ? "female" : "male"),
    worker(4, [...fourth, "form-5-long"], genders[4] === "male" ? "female" : "male"),
  ];
  return {
    editor: worker(0, editorial),
    host: worker(1, editorial),
    helper: worker(2, third),
    technician: worker(3, fourth),
    seller: worker(4, third),
    demo,
  };
}

// Una sola estrazione al caricamento. Anche riaprendo Scuola, le scene
// ritrovano gli stessi profili senza scrivere nulla nella partita.
export const sectorStaff = createSectorStaff();
