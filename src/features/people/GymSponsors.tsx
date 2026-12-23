import type { CSSProperties } from "react";
import { LED_ROWS, getSignedSponsors, ledStripImage, type LedSponsorId } from "./ledSponsors";

const prints = {
  sartoria: { ink: "#792032", paper: "#f7e1c0", name: "SARTORIA", line: "CRUNA DELL’AGO" },
  basito: { ink: "#07543e", paper: "#ecf1cd", name: "F4 BASITO", line: "SOLO BASILICO GENOVESE" },
  strutto: { ink: "#90351d", paper: "#ffdda0", name: "FOCACCERIA", line: "INQUARTATA DI STRUTTO" },
  "lama-di-luce": { ink: "#f5ede3", paper: "#0a192a", name: "LAMA DI LUCE", line: "PARTNER TECNICO" },
};

function Mark({ id }: { id: LedSponsorId }) {
  switch (id) {
    case "sartoria": return <path d="M-7 9L3 -6C11 -17 13 -7 6 -4ZM5 -6Q9 -12 7 -6Z" fillRule="evenodd" />;
    case "basito": return <path d="M-9 0H9Q8 7 3 7L5 9H-5L-3 7Q-8 7 -9 0M0 -1Q-8 0 -7 -8Q0 -8 0 -1M1 -1Q0 -10 9 -10Q8 -1 1 -1" />;
    case "strutto": return <path d="M-9 2L8 0V7L-9 9ZM-1 -9H1V-6H4V-4H1V3H-1V-4H-4V-6H-1Z" />;
    case "lama-di-luce": return <path d="M0 -11L2 -4L7 -7L4 -2L11 0L4 2L7 7L2 4L0 11L-2 4L-7 7L-4 2L-11 0L-4 -2L-7 -7L-2 -4Z" />;
  }
}

// Quattro teli indipendenti, con lo stesso ordine dei contratti della fascia LED.
export function SponsorBoards({ contracts, y }: { contracts: number; y: number }) {
  return (
    <g className="gym-prints">
      {getSignedSponsors(contracts).map((id, i) => {
        const { ink, paper, name, line } = prints[id];
        return (
          <g className="gym-ad" key={id} transform={`translate(${[210, 430, 67, 573][i]} ${y})`}>
            <path d="M-70 -10H70V11Q0 14 -70 11Z" fill="#020b16" opacity=".64" />
            <path d="M-69 -10Q0 -7 69 -10V9Q0 12 -69 9Z" fill={paper} stroke={ink} />
            <g fill={ink}>
              <g transform="translate(-55 0) scale(.74)"><Mark id={id} /></g>
              <g textAnchor="middle" fontFamily="var(--font-body)" fontWeight="900">
                <text x="9" y="0" fontFamily="var(--font-display)" fontSize="9.3" letterSpacing=".8">{name}</text>
                <text x="9" y="7" fontSize="5.6" letterSpacing=".6">{line}</text>
              </g>
              <path d="M-44 -6V7" stroke={ink} opacity=".42" />
            </g>
            <path d="M-67 -8L-57 9H-67ZM67 -8L60 9H67Z" fill="#020918" opacity=".1" />
            <path d="M-66 -7h2M64 -7h2M-66 7h2M64 7h2" stroke="#675646" strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
}

const LED_FROM = -218;
const LED_WIDTH = 1076;
const LED_TOP = 49;
const LED_HEIGHT = 24;
const LED_UNIT = LED_HEIGHT / LED_ROWS;

export function LedBand({ contracts }: { contracts: number }) {
  const { href, cols } = ledStripImage(getSignedSponsors(contracts));
  const strip = cols * LED_UNIT;
  const copies = Math.ceil(LED_WIDTH / strip) + 1;
  return (
    <g className="gym-led">
      <defs>
        <clipPath id="gym-led-clip">
          <rect x={LED_FROM} y={LED_TOP} width={LED_WIDTH} height={LED_HEIGHT} />
        </clipPath>
      </defs>
      <rect x={LED_FROM} y={LED_TOP} width={LED_WIDTH} height={LED_HEIGHT} className="gym-led-band" />
      <g clipPath="url(#gym-led-clip)">
        <g
          className="gym-led-scroll"
          style={{ "--led-shift": `${-strip}px`, animationDuration: `${strip / (24 * LED_UNIT)}s` } as CSSProperties}
        >
          {Array.from({ length: copies }, (_, k) => (
            <image key={k} href={href} x={LED_FROM + k * strip} y={LED_TOP} width={strip} height={LED_HEIGHT} preserveAspectRatio="none" />
          ))}
        </g>
      </g>
      <path d={`M-219 ${LED_TOP + LED_HEIGHT + 1}H859`} stroke="#548ba9" strokeWidth="2" />
      <rect x={LED_FROM} y={LED_TOP} width={LED_WIDTH} height={1.2} fill="#74e6ef" opacity={0.7} />
    </g>
  );
}
