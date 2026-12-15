import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { GYM_SABER_COLORS, type GymRarityCounts } from "../../content/gymStages";
import type { FormId } from "../../game/types";
import { motionReduced } from "../../shared/motion";
import { ATHLETE_HEAD_R, ATHLETE_INK } from "./athleteShape";
import { POSES } from "./athletePoses";
import type { AthleteProfile } from "./athleteMotion";
import { Blade, LessonAthlete } from "./LessonAthlete";
import { Sleeve, Trousers, Uniform } from "./instructorUniform";
import {
  ROUND_BACK_MS,
  ROUND_STOP_MS,
  IDLE_TRICK_MS,
  ROLE_COLORS,
  SCENE_HEIGHT,
  SCENE_TOP,
  idlePauseMs,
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
 * bodies) are SVG; every moving part (arms, staffs, the walking instructor, the
 * practising sword) is its own small HTML layer that the compositor turns or slides with
 * transform and opacity (instructor-scene.css). Still off screen, with «Riduci
 * animazioni» and without students.
 */

const INSTRUCTOR_BLADE = GYM_SABER_COLORS.legendary;

/** A box of the scene, 100 × 100 units around a figure standing on x (y 60–160). */
function FigureBox({ x, className, style, children }: { x: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div className={`iscene-box${className ? ` ${className}` : ""}`} style={{ "--bx": x, ...style } as CSSProperties}>
      {children}
    </div>
  );
}

const boxView = (x: number) => `${x - 50} 60 100 100`;

function Pupil({ student, level, profile }: { student: SceneStudent; level: KataLevel; profile?: AthleteProfile }) {
  return (
    <FigureBox x={student.x} className={student.back ? "is-back-row" : undefined}>
      <LessonAthlete x={student.x} f={-1} level={level} delay={student.delay} profile={profile}
        sample={student.weapon} color={GYM_SABER_COLORS[student.rarity]} />
    </FigureBox>
  );
}

function Instructor({ x, tunic, level, profile }: { x: number; tunic: string; level: KataLevel; profile?: AthleteProfile }) {
  return (
    <FigureBox x={x} className="is-instructor">
      <LessonAthlete x={x} f={1} level={level} delay={0} profile={profile ?? { form: level, uniform: "initiate" }}
        sample="long" color={INSTRUCTOR_BLADE} tunic={tunic} />
    </FigureBox>
  );
}

