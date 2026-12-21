import { HairBand, type HairAccent } from "./HairBand";
import { TempleFade } from "./TempleFade";

export function BluntCut() {
  return (
    <>
      <path d="M-7 89Q-9.6 91-9.4 98L-9.9 111L-7.9 110.6L-7.3 108L-7 110.6L-4.1 110L-3.1 98H3.1L4.1 110L7.8 110.7L8.3 107.5L8.7 111H10L9.3 96Q9.2 90.5 6.4 88.8Z" />
      <path d="M-8.3 95.1L-8.5 105.9M8.2 95.2L8.5 102.9" fill="none" stroke="#688fa9" strokeWidth=".4" />
    </>
  );
}

export function BluntFringe() {
  return (
    <>
      <path d="M-7 96L-8.9 95.9Q-9.2 85.7-.4 85.7Q8.7 85.6 8.9 96L7 96" />
      <path d="M-8.7 94.2Q-8.8 101.9-6.6 104Q-7.1 95.6-5.7 92.4Q-4.9 92.9-3 93.1L-2.4 91.6L-2.3 93.2Q-.4 93.6 2.8 93.2L3 92.4L3.4 93.1L5.6 92.7Q7.1 95.1 6.6 104Q8.9 101.8 8.8 94.2"
        stroke="#a8c9dc" strokeWidth=".47" />
      <path d="M-6.6 91.3Q-6.4 89.2-4.1 88M-3.8 91L-3.3 89M1.1 87.6L1.3 91M4 88.8L4.6 91.6"
        fill="none" stroke="#638fa9" strokeWidth=".42" />
    </>
  );
}

export function HimeCut() {
  return (
    <>
      <path
        d="M-8.3 90C-11.1 93.4-9.8 101.6-12.9 114.5L-9.5 114L-8.2 110.4L-8.5 113.9L-4.1 113L-3 100H3L4.1 113L8.5 113.9L8.2 110.4L9.5 114L12.9 114.5C9.8 101.6 11.1 93.4 8.3 90Z" />
      {[1, -1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path fill="#113b56" stroke="none" d="M8 92L10 96Q9.9 107 11.6 112L9 110Z" />
          <path fill="none" stroke="#6894ae" strokeWidth=".43" d="M9.1 98.3Q9.4 105.4 10.7 111.6" />
          <path fill="none" stroke="#93b5c8" strokeWidth=".4" d="M9.9 101.6L10.3 105.2" />
        </g>
      ))}
    </>
  );
}

export function HimeHairline({ accent }: HairAccent) {
  return (
    <>
      <path d="M-6.9 96L-9.5 96C-9.3 88.4-7.3 85.2 0 85.2S9.3 88.4 9.5 96L6.9 96" />
      <path fill="#113b56" stroke="none" d="M-8 92Q-6.8 86.3-1.4 86.4Q-5 87.7-5.9 92M8 92Q6.8 86.3 1.4 86.4Q5 87.7 5.9 92" />
      <path stroke="#accde2" strokeWidth=".46"
        d="M-9.4 93L-9.9 99.6L-5.8 99.1L-5.5 92.5L-2.6 92.9L-2 91.8L-1.8 92.9H1.8L2 91.8L2.6 92.9L5.5 92.5L5.8 99.1L9.9 99.6L9.4 93" />
      {[1, -1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path fill="none" stroke="#6894ae" strokeWidth=".43"
            d="M1 86.9Q2.7 88 2.8 90.5M3.3 87.6Q5 89 5.3 91.5M6.8 89.9L7.2 97.7M8.2 94.5L8.5 98" />
          <path fill="none" stroke="#93b5c8" strokeWidth=".4" d="M3.8 89.8L4.2 91.2M1.2 90L1.3 91.3" />
        </g>
      ))}
      <HairBand d="M-9.1 92.4L-6.4 91.5M-9.3 93.7L-6.5 92.8" accent={accent} gold="#ffca76" width={.68} />
    </>
  );
}

export function AngledBob() {
  return <path d="M-7.3 92L-6.8 98.9L6.7 101.8V92Z" stroke="none" />;
}

export function AngledBobHairline() {
  return (
    <>
      <path d="M-6.4 98.9C-10.2 95.5-9.6 88.5-4 87.1C-1.4 84.4 5.5 85.7 8.1 89.6C10.7 93.3 10.1 101.4 4.1 104.7C5.6 101.5 5.5 97.9 4.8 95.4C.8 94.5-2.7 92-3.8 89.8C-4.6 92.1-6.4 92.1-6.8 95.3Q-7 97.3-6.4 98.9Z" />
      <path d="M-1.1 87C4.8 85.7 10.8 91.9 8.4 97.8C8.3 91.7 3.5 89.7-1.1 87" fill="#10354d" stroke="none" />
      <path d="M-3.8 89.8C-2 92.6 1.7 92.8 4.6 94.2C6.5 95.2 6.4 98.6 5.4 100.8C5.5 97.6 3.9 96.1 2.4 95.3Q-3.1 92.8-3.8 89.8"
        stroke="#a8c9dc" strokeWidth=".47" />
      <path d="M-4 87.1Q-4.4 88.6-3.8 89.8M-5.5 89.6Q-7.7 91.2-7.8 93.6M-1.7 88.1C.9 91.6 7.7 90.2 7.5 97.7M-2.6 89.8Q-1.2 91.5 1.9 92.2"
        fill="none" stroke="#638fa9" strokeWidth=".41" />
      <path d="M1 89.9L3.1 90.7M7.5 97.6L7.1 99.2" fill="none" stroke="#91b4ca" strokeWidth=".39" />
    </>
  );
}

