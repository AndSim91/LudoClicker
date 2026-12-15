import { Icon } from "../../components/common/Icon";
import { getSchoolYear } from "../../game/calendar";
import { GAME_CONFIG } from "../../game/config";
import { isDebtBlocked } from "../../game/debt";
import { getAvailableSwords } from "../../game/equipment";
import {
  REPTILE_BASE_LOADS,
  REPTILE_SECTOR_LABELS,
  canOrganizeReptile,
  getReptileTeamCount,
  type ReptileOutlook,
} from "../../game/reptilePreparation";
import type { GameState, ReptileSector } from "../../game/types";
import { REPTILE_SECTOR_ICONS, REPTILE_SECTOR_ROLES, formatReptileEuros } from "./reptileUi";
import { ReptileAssignment, type AssignReptileStaff } from "./ReptileAssignment";

function LoadMeter({ sector }: { sector: ReptileSector }) {
  const maximum = Math.max(...Object.values(REPTILE_BASE_LOADS));
  const filled = Math.max(1, Math.round((REPTILE_BASE_LOADS[sector] / maximum) * 5));
  return (
    <span className="reptile-load" aria-label={`Carico ${filled} su 5`}>
      {[1, 2, 3, 4, 5].map((index) => <i key={index} className={index <= filled ? "is-on" : ""} />)}
    </span>
  );
}

export function ReptileStaff({ outlook }: { outlook: ReptileOutlook }) {
  const staffed = outlook.bars.filter((entry) => !entry.stuck).length;
  return (
    <section className="reptile-panel reptile-staff" aria-labelledby="reptile-staff-title">
      <header className="reptile-panel-heading">
        <div>
          <span className="reptile-section-kicker">Carico di lavoro</span>
          <h3 id="reptile-staff-title">I settori della scuola</h3>
        </div>
        <span className="reptile-count-mark">{staffed} / {outlook.bars.length} coperti</span>
      </header>
      <div className="reptile-bars">
        {outlook.bars.map(({ sector, rate, stuck }) => (
          <div key={sector} className={`reptile-bar-row${stuck ? " is-stuck" : ""}`}>
            <span className="reptile-bar-glyph"><Icon name={REPTILE_SECTOR_ICONS[sector]} /></span>
            <b>{REPTILE_SECTOR_LABELS[sector]}</b>
            <span className="reptile-bar-meta">
              <strong>{stuck ? "Scoperto" : `${rate.assigned} al lavoro`}</strong>
              <LoadMeter sector={sector} />
            </span>
            <small>{REPTILE_SECTOR_ROLES[sector]}</small>
          </div>
        ))}
      </div>
      <p className="reptile-inline-note">
        Ogni settore dedica metà del lavoro al torneo e tutto il tempo libero. Chi è senza incarico
        aiuta il settore più indietro, purché ci sia già qualcuno assegnato.
      </p>
    </section>
  );
}

export function ReptilePlanning({
  state, outlook, onOrganize, onOpenSchool, onAssign,
}: {
  state: GameState;
  outlook: ReptileOutlook;
  onOrganize: () => void;
  onOpenSchool?: () => void;
  onAssign?: AssignReptileStaff;
}) {
  const stuck = outlook.bars.filter((entry) => entry.stuck);
  const missing = stuck.map((entry) => REPTILE_SECTOR_LABELS[entry.sector]).join(", ");
  const required = getReptileTeamCount(state.tournaments.reptile.fameXp) * 2;
  const free = getAvailableSwords(state.equipment);
  const cost = GAME_CONFIG.reptileVenueCost;
  const canBook = canOrganizeReptile(state);
  const refund = Math.round(cost * GAME_CONFIG.reptileCancelRefundShare);
  const month = outlook.tournamentMonth;
  return (
    <section className="reptile-panel reptile-planning" aria-labelledby="reptile-organize-title" data-tutorial-region="reptile-preparation">
      <header className="reptile-panel-heading">
        <div>
          <span className="reptile-section-kicker">Nuova edizione</span>
          <h3 id="reptile-organize-title">Prenota il palazzetto</h3>
        </div>
      </header>
      <div className={`reptile-check${stuck.length ? " is-blocked" : ""}`}>
        <Icon name="people" />
        <div>
          <strong>{stuck.length ? `Senza incaricati · ${missing}` : "Tutti i settori sono coperti"}</strong>
          <p>
            {month === undefined
              ? `${canBook ? "Puoi già prenotare. " : ""}La data resta in sospeso finché ci sono settori scoperti.`
              : `Al ritmo attuale la gara è prevista a luglio dell’anno scolastico ${getSchoolYear(month)}. Se ritardi, slitta di un anno.`}
          </p>
          {stuck.length > 0 && <ReptileAssignment state={state} missing={stuck} onAssign={onAssign} onOpenSchool={onOpenSchool} />}
        </div>
      </div>
      <div className={`reptile-check${free < required ? " is-warning" : ""}`}>
        <Icon name="wrench" />
        <div>
          <strong>Spade libere oggi · {free} su {required}</strong>
          <p>{free < required
            ? `${free + 1 === required ? "Ne manca una" : `Ne mancano ${required - free}`}. La resa cala solo se il giorno della gara le spade non bastano.`
            : "Hai abbastanza spade per tutte le coppie. Conta la disponibilità il giorno della gara."}</p>
        </div>
      </div>
      <footer className="reptile-booking">
        <div className="reptile-budget">
          {canBook && <span>Dopo l’affitto <b>{formatReptileEuros(state.school.euros - cost)}</b></span>}
          <span>Se annulli recuperi <b>{formatReptileEuros(refund)}</b></span>
        </div>
        <button type="button" className="primary" disabled={!canBook} onClick={onOrganize}>
          {stuck.length ? "Organizza comunque" : "Organizza"} · {formatReptileEuros(cost)}
        </button>
        {isDebtBlocked(state) ? (
          <span className="reptile-action-note">Salda il debito scaduto per prenotare il palazzetto.</span>
        ) : state.school.euros < cost && (
          <span className="reptile-action-note">Fondi insufficienti. Hai {formatReptileEuros(state.school.euros)}.</span>
        )}
      </footer>
    </section>
  );
}
