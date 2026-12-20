import { useId } from "react";
import { ATHLETE_INK } from "./athleteShape";

export function TempleFade({ d, x2 = "29%", y2 = "95%" }: { d: string; x2?: string; y2?: string }) {
  const fade = useId();
  return (
    <>
      <defs>
        <linearGradient id={fade} x2={x2} y2={y2}>
          <stop stopColor="#416983" />
          <stop offset=".52" stopColor="#164059" />
          <stop offset="1" stopColor={ATHLETE_INK} />
        </linearGradient>
      </defs>
      <path fill={`url(#${fade})`} stroke="none" d={d} />
    </>
  );
}
