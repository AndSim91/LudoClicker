import { memo } from "react";
import { SpectatorFigure } from "./SpectatorFigure";
import type { AthleteProfile } from "./athleteMotion";
import { sameSpectatorLook } from "./gymRoster";
import { gymSeating } from "./gymSeating";
import { GymLayer } from "./GymLayers";

export const GymWaiting = memo(function GymWaiting({ profiles, threshold }: { profiles: AthleteProfile[]; threshold: number }) {
  const { seats, scale, start, width } = gymSeating(threshold);
  return (
    <>
      {([1, -1] as const).map((facing, side) => (
        <GymLayer key={facing} className="gym-waiting" style={threshold >= 1_000 ? { opacity: .8 } : undefined}
          box={{ x: side ? 640 - start - width + 21 : start - 21, y: 78, w: width, h: 85 }}>
          <g transform={`translate(${side ? (threshold >= 500 ? 640 - start : 732) : start} 150) scale(${facing * scale} ${scale}) translate(0 -150)`}>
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
        </GymLayer>
      ))}
    </>
  );
}, (a, b) => a.threshold === b.threshold && a.profiles.length === b.profiles.length &&
  a.profiles.every((profile, i) => sameSpectatorLook(profile, b.profiles[i])));
