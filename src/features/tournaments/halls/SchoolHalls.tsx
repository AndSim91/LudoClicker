import { cacheVector } from "../../people/staticSvgCache";
import { SchoolBackdrop } from "../../arena/VenueBackdrops";
import { GenoaHarbor } from "../../harbor/GenoaHarbor";
import { frameHarbor } from "../../harbor/harborGeometry";
import { seededRoll } from "../finalDuel";
import cripta from "/assets/orders/cripta.webp?inline";
import elementi from "/assets/orders/elementi.webp?inline";
import spirale from "/assets/orders/spirale.webp?inline";
import minerva from "/assets/orders/minerva.webp?inline";
import onde from "/assets/orders/onde.webp?inline";
import equilibrio from "/assets/orders/equilibrio.webp?inline";
import vento from "/assets/orders/vento.webp?inline";
import mura from "/assets/orders/mura.webp?inline";
import prometeo from "/assets/orders/prometeo.webp?inline";

const orders = [
  [cripta, "Cripta"], [elementi, "Elementi"], [spirale, "Spirale"], [minerva, "Minerva"], [onde, "Onde"],
  [equilibrio, "Equilibrio"], [vento, "Vento"], [mura, "Mura"], [prometeo, "Prometeo"],
] as const;

const windows = Array.from({ length: 8 }, (_, i) => 78.5 + i * 69);

function Banner({ x, y, logo, scale, name }: { x: number; y: number; logo: string; scale: number; name?: string }) {
  return (
    <g className="fd-banner" transform={`translate(${x} ${y}) scale(${scale})`}>
      <g transform={name ? "scale(1.16 1.25)" : undefined}>
        <path d="M-23 3H27V61L2 75L-23 61Z" fill="#030916" opacity=".65" />
        <path d="M-24 0H24V58L0 72L-24 58Z" fill="#0b0c11" stroke="#ad7843" strokeWidth="2" />
        <path d="M-21 1V56L0 68L21 56V1" fill="none" stroke="#ebcc91" strokeWidth=".85" />
        <path d="M-19 1L-14 59L-8 1M9 1L15 59L19 1" fill="#ffefdf" opacity=".055" />
        <path d="M-29 1H29" stroke="#734429" strokeWidth="4" />
        <path d="M-29 0H29" stroke="#ffdda0" strokeWidth="1.5" />
        <path d="M-29 0h.1M29 0h.1" stroke="#edba68" strokeWidth="5" strokeLinecap="round" />
      </g>
      <image href={logo} x="-18" y="6" width="36" height="49" preserveAspectRatio="xMidYMid meet" />
      {name && (
        <text
          x="0" y="67" textAnchor="middle" className="fd-banner-name"
          textLength={name.length >= 8 ? 42 : undefined} lengthAdjust="spacingAndGlyphs"
        >
          {name}
        </text>
      )}
    </g>
  );
}

function Dust({ x }: { x: number }) {
  const roll = seededRoll("dust-" + x);
  return (
    <g className="fd-stars" fill="#ffe5ab" opacity=".58">
      {Array.from({ length: 18 }, (_, i) => (
        <circle key={i} cx={x + (roll() - .5) * 70} cy={54 + roll() * 69} r={.35 + roll() * .6}
          style={{ animationDelay: `${-4 * roll()}s` }} />
      ))}
    </g>
  );
}

/** La stessa sala della foto del primo torneo, prima che salga il podio. */
export function SchoolHall({ id }: { id: string }) {
  return (
    <>
      <SchoolBackdrop />
      <rect y="91" width="640" height="122" fill={`url(#${id}-shade)`} opacity=".55" />
      <Banner x={320} y={36} scale={1.13} logo={onde} />
      {[196, 444].map(x => (
        <g key={x}>
          <ellipse className="fd-beam" cx={x} cy="48" rx="54" ry="33" fill={`url(#${id}-light)`} style={{ animationDelay: `-${x % 5}s` }} />
          <Dust x={x} />
        </g>
      ))}
    </>
  );
}

