import { memo, useContext, useEffect, useEffectEvent, useState, type CSSProperties, type RefObject } from "react";
import { BoutPair } from "../arena/BoutPair";
import { TournamentBout } from "../arena/TournamentBout";
import { boutProfiles } from "../arena/boutGeometry";
import { GymInView, InterpolateGymBouts } from "./gymBoutRenderer";
import { addExchange, applyBoutEvent, planCutBout, planWeaponMoves, startBoutView, type BoutEvent, type BoutSide, type BoutView } from "../arena/boutChoreography";
import { GymLayer } from "./GymLayers";
import { GymActor } from "./GymPair";
import { specialty } from "./athleteMotion";
import { sameGymPair, type GymPair } from "./gymRoster";
import { POSES } from "./athletePoses";
import { GYM_DISARM_CHANCE } from "./gymMatch";
import { CENTRAL_PACE, SIDE_PACE, canSpar, nextIdleMs, planBout, rollsBout, type RackHold } from "./gymSparring";

/** Sulle arene senza arbitri si fanno solo scambi, senza punti né disarmi. */
function sideBout() {
  const events: BoutEvent[] = [];
  const wiggle = () => Math.round((Math.random() * 4 - 2) * 10) / 10;
  const durationMs = planBout(Math.random).reduce((at, exchange, i) =>
    addExchange((t, event) => events.push({ t, ...event }), at, exchange, i + 1, [wiggle(), wiggle()]), 0);
  planWeaponMoves(events, Math.random);
  return { events, durationMs };
}

/**
 * The main bout and all refereed bouts use the Arena final's choreography.
 * They end with a cut, sometimes after a Disarmo.
 * While a bout runs the pair is one small SVG layer
 * drawn by BoutPair; at rest it goes back to the compositor-only GymActors.
 * The point goes out with the «OH!» (onPoint), the only written call: no
 * technique names in the Scuola (14/10).
 */
export const GymBoutPair = memo(function GymBoutPair({
  leftX,
  rightX,
  profiles,
  index = 0,
  onPoint,
  hold,
  away = [false, false],
}: {
  leftX: number;
  rightX: number;
  profiles: GymPair;
  index?: number;
  onPoint?: (side: BoutSide) => void;
  /** Shared with the scene: whether one athlete is at the rack, whether the pair spars. */
  hold?: RefObject<RackHold>;
  /** Left and right athlete at the rack (concept R1). */
  away?: [boolean, boolean];
}) {

  const inView = useContext(GymInView);
  const interpolate = useContext(InterpolateGymBouts);
  const [view, setView] = useState<BoutView | { idle: BoutView["attacks"] }>(() => ({ idle: startBoutView().attacks }));
  const usesDual = useEffectEvent((side: BoutSide) => specialty(profiles[side === "a" ? 0 : 1].branch) === "dual");
  const match = !index || !!onPoint;
  const planMatch = useEffectEvent((stage: { left: number; right: number }) =>
    planCutBout(stage, Math.random, GYM_DISARM_CHANCE, profiles));
  const award = useEffectEvent((side: BoutSide) => onPoint?.(side));

  useEffect(() => {
    const rack = hold?.current; // the scene's object: same one for the whole effect
    const stage = { left: leftX, right: rightX };
    const pace = index ? SIDE_PACE : CENTRAL_PACE;
    let current = startBoutView();
    let timers: number[] = [];
    const later = (ms: number, next: () => void) => timers.push(window.setTimeout(next, ms));
    const idle = () => later(nextIdleMs(Math.random, pace), () => {
      timers = []; // everything scheduled before has fired
      if (!canSpar(index) || rack?.away || !rollsBout(Math.random, pace)) {
        idle();
        return;
      }
      if (rack) rack.busy = true;
      const bout = match ? planMatch(stage) : sideBout();
      // Monta la coppia prima del primo passo, anche se il primo evento è a t=0.
      setView(current);
      const first = bout.events.find((event) => event.type === "move")?.action?.attacker;
      const lead = first && current.attacks[first] && usesDual(first) ? 300 : 0;
      if (lead) later(0, () => setView({ ...current, prepare: first, moveMs: lead }));
      const start = performance.now() + lead;
      for (const event of bout.events) {
        later(lead + event.t, () => {
          current = applyBoutEvent(current, event.type === "move" ? { ...event, startedAt: start + event.t } : event);
          setView(current);
          if (event.type === "point") award(event.side);
        });
      }
      later(lead + bout.durationMs, () => {
        if (rack) rack.busy = false;
        current = { ...startBoutView(), attacks: current.attacks, turns: current.turns % 2 };
        setView({ idle: current.attacks });
        idle();
      });
    });
    idle();
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      if (rack) rack.busy = false;
    };
  }, [leftX, rightX, hold, index, match]);

  // Timers, turni, punti e prenotazioni della rastrelliera restano attivi.
  // Al rientro usiamo direttamente la posa corrente, senza riprodurre le precedenti.
  if (!inView) return null;
  if ("idle" in view) {
    return (
      <div className="gym-pair" data-court={index}>
        {away[0] ? null : <GymActor x={leftX} facing={1} saber={profiles[0].saber} profile={profiles[0]} delay={index * 1.3} guard={POSES.readyGuard(profiles[0], view.idle.a)} />}
        {away[1] ? null : <GymActor x={rightX} facing={-1} saber={profiles[1].saber} profile={profiles[1]} delay={index * 1.3 + 1.7} guard={POSES.readyGuard(profiles[1], view.idle.b)} />}
      </div>
    );
  }
  // Room for the footwork, the «OH!» above the heads and the sword flying behind.
  const finish = view.action ?? view.origin?.action;
  // Segui la presa dalla guardia fino al contatto e nel recupero.
  const rest = boutProfiles(profiles, view.action ? view.origin?.techniques : view.techniques);
  const followGuard = rest.some((profile, i) => {
    const side = i ? "b" : "a";
    const guard = POSES.readyGuard(profile, view.attacks[side] - Number(view.action?.attacker === side));
    return guard.derived || guard.twoHands || guard.forward || (guard.single && finish?.kind === "finish");
  });
  const followWeapon = (finish?.kind === "finish" && finish.headCut) || (finish?.kind === "cross" && finish.rin);
  const Pair = interpolate || followGuard || followWeapon ? TournamentBout : BoutPair;
  const box = { x: leftX - 100, y: 40, w: rightX - leftX + 200, h: 120 };
  return (
    <GymLayer box={box} className="gym-bout">
      <g className="gym-pair is-sparring" style={{ "--gym-move": `${view.moveMs}ms` } as CSSProperties}>
        <Pair view={view} stage={{ left: leftX, right: rightX }} sabers={{ a: profiles[0].saber, b: profiles[1].saber }} profiles={profiles} techniqueNames={false} />
      </g>
    </GymLayer>
  );
}, (a, b) => a.leftX === b.leftX && a.rightX === b.rightX && a.index === b.index &&
  a.onPoint === b.onPoint && a.hold === b.hold && a.away?.[0] === b.away?.[0] &&
  a.away?.[1] === b.away?.[1] && sameGymPair(a.profiles, b.profiles));
