import { useId } from "react";
import type { GymPrize } from "./gymHonours";

type Cup = Exclude<GymPrize, "reptile">;
const METALS = {
  silver: ["#465571", "#adc9e8", "#fff"],
  jade: ["#076861", "#3ed6a3", "#deffde"],
  gold: ["#ad5916", "#ffcd48", "#fffccc"],
  copper: ["#722b25", "#f78949", "#ffddb7"],
  ice: ["#20378c", "#438fff", "#b2f6ff"],
  ruby: ["#781136", "#eb4164", "#ffd9bc"],
};
const FINISH: Record<Cup, keyof typeof METALS> = {
  school: "silver",
  academy: "jade",
  national: "gold",
  champions: "copper",
  chronicles: "ice",
  cthulhu: "ruby",
};

export function TrophyMetal({ id, metal }: { id: string; metal: keyof typeof METALS }) {
  const [shadow, base, light] = METALS[metal];
  return (
    <linearGradient id={id}>
      <stop stopColor={shadow} />
      <stop offset=".18" stopColor={base} />
      <stop offset=".34" stopColor={light} />
      <stop offset=".55" stopColor={base} />
      <stop offset=".83" stopColor={shadow} />
      <stop offset="1" stopColor={base} />
    </linearGradient>
  );
}

function Bowl({ prize, finish }: { prize: Cup; finish: string }) {
  switch (prize) {
    case "school": return (
      <>
        <path d="M-7 -24H7Q6 -16 1 -13V-8L5 -5H-5L-1 -8V-13Q-6 -16 -7 -24" />
        <path d="M-7 -24H7M-3 -13H3" stroke="#e0fbff" strokeWidth="1.3" />
      </>
    );
    case "academy": return (
      <>
        <path d="M0 -29L7 -18L2 -7H5V-5H-5V-7H-2L-7 -18Z" />
        <path d="M0 -29L-2 -18L0 -8L-7 -18Z" fill="#a2ffe5" opacity=".65" />
        <path d="M0 -29V-8L7 -18Z" fill="#176b74" opacity=".5" />
      </>
    );
    case "national": return (
      <>
        <path d="M-7 -26H-12Q-12 -17 -4 -17M7 -26H12Q12 -17 4 -17" fill="none" stroke={finish} strokeWidth="1.8" />
        <path d="M-9 -29H9L7 -19Q6 -15 2 -13V-9L6 -6V-5H-6V-6L-2 -9V-13Q-6 -15 -7 -19Z" />
        <path d="M-10 -29H10M-4 -13H4" stroke={finish} strokeWidth="2" />
        <path d="M-9 -30H7M-6 -26L-5 -21" stroke="#fff5cd" />
        <circle cy="-22.3" r="4.2" fill="#945317" stroke="#fff2b1" strokeWidth=".43" />
        <image href="/assets/orders/onde.webp" x="-3.5" y="-25.8" width="7" height="7" />
      </>
    );
    case "champions": return (
      <>
        <path d="M-5 -5V-7L-2 -9V-14H2V-9L5 -7V-5" />
        <path d="M-8 -21L0 -24L8 -21Q8 -11 0 -9Q-8 -11 -8 -21Z" stroke="#ffd293" strokeWidth=".7" />
        <path d="M-5 -19L0 -21L5 -19Q5 -14 0 -12Q-5 -14 -5 -19Z" fill="#763128" />
        <path d="M0 -20L2 -16L0 -14L-2 -16Z" fill="#ffc16b" />
      </>
    );
    case "chronicles": return (
      <>
        <path d="M-6 -5L-4 -19L6 -29L3 -8L6 -5Z" />
        <path d="M-6 -5L6 -29L-4 -19Z" fill="#b9f1ff" opacity=".55" />
        <path d="M-6 -6L6 -16L3 -6Z" fill="#5ad6ff" />
      </>
    );
    case "cthulhu": return (
      <>
        <path d="M-5 -5L-1 -10V-15H1V-10L5 -5Z" />
        <path d="M0 -23L2.5 -18L8 -17L4 -13L5 -8L0 -11L-5 -8L-4 -13L-8 -17L-2.5 -18Z" stroke="#ffb28e" strokeWidth=".6" />
      </>
    );
  }
}

/** Il punto di appoggio è il centro del piedistallo, sia in teca sia sul podio. */
export function GymTrophy({ prize, x = 0, y = 0 }: { prize: Cup; x?: number; y?: number }) {
  const id = useId();
  const finish = `url(#${id})`;
  return (
    <g className="gym-trophy" data-prize={prize} transform={`translate(${x} ${y})`} fill={finish}>
      <defs><TrophyMetal id={id} metal={FINISH[prize]} /></defs>
      <ellipse rx="9" ry="1.3" fill="#0c0812" opacity=".75" />
      <Bowl prize={prize} finish={finish} />
      <path d="M-5 -5H5L7 0H-7Z" fill="#191725" stroke="#ae855c" strokeWidth=".55" />
      <rect x="-3.6" y="-3.9" width="7.2" height="2.7" rx=".4" />
      {prize === "national" && (
        <g>
          <rect x="-3.2" y="-3.5" width="6.4" height="1.9" fill="#fff9e6" />
          <rect x="-3.2" y="-3.5" width="2.13" height="1.9" fill="#1aa86b" />
          <rect x="1.07" y="-3.5" width="2.13" height="1.9" fill="#ea3944" />
        </g>
      )}
    </g>
  );
}
