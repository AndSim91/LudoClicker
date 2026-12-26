import { createContext } from "react";
import type { CollaboratorMasteryRole } from "../../game/types";

// Le miniature e la scheda usano gli stessi identificatori SVG. Lasciamo
// lo spazio al settore coperto, ma montiamo la sua scena una sola volta.
export const CoveredSector = createContext<CollaboratorMasteryRole | null>(null);