/** Keep both steps behind the hanging front panel of the kimono. */
function Walker({ x, f, tunic }: { x: number; f: 1 | -1; tunic: string }) {
  const { head, hand, end } = POSES.carry(x, f);
  return (
    <FigureBox x={x} className="is-walking">
      <div className="iscene-step"><svg viewBox={boxView(x)} aria-hidden="true"><Trousers x={x} f={f} /></svg></div>
      <div className="iscene-step is-b"><svg viewBox={boxView(x)} aria-hidden="true"><Trousers x={x} f={f} closed /></svg></div>
      <svg viewBox={boxView(x)} aria-hidden="true">
        <Uniform x={x} f={f} color={tunic} />
        <circle cx={head[0]} cy={head[1]} r={ATHLETE_HEAD_R} fill={ATHLETE_INK} />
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
      <Blade x1={hand} y1={111} x2={hand} y2={73} color={INSTRUCTOR_BLADE} />
      <line x1={hand} y1={111} x2={hand} y2={122} stroke="#4a5866" strokeWidth={3.6} strokeLinecap="round" />
      <line x1={hand} y1={115} x2={hand} y2={118} stroke="#8fa3b3" strokeWidth={3.9} />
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
        <circle cx={pose.head[0]} cy={pose.head[1]} r={ATHLETE_HEAD_R} fill={ATHLETE_INK} />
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

function Gym({ width, stage }: { width: number; stage: number }) {
  const floor = 150;
  const mid = width / 2;
  return (
    <svg className="iscene-backdrop" viewBox={`0 ${SCENE_TOP} ${width} ${SCENE_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="iscene-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#034965" />
          <stop offset="1" stopColor="#0a3a57" />
        </linearGradient>
      </defs>
      <rect x={0} y={SCENE_TOP} width={width} height={floor - SCENE_TOP} fill="url(#iscene-wall)" />
      <rect x={width - 96} y={60} width={70} height={34} rx={3} fill="rgb(108 211 214 / 18%)" />
      <path d={`M${width - 61} 60 V94 M${width - 96} 77 H${width - 26}`} stroke="#0a3a57" strokeWidth={3} fill="none" />
      <rect x={0} y={floor} width={width} height={40} fill="#06283f" />
      <path d={`M0 162 H${width} M0 172 H${width}`} stroke="#0e4563" strokeWidth={1.5} />
      {stage >= 1 ? <rect x={width * 0.18} y={144} width={width * 0.78} height={8} rx={3} fill="#177c89" /> : null}
      {stage >= 2 ? (
        // Lo stendardo della scuola, lo stesso della Palestra a metà misura (Andrea, 13/10).
        <g>
          <path d={`M${mid - 15} ${SCENE_TOP} H${mid + 15} V${SCENE_TOP + 35} L${mid} ${SCENE_TOP + 43} L${mid - 15} ${SCENE_TOP + 35} Z`} fill="#0a1f33" stroke="#f0b85a" strokeWidth={1.2} strokeLinejoin="round" />
          <image href="/assets/ordine-emblem.webp" x={mid - 9.5} y={SCENE_TOP + 4} width={19} height={25} />
        </g>
      ) : null}
    </svg>
  );
}

/** The rented room's bulb, swaying on its wire (as in the gym). */
function Bulb({ width }: { width: number }) {
  const mid = width / 2;
  return (
    <FigureBox x={mid} className="iscene-bulb" style={{ "--by": SCENE_TOP } as CSSProperties}>
      <svg viewBox={`${mid - 50} ${SCENE_TOP} 100 100`} aria-hidden="true">
        <path d={`M${mid} ${SCENE_TOP} V${SCENE_TOP + 22}`} stroke="#3b5566" strokeWidth={1.4} />
        <circle cx={mid} cy={SCENE_TOP + 26} r={4} fill="#fbf1dc" />
        <polygon points={`${mid - 6},${SCENE_TOP + 28} ${mid + 6},${SCENE_TOP + 28} ${mid + 50},150 ${mid - 50},150`} fill="#fbf1dc" opacity={0.07} />
      </svg>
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
  profiles,
  activeMembers,
  rarityCounts,
  weaponShares,
  schoolYear,
  coverage,
  hasInstructors,
  hasTechnician,
  children,
}: {
  studentsInCourses: number;
  profiles?: readonly AthleteProfile[];
  activeMembers: number;
  rarityCounts: GymRarityCounts;
  /** Members by weapon: with the rarities, the students drawn at every school year. */
  weaponShares: SceneWeaponShares;
  schoolYear: number;
  coverage: readonly FormId[];
  hasInstructors: boolean;
  /** With at least one Tecnico in the school the tunic turns lilac. */
  hasTechnician: boolean;
  /** The data chips over the scene. */
  children?: ReactNode;
}) {
  const [ref, size, onScreen] = useSceneBox();
  const scale = size.height / SCENE_HEIGHT;
  const width = Math.max(200, (size.width / size.height) * SCENE_HEIGHT);
  const plan = useMemo(
    () => planInstructorScene({
      width,
      studentsInCourses: hasInstructors ? studentsInCourses : 0,
      activeMembers,
      rarityCounts,
      weaponShares,
      schoolYear,
      coverage,
    }),
    [activeMembers, coverage, hasInstructors, rarityCounts, schoolYear, studentsInCourses, weaponShares, width],
  );
  const tunic = hasTechnician ? ROLE_COLORS.technician : ROLE_COLORS.instructor;
  const teaching = plan.students.length > 0;
  // The round does not follow the courses (Andrea, 13/10): only the screen and «Riduci animazioni».
  const active = onScreen && !motionReduced();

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

  const lessonLevel = (i: number): KataLevel => {
    const form = profiles?.[i]?.form;
    if (!form) return plan.level;
    return form === 1 || form === 2 ? form : 3;
  };
  const pupils = (back: boolean) => plan.students.map((student, i) => student.back === back
    ? <Pupil key={i} student={student} level={lessonLevel(i)} profile={profiles?.[i]} />
    : null);
  return (
    <div
      ref={ref}
      className={`iscene${onScreen ? "" : " is-offscreen"}${hasInstructors ? "" : " is-empty"}`}
      style={{ "--s": `${scale}px` } as CSSProperties}
      aria-hidden="true"
    >
      <Gym width={width} stage={plan.stage} />
      {plan.stage < 2 ? <Bulb width={width} /> : null}
      {pupils(true)}
      {hasInstructors && !teaching && shownPhase === "lead" ? <Practicer tunic={tunic} moving={active} /> : null}
      {teaching && shownPhase === "lead" ? <Instructor x={plan.spot} tunic={tunic} level={lessonLevel(0)} profile={profiles?.[0]} /> : null}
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
