import type { AthleteProfile } from "./athleteMotion";
import { ATHLETE_INK, ponytail, type Point } from "./athleteShape";

export function ProfileHair({ profile, at, facing }: { profile?: AthleteProfile; at: Point; facing: 1 | -1 }) {
  if (!profile?.gender) return null;
  return (
    <g transform={`translate(${at[0]} ${at[1] - 96}) scale(${facing} 1)`}>
      <AthleteHair gender={profile.gender} hair={profile.hair} />
    </g>
  );
}

const outlines = {
  bun: ["M-7 98Q-10 89-3 87Q-2 85 1 87Q10 87 7 99Z", "M-6 94Q-4 90 2 89"],
  bob: ["M-10 106Q-8 102-9 96Q-10 87-2 86Q6 84 8 92Q8 102 11 105Q8 109 4 108L3 101H-3L-5 109Q-9 108-10 106Z", "M-8 100Q-9 91-4 89M6 97L7 103"],
  braid: ["M-6 97Q-9 92-7 90Q-6 85 0 86Q8 86 8 94L6 97Z", "M-5 90Q0 86 4 89"],
  curl: ["M-6 98Q-10 98-9 94Q-13 91-9 89Q-10 85-6 86Q-4 81 0 85Q4 81 6 86Q11 85 9 89Q13 91 9 94Q10 97 6 98Z", "M-7 90Q-6 87-4 89M-3 87Q-1 85 1 87M3 88Q6 86 6 90"],
  wave: ["M-6 98Q-10 97-9 92L-11 91Q-7 90-7 88Q-4 84 0 86Q4 88 8 85Q11 90 7 92L9 94L6 97Z", "M-7 91Q-4 87 0 88Q3 90 6 88"],
};

// Origine e orientamento della testa standard dell'atleta (0, 96), verso destra.
export function AthleteHair({ gender, hair = gender === "male" ? "spike" : "ponytail" }: Pick<AthleteProfile, "gender" | "hair">) {
  if (hair === "crew") return null;
  if (hair === "bun" || hair === "braid" || hair === "bob" || hair === "curl" || hair === "wave") {
    const [outline, shine] = outlines[hair];
    return (
      <g fill={ATHLETE_INK} stroke="var(--kit-light, #91acbe)" strokeWidth=".62" strokeLinejoin="round">
        {hair === "bun" && <ellipse cy="84" rx="5.4" ry="4.7" />}
        <path d={outline} />
        <path d={shine} fill="none" stroke="#54829c" />
        {hair === "bun" && <path d="M-4 87Q0 86 4 87" stroke="#e4b575" strokeWidth="1.3" />}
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
