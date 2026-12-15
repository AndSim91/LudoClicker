import type { ChroniclesHand, RockPaperScissorsChoice } from "../../game/types";
import { ChroniclesConstellation } from "./ChroniclesConstellation";
import { ChroniclesSky, Starlight } from "./ChroniclesSky";

function EqualStars() {
  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`} fill="none" stroke="#fff4c0">
          <path className="clash-shooting-star" pathLength="1" strokeWidth="2"
            d="M-180 4Q-90 62 0 0T265-65" />
          <path className="clash-shooting-star" pathLength="1"
            d="M-160 10Q-90 52 0 0T288-46" />
          <g className="clash-twins">
            <path d="M0 0 46-17 74 9 108 2M0 0 36 22 74 9" opacity=".8" />
            <Starlight points={[[46, -17], [74, 9], [108, 2], [36, 22]]} />
          </g>
        </g>
      ))}
      <g className="clash-polaris">
        <path d="M-85 0H85M0-88V92M-22-22 22 22M22-22-22 22" stroke="#ffe8a4" />
        <use href="#clash-star" transform="scale(4 5)" />
      </g>
    </g>
  );
}

function PaperWave() {
  return (
    <g transform="translate(-109 -8)">
      <linearGradient id="clash-silk">
        <stop stopColor="#52d8ff" stopOpacity="0" />
        <stop offset=".34" stopColor="#52d8ff" stopOpacity=".88" />
        <stop offset="1" stopColor="#b2ffff" stopOpacity=".8" />
      </linearGradient>
      <g className="clash-wave" fill="none" stroke="#dcffff">
        <path fill="url(#clash-silk)" strokeWidth="2"
          d="M0-24Q81-82 153-5T282-9Q251 90 140 41T0 27" />
        <path fill="url(#clash-silk)" stroke="none"
          d="M0-24Q81-82 153-5T282-9Q226 99 118 18T0-24Z" />
        <path d="M0 3Q64-61 151 11T280 0M0 13Q69-49 140 12T258 32" />
        <Starlight points={[[79, -41], [153, -5], [56, 20], [228, 37], [177, 52], [135, 14], [282, -9]]} />
      </g>
    </g>
  );
}

function PaperFlight() {
  return (
    <g fill="#a2ecff" stroke="#ebfcff" strokeWidth="1.2">
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <g className="clash-flight">
            {[[0, 0, 1], [-56, 38, .68], [58, 25, .48], [-26, -36, .44]].map(([x, y, size]) => (
              <g key={x} transform={`translate(${x} ${y}) scale(${size}) rotate(-14)`}>
                <path d="M-25 2-6 4 15-6 25-2 17-2 3 8-7 10Z" />
                <path className="clash-wing" d="M-7 4-28-19-9-15 6 1-7 8Z" fill="#68c8ef" />
                <path d="M-7 4 6 1-7 8Z" fill="#e1fcff" />
                <use href="#clash-star" transform="translate(7 2) scale(.62)" />
              </g>
            ))}
          </g>
        </g>
      ))}
    </g>
  );
}

function Stardust({ move }: { move: RockPaperScissorsChoice }) {
  return (
    <g data-move={move} stroke="none" fill="currentColor">
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 22.5}) scale(${.64 + (i * 7 % 13) / 19})`}>
          <g className="clash-sparks">
            {move !== "paper" && <path d="M0 0-3-7 0-32 3-10ZM-8 12-11 0-14 8ZM9-14 11-27 15-23Z" />}
            <circle cy="25" r="2" /><circle cx="23" cy="-14" r="1.7" />
            <use href="#clash-star" transform="translate(0 -35) scale(.8)" />
          </g>
        </g>
      ))}
    </g>
  );
}

function Impact({ winner, loser }: { winner: RockPaperScissorsChoice; loser: RockPaperScissorsChoice }) {
  return (
    <g transform="translate(40 0)">
      {winner === "paper" && <PaperWave />}
      {winner === "rock" && (
        <path className="clash-fissure" fill="none" stroke="#fef0ff" strokeWidth="2"
          d="M-160 83-91 63-81 38-42 32 0 0 20 24 72 22 85 43 159 56M0 0 49-18 66-59 111-65 157-97M49-18 100-26 117-6M-42 32-22 56-28 92" />
      )}
      <g className="clash-flare">
        <circle r="91" fill="url(#clash-halo)" />
        <use href="#clash-star" transform="scale(5 2)" />
      </g>
      <Stardust move={loser} />
      {loser === "paper" && <PaperFlight />}
    </g>
  );
}

function Sign({ move, losing = false }: { move: RockPaperScissorsChoice; losing?: boolean }) {
  return (
    <g className={losing ? "clash-defender" : "clash-challenger"} data-move={move}>
      <g className="clash-arrival">
        <ChroniclesConstellation move={move} />
      </g>
    </g>
  );
}

export function ChroniclesClashArt({ hand }: { hand: ChroniclesHand }) {
  const { playerChoice, legendaryChoice, outcome } = hand;
  const draw = outcome === "draw";
  const fromLeft = outcome !== "legendary";
  const winner = fromLeft ? playerChoice : legendaryChoice;
  const loser = fromLeft ? legendaryChoice : playerChoice;

  return (
    <svg className="clash-scene" data-trick={draw ? "draw" : winner} viewBox="0 0 720 300" aria-hidden="true">
      <ChroniclesSky />
      {/* Quando vince l'avversario si inverte il campo, mantenendo ciascuna mossa sul suo lato. */}
      <g transform={`translate(360 128) scale(${fromLeft ? 1 : -1} 1)`}>
        {draw ? (
          <g transform="scale(-1 1)"><Sign move={legendaryChoice} /></g>
        ) : (
          <Sign move={loser} losing />
        )}
        {winner === "rock" && !draw && (
          <g className="clash-comet">
            <path d="M0 0-251-158-13-41-135-110 9-27Z" fill="#caa8ff" opacity=".64" />
            <path d="M0 0-225-131-10-19-179-139 0-39Z" fill="#fff3ff" />
          </g>
        )}
        <Sign move={winner} />
        {draw ? <EqualStars /> : <Impact winner={winner} loser={loser} />}
      </g>
    </svg>
  );
}
