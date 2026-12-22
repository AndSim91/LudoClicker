import type { FighterBody } from "../people/fighterBodies";
import { pickTechniqueForm } from "../../game/athleteStats";
import { singleStaffAttack, specialty, type MotionForm, type PairProfiles } from "../people/athleteMotion";
import { HEAD_CUT, HEAD_Y, type CutForm } from "../people/headCut";
import { exchangeSteps, type GymExchange } from "../people/gymSparring";
import { ease } from "../people/sceneMotion";

/**
 * How two stick athletes fight, shared by the Arena final of the tournaments
 * (finalDuelTimeline.ts) and the central pair of the gym (GymBoutPair.tsx):
 * exchanges, the cut that scores with its «OH!», the Disarmo. Every beat is an
 * event at a time `t` (ms); applyBoutEvent folds them into what is drawn.
 * Units are the gym's: feet at y 150, hand at 116.
 */

export type BoutSide = "a" | "b";

export interface BoutMoment {
  kind: "COM" | "SAPD";
  name: string;
  /** «Forma 1», «Forma 3 Spada Lunga»; none for a Disarmo. */
  form?: string;
  motionForm?: MotionForm;
}

/** Cuts that score: never a thrust. `from` is the blade's starting angle, `y` where it lands. */
export const STRIKES = [
  { name: "Fendente alla spalla", from: -105, y: 106 },
  { name: "Tondo al fianco", from: -165, y: 121 },
  { name: "Montante al busto", from: 85, y: 116 },
  { name: "Diagonale al braccio", from: -60, y: 111 },
  { name: "Taglio alla gamba", from: -40, y: 137 },
] as const;

// Taglio orizzontale scelto dalla scena, fuori dal sorteggio degli altri duelli.
export const LATERAL_CUT = { name: "Laterale al fianco", from: -118, y: 121, lateral: true } as const;
export const FIRST_FORM_STRIKES = [
  { ...STRIKES[0], name: "Diagonale", form: 1 },
  { ...STRIKES[1], name: "Laterale", form: 1 },
  { ...STRIKES[2], name: "Montante", y: 137, form: 1 },
  { ...LATERAL_CUT, name: "Laterale inverso", form: 1 },
] as const;
export type BoutStrike = (typeof STRIKES)[number] | typeof LATERAL_CUT
  | (typeof FIRST_FORM_STRIKES)[number]
  | { name: "Fendente alla testa"; from: -96; y: number; headCut: CutForm };

export interface BoutAssault {
  winner: BoutSide;
  strike: BoutStrike;
  motionForm?: MotionForm;
  attackRoll?: number;
  /** A COM or SAPD is the decisive cut of an assault won by whoever performs it. */
  moment?: BoutMoment;
}

/** Where the two athletes stand (x of each body), in gym units. */
export interface BoutStage {
  left: number;
  right: number;
}

export interface FighterPose {
  pose: "guard" | "attack";
  angle?: number;
  sweep?: number;
  declare?: boolean;
  unarmed?: boolean;
  body?: FighterBody;
}

/** Conserva l'incrocio anche quando, durante la caduta, inizia il gesto successivo. */
export interface DroppedSaber {
  side: BoutSide;
  steps: [number, number];
  height: number;
  dx: number;
  down?: boolean;
  techniques?: BoutTechniques;
}

export type BoutEffect =
  | { id: number; kind: "clash" }
  | { id: number; kind: "touch" | "oh"; x: number; y: number }
  | { id: number; kind: "tech"; x: number; y: number; moment: BoutMoment };

export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** I due sorteggi restano gli stessi per tutta l'azione, inclusi recupero e disarmo. */
export interface BoutTechniques {
  attacker: BoutSide;
  motionForm?: MotionForm;
  attackRoll?: number;
  parryRoll?: number;
}

type Action = BoutTechniques & { singleStaff?: boolean } & (
  | { kind: "cross"; height: number; rin?: "Disarmo" }
  | { kind: "feint" }
  | { kind: "finish"; from: number; x: number; y: number; lateral?: boolean; headCut?: CutForm; rin?: "Settima" | "Ottava" }
);

