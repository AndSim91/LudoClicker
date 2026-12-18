import { memo, type CSSProperties } from "react";
import { GreatOldOne, RlyehPaint, SunkenCity } from "./CthulhuArt";
import { ease, phase } from "../people/sceneMotion";
import { runes, gradient, diffuse, seq, sides } from "./pierDesign";
const { sin, cos, PI: pi } = Math;
type Scene = { prefix: string };
const Sky = memo(function Sky({ prefix }: Scene) {
  return (
    <>
      <RlyehPaint id={prefix + "-deep"} />
      <defs>
        {gradient(prefix + "-night", ["#030d1c", "#0c3446", "#135b65", "#478c83"])}
        {gradient(prefix + "-tide", ["#278784", "#165869", "#10384a", "#061828"])}
        {gradient(prefix + "-pier", ["#1a424c", "#153240", "#101f30", "#091827", "#040e1c"])}
        {gradient(prefix + "-rock", ["#285563", "#17303e", "#051326"])}
        {gradient(prefix + "-dusk", ["#00112500", "#0212246b", "#020e20c7"])}
        {diffuse(prefix + "-jade", "#79ffdf")}
        {diffuse(prefix + "-ray", "#b6ffde")}
        {diffuse(prefix + "-sun", "#ffcd73")}
        {diffuse(prefix + "-haze", "#0d7181")}
        {diffuse(prefix + "-murk", "#031026")}
        <radialGradient id={prefix + "-frame"} cx=".5" cy=".52" r=".59">
          <stop offset=".37" stopColor="#041328" stopOpacity="0" />
          <stop offset=".85" stopColor="#031122" stopOpacity=".4" />
          <stop offset="1" stopColor="#020b1a" stopOpacity=".9" />
        </radialGradient>
        <path id={prefix + "-glint"} fill="#ffffed" d="M0-18 Q1-1 13 0 Q1 1 0 18 Q-1 1-13 0 Q-1-1 0-18" />
        <pattern
          id={prefix + "-rain"}
          width="157"
          height="128"
          patternTransform="rotate(19)"
          patternUnits="userSpaceOnUse"
        >
          <path
            stroke="#bafbf2"
            strokeWidth="1.25"
            d="M16 11v17M39 54v5M133 26v14M106 80v9M66 4v7M138 98v18M90 41v23M19 97v15M53 112v3M5 80v2M88 96v5"
          />
        </pattern>
      </defs>
      <path fill={"url(#" + prefix + "-night)"} d="M-800 0H800V345H-800Z" />
      <ellipse cy="222" rx="480" ry="310" fill={"url(#" + prefix + "-jade)"} opacity=".48" />
      {seq(170, (i) => (
        <circle
          key={i}
          cx={((i * 139) % 1440) - 720}
          cy={(i * 31.7) % 258}
          r={i % 13 === 0 ? 1.9 : 0.92}
          opacity={0.2 + (0.65 * ((i * 23) % 71)) / 71}
          fill="#b5ecda"
        />
      ))}
      {sides.map((s) => (
        <g key={s} transform={"scale(" + s + " 1)"}>
          <path
            fill="#071729"
            opacity=".8"
            d="M32 0H770V234Q694 171 544 182L377 158L566 150Q520 114 402 128C339 95 282 135 205 113L311 97L176 77Q225 65 270 72Q296 46 356 59Q365 26 455 20L87 14Z"
          />
          <path
            fill="#082135"
            opacity=".6"
            d="M185 155Q256 145 294 152C369 122 389 158 461 145L554 196L526 216L257 167L115 180Z"
          />
          <path
            d="M528 147Q397 136 341 122L241 129M187 75L235 70M448 186L283 160L213 160M292 118L339 115"
            stroke="#92e2cc"
            strokeOpacity=".2"
            strokeWidth="1.4"
          />
          <path d="M8 173L274 306H377Z M-2 173L188 291H130Z M12 172L365 303H392Z" fill="#bfefff" opacity=".056" />
          <g fill="#114051" opacity=".85">
            {seq(16, (i) => {
              const x = 168 + i * 37,
                h = 10 + ((i * 43) % 61);
              return (
                <path
                  key={i}
                  transform={"translate(" + x + " 306) scale(" + (1 + (i % 3) * 0.15) + ")"}
                  d={"M-23 0V-" + h + "h10v-9h7l5-25 5 25h10v9h5V0Z"}
                />
              );
            })}
          </g>
        </g>
      ))}
      <g transform="translate(0 -57) scale(1.37 1.28)">
        <SunkenCity id={prefix + "-deep"} />
      </g>
      <ellipse cy="314" rx="470" ry="55" opacity=".6" fill={"url(#" + prefix + "-ray)"} />
      <ellipse cy="175" rx="245" ry="220" opacity=".76" fill={"url(#" + prefix + "-jade)"} />
      <circle cy="175" r="115" fill="#c6ffdd" />
      <circle cy="169" r="111" fill="#052135" />
      <circle cy="169" r="108" fill={"url(#" + prefix + "-haze)"} opacity=".6" />
      <g stroke="#c1fdea" strokeWidth="1.5" opacity=".65" transform="translate(0 175)">
        <path d="M0-97L84 48H-84ZM0 97L-84-48H84Z" opacity=".48" />
        <circle r="50" />
        <circle r="105" strokeDasharray="1 9" strokeWidth="4" />
        <circle r="123" stroke="#e9c997" strokeOpacity=".7" />
      </g>
      <image href="/assets/ordine-emblem.webp" x="-26" y="140" width="52" height="70" opacity=".9" />
    </>
  );
});
function Spire({ x, y, h, lean, i, prefix }: Scene & { x: number; y: number; h: number; lean: number; i: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ") rotate(" + lean + ") scale(" + h / 200 + ")"}>
      <path fill="#031626" d="M-41 0V-21H-29V-44L-21-46V-185L-11-180 1-200 9-188 20-196V-46L28-44V-21H41V0Z" />
      <path fill={"url(#" + prefix + "-rock)"} d="M-21-185L-11-180 1-200 9-188 0-169V-49L-21-46Z" />
      <path
        fill="#0c2531"
        stroke="#497b78"
        d="M-25-155L0-149 24-155V-139L0-131-25-139Z M-25-76L0-69 24-76V-62L0-53-25-62Z"
      />
      <path
        stroke="#66b6a4"
        strokeWidth="1.4"
        d="M-29-21V-44L-21-46V-62M-21-76V-139M-21-155V-185L-11-180 1-200M-41 0V-21H-29L0-18M-21-46L0-43"
      />
      <path d={runes[i % 6]} stroke="#89c5ac" strokeWidth="1.5" transform="translate(-10 -103) scale(.8 1.48)" />
    </g>
  );
}
const Ruins = memo(function Ruins({ prefix }: Scene) {
  return sides.map((s) => (
    <g transform={"scale(" + s + " 1)"} key={s}>
      <path
        d="M368 334L438 312 476 315 496 295H550L567 278 610 280 629 256 658 267 693 237 754 228V358Z"
        fill="#061a2b"
      />
      <Spire prefix={prefix} x={482} y={320} h={120} lean={-8} i={1 + s} />
      <Spire prefix={prefix} x={594} y={291} h={154} lean={9} i={2 + s} />
      <Spire prefix={prefix} x={697} y={272} h={235} lean={2} i={4 + s} />
      <path fill="#071b2b" stroke="#43686a" d="M436 335L579 305L604 294L654 298L680 279L722 269V348Z" />
    </g>
  ));
});

