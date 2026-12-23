import type { ChroniclesDuelResult, RockPaperScissorsChoice } from "../../game/types";
import { CHOICE_LABELS } from "./chroniclesPresentation";

type Side = "player" | "legendary";
type Props = { duel: ChroniclesDuelResult; opponent: string; result: string };

function Lights({ side, name, choice, wins, scored }: {
  side: Side;
  name: string;
  choice: RockPaperScissorsChoice;
  wins: number;
  scored: boolean;
}) {
  const x = side === "player" ? 237 : 1043;
  return (
    <g data-side={side}>
      <text className="clash-name" x={x} y="592" fill="currentColor">{name}</text>
      <text className="clash-choice" x={x} y="659">{CHOICE_LABELS[choice]}</text>
      {[1, 2].map(point => (
        <g key={point} transform={`translate(${x + (point === 1 ? -25 : 25)} 736)`}>
          <path d="M0-15 13 0 0 15-13 0Z" fill="#0c1226" stroke="currentColor" strokeWidth="2" />
          {point <= wins && (
            <g className={point === wins && scored ? "clash-earned" : "clash-lit"}>
              <use href="#clash-light" transform="scale(1.5)" />
              <circle r="3.5" fill="#fffce8" />
            </g>
          )}
        </g>
      ))}
    </g>
  );
}

function Award({ side, wins }: { side: Side; wins: number }) {
  // Dall'impatto alla prima o alla seconda luce. Il lato destro inverte solo la traiettoria.
  const right = side === "legendary";
  const target = (right ? 1043 : 237) + (wins === 1 ? -25 : 25);
  const path = right ? `M569 296C1089 215 1472 730 ${target} 736` : `M711 296C191 215 -192 730 ${target} 736`;
  return (
    <g data-side={side} className="clash-award">
      <path d={path} pathLength="1" stroke="currentColor" fill="none" strokeWidth="3" strokeLinecap="round" />
      <g style={{ offsetPath: `path('${path}')` }}>
        <use href="#clash-light" transform="scale(2.2)" />
      </g>
    </g>
  );
}

function Points({ player, legendary, before = false }: { player: number; legendary: number; before?: boolean }) {
  return (
    <text className={before ? "clash-before" : "clash-after"} y="694" fontSize="104">
      <tspan x="564">{player}</tspan><tspan x="640" fill="#ffdca1" fontSize="76"> – </tspan><tspan x="716">{legendary}</tspan>
    </text>
  );
}

export function ChroniclesClashBoard({ duel, opponent, result }: Props) {
  const { playerWins, legendaryWins, discipline, lastHand } = duel;
  const { playerChoice, legendaryChoice, outcome } = lastHand;
  // Anche nel replay il salvataggio contiene già il punto appena conquistato.
  const beforePlayer = playerWins - Number(outcome === "player");
  const beforeLegendary = legendaryWins - Number(outcome === "legendary");
  const decisive = beforePlayer === 1 && beforeLegendary === 1;
  return (
    <svg className="clash-board" data-outcome={outcome} viewBox="0 0 1280 800" aria-hidden="true"
      textAnchor="middle" dominantBaseline="central" fill="#fff7e2" fontWeight="700">
      <defs>
        <linearGradient id="clash-rule">
          <stop stopColor="#ffdc84" /><stop offset="1" stopColor="#ffdc84" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="clash-divider" x2="0" y2="1">
          <stop stopColor="#debf7a" stopOpacity="0" />
          <stop offset=".5" stopColor="#debf7a" stopOpacity=".54" />
          <stop offset="1" stopColor="#debf7a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="clash-verdict" x2="0" y2="1">
          <stop stopColor="#fffdec" /><stop offset=".5" stopColor="#ffffef" /><stop offset="1" stopColor="currentColor" />
        </linearGradient>
      </defs>
      <text className="game-title clash-title" x="640" y="54" fill="#ffe4a9">
        CHRONICLES · {discipline === "arena" ? "ARENA" : "STILE"}
      </text>
      {[-1, 1].map(side => (
        <g key={side} transform={`translate(640 0) scale(${side} 1)`} color="#ffe4a9">
          <rect x="236" y="56" width="190" height="2" fill="url(#clash-rule)" />
          <use href="#clash-light" x="236" y="57" />
          <rect x="213" y="583" width="1.7" height="156" fill="url(#clash-divider)" />
          <use href="#clash-light" transform="translate(214 658) scale(.7)" />
        </g>
      ))}
      <Lights side="player" name="Tu" choice={playerChoice} wins={playerWins} scored={outcome === "player"} />
      <Lights side="legendary" name={opponent} choice={legendaryChoice} wins={legendaryWins} scored={outcome === "legendary"} />
      <text className="clash-stakes" x="640" y="601" fill="#fff2c6">
        {decisive ? "MANO DECISIVA" : "PRIMO A 2"}
      </text>
      <text className="clash-verdict" x="640" y="597" fontSize="66" fill="url(#clash-verdict)">{result}</text>
      {outcome !== "draw" && <Points before player={beforePlayer} legendary={beforeLegendary} />}
      <Points player={playerWins} legendary={legendaryWins} />
      {outcome !== "draw" && <Award side={outcome} wins={outcome === "player" ? playerWins : legendaryWins} />}
    </svg>
  );
}
