import { memo, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { GYM_SABER_COLORS, type GymRarityCounts } from "../../content/gymStages";
import type { FormId } from "../../game/types";
import { ambientMotionStopped, watchSceneMotion } from "../../shared/motion";
import { AthleteHead } from "./AthleteFigure";
import { POSES } from "./athletePoses";
import type { AthleteProfile } from "./athleteMotion";
import { BladeScale, SportLight } from "./AthleteLights";
import { specialty, trainingBlade } from "./athleteEquipment";
import { demonstration, highestLesson, type LessonSchool } from "./mixedLesson";
import { useMixedLesson } from "./useMixedLesson";
import type { LessonProfile } from "./lessonRoster";
import { LessonBackdrop } from "./LessonBackdrop";
import { LessonAthlete } from "./LessonAthlete";
import { Sleeve, Trousers, Uniform } from "./instructorUniform";
import {
  ROUND_BACK_MS,
  ROUND_STOP_MS,
  IDLE_TRICK_MS,
  ROLE_COLORS,
  SCENE_HEIGHT,
  idlePauseMs,
  getSceneStudentCount,
  NARROW_SCENE_UNITS,
  nextRoundDelayMs,
  pickIdleTrick,
  planInstructorScene,
  type IdleTrick,
  type KataLevel,
  type SceneStudent,
  type SceneWeaponShares,
} from "./instructorLesson";

/*
 * «Lezione degli Istruttori» (13/10, Andrea): the scene above the Ufficio
 * formazione in the Instructors card, Modalità Onde only. Static parts (gym,
 * bodies) and the joints of the half-lunge are SVG. Moving layers use
 * transform and opacity (instructor-scene.css). Still off screen, with «Riduci
 * animazioni» and without students.
 */

const NO_RARITIES: GymRarityCounts = {};
const LONG_ONLY: SceneWeaponShares = { long: 1, staff: 0, dual: 0 };
const NO_FORMS: FormId[] = [];
const INSTRUCTOR_BLADE = GYM_SABER_COLORS.legendary;

/** A box of the scene, 100 × 100 units around a figure standing on x (y 60–160). */
function FigureBox({ x, seat, className, style, children }: { x: number; seat?: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div data-lesson-seat={seat} className={`iscene-box${className ? ` ${className}` : ""}`} style={{ "--bx": x, ...style } as CSSProperties}>
      {children}
    </div>
  );
}

const boxView = (x: number) => `${x - 50} 60 100 100`;

type PupilProfile = AthleteProfile & Partial<Pick<LessonProfile, "id" | "rarity">>;

const Pupil = memo(function Pupil({ student, level, profile, index, scale }: {
  student: SceneStudent; level: KataLevel; profile?: PupilProfile; index: number; scale: number;
}) {
  const color = trainingBlade(
    profile?.uniform ?? "novice",
    profile?.rarity ?? student.rarity,
    profile?.id ?? `pupil-${student.delay}`,
  );
  return (
    <FigureBox seat={index} x={student.x} className={student.back ? "is-back-row" : undefined}
      style={student.back ? { transform: `scale(${scale})` } : undefined}>
      <BladeScale scale={scale}>
        <LessonAthlete x={student.x} f={-1} level={level} delay={student.delay} profile={profile}
          sample={student.weapon} color={color} />
      </BladeScale>
    </FigureBox>
  );
});

const Instructor = memo(function Instructor({ x, tunic, level, profile }: { x: number; tunic: string; level: KataLevel; profile?: AthleteProfile }) {
  return (
    <FigureBox x={x} className="is-instructor">
      <LessonAthlete x={x} f={1} level={level} delay={0} profile={profile ?? { form: level, uniform: "initiate" }}
        sample="long" color={INSTRUCTOR_BLADE} tunic={tunic} />
    </FigureBox>
  );
});

/** Keep both steps behind the hanging front panel of the kimono. */
function Walker({ x, f, tunic }: { x: number; f: 1 | -1; tunic: string }) {
  const { head, hand, end } = POSES.carry(x, f);
  return (
    <FigureBox x={x} className="is-walking">
      <div className="iscene-step"><svg viewBox={boxView(x)} aria-hidden="true"><Trousers x={x} f={f} /></svg></div>
      <div className="iscene-step is-b"><svg viewBox={boxView(x)} aria-hidden="true"><Trousers x={x} f={f} closed /></svg></div>
      <svg viewBox={boxView(x)} aria-hidden="true">
        <Uniform x={x} f={f} color={tunic} />
        <AthleteHead at={head} />
        <Sleeve x={x} hand={hand} />
        <line x1={hand[0]} y1={hand[1]} x2={end[0]} y2={end[1]} stroke="#4a5866" strokeWidth={3.4} strokeLinecap="round" />
      </svg>
    </FigureBox>
  );
}

/** Holds the sword by the hilt, centred on the hand, blade up. */
function Saber({ x, hand }: { x: number; hand: number }) {
  return (
    <svg viewBox={boxView(x)} aria-hidden="true">
      <SportLight kind="long" x={hand} y={116} angle={0} color={INSTRUCTOR_BLADE} held={false} />
    </svg>
  );
}

interface IdleTurn { trick?: IdleTrick; last?: IdleTrick; n: number }

/** From a trick to the pause in guard, from the pause to a new trick. */
const advanceTurn = (current: IdleTurn): IdleTurn => current.trick
  ? { last: current.trick, n: current.n }
  : { trick: pickIdleTrick(current.last), last: current.last, n: current.n + 1 };

/**
 * No course running (Andrea, 13/10): the instructor practises on his own, a sword trick
 * at random (A, B, D, E, I of the concepts), then a pause in guard. Each trick remounts
 * the figure, so its CSS animations start together from the guard pose.
 */
function Practicer({ tunic, moving }: { tunic: string; moving: boolean }) {
  const x = 36;
  const pose = POSES.practice(x);
  const [hand] = pose.hand;
  const [turn, setTurn] = useState<IdleTurn>({ n: 0 });
  // The trick ends with its arm animation (a busy page starts it late), the pause with a
  // timer; the timer also closes a trick whose animation never ran.
  useEffect(() => {
    if (!moving) return undefined;
    const timer = window.setTimeout(
      () => setTurn(advanceTurn),
      turn.trick ? IDLE_TRICK_MS[turn.trick] * 2 : idlePauseMs(),
    );
    return () => window.clearTimeout(timer);
  }, [moving, turn]);
  const trick = moving ? turn.trick : undefined;
  return (
    <FigureBox key={turn.n} x={x} className={trick ? `iscene-idle is-trick-${trick}` : "iscene-idle"}>
      <svg viewBox={boxView(x)} aria-hidden="true">
        <Trousers x={x} />
        <Uniform x={x} f={1} color={tunic} />
        <AthleteHead at={pose.head} />
      </svg>
      <div
        className="iscene-idle-arm"
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setTurn(advanceTurn);
        }}
      >
        <svg viewBox={boxView(x)} aria-hidden="true">
          <Sleeve x={x} hand={pose.hand} />
        </svg>
        {trick === "i" ? [20, 40, 60].map((angle, index) => (
          <div key={angle} className="iscene-idle-ghost" style={{ "--g": `${-angle}deg`, opacity: 0.36 - index * 0.12 } as CSSProperties}>
            <div className="iscene-idle-spin"><Saber x={x} hand={hand} /></div>
          </div>
        )) : null}
        <div className="iscene-idle-toss">
          <div className="iscene-idle-spin"><Saber x={x} hand={hand} /></div>
        </div>
      </div>
    </FigureBox>
  );
}

