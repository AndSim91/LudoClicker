import { POSES } from "./athletePoses";
import type { Point } from "./athleteShape";
import { DESK_ARM, type TypingGesture } from "./typingPose";

function segment([x, y]: Point, [tx, ty]: Point, length: number) {
  const angle = (Math.atan2(x - tx, ty - y) * 180) / Math.PI;
  const scale = DESK_ARM.widthScale;
  return `translate(${x} ${y}) rotate(${angle}) scale(${scale} ${(scale * Math.hypot(tx - x, ty - y)) / length})`;
}

// I riferimenti sono locali all'attore e rimangono gli stessi per tutta la scena.
export function bindDeskPose(actor: SVGElement) {
  const joints = new Map(Array.from(actor.querySelectorAll<SVGGElement>("[data-joint]"), (joint) => [joint.dataset.joint, joint]));
  const move = (name: string, value: string) => joints.get(name)!.setAttribute("transform", value);
  return (pose: ReturnType<typeof POSES.workAtDesk>) => {
    move("torso", `translate(${pose.hip}) rotate(${pose.lean}) scale(${pose.scale}) translate(0 -128)`);
    move("head", `translate(${pose.head}) rotate(${pose.tilt} 0 100)`);
    move("hair", `rotate(${pose.hair} -5 92)`);
    for (const side of ["near", "far"] as const) {
      const { shoulder, elbow, hand } = pose[side];
      move(side + "-top", segment(shoulder, elbow, DESK_ARM.upper));
      move(side + "-wrist", segment(elbow, hand, DESK_ARM[side]));
    }
  };
}

export function bindTypingPose(actor: SVGElement) {
  const draw = bindDeskPose(actor);
  return (gesture: TypingGesture) => draw(POSES.typeAtDesk(gesture));
}
