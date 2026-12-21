import { HairBand, type HairAccent } from "./HairBand";

function ribbonColors(accent?: string) {
  return {
    fill: accent ?? "#b77732",
    edge: accent ? `color-mix(in srgb, ${accent} 52%, white)` : "#ffcd7d",
    shine: accent ? `color-mix(in srgb, ${accent} 25%, white)` : "#fff1b7",
  };
}

export function TwinTails({ accent }: HairAccent) {
  const { fill, edge, shine } = ribbonColors(accent);
  return (
    <g transform="translate(0 8.95) scale(.89 .90)">
      {[1, -1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path
            d="M5.7 90.9C12.1 80.5 17 89.2 16.3 96.9Q15.7 102.9 20.1 104.7Q18.6 105.3 16.1 104.3Q17.3 107.1 19.3 107.8C8.4 108.1 15.5 93.8 7.4 93.6Z" />
          <path fill="#113b56" stroke="none"
            d="M8.8 89.6C13.4 84.9 16.1 92 15.5 96C14.3 93.5 13.8 89.2 8.8 89.6M13.5 99.4Q14.3 103.5 17.4 106.9Q13.7 105.8 13.5 99.4" />
          <path fill="none" stroke="#6894ae" strokeWidth=".43"
            d="M9.6 90.5C17.9 89.5 11.6 102.6 18.5 104M12.9 90L14.2 91.4M11 92.7Q13.1 93.7 13.1 97.4" />
          <path fill={fill} stroke={edge} strokeWidth=".44" d="M5.9 89.3L7.6 88.1Q9.7 89.9 9.9 93.3L7.5 93.9Z" />
          <path fill="none" stroke={shine} strokeWidth=".28" d="M7.6 89.3L8.6 91.2" />
        </g>
      ))}
    </g>
  );
}

export function TwinHairline() {
  return (
    <>
      <path d="M-7 96C-9.9 91.1-5.7 85.2-.2 86.5Q5.5 85.2 7.5 91.2Q8 93.3 7 96" />
      <path stroke="#accde2" strokeWidth=".46"
        d="M-7.4 92Q-8.9 98.5-6 100.6Q-7 97.3-5.1 93.9Q-3.2 93.4-1.5 90.5L-2.1 93.5Q.5 92.6 1.7 90.4Q2.6 93.4 5.4 94.2Q6.7 97.5 6.2 100.4Q9.1 96.8 7.4 91.9" />
      <path fill="none" stroke="#6894ae" strokeWidth=".43"
        d="M.2 87.5Q-3 87.7-6.6 91.5M-4.9 92.4Q-4.7 90.9-1.8 89.2M1.9 87.7L.1 91.1M3.4 88.1Q5.9 89.8 6.6 92.2M3.4 89.9L4.9 92" />
    </>
  );
}

export function BubblePony({ accent }: HairAccent) {
  const { fill, edge, shine } = ribbonColors(accent);
  return (
    <g transform="translate(-.3 8.8) scale(.96 .9)">
      <path
        d="M-3.1 88.9C-7.2 82.4-13.7 82.8-16 86.7Q-17.5 89.2-16.5 92.8C-20.4 94.5-19.8 99.4-17.3 101.9Q-20.2 105.2-17.9 109C-17.7 111-18.1 112.8-19.2 113.8Q-16.1 114.1-15 110.3Q-10.9 108.6-13.5 102.3Q-10 99.5-12.9 94.3Q-10.3 90.9-6.2 92.8Z" />
      <path fill="#113b56" stroke="none"
        d="M-14.9 91.5C-17.3 86.7-11.4 83.6-8.5 86.1Q-13.5 86.4-14.9 91.5M-16.2 94.2Q-20.2 98-16.2 101.4Q-17.5 98.8-16.2 94.2M-16.3 103.3Q-19 106.7-16.2 108.5Z" />
      <path fill="none" stroke="#6894ae" strokeWidth=".43"
        d="M-15.2 90.8Q-14.7 85.6-9.3 85.6M-13.8 92Q-12.3 87.5-8.6 88.3M-16.4 94.9Q-17.9 98.1-16.4 100M-14.4 95.1Q-12.7 98.6-14.8 100.8M-16.2 104.2Q-17.4 106-16.3 107.9M-14.8 104.1L-14.6 106" />
      <path fill={fill} stroke={edge} strokeWidth=".44"
        d="M-17.2 92.1L-12.5 93.2L-12.8 94.5L-17.5 93.4ZM-17.5 101.2L-13 101.6L-13.2 102.8L-17.7 102.4ZM-18.2 108.5L-14.9 109.4L-15.2 110.5L-18.5 109.6ZM-8.9 87.6Q-6.3 85.3-4.3 85.2L-3.5 87.8L-7.6 90.9Z" />
      <path fill="none" stroke={shine} strokeWidth=".28" d="M-16.6 92.6L-15.1 93M-17 101.7L-15.4 101.9M-17.7 109L-16.6 109.3" />
    </g>
  );
}

