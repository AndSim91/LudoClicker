import { BIXIE, RETRO_WAVES, WOLF_CUT, type HairStyle } from "../../content/athleteLooks";
import type { MemberProfile } from "./memberProfile";
import { PresentationFigure } from "./PresentationFigure";

// Mantiene visibili le punte e i raccolti laterali nel ritaglio circolare.
const portraitFrames: Partial<Record<HairStyle, string>> = {
  windsweptMane: "-20.5 81.6 32 33",
  mane: "-16 81 32 33",
  layeredMane: "-16 81 32 33",
  [WOLF_CUT]: "-17.1 79.8 34.2 34.2",
  [RETRO_WAVES]: "-14.9 79.9 37 37",
  [BIXIE]: "-14 81.1 29.5 29.5",
  fringe: "-16 81 32 33",
  lowBun: "-16.5 79.5 30 31",
  ribbonPony: "-19.5 80 33 34",
  sidecut: "-14 80 31 32",
  longCurls: "-17 81 34 35",
  sideBraid: "-21 81 35 36",
};

export function AthletePortrait({ profile }: { profile: MemberProfile }) {
  const viewBox = portraitFrames[profile.hair] ?? "-15.5 78 31 33";
  return (
    <svg className="athlete-portrait" viewBox={viewBox} aria-hidden="true">
      <PresentationFigure profile={profile} portrait />
    </svg>
  );
}
