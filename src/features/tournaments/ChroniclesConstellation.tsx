import type { RockPaperScissorsChoice } from "../../game/types";
import { Starlight } from "./ChroniclesSky";

function Scroll() {
  const edge = "M-45-59C-23-50 21-74 55-62C78-54 57 13 40 48Q24 77-55 61C-26 35-22-47-45-59Z";
  return (
    <g transform="rotate(8)">
      <path d="M-46-59Q-61-59-58-34Q-15-28 33-38L55-62Z" fill="#146795" strokeWidth="2" />
      <path d={edge} fill="#115483" stroke="#dcffff" strokeWidth="2.5" />
      <path d={edge} fill="url(#clash-paper)" />
      <path d="M-45-59C-4-44 25-77 55-62Q25-52 10-19L-31 6Q-25-49-45-59Z" fill="#6deaff" opacity=".42" />
      <path d="M-29-35Q5-33 42-49M-29-29Q7-27 28-37M-34 25Q-6 28 24 16M-36 32Q-9 36 10 29" strokeWidth="2" />
      <path d="M-28 7-10-12 5 1 32-19 42 1" stroke="#fffcd1" strokeWidth="1.6" />
      <path d="M-55 61Q-74 57-68 38C-39 49-7 51 24 38Q19 66 40 48Q31 76-55 61Z" fill="#5ed5f6" strokeWidth="2" />
      <path d="M-55 61Q-74 57-68 38Q-40 49 24 38Q-39 68-55 61Z" fill="#2589bd" stroke="none" />
      <path className="clash-trace" pathLength="1" d={edge} />
      <Starlight points={[[-45, -59], [-10, -12], [5, 1], [32, -19], [55, -62], [42, 1], [-68, 38], [24, 38], [40, 48]]} />
    </g>
  );
}

function Shears() {
  return (
    <>
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <g className="clash-blade">
            <path d="M-28 30-7-3 49-78Q47-46 6 6L-19 36Z" fill="#b45931" stroke="#ffe597" strokeWidth="2.5" />
            <path d="M0 0 49-78Q36-41 0 0" fill="#fff5c3" stroke="#ffe09d" />
            <path d="M8-7 37-54M-21 17Q-5 25-17 49M-17 14-30 30" strokeWidth="2" />
            <g transform="translate(-33 48) rotate(34)">
              <ellipse rx="20" ry="25" stroke="#ffb356" strokeWidth="9" />
              <ellipse rx="23" ry="28" stroke="#ffffc3" strokeWidth="2" />
              <ellipse rx="16" ry="21" stroke="#ffffc3" strokeWidth="2" />
              <path d="M-22 8Q-33 21-21 25Q-16 26-18 20M6 26Q25 23 25 8" strokeWidth="2" />
            </g>
            <path className="clash-trace" d="M49-78 0 0-35 22-57 48-38 75-14 62-12 36 0 0" pathLength="1" />
            <Starlight points={[[49, -78], [23, -29], [-35, 22], [-46, 70], [-12, 36]]} />
          </g>
        </g>
      ))}
      <circle r="12" stroke="#fff4b1" fill="#853425" strokeWidth="2" />
      <use href="#clash-star" transform="scale(1.4)" />
    </>
  );
}

function Meteor() {
  const edge = "M-77 16-58-29-25-51 9-64 61-28 75 28 15 61-41 53Z";
  return (
    <g>
      <path d={edge} stroke="#f8eaff" strokeWidth="2.6" fill="#362667" />
      <path d="M-77 16-58-29-25-51 9-64-4-9Z" fill="#9d71e7" />
      <path d="M-77 16-25-51-4-9 9-64 61-28-4-9-24 9Z" fill="#c69dff" />
      <path d="M-4-9 61-28 75 28 29 18Z" fill="#7950c9" />
      <path d="M-77 16-24 9 15 61-41 53Z" fill="#6743aa" />
      <path d="M-24 9-4-9 29 18 15 61Z" fill="#433092" />
      <path d="M-41 53-24 9 15 61 29 18 61-28M-58-29-4-9 15 61M9-64 29 18 75 28" strokeWidth="1.6" />
      <path d="M-77 16-25-51 9-64-4-9-1-52-23-40Z" fill="#f2ddff" stroke="none" />
      <path d={edge} fill="url(#clash-rock)" />
      <path className="clash-trace" d={edge} pathLength="1" />
      <Starlight points={[[-77, 16], [-58, -29], [-25, -51], [9, -64], [61, -28], [75, 28], [15, 61], [-41, 53], [-24, 9], [-4, -9]]} />
    </g>
  );
}

export function ChroniclesConstellation({ move }: { move: RockPaperScissorsChoice }) {
  return (
    <g fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
      <circle r="135" fill={`url(#clash-${move})`} stroke="none" />
      <g className="clash-figure">
        {move === "paper" ? <Scroll /> : move === "scissors" ? <Shears /> : <Meteor />}
      </g>
    </g>
  );
}