export type BoutEvent = { t: number } & (
  | { type: "move"; ms: number; steps: [number, number]; recovery?: number; action?: Action; prepare?: BoutSide; startedAt?: number }
  | { type: "pose"; side: BoutSide; pose: FighterPose }
  | { type: "effect"; effect: DistributiveOmit<BoutEffect, "id"> }
  | { type: "hit"; side: BoutSide }
  | { type: "point"; side: BoutSide }
  | { type: "drop"; saber: DroppedSaber }
  | { type: "pickup" }
);

export type AddBoutEvent = (t: number, event: DistributiveOmit<BoutEvent, "t">) => void;

/** A coreografia completa, per lasciare invariati tempi, punti e sorteggi precedenti.
 * La mano che attaccherà può avanzare già nel recupero immediatamente precedente. */
export function planWeaponMoves(events: readonly { type: string; action?: Action; prepare?: BoutSide }[], roll: () => number) {
  let rest;
  for (const event of events) {
    if (event.type !== "move") continue;
    const { action } = event;
    if (action && rest) rest.prepare = action.attacker;
    rest = action ? undefined : event;
    if (!action) continue;
    if (action.kind !== "feint") action.singleStaff = singleStaffAttack(roll);
    if (!action.motionForm) action.attackRoll ??= roll();
    if (action.kind === "cross") action.parryRoll = roll();
  }
}

export const CONTACT_MS = 96;
export const OTTAVA = { bind: 620, press: 620 + CONTACT_MS, low: 970, hit: 1400 };
// Nel Disarmo la presa cede durante la pressione, prima del laterale dell'Ottava.
const RIN_DROP_MS = OTTAVA.press + 150;
export function rinBinding(attacker: BoutSide, ms: number) {
  const steps: [number, number] = attacker === "a" ? [12, 0] : [0, -12];
  return { steps, height: 101 + 26 * ease(OTTAVA.press, OTTAVA.low, ms) };
}
export const canTurn = (recovery: number | undefined, ms: number) => !!recovery && ms >= 180;

/** What a bout looks like at a given moment. */
export interface BoutView {
  action?: Action;
  techniques?: BoutTechniques;
  /** Partenza dell'ultimo passo. Nessuna catena di fotogrammi precedenti. */
  origin?: BoutPosition & { startedAt?: number };
  prepare?: BoutSide;
  attacks: Record<BoutSide, number>;
  turns: number;
  recovery?: number;
  steps: [number, number];
  moveMs: number;
  poses: Record<BoutSide, FighterPose>;
  hit?: BoutSide;
  effects: BoutEffect[];
  dropped?: DroppedSaber;
  nextId: number;
}

export type BoutPosition = Pick<BoutView, "action" | "steps" | "poses" | "effects" | "techniques">;

export const startBoutView = (): BoutView => ({
  attacks: { a: 0, b: 0 },
  turns: 0,
  steps: [0, 0],
  moveMs: 0,
  poses: { a: { pose: "attack" }, b: { pose: "attack" } },
  effects: [],
  nextId: 1,
});

/** Folds one beat into the view; «point» is for whoever keeps the score. */
export function applyBoutEvent<V extends BoutView>(view: V, event: BoutEvent): V {
  switch (event.type) {
    case "move": {
      const { action, recovery, ms, steps } = event;
      const side = action?.attacker;
      const techniques = action ?? (recovery ? view.techniques : undefined);
      return {
        ...view, action, techniques, prepare: event.prepare, recovery, steps, moveMs: ms, hit: undefined,
        origin: { action: view.action, techniques: view.techniques, steps: view.steps, poses: view.poses, effects: view.effects, startedAt: event.startedAt },
        attacks: side ? { ...view.attacks, [side]: view.attacks[side] + 1 } : view.attacks,
        turns: view.turns + (canTurn(recovery, ms) ? 1 : 0),
        effects: view.effects.filter((effect) => effect.kind !== "clash"),
      };
    }
    case "pose":
      return {
        ...view, poses: { ...view.poses, [event.side]: event.pose },
        effects: event.pose.angle === undefined ? view.effects : view.effects.filter((effect) => effect.kind !== "clash"),
      };
    case "effect":
      // Old effects have already faded (CSS); keep the list short.
      return {
        ...view,
        effects: [...view.effects.slice(-7), { ...event.effect, id: view.nextId } as BoutEffect],
        nextId: view.nextId + 1,
      };
    case "hit":
      return { ...view, hit: event.side };
    case "drop":
      return { ...view, dropped: { ...event.saber, techniques: view.techniques },
        effects: view.effects.filter(effect => effect.kind !== "clash") };
    case "pickup":
      return { ...view, dropped: undefined };
    case "point":
      return view;
  }
}

