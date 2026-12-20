import { useId } from "react";
import type { AthleteProfile } from "./athleteMotion";
import { ATHLETE_HEAD_R, ATHLETE_INK, ponytail, type Point } from "./athleteShape";

export function ProfileHair({ profile, at, facing }: { profile?: AthleteProfile; at: Point; facing: 1 | -1 }) {
  if (!profile?.gender) return null;
  return (
    <g transform={`translate(${at[0]} ${at[1] - 96}) scale(${facing} 1)`}>
      <AthleteHair gender={profile.gender} hair={profile.hair} />
    </g>
  );
}

// Questi tagli coprono le tempie e sostituiscono il bordo superiore della testa.
const HAIRLINES = { short: ShortHair, topknot: FadedTopknot };

function hasHairline(hair: AthleteProfile["hair"]): hair is keyof typeof HAIRLINES {
  return !!hair && Object.hasOwn(HAIRLINES, hair);
}

export function AthleteHead({ at: [x, y], rim = "var(--kit-light, #508198)", hair, facing = 1 }: {
  at: Point; rim?: string; hair?: AthleteProfile["hair"]; facing?: 1 | -1;
}) {
  if (hasHairline(hair)) {
    const Hairline = HAIRLINES[hair];
    return (
      <g className="athlete-head">
        <circle cx={x} cy={y} r={ATHLETE_HEAD_R} fill={ATHLETE_INK} stroke="none" />
        <g transform={`translate(${x} ${y - 96}) scale(${facing} 1)`}
          fill={ATHLETE_INK} stroke={rim} strokeWidth=".62" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-7 96A7 7 0 0 0 7 96" fill="none" strokeWidth=".55" />
          <Hairline />
        </g>
      </g>
    );
  }
  return (
    <circle className="athlete-head" cx={x} cy={y} r={ATHLETE_HEAD_R} fill={ATHLETE_INK} stroke={rim} strokeWidth=".55" />
  );
}

function ShortHair() {
  return (
    <>
      <path d="M-7 96C-7.18 92.4-7.04 89.62-4.92 88.36Q-3.5 87.24-1.42 87.46L-.62 86.97Q.42 87.37 1.94 87.12L3.53 87.67C6.33 87.91 7.24 91.11 7 96" />
      <path fill="none" stroke="#a8c9dc" strokeWidth=".44"
        d="M-6.92 95.28L-5.64 93.88L-5.25 91.58Q-4.22 90.19-2.27 90.5L-.92 90.89L-.19 90.55L1.33 90.88Q4.61 89.85 5.75 91.82L6.18 94.05L6.99 95.29" />
      <path fill="none" stroke="#608da6" strokeWidth=".4" d="M-5.83 90.4Q-4.6 88.56-2.29 88.67M-1.16 88.85L.31 88.36M2 88.52Q4.14 88.61 5.09 89.77" />
    </>
  );
}

