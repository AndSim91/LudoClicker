import type { MemberProfile } from "./memberProfile";
import { PresentationFigure } from "./PresentationFigure";

export function AthletePortrait({ profile }: { profile: MemberProfile }) {
  // Le punte della chioma arrivano sotto le spalle o si estendono dietro la nuca.
  const viewBox = profile.hair === "windsweptMane" ? "-20.5 81.6 32 33"
    : profile.hair === "mane" || profile.hair === "layeredMane" ? "-16 81 32 33" : "-15.5 78 31 33";
  return (
    <svg className="athlete-portrait" viewBox={viewBox} aria-hidden="true">
      <PresentationFigure profile={profile} portrait />
    </svg>
  );
}
