import type { SceneWeapon } from "./athleteEquipment";
import type { MotionForm } from "./athleteMotion";

// Repertorio della lezione. Le pose restano in POSES, i tempi in DRILL_MS.
// Una voce è un gesto completo, dal primo movimento al ritorno in guardia.
type Moves<T extends string> = readonly [T, ...T[]];
interface Lesson {
  step: "still" | "air" | "drive";
  weapons: {
    long: Moves<"cut" | "cut-parry" | "half-lunge">;
    dual?: Moves<"alternating">;
    staff?: Moves<"otto" | "mulino" | "spazzata">;
  };
}
export type Technique = NonNullable<Lesson["weapons"][SceneWeapon]>[number];

const branches = {
  long: ["cut-parry"],
  dual: ["alternating"],
  staff: ["otto", "mulino", "spazzata"],
} as const;

const lessons: Record<MotionForm, Lesson> = {
  1: { step: "still", weapons: { long: ["cut"] } },
  2: { step: "still", weapons: { long: ["half-lunge"] } },
  3: { step: "still", weapons: branches },
  4: { step: "air", weapons: branches },
  5: { step: "drive", weapons: branches },
  6: { step: "still", weapons: { long: branches.long } },
  7: { step: "drive", weapons: { long: branches.long } },
};

export function lessonProgram(form: MotionForm, weapon: SceneWeapon) {
  const { step, weapons } = lessons[form];
  const moves = weapons[weapon];
  return moves ? { step, weapon, moves } : { step, weapon: "long" as const, moves: weapons.long };
}

// Un solo sorteggio al recupero. Nessun aggiornamento per un gesto che si ripete.
export function pickTechnique(moves: Moves<Technique>, current?: Technique, random = Math.random): Technique {
  if (moves.length === 1) return moves[0];
  const options = moves.filter(move => move !== current);
  return options[Math.floor(random() * options.length)] ?? moves[0];
}

// Solo la sequenza che termina al rientro in guardia dà il via al cambio.
export function isLessonCycle(event: Event) {
  return event.target instanceof Element && event.target.hasAttribute("data-lesson-cycle");
}
