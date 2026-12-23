import type { CSSProperties, ReactNode, Ref } from "react";
import type { Acrobatics } from "./athleteMotion";
import type { GymBox } from "./gymBox";

/**
 * The gym is drawn in the SVG units of GymScene's viewBox (-180 0 1000 192), but
 * every moving piece sits in its own small HTML layer. Breathing, footwork and
 * the hum of the blades are then transforms and opacities of whole layers, which
 * the compositor animates without repainting the scene on the main thread.
 *
 * A layer is placed with the scene's scale --s (CSS px per unit, set on
 * .gym-stage): left = 50% + (x - 320)·s, top = 50% + (y - cy)·s, the same
 * mapping as the backdrop's preserveAspectRatio="xMidYMid meet".
 */
export function GymLayer({
  ref,
  box,
  className,
  motion,
  style,
  children,
}: {
  ref?: Ref<HTMLDivElement>;
  box: GymBox;
  className?: string;
  motion?: Acrobatics;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div
      ref={ref}
      className={className ? `gym-layer ${className}` : "gym-layer"}
      data-motion={motion}
      style={{ "--x": box.x, "--y": box.y, "--w": box.w, "--h": box.h, ...style } as CSSProperties}
    >
      {children != null && <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} aria-hidden="true">
        {children}
      </svg>}
    </div>
  );
}
