import { StadiumBackdrop } from "../../arena/VenueBackdrops";
import { useOutlookTheme } from "../../../shared/useOutlookTheme";
import { ease, phase } from "../../people/sceneMotion";
import { ArenaFlag } from "../../tournaments/ArenaFlag";
import { CHAMPIONS_NATIONS } from "../../tournaments/championsNations";
import { useMomentTime } from "../useMomentTime";
import { ChampionsPrizes } from "./ChampionsPrizes";
import { Flare, Lighting, Sparks } from "./PrizeLight";
import { PRIZES, type Prize, wave } from "./prizes";

function Banners({ time }: { time: number }) {
  const middle = CHAMPIONS_NATIONS.length / 2;
  return (
    <>
      {CHAMPIONS_NATIONS.map((nation, index) => {
        const { side, color } = PRIZES[index < middle ? 0 : 1];
        const i = Math.abs(index + .5 - middle) - .5;
        const lit = ease(.37 + .17 * i, .83 + .17 * i, time);
        const dx = side * (135 + i * 86);
        const y = 59 - 26 * (dx / 630) ** 2 + 5 * lit;
        const angle = -7.45 * side * (.2 + i * .14) + .8 * Math.sin(time * 5 + i);
        return (
          <g key={nation} transform={`translate(${640 + dx} ${y}) rotate(${angle}) scale(.95)`}>
            <ArenaFlag nation={nation} x={-36} y={-25} w={72} h={50} />
            <rect x="-36" y="-25" width="72" height="50" fill="#010b19" fillOpacity={.85 - .79 * lit}
              stroke="#fff1cd" strokeOpacity=".44" />
            <path d="M-39 30H39" stroke={color} strokeWidth="3" opacity={lit} />
            <Flare x={0} y={30} power={.23 * Math.sin(lit * Math.PI)} />
          </g>
        );
      })}
      <g transform="translate(640 -10) scale(.55)">
        <path d="M-91 0L-84 149L0 196L84 149L91 0Z" fill="#082137" stroke="#ffd99b" strokeWidth="4" />
        <image href="/assets/orders/onde.webp" x="-63" y="19" width="126" height="126" />
      </g>
    </>
  );
}

function Laurel({ side, time }: { side: number; time: number }) {
  if (time < 3.82) return null;
  return (
    <g transform={`translate(640 0) scale(${side} 1)`} fill="#bc8846" stroke="#ffdfa1" opacity=".75">
      {Array.from({ length: 13 }, (_, i) => {
        const a = ease(3.82, 4.52, time - .046 * i);
        const angle = -.22 + 1.29 * i / 12;
        const x = 430 + 127 * Math.cos(angle) - 72 * Math.sin(angle) ** 2;
        const y = 447 - 377 * Math.sin(angle);
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${-4.3 - 4.06 * i}) scale(${a})`}>
            <path d="M0 20V-16M0 14Q5 -8 29 -21Q27 3 0 14M0 14Q-5 -8 -29 -21Q-27 3 0 14" />
            <path d="M-22 -13L0 14L22 -13" stroke="#784b23" fill="none" />
          </g>
        );
      })}
    </g>
  );
}

function Wings({ prize, time }: { prize: Prize; time: number }) {
  const { side, metal, color } = prize;
  const light = ease(.42, 2.6, time);
  const target = 640 + side * (-66 + 387 * ease(.28, 3.46, time)) + 41 * Math.sin(time * 2 + side);
  return (
    <>
      <path d={`M${604 + side * 532} 0h72L${target + 187} 594h-374Z`}
        fill={`url(#ca-beam-${metal})`} opacity={.28 + .42 * light} />
      <ellipse cx={640 + side * 337} cy="349" rx="492" ry="340" fill={`url(#ca-${metal})`} opacity={.23 * light} />
      <Laurel side={side} time={time} />
      {[0, 1].map(i => (
        <Sparks key={i} x={640 + side * (466 - 58 * i)} y={277 - i * 79}
          progress={phase(4.05, 5.44, time - .48 * i - .15 * side)} color={color} />
      ))}
      {time > 3.75 && Array.from({ length: 52 }, (_, i) => {
        const q = phase(3.75 + i * 1.37 % 1.91, 7.44 + i * .79 % 1.28, time);
        const x = 640 + side * (241 + i * 173 % 411) + 28 * Math.sin(9 * q + i);
        return <rect key={i} width="3" height={4 + i % 7} fill={i % 5 ? color : "#e2f6ff"}
          opacity={.88 * Math.sin(Math.PI * q)} transform={`translate(${x} ${q * 907 - 20}) rotate(${q * 690 + i * 120})`} />;
      })}
    </>
  );
}

export function ChampionsArt({ finished }: { finished: boolean }) {
  const outlook = useOutlookTheme();
  const time = useMomentTime(finished, outlook);
  if (outlook) return null;
  const move = ease(.34, 2.83, time);
  const zoom = 1 + .8 * (1 - move) + .035 * wave(2.84, 5.19, time);
  return (
    <svg className="moment-art champions-art" viewBox="0 0 1280 800" aria-hidden="true">
      <Lighting />
      <g transform={`translate(640 400) scale(${zoom}) translate(-640 ${-218 - 182 * move})`}>
        <StadiumBackdrop />
        <rect width="1280" height="800" fill="#010c1c" opacity={.73 - .13 * ease(.42, 2.6, time)} />
        <image href="/assets/champions/dais.webp" width="1280" height="800" />
        {PRIZES.map(prize => <Wings key={prize.metal} prize={prize} time={time} />)}
        <Banners time={time} />
        <ChampionsPrizes time={time} />
      </g>
      <rect width="1280" height="800" fill="url(#ca-shadow)" opacity=".67" />
      <rect y={503 + 70 * move} width="1280" height="297" fill="url(#ca-floor)" />
    </svg>
  );
}
