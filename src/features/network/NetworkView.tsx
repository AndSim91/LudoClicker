import { usePhoneBack } from "../../shared/usePhoneBack";
import { useEffect, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { ACHIEVEMENT_TOTAL } from "../../content/achievements";
import { LUDODEX_LEGENDARIES } from "../../content/ludowiki";
import { GAME_CONFIG } from "../../game/config";
import { useGameStateSlices } from "../../game/GameStateContext";
import { canFoundSchool, hasPrestigeTitle } from "../../game/progression";
import {
  REPUTATION_UPGRADES,
  REPUTATION_UPGRADE_IDS,
  formatReputationEffect,
  getMonthlyNetworkRent,
  getPrestigeReputationPreview,
  getReputationLevel,
  type ReputationSpending,
  getFameForReputationPoint,
} from "../../game/reputation";
import { getReptileTournamentName } from "../../game/reptileUnlock";
import type { GameState, SchoolFoundationDetails } from "../../game/types";
import { formatCurrency, formatStat } from "../../shared/formatters";
import { getDiscoveredLegendaryIds } from "../ludowiki/ludodexPresentation";
import { FoundationDialog } from "./FoundationDialog";
import { NetworkMap } from "./NetworkMap";
import { CareerProgress } from "./CareerProgress";

const DIAL = 2 * Math.PI * 22;

export function NetworkView({
  state: stateOverride,
  onFoundSchool,
  onFoundationOpenChange,
  onOpenCthulhu,
}: {
  state?: GameState;
  onFoundSchool: (details: SchoolFoundationDetails, spending: ReputationSpending) => void;
  onFoundationOpenChange?: (open: boolean) => void;
  onOpenCthulhu?: () => void;
}) {
  const state = useGameStateSlices(
    ["network", "school", "tournaments", "contacts", "collaborators", "upgrades", "legendaryCollaborators", "achievements", "secretUpgradeDiscoveries", "finale"],
    stateOverride,
  );
  const [founding, setFounding] = useState(false);
  usePhoneBack(founding, () => setFounding(false));
  useEffect(() => {
    onFoundationOpenChange?.(founding);
    return () => onFoundationOpenChange?.(false);
  }, [founding, onFoundationOpenChange]);

  const titled = hasPrestigeTitle(state);
  const ready = canFoundSchool(state);
  const preview = getPrestigeReputationPreview(state);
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

  return (
    <main className="overview-view network-view">
      <header>
        <Icon name="network" />
        <div>
          <h1>Network delle Onde</h1>
          <p>{network.schoolCount === 0 ? "Una sede, per ora. Ogni fondazione rafforza le scuole successive." : `${formatStat(network.schoolCount + 1)} sedi, una sola Reputazione.`}</p>
        </div>
        <div className="network-reputation">
          <b>{formatStat(network.reputation)}</b>
          <small>Reputazione non spesa</small>
        </div>
      </header>

      <NetworkMap
        key={network.schoolCount}
        schools={network.schools}
        schoolCount={network.schoolCount}
        completed={state.finale?.completato}
        current={{ name: state.school.name, city: state.school.city, fame: state.school.fame }}
      />

      <CareerProgress state={state} onOpenCthulhu={onOpenCthulhu} />

      <div className="network-columns">
        <section className="network-panel network-ready" aria-labelledby="network-ready-title" data-tutorial-region="network-ready">
          <h2 id="network-ready-title">Se fondi ora</h2>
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
          <button type="button" className="network-found" data-tutorial-region="network-found" disabled={!ready} onClick={() => setFounding(true)}>
            Fonda una nuova scuola…
          </button>
          {titled && !ready ? <small className="network-note">Completa prima la prova del Leggendario in corso.</small> : null}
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

        <section className="network-panel" aria-labelledby="network-keeps-title" data-tutorial-region="network-keeps">
          <h2 id="network-keeps-title">Resta per sempre</h2>
          <ul className="network-keeps">
            {keeps.map(([name, value]) => <li key={name}>{name}{value ? <b> {value}</b> : null}</li>)}
          </ul>
          <small className="network-note">Conservi anche i punti di Reputazione non spesi. La Fama riparte da zero.</small>
        </section>
      </div>

      {founding ? (
        <FoundationDialog
          state={state}
          preview={preview}
          onCancel={() => setFounding(false)}
          onConfirm={(details, spending) => {
            setFounding(false);
            onFoundSchool(details, spending);
          }}
        />
      ) : null}
    </main>
  );
}
