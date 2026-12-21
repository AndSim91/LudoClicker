import { BIXIE, BUBBLE_PONY, HIME_CUT, RETRO_WAVES, TWIN_TAILS, WOLF_CUT, type HairStyle } from "../../content/athleteLooks";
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
  [HIME_CUT]: "-17.5 80 35 35",
  [TWIN_TAILS]: "-19.8 77.8 40.4 40.4",
  [BUBBLE_PONY]: "-25.1 78.9 39 39",
  ribbonPony: "-19.5 80 33 34",
  sidecut: "-14 80 31 32",
  longCurls: "-17 81 34 35",
  sideBraid: "-21 81 35 36",
};

export function AthletePortrait({ profile, fullLength = false }: { profile: MemberProfile; fullLength?: boolean }) {
  if (fullLength) {
    return (
      <svg className="athlete-full-portrait" viewBox="-32 65 64 95" aria-hidden="true">
        <ellipse cx="0" cy="151" rx="23" ry="5" fill="#041327" stroke="#efbc66" strokeWidth=".5" />
        <ellipse cx="0" cy="151" rx="19" ry="3.5" fill="none" stroke="#efbc6655" strokeWidth=".4" />
        <PresentationFigure profile={profile} weapon="specialty" />
      </svg>
    );
  }
  const viewBox = portraitFrames[profile.hair] ?? "-15.5 78 31 33";
  return (
    <svg className="athlete-portrait" viewBox={viewBox} aria-hidden="true">
      <PresentationFigure profile={profile} weapon="none" />
    </svg>
  );
}
