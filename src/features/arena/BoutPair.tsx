import { useMemo, type CSSProperties } from "react";
import { Fighter } from "../people/GymPair";
import { POSES } from "../people/athletePoses";
import { NOVICE, specialty, type AthleteProfile, type PairProfiles } from "../people/athleteMotion";
import { SportLight } from "../people/AthleteLights";
import { canTurn, CONTACT_MS, type BoutEffect, type BoutSide, type BoutStage, type BoutView } from "./boutChoreography";
import { dropLayout } from "./boutGeometry";
import { boutFrame, prepareBoutMotion } from "./boutFrame";

const beginners: PairProfiles = [NOVICE, NOVICE];

function Effect({ effect, contact, tournament }: { effect: BoutEffect; contact?: { x: number; y: number }; tournament: boolean }) {
  switch (effect.kind) {
    case "clash":
      return contact && (
        <g className={tournament ? "fd-contact" : undefined} transform={`translate(${contact.x} ${contact.y})`}>
          {tournament && (
            <g className="fd-sparks" style={{ animationDuration: `${CONTACT_MS}ms` }}>
              <path d="M-3 -5l-4 -9M3 -4l7 -6M-6 1l-9 3M5 3l8 5M1 6l1 5" />
              <path d="M-5 -3l-6 -3M2 -7l1 -9M7 -1l9 -2M-3 5l-4 5" />
            </g>
          )}
          <g className="gym-clash" style={{ animationDuration: `${CONTACT_MS}ms` }}>
            <path d="M0 -6.5 L1.5 -1.5 L6.5 0 L1.5 1.5 L0 6.5 L-1.5 1.5 L-6.5 0 L-1.5 -1.5 Z" />
          </g>
        </g>
      );
    case "touch":
      return (
        <g transform={`translate(${effect.x} ${effect.y})`}>
          <g className="fd-touch"><circle r={5} /><circle r={9} /></g>
        </g>
      );
    case "oh":
      return <text className="fd-oh" x={effect.x} y={effect.y} textAnchor="middle">OH!</text>;
    case "tech":
      return (
        <text className="fd-tech" x={effect.x} y={effect.y} textAnchor="middle">
          {effect.moment.name}
          <tspan className="fd-tech-sub" x={effect.x} dy={11}>
            {[effect.moment.kind, effect.moment.form].filter(Boolean).join(" · ")}
          </tspan>
        </text>
      );
  }
}

/** La caduta parte dalla posizione dell'elsa al distacco. */
function Dropped({ saber, color, profile }: { saber: ReturnType<typeof dropLayout>; color: string; profile: AthleteProfile }) {
  const { hilt } = profile;
  const special = specialty(profile.branch);
  const { bx, by } = saber;
  const angle = Math.atan2(bx, -by) * 180 / Math.PI;
  return (
    <g transform={`translate(${saber.x} ${saber.y})`}>
      <g
        className="fd-dropped"
        data-down={saber.down || undefined}
        style={{ "--dx": `${saber.dx}px`, "--floor": `${saber.floor}px`, "--spin": `${saber.spin}deg` } as CSSProperties}
      >
        <SportLight hilt={hilt} kind={special ?? "long"} x={0} y={0} angle={angle} color={color} held={false} />
        {special === "dual" && <SportLight hilt={hilt} kind="dual" x={-6} y={-3} angle={angle - 7} color={color} held={false} />}
      </g>
    </g>
  );
}

/**
 * The two athletes of a bout drawn from a BoutView (boutChoreography.ts): the
 * Arena final and the central pair of the gym show the same fight. Only the
 * tournaments name the techniques («Disarmo», «SAPD»…); in the Scuola the only
 * written call is the «OH!» (Andrea, 14/10).
 */
