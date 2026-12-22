// Stesse pose per i due lati. La Forma 5 alza di più il polso in attacco.
export function dualTransforms(facing: number, angle: number) {
  return {
    folded: `translateX(${-10 * facing}px) rotate(${70 * facing}deg)`,
    lowered: `rotate(${-112 * facing}deg)`,
    raised: `rotate(${angle}deg)`,
  };
}

function sequence(facing: 1 | -1, degrees: number) {
  const angle = degrees * facing;
  const { folded, lowered, raised } = dualTransforms(facing, angle);
  const suffix = `${facing === 1 ? "right" : "left"}-${degrees}`;
  const arm = `lesson-arm-${suffix}`;
  const wrist = `lesson-wrist-${suffix}`;
  const css = `@keyframes ${arm} {
    0%, 4%, 50%, 100% { transform: ${folded}; }
    20%, 35% { transform: none; }
  }
  @keyframes ${wrist} {
    0%, 4%, 50%, 100% { transform: ${lowered}; }
    21% { transform: rotate(${-16 * facing}deg); }
    32%, 35% { transform: ${raised}; }
  }`;
  return { arm, wrist, css, angle };
}

const regular = { 1: sequence(1, 46), [-1]: sequence(-1, 46) };
const attack = { 1: sequence(1, 63), [-1]: sequence(-1, 63) };

export function dualLesson(facing: 1 | -1, driving: boolean) {
  return (driving ? attack : regular)[facing];
}
