import type { GadgetProductId } from "../../../game/types";
import { SportLight } from "../AthleteLights";

// In vetrina e sui terminali la stessa miniatura è riutilizzata con <use>.
// Sul banco le singole parti restano mobili sotto le mani dell'addetto.
export function ProductSymbols({ catalog }: { catalog: readonly GadgetProductId[] }) {
  return (
    <defs>
      <g id="bg-tag">
        <path d="M-19 -9H19V3H-19Z" fill="#efb25f" stroke="#613530" strokeWidth="2" />
        <path d="M-11 -3H-3M1 -3H11" stroke="#69453e" strokeWidth="2.4" />
      </g>

      <g id="bg-decal">
        <path d="M-12 14Q-19 9 -10 1L-4 -16Q0 -24 4 -16L10 1Q19 9 12 14Q0 22 -12 14Z" fill="#fff5c9" />
        <use href="#bg-crest" transform="translate(0 -1) scale(.8)" filter="brightness(.13)" />
      </g>

      <path
        id="bg-shirt"
        d="M-15 -41Q-2 -34 15 -41L35 -33L49 -10L33 -1L28 -10L30 41Q0 45 -30 41L-28 -10L-33 -1L-49 -10L-35 -33Z"
        fill="url(#bg-silk)"
        stroke="#0b1528"
        strokeWidth="3.7"
      />

      {catalog.map((id) => (
        <g key={id} id={"bg-" + id}>
          <Product id={id} />
        </g>
      ))}
    </defs>
  );
}