function FadedTopknot() {
  const fade = useId();
  return (
    <>
      <defs>
        <linearGradient id={fade} x2="27%" y2="93%">
          <stop stopColor="#416983" />
          <stop offset=".52" stopColor="#164059" />
          <stop offset="1" stopColor={ATHLETE_INK} />
        </linearGradient>
      </defs>
      <path d="M-7 96C-7.08 91.95-6.17 91.21-5.74 89.87L-4.61 88.18L-2.13 85.98C-.72 87.28 1.66 85.73 4.22 86.99C5.89 87.82 6.1 89.13 6 90.94Q7.02 93.17 7 96" />
      <path fill={`url(#${fade})`} stroke="none"
        d="M-6.72 96Q-6.7 93.31-5.78 91.15L-3.19 90.41Q.07 90.74 1.49 89.88Q-1.54 91-1.69 93.11C-3.68 93.76-4.46 94.91-4.93 96.88L-6.49 97.39Z" />
      <path fill="none" stroke="#a8c9dc" strokeWidth=".44" d="M-5.84 91.18L-3.22 90.42Q.07 90.74 1.49 89.88L4.98 89.88L6.07 91.24" />
      <path d="M-4.69 88.14C-5.74 87.86-6.87 86.47-7.26 85.91C-7.88 85.24-7.17 84.13-6.7 83.88Q-5.52 82.37-4.38 83.31C-3.68 83.78-2.45 85.01-2.16 85.95" />
      <g fill="none" stroke="#608da6" strokeWidth=".4">
        <path d="M-2.3 87.62C-.12 88.56 2.57 86.84 4.23 88.44M-3.38 88.47Q-2.1 89.6-.01 89.2" />
        <path d="M-6.66 85.41Q-5.57 85.48-5.08 83.97M-5.85 86.46C-5.05 86.27-4.57 85.59-4.47 84.84M-4.52 86.33L-4.19 86.61" />
        <path d="M-4.63 88.25Q-3.96 86.75-2.03 85.94" stroke="#efb966" strokeWidth=".76" />
      </g>
    </>
  );
}

const outlines = {
  part: ["M-7 96Q-10 89-5 87C-1 84 4 87 8 85Q8 89 6 90L7 95Z", "M-6.6 91L-4.7 88L-4 90Q0 86.7 5 87.4"],
  hawk: [
    "M-4.4 91Q-4.1 87.9-6.9 86.1L-4.9 86.4Q-5 84.5-7.2 83.4Q-5.9 82.9-3.4 83.6L-4.4 82C1.7 81.4 4.2 84.6 3.8 90.5Z",
    "M-4.1 84.8Q-2.5 85.5-1.9 87.8M-1.3 83.5Q1.8 85 2 88.1",
  ],
  lowTail: [
    "M6.7 95Q7.3 87 1 86.4C-5 85.6-9.2 89.2-9 95.1Q-9.2 97-7.9 98.6C-13.2 100.2-14.4 105-13.9 110.2C-13.4 115.3-15.3 119.5-16.6 122.2Q-13.1 120.5-11.9 117.6L-12.5 121.3C-8.6 117.4-9.1 112.6-9.9 108.5Q-10.6 104-5.8 100.7L-3.6 96Z",
    "M2.2 87.6Q-6.6 86.6-7.8 95.6M-9.3 101.7C-14.8 107-9.5 111-13.8 117.8",
  ],
  mane: ["M-11 110Q-9 104-11 98L-9 99Q-14 91-8 88Q-6 83-1 85Q4 81 9 88L8 89Q12 91 10 99L9 97L12 107L8 105L7 111L4 98H-4L-6 109L-8 106Z", "M-8 98Q-10 90-4 87M0 87Q4 84 7 89M8 92Q10 94 8 101"],
  pixie: ["M-7 99L-10 96L-8 95Q-12 89-5 86Q-1 83 4 85L8 84L7 87L10 87L8 90L9 95L6 98Z", "M-7 91Q-3 85 5 86M6 88L4 89"],
  long: ["M-10 118Q-8 114-9 97Q-10 85-1 85Q9 84 9 96Q8 110 11 117L7 114L6 119L4 101H-4L-6 117L-8 115Z", "M-7.5 103Q-10 88-1 87M1 87Q9 88 8 106"],
  sideTail: ["M-6 98Q-10 101-9 108Q-16 106-13 95Q-12 91-8 91Q-7 85 0 86Q9 86 7 96Z", "M-11 96Q-13 101-11 104M-6 90Q-3 86 3 88"],
  doubleBun: ["M-7 97Q-10 86 0 86Q10 86 7 97Z", "M-5 90Q0 86 4 89"],
  bun: ["M-7 98Q-10 89-3 87Q-2 85 1 87Q10 87 7 99Z", "M-6 94Q-4 90 2 89"],
  bob: ["M-10 106Q-8 102-9 96Q-10 87-2 86Q6 84 8 92Q8 102 11 105Q8 109 4 108L3 101H-3L-5 109Q-9 108-10 106Z", "M-8 100Q-9 91-4 89M6 97L7 103"],
  braid: ["M-6 97Q-9 92-7 90Q-6 85 0 86Q8 86 8 94L6 97Z", "M-5 90Q0 86 4 89"],
  curl: ["M-6 98Q-10 98-9 94Q-13 91-9 89Q-10 85-6 86Q-4 81 0 85Q4 81 6 86Q11 85 9 89Q13 91 9 94Q10 97 6 98Z", "M-7 90Q-6 87-4 89M-3 87Q-1 85 1 87M3 88Q6 86 6 90"],
  wave: ["M-6 98Q-10 97-9 92L-11 91Q-7 90-7 88Q-4 84 0 86Q4 88 8 85Q11 90 7 92L9 94L6 97Z", "M-7 91Q-4 87 0 88Q3 90 6 88"],
};

