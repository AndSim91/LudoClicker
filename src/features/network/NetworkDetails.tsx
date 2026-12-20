import { ACHIEVEMENT_TOTAL } from "../../content/achievements";
import { LUDODEX_LEGENDARIES } from "../../content/ludowiki";
import { GAME_CONFIG } from "../../game/config";
import { hasPrestigeTitle } from "../../game/progression";
import {
  REPUTATION_UPGRADES,
  REPUTATION_UPGRADE_IDS,
  formatReputationEffect,
  getMonthlyNetworkRent,
  getReputationLevel,
  type PrestigeReputationPreview,
  getFameForReputationPoint,
} from "../../game/reputation";
import { getReptileTournamentName } from "../../game/reptileUnlock";
import type { GameState } from "../../game/types";
import { formatCurrency, formatStat } from "../../shared/formatters";
import { getDiscoveredLegendaryIds } from "../ludowiki/ludodexPresentation";

const DIAL = 2 * Math.PI * 22;

export function NetworkDetails({ state, preview, outlookAction }: {
  state: GameState;
  preview: PrestigeReputationPreview;
  outlookAction?: React.ReactNode;
}) {
  const titled = hasPrestigeTitle(state);
  const network = state.network;
  const nextFamePoint = getFameForReputationPoint(preview.famePoints + 1);
  const reptileName = getReptileTournamentName(state);
  const tournamentPoints = GAME_CONFIG.reputationTournamentPoints;
  const tournaments: [string, boolean, number][] = [
    ["Champion's Arena", preview.championsWin, tournamentPoints.champions],
    [reptileName, Boolean(preview.reptileWin), tournamentPoints.reptile],
    // Andrea (15/10): no Chronicles row while they are locked.
    ...(state.tournaments.chronicles.unlocked
      ? [["Chronicles of Ludosport", preview.chroniclesWin, tournamentPoints.chronicles] as [string, boolean, number]]
      : []),
  ];
  const secretsEnrolled = Object.values(network.secretLegendaries)
    .filter((progress) => progress.status === "enrolled").length;
  const gadgetMasteries = Object.values(network.gadgetMastery ?? {})
    .reduce((total, rarities) => total + (rarities?.length ?? 0), 0);
  const keeps: [string, string][] = [
    ...(network.superbaTournament ? [["Torneo della Superba", ""] as [string, string]] : []),
    ...(state.secretUpgradeDiscoveries.includes("project-x") ? [["Corso X", "1 €"] as [string, string]] : []),
    ["Ludodex", `${getDiscoveredLegendaryIds(state).size}/${LUDODEX_LEGENDARIES.length}`],
    ...(secretsEnrolled > 0 ? [["Leggendari Segreti", `${secretsEnrolled}`] as [string, string]] : []),
    ...(gadgetMasteries > 0 ? [["Maestria dei gadget", `${gadgetMasteries}`] as [string, string]] : []),
    ["Traguardi", `${state.achievements.length}/${ACHIEVEMENT_TOTAL}`],
  ];

  const keepsPanel = (
    <section className="network-panel" aria-labelledby="network-keeps-title" data-tutorial-region="network-keeps">
      <h2 id="network-keeps-title">Resta per sempre</h2>
      <ul className="network-keeps">
        {keeps.map(([name, value]) => <li key={name}>{name}{value ? <b> {value}</b> : null}</li>)}
      </ul>
      <small className="network-note">Conservi le sedi, la rendita del Network, i potenziamenti permanenti e i punti Reputazione non spesi.</small>
      <h2>Cosa riparte da zero</h2>
      <small className="network-note">La nuova scuola inizia senza Fama e senza fondi. Dovrai trovare nuovi iscritti e collaboratori e riacquistare gli Upgrade non permanenti. Per aprire un’altra sede dovrai vincere di nuovo l’Accademico.</small>
      {state.contacts.some(contact => contact.status === "enrolled" && contact.specialProfileId) && (
        <small className="network-note">Ti seguirà un Leggendario scelto a caso tra gli iscritti, senza i progressi di allenamento.</small>
      )}
    </section>
  );

  return (
    <div className="network-columns" id="network-details">
      {!outlookAction && keepsPanel}
      <section className="network-panel network-ready" aria-labelledby="network-ready-title" data-tutorial-region={outlookAction ? "network-ready" : undefined}>
        <h2 id="network-ready-title">{outlookAction ? "Se fondi ora" : "Come ottieni i punti"}</h2>
        {titled ? (
          <dl className="network-balance">
            <div><dt>Punti non spesi</dt><dd>{formatStat(network.reputation)}</dd></div>
            <div><dt>Nuovi punti alla fondazione</dt><dd>+{formatStat(preview.points)}</dd></div>
            <div><dt>Totale da spendere</dt><dd>{formatStat(network.reputation + preview.points)}</dd></div>
          </dl>
        ) : (
          <p className="network-note">Per fondare serve prima un titolo all'Accademico con questa scuola.</p>
        )}
        <ul className="network-points">
          <li className={titled ? "is-done" : undefined}>
            <span>Titolo all'Accademico<small>{titled ? "Arena o Stile, vinto" : "Vinci un Torneo Accademico con questa scuola"}</small></span>
            <b>+{GAME_CONFIG.reputationAcademyTitlePoints}</b>
          </li>
          <li className={preview.nationalWin ? "is-done" : "is-open"}>
            <span>Titolo nazionale<small>{preview.nationalWin
              ? "Bonus incluso per la vittoria in Arena o Stile"
              : "Per il bonus, vinci il Nazionale in Arena o Stile prima di fondare."}</small></span>
            <b>{preview.nationalWin ? `+${GAME_CONFIG.reputationNationalTitlePoints}` : `+${GAME_CONFIG.reputationNationalTitlePoints} possibili`}</b>
          </li>
          <li className={preview.famePoints > 0 ? "is-done" : undefined}>
            <span>Fama {formatStat(state.school.fame)}<small>il prossimo punto a {formatStat(nextFamePoint)}</small></span>
            <b>+{preview.famePoints}</b>
          </li>
          {tournaments.map(([name, won, value]) => (
            <li key={name} className={won ? "is-done" : "is-open"}>
              <span>{name}</span>
              <b>{won ? `+${value}` : `+${value} possibili`}</b>
            </li>
          ))}
          {preview.letterPoints > 0 ? (
            <li className="is-done">
              <span>Lettere di raccomandazione</span>
              <b>+{preview.letterPoints}</b>
            </li>
          ) : null}
          {preview.councilDoubled ? (
            <li className="is-done">
              <span>Gran Consiglio<small>il totale vale doppio</small></span>
              <b>×2</b>
            </li>
          ) : null}
        </ul>
        {outlookAction}
      </section>

      <section className="network-panel" aria-labelledby="network-upgrades-title" data-tutorial-region="network-upgrades">
        <h2 id="network-upgrades-title">Potenziamenti <small>Fino a {GAME_CONFIG.reputationUpgradeMaxLevel} punti per ramo</small></h2>
        <div className="network-dials">
          {REPUTATION_UPGRADE_IDS.map((id) => {
            const level = getReputationLevel(state, id);
            return (
              <div key={id} className="network-dial" title={`${REPUTATION_UPGRADES[id].description} · ${formatReputationEffect(id, 1)} per punto`}>
                <svg viewBox="0 0 54 54" aria-hidden="true">
                  <circle className="track" cx="27" cy="27" r="22" />
                  <circle className="value" cx="27" cy="27" r="22" strokeDasharray={`${(DIAL * level) / GAME_CONFIG.reputationUpgradeMaxLevel} ${DIAL}`} />
                  <text x="27" y="31" textAnchor="middle">{level}</text>
                </svg>
                <span>{REPUTATION_UPGRADES[id].label}</span>
                <small>{formatReputationEffect(id, level)}</small>
                {/* Outlook draws a row with a bar instead of the ring (06/10): hidden in Onde. */}
                <em className="network-dial-desc">{REPUTATION_UPGRADES[id].description}</em>
                <em className="network-dial-level">{level}/{GAME_CONFIG.reputationUpgradeMaxLevel}</em>
                <em className="network-dial-bar" aria-hidden="true">
                  <i style={{ width: `${(level / GAME_CONFIG.reputationUpgradeMaxLevel) * 100}%` }} />
                </em>
              </div>
            );
          })}
        </div>
        <p className="network-rent">
          <span>Rendita del Network<small>da scuole che non devi più gestire</small></span>
          <b>{formatCurrency(getMonthlyNetworkRent(state))}/mese</b>
        </p>
      </section>

      {outlookAction && keepsPanel}
    </div>
  );
}
