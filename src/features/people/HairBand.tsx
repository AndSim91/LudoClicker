export type HairAccent = { accent?: string };

// Un filo di luce separa dai capelli anche gli elastici e i fermagli più scuri.
export function HairBand({ d, accent, gold, width }: HairAccent & { d: string; gold: string; width: number }) {
  return (
    <>
      {accent && <path d={d} fill="none" stroke="#fff" strokeOpacity=".42" strokeWidth={width + .34} />}
      <path d={d} fill="none" stroke={accent ?? gold} strokeWidth={width} />
    </>
  );
}
