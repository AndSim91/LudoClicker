import { levels } from "../shared/graphicsQuality";
import { NEAR_60_FPS, type FrameSample } from "./frameRate";

// Prima i blocchi e gli scatti. A parità di cadenza, più FPS oltre i 60 non valgono un taglio.
function performanceChange(before: FrameSample, after: FrameSample) {
  if (before.stalled !== after.stalled) return after.stalled ? -1 : 1;
  if (before.uneven !== after.uneven) return after.uneven ? -1 : 1;
  if (before.fps >= NEAR_60_FPS && after.fps >= NEAR_60_FPS) return 0;
  const delta = after.fps - before.fps;
  return Math.abs(delta) <= 3 ? 0 : Math.sign(delta);
}

/** Una memoria per schermata. Ogni osservazione dura circa mezzo secondo. */
export function createGraphicsProfile() {
  let index = 0;
  let pressure = 0;
  let steady = 0;
  let reached60 = false;
  let plateau: FrameSample | undefined;
  let trial: { from: number; before: FrameSample } | undefined;
  let lastUpgrade = 0;
  let retry = 0;
  let retryDelay = 0;

  function resetSamples() {
    pressure = steady = lastUpgrade = retry = retryDelay = 0;
    trial = undefined;
  }

  function observe(sample: FrameSample) {
    const { fps, sustainedFps, uneven, stalled } = sample;
    // Un solo richiamo nell'intero intervallo non permette di distinguere
    // una sospensione del browser da un calo persistente della scena.
    if (!sustainedFps) return resetSamples();
    const atTarget = fps >= NEAR_60_FPS;
    const stable = !uneven && !stalled && fps >= 29;
    if (stable && atTarget) reached60 = true;
    if (plateau && performanceChange(plateau, sample) !== 0) plateau = undefined;
    if (retry) retry--;
    if (lastUpgrade) {
      lastUpgrade--;
      if (!lastUpgrade) retryDelay = 0;
    }

    // Confronta il risultato di una riduzione con la stessa scena prima del cambio.
    // Se il limite è esterno alla grafica, ripristina i dettagli senza ripetere il ciclo.
    const slow = sustainedFps < 29;
    if (trial && !slow && performanceChange(trial.before, sample) <= 0) {
      if (++steady >= 2) {
        plateau = sample;
        index = trial.from;
        resetSamples();
      }
      return;
    }
    if (trial) {
      trial = undefined;
      steady = 0;
    }
    // A 30 regolari proviamo un taglio solo se questa vista ha già mostrato di poter fare 60.
    const capped = plateau !== undefined || (!reached60 && fps <= 31);
    const belowTarget = stable && !capped && fps < 56;
    const critical = sustainedFps < 20;
    const struggling = slow || belowTarget || (!plateau && (uneven || stalled));
    // A 60 FPS proviamo al massimo Bilanciata. Fermiamo le scene solo sotto i 29 sostenuti.
    const limit = slow ? levels.length - 1 : atTarget ? 1 : levels.length - 2;

    if (struggling && index < limit) {
      steady = 0;
      pressure++;
      if (!critical && pressure < (belowTarget && fps >= 50 ? 3 : 2)) return;
      pressure = 0;
      if (!slow) trial = { from: index, before: sample };
      index = Math.min(limit, index + (critical ? 2 : 1));
      // Ogni cambio ridisegna la schermata. Dopo risalite fallite di seguito
      // aspettiamo 4, 8, poi al massimo 16 secondi prima di riprovare.
      retryDelay = lastUpgrade ? Math.min(32, Math.max(8, retryDelay * 2)) : 0;
      retry = retryDelay;
      lastUpgrade = 0;
      return;
    }

    pressure = 0;
    const canUpgrade = index > limit || (stable && (atTarget || capped));
    if (!index || !canUpgrade) {
      steady = 0;
      return;
    }
    if (++steady >= (atTarget ? 2 : 3) && !retry) {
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
