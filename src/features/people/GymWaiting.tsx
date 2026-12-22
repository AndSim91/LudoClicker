import { memo, useSyncExternalStore } from "react";
import { sceneQuality } from "../../shared/graphicsQuality";
import { watchSceneMotion } from "../../shared/motion";
import { cacheStaticSvg } from "./staticSvgCache";
import { SpectatorFigure } from "./SpectatorFigure";
import type { AthleteProfile } from "./athleteMotion";
import { sameSpectatorLook } from "./gymRoster";
import { gymSeating } from "./gymSeating";
import { GymLayer } from "./GymLayers";

const stillSeats = () => sceneQuality().sceneFps <= 12;

// Una sola immagine per lato finché la fila è ferma. Lo scambio avviene solo a immagine pronta.
function snapshot(group: SVGGElement | null) {
  if (!group?.getBBox) return;
  const style = getComputedStyle(group);
  for (const key of ["--kit-edge", "--kit-light"]) group.style.setProperty(key, style.getPropertyValue(key));
  return cacheStaticSvg(group, { definitions: [], bounds: group.getBBox() });
}

export const GymWaiting = memo(function GymWaiting({ profiles, threshold }: { profiles: AthleteProfile[]; threshold: number }) {
  const { seats, scale, start, width } = gymSeating(threshold);
  const still = useSyncExternalStore(watchSceneMotion, stillSeats, () => false);
  return (
    <>
      {([1, -1] as const).map((facing, side) => (
        <GymLayer key={facing} className="gym-waiting" style={threshold >= 1_000 ? { opacity: .8 } : undefined}
          box={{ x: side ? 640 - start - width + 21 : start - 21, y: 78, w: width, h: 85 }}>
          <g transform={`translate(${side ? (threshold >= 500 ? 640 - start : 732) : start} 150) scale(${facing * scale} ${scale}) translate(0 -150)`}>
            <g ref={still ? snapshot : undefined}>
              {seats.map(({ x, y, size, poses }, i) => {
                const pose = poses[side];
                const index = side * seats.length + i;
                const profile = profiles[index];
                return (
                  <g key={i} transform={`translate(${x} ${y}) scale(${size}) translate(0 -150)`}
                    data-waiting={pose.seat ?? "standing"}>
                    <ellipse cy="150" rx={pose.seat ? 20 : 13} ry="2.6" fill="#020913" opacity=".8" />
                    <g className="gym-onlooker" style={{ animationDelay: `${-index * 1.7}s` }}>
                      <SpectatorFigure x={0} facing={1} shape={pose} uniform={profile.uniform} gender={profile.gender} hair={profile.hair} />
                    </g>
                  </g>
                );
              })}
            </g>
          </g>
        </GymLayer>
      ))}
    </>
  );
}, (a, b) => a.threshold === b.threshold && a.profiles.length === b.profiles.length &&
  a.profiles.every((profile, i) => sameSpectatorLook(profile, b.profiles[i])));