const between = (roll: () => number, low: number, high: number) => low + roll() * (high - low);

/** L'incrocio occupa parte dello scambio, senza spostare i punti o allungare la gara. */
export function addExchange(add: AddBoutEvent, at: number, exchange: GymExchange, recovery: number, rest: [number, number]) {
  const { attackMs, recoverMs, clash, reach } = exchange;
  const attacker = exchange.attacker === 0 ? "a" : "b";
  const ms = attackMs - (clash ? 40 : 0);
  const pause = clash ? CONTACT_MS : 0;
  const action: Action = clash ? { attacker, kind: "cross", height: 99 + (reach % 6) } : { attacker, kind: "feint" };
  add(at, { type: "move", ms, steps: exchangeSteps(exchange), action });
  if (clash) add(at + ms, { type: "effect", effect: { kind: "clash" } });
  const end = at + attackMs + recoverMs;
  const back = at + ms + pause;
  add(back, { type: "move", ms: end - back, steps: rest, recovery });
  return end;
}

/**
 * Feints and binds: someone attacks, the blades meet (mostly), both reset their
 * feet. Stops before going past `budgetMs`; returns when the last one ends.
 */
export function addExchanges(add: AddBoutEvent, from: number, budgetMs: number, roll: () => number): number {
  let at = from;
  let recovery = 0;
  while (true) {
    const attacker = roll() < 0.5 ? 0 : 1;
    const reach = Math.round(between(roll, 5, 12));
    const attackMs = Math.round(between(roll, 170, 300));
    const recoverMs = Math.round(between(roll, 220, 440));
    const clash = roll() < 0.8;
    if (at - from + attackMs + recoverMs > budgetMs) break;
    const wiggle = () => Math.round((roll() * 6 - 3) * 10) / 10;
    at = addExchange(add, at, { attacker, reach, attackMs, recoverMs, clash }, ++recovery, [wiggle(), wiggle()]);
  }
  return at;
}

const BIND_MS = 480;
const FLY_MS = 820;
const DISARM_CUT_MS = 340;
/** The bind, the flight, then the cut lands just as the sword hits the floor. */
export const DISARM_MS = BIND_MS + FLY_MS - 160 + DISARM_CUT_MS;
// The blade winds round the other's and flicks up.
const BIND_ANGLES = [-12, 18, 42, 28, 2, -26, -55, -78];

export function headStrike(form: MotionForm): BoutStrike | undefined {
  if (form === 1 || form === 4 || form === 6) {
    return { name: "Fendente alla testa", from: -96, y: HEAD_Y, headCut: form };
  }
}

/** In un repertorio misto scegliamo la Forma prima del bersaglio. Anche il
 * taglio che segue un disarmo rispetta il repertorio dell'attaccante. */
export function planFinish(assault: BoutAssault, profiles: PairProfiles | undefined, roll: () => number): BoutAssault {
  if (!profiles || assault.motionForm || assault.attackRoll !== undefined ||
    (assault.moment && assault.moment.name !== "Disarmo")) return assault;
  const profile = profiles[assault.winner === "a" ? 0 : 1];
  if (specialty(profile.branch)) return assault;
  const head = !assault.moment && roll() < 1 / (STRIKES.length + 1);
  if (!head && profile.form !== 1 && !profile.repertoire?.includes(1)) return assault;
  const attackRoll = roll();
  const form = assault.moment?.motionForm ??
    (profile.repertoire?.length ? pickTechniqueForm(profile.repertoire, attackRoll) : profile.form);
  const strike = head ? headStrike(form) : undefined;
  if (!strike && form === 1) {
    return { ...assault, motionForm: 1, strike: FIRST_FORM_STRIKES[Math.floor(roll() * FIRST_FORM_STRIKES.length)] };
  }
  return { ...assault, attackRoll, strike: strike ?? assault.strike };
}

