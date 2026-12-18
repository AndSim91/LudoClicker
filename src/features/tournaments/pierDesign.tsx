import { CTHULHU } from "../../game/cthulhu";
export const seq = <T,>(n: number, fn: (index: number) => T) => Array.from({ length: n }, (_, i) => fn(i));
export const sides = [-1, 1];
export const slots = seq(CTHULHU.teamSize, (i) => {
  const side = i % 2 ? 1 : -1,
    r = i >> 1,
    a = [0.32, 0.93, 1.58][r];
  return {
    i,
    r,
    side,
    x: [148, 354, 575][r] * side,
    y: [458, 479, 506][r],
    size: [2.84, 3.18, 3.48][r],
    dx: side * 146 * Math.sin(a),
    dy: 175 - 146 * Math.cos(a),
  };
});
export const runes = [
  "M-6 7L0-10 6 7 0 2Z M0 2V12",
  "M-6-4L0-11 6-4 0 11Z M0-11V1",
  "M0-12V12M-6-6L5 0-5 6",
  "M-6-8L0-2 6-8M0-2V11M-5 1L0 6 5 1",
  "M0-10L6-3 0 4-6-3Z M0 4V12M0-10V-3",
  "M-6 9L0-9 6 9M-6-6L6 3M6-6L-6 3",
];
export const diffuse = (id: string, c: string, o = 1) => (
  <radialGradient id={id}>
    <stop stopColor={c} stopOpacity={o} />
    <stop offset="1" stopColor={c} stopOpacity="0" />
  </radialGradient>
);
export const gradient = (id: string, colors: string[]) => (
  <linearGradient id={id} x2="0" y2="1">
    {colors.map((c, i) => (
      <stop key={i} offset={i / (colors.length - 1)} stopColor={c} />
    ))}
  </linearGradient>
);
