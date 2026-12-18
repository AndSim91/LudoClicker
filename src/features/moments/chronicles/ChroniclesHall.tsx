import { venueArt } from "../../arena/venueArt";
import { AthleteFigure } from "../../people/AthleteFigure";
import { athleteProfile } from "../../people/athleteMotion";
import { POSES } from "../../people/athletePoses";
import { ease } from "../../people/sceneMotion";

// Una sagoma per posto in squadra, senza anticipare l'identità delle Leggende.
const GROUP = [-180, -114, -41, 41, 114, 180].map((offset, i) => {
  const depth = Math.abs(i - 2.5) - .5;
  const scale = (1.1 - .125 * depth) * (i % 2 ? .978 : 1.02) * 148 / 68.8;
  const form = (["form-4-long", "form-5-long", "form-3-long"] as const)[depth];
  const { uniform } = athleteProfile([form], `chronicles-${i}`);
  const pose = depth === 1 ? POSES.foldArms() : POSES.standRelaxed();
  const figure = (
    <g transform={`scale(${Math.sign(-offset) * scale} ${scale}) translate(0 -150)`}>
      <AthleteFigure x={0} facing={1} uniform={uniform} shape={pose} gender={i % 2 ? "male" : "female"} />
    </g>
  );
  return { offset, depth, figure };
});

function Constellation({ time }: { time: number }) {
  const y = 294 - 54 * ease(2.94, 5.1, time);
  return (
    <g transform={`translate(640 ${y})`}>
      <image href={venueArt.dial} x="-128" y="-128" width="256" height="256" />
      {GROUP.map(({ offset }, i) => (
        <g key={offset} transform={`rotate(${i * 60 + 30}) translate(0 -95)`}>
          <use href="#ck-flare" transform="scale(.34)" opacity={Math.sin(Math.PI * ease(3.19 + i * .17, 3.64 + i * .17, time))} />
        </g>
      ))}
      <use href="#ck-flare" transform="translate(0 -38) scale(.5)" opacity={.62 * Math.sin(Math.PI * ease(4.13, 5.96, time))} />
    </g>
  );
}

export function ChroniclesHall({ time }: { time: number }) {
  return (
    <g clipPath="url(#ck-arch)">
      <image href="/assets/chronicles/threshold.webp" x="390" y="76" width="500" height="468" />
      <Constellation time={time} />
      {GROUP.map(({ offset, depth, figure }) => {
        const appear = ease(3.1 + depth * .26, 4.13 + depth * .31, time);
        return (
          <g className="chronicles-figure" key={offset} transform={`translate(${640 + offset} ${504 - depth * 15})`} opacity={appear}>
            <ellipse rx="47" ry="8" fill="#28132f" opacity=".58" />
            <path d={`M-24 0H24L${offset * .45 + 33} 98h-66Z`} fill="url(#ck-shadow)" />
            <g filter="url(#ck-silhouette)">{figure}</g>
          </g>
        );
      })}
      <ellipse cx="640" cy="500" rx="301" ry="46" fill="url(#ck-sun)" opacity=".32" />
    </g>
  );
}
