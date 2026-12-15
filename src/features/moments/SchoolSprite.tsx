// Coordinate nelle tre tavole degli Ander Games. Ogni ritaglio è un livello
// autonomo: ad esempio le scarpe devono poggiare sul gradino, non sulla sua ombra.
const sheets = {
  gara: [1536, 1024],
  podio: [1536, 1024],
  tribuna: [1254, 1254],
} as const;

const frames = {
  gold: ["gara", 78, 27, 360, 460],
  blue: ["gara", 559, 27, 360, 460],
  lunge: ["gara", 30, 575, 450, 430],
  handUp: ["gara", 636, 502, 266, 504],
  bow: ["gara", 1130, 558, 298, 448],
  leftJudge: ["gara", 1052, 14, 188, 474],
  rightJudge: ["gara", 1300, 14, 188, 474],
  first: ["podio", 530, 0, 476, 704],
  second: ["podio", 0, 60, 510, 644],
  third: ["podio", 1026, 60, 510, 644],
  goldStep: ["podio", 548, 748, 446, 248],
  silverStep: ["podio", 73, 805, 416, 191],
  bronzeStep: ["podio", 1050, 835, 412, 161],
  banner: ["tribuna", 83, 72, 462, 529],
  left: ["tribuna", 665, 65, 526, 496],
  right: ["tribuna", 21, 665, 515, 490],
  tape: ["tribuna", 632, 852, 592, 171],
} as const;

export function SchoolSprite({ part, x, y, width, height }: {
  part: keyof typeof frames;
  x: number;
  y: number;
  width: number;
  height: number;
}) {
  const [sheet, sx, sy, w, h] = frames[part];
  const [sw, sh] = sheets[sheet];
  return (
    <svg x={x} y={y} width={width} height={height} viewBox={`${sx} ${sy} ${w} ${h}`} preserveAspectRatio="none" overflow="hidden">
      <image href={`/assets/ander-games/${sheet}.webp`} width={sw} height={sh} />
    </svg>
  );
}
