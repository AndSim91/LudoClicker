import { memo } from "react";
import { cacheVector, vectorWithDefs } from "../staticSvgCache";

const facades = vectorWithDefs("bg-left", "bg-right", "bg-shutter", "bg-bricks", "bg-amber");

const windows = [
  [48, 6, 0.86],
  [53, 81, 0.81],
  [52, 149, 0.89],
  [86, 69, 0.45],
  [88, 113, 0.42],
  [89, 147, 0.42],
  [108, 82, 0.29],
];

// Tutto il vicolo resta uguale quando si aggiorna la partita.
function Plant({ x, y, size, pot }: { x: number; y: number; size: number; pot?: boolean }) {
  const leaves = ["#124446", "#175650", "#31805e", "#608453", "#61985a"];
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {pot && (
        <>
          <path d="M-21 0H20L14 29H-14Z" fill="#9b4230" />
          <rect x="-24" y="-4" width="48" height="9" rx="2" fill="#d7793d" />
          <path d="M-14 16H13" stroke="#ea9551" strokeWidth="3" />
        </>
      )}
      {Array.from({ length: 36 }, (_, i) => {
        const a = ((i * 2.39 + x) % 3.8) - 0.35,
          k = 13 + ((i * 19 + 5 * y) % 37);
        return (
          <g
            key={i}
            transform={`translate(${k * Math.cos(a)} ${-k * Math.sin(a)}) rotate(${90 - (a * 180) / Math.PI})`}
          >
            <path d="M0 10Q-13 2 0 -19Q12 -1 0 10Z" fill={leaves[i % 5]} />
            <path d="M0 7V-10" stroke="#d3c86b" strokeWidth=".73" />
            {i % 4 === 0 && (
              <>
                <circle cy="1" r="6" fill={["#f56545", "#fcba69", "#e95162"][i % 3]} />
                <circle cx="-1" cy="1" r="2" fill="#ffe8ab" />
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}

function Paving() {
  const stones = [];
  for (let j = 0; j < 13; j++) {
    const y = 217 + 0.66 * j * j,
      r = 0.66 * (j + j + 1),
      w = 17 + j * 4.3;
    for (let i = 0; i * w < 386; i++) {
      const x = -26 + (i + (j % 2) * 0.5) * w;
      const colors =
        Math.abs(x - 156) < w * 0.85 && (i + j) % 3
          ? ["#ffc36f", "#de8652", "#fcb165"]
          : ["#96505a", "#5c354b", "#713649", "#48243c"];
      const skew = ((x - 151) * r) / (y - 175);
      stones.push(
        <path
          key={j + ":" + i}
          d={`M${x} ${y}h${w - 2}l${skew} ${r - 1}h-${w - 2}Z`}
          fill={colors[(i + 3 * j) % colors.length]}
          opacity={0.4 + 0.12 * ((i * j + i) % 4)}
        />,
      );
      if ((i + j) % 2)
        stones.push(
          <path
            key={"rim" + j + ":" + i}
            d={`M${x + 2} ${y + 1}h${w * 0.61}`}
            stroke="#ffc885"
            strokeWidth=".95"
            opacity=".54"
          />,
        );
    }
  }
  return <g ref={cacheVector} strokeLinecap="round" strokeLinejoin="round">{stones}</g>;
}

function Laundry({
  x,
  y,
  endX,
  endY,
  count,
}: {
  x: number;
  y: number;
  endX: number;
  endY: number;
  count: number;
}) {
  return (
    <g>
      <path
        d={`M${x} ${y}Q${(x + endX) / 2} ${(y + endY) / 2 + 35.5} ${endX} ${endY}`}
        stroke="#281d30"
        strokeWidth="1.9"
        fill="none"
      />
      {Array.from({ length: count }, (_, i) => {
        if (i === 3 || i === 7) return null;
        const u = 0.08 + (i * 0.85) / count;
        return (
          <g key={i} transform={`translate(${x + (endX - x) * u} ${y + (endY - y) * u + 71 * u * (1 - u)})`}>
            <g data-laundry={i + y}>
              <path
                d={i % 3 === 0 ? "M-6 0L-14 6L-10 10L-7 9V21H7V8L11 10L14 5L7 0Z" : "M-7 0H7V15L-7 18Z"}
                fill={["#fff0bb", "#448e99", "#ff8962", "#e4eee0", "#ffe7cd"][i % 5]}
                stroke="#884954"
                strokeWidth=".7"
              />
              <path d="M-5 -2V2M5 -2V2" stroke="#683341" strokeWidth="1.6" />
            </g>
          </g>
        );
      })}
    </g>
  );
}

export const Caruggio = memo(function Caruggio() {
  return (
    <>
      <defs>
        <linearGradient id="bg-sky" x2="0" y2="1">
          <stop stopColor="#464b88" />
          <stop offset=".37" stopColor="#ed8785" />
          <stop offset=".75" stopColor="#ffc16b" />
          <stop offset="1" stopColor="#fff5a2" />
        </linearGradient>
        <linearGradient id="bg-left">
          <stop stopColor="#231c37" />
          <stop offset=".6" stopColor="#954750" />
          <stop offset="1" stopColor="#ffac59" />
        </linearGradient>
        <linearGradient id="bg-right">
          <stop stopColor="#f8a464" />
          <stop offset=".45" stopColor="#b9534a" />
          <stop offset="1" stopColor="#4f2336" />
        </linearGradient>
        <linearGradient id="bg-street" x2=".25" y2="1">
          <stop stopColor="#f5af64" />
          <stop offset=".28" stopColor="#bf6b56" />
          <stop offset=".61" stopColor="#84445b" />
          <stop offset="1" stopColor="#211f3c" />
        </linearGradient>
        <linearGradient id="bg-teal">
          <stop stopColor="#0b1c2a" />
          <stop offset=".21" stopColor="#246275" />
          <stop offset=".58" stopColor="#114055" />
          <stop offset="1" stopColor="#061222" />
        </linearGradient>
        <linearGradient id="bg-panel" x2="0" y2="1">
          <stop stopColor="#246175" />
          <stop offset=".53" stopColor="#11364a" />
          <stop offset="1" stopColor="#08172a" />
        </linearGradient>
        <linearGradient id="bg-gold" x2="1" y2=".35">
          <stop stopColor="#713319" />
          <stop offset=".17" stopColor="#c57833" />
          <stop offset=".32" stopColor="#ffc966" />
          <stop offset=".46" stopColor="#fff0ae" />
          <stop offset=".59" stopColor="#d98f3b" />
          <stop offset=".83" stopColor="#ffa642" />
          <stop offset="1" stopColor="#79381c" />
        </linearGradient>
        <linearGradient id="bg-metal" x2="1" y2=".25">
          <stop stopColor="#4d5465" />
          <stop offset=".18" stopColor="#b0d1db" />
          <stop offset=".38" stopColor="#fff3cd" />
          <stop offset=".67" stopColor="#7c8f9a" />
          <stop offset=".85" stopColor="#d5efeb" />
          <stop offset="1" stopColor="#565365" />
        </linearGradient>
        <linearGradient id="bg-wood" x2=".1" y2="1">
          <stop stopColor="#5a2b27" />
          <stop offset=".22" stopColor="#d68439" />
          <stop offset=".27" stopColor="#92452a" />
          <stop offset=".81" stopColor="#643026" />
          <stop offset="1" stopColor="#361725" />
        </linearGradient>
        <linearGradient id="bg-silk" x2=".86" y2=".4">
          <stop stopColor="#0d1932" />
          <stop offset=".28" stopColor="#294671" />
          <stop offset=".52" stopColor="#203a5b" />
          <stop offset=".82" stopColor="#10213a" />
          <stop offset="1" stopColor="#3d5167" />
        </linearGradient>
        <linearGradient id="bg-suncone" x2="0" y2="1">
          <stop stopColor="#ffdd80" stopOpacity=".58" />
          <stop offset=".69" stopColor="#ffa435" stopOpacity=".11" />
          <stop offset="1" stopColor="#ffba40" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="bg-amber">
          <stop stopColor="#fff9ba" />
          <stop offset=".21" stopColor="#ffdc70" stopOpacity=".81" />
          <stop offset=".5" stopColor="#ff8f2f" stopOpacity=".35" />
          <stop offset="1" stopColor="#ff6c18" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bg-blue">
          <stop stopColor="#c5ffff" />
          <stop offset=".22" stopColor="#50f8ec" stopOpacity=".71" />
          <stop offset="1" stopColor="#12a8ef" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bg-warm">
          <stop stopColor="#d78646" />
          <stop offset=".41" stopColor="#7d4032" />
          <stop offset="1" stopColor="#291a29" />
        </radialGradient>
        <radialGradient id="bg-edges" r=".7">
          <stop offset=".58" stopColor="#030e25" stopOpacity="0" />
          <stop offset=".86" stopColor="#020822" stopOpacity=".26" />
          <stop offset="1" stopColor="#030c27" stopOpacity=".54" />
        </radialGradient>
        <pattern id="bg-bricks" patternUnits="userSpaceOnUse" width="109" height="42">
          <path
            d="M0 1H109M0 22H109M41 1V22M96 1V22M18 22V42M70 22V42"
            stroke="#1b1024"
            fill="none"
            strokeWidth="2.7"
            opacity=".8"
          />
          <path d="M3 4H36M47 4H87M24 25H63M78 25H101" stroke="#ffab61" strokeWidth="1.4" opacity=".39" />
          <path d="M42 3H95V20H42ZM18 24H69V40H18Z" fill="#331329" opacity=".21" />
        </pattern>
        <g id="bg-crest">
          <image href="/assets/orders/onde.webp" x="-14" y="-20" width="28" height="40" />
        </g>
        <path id="bg-star" d="M0 -14Q1 -2 12 0Q1 1 0 14Q-1 1 -12 0Q-1 -1 0 -14" fill="#fffada" />
        <g id="bg-shutter">
          <path d="M-23 -2H23V43H-23Z" fill="#1e1f36" />
          <rect x="-10" width="20" height="42" fill="#fa9a44" />
          <path d="M-8 39V4H8V39Z" fill="#ffdb78" />
          <path d="M0 1V42M-10 18H10" stroke="#763236" strokeWidth="2.5" />
          <path d="M-24 0H-11V41H-24ZM11 0H24V41H11Z" fill="#07505a" stroke="#062436" strokeWidth="2.6" />
          <path
            d="M-21 6h7M-21 12h7M-21 18h7M-21 24h7M-21 30h7M-21 36h7M14 6h7M14 12h7M14 18h7M14 24h7M14 30h7M14 36h7"
            stroke="#337578"
            strokeWidth="2.7"
          />
          <path d="M-27 43H27V47H-27Z" fill="#5d2d3b" />
          <path d="M-26 43H27" stroke="#ffb174" strokeWidth="2" />
        </g>
        <g id="bg-lantern">
          <path d="M0 -28V-19M-18 -9L-4 -21H4L18 -9Z" stroke="#101c2a" strokeWidth="4" fill="url(#bg-teal)" />
          <path d="M-14 -7H14L10 22H-10Z" fill="#ffc34c" stroke="#351c23" strokeWidth="3" />
          <path d="M-6 -5H8L5 19H-3Z" fill="#fffbc4" />
          <path d="M-7 -7L-5 23M7 -7L5 23M-12 23H12L4 28H-5Z" stroke="#381e28" strokeWidth="2.5" />
          <circle cy="8" r="63" fill="url(#bg-amber)" opacity=".74" />
        </g>
        <g id="bg-packet">
          <path d="M-34 -26L-25 -37H31L37 -25V5H-33Z" fill="#975133" stroke="#502930" strokeWidth="2.4" />
          <path d="M-33 -25H28V4H-33Z" fill="#d68547" />
          <path d="M-33 -26L-25 -37H31L28 -26Z" fill="#ffc476" />
          <path d="M-9 -36H5L2 -26V4H-13V-26Z" fill="#ffe4a3" />
          <path d="M-33 -23H27" stroke="#773424" strokeWidth="1.5" />
          <rect x="6" y="-17" width="16" height="12" rx="1" fill="#faf2d5" />
          <path d="M9 -14H19M9 -10H16" stroke="#496573" strokeWidth="1.7" />
          <path
            d="M-27 -3V-11M-22 -3V-11M-29 -9L-27 -12L-25 -9M-24 -9L-22 -12L-20 -9"
            stroke="#603332"
            fill="none"
            strokeWidth="1.5"
          />
        </g>
      </defs>
      <path d="M-200 0H1400V316H-200Z" fill="#101825" />
      <rect width="301" height="231" fill="url(#bg-sky)" />
      <circle cx="163" cy="158" r="86" fill="url(#bg-amber)" />
      <circle cx="163" cy="161" r="28" fill="#fff6ad" />
      <path
        d="M58 90L142 84L179 87L98 91M145 124L201 117L236 121L194 124M104 146L128 143L185 146"
        fill="#ffdeac"
        opacity=".74"
      />
      <path
        d="M53 198L85 167L115 180L135 175L152 185L166 188L191 174L208 175L235 153L281 191V217H53Z"
        fill="#b85b5c"
      />
      <g id="bg-port" fill="#61374d">
        <path d="M81 201L94 185H117V192H128V181H133V197H150V192H171V201H195V176H215V210H81Z" />
        <g transform="translate(45 51) scale(.77 .75)">
          <path
            d="M128 193L132 166H130V162H132L134 145H132V142H135V136H142V142H145V145H143L145 162H147V166H145L148 193Z"
            fill="#423050"
          />
          <path d="M134 148H137V162H134ZM132 167H137V190H130Z" fill="#fdba74" />
          <path d="M135 139H142M101 192H106M157 197H162M180 203H187" stroke="#fff9b8" strokeWidth="3" />
          <circle id="bg-beacon" cx="139" cy="139" r="15" fill="url(#bg-amber)" />
        </g>
        <path d="M41 207H251V230H41Z" fill="#487388" />
        <path d="M156 209H178M149 213H170M163 216H174" stroke="#ffce87" strokeWidth="2.7" />
        <g id="bg-boat">
          <path d="M-11 0H10L6 3H-7Z" fill="#241733" />
          <path d="M-8 -2H1V-16Z" fill="#fff2b6" />
        </g>
      </g>
      <path d="M0 215H306V316H0Z" fill="url(#bg-street)" />
      <Paving />
      <g ref={facades} strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 0H97V43L115 55V117L125 123V218L88 234L0 288Z" fill="url(#bg-left)" />
        <path d="M197 85L216 66V0H306V278L185 219V152L197 144Z" fill="url(#bg-right)" />
        <path d="M68 0L90 10V222L68 245ZM224 45L249 27V241L224 227Z" fill="#e69c5d" opacity=".66" />
        {[1, -1].map((side) =>
          windows.map(([x, y, s]) => (
            <g
              key={side + ":" + y}
              transform={`translate(${side === 1 ? x : 306 - x} ${side === 1 ? y : y + 8}) scale(${side * s} ${s}) skewY(17)`}
            >
              <use href="#bg-shutter" />
              {y > 107 && x < 70 && <rect x="-10" y="1" width="20" height="41" fill="#172337" />}
            </g>
          )),
        )}
        <path d="M84 213V156Q156 80 226 153V221H192V179Q157 124 120 179V222Z" fill="#7c4052" />
        <path d="M97 216V166Q158 93 210 166V222H190V180Q156 128 121 180V220Z" fill="#4a3348" />
        <path
          d="M109 218V172Q157 112 202 171V222"
          stroke="#e28c65"
          strokeWidth="9"
          strokeDasharray="14 5"
          fill="none"
        />
        <path d="M0 0H45V223L0 268ZM0 211V128L46 141V230ZM248 0H310V273L248 242Z" fill="#302239" />
        <path d="M0 0H40V219L0 244ZM255 0H309V260L255 238Z" fill="url(#bg-bricks)" />
        <path d="M42 0V231M251 0V241M101 0V135" fill="none" stroke="#3b2637" strokeWidth="7" />
        <path d="M45 0V230M248 0V240M104 0V138" fill="none" stroke="#ee9c62" strokeWidth="1.7" />
        <path
          d="M-172 292L78 230L107 221L71 244L-7 316H-172ZM204 218L401 301L392 319H290Z"
          fill="#192034"
          opacity=".71"
        />
        <circle cx="158" cy="189" r="52" fill="url(#bg-amber)" opacity=".37" />
        <path d="M119 216V178Q151 122 191 179V216" stroke="#fcaa67" strokeWidth="2.7" fill="none" />
      </g>
      <g id="bg-birds" stroke="#5d3551" strokeWidth="2.3" fill="none">
        <path d="M0 0q5 -3 9 2q2 -7 8 -6M21 -11q3 -2 6 1q2 -4 5 -4" />
      </g>
      <Laundry x={26} y={9} endX={264} endY={49} count={9} />
      <Laundry x={60} y={77} endX={242} endY={57} count={6} />
      <path d="M-191 -3H-2L7 68V272L-192 324Z" fill="url(#bg-teal)" />
      <path d="M-181 285V22H-25V269Z" fill="#141d31" stroke="#93634c" strokeWidth="7" />
      <use href="#bg-shutter" transform="translate(-91 54) scale(2.4 3.6)" />
      <path d="M-6 28H44V60H27M-1 34Q4 54 38 53M52 56H24" stroke="#132238" strokeWidth="5" fill="none" />
      <use href="#bg-lantern" transform="translate(40 79) scale(1.19)" />

      <g ref={cacheVector} strokeLinecap="round" strokeLinejoin="round">
        <Plant x={7} y={149} size={0.85} pot />
        <Plant x={278} y={265} size={1} pot />
        <Plant x={0} y={-1} size={0.87} />
      </g>
      <Plant x={1190} y={0} size={1} />
      <path d="M0 249L70 258L60 315H-2Z" fill="#4f2931" />
      <path d="M5 258L63 267L56 308H5Z" fill="url(#bg-wood)" />
      <path d="M3 269L62 279M4 300L57 307" stroke="#4e2631" strokeWidth="5" />
      <g id="bg-cat" transform="translate(39 245)">
        <path id="bg-tail" d="M12 -1Q45 -10 43 26Q42 44 51 35" fill="none" stroke="#0a1422" strokeWidth="8" />
        <path
          d="M-17 1Q-28 -27 -14 -40L-18 -56L-5 -48L9 -49L18 -58L16 -39Q19 -29 14 -25Q34 7 11 8H-16Z"
          fill="#0b1528"
          stroke="#c47248"
          strokeWidth="1.6"
        />
        <path d="M-6 -24L3 -13L9 -23M-14 3H-8M0 4H6" fill="#e8ceac" stroke="#e8ceac" strokeWidth="2" />
        <g id="bg-eyes">
          <ellipse cx="-8" cy="-35" rx="2.2" ry="3" fill="#ffdc70" />
          <ellipse cx="8" cy="-35" rx="2.2" ry="3" fill="#ffdc70" />
        </g>
      </g>
      <g id="bg-signpost">
        <path
          d="M294 6H187L175 13L193 17M293 42Q286 22 266 17Q243 10 238 26Q233 38 249 31"
          fill="none"
          stroke="#061929"
          strokeWidth="6"
        />
        <g id="bg-swing">
          <path d="M206 7V39M244 7V39" stroke="#181a27" strokeWidth="4" />
          <circle cx="225" cy="64" r="43" fill="#061829" stroke="#5d2a24" strokeWidth="4" />
          <circle cx="225" cy="64" r="40" fill="url(#bg-panel)" stroke="url(#bg-gold)" strokeWidth="5" />
          <circle cx="225" cy="64" r="34" fill="none" stroke="#c69051" strokeWidth="1.4" />
          <use href="#bg-crest" transform="translate(225 61) scale(1.28)" />
          <path d="M202 81Q221 91 248 81Q218 100 202 81Z" fill="#ffb04e" />
        </g>
      </g>
    </>
  );
});
