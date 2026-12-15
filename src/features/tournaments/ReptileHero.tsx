import { Icon } from "../../components/common/Icon";
import { getSchoolYear } from "../../game/calendar";
import { GAME_CONFIG } from "../../game/config";
import { getReptileFameLevel, getReptileTeamCount, type ReptileOutlook } from "../../game/reptilePreparation";
import { getReptileDifficultyMultiplier } from "../../game/reptileSimulation";
import { getReptileTournamentName } from "../../game/reptileUnlock";
import { getSuperbaWins } from "../../game/superbaHistory";
import type { SuperbaEdition } from "../../content/superbaEditions";
import { SuperbaHero } from "./SuperbaHero";
import type { GameState } from "../../game/types";
import { ReptileArena } from "./ReptileArena";
import "../../styles/reptile-hero.css";

/** One line on where the tournament stands, for the Outlook header. */
function getHeroStatus(
  state: GameState,
  outlook: ReptileOutlook,
): { label: string; alert?: boolean } | undefined {
  const reptile = state.tournaments.reptile;
  if (!reptile.unlocked) return undefined;
  if (!reptile.activeEdition) return { label: reptile.latestRecap ? "Edizione conclusa" : "Da organizzare" };
  const stuck = outlook.bars.filter((entry) => entry.stuck);
  if (stuck.length > 0) {
    return {
      label: "In sospeso",
      alert: true,
    };
  }
  return { label: outlook.complete ? "Pronto per luglio" : "In preparazione" };
}

export function ReptileHero({ state, outlook, superba }: {
  state: GameState;
  outlook: ReptileOutlook;
  superba?: SuperbaEdition;
}) {
  const reptile = state.tournaments.reptile;
  const tournamentName = getReptileTournamentName(state);
  const victories = superba ? getSuperbaWins(state) : reptile.victories;
  const level = getReptileFameLevel(reptile.fameXp);
  const teamCount = reptile.activeEdition?.teamCount ?? getReptileTeamCount(reptile.fameXp);
  const difficulty = GAME_CONFIG.reptileStandard * getReptileDifficultyMultiplier(state);
  const { tournamentMonth } = outlook;
  const dateStatus = !reptile.unlocked ? "Bloccato"
    : tournamentMonth !== undefined ? "Luglio"
    : reptile.activeEdition ? "Sospeso" : "Da fissare";
  const status = getHeroStatus(state, outlook);
  const progress = reptile.activeEdition
    ? Math.round(100 * outlook.bars.reduce((sum, bar) => sum + bar.share, 0) / Math.max(1, outlook.bars.length))
    : 0;
  return (
    <section className="reptile-hero" aria-labelledby="reptile-title" data-tutorial-region="reptile-hero">
      {/* Outlook only (06/10): icon tile and status chip of the plain header; hidden in Onde. */}
      <span className="reptile-hero-tile" aria-hidden="true"><Icon name="trophy" /></span>
      {status ? <span className={`reptile-hero-status${status.alert ? " is-alert" : ""}`}>{status.label}</span> : null}
      {superba ? <SuperbaHero edition={superba} city={state.school.city} /> : (
        <>
          <div className="reptile-hero-art" aria-hidden="true">
            <ReptileArena level={level} progress={progress / 100} />
          </div>
          <div className="reptile-hero-copy">
            <span className="reptile-hero-kicker">Open · {state.school.city} · A coppie</span>
            <h2 id="reptile-title">{tournamentName}</h2>
            <p>Gironi svizzeri, poi 16 coppie alla fase finale. Sfide al meglio dei cinque.</p>
          </div>
        </>
      )}
      <div className="reptile-hero-stats" aria-label={`Metriche del ${tournamentName}`}>
        <div>
          <Icon name="spark" />
          <span>Fama</span>
          <strong>{reptile.fameXp.toLocaleString("it-IT")}</strong>
          <small>Livello {level}{level < 5 ? ` · prossimo a ${((level + 1) * 500).toLocaleString("it-IT")}` : " · massimo"}</small>
        </div>
        <div>
          <Icon name="people" />
          <span>Squadre</span>
          <strong>{teamCount}</strong>
          <small>{victories} {victories === 1 ? "vittoria" : "vittorie"} · difficoltà {Math.round(difficulty)}</small>
        </div>
        <div data-tutorial-region="reptile-month">
          <Icon name="calendar" />
          <span>Torneo</span>
          <strong>{dateStatus}</strong>
          <small>
            {!reptile.unlocked ? "vinci il Nazionale" : tournamentMonth === undefined
              ? "settori scoperti"
              : `Anno ${getSchoolYear(tournamentMonth)}${outlook.complete ? "" : " · stima"}`}
          </small>
        </div>
      </div>
    </section>
  );
}
