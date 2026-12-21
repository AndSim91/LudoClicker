import { memo, useId, type ComponentProps } from "react";
import { GenoaHarbor } from "./GenoaHarbor";
import type { frameHarbor } from "./harborGeometry";

/** I contorni seguono i vetri dell'illustrazione. Infissi e arredi rimangono in primo piano. */
export const HarborWindow = memo(function HarborWindow({ glass, view, lights, animated, children }: {
  glass: string;
  view: ReturnType<typeof frameHarbor>;
  lights?: ComponentProps<typeof GenoaHarbor>["lights"];
  animated?: boolean;
  children?: React.ReactNode;
}) {
  const clip = useId();
  return (
    <>
      <defs><clipPath id={clip}><path d={glass} /></clipPath></defs>
      <g clipPath={`url(#${clip})`}>
        <GenoaHarbor {...view.frame} bounds={view.bounds} lights={lights} animated={animated} />
        {children}
      </g>
    </>
  );
});