export function BubbleHairline() {
  return (
    <>
      <path d="M-7 96C-9.7 93.5-8.6 86-1 86.3Q8.4 86 7 96" />
      <path fill="#113b56" stroke="none" d="M-7.8 93Q-7.6 86.7-1 87Q-4.7 88.4-5.6 92.5Z" />
      <path fill="none" stroke="#adcee0" strokeWidth=".48" d="M-7.1 95.1Q-5.4 91.9-2.5 90.3L.1 90.9Q3.5 89.1 6.9 94.8" />
      <path fill="none" stroke="#6894ae" strokeWidth=".43"
        d="M-7 92.4Q-6.2 89.6-4.2 88.4M-5.8 91.9Q-3.9 89.3-1.6 88.7M-2.4 87.6Q3.8 86.8 5.9 91.3M.3 88.8L2.5 89.1" />
      <path stroke="#accde2" strokeWidth=".46"
        d="M-5.3 91.4Q-8.8 95.9-7.3 99.1Q-9.8 96-7.1 91.6M2.2 90.3C7.7 90 5.1 95.3 8.6 99.5Q8 97.7 8.4 94.2Q8.4 89.3 4.5 88.8" />
    </>
  );
}

export function RibbonPony({ accent }: HairAccent) {
  const { edge } = ribbonColors(accent);
  return (
    <>
      <path d="M-6.1 94C-16.4 93.2-11 105.8-17.5 108.5Q-14.8 108.9-13.2 107.3L-15 110.6C-6.5 107.1-11.1 99.6-5.8 98Z" />
      <path d="M-11.5 97.9C-13.2 101.5-11.1 104-14.5 106.9M-9.4 100.2L-10.3 104.4"
        stroke="#769db6" strokeWidth=".48" fill="none" />
      <path d="M-9.5 95.4Q-11.4 97.6-14.1 97.8L-13 96L-14.5 94.2Q-12.1 93.3-9.7 94Q-11.4 91-9 88.8L-8.2 90.5L-6.7 90Q-6.1 92.7-8.6 94.8Z"
        fill={accent ?? "#ae7041"} stroke={accent ? edge : "#ffce87"} strokeWidth=".48" />
      <HairBand d="M-9.8 94.6Q-13 96.5-14.6 101.8M-9.5 95.4Q-8.3 97.3-8.7 100.1" accent={accent} gold="#e9b86c" width={.76} />
      <circle cx="-9.3" cy="94.6" r="1.1" fill={accent ? edge : "#ffda91"}
        stroke={accent ? "#021e33" : "none"} strokeOpacity=".46" strokeWidth=".32" />
    </>
  );
}

export function RibbonHairline() {
  return (
    <>
      <path d="M-7 96C-10.7 93.1-7.4 85.6-.4 85.9C6 85.8 8.6 90.2 7 96" />
      <path d="M-6.9 95.5C-3.7 94.5.1 92.9 2.6 89.4Q6.3 90.6 7 95.8"
        stroke="#a8c9dc" strokeWidth=".5" fill="none" />
      <path d="M-7.2 91.2Q-3.9 87.4.3 87.6M-7.1 93.4Q-2.9 92.6 1.4 89M4.6 88.5L5.5 89.6"
        stroke="#6590ab" strokeWidth=".44" fill="none" />
    </>
  );
}
