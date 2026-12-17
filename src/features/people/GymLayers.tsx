import type { CSSProperties, ReactNode } from "react";
import type { GymBox } from "./gymBox";

/**
 * The gym is drawn in the SVG units of GymScene's viewBox (-180 0 1000 180), but
 * every moving piece sits in its own small HTML layer. Breathing, footwork and
 * the hum of the blades are then transforms and opacities of whole layers, which
 * the compositor animates without repainting the scene on the main thread.
 *
 * A layer is placed with the scene's scale --s (CSS px per unit, set on
 * .gym-stage): left = 50% + (x - 320)·s, top = 85px + (y - 90)·s, the same
 * mapping as the backdrop's preserveAspectRatio="xMidYMid meet".
 */
export function GymLayer({
  box,
  className,
  style,
  children,
}: {
  box: GymBox;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div
      className={className ? `gym-layer ${className}` : "gym-layer"}
      style={{ "--x": box.x, "--y": box.y, "--w": box.w, "--h": box.h, ...style } as CSSProperties}
    >
      <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} aria-hidden="true">
        {children}
      </svg>
    </div>
  );
}
