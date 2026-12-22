import { POSES } from "../athletePoses";
import { bindDeskPose } from "../applyTypingPose";
import { pulse } from "../sceneMotion";
import { move, rot, xy } from "./shopSvg";

export function bindShopTeam(root: SVGSVGElement) {
  const assistants = Array.from(root.querySelectorAll<SVGGElement>("[data-assistant]"), (node, index) => {
    const draw = bindDeskPose(node);
    const parcel = node.querySelector("[data-parcel]");
    if (!parcel) return (t: number) => {
      const read = pulse(2.4, 2.9, 3.7, 4.2, t % 5.3);
      const typing = 1 - read;
      draw(POSES.typeAtDesk({
        breath: Math.sin(t * 2.3), sway: Math.sin(t * 1.8), nod: 5 + 2 * Math.sin(t * 3),
        follow: read, reach: 0, press: 0, typing,
        nearTap: typing * Math.sin(t * 14), farTap: typing * Math.cos(t * 16),
      }));
    };
    return (t: number) => {
      const phase = ((t + index * 1.9) / (4.8 + index * .7)) % 1;
      const lift = pulse(.1, .32, .56, .78, phase);
      const reach = pulse(.45, .74, .82, 1, phase);
      const x = 111 - 15 * lift + 17 * reach;
      const y = -49 - 42 * lift;
      const tilt = 8 * Math.sin(phase * Math.PI * 4) * lift;
      move(parcel, xy(x, y) + rot(tilt));
      draw(POSES.workAtDesk({
        breath: Math.sin(t * 2 + index), sway: Math.cos(t * 1.6), nod: 7 - 8 * lift,
        follow: .36 * lift, reach, lean: .6, near: [x - 32, y - 10 - .55 * tilt], far: [x + 33, y - 12 + .55 * tilt],
      }));
    };
  });
  return (time: number) => { for (const draw of assistants) draw(time); };
}
