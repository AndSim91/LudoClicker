import { TOURNAMENT_DEFINITIONS, TOURNAMENT_LEVEL_ORDER, getNextTournamentLevel } from "../../content/tournaments";
import { getGameMonthName } from "../../game/calendar";
import { GAME_CONFIG } from "../../game/config";
import { getCircuitQualification } from "../../game/tournamentQualification";
import type { GameState, TournamentLevel, TournamentResult } from "../../game/types";
import { getResultForLevelAndSeason, type UpcomingTournament } from "./tournamentPresentation";
import { qualificationDestination } from "./tournamentRecap";

export function stageName(level: TournamentLevel) {
  return TOURNAMENT_DEFINITIONS[level].label.replace(/^Torneo /, "").replace("'", "’");
}

export function stageDate(level: TournamentLevel) {
  return "Fine " + getGameMonthName(TOURNAMENT_DEFINITIONS[level].calendarMonth).toLowerCase();
}

export interface SeasonStage {
  level: TournamentLevel;
  kind: "played" | "missed" | "next" | "blocked" | "pending" | "unknown";
  status: string;
  hint?: string;
  explanation?: string;
  result?: TournamentResult;
  previous?: TournamentResult;
}

const minimum = GAME_CONFIG.tournamentMinimumMembers;
const requirements = `Servono almeno ${minimum} iscritti con Forma 1.`;

function stageRequirement(level: TournamentLevel) {
  if (level === "school") return requirements;
  const previous = TOURNAMENT_LEVEL_ORDER[TOURNAMENT_LEVEL_ORDER.indexOf(level) - 1];
  return `Si accede ${previous === "academy" ? "dall’" : "dal "}${stageName(previous)} o con un invito per il podio dell'edizione precedente.`;
}

/** The circuit runs from December through November, even if the school is already out. */
export function getTournamentSeasonPath(
  { school, tournaments }: Pick<GameState, "school" | "tournaments">,
  upcoming: UpcomingTournament | undefined,
) {
  const season = Math.max(1, Math.floor(school.currentMonth / 12));
  const { results, missedTournaments, skippedSeasons } = tournaments;
  const stages = TOURNAMENT_LEVEL_ORDER.map((level): SeasonStage => {
    const result = getResultForLevelAndSeason(results, level, season);
    if (result) {
      const count = getCircuitQualification(result)?.contactIds.length ?? 0;
      const next = getNextTournamentLevel(level);
      const status = !next ? "Disputata" : count === 0
        ? `0 qualificati ${qualificationDestination(next)}`
        : `${count} qualificat${count === 1 ? "o" : "i"}`;
      return { level, kind: "played", status, result };
    }

    const missed = missedTournaments.find((entry) => entry.level === level && entry.season === season);
    const insufficient = missed?.reason === "insufficient-members" ||
      (level === "school" && skippedSeasons.includes(season));
    if (missed || insufficient) {
      return {
        level, kind: "missed", status: level === "champions" ? "Non disputata" : "Non disputato",
        explanation: insufficient
          ? `La scuola non aveva ${minimum} iscritti con Forma 1 a fine dicembre.`
          : `Nessun atleta della scuola si era qualificato. ${stageRequirement(level)}`,
      };
    }
    if (upcoming?.season === season && upcoming.level === level) {
      return { level, kind: "next", status: "Torneo in arrivo", explanation: stageRequirement(level) };
    }
    const month = level === "school" ? season * 12 : season * 12 + TOURNAMENT_DEFINITIONS[level].calendarMonth;
    if (month < school.currentMonth) {
      return { level, kind: "unknown", status: "Nessun resoconto", explanation: "Non ci sono dati salvati per questa gara." };
    }
    if (upcoming && upcoming.absoluteMonth > month) {
      return {
        level, kind: "blocked", status: "Fuori corsa", hint: stageRequirement(level),
        explanation: `La scuola non può più qualificarsi per questa gara. ${stageRequirement(level)}`,
      };
    }
    return {
      level, kind: "pending", status: "Qualificazione da ottenere", explanation: stageRequirement(level),
      previous: getResultForLevelAndSeason(results, level, season - 1),
    };
  });

  const last = stages.filter((stage) => stage.result).at(-1);
  const next = stages.find((stage) => stage.kind === "next");
  const missed = stages.find((stage) => stage.kind === "missed");
  const focus = last ?? missed ?? next ?? stages[0];
  let summary: string;
  if (last?.level === "champions") {
    summary = "La scuola ha disputato la Champion’s Arena.";
  } else if (next) {
    summary = next.level === "school" ? "La stagione inizia con lo Scolastico a fine dicembre." : `La scuola si è qualificata ${qualificationDestination(next.level)}.`;
  } else if (last?.result && !getCircuitQualification(last.result)) {
    const where = last.level === "academy" ? "all’Accademico" : last.level === "school" ? "allo Scolastico" : "al Nazionale";
    summary = `Il percorso della scuola si è concluso ${where}.`;
  } else {
    summary = last
      ? "Il percorso della scuola è terminato. Alcuni risultati non sono disponibili."
      : missed?.level === "school" ? "La scuola non ha partecipato al circuito."
      : "Nessun risultato registrato per la scuola in questa stagione.";
  }
  return { season, stages, focus, summary };
}