/** The panel's size (to draw the scene in its own units) and whether it is on screen. */
function useSceneBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 560, height: 150 });
  const [onScreen, setOnScreen] = useState(true);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width > 0 && height > 0) setSize((current) => (current.width === width && current.height === height ? current : { width, height }));
    };
    measure();
    const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    resize?.observe(element);
    const visible = typeof IntersectionObserver === "undefined"
      ? undefined
      : new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    visible?.observe(element);
    return () => {
      resize?.disconnect();
      visible?.disconnect();
    };
  }, []);
  return [ref, size, onScreen] as const;
}

type RoundPhase = "lead" | "out" | "back";

export const InstructorScene = memo(function InstructorScene({
  studentsInCourses,
  profiles: specifiedProfiles,
  school,
  activeMembers,
  rarityCounts = NO_RARITIES,
  weaponShares = LONG_ONLY,
  schoolYear,
  coverage,
  hasInstructors,
  hasTechnician,
  children,
}: {
  studentsInCourses: number;
  profiles?: readonly PupilProfile[];
  school?: LessonSchool;
  activeMembers: number;
  rarityCounts?: GymRarityCounts;
  /** Members by weapon: with the rarities, the students drawn at every school year. */
  weaponShares?: SceneWeaponShares;
  schoolYear: number;
  coverage: readonly FormId[];
  hasInstructors: boolean;
  /** With at least one Tecnico in the school the tunic turns lilac. */
  hasTechnician: boolean;
  /** The data chips over the scene. */
  children?: ReactNode;
}) {
  const [ref, size, onScreen] = useSceneBox();
  const width = (size.width / size.height) * SCENE_HEIGHT;
  const still = useSyncExternalStore(watchSceneMotion, ambientMotionStopped);
  const active = onScreen && !still;
  const attending = hasInstructors ? studentsInCourses : 0;
  // A settembre montare tutta la classe nello stesso aggiornamento dei
  // contatori blocca il disegno. Solo il numero di figure può attendere.
  const requested = useDeferredValue(school ? getSceneStudentCount(attending, activeMembers, false) : 0);
  const mixed = useMixedLesson(
    school, requested,
    getSceneStudentCount(8, activeMembers, width < NARROW_SCENE_UNITS), active, ref,
  );
  const profiles = school ? mixed.pupils : specifiedProfiles;
  const visible = school ? mixed.count : attending;
  const course = highestLesson(coverage);
  const guide = useMemo(() => demonstration(course), [course]);
  // I profili reali fissano la tecnica di ciascuno. La copertura cambia
  // solo il gesto del docente, senza ricalcolare la disposizione dei posti.
  const planCoverage = school ? NO_FORMS : coverage;
  const plan = useMemo(
    () => planInstructorScene({
      width,
      studentsInCourses: visible,
      activeMembers,
      rarityCounts,
      weaponShares,
      schoolYear,
      coverage: planCoverage,
    }),
    [activeMembers, planCoverage, rarityCounts, schoolYear, visible, weaponShares, width],
  );
  const scale = size.width / plan.span;
  const tunic = hasTechnician ? ROLE_COLORS.technician : ROLE_COLORS.instructor;
  const teaching = plan.students.length > 0;
  const instructor = school ? guide : profiles?.[0];

  // Correction round (13/10): every 60–90 s the instructor walks between the rows and back.
  const [phase, setPhase] = useState<RoundPhase>("lead");
  const walkerRef = useRef<HTMLDivElement>(null);
  // Off screen or with «Riduci animazioni» the instructor is back at his spot.
  const shownPhase: RoundPhase = active ? phase : "lead";
  // The round follows the rows it saw when it started: the plan is rebuilt at every tick
  // (contacts, students), and restarting the walk on each one kept the instructor
  // walking in place by his spot (bug of 13/10).
  const [round, setRound] = useState(() => ({ spot: plan.spot, stops: plan.stops }));
  const planRef = useRef(plan);
  useLayoutEffect(() => {
    planRef.current = plan;
  }, [plan]);
  useEffect(() => {
    if (!active || phase !== "lead") return undefined;
    let timer = 0;
    const arm = () => {
      timer = window.setTimeout(() => {
        const current = planRef.current;
        // Nobody in the rows right now: the next round, not a restart of the countdown.
        if (current.stops.length === 0) {
          arm();
          return;
        }
        setRound({ spot: current.spot, stops: current.stops });
        setPhase("out");
      }, nextRoundDelayMs());
    };
    arm();
    return () => window.clearTimeout(timer);
  }, [active, phase]);
  // Layout effect: the walk back starts before the next paint, so the walker never flashes at its spot.
  useLayoutEffect(() => {
    const element = walkerRef.current;
    const { spot, stops } = round;
    if (shownPhase === "lead" || !element) return undefined;
    if (typeof element.animate !== "function" || stops.length === 0) {
      const timer = window.setTimeout(() => setPhase("lead"), 0);
      return () => window.clearTimeout(timer);
    }
    const px = (units: number) => `translateX(${((units - spot) * scale).toFixed(1)}px)`;
    const last = stops[stops.length - 1];
    let animation: Animation;
    if (shownPhase === "out") {
      const n = stops.length;
      const frames: Keyframe[] = [{ transform: px(spot), offset: 0, easing: "ease-in-out" }];
      stops.forEach((stop, index) => {
        frames.push({ transform: px(stop), offset: (index + 0.45) / n, easing: "ease-in-out" });
        frames.push({ transform: px(stop), offset: (index + 1) / n, easing: "ease-in-out" });
      });
      animation = element.animate(frames, { duration: n * ROUND_STOP_MS, fill: "forwards" });
      animation.onfinish = () => setPhase("back");
    } else {
      animation = element.animate([{ transform: px(last) }, { transform: px(spot) }], { duration: ROUND_BACK_MS, easing: "ease-in-out", fill: "forwards" });
      animation.onfinish = () => setPhase("lead");
    }
    return () => animation.cancel();
    // round changes only together with the start of a walk.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownPhase, scale]);

  const lessonLevel = (profile?: AthleteProfile): KataLevel => {
    const form = profile?.form;
    if (!form) return plan.level;
    return form === 1 || form === 2 ? form : 3;
  };
  // Se la lama sale sopra la testa servono 110 unità dai piedi all'alone.
  // Tutti gli allievi della stessa fila mantengono le stesse proporzioni.
  const raised = plan.students.some(({ back }, i) => {
    const profile = profiles?.[i];
    const form = profile?.form ?? plan.level;
    return back && (form === 1 || form === 4 || form === 6) && !specialty(profile?.branch);
  });
  const rearScale = raised ? Math.min(.86, size.height * (77 / SCENE_HEIGHT) / (110 * scale)) : .86;
  const pupils = (back: boolean) => plan.students.map((student, i) => student.back === back
    ? <Pupil key={profiles?.[i]?.id ?? i} index={i} student={student} level={lessonLevel(profiles?.[i])}
        profile={profiles?.[i]} scale={back ? rearScale : 1} />
    : null);
  return (
    <div
      ref={ref}
      className={`iscene${onScreen ? "" : " is-offscreen"}${hasInstructors ? "" : " is-empty"}`}
      style={{ "--s": `${scale}px` } as CSSProperties}
      aria-hidden="true"
    >
      <LessonBackdrop width={width} stage={plan.stage} />
      {pupils(true)}
      {hasInstructors && !teaching && shownPhase === "lead" ? <Practicer tunic={tunic} moving={active} /> : null}
      {teaching && shownPhase === "lead" ? <Instructor x={plan.spot} tunic={tunic} level={lessonLevel(instructor)} profile={instructor} /> : null}
      {/* A round already started ends even if the courses empty the rows meanwhile. */}
      {shownPhase !== "lead" ? (
        <div ref={walkerRef} className="iscene-walker">
          <Walker x={round.spot} f={shownPhase === "out" ? 1 : -1} tunic={tunic} />
        </div>
      ) : null}
      {pupils(false)}
      {children}
    </div>
  );
});
