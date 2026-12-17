import { useMemo } from "react";
import { useMomentTime } from "./useMomentTime";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import { trainingBlade } from "../people/athleteEquipment";
import { ease, pulse } from "../people/sceneMotion";
import type { MomentContent } from "./momentContent";
import { ArenaLights, FinishLight, LightingDefs } from "./legendary/ArenaLights";
import { arrivalProfile } from "./legendary/arrivalMotion";
import { Arrival, Escort } from "./legendary/SalutingAthletes";

export function LegendaryArt({ content, finished }: {
  content: Extract<MomentContent, { kind: "legendary" }>;
  finished: boolean;
}) {
  const { person, secret } = content;
  const outlook = useOutlookTheme();
  const t = useMomentTime(finished, outlook);
  const profile = useMemo(() => arrivalProfile(person), [person]);
  const color = trainingBlade(profile.uniform, secret ? "secret-legendary" : "legendary", person?.id ?? "legendary");
  const dim = secret ? pulse(.24, .76, 2.18, 3.54, t) : 0;
  const walk = ease(0, 4.92, t);
  if (outlook) return null;
  return (
    <svg className="moment-art moment-legendary-art" viewBox="0 0 1280 800" aria-hidden="true">
      <LightingDefs />
      <g transform={`translate(640 353) scale(${1 + .027 * walk}) translate(-640 -353)`}>
        <image href="/assets/legendary-arena.webp" width="1280" height="800" />
        <ArenaLights t={t} secret={secret} />
        <rect width="1280" height="800" fill="#010316" opacity={.96 * dim} />
        <Escort t={t} secret={secret} />
        <rect width="1280" height="800" fill="url(#lg-wings)" opacity={.22 + .68 * dim + .28 * walk} />
        <rect width="1280" height="800" fill="#010617" opacity={.61 * dim} />
      </g>
      <Arrival t={t} secret={secret} profile={profile} color={color} tail={person?.id === "eva-parodi"} />
      <FinishLight t={t} />
    </svg>
  );
}