function firstFormRin(moment?: BoutMoment) {
  if (moment?.motionForm === 1 && (moment.name === "Settima" || moment.name === "Ottava")) return moment.name;
}

/** How long the decisive move of an assault takes. */
export function decisiveMs(assault: BoutAssault, disarming: boolean) {
  if (disarming) return DISARM_MS;
  const rin = firstFormRin(assault.moment);
  if (rin === "Settima") return 1040;
  if (rin === "Ottava") return OTTAVA.hit;
  if (assault.moment) return 560;
  return "headCut" in assault.strike ? HEAD_CUT[assault.strike.headCut].stop / 2 : 340;
}

/** The cut that scores: the blade sweeps onto the other's body, a flash, then «OH!». */
export function decisive(add: AddBoutEvent, stage: BoutStage, at: number, ms: number, assault: BoutAssault, dropDx?: number) {
  const attacker = assault.winner;
  const defender = attacker === "a" ? "b" : "a";
  const dir = attacker === "a" ? 1 : -1;
  const rin = firstFormRin(assault.moment);
  const strike = rin === "Settima" ? { from: -105, y: 110 }
    : rin === "Ottava" ? { ...LATERAL_CUT, y: 116 }
    : assault.moment ? { ...assault.strike, from: -150 } : assault.strike;
  const defShift = 4 * dir;
  const defX = (defender === "a" ? stage.left : stage.right) + defShift;
  const headCut = "headCut" in strike ? strike.headCut : undefined;
  const offset = headCut ? 1.6 : rin === "Settima" ? 7 : 5;
  const contact = { x: defX - offset * dir, y: strike.y };
  const motionForm = assault.moment?.motionForm ?? headCut ?? assault.motionForm ?? ("form" in strike ? strike.form : undefined);
  const base = attacker === "a" ? stage.left : stage.right;

  if (assault.moment) add(at, { type: "effect", effect: { kind: "tech", x: base, y: 60, moment: assault.moment } });
  add(at, { type: "move", ms, steps: attacker === "a" ? [0, defShift] : [defShift, 0],
    action: { kind: "finish", attacker, rin, motionForm, attackRoll: assault.attackRoll,
      from: strike.from, lateral: "lateral" in strike, headCut, ...contact } });
  const frames = assault.moment ? 10 : 7;
  const bind = rin === "Ottava" ? OTTAVA.bind / OTTAVA.hit : undefined;
  for (let frame = 0; frame <= frames; frame += 1) {
    if (bind && frame === Math.ceil(frames * bind)) {
      add(at + ms * bind, { type: "effect", effect: { kind: "clash" } });
    }
    add(at + (ms * frame) / frames, { type: "pose", side: attacker, pose: { pose: "attack", sweep: frame / frames } });
  }
  add(at + ms, { type: "effect", effect: { kind: "touch", x: contact.x, y: contact.y } });
  add(at + ms, { type: "hit", side: defender });
  add(at + ms + 240, { type: "pose", side: defender, pose: { pose: "guard", declare: true, unarmed: dropDx !== undefined } });
  add(at + ms + 240, { type: "effect", effect: { kind: "oh", x: defX, y: 74 } });
  add(at + ms + 240, { type: "point", side: attacker });
  if (dropDx === undefined) {
    add(at + ms + 1_100, { type: "pose", side: defender, pose: { pose: "attack" } });
    add(at + ms + 1_100, { type: "pose", side: attacker, pose: { pose: "attack" } });
    add(at + ms + 1_100, { type: "move", ms: 500, steps: [0, 0] });
    return;
  }
  // Disarmed: off to pick the sword up, then back on guard.
  const fetch = dropDx * 0.8;
  add(at + ms + 700, { type: "pose", side: attacker, pose: { pose: "guard" } });
  add(at + ms + 700, { type: "move", ms: 350, steps: attacker === "a" ? [0, fetch] : [fetch, 0] });
  add(at + ms + 1_050, { type: "pickup" });
  add(at + ms + 1_050, { type: "pose", side: defender, pose: { pose: "guard" } });
  add(at + ms + 1_050, { type: "move", ms: 400, steps: [0, 0] });
  add(at + ms + 1_450, { type: "pose", side: defender, pose: { pose: "attack" } });
  add(at + ms + 1_450, { type: "pose", side: attacker, pose: { pose: "attack" } });
}

