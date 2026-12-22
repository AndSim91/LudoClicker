import { levels } from "../shared/graphicsQuality";
import type { FrameSample } from "./frameRate";

/** Una memoria per schermata. Ogni osservazione dura circa mezzo secondo. */
export function createGraphicsProfile() {
  let index = 0;
  let pressure = 0;
  let steady = 0;
  let reached60 = false;
  let plateau = 0;
  let trial: { from: number; fps: number } | undefined;
  let lastUpgrade = 0;
  let retry = 0;

  function resetSamples() {
    pressure = steady = lastUpgrade = retry = 0;
    trial = undefined;
  }

  function observe({ fps, sustainedFps, uneven, stalled }: FrameSample) {
    // Un solo richiamo nell'intero intervallo non permette di distinguere
    // una sospensione del browser da un calo persistente della scena.
    if (!sustainedFps) return resetSamples();
    const regular = !uneven && !stalled;
    const stable = regular && fps >= 29;
    if (regular && fps >= 58) reached60 = true;
    if (regular && Math.abs(fps - plateau) > 3) plateau = 0;
    if (retry) retry--;
    if (lastUpgrade) lastUpgrade--;

    // Confronta il risultato di una riduzione con la stessa scena prima del cambio.
    // Se il limite è esterno alla grafica, ripristina i dettagli senza ripetere il ciclo.
    if (trial && stable && Math.abs(fps - trial.fps) <= 2) {
      if (++steady >= 2) {
        plateau = trial.fps;
        index = trial.from;
        resetSamples();
      }
      return;
    }
    trial = undefined;
    // A 30 regolari proviamo un taglio solo se questa vista ha già mostrato di poter fare 60.
    // Anche al minimo possiamo recuperare se il dispositivo si assesta sotto i 60.
    const capped = plateau > 0 || (!reached60 && fps <= 31) || index === levels.length - 1;
    const belowTarget = stable && !capped && fps < 56;
    const critical = sustainedFps < 20;
    const struggling = sustainedFps < 29 || uneven || stalled || belowTarget;

    if (struggling) {
      steady = 0;
      pressure++;
      if (!critical && pressure < (belowTarget && fps >= 50 ? 3 : 2)) return;
      pressure = 0;
      if (index === levels.length - 1) return;
      if (belowTarget) trial = { from: index, fps };
      index = Math.min(levels.length - 1, index + (critical ? 2 : 1));
      // Se la risalita ha appena causato nuovi scatti, richiedi più campioni puliti.
      retry = lastUpgrade ? 8 : 0;
      lastUpgrade = 0;
      return;
    }

    pressure = 0;
    if (!index || !stable || (!capped && fps < 58)) {
      steady = 0;
      return;
    }
    if (++steady >= (fps >= 58 ? 2 : 3) && !retry) {
      index--;
      steady = 0;
      lastUpgrade = 5;
    }
  }

  return {
    get level() { return levels[index]; },
    observe,
    resetSamples,
  };
}
