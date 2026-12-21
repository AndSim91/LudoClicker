import { memo, useId, type CSSProperties } from "react";
import { TournamentBout } from "../arena/TournamentBout";
import type { TournamentLevel } from "../../game/types";
import type { DuelSide } from "./finalDuel";
import { FinalArenaBackdrop } from "./FinalArenaBackdrop";
import { DUEL_LEFT, DUEL_RIGHT, type DuelView } from "./finalDuelTimeline";
import { JudgeFigure } from "../people/JudgeFigure";
import type { PairProfiles } from "../people/athleteMotion";
import { judgeShape } from "../people/judgeShape";
import { useBriefFlag, useJudgeReading } from "../people/useJudgeReading";

/** How long the chequered card stays up (the fd-card animation). */
const CARD_MS = 1_600;

const STAGE = { left: DUEL_LEFT, right: DUEL_RIGHT };

// Si scala l'intera figura rispetto ai piedi, compresi telefono e cartellino.
const near = { y: 222, scale: 1.26 };
const far = { y: 198, scale: 1.09 };
const JUDGE_SPOTS: Record<number, [number, typeof near][]> = {
  1: [[94, near]],
  2: [[94, near], [546, near]],
  4: [[62, near], [125, far], [515, far], [578, near]],
};

/**
 * A Style judge with Servizio in hand: the game's judge (judgeShape.ts), turned
 * towards the Arena. After every point he writes on the phone (concept J3); the
 * chequered card goes up on a penalty. Drawn in gym units, feet on the spot.
 */
const Judge = memo(function Judge({ x, row, carding, checker, reading }: { x: number; row: typeof near; carding: number; checker: string; reading: boolean }) {
  const f = x < 320 ? 1 : -1;
  const { y, scale } = row;
  const cardUp = useBriefFlag(carding, 0, CARD_MS);
  const shape = judgeShape("phone", "standing", 0, f, reading && !cardUp);
  const [sx, sy] = shape.shoulder;
  return (
    <g className="fd-judge" transform={`translate(${x} ${y}) scale(${scale}) translate(0 -150)`}>
      <ellipse cy="150" rx="16" ry="2.4" fill="#020a1b" opacity=".65" />
      <JudgeFigure shape={shape} prefix="fd-judge" reading={reading && !cardUp} cardArm={!cardUp} />
      {cardUp ? (
        <g key={carding} className="fd-judge-card">
          <path d={`M${sx} ${sy} L${sx + 12 * f} ${sy - 14} L${sx + 14 * f} ${sy - 26}`} />
          <rect x={sx + (f > 0 ? 7 : -21)} y={sy - 45} width={14} height={19} rx={1.5} fill={`url(#${checker})`} stroke="#fbf1dc" strokeWidth={1} />
        </g>
      ) : null}
    </g>
  );
});

/** The Arena of «Guarda la finale», drawn from the current DuelView. */
export function FinalArena({
  level,
  view,
  judges,
  sabers,
  profiles,
}: {
  level: TournamentLevel;
  view: DuelView;
  judges: number;
  sabers: Record<DuelSide, string>;
  profiles: PairProfiles;
}) {
  const checker = `fd-checker-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const reading = useJudgeReading(view.history.length);
  return (
    <svg className="fd-arena" viewBox="0 0 640 300" aria-hidden="true">
      <defs>
        <pattern id={checker} width={6} height={6} patternUnits="userSpaceOnUse">
          <rect width={6} height={6} fill="#111417" />
          <rect width={3} height={3} fill="#f3cf3e" />
          <rect x={3} y={3} width={3} height={3} fill="#f3cf3e" />
        </pattern>
      </defs>
      <FinalArenaBackdrop level={level} />
      {(JUDGE_SPOTS[judges] ?? JUDGE_SPOTS[2]).map(([x, row]) => (
        <Judge key={x} x={x} row={row} carding={view.carding} checker={checker} reading={reading} />
      ))}
      <g
        className={view.fighting ? "gym-pair is-sparring" : "gym-pair"}
        transform="translate(320 243) scale(1.65) translate(-320 -150)"
        style={{ "--gym-move": `${view.moveMs}ms` } as CSSProperties}
      >
        <TournamentBout view={view} stage={STAGE} sabers={sabers} profiles={profiles} />
      </g>
    </svg>
  );
}
