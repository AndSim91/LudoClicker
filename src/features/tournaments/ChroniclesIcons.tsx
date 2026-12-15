import type { SVGProps } from "react";
import type { RockPaperScissorsChoice } from "../../game/types";

export function ChroniclesKeyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx="8" cy="8" r="4" />
      <path d="m11 11 9 9m-3-3 2-2m-5-1 2-2" />
    </svg>
  );
}

export function ChroniclesLaurel() {
  return (
    <svg viewBox="0 0 64 54" fill="currentColor" aria-hidden="true">
      {[-1, 1].map((sign) => (
        <g key={sign} transform={`translate(32 0) scale(${sign} 1)`}>
          <path d="M1 49Q32 40 22 11" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M23 16q-8-4-7-12 8 3 7 12m2 8q-1-8 5-12 2 7-5 12m-2 10q1-8 8-9 0 6-8 9m-6 7q4-7 12-6-4 7-12 6m-9 5q8-5 15 0-7 4-15 0M24 28q-6-3-7-11 7 4 7 11m-5 10q-5-4-3-10 5 5 3 10m-9 6q-3-6 2-10 2 6-2 10" />
        </g>
      ))}
      <path d="m32 2 1.5 4 4 1-4 1.5-1.5 4-1.5-4-4-1.5 4-1z" />
    </svg>
  );
}

export function ChroniclesChoiceIcon({
  choice,
  ...props
}: { choice: RockPaperScissorsChoice } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 76 76" data-move={choice} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <g opacity=".6" strokeWidth=".8">
        <circle cx="38" cy="38" r="32" />
        <circle cx="38" cy="38" r="35" strokeDasharray="1 5" />
        <path d="M38 1 75 38 38 75 1 38Z" />
      </g>
      <path d="m11 10 1.5 4 4 1-4 1-1.5 4-1-4-4-1 4-1zm51 46 1 4 4 1-4 1-1 4-1-4-4-1 4-1z" fill="currentColor" stroke="none" />
      {choice === "paper" ? (
        <g transform="rotate(10 38 38)">
          <path d="M22 16h24l10 10v34H22Z" fill="#152437" />
          <path d="M22 16h24v10h10v34H22Z" fill="currentColor" opacity=".17" />
          <path d="M46 16v10h10M29 33h20M29 39h20M29 45h11M29 26h8" />
          <path d="M44 54v11l5-3 5 3V54" fill="currentColor" />
          <circle cx="49" cy="52" r="6" fill="#122945" />
          <path d="m49 49 2 3-2 3-2-3Z" fill="currentColor" stroke="none" />
        </g>
      ) : choice === "scissors" ? (
        <>
          <path d="M31 49 52 15q2 11-7 21L31 50ZM45 49 24 15q-2 11 7 21L45 50Z" fill="currentColor" fillOpacity=".42" />
          <circle cx="38" cy="38" r="3" fill="#152437" />
          <circle cx="26" cy="53" r="7" strokeWidth="3" />
          <circle cx="50" cy="53" r="7" strokeWidth="3" />
        </>
      ) : (
        <>
          <path d="M14 43 23 25 41 16 55 25 62 45 49 58 26 58Z" fill="#24203b" />
          <path d="M14 43 23 25 41 16 55 25 39 31 28 46Z" fill="currentColor" fillOpacity=".45" />
          <path d="M28 46 45 43 55 25 62 45 49 58Z" fill="currentColor" fillOpacity=".24" />
          <path d="M23 25 39 31 45 43 62 45M41 16 39 31M26 58l2-12 17-3 4 15" />
        </>
      )}
    </svg>
  );
}