/** In Forma 1 il rin batte la lama verso terra. Le altre Forme la fanno volare
 * dietro l'avversario. Seguono lo stesso taglio a mani vuote e la raccolta. */
export function disarm(add: AddBoutEvent, stage: BoutStage, at: number, assault: BoutAssault) {
  const attacker = assault.winner;
  const defender = attacker === "a" ? "b" : "a";
  const dir = attacker === "a" ? 1 : -1;
  const base = attacker === "a" ? stage.left : stage.right;
  if (assault.moment) add(at, { type: "effect", effect: { kind: "tech", x: base, y: 60, moment: assault.moment } });
  const motionForm = assault.moment?.motionForm ?? assault.motionForm;
  const down = motionForm === 1;
  const ms = down ? RIN_DROP_MS : BIND_MS;
  const { steps, height } = down ? rinBinding(attacker, ms)
    : { steps: (attacker === "a" ? [9, 0] : [0, -9]) as [number, number], height: 102 };
  add(at, { type: "move", ms: down ? ms : 120, steps, action: {
    kind: "cross", attacker, height, motionForm, attackRoll: assault.attackRoll, rin: down ? "Disarmo" : undefined,
  } });
  add(at + (down ? OTTAVA.bind : 120), { type: "effect", effect: { kind: "clash" } });
  if (!down) {
    const turn = 120 + CONTACT_MS;
    BIND_ANGLES.forEach((angle, index) => {
      const t = at + turn + ((BIND_MS - turn) * index) / (BIND_ANGLES.length - 1);
      add(t, { type: "pose", side: attacker, pose: { pose: "attack", angle } });
    });
  }
  const drop = at + ms;
  const dx = dir * (down ? 8 : 52);
  add(drop, { type: "pose", side: defender, pose: { pose: "guard", unarmed: true } });
  add(drop, { type: "hit", side: defender });
  add(drop, { type: "drop", saber: { side: defender, steps, height, dx, down } });
  decisive(add, stage, at + DISARM_MS - DISARM_CUT_MS, DISARM_CUT_MS, { ...assault, motionForm, moment: undefined }, dx);
}

/** Recovering after the decisive move: back on guard, or the sword picked up. */
export const AFTERMATH_MS = { cut: 1_700, disarm: 2_050 };

/**
 * A bout of the gym: a few exchanges, then a cut that scores (or, now and then,
 * a Disarmo and the cut). The point goes to `winner` with the «OH!».
 */
export function planCutBout(
  stage: BoutStage,
  roll: () => number,
  disarmChance: number,
  profiles?: PairProfiles,
): { events: BoutEvent[]; durationMs: number; winner: BoutSide; disarmed: boolean } {
  const events: BoutEvent[] = [];
  const add: AddBoutEvent = (t, event) => events.push({ t: Math.round(t), ...event } as BoutEvent);
  const winner: BoutSide = roll() < 0.5 ? "a" : "b";
  const disarmed = roll() < disarmChance;
  const strike = STRIKES[Math.min(STRIKES.length - 1, Math.floor(roll() * STRIKES.length))];
  const assault = planFinish(disarmed
    ? { winner, strike, moment: { kind: "SAPD", name: "Disarmo" } }
    : { winner, strike }, profiles, roll);
  const at = addExchanges(add, 0, Math.round(between(roll, 1_200, 2_600)), roll);
  if (disarmed) disarm(add, stage, at, assault);
  else decisive(add, stage, at, decisiveMs(assault, false), assault);
  const durationMs = at + decisiveMs(assault, disarmed) + AFTERMATH_MS[disarmed ? "disarm" : "cut"];
  planWeaponMoves(events, roll);
  return { events: events.sort((x, y) => x.t - y.t), durationMs, winner, disarmed };
}
