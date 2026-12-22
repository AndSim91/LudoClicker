import { Check, RotateCcw, Sparkles } from "lucide-react";
import { ACHIEVEMENT_TOTAL } from "../../content/achievements";
import { LUDODEX_LEGENDARIES } from "../../content/ludowiki";
import { formatFollowerTransferRange } from "../../content/social";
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

export type NetworkPanel = "keeps" | "points" | "upgrades";

interface DetailProps {
  state: GameState;
  preview: PrestigeReputationPreview;
  outlookAction?: React.ReactNode;
}

function SchoolKeeps({ state }: { state: GameState }) {
  const network = state.network;
  const secretsEnrolled = Object.values(network.secretLegendaries)
    .filter((progress) => progress.status === "enrolled").length;
  const gadgetMasteries = Object.values(network.gadgetMastery ?? {})
    .reduce((total, rarities) => total + (rarities?.length ?? 0), 0);
  const keeps: [string, string][] = [
    ...(state.school.followersAtFoundation && state.school.followersAtFoundation < state.school.followers
      ? [["Già fedeli al Network", formatStat(state.school.followersAtFoundation)] as [string, string]]
      : []),
    ...(state.school.followers > 0
      ? [["Follower alla prossima apertura", formatFollowerTransferRange(state.school)] as [string, string]]
      : []),
    ...(network.superbaTournament ? [["Torneo della Superba", ""] as [string, string]] : []),
    ...(state.secretUpgradeDiscoveries.includes("project-x") ? [["Corso X", "1 €"] as [string, string]] : []),
    ["Ludodex", `${getDiscoveredLegendaryIds(state).size}/${LUDODEX_LEGENDARIES.length}`],
    ...(secretsEnrolled > 0 ? [["Leggendari Segreti", `${secretsEnrolled}`] as [string, string]] : []),
    ...(gadgetMasteries > 0 ? [["Maestria dei gadget", `${gadgetMasteries}`] as [string, string]] : []),
    ["Traguardi", `${state.achievements.length}/${ACHIEVEMENT_TOTAL}`],
  ];

  return (
    <section className="network-panel network-retained" aria-labelledby="network-keeps-title" data-tutorial-region="network-keeps">
      <div>
        <h2 id="network-keeps-title"><Check size={17} aria-hidden />Conservi</h2>
        <p>Le sedi autonome e la loro rendita, i punti Reputazione non spesi, i potenziamenti permanenti, il Ludodex e i traguardi.</p>
        <ul className="network-keeps">
          {keeps.map(([name, value]) => <li key={name}>{name}{value ? <b> {value}</b> : null}</li>)}
        </ul>
      </div>
      <div>
        <h2><RotateCcw size={17} aria-hidden />Riparti da zero</h2>
        <p>Fama e fondi tornano a zero. Dovrai trovare nuovi iscritti e collaboratori, riacquistare gli Upgrade non permanenti e vincere di nuovo l’Accademico per aprire un’altra sede.</p>
        {state.contacts.some(contact => contact.status === "enrolled" && contact.specialProfileId) && (
          <p>Ti seguirà un Leggendario scelto a caso tra gli iscritti, senza i progressi di allenamento.</p>
        )}
      </div>
    </section>
  );
}

function ReputationBreakdown({ state, preview, outlookAction }: DetailProps) {
  const network = state.network;
  const titled = hasPrestigeTitle(state);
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

  return (
    <section className="network-panel network-ready" aria-labelledby="network-ready-title" data-tutorial-region={outlookAction ? "network-ready" : undefined}>
      <h2 id="network-ready-title">{outlookAction ? "Se fondi ora" : "Come ottieni i punti"}</h2>
      {titled ? (
        <dl className="network-balance">
          <div><dt>Reputazione non spesa</dt><dd>{formatStat(network.reputation)}</dd></div>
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
            <span>Gran Consiglio<small>i nuovi punti valgono doppio</small></span>
            <b>×2</b>
          </li>
        ) : null}
      </ul>
      {outlookAction}
    </section>
  );
}

function PermanentUpgrades({ state, preview }: DetailProps) {
  return (
    <section className="network-panel network-benefits" aria-labelledby="network-upgrades-title" data-tutorial-region="network-upgrades">
      <h2 id="network-upgrades-title"><Sparkles size={17} aria-hidden />Potenziamenti permanenti</h2>
      <p>Durante la fondazione scegli come usare la Reputazione. Ogni ramo può ricevere fino a {GAME_CONFIG.reputationUpgradeMaxLevel} punti.</p>
      <dl>
        {REPUTATION_UPGRADE_IDS.map(id => {
          const level = getReputationLevel(state, id);
          const { label, description } = REPUTATION_UPGRADES[id];
          return (
            <div key={id}>
              <dt>{label}{level > 0 && <small>Livello {level} · {formatReputationEffect(id, level)}</small>}</dt>
              <dd>{id === "enrollment" ? `${formatReputationEffect(id, 1)} per punto`
                : id === "writing" ? description : `${formatReputationEffect(id, 1)} ${description}`}</dd>
            </div>
          );
        })}
        <div>
          <dt>Rendita del Network<small>{formatCurrency(getMonthlyNetworkRent(state))}/mese</small></dt>
          <dd>+{formatCurrency(Math.round(preview.rentPerPoint))} al mese per punto speso</dd>
        </div>
      </dl>
    </section>
  );
}

function OutlookUpgrades({ state }: { state: GameState }) {
  return (
    <section className="network-panel" aria-labelledby="network-upgrades-title" data-tutorial-region="network-upgrades">
      <h2 id="network-upgrades-title">Potenziamenti <small>Fino a {GAME_CONFIG.reputationUpgradeMaxLevel} punti per ramo</small></h2>
      <div className="network-dials">
        {REPUTATION_UPGRADE_IDS.map((id) => {
          const level = getReputationLevel(state, id);
          return (
            <div key={id} className={id === "enrollment" ? "network-dial network-dial-renewal" : "network-dial"} title={`${REPUTATION_UPGRADES[id].description} · ${formatReputationEffect(id, 1)} per punto`}>
              <span>{REPUTATION_UPGRADES[id].label}</span>
              <small>{formatReputationEffect(id, level)}</small>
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
  );
}

export function NetworkDetails({ panel, ...props }: DetailProps & { panel?: NetworkPanel }) {
  return (
    <div id="network-details" className={panel ? "network-extra" : "network-columns"}>
      {(!panel || panel === "points") && <ReputationBreakdown {...props} />}
      {!panel && <OutlookUpgrades state={props.state} />}
      {panel === "upgrades" && <PermanentUpgrades {...props} />}
      {(!panel || panel === "keeps") && <SchoolKeeps state={props.state} />}
    </div>
  );
}
