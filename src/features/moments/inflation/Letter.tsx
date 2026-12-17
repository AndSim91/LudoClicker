import { memo, type ReactNode } from "react";
import { ease, phase, pulse } from "../../people/sceneMotion";
import { bell, degrees, jump, mix, oscillation, PAPER, penTip, type Decree } from "./sequence";

const seal = <image href="/assets/light-inflation/wax.webp" x="-85" y="-83" width="170" height="170" />;

export function Envelope({ time, children }: { time: number; children: ReactNode }) {
  if (time >= 2.46) return children;
  const entry = (1 - phase(.1, .88, time)) ** 3;
  const exit = phase(1.38, 2.46, time) ** 2;
  const x = 600 - 1036 * entry + 10 * bell((time - .665) / .101) - 166 * exit;
  const y = 347 + 309 * entry + 813 * exit;
  const angle = degrees(-.065 - .22 * entry + .18 * exit);
  const position = `translate(${x} ${y}) rotate(${angle}) scale(${1 - .04 * entry})`;
  const open = ease(.95, 1.51, time);
  const inside = open > .5;
  const flap = (
    <g transform={`translate(0 -165) scale(1 ${Math.cos(open * Math.PI)})`}>
      <path d="M-310 2L-21 198Q0 210 21 198L310 2V-1H-310Z" stroke="#987039" strokeWidth="2.6"
        fill={inside ? "url(#ld-lining)" : "url(#ld-flap)"} />
      <path d="M-297 2L-18 188Q0 201 18 188L297 2" fill="none" stroke="#f0c77a" strokeWidth="2" />
      {!inside && <text y="58" fontSize="28" fill="#ffdd9e" letterSpacing="6.6">LAMA DI LUCE</text>}
      {!inside && <path d="M-68 93H68M0 87V99" stroke="#efbf6d" />}
    </g>
  );
  const spin = phase(.97, 1.78, time);
  const size = 1.1 - .55 * spin;
  return (
    <>
      <defs>
        <linearGradient id="ld-flap" x2="0" y2="1">
          <stop stopColor="#2c5660" /><stop offset=".5" stopColor="#214458" /><stop offset="1" stopColor="#122232" />
        </linearGradient>
        <linearGradient id="ld-lining" x2="0" y2="1">
          <stop stopColor="#492221" /><stop offset=".5" stopColor="#be7837" /><stop offset="1" stopColor="#e6bd77" />
        </linearGradient>
      </defs>
      <g transform={position}>
        <rect x="-310" y="-165" width="620" height="330" rx="6" fill="#0f2030" stroke="#d59b52" strokeWidth="2" className="ld-shadow" />
        {inside && flap}
      </g>
      {children}
      <g transform={position}>
        <path d="M-310 -164L-48 -3H48L310 -164V164H-310Z" fill="url(#ld-flap)" stroke="#987446" strokeWidth="2" />
        <path d="M-310 162L-45 -11Q0 -35 45 -11L310 162Z" fill="url(#ld-flap)" stroke="#071b2a" strokeWidth="1.5" />
        <path d="M-309 156L-39 -8Q0 -30 39 -8L309 156M-299 -142V152H299V-142" fill="none" stroke="#b38c54" strokeWidth="1.4" />
        {!inside && flap}
        {time < .97 && <g transform={`translate(0 24) scale(${1 + .12 * bell((time - .899) / .093)})`}>{seal}</g>}
      </g>
      {spin > 0 && spin < 1 && <g transform={`translate(${602 + 717 * spin} ${371 - 776 * spin * (1 - spin) + 91 * spin})
        rotate(${degrees(8 * spin)}) scale(${size} ${Math.cos(Math.PI * 2 * spin) * size})`}>{seal}</g>}
    </>
  );
}

const Heading = memo(function Heading({ content }: { content: Decree }) {
  const lines = [];
  let rest = content.body.replaceAll("'", "’");
  // Distribuisce le parole in modo uniforme anche nelle motivazioni più lunghe.
  for (let count = Math.ceil(rest.length / 51); count > 1; count--) {
    const target = Math.round(rest.length / count);
    const before = rest.lastIndexOf(" ", target);
    const after = rest.indexOf(" ", target);
    const split = after !== -1 && (before === -1 || after - target < target - before) ? after : before;
    if (split < 0) break;
    lines.push(rest.slice(0, split));
    rest = rest.slice(split + 1);
  }
  lines.push(rest);
  return (
    <>
      <text y="-102" fill="#162e3e" fontSize="61" fontWeight="700">{content.title}</text>
      <text fill="#2c3b42" fontSize={lines.some(line => line.length > 48) ? 22 : 24} fontFamily="Barlow, sans-serif" fontWeight="400">
        {lines.map((line, i) => <tspan key={i} x="0" y={-32 + (i - (lines.length - 1) / 2) * 26}>{line}</tspan>)}
      </text>
    </>
  );
});

