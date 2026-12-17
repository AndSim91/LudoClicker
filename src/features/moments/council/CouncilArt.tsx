import { useOutlookTheme } from "../../../shared/useOutlookTheme";
import { AthleteArm, AthleteFigure } from "../../people/AthleteFigure";
import { ease } from "../../people/sceneMotion";
import { useMomentTime } from "../useMomentTime";
import { HarborWindow } from "./CouncilRoom";
import { CouncilTable } from "./CouncilTable";
import { councilSeats, TABLE, type Council } from "./councilSeating";

export function CouncilArt({ content, finished }: { content: Council; finished: boolean }) {
  const outlook = useOutlookTheme();
  const t = useMomentTime(finished, outlook);
  if (outlook) return null;
  const seats = councilSeats(content.seats, t);
  const zoom = 1 + .055 * ease(0, 5.2, t);
  return (
    <svg className="moment-art moment-council" viewBox="0 0 1280 800" aria-hidden="true">
      <defs>
        <linearGradient id="council-shade" x2="0" y2="1">
          <stop offset=".665" stopColor="#030b18" stopOpacity="0" />
          <stop offset=".78" stopColor="#030b18" stopOpacity=".95" /><stop offset="1" stopColor="#030b18" />
        </linearGradient>
        {/* Il bordo d'ottone sporge di 2,5 unità dal piano. */}
        <clipPath id="council-surface">
          <ellipse {...TABLE} rx={TABLE.rx + 4} ry={TABLE.ry + 4} />
        </clipPath>
        <g id="council-chair">
          <path d="M-16 31V-15Q0 -24 16 -15V31Z" fill="url(#council-wood)" stroke="#211620" strokeWidth="1.5" />
          <path d="M-14 28V-14Q0 -21 14 -14V28Z" fill="#102037" stroke="url(#council-brass)" strokeWidth=".6" />
          <path d="M-12 26V-12Q0 -18 12 -12V26Z" fill="#17344a" stroke="#285071" strokeWidth=".5" />
          <path d="M-16 -14V32M16 -14V32" stroke="#50312d" strokeWidth="2" />
          <circle cx="-16" cy="-15" r="1.4" fill="url(#council-brass)" />
          <circle cx="16" cy="-15" r="1.4" fill="url(#council-brass)" />
        </g>
      </defs>
      <g transform={`translate(640 320) scale(${zoom}) translate(-640 -320)`}>
        <HarborWindow t={t} />
        {seats.map(({ x, y, index, scale }) => (
          <use key={index} href="#council-chair" transform={`translate(${x} ${y}) scale(${scale})`} />
        ))}
        {seats.map(({ index, transform, profile, shape, feet }) => (
          <g key={index} className="council-member" transform={transform}>
            <ellipse cy="152" rx="18" ry="3" fill="#030916" opacity=".8" />
            <AthleteFigure x={0} facing={1} {...profile} shape={shape} feet={feet} />
          </g>
        ))}
        <CouncilTable lights={seats.map((seat) => seat.light)} t={t} />
        {/* Il bordo è curvo. Anche le maniche dei posti laterali passano davanti all'intarsio. */}
        <g clipPath="url(#council-surface)">
          {seats.map(({ index, transform, hands, shape, profile }) => (
            <g key={index} transform={transform} opacity={hands}>
              <ellipse cx="2" cy="124" rx="14" ry="3" fill="#14111b" opacity=".44" />
              <AthleteArm arm={shape.arms[1]} uniform={profile.uniform} back />
              <AthleteArm arm={shape.arms[0]} uniform={profile.uniform} />
            </g>
          ))}
        </g>
      </g>
      <path d="M0 0H1280V800H0Z" fill="url(#council-shade)" />
    </svg>
  );
}
