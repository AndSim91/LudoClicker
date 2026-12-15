// I ritagli sono riservati alla scenografia. Le figure sono quelle della palestra.
const sheets = {
  podio: [1536, 1024],
  tribuna: [1254, 1254],
} as const;

const frames = {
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