function Price({ content, time, elapsed }: { content: Decree; time: number; elapsed: number }) {
  const { first, second } = penTip(time);
  const arrow = ease(.29, .64, elapsed);
  const longPrice = content.newPrice.length > 9;
  const reveal = ease(.42, .91, elapsed);
  const scale = .84 + .16 * reveal + .07 * bell((elapsed - .88) / .108);
  return (
    <>
      <text x="-124" y="93" fill="#424752" fontSize="42" textLength={content.oldPrice.length > 10 ? 196 : undefined}
        lengthAdjust="spacingAndGlyphs">{content.oldPrice}</text>
      {first > 0 && <path d={`M-222 110q${97 * first} ${-14 * first} ${194 * first} ${-32 * first}`}
        fill="none" stroke="#bd211d" strokeWidth="4.8" />}
      {second > 0 && <path d={`M-32 85l${-182 * second} ${27 * second}`} stroke="#cd3027" strokeWidth="2.5" />}
      {elapsed >= 0 && (
        <>
          <g transform={`translate(0 ${PAPER.stampY}) rotate(${PAPER.stampAngle})`} fill="#b5231e" mask="url(#ld-ink)">
            <g stroke="#b5231e" fill="none">
              <rect x="-116" y="-43" width="232" height="86" rx="8" strokeWidth="5" />
              <rect x="-108" y="-35" width="216" height="70" rx="3" strokeWidth="1.6" />
            </g>
            {[-91, 91].map(x => <path key={x} transform={`translate(${x} 0)`} d="M0 -9L3 -3L9 -3L4 2L6 8L0 5L-6 8L-4 2L-9 -3H-3Z" />)}
            <text y="-2" fontSize="65" fontWeight="700" textLength={content.increase.length > 4 ? 157 : undefined}
              lengthAdjust="spacingAndGlyphs">{content.increase}</text>
          </g>
          <path d="M-19 0H15M5 -10L17 0L5 10" stroke="#ac7738" strokeWidth="3" fill="none"
            opacity={arrow} transform={`translate(9 93) scale(${arrow} 1)`} />
          <text opacity={reveal} transform={`translate(${longPrice ? 154 : 143} ${93 + 15 * (1 - reveal)}) scale(${scale})`}
            fill="#0e4346" fontSize="53" fontWeight="700" textLength={longPrice ? 219 : undefined}
            lengthAdjust="spacingAndGlyphs">{content.newPrice}</text>
          <use href="#ld-glint" opacity={pulse(.76, .88, 1.07, 1.32, elapsed)}
            transform={`translate(${54 + 204 * ease(.69, 1.35, elapsed)} 77) scale(2)`} />
        </>
      )}
    </>
  );
}

export function Letter({ time, elapsed, force, content }: {
  time: number; elapsed: number; force: number; content: Decree;
}) {
  if (time < 1.045) return null;
  const lift = ease(1.41, 2.22, time);
  const scale = .79 + .21 * lift;
  const x = PAPER.x - 7 * Math.sin(lift * Math.PI) + oscillation(elapsed, 37, 8) * 7 * force;
  const y = mix(222, PAPER.y - 270, lift) + 270 * scale - 11 * bell((time - 2.095) / .11) - jump(elapsed, .255, 11 * force);
  const angle = mix(-3.72, PAPER.angle, lift) + 2.4 * Math.sin(lift * Math.PI) + oscillation(elapsed, 32, 8) * 1.4 * force;
  const fold = -Math.cos(Math.PI * phase(1.86, 2.48, time));
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      <defs>
        <g id="ld-paper">
          <image href="/assets/light-inflation/paper.webp" x="-333" y="-270" width="666" height="540" />
          <Heading content={content} />
        </g>
        <clipPath id="ld-top"><rect x="-333" y="-270" width="666" height="270" /></clipPath>
        <clipPath id="ld-bottom"><rect x="-333" y="-.25" width="666" height="270.25" /></clipPath>
        <mask id="ld-ink" maskUnits="userSpaceOnUse" x="-132" y="-58" width="264" height="116">
          <image href="/assets/light-inflation/ink.webp" x="-132" y="-58" width="264" height="116" />
        </mask>
      </defs>
      <rect x="-333" y="-270" width="666" height={270 + Math.max(0, fold) * 270} rx="3" fill="#c39d64" className="ld-shadow" />
      <use href="#ld-paper" clipPath={fold < 1 ? "url(#ld-top)" : undefined} />
      <g transform={`scale(1 ${fold})`}>
        {fold > 0 ? (
          <g clipPath="url(#ld-bottom)">
            {fold < 1 && <use href="#ld-paper" />}
            <Price content={content} time={time} elapsed={elapsed} />
          </g>
        ) : (
          <>
            <rect x="-333" width="666" height="270" fill="#fff3cf" />
            <rect x="-321" y="5" width="642" height="253" fill="none" stroke="#c49350" strokeWidth="1.5" />
          </>
        )}
      </g>
    </g>
  );
}
