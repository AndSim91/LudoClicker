import type { MemberProfile } from "./memberProfile";
import { PresentationFigure } from "./PresentationFigure";

export function AthletePortrait({ profile }: { profile: MemberProfile }) {
  return (
    <svg className="athlete-portrait" viewBox="-15.5 78 31 33" aria-hidden="true">
      <PresentationFigure profile={profile} portrait />
    </svg>
  );
}
