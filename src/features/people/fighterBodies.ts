import { armPath, athleteBody, atShoulder, type AthletePose } from "./athleteShape";
import { LIGHT_LENGTH, STAFF_HAND_OFFSET, type Specialty } from "./athleteEquipment";

/**
 * End-of-final stances for a stick athlete (see Fighter in GymPair.tsx): the
 * winner celebrates, the loser takes it badly with the blade switched off.
 * Same units as the gym: feet at y 150, hips at 128, head at 96.
 */
export const WIN_BODIES = ["win-sky", "win-v", "win-fist"] as const;
export const LOSE_BODIES = ["lose-head", "lose-knee", "lose-hand"] as const;
export type FighterBody = (typeof WIN_BODIES)[number] | (typeof LOSE_BODIES)[number];

// Le stesse articolazioni guidano il disegno dell'omino e le maniche della divisa.
function stance(x: number, pose: Omit<AthletePose, "d">, torso = athleteBody(x, pose.stance, pose.head[1] + 8)): AthletePose {
  return { ...pose, arms: pose.arms.map(atShoulder), d: `${torso} ${pose.arms.map(armPath).join(" ")}` };
}

export function bodyShape(body: FighterBody, x: number, f: 1 | -1, special?: Specialty): AthletePose {
  // Due else richiedono braccia aperte. Il bastone passa sopra la testa,
  // altrimenti la seconda estremità coprirebbe il viso del vincitore.
  if (body === "win-sky" && special === "dual") return bodyShape("win-v", x, f);
  if (body === "win-sky" && special === "staff") {
    const grip = f * STAFF_HAND_OFFSET;
    return stance(x, {
      head: [x, 95], stance: 10, joined: true, staffCenter: [x, 83],
      arms: [
        [[x, 109], [x + 11 * f, 95], [x + grip, 83]],
        [[x, 109], [x - 11 * f, 95], [x - grip, 83]],
      ],
      blade: [x, 83, x + f * LIGHT_LENGTH.staff, 83],
    });
  }
  switch (body) {
    case "win-sky":
      return stance(x, {
        head: [x, 95], stance: 10,
        arms: [
          [[x, 108], [x + 5 * f, 95], [x + 2 * f, 82]],
          [[x, 108], [x - 4 * f, 95], [x + f, 82]],
        ],
        blade: [x + 1.5 * f, 82, x + 3 * f, 40],
      });
    case "win-v":
      return stance(x, {
        head: [x, 95], stance: 11,
        arms: [
          [[x, 108], [x + 9 * f, 97], [x + 14 * f, 85]],
          [[x, 108], [x - 9 * f, 97], [x - 14 * f, 85]],
        ],
        blade: [x + 14 * f, 85, x + (special === "staff" ? 14 : 30) * f, 50],
        fist: [x - 14 * f, 84],
      });
    case "win-fist":
      return stance(x, {
        head: [x, 95], stance: 10,
        arms: [
          [[x, 108], [x - 5 * f, 94], [x - 4 * f, 80]],
          special === "staff" ? [[x, 110], [x + 11 * f, 116], [x + 16 * f, 113]] : [[x, 110], [x + 10 * f, 122]],
        ],
        blade: special === "staff" ? [x + 16 * f, 113, x + 16 * f, 81] : [x + 10 * f, 122, x + 32 * f, 138],
        fist: [x - 4 * f, 79],
      });
    case "lose-head":
      return stance(x, {
        head: [x + 4 * f, 101], stance: 7,
        arms: [
          [[x + f, 112], [x + 4 * f, 124], [x + 6 * f, 132]],
          [[x + f, 112], [x - 2 * f, 124], [x - f, 133]],
        ],
        blade: [x + 6 * f, 132, x + 16 * f, 151],
        off: true,
      }, `M${x + 2 * f} 108 L${x} 129 M${x} 129 L${x - 7} 150 M${x} 129 L${x + 8} 150`);
    case "lose-knee":
      return stance(x, {
        head: [x + 5 * f, 100],
        arms: [
          [[x + 2 * f, 112], [x + 7 * f, 124], [x + 10 * f, 134]],
          [[x + 2 * f, 112], [x - f, 124], [x, 134]],
        ],
        blade: [x + 18 * f, 150, x + 44 * f, 150],
        off: true,
      }, `M${x + 3 * f} 107 L${x} 134 M${x} 134 L${x + 10 * f} 137 L${x + 9 * f} 150 M${x} 134 L${x - 4 * f} 150 L${x - 15 * f} 150`);
    case "lose-hand":
      return stance(x, {
        head: [x + f, 97], stance: 7,
        arms: [
          [[x, 109], [x - 9 * f, 100], [x - 2 * f, 89]],
          [[x, 110], [x + 5 * f, 124], [x + 6 * f, 132]],
        ],
        blade: [x + 6 * f, 132, x + 20 * f, 151],
        off: true,
      }, athleteBody(x, 7));
  }
}