export function Product({ id, live = false }: { id: GadgetProductId; live?: boolean }) {
  switch (id) {
    case "keychain":
      return (
        <>
          <g className="ring" strokeWidth="6" fill="none">
            <circle cy="-29" r="13" stroke="#081427" strokeWidth="9" />
            <circle cy="-29" r="13" stroke="url(#bg-metal)" />
            <path d="M-2 -15L-2 -8M2 -15V-9" stroke="#c6c2ab" />
          </g>
          <path
            d="M-24 -5L0 -12L24 -5V19Q22 33 0 46Q-22 33 -24 19Z"
            fill="#112444"
            stroke="#0c1a2c"
            strokeWidth="7"
          />
          <path
            d="M-24 -5L0 -12L24 -5V19Q22 33 0 46Q-22 33 -24 19Z"
            fill="url(#bg-silk)"
            stroke="url(#bg-metal)"
            strokeWidth="4"
          />
          <g className="print">
            <use href="#bg-crest" transform="translate(0 13) scale(1.02)" />
          </g>
        </>
      );
    case "sticker-set":
      return (
        <>
          <rect
            x="-38"
            y="-38"
            width="76"
            height="76"
            rx="8"
            fill="url(#bg-silk)"
            stroke="#d4d7bb"
            strokeWidth="3"
          />
          <g transform="translate(0 -15)" className="print">
            <use href="#bg-decal" />
          </g>
          <use href="#bg-decal" transform="translate(-23 -13) scale(.63)" />
          <use href="#bg-decal" transform="translate(23 -13) scale(.63)" />
          <use href="#bg-decal" transform="translate(-22 17) scale(.71)" />
          <use href="#bg-decal" transform="translate(0 18) scale(.7)" />
          <use href="#bg-decal" transform="translate(22 17) scale(.71)" />
          <path d="M-35 -32L-27 -34M30 33L33 23" stroke="#ffe0a2" strokeWidth="2" fill="none" />
        </>
      );
    case "wristband":
      return (
        <>
          <path
            d="M-33 -25Q-31 -39 0 -39Q31 -37 33 -26L32 27Q17 41 -10 37Q-32 36 -33 29Z"
            fill="url(#bg-silk)"
            stroke="#0d1a2e"
            strokeWidth="4"
          />
          <ellipse rx="32" ry="10" cy="-27" fill="#050e22" stroke="#55738a" strokeWidth="4" />
          <path
            d="M-26 -13V24M-19 -10V28M-12 -9V29M-5 -7V30M2 -7V30M9 -8V30M16 -10V28M23 -12V26M29 -13V24"
            stroke="#536379"
            strokeWidth="2.3"
            opacity=".75"
          />
          <path d="M-32 21Q-4 36 32 22" fill="none" stroke="#4995a1" strokeWidth="3" />
          <g className="print">
            <rect
              x="-17"
              y="-11"
              width="34"
              height="36"
              rx="6"
              fill="#101d32"
              stroke="#879aab"
              strokeWidth="1.7"
            />
            <use href="#bg-crest" transform="translate(0 5) scale(.73)" />
          </g>
        </>
      );
    case "mug":
      return (
        <>
          <path d="M23 -18C64 -27 52 23 25 21" stroke="#0c192a" strokeWidth="14" fill="none" />
          <path d="M24 -20C64 -29 52 21 25 19" stroke="#436483" strokeWidth="4" fill="none" />
          <path
            d="M-37 -29H25V27Q25 37 -6 37Q-37 37 -37 27Z"
            fill="url(#bg-silk)"
            stroke="#0c1a2b"
            strokeWidth="3.5"
          />
          <path d="M-32 -19V19M-29 27L-20 30" stroke="#47758b" strokeWidth="3" fill="none" />
          <ellipse cx="-6" cy="-29" rx="31" ry="6" fill="#090f22" stroke="url(#bg-metal)" strokeWidth="3.3" />
          <g className="print">
            <use href="#bg-crest" transform="translate(-6 3) scale(1.12)" />
          </g>
        </>
      );
    case "tshirt":
      return (
        <>
          <use href="#bg-shirt" />
          <path d="M-15 -40Q0 -16 15 -40" stroke="#677e97" strokeWidth="3" fill="#081329" />
          <path
            d="M-25 34Q0 38 25 34M-45 -15L-34 -8M45 -15L34 -8"
            fill="none"
            stroke="#56677a"
            strokeWidth="2.7"
          />
          <g className="print">
            <use href="#bg-crest" transform="translate(0 -2) scale(1.07)" />
          </g>
        </>
      );
    case "cap":
      return (
        <>
          <path
            d="M-41 13Q-40 -28 -8 -29Q24 -32 30 10L45 18Q57 28 20 24L-40 18Z"
            fill="url(#bg-silk)"
            stroke="#0c1a2d"
            strokeWidth="4"
          />
          <path d="M-35 8Q-28 -25 -7 -28Q-20 -6 -15 7" fill="none" stroke="#708696" strokeWidth="1.7" />
          <circle cx="-8" cy="-29" r="4" fill="#132436" />
          <g className="print">
            <use href="#bg-crest" transform="translate(6 -7) scale(.79)" />
          </g>
          <g className="visor">
            <path d="M-16 10L28 9L46 17Q54 30 21 26Z" fill="#264668" stroke="#0c1a2d" strokeWidth="3" />
            <path d="M30 22H44" stroke="#85a6a8" strokeWidth="2" />
          </g>
        </>
      );
    case "underwear":
      return (
        <>
          <path
            d="M-38 -32L-42 30L-7 32L0 14L7 32L42 30L38 -32Z"
            fill="url(#bg-silk)"
            stroke="#081827"
            strokeWidth="3"
          />
          <path
            d="M-18 -14Q-15 9 -4 12M18 -14Q15 9 4 12M-39 24L-12 26M11 26L39 24"
            fill="none"
            stroke="#64788a"
            strokeWidth="2.3"
          />
          <g className="band">
            <path d="M-39 -33H39V-16H-39Z" fill="#0b172a" stroke="#ebac66" strokeWidth="2" />
            <path d="M-31 -24H-14M14 -24H31" stroke="#73a8b7" strokeWidth="3" />
          </g>
          <g className="print">
            <use href="#bg-crest" transform="translate(22 3) scale(.72)" />
          </g>
        </>
      );
    case "sports-tshirt":
      return (
        <>
          <use href="#bg-shirt" />
          <path d="M-15 -41Q0 -24 15 -41" stroke="#bce6f6" strokeWidth="3" fill="#061527" />
          <path d="M-26 10L-19 39H-29ZM26 10L19 39H29Z" fill="#29a9bb" />
          <path
            className="seams"
            d="M-15 -41Q-35 -25 -21 38M15 -41Q35 -25 21 38"
            stroke="#8bd8de"
            strokeWidth="2.8"
            fill="none"
          />
          <g className="print">
            <use href="#bg-crest" transform="translate(0 -2) scale(1.08)" />
          </g>
        </>
      );
    case "hoodie":
      return (
        <>
          <path
            d="M-24 -32Q-33 -53 0 -53Q32 -53 24 -32L37 -24L45 33L32 39L25 14V45Q0 51 -25 45V14L-32 39L-45 33L-37 -24Z"
            fill="url(#bg-silk)"
            stroke="#0a1525"
            strokeWidth="3.5"
          />
          <path
            d="M-22 -35Q-20 -54 0 -49Q21 -51 22 -35L0 -25Z"
            fill="#071325"
            stroke="#446282"
            strokeWidth="2"
          />
          <path
            d="M-11 13L-22 28V34H22V28L11 13ZM-23 39H23M-40 26L-32 29M40 26L32 29"
            fill="#1c2a43"
            stroke="#4a627c"
            strokeWidth="2.1"
          />
          <g className="print">
            <use href="#bg-crest" transform="translate(0 -5) scale(.82)" />
          </g>
          <path
            className="laces"
            d="M-4 -24L-15 -8M4 -24L15 -8"
            stroke="#dcaa67"
            strokeWidth="2.2"
            fill="none"
          />
        </>
      );
    case "custom-hilt":
      return (
        <>
          <g transform="translate(16 0) scale(5.85)">
            <SportLight kind="long" x={0} y={0} angle={90} color="#ff9617" held={false} off={!live} />
          </g>
          <path d="M-40 -11H33V11H-40Z" fill="#151d2b" />
          <path d="M-40 -8H33M-41 9H34" stroke="#525469" strokeWidth="2.5" />
          <path
            d="M-38 -11V11M-33 -11V11M18 -11V11M25 -12V12M31 -12V12"
            stroke="url(#bg-gold)"
            strokeWidth="3"
          />
          <path d="M-31 -4L-4 -2M-31 4L-4 2" stroke="#b69d7c" strokeWidth="1.2" />
          <g className="print">
            <use href="#bg-crest" transform="translate(0 0) rotate(-90) scale(.63 .91)" />
          </g>
          <circle className="switch" cx="21" r="3" fill="#ff9546" />
        </>
      );
  }
}