function Eclipse({ prefix, rise, glow }: Scene & { rise: number; glow: number }) {
  const size = 1.04 + 0.095 * rise;

  return (
    <>
      <g transform={"translate(0 175) rotate(" + rise * 32 + ")"} stroke="#efd796" fill="none" opacity=".8">
        <circle r="135" strokeDasharray="1 9.6" strokeWidth="5" />
        <circle r="146" strokeWidth="1.3" />
        <circle r="151" strokeWidth=".7" />
        {seq(12, (i) => (
          <path
            key={i}
            d={runes[i % 6]}
            strokeWidth="1.65"
            transform={"rotate(" + i * 30 + ") translate(0 -128) scale(.7)"}
          />
        ))}
      </g>
      <g opacity={rise * 0.8}>
        <ellipse cy="221" rx="340" ry="172" fill={"url(#" + prefix + "-murk)"} />
      </g>
      <g
        className="abyss-art"
        transform={"translate(0 " + (332 - 320 * rise) + ") scale(" + size + ")"}
        style={{ "--eye": ease(0.61, 0.91, rise) } as CSSProperties}
      >
        <GreatOldOne id={prefix + "-deep"} />
        {sides.map((s) => (
          <g key={s} transform={"translate(" + s * 34 + " 164)"} opacity={ease(0.68, 1, rise)}>
            <ellipse
              rx={52 + glow * 45}
              ry={23 + glow * 18}
              fill={"url(#" + prefix + "-sun)"}
              opacity={0.3 + glow * 0.68}
            />
            <use href={"#" + prefix + "-glint"} transform={"scale(" + glow * 0.72 + ")"} />
          </g>
        ))}
      </g>
    </>
  );
}
const Pier = memo(function Pier({ prefix }: Scene) {
  return (
    <>
      <path
        d="M-750 487L-437 411 -210 382H210L437 411 750 487V700H-750Z"
        fill={"url(#" + prefix + "-pier)"}
        stroke="#071829"
        strokeWidth="8"
      />
      <path d="M-750 484L-437 408 -210 379H210L437 408 750 484" stroke="#90d5bb" strokeWidth="2.4" />
      <path d="M-750 496L-437 418 -210 389H210L437 418 750 496" stroke="#a28553" strokeWidth="2.6" />
      <path d="M-655 488H655M-737 564H737M-384 422H384" stroke="#041320" strokeWidth="4" />
      <path d="M-655 491H655M-737 567H737M-384 425H384" stroke="#34616d" strokeWidth="1" opacity=".46" />
      {sides.map((s) => (
        <g key={s} transform={"scale(" + s + " 1)"}>
          <path
            d="M31 383L62 649M98 383L202 655M181 383L400 652M246 387L585 651M332 401L741 623M404 410L763 562M512 429L748 520"
            stroke="#061627"
            strokeWidth="4.3"
          />
          <path
            d="M33 383L64 649M100 383L204 655M183 383L402 652M248 387L587 651M334 401L743 623M406 410L765 562M514 429L750 520"
            stroke="#407b7b"
            strokeOpacity=".53"
            strokeWidth="1"
          />
        </g>
      ))}
      <ellipse cy="509" rx="720" ry="113" fill="none" stroke="#ccad6a" strokeOpacity=".48" strokeWidth="1.5" />
      <ellipse
        cy="509"
        rx="695"
        ry="106"
        fill="none"
        stroke="#e0b776"
        strokeOpacity=".36"
        strokeWidth="5"
        strokeDasharray="1 14"
      />
      {seq(95, (i) => (
        <path
          key={i}
          d={"M" + (((i * 157) % 1340) - 670) + " " + (477 + (137 * (i % 33)) / 32) + "h" + (4 + ((i * 17) % 36))}
          stroke="#7abbbc"
          opacity=".13"
        />
      ))}
      <ellipse cy="470" rx="235" ry="144" fill={"url(#" + prefix + "-jade)"} opacity=".15" />
      <path fill={"url(#" + prefix + "-dusk)"} d="M-760 468H760V650H-760Z" />
    </>
  );
});
function Water({ prefix, rise }: Scene & { rise: number }) {
  const wave = 1.8 * rise;
  return (
    <>
      <path
        d="M-800 310Q-605 295-347 315T-55 314T316 314T706 304L760 310V506H-800Z"
        fill={"url(#" + prefix + "-tide)"}
      />
      <ellipse cy="320" rx="415" ry="46" fill={"url(#" + prefix + "-jade)"} opacity=".39" />
      {seq(4, (j) => (
        <g
          key={j}
          opacity={0.76 - j * 0.09}
          className="pier-wave"
          style={{ animationDelay: -j * 0.63 + "s" }}
          transform={"translate(0 " + (326 + j * 22) + ")"}
        >
          <path
            stroke={j === 0 ? "#abffe0" : "#6dc8c2"}
            strokeWidth={1 + j * 0.42}
            fill={["#166571", "#124d61", "#113b50", "#08263a"][j]}
            d={
              "M-790 0" +
              seq(
                24,
                (i) => " q33 " + (7 + 3 * j) * sin(i * 1.86 + wave + j) + " 66 " + 3 * sin(i * 1.53 + wave + j),
              ).join("") +
              "V120H-790Z"
            }
          />
        </g>
      ))}
      <g transform={"translate(" + sin(wave) * 13 + " 0)"}>
        {seq(104, (i) => (
          <path
            key={i}
            stroke="#bafee7"
            strokeWidth={(i % 4) * 0.47 + 0.57}
            opacity={0.13 + (i % 7) * 0.048}
            d={"M" + (((i * 129) % 1450) - 725) + " " + (314 + ((i * 43) % 109)) + "l" + (6 + ((i * 7) % 42)) + " -1"}
          />
        ))}
      </g>
      {sides.map((s, ii) => (
        <g
          key={s}
          transform={
            "translate(0 " +
            (7 * sin(wave + ii * 2) + 377) +
            ") scale(" +
            s +
            " " +
            (0.58 + 0.23 * rise + 0.09 * cos(wave + ii)) +
            ")"
          }
        >
          <path d="M0-15Q137 21 256-50C396-138 465-70 554-65Q648-65 747-140V83L195 13Z" fill="#114051" />
          <path d="M0-15Q137 21 256-50C396-138 465-70 554-65Q648-65 747-140" stroke="#6bceb6" strokeWidth="4" />
          <path
            fill="#aae3cf"
            d="M158-9Q212-24 261-56Q289-85 326-79C348-108 403-97 418-79Q377-97 352-72L370-72Q334-55 277-51L299-65Q193-9 158-9ZM566-62Q630-72 690-112L667-85L691-95Q623-52 566-62Z"
            opacity=".83"
          />
          <path d="M276-23Q463-121 605-30M144 3Q221-5 320-51M469-11Q624-9 697-61" stroke="#63c7c9" strokeWidth="2" />
        </g>
      ))}
      <ellipse cy="405" rx="669" ry="87" fill={"url(#" + prefix + "-murk)"} opacity=".6" />
    </>
  );
}
const Ember = memo(function Ember() {
  return (
    <g>
      {seq(82, (i) => (
        <circle
          key={i}
          cx={((i * 433) % 1420) - 710}
          cy={228 + ((i * 61) % 197)}
          r={(i % 5) * 0.38 + 0.65}
          fill={i % 3 ? "#cbfff0" : "#f0cb8c"}
          opacity={0.14 + (i % 6) * 0.1}
        />
      ))}
    </g>
  );
});
export const PierScene = memo(function PierScene({ prefix, age }: Scene & { age: number }) {
  const u = ease(0.25, 2.1, age),
    rise = u * (1 + 0.046 * sin(pi * u)),
    glow = sin(pi * phase(1.31, 2.58, age));
  const storm = sin(pi * phase(0.36, 0.88, age)) + 0.75 * sin(pi * phase(1.28, 1.74, age));
  const splash = sin(pi * phase(0.44, 2.46, age));
  return (
    <>
      <Sky prefix={prefix} />
      <g opacity={0.94 * storm}>
        <path
          d="M-306-7L-367 87-342 77-408 177-382 163-462 286M-367 87-405 112-421 137M434-9 373 65 391 61 316 147 339 139 283 228M339 139 370 156 415 204"
          stroke="#dcffe4"
          strokeWidth="2.9"
          style={{ filter: "drop-shadow(0 0 8px #9ff)" }}
        />
        <ellipse rx="720" ry="380" fill={"url(#" + prefix + "-ray)"} opacity=".58" />
      </g>
      <Eclipse prefix={prefix} rise={rise} glow={glow} />
      <g transform={"translate(0 175) scale(" + (1 + 0.88 * ease(1.3, 2.55, age)) + ")"} opacity={glow * 0.68}>
        <circle r="149" stroke="#ffecb9" strokeWidth="1.25" />
        <circle r="152" stroke="#bffff9" opacity=".5" strokeWidth="3" />
      </g>
      <Ruins prefix={prefix} />
      <Water prefix={prefix} rise={rise} />
      {splash > 0 &&
        sides.map((s) => (
          <g key={s} transform={"translate(0 318) scale(" + s + " 1)"} opacity={splash}>
            {seq(45, (i) => {
              const v = phase(0.4 + (i % 6) * 0.08, 1.88 + (i % 6) * 0.12, age);
              return (
                <ellipse
                  key={i}
                  cx={55 + ((i * 229) % 236) + 114 * v}
                  cy={-(20 + ((i * 137) % 107)) * sin(v * pi)}
                  rx={0.69 + (i % 5) * 0.65}
                  ry={2 + (i % 4)}
                  fill="#b9fff0"
                  opacity={sin(pi * v)}
                />
              );
            })}
            <path
              d="M112 0Q176-10 255-67L231-40 306-67Q229-21 313-33L239-8 383-14 208 15Z"
              fill="#aeffdf"
              opacity=".61"
              transform={"scale(1 " + splash + ")"}
            />
          </g>
        ))}
      <g opacity={0.115 + 0.28 * rise} className="pier-rain">
        <path fill={"url(#" + prefix + "-rain)"} d="M-860-284H960V456H-860Z" />
      </g>
      <path d="M-730 202H730V529H-730Z" fill={"url(#" + prefix + "-dusk)"} opacity=".56" />
      <Pier prefix={prefix} />
      <rect x="-728" width="1456" height="622" fill={"url(#" + prefix + "-frame)"} />
      <g className="pier-embers">
        <Ember />
      </g>
      <g transform="translate(0 462)" opacity=".68">
        <ellipse rx="48" ry="14" stroke="#e0b56d" />
        <image href="/assets/orders/onde.webp" width="52" height="30" x="-26" y="-15" preserveAspectRatio="none" />
      </g>
    </>
  );
});