// Origine e orientamento della testa standard dell'atleta (0, 96), verso destra.
export function AthleteHair({ gender, hair = gender === "male" ? "spike" : "ponytail" }: Pick<AthleteProfile, "gender" | "hair">) {
  // Qui si disegnano i capelli dietro al corpo. Le attaccature seguono AthleteHead.
  if (hair === "crew" || hasHairline(hair)) return null;
  if (hair !== "spike" && hair !== "ponytail") {
    const [outline, shine] = outlines[hair];
    return (
      <g fill={ATHLETE_INK} stroke="var(--kit-light, #91acbe)" strokeWidth=".62" strokeLinejoin="round">
        {hair === "bun" && <ellipse cy="84" rx="5.4" ry="4.7" />}
        {hair === "doubleBun" && [-7, 7].map(x => <circle key={x} cx={x} cy="86" r="4.2" />)}
        <path d={outline} />
        <path d={shine} fill="none" stroke="#54829c" />
        {hair === "bun" && <path d="M-4 87Q0 86 4 87" stroke="#e4b575" strokeWidth="1.3" />}
        {hair === "lowTail" && <path d="M-9.1 99L-6.8 101.5" stroke="#e4b575" strokeWidth="1.2" />}
        {hair === "sideTail" && <path d="M-9.5 91L-7.5 95" stroke="#e4b575" strokeWidth="1.2" />}
        {hair === "braid" && [-1, 1].map(side => (
          <g key={side} strokeWidth=".45">
            {Array.from({ length: 6 }, (_, i) =>
              <ellipse key={i} cx={side * (8.4 + Math.sin(i * 1.6) * .6)} cy={96.5 + i * 3.1} rx="2.1" ry="2.6"
                stroke={i === 5 ? "#efb25c" : "#a1bdd4"} />
            )}
          </g>
        ))}
      </g>
    );
  }
  if (hair === "spike") {
    return (
      <g strokeLinejoin="round" fill={ATHLETE_INK}>
        <path d="M-6.6 97Q-8.5 93 -6.3 90.5L-7.5 89.7Q-5.6 89.8 -4.4 88.7Q-2.6 87 1.2 87.4Q4.1 87.7 5.9 86.4L5.4 88.3L7.5 88Q7.3 90.6 5 92.1L2 94Z"
          stroke="var(--kit-light, #ffc172)" strokeWidth=".48" />
        <path d="M-5.6 91Q-3.1 88 1.1 88.4" stroke="#7191a1" strokeWidth=".43" fill="none" />
      </g>
    );
  }
  const tail = ponytail(0, 1);
  return (
    <g fill="none">
      <path d={tail} stroke="var(--kit-light, #bc8858)" strokeWidth="5.6" />
      <path d={tail} stroke={ATHLETE_INK} strokeWidth="5.08" />
      <path d="M-8.2 90.8L-5.4 94.4" stroke="#fcac5e" strokeWidth="1.1" />
    </g>
  );
}
