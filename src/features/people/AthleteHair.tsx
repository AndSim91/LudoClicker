import type { AthleteProfile } from "./athleteMotion";
import { ATHLETE_INK, ponytail } from "./athleteShape";

// Origine e orientamento della testa standard dell'atleta (0, 96), verso destra.
export function AthleteHair({ gender }: Pick<AthleteProfile, "gender">) {
  if (gender === "male") {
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
