import type { CollaboratorMasteryRole, UpgradeLevels } from "../../game/types";
import { PortEventScene } from "./events/PortEventScene";
import { eventSetup } from "./events/eventSetup";
import { EditorialScene } from "./editorial/EditorialScene";
import { WorkshopScene } from "./workshop/WorkshopScene";
import type { WorkshopSetup } from "./workshop/workshopModel";
import { SceneLayer } from "./SceneLayer";
import { AthleteFigure } from "./AthleteFigure";
import { POSES } from "./athletePoses";
import { sectorStaff } from "./sectorStaff";

// I Gadget usano SceneLayer su un quadro 520 × 106.

const INK = "#021e33";

/** A passer-by: head and coat, in scene units, standing at x = 0. */
function Walker({ y, r, ground = 86 }: { y: number; r: number; ground?: number }) {
  return (
    <g fill={INK}>
      <circle cx={0} cy={y} r={r} />
      <path d={`M${-r} ${y + r * 1.1}h${r * 2}l${r * 0.3} ${ground - y - r * 1.1}h${-r * 2.6}z`} />
    </g>
  );
}

/** The Ordine's emblem, simplified for the Gadget drawings (white on navy). */
function Emblem({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 20})`}>
      <path d="M0 -13 C0.8 -6 2.4 -1 4.6 3 C2.6 2 1.2 2.6 0 5 C-1.2 2.6 -2.6 2 -4.6 3 C-2.4 -1 -0.8 -6 0 -13Z M0 -2 L1.2 1 L0 2.6 L-1.2 1Z" fill="currentColor" fillRule="evenodd" />
      <path d="M-8 6 C-6 3 -3.5 3.6 -2.8 5.4 M8 6 C6 3 3.5 3.6 2.8 5.4" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" />
    </g>
  );
}

const NAVY = "#1d3557";
const STALL = "translate(260 94) scale(1.2) translate(-260 -94)";

function GadgetScene() {
  const { seller } = sectorStaff;
  return (
    <>
      <svg className="sector-scene-backdrop" viewBox="0 0 520 106" preserveAspectRatio="xMidYMid meet">
        <rect x={-600} y={90} width={1720} height={80} fill="#0a3a57" />
        <g transform={STALL} color="#fff">
          <path d="M150 20 H370 V30 H150Z" fill="#f4f1ea" />
          <path d="M150 20h20v10h-20zM190 20h20v10h-20zM230 20h20v10h-20zM270 20h20v10h-20zM310 20h20v10h-20zM350 20h20v10h-20z" fill={NAVY} />
          <path d="M150 30 q10 8 20 0 q10 8 20 0 q10 8 20 0 q10 8 20 0 q10 8 20 0 q10 8 20 0 q10 8 20 0 q10 8 20 0 q10 8 20 0 q10 8 20 0 q10 8 20 0Z" fill={NAVY} />
          <path d="M156 30 V90 M364 30 V90" stroke="#8aa0b0" strokeWidth={3} />
          {/* T-shirt on its hanger */}
          <path d="M320 38 v4" stroke="#8aa0b0" strokeWidth={1.2} />
          <path d="M310 44 h20 l7 5 l-3 5 l-4 -2 v12 h-20 v-12 l-4 2 l-3 -5 z" fill="#f4f1ea" />
          <g color="#1f2a36"><Emblem x={320} y={56} size={10} /></g>
          <g transform="translate(345 88) scale(.8) translate(0 -150)">
            <AthleteFigure x={0} facing={-1} shape={POSES.standRelaxed()} uniform={seller.uniform} gender={seller.gender} />
          </g>
          {/* Stall */}
          <rect x={166} y={70} width={188} height={6} rx={1} fill="#f4f1ea" />
          <path d="M166 76 H354 V90 H166Z" fill={NAVY} />
          <path d="M166 76 H354" stroke="#e0a64a" strokeWidth={1.5} />
          <Emblem x={260} y={84} size={12} />
          {/* Mug, keychain, wristband, cap, stickers */}
          <rect x={182} y={56} width={16} height={14} rx={2} fill={NAVY} />
          <path d="M198 59 a4 4 0 0 1 0 8" fill="none" stroke={NAVY} strokeWidth={2.4} />
          <Emblem x={190} y={64} size={9} />
          <circle cx={215} cy={56} r={3} fill="none" stroke="#c8d3dc" strokeWidth={1.3} />
          <path d="M209 60 h12 v5 l-6 5 l-6 -5z" fill={NAVY} stroke="#c8d3dc" strokeWidth={1} />
          <Emblem x={215} y={65} size={7} />
          <rect x={232} y={60} width={18} height={10} rx={3} fill={NAVY} />
          <path d="M234 62 v6 M237 62 v6 M240 62 v6 M243 62 v6 M246 62 v6" stroke="#2c4a70" strokeWidth={1} />
          <Emblem x={241} y={65.5} size={8} />
          <path d="M262 70 q2 -14 14 -14 q12 0 13 14z" fill={NAVY} />
          <path d="M286 69 h10 q-2 3 -10 3z" fill="#2c4a70" />
          <Emblem x={275} y={64} size={9} />
          <rect x={300} y={60} width={16} height={10} rx={1.5} fill="#f4f1ea" />
          <circle cx={305} cy={65} r={3} fill={NAVY} />
          <circle cx={312} cy={65} r={2.2} fill="#e0a64a" />
          <path d="M184 72h12v3h-12zM235 72h12v3h-12zM268 72h12v3h-12z" fill="#e0a64a" />
        </g>
      </svg>
      {/* The hoodie hangs from the awning and sways: STALL maps (187, 38) to (172.4, 26.8). */}
      <SceneLayer box={{ x: 172.4, y: 26.8, w: 34.8, h: 33.6 }} viewBox="187 38 29 28" className="scene-hoodie">
        <path d="M200 38 v4" stroke="#8aa0b0" strokeWidth={1.2} />
        <path d="M190 44 h20 l6 6 l-3 4 l-3 -2 v14 h-20 v-14 l-3 2 l-3 -4 z" fill={NAVY} />
        <path d="M196 44 q4 5 8 0" fill="none" stroke="#2c4a70" strokeWidth={2} />
        <g color="#fff"><Emblem x={200} y={57} size={10} /></g>
      </SceneLayer>
      <SceneLayer box={{ x: -30, y: 52, w: 16, h: 38 }} className="scene-walker">
        <g transform="translate(-8 0)"><Walker y={58} r={5.5} ground={90} /><rect x={6} y={70} width={7} height={8} rx={1} fill="#e0a64a" /></g>
      </SceneLayer>
      <SceneLayer box={{ x: -30, y: 55, w: 14, h: 35 }} className="scene-walker is-browsing is-slow">
        <g transform="translate(-9 0)"><Walker y={61} r={5} ground={90} /></g>
      </SceneLayer>
    </>
  );
}

/** The scene of one sector; the Centro didattico has none. */
export function SectorSceneArt({ role, social = true, upgrades, workshop, active = true }: {
  role: CollaboratorMasteryRole;
  social?: boolean;
  upgrades?: Partial<UpgradeLevels>;
  workshop?: WorkshopSetup;
  active?: boolean;
}) {
  switch (role) {
    case "writing": return <EditorialScene active={active} social={social} />;
    case "events": return <PortEventScene active={active} {...eventSetup(upgrades)} />;
    case "equipment": return workshop ? <WorkshopScene {...workshop} active={active} /> : null;
    case "gadget": return <GadgetScene />;
    default: return null;
  }
}
