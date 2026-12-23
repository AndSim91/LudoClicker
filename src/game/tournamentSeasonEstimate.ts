import { TOURNAMENT_DEFINITIONS } from "../content/tournaments";
import { nextRandom } from "./random";
import type {
  TournamentDiscipline, TournamentEstimatedPlacements, TournamentParticipant, TournamentResult,
} from "./types";

type EarlierLevel = "school" | "academy";

function drawPositions(
  athlete: TournamentParticipant,
  season: number,
  level: EarlierLevel,
  fieldSize: number,
  slots: number,
) {
  const specialty = athlete.qualificationDiscipline ??
    (athlete.arenaPreparation >= athlete.stylePreparation ? "arena" : "style");

  // Sequenza locale per atleta e tappa. L'ordine dei partecipanti e i sorteggi di gioco restano indipendenti.
  let seed = season;
  for (const char of `${athlete.id}-${level}`) seed = (Math.imul(seed, 31) + char.charCodeAt(0)) | 0;

  function position(discipline: TournamentDiscipline) {
    // Nella specialità si compete per i posti disponibili. Nell'altra disciplina i piazzamenti
    // dei qualificati sono più dispersi, soprattutto allo Scolastico.
    const spread = discipline === specialty ? 1 : level === "school" ? 3 : 1.5;
    const range = Math.min(fieldSize, slots * spread);
    const preparation = discipline === "arena" ? athlete.arenaPreparation : athlete.stylePreparation;
    // La preparazione include già l'esperienza. Dimezziamo lo scarto dalla media del Nazionale
    // per lasciare spazio a giornate di gara migliori o peggiori nelle due tappe precedenti.
    const strength = (1 + preparation / TOURNAMENT_DEFINITIONS.national.standard) / 2;
    const [draw, nextSeed] = nextRandom(seed);
    seed = nextSeed;
    const percentile = draw / (draw + strength * (1 - draw));
    // Conserviamo la frazione per ordinare due compagni che puntano allo stesso posto.
    return 1 + percentile * range;
  }

  return { id: athlete.id, arena: position("arena"), style: position("style") };
}

export function estimatePlacements(
  athletes: readonly TournamentParticipant[],
  season: number,
  level: EarlierLevel,
  reference: TournamentResult | undefined,
): Map<string, TournamentEstimatedPlacements> {
  const fieldSize = (level === "school" && reference?.participants.length) || TOURNAMENT_DEFINITIONS.academy.fieldSize!;
  const slots = reference?.qualificationAllocation?.slotCount ?? 6;
  const groups = new Map<string, ReturnType<typeof drawPositions>[]>();
  const placements = new Map<string, TournamentEstimatedPlacements>();
  for (const athlete of athletes) {
    // Al Nazionale conosciamo l'Accademia, ma non il singolo Ordine di provenienza.
    // Il nome collega anche i Leggendari Segreti privi di identificativo di catalogo.
    const key = level === "academy" ? athlete.schoolName || athlete.schoolId || athlete.id : athlete.id;
    const group = groups.get(key) ?? [];
    group.push(drawPositions(athlete, season, level, fieldSize, slots));
    groups.set(key, group);
    placements.set(athlete.id, { fieldSize, arena: 0, style: 0 });
  }
  for (const group of groups.values()) {
    for (const discipline of ["arena", "style"] as const) {
      group.sort((a, b) => a[discipline] - b[discipline] || a.id.localeCompare(b.id));
      let previous = 0;
      group.forEach((entry, index) => {
        // A parità di posto stimato si scorre al primo libero, lasciando spazio ai successivi.
        const lastAvailable = fieldSize - (group.length - index - 1);
        const rank = Math.min(lastAvailable, Math.max(previous + 1, Math.floor(entry[discipline])));
        placements.get(entry.id)![discipline] = rank;
        previous = rank;
      });
    }
  }
  return placements;
}