function AcademyParquet({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <radialGradient id={id + "-oak"} r=".65">
          <stop stopColor="#e9b574" /><stop offset=".48" stopColor="#b17143" />
          <stop offset=".82" stopColor="#673932" /><stop offset="1" stopColor="#251e2b" />
        </radialGradient>
        <linearGradient id={id + "-reflection"} x2="0" y2="1">
          <stop stopColor="#0d1434" stopOpacity=".73" />
          <stop offset=".36" stopColor="#29487d" stopOpacity="0" />
          <stop offset="1" stopColor="#270f24" stopOpacity=".49" />
        </linearGradient>
        <pattern id={id + "-boards"} width="142" height="25" patternUnits="userSpaceOnUse">
          <path d="M0 0H142V12H0M68 12V25" fill="none" stroke="#43222a" strokeOpacity=".44" />
          <path d="M0 1H142M0 13H142M8 16h26m20 -8h79M3 4h39m49 17h36" stroke="#ffde9a" strokeOpacity=".31" />
          <path d="M0 13H68V25H0Z" fill="#ffb05a" opacity=".14" />
        </pattern>
      </defs>
      <rect y="168" width="640" height="132" fill={`url(#${id}-oak)`} />
      {windows.map(x => {
        const shift = (x - 320) * .44;
        return <path key={x} d={`M${x - 18} 168h36l${shift + 20} 132h-76Z`} fill="#fff2b0" opacity=".09" />;
      })}
      <rect y="168" width="640" height="132" fill={`url(#${id}-boards)`} />
      <rect y="168" width="640" height="132" fill={`url(#${id}-reflection)`} />
      <ellipse cx="320" cy="236" rx="250" ry="52" fill="#fcb957" fillOpacity=".08" stroke="#231b27" strokeWidth="3" className="fd-ring" />
      <ellipse cx="320" cy="236" rx="244" ry="50" fill="none" stroke="#ffe0a2" strokeWidth=".8" />
      <g transform="translate(320 237) scale(1 .26)" opacity=".73">
        <image href={onde} x="-49" y="-65" width="98" height="130" style={{ filter: "brightness(.13)" }} />
      </g>
    </g>
  );
}

export function AcademyHall({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={id + "-stone"} x2="0" y2="1">
          <stop stopColor="#0d1527" /><stop offset=".43" stopColor="#775242" />
          <stop offset=".85" stopColor="#503c39" /><stop offset="1" stopColor="#110f20" />
        </linearGradient>
        <clipPath id={id + "-arches"}>
          {windows.map(x => <path key={x} d={`M${x - 23} 135V60a23 23 0 0 1 46 0V135Z`} />)}
        </clipPath>
        <pattern id={id + "-panels"} width="23" height="22" patternUnits="userSpaceOnUse" y="144">
          <rect x="2" y="1" width="18" height="20" fill="#142339" stroke="#9d7050" strokeWidth=".8" />
        </pattern>
      </defs>
      <rect width="640" height="169" fill={`url(#${id}-stone)`} />
      <g clipPath={`url(#${id}-arches)`}>
        <GenoaHarbor {...frameHarbor(-4, -151, 648).frame} />
        <path d="M0 37H640V137H0Z" fill="#366e93" opacity=".29" />
        {windows.map(x => <path key={x} d={`M${x + 6} 37h15l-41 98h-15Z`} fill="#cefbfe" opacity=".12" />)}
      </g>
      <g ref={cacheVector}>
        {windows.map(x => (
          <g key={x} transform={`translate(${x} 0)`} fill="none">
            <path d="M-25 135V60a25 25 0 0 1 50 0V135" stroke="#ce9360" strokeWidth="3" />
            <path d="M-23 135V60a23 23 0 0 1 46 0V135ZM-23 60H23M-23 93H23M0 37V135M-17 44L0 60L17 44" stroke="#07142a" strokeWidth="2.4" />
            <path d="M-22 136V61a22 22 0 0 1 44 0V136M-23 94H23" stroke="#fddc95" strokeWidth=".5" opacity=".7" />
            <path d="M-28 136H28" stroke="#a87548" strokeWidth="3" />
          </g>
        ))}
      </g>
      <rect y="141" width="640" height="30" fill={`url(#${id}-panels)`} />
      <path d="M0 28H640M0 140H640" stroke="#151724" strokeWidth="7" />
      <path d="M0 30H640M0 138H640" stroke="#e0a669" strokeWidth="1.3" />
      {orders.map(([logo, name], i) => (
        <g key={name}>
          <path d={`M${44 + 69 * i} 32V168`} stroke="#171725" strokeWidth="16" />
          <path d={`M${38 + 69 * i} 32V168m12 0V32`} stroke="#90613f" strokeWidth="1.2" />
          <Banner x={44 + i * 69} y={36} scale={logo === onde ? 1 : .84} logo={logo} name={name} />
        </g>
      ))}
      <AcademyParquet id={id} />
      {[13, 627].map(x => (
        <g key={x}>
          <ellipse cx={x} cy="74" rx="33" ry="69" fill={`url(#${id}-light)`} />
          <path d={`M${x} 63v24`} stroke="#fff5ce" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}
