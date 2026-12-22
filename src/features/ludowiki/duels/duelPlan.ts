import { pickTechniqueForm } from "../../../game/athleteStats";
import {
  addExchanges, AFTERMATH_MS, applyBoutEvent, decisive, decisiveMs, disarm, planFinish, planWeaponMoves, startBoutView, STRIKES,
  type AddBoutEvent, type BoutEvent, type BoutSide, type BoutView,
} from "../../arena/boutChoreography";
import { boutProfiles } from "../../arena/boutGeometry";
import type { MemberProfile } from "../../people/memberProfile";
import { LOSE_BODIES, WIN_BODIES } from "../../people/fighterBodies";
import { seededRoll } from "../../tournaments/finalDuel";
import { duelProfile, techniques, type Lineup } from "./duelFighter";

export const STAGE = { left: 270, right: 370 };
export const POINTS_TO_WIN = 3;

interface Beat {
  t: number;
  moveAt: number;
  view: BoutView;
  score: Record<BoutSide, number>;
  caption: string;
}

const opponent = (side: BoutSide) => side === "a" ? "b" : "a";

/** Ogni prova ha un proprio copione ripetibile, indipendente dalla partita. */
export function planDuel(lineup: Lineup, seed: string, preview?: BoutSide) {
  const profiles: [MemberProfile, MemberProfile] = [duelProfile(lineup.a), duelProfile(lineup.b)];
  const choices = { a: techniques(lineup.a.forms), b: techniques(lineup.b.forms) };
  const roll = seededRoll(seed);
  const pick = <T>(list: readonly T[]) => list[Math.floor(roll() * list.length)];
  const events: BoutEvent[] = [];
  const add: AddBoutEvent = (t, event) => events.push({ ...event, t: Math.round(t) } as BoutEvent);
  const cuts = new Map<number, string>();
  const points = { a: 0, b: 0 };
  let at = 300;
  let winner: BoutSide = preview ?? (roll() < .5 ? "a" : "b");
  while (true) {
    const { sequence } = lineup[winner];
    const name = sequence[points[winner] % sequence.length];
    const options = choices[winner];
    const choice = options.find(option => option.label === name) ?? pick(options);
    const strike = choice.strike ?? pick(STRIKES);
    // I vecchi tagli rimangono disponibili solo alle altre Forme portate.
    const repertoire = profiles[winner === "a" ? 0 : 1].repertoire;
    const motionForm = choice.group === "other" && repertoire?.includes(1)
      ? pickTechniqueForm(repertoire.filter(form => form !== 1), roll()) : undefined;
    const planned = { winner, strike, motionForm, moment: choice.moment };
    const disarming = choice.moment?.name === "Disarmo";
    const assault = disarming ? planFinish(planned, profiles, roll) : planned;
    const ms = decisiveMs(assault, disarming);
    if (!preview) at = addExchanges(add, at, 1450 + roll() * 1350, roll);
    cuts.set(at, choice.moment?.name ?? assault.strike.name);
    if (disarming) disarm(add, STAGE, at, assault);
    else decisive(add, STAGE, at, ms, assault);
    at += ms + AFTERMATH_MS[disarming ? "disarm" : "cut"];
    points[winner]++;
    if (points[winner] >= (preview ? sequence.length : POINTS_TO_WIN)) break;
    if (preview) continue;
    // Un'apertura a testa assicura che si vedano entrambi i colpi scelti.
    winner = points.a + points.b === 1 ? opponent(winner) : roll() < .5 ? "a" : "b";
  }
  if (!preview) {
    add(at, { type: "pose", side: winner, pose: { pose: "guard", body: pick(WIN_BODIES) } });
    add(at, { type: "pose", side: opponent(winner), pose: { pose: "guard", body: pick(LOSE_BODIES) } });
  }
  planWeaponMoves(events, roll);

  // Si calcolano una sola volta pose, punteggio e descrizione di ciascun evento.
  let beat: Beat = { t: 0, moveAt: 0, view: startBoutView(), score: { a: 0, b: 0 }, caption: "In guardia" };
  const beats = [beat];
  for (const event of events) {
    const { t } = event;
    beat = { ...beat, t, view: applyBoutEvent(beat.view, event) };
    if (event.type === "point") {
      beat.score = { ...beat.score, [event.side]: beat.score[event.side] + 1 };
    }
    if (event.type === "move") {
      beat.moveAt = t;
      const { action } = event;
      if (action) {
        const side = action.attacker;
        const form = boutProfiles(profiles, action)[side === "a" ? 0 : 1].form;
        const move = cuts.get(t) ?? (action.kind === "feint" ? "Finta" : action.kind === "cross" ? "Incrocio" : "Colpo dopo il disarmo");
        beat.caption = `${lineup[side].name} · ${move} · F${form}`;
      }
    }
    beats.push(beat);
  }
  return { beats, profiles, duration: at, winner, preview };
}

export type DuelPlan = ReturnType<typeof planDuel>;