export function WavyBob() {
  return (
    <>
      <path d="M-7 89C-14 94-6.2 99.3-12.4 100.1Q-11 103-8.2 102.7Q-8.5 104-10.1 104.7Q-5.8 105.1-3.8 101.3L4.3 102.1Q8.3 105.9 11.6 102.2Q9 102.1 8.9 100.1Q12.4 100.1 12.8 96.6C8.6 99.1 12 91.9 7 89Z" />
      <path d="M-9.2 94.2Q-8.1 100-10 100.7M8.5 94Q7.7 97.4 10.1 98.6" fill="none" stroke="#799fb6" strokeWidth=".45" />
    </>
  );
}

export function WavyFringe() {
  return (
    <>
      <path d="M-7 96Q-10.9 91.4-6.5 88.2C-6 85.8-1 84.6 2 86.7Q10.4 86.2 9.3 94L7 96" />
      <path d="M2.5 89.2C.6 94.5-6.8 91.9-6.2 96Q-5.9 98.9-8.7 99.4C-6.4 94.4-10.7 93.3-6.7 90.7M2.5 89.2C3.4 93.6 7.3 92.4 6.3 96.3Q5.5 99.5 8.7 101.1Q7.4 99 8.5 96.7"
        stroke="#afcee0" strokeWidth=".49" />
      <path d="M-7.1 93.1C-5 89.7-2 92.4.4 88.1M-4.9 88.8Q-3.8 87.4-1.6 87.7M4.6 88.5Q7.7 89.2 7.8 92.8"
        fill="none" stroke="#648da7" strokeWidth=".45" />
    </>
  );
}

export function Sidecut() {
  return (
    <>
      <path d="M-7 96Q-6.9 90.4-3.3 88.4C3.1 82 11 86.2 10.8 94.5Q10.3 101.1 13 107L10 104.6L10.9 109.9Q5.2 104.6 7 96" />
      <TempleFade d="M-6.7 96Q-6.3 90.3-2.6 89.6L-.7 90.9Q-3.7 92.4-4.3 96.9L-6.5 97.2Z" />
      <path d="M-6.2 93.2L-3.8 92.1M-6.6 94.9L-4.5 94" stroke="#81aec5" strokeWidth=".46" />
      <path d="M-3.3 88.4C-2 93.4 5.3 92.8 4.7 99.6L6.5 97.9Q6.3 101.5 9.9 104.2"
        stroke="#adcee0" strokeWidth=".52" />
      <path d="M-1.3 88.5C3 85.7 9 87.6 9.2 94.2M-.5 89.3C4.1 90.9 8.8 93.6 8 100M3.3 89.1L5.7 90.3"
        fill="none" stroke="#638fa9" strokeWidth=".48" />
    </>
  );
}

export function LongCurls() {
  return (
    <>
      <path d="M-7.1 88Q-11.8 88.9-10.7 94.1Q-14.4 96.1-12 100.2Q-15.5 103.5-12.6 106Q-15.9 110-12 112.9Q-9.6 114.2-11.3 116.9Q-7.5 116.6-7.6 112.3L-3 100H4L8 112.9Q8.7 117.1 12.5 115.3Q9.1 113.1 13.1 110.7Q16.5 107.2 12.9 104.9Q15.2 100.7 11.8 98.6Q14 94.8 10.2 92.8Q10.1 88.6 6.6 88Z" />
      <path d="M-8.6 92C-7.3 96-12.9 95.8-10.6 99.6S-13.2 103.3-11.2 106.3S-13.4 109.4-10.7 112M8.7 92.7C7 95.6 12.2 96.9 10.2 99.7S13.6 102.9 11.2 106.4S13.3 108.1 10.2 111"
        fill="none" stroke="#7eaac1" strokeWidth=".51" />
    </>
  );
}

export function CurlyHairline() {
  return (
    <>
      <path d="M-7 96Q-11 92.7-8.1 89.4Q-8 85.8-4 86Q-1.5 83.1 1.6 85Q6 83.9 6.9 87.6Q11 89 9.6 93.5L7 96" />
      <path d="M-8.4 95C-9.9 98.4-5.5 99.8-7.7 104C-3.7 100.3-7.8 97.7-5.7 93.7Q-3.4 93.8-3.1 91.2Q-.4 91.2.3 88.9Q1.5 91.7 4.5 91.3Q4.2 93.5 6.1 94.5C8.1 97.4 3.2 101.5 8.3 105C5.7 100.9 11.3 99.4 8.4 95.7"
        stroke="#a6c8dc" strokeWidth=".5" />
      <path d="M-7.4 92.2Q-7.5 89.9-5.5 89.6Q-4.2 89.1-4.1 87.8M-2.3 88.7Q-2.2 86.8-.6 86.7M2.5 86.8Q4.5 86.3 5.2 88.9Q7.9 89.6 7.7 92.2"
        fill="none" stroke="#719ab1" strokeWidth=".48" />
    </>
  );
}
