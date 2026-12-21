import { GenoaHarbor } from "../harbor/GenoaHarbor";
import { frameHarbor } from "../harbor/harborGeometry";
import type { GymLayout } from "./gymHall";
import { GymStandards } from "./GymStandards";
import { GymParquet } from "./GymParquet";
import { Door } from "./GymRenovation";
import { OrderStandard } from "./GymRoom";
import { SponsorBoards } from "./GymSponsors";
import { ARCH_CENTRES as bays, ARCH_HEIGHT } from "./gymView/gymWindows";

function Arches() {
  return (
    <>
      <defs>
        <clipPath id="gym-arches">
          {bays.map((x) => <path key={x} d={`M${x - 37} 103V49a37 37 0 0 1 74 0V103Z`} />)}
        </clipPath>
        <linearGradient id="gym-harbor-glass" x2="0" y2="1">
          <stop stopColor="#0d6ed3" stopOpacity=".16" />
          <stop offset=".7" stopColor="#0d4979" stopOpacity=".35" />
          <stop offset="1" stopColor="#0c253e" stopOpacity=".7" />
        </linearGradient>
      </defs>
      <g clipPath="url(#gym-arches)">
        {/* Gli archi inquadrano solo le ordinate 431–634 del porto, sotto il cielo e sopra le creste. */}
        <GenoaHarbor {...frameHarbor(-4, -182, 648).frame} lights={false} water="quay" />
        <rect y="8" width="640" height="100" fill="url(#gym-harbor-glass)" />
        {bays.map((x) => <path key={x} d={`M${x} 12h25l-55 90h-25ZM${x + 38} 12h6l-55 90h-6Z`} fill="#d0faff" opacity=".12" />)}
      </g>
      {bays.map((x) => (
        <g key={x} transform={`translate(${x} 0)`} fill="none">
          <path d="M-39 103V49a39 39 0 0 1 78 0V103" stroke="#fdd895" strokeWidth="5" />
          <path d="M-37 103V49a37 37 0 0 1 74 0V103Z" stroke="#0a2032" strokeWidth="4" />
          <path d="M-36 49H36M-36 76H36M0 13V103M-18 49V103M18 49V103M-26 23L0 49L26 23" stroke="#0a2032" strokeWidth="2" />
          <path d="M-42 105H42" stroke="#311f25" strokeWidth="6" />
          <path d="M-42 102H42" stroke="#ffcd84" strokeWidth="2" />
        </g>
      ))}
    </>
  );
}

function CeilingLamp({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M-13 0H13L86 137H-86Z" fill="url(#gym-sun)" opacity=".42" />
      <path d="M-10 -25V-9H10V-25M-16 -9H16L22 0H-22Z" stroke="#0b1722" strokeWidth="2" fill="#122536" />
      <ellipse rx="65" ry="57" fill="url(#gym-honey)" />
      <rect x="-19" width="38" height="3" rx="1" fill="#fffadf" />
      <path d="M-13 1L11 1L34 130H-49Z" fill="url(#gym-sun)" opacity=".17" />
    </g>
  );
}

export function AcademyWalls({ layout }: { layout: GymLayout }) {
  const championship = layout.threshold >= 2_000;
  return (
    <g className="gym-academy">
      <defs>
        <linearGradient id="gym-stucco" x2="0" y2="1">
          <stop stopColor="#443132" /><stop offset=".26" stopColor="#dda266" />
          <stop offset=".56" stopColor="#d5aa78" /><stop offset="1" stopColor="#55372b" />
        </linearGradient>
        <linearGradient id="gym-sun" x2="0" y2="1">
          <stop stopColor="#fff3bb" /><stop offset="1" stopColor="#ffc552" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="gym-honey">
          <stop stopColor="#fff8d5" /><stop offset=".2" stopColor="#ffc85b" stopOpacity=".76" />
          <stop offset="1" stopColor="#ff9e38" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gym-end-walls">
          <stop stopColor="#051526" /><stop offset=".17" stopColor="#304655" />
          <stop offset=".5" stopColor="#417083" /><stop offset=".83" stopColor="#304655" />
          <stop offset="1" stopColor="#051526" />
        </linearGradient>
        <pattern id="gym-slat" width="8" height="96" patternUnits="userSpaceOnUse">
          <rect width="8" height="96" fill="#0f3040" />
          <path d="M1 0V96" stroke="#60818a" opacity=".56" /><path d="M7 0V96" stroke="#031328" />
        </pattern>
        <pattern id="gym-roof-beam" width="84" height="28" y="-34" patternUnits="userSpaceOnUse">
          <path d="M0 0L42 26L84 0M0 0V28" stroke="#88603d" strokeWidth="6" fill="none" />
          <path d="M0 3L42 29L84 3" stroke="#e1ae6a" strokeWidth="1" fill="none" />
        </pattern>
      </defs>
      <rect x="-410" y="-65" width="1460" height="202" fill="url(#gym-end-walls)" />
      <rect x="-7" y="-7" width="654" height="140" fill="url(#gym-stucco)" />
      <rect x="-410" y="97" width="1460" height="36" fill="url(#gym-slat)" />
      <path d="M-410 97H1050M-410 130H1050" stroke="#e6aa61" strokeWidth="3" />
      <g transform={championship ? `scale(1 ${ARCH_HEIGHT})` : undefined}>
        <Arches />
      </g>
    </g>
  );
}

interface AcademyProps {
  layout: GymLayout;
  formLogos: string[];
  contracts: number;
}

export function AcademyFront({ layout, formLogos, contracts }: AcademyProps) {
  const academy = layout.threshold >= 1_000;
  const championship = layout.threshold >= 2_000;
  return (
    <g>
      {[-216, -125, -7, 102, 206, 434, 538, 647, 765, 856].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M0 -10V132" stroke="#041729" strokeWidth="12" />
          <path d="M-3 -10V132" stroke="#4e7180" strokeWidth="2" />
          <path d="M-8 9H8M-8 111H8" stroke="#b28858" strokeWidth="5" />
        </g>
      ))}
      <g transform={academy ? "translate(891 -8)" : "translate(803 -8)"}><Door /></g>
      <g transform={academy ? "translate(-298 -8)" : "translate(-207 -8)"}><Door /></g>
      <g transform="translate(0 -3)"><OrderStandard /></g>
      <rect x="-410" y="-60" width="1460" height="54" fill="#061528" />
      <rect x="-410" y="-34" width="1460" height="28" fill="url(#gym-roof-beam)" />
      <path d="M-410 -9H1050M-410 -33H1050" stroke="#6b4025" strokeWidth="6" />
      <path d="M-410 -6H1050" stroke="#ffdd91" strokeWidth="1.3" />
      {[...bays, -155, 795].map((x) => <CeilingLamp key={x} x={x} />)}
      {academy && (
        <>
          <rect x="-410" y="-3" width="1460" height="134" fill="#02122b" opacity={championship ? .42 : .29} />
          <GymStandards logos={formLogos} />
        </>
      )}
      {championship && (
        <g opacity=".86"><SponsorBoards contracts={contracts} y={73} /></g>
      )}
      <GymParquet layout={layout} />
    </g>
  );
}

export function GymAcademy(props: AcademyProps) {
  return <><AcademyWalls layout={props.layout} /><AcademyFront {...props} /></>;
}
