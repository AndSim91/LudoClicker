import { getNpcSchoolPool } from "../../../content/tournamentSchools";
import { ArenaFlag } from "../ArenaFlag";
import { seededRoll } from "../finalDuel";

const nations = getNpcSchoolPool("champions").map(school => school.nation);
nations.splice(Math.floor(nations.length / 2), 0, "Italia");

function Tricolour({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id + "-silk"}>
          <stop stopOpacity=".4" /><stop offset=".18" stopColor="white" stopOpacity=".12" />
          <stop offset=".28" stopOpacity=".14" /><stop offset=".4" stopOpacity="0" />
          <stop offset=".62" stopOpacity=".18" /><stop offset=".77" stopColor="white" stopOpacity=".16" />
          <stop offset="1" stopOpacity=".4" />
        </linearGradient>
      </defs>
      <path d="M253 0H387L374 79L320 100L266 79Z" fill="#060f21" stroke="#ad8350" strokeWidth="2" />
      <path d="M260 0L271 75L320 94L369 75L380 0M258 29H382" fill="none" stroke="#ecbf76" />
      <ArenaFlag nation="Italia" x={278} y={35} w={84} h={44} />
      <path d="M278 35H362V79H278Z" fill={`url(#${id}-silk)`} />
      <path d="M274 34H366M278 79H362" stroke="#fddaa2" strokeWidth="1.7" />
      <path d="M320 83l3 3-3 3-3-3Z" fill="#f3c675" />
      {[-1, 1].map(side => (
        <g key={side} transform={`translate(320 0) scale(${side} 1)`} fill="none" strokeWidth="2">
          <path d="M0 110Q176 110 320 84" stroke="#071928" strokeWidth="10" />
          <path d="M0 108Q176 108 320 82" stroke="#26cf98" />
          <path d="M0 110Q176 110 320 84" stroke="#f7fcff" />
          <path d="M0 112Q176 112 320 86" stroke="#fc4b5c" />
        </g>
      ))}
    </>
  );
}

function WorldDome({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id + "-vault"} x2="0" y2="1">
          <stop stopColor="#0d1434" /><stop offset=".6" stopColor="#33386d" /><stop offset="1" stopColor="#0d1231" />
        </linearGradient>
        <pattern id={id + "-spots"} width="7" height="6" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="2" fill="#defaff" />
        </pattern>
        <clipPath id={id + "-dome"}><ellipse cx="320" cy="-10" rx="291" ry="76" /></clipPath>
      </defs>
      <path d="M0 0H640V75Q320 142 0 75Z" fill={`url(#${id}-vault)`} />
      <image href="/assets/chronicles-night.svg" y="-44" width="640" height="260" opacity=".62"
        clipPath={`url(#${id}-dome)`} />
      <g fill="none">
        {Array.from({ length: 19 }, (_, i) => {
          const angle = (i - 9) * Math.PI / 18;
          const x = 320 + Math.sin(angle) * 291;
          const y = Math.cos(angle) * 76 - 10;
          const line = `M${x} ${y}L${320 + (x - 320) * 1.27} 104`;
          return (
            <g key={i}>
              <path d={line} stroke="#060d28" strokeWidth="9" />
              <path d={line} stroke="#9088be" strokeWidth="1.3" />
            </g>
          );
        })}
        <ellipse cx="320" cy="-10" rx="291" ry="76" stroke="#05081c" strokeWidth="13" />
        <ellipse cx="320" cy="-10" rx="291" ry="74" stroke="#8beafe" strokeWidth="2.7" />
        <ellipse cx="320" cy="-10" rx="291" ry="80" stroke="#f0bd73" strokeWidth="1.4" />
        <path d="M0 75Q320 142 640 75" stroke="#080f2b" strokeWidth="11" />
        <path d="M0 75Q320 142 640 75" stroke="#94daff" strokeWidth="2.8" strokeDasharray="9 3" />
        <path d="M0 82Q320 149 640 82" stroke="#d19bff" strokeWidth="1.8" />
      </g>
      {[-1, 1].map(side => (
        <g key={side} transform={`translate(320 0) scale(${side} 1) translate(215 12) rotate(-8)`}>
          <rect x="-32" y="-3" width="65" height="24" rx="4" fill="#06132c" stroke="#557bb9" />
          <rect width="57" height="18" x="-29" fill={`url(#${id}-spots)`} />
        </g>
      ))}
      <path d="M0 34Q320 106 640 34" stroke="#ffd99b" strokeWidth="1.25" fill="none" />
      {nations.map((nation, index) => {
        const x = (index + .5) * 600 / nations.length + 20;
        const y = 35 + 36 * (1 - ((x - 320) / 320) ** 2);
        return (
          <g key={nation} transform={`translate(${x} ${y}) rotate(${(320 - x) / 46})`}>
            <path d="M-19 1H19V27H-19Z" fill="#00091e" opacity=".65" />
            <ArenaFlag nation={nation} x={-18} y={1} w={36} h={23} />
            <path d="M-19 0H19" stroke="#ffe2a8" strokeWidth="1.4" />
          </g>
        );
      })}
    </>
  );
}

/** Il pubblico del Saluto sullo sfondo. Il campo e i giudici sono quelli della gara. */
export function Stadium({ id, international }: { id: string; international: boolean }) {
  const roll = seededRoll("champions-stands");
  return (
    <g>
      <defs>
        <linearGradient id={id + "-beam"} x2="0" y2="1">
          <stop stopColor="#e9fcff" stopOpacity=".43" />
          <stop offset=".57" stopColor={international ? "#ad9dff" : "#71cfff"} stopOpacity=".16" />
          <stop offset="1" stopColor="#84d2ff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <image href="/assets/legendary-arena.webp" width="640" height="400" preserveAspectRatio="xMidYMin slice" />
      <rect width="640" height="168" fill={international ? "#1d104c" : "#06263d"} opacity={international ? .28 : .18} />
      {international ? <WorldDome id={id} /> : <Tricolour id={id} />}
      {(international ? [101, 539] : [85, 180, 460, 555]).map((x, i) => (
        <g key={x} transform={`translate(${x} ${international ? 29 : i === 1 || i === 2 ? 40 : 27}) scale(${x > 320 ? -1 : 1} 1)`}>
          <path className={international ? "fd-beam is-sway" : "fd-beam"}
            d="M-28 0H28L173 162H-59Z" fill={`url(#${id}-beam)`}
            style={{ animationDelay: `${-1.6 * i}s` }} />
        </g>
      ))}
      {international && Array.from({ length: 15 }, (_, i) => (
        <circle key={i} className="fd-flash" cx={18 + roll() * 604} cy={105 + roll() * 44} r="1.85"
          style={{ animationDelay: `${-roll() * 4}s`, animationDuration: `${3 + roll() * 2}s` }} />
      ))}
    </g>
  );
}