export function BoutPair({
  view,
  stage,
  sabers,
  techniqueNames = true,
  demo = false,
  profiles: pair = beginners,
  progress,
  frame,
}: {
  view: BoutView;
  stage: BoutStage;
  sabers: Record<BoutSide, string>;
  techniqueNames?: boolean;
  /** Le dimostrazioni senza .gym-pair non usano il passo CSS ereditato dai figli. */
  demo?: boolean;
  profiles?: PairProfiles;
  progress?: number;
  /** La regia può aver già calcolato il fotogramma per gli effetti di contatto. */
  frame?: ReturnType<typeof boutFrame>;
}) {
  const tournament = progress !== undefined;
  const interpolate = tournament && !frame;
  const motion = useMemo(() => interpolate ? prepareBoutMotion(stage, pair, view) : undefined,
    [stage, pair, view, interpolate]);
  const { profiles, steps, tips, hands, swords, feet, trails, contact, guardWeight } =
    frame ?? (motion && tournament ? motion(progress) : boutFrame(stage, pair, view));
  const locked = view.effects.some((e) => e.kind === "clash") || (view.action && view.poses[view.action.attacker].sweep === 1);
  const fighter = (side: BoutSide) => {
    const pose = view.poses[side];
    const index = side === "a" ? 0 : 1;
    const step = steps[index];
    const x = side === "a" ? stage.left : stage.right;
    const waiting = view.action && view.action.kind !== "cross" && view.action.attacker !== side;
    const scripted = !!hands?.[side] || pose.angle !== undefined || pose.sweep !== undefined;
    const preparing = view.prepare === side && specialty(profiles[index].branch) === "dual";
    const atRest = !view.action && !view.recovery;
    const phase = preparing ? "prepare" : atRest ? "idle" : "engaged";
    const rest = !view.action && !tips[side] ? POSES.readyGuard(profiles[index], view.attacks[side]) : undefined;
    return (
      <g className="gym-step" data-contact={locked || undefined} data-scripted={scripted || undefined}
        data-interpolated={tournament || undefined}
        style={{ transform: `translateX(${step}px)`, "--step": demo ? undefined : step, transition: locked || tournament ? "none" : undefined } as CSSProperties}>
        <ellipse cx={x} cy="150" rx="19" ry="2.4" fill="#060911" opacity=".52" />
        {trails?.[side] && <path d={trails[side]} fill={sabers[side]} opacity=".22" />}
        <g className={view.hit === side ? "fd-hit" : undefined}>
          <Fighter
            x={x}
            facing={side === "a" ? 1 : -1}
            saber={sabers[side]}
            profile={profiles[index]}
            accent={POSES.recovery(view.recovery ?? 0, view.moveMs)}
            pose={waiting || atRest || rest?.derived || rest?.single || rest?.twoHands ? "guard" : pose.pose}
            tip={tips[side]}
            sword={swords?.[side]}
            hand={hands?.[side]}
            guardWeight={guardWeight?.[side]}
            feet={tournament ? feet?.[side] ?? POSES.fencingStep(0, 0) : undefined}
            targetY={view.action?.kind === "finish" && view.action.attacker === side ? view.action.y : undefined}
            guard={rest?.derived ? rest : POSES.readyGuard(profiles[index], view.attacks[side], phase)}
            singleStaff={view.action?.attacker === side && view.action.singleStaff}
            turns={view.turns}
            turning={canTurn(view.recovery, view.moveMs)}
            declare={pose.declare}
            unarmed={pose.unarmed || view.dropped?.side === side}
            body={pose.body}
            delay={side === "a" || view.hit === side ? 0 : 1.7}
          />
        </g>
      </g>
    );
  };
  return (
    <>
      {fighter("a")}
      {fighter("b")}
      {view.dropped ? <Dropped saber={dropLayout(stage, pair, view.dropped)} color={sabers[view.dropped.side]}
        profile={profiles[view.dropped.side === "a" ? 0 : 1]} /> : null}
      {view.effects.map((effect) => (techniqueNames || effect.kind !== "tech" ? <Effect key={effect.id} effect={effect} contact={contact} tournament={tournament} /> : null))}
    </>
  );
}
