import { InstructorScene } from "../../../src/features/people/InstructorScene";
import { getGymStageIndex } from "../../../src/content/gymStages";
import { athleteProfile } from "../../../src/features/people/athleteMotion";
import { LessonAthlete } from "../../../src/features/people/LessonAthlete";
import { LessonBackdrop } from "../../../src/features/people/LessonBackdrop";
import { BRANCH_WEAPON, trainingBlade } from "../../../src/features/people/athleteEquipment";
import { profile } from "./profiles.js";
import { gym } from "./gym.jsx";

// La lezione usa per riferimento le definizioni SVG della palestra nello stesso documento.
export function firstClass() {
  return (
    <>
      <div style={{ position: "fixed", top: "3000px", width: 1340 }}>{gym(25).node}</div>
      <InstructorScene
        studentsInCourses={1}
        profiles={[{ ...athleteProfile(["form-1"], "beginner"), id: "beginner", rarity: "common" }]}
        activeMembers={25}
        rarityCounts={{ common: 1 }}
        weaponShares={{ long: 1, staff: 0, dual: 0 }}
        schoolYear={1}
        coverage={["form-1"]}
        hasInstructors
        hasTechnician={false}
      />
    </>
  );
}
function lessonProfile(weapon, form, sub, blade) {
  for (let n = 0; n < 128; n++) {
    const p = profile(weapon, "team" + n, weapon === "long" ? "secret-legendary" : "rare", form);
    const color = trainingBlade(p.uniform, p.rarity, p.id);
    if (p.form === form && p.uniform === sub && color === blade) return { p, color };
  }
  throw Error("missing " + weapon);
}
export function advancedClass() {
  const pupils = [
    { ...lessonProfile("double", 5, "#32b87c", "#6bf0b0"), x: 37, y: 97, f: 1, delay: 0.19 },
    { ...lessonProfile("staff", 3, "#45cdff", "#6fb6ff"), x: 148, y: 97, f: -1, delay: 0.04 },
    { ...lessonProfile("long", 4, "#ef4545", "#ff6b6b"), x: 93, y: 156, f: -1, delay: 0.26 },
  ];
  return (
    <>
      <div style={{ position: "fixed", top: "3000px", width: 1340 }}>{gym(1000).node}</div>
      <div className="iscene promo-class" style={{ "--s": "calc(var(--scale) / 178)" }}>
        <LessonBackdrop width={172} stage={getGymStageIndex(1000)} />
        {pupils.map(({ x, y, f, p, color, delay }) => (
          <div
            key={p.id + p.form}
            className="iscene-box"
            style={{ "--bx": x, top: "calc(" + (y - 90) + " * var(--s))" }}
          >
            <LessonAthlete
              x={x}
              f={f}
              level={3}
              delay={delay}
              profile={p}
              color={color}
              sample={BRANCH_WEAPON[p.branch]}
            />
          </div>
        ))}
      </div>
    </>
  );
}
