import { memo } from "react";
import { AthleteFigure } from "./AthleteFigure";

// Il posto mantiene la sua animazione CSS. React ricostruisce solo le
// figure che cambiano posa o aspetto, anche quando si rinnova la rosa.
export const SpectatorFigure = memo(AthleteFigure);
