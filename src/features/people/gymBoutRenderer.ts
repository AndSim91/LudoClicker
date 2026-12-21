import { createContext } from "react";

// In palestra restano i passaggi CSS. Una ripresa può usare TournamentBout
// per interpolare le stesse azioni fotogramma per fotogramma.
export const InterpolateGymBouts = createContext(false);

// Il tempo degli incontri avanza anche quando nessuna coppia è in vista.
export const GymInView = createContext(true);
