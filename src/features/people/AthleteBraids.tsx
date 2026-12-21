import { HairBand, type HairAccent } from "./HairBand";

export function SideBraid({ accent }: HairAccent) {
  return (
    <>
      <path d="M-6 93Q-10 92.4-10.1 96Q-13.7 96.8-12.8 99.9Q-15.8 101.6-14.2 104Q-16.2 106.1-14.4 108Q-15.3 110.8-13 111.9Q-9.9 111.5-10.2 108.6Q-8.4 107.1-9.3 105Q-7.6 104-8 101.5Q-5.1 100.8-5.8 98Z" />
      <path fill="none" stroke="#9fbfd2" strokeWidth=".52"
        d="M-10.1 96Q-8.2 97-9.3 99.4M-6.5 98.8Q-12 99.4-11.9 101M-12.8 99.9Q-12.8 102.1-10.9 103.3M-8 101.5Q-12.8 103.5-13 105M-14.2 104Q-13.5 105.7-11.9 106.8M-9.3 105Q-12.4 106.7-13.3 109M-14.4 108L-12.2 110M-10.2 108.6L-12.8 111.1" />
      <path d="M-14.2 111.5Q-14.2 115.3-17.5 116.1Q-12.1 117.4-11.6 111.7Z" />
      <HairBand d="M-14.4 111.2L-11.6 111.9" accent={accent} gold="#efbe72" width={1.1} />
    </>
  );
}

export function BraidHairline() {
  return (
    <>
      <path d="M-7 96Q-10.1 94-8.3 90.5Q-7.2 86.8-3.1 86.7C.4 84.4 8.8 86.3 7 96" />
      <path d="M-7 95Q-4.1 94.7-3.1 89.4C-.1 93 4.7 91 6.1 96.6Q7.4 94.8 6.5 92.4"
        stroke="#adcee0" strokeWidth=".52" />
      <path d="M-7.4 92.6Q-5.6 91.6-4.6 88.8M-1.6 87.6Q2.8 86.2 5.2 89.7M-1.2 89Q-.1 90 2.7 90.1"
        fill="none" stroke="#6995ab" strokeWidth=".45" />
    </>
  );
}
