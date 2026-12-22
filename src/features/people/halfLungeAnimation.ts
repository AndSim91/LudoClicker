import { POSES } from "./athletePoses";
import type { Point } from "./athleteShape";

const place = ([x, y]: Point, degrees = 0) =>
  `translate(${x.toFixed(3)}px, ${y.toFixed(3)}px) rotate(${degrees.toFixed(3)}deg)`;
const segment = (a: Point, b: Point) => place(a, Math.atan2(a[0] - b[0], b[1] - a[1]) * 180 / Math.PI);

function transforms(p: ReturnType<typeof POSES.halfLunge>) {
  return {
    rearThigh: segment(p.rear.hip, p.rear.knee),
    rearShin: segment(p.rear.knee, p.rear.foot),
    rearFoot: place(p.rear.foot),
    frontThigh: segment(p.front.hip, p.front.knee),
    frontShin: segment(p.front.knee, p.front.foot),
    frontFoot: place(p.front.foot, (p.front.foot[1] - 149) * 5),
    torso: `${place(p.pelvis, p.lean)} translateY(-128px)`,
    balance: place([-5.5, 107], p.balance),
    sleeve: segment(p.shoulder, p.elbow),
    forearm: segment(p.elbow, p.grip),
    sword: place(p.grip, p.angle),
  };
}

// Cinematica calcolata una sola volta. Il browser interpola le articolazioni
// sullo stesso ritmo, senza un aggiornamento React per ogni fotogramma.
const guard = transforms(POSES.halfLunge({ arm: 0, weight: 0, step: 0, angle: 12 }));
const raise = transforms(POSES.halfLunge({ arm: 0, weight: 0, step: 0, angle: -22, parry: .55 }));
const cut = transforms(POSES.halfLunge({ arm: .42, weight: .14, step: 0, angle: 72 }));
const block = transforms(POSES.halfLunge({ arm: 0, weight: 0, step: 0, angle: -42, parry: 1 }));
const extend = transforms(POSES.halfLunge({ arm: .78, weight: .05, step: 0, angle: 79 }));
const stride = transforms(POSES.halfLunge({ arm: .97, weight: .53, step: .58, lift: 2, angle: 86 }));
const reach = transforms(POSES.halfLunge({ arm: 1, weight: 1, step: 1, angle: 87 }));
const recover = transforms(POSES.halfLunge({ arm: .85, weight: .45, step: .59, lift: 1, angle: 75 }));
type Joint = keyof ReturnType<typeof transforms>;

// Un'unica sequenza per articolazione, condivisa da tutte le figure specchiate.
// La punta anticipa il passo. In recupero i piedi rientrano prima del busto.
function keyframes(part: Joint) {
  return `@keyframes half-lunge-${part} {
    0%, 9%, 47%, 51%, 92%, 100% { transform: ${guard[part]}; }
    18% { transform: ${raise[part]}; }
    24%, 26% { transform: ${cut[part]}; }
    35%, 39% { transform: ${block[part]}; }
    60% { transform: ${extend[part]}; animation-timing-function: ease-in; }
    64% { transform: ${stride[part]}; animation-timing-function: ease-out; }
    68%, 73% { transform: ${reach[part]}; }
    82% { transform: ${recover[part]}; }
  }`;
}

const joints = Object.keys(guard) as Joint[];
export const halfLungeCSS = joints.map(keyframes).join("\n");
export const parts = Object.fromEntries(joints.map(part => [
  part, { animationName: `half-lunge-${part}`, transform: guard[part] },
])) as Record<Joint, { animationName: string; transform: string }>;
