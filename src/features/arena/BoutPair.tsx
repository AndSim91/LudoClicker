import type { CSSProperties } from "react";
import { Fighter } from "../people/GymPair";
import { POSES } from "../people/athletePoses";
import { NOVICE, specialty, type PairProfiles } from "../people/athleteMotion";
import { SportLight, type Specialty } from "../people/AthleteLights";
import { canTurn, CONTACT_MS, type BoutEffect, type BoutSide, type BoutStage, type BoutView } from "./boutChoreography";
import { boutLayout, dropLayout } from "./boutGeometry";

function Effect({ effect, contact }: { effect: BoutEffect; contact?: { x: number; y: number } }) {
  switch (effect.kind) {
    case "clash":
      return contact && (
        <g transform={`translate(${contact.x} ${contact.y})`}>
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

/** Disarmo: the sword spins through the air and lands flat behind its owner (CSS, final-duel.css). */
function Dropped({ saber, color, special }: { saber: ReturnType<typeof dropLayout>; color: string; special?: Specialty }) {
  const { bx, by } = saber;
  const angle = Math.atan2(bx, -by) * 180 / Math.PI;
  return (
    <g transform={`translate(${saber.x} ${saber.y})`}>
      <g
        className="fd-dropped"
        style={{ "--dx": `${saber.dx}px`, "--floor": `${saber.floor}px`, "--spin": `${saber.spin}deg` } as CSSProperties}
      >
        {special ? (
          <>
            <SportLight kind={special} x={0} y={0} angle={angle} color={color} />
            {special === "dual" && <SportLight kind="dual" x={-6} y={-3} angle={angle - 7} color={color} />}
          </>
        ) : (
          <>
            <line className="gym-saber" x1={0} y1={0} x2={bx} y2={by} style={{ color }} />
            <line className="fd-hilt" x1={0} y1={0} x2={-bx * 0.18} y2={-by * 0.18} />
          </>
        )}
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
  profiles = [NOVICE, NOVICE],
}: {
  view: BoutView;
  stage: BoutStage;
  sabers: Record<BoutSide, string>;
  techniqueNames?: boolean;
  profiles?: PairProfiles;
}) {
  const { steps, tips, contact } = boutLayout(stage, profiles, view);
  const locked = view.effects.some((e) => e.kind === "clash") || (view.action && view.poses[view.action.attacker].sweep === 1);
  const fighter = (side: BoutSide) => {
    const pose = view.poses[side];
    const index = side === "a" ? 0 : 1;
    const step = steps[index];
    const x = side === "a" ? stage.left : stage.right;
    const waiting = view.action && view.action.kind !== "cross" && view.action.attacker !== side;
    const scripted = pose.angle !== undefined || pose.sweep !== undefined;
    const preparing = view.prepare === side && specialty(profiles[index].branch) === "dual";
    const atRest = !view.action && !view.recovery;
    const phase = preparing ? "prepare" : atRest ? "idle" : "engaged";
    return (
      <g className="gym-step" data-contact={locked || undefined} data-scripted={scripted || undefined}
        style={{ transform: `translateX(${step}px)`, "--step": step, transition: locked ? "none" : undefined } as CSSProperties}>
        <ellipse cx={x} cy="150" rx="19" ry="2.4" fill="#060911" opacity=".52" />
        <g className={view.hit === side ? "fd-hit" : undefined}>
          <Fighter
            x={x}
            facing={side === "a" ? 1 : -1}
            saber={sabers[side]}
            profile={profiles[index]}
            accent={POSES.recovery(view.recovery ?? 0, view.moveMs)}
            pose={waiting || atRest ? "guard" : pose.pose}
            tip={tips[side]}
            targetY={view.action?.kind === "finish" && view.action.attacker === side ? view.action.y : undefined}
            guard={POSES.readyGuard(profiles[index], view.attacks[side], phase)}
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
      {view.dropped ? <Dropped saber={dropLayout(stage, profiles, view.dropped)} color={sabers[view.dropped.side]}
        special={specialty(profiles[view.dropped.side === "a" ? 0 : 1].branch)} /> : null}
      {view.effects.map((effect) => (techniqueNames || effect.kind !== "tech" ? <Effect key={effect.id} effect={effect} contact={contact} /> : null))}
    </>
  );
}
