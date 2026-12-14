import { Icon } from "../../components/common/Icon";
import { getSchoolYear } from "../../game/calendar";
import { GAME_CONFIG } from "../../game/config";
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
  return (
    <section className="reptile-panel reptile-staff" aria-labelledby="reptile-staff-title">
      <header className="reptile-panel-heading">
        <div>
          <span className="reptile-section-kicker">Carico di lavoro</span>
          <h3 id="reptile-staff-title">I settori della scuola</h3>
        </div>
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
  state, outlook, onOrganize, onOpenSchool,
}: {
  state: GameState;
  outlook: ReptileOutlook;
  onOrganize: () => void;
  onOpenSchool?: () => void;
}) {
  const stuck = outlook.bars.filter((entry) => entry.stuck);
  const missing = stuck.map((entry) => REPTILE_SECTOR_LABELS[entry.sector]).join(", ");
  const required = getReptileTeamCount(state.tournaments.reptile.fameXp) * 2;
  const free = getAvailableSwords(state.equipment);
  const cost = GAME_CONFIG.reptileVenueCost;
  const refund = Math.round(cost * GAME_CONFIG.reptileCancelRefundShare);
  const month = outlook.tournamentMonth;
  return (
    <section className="reptile-panel reptile-planning" aria-labelledby="reptile-organize-title" data-tutorial-region="reptile-preparation">
      <header className="reptile-panel-heading">
        <div>
          <span className="reptile-section-kicker">Nuova edizione</span>
          <h3 id="reptile-organize-title">Prima di prenotare il palazzetto</h3>
        </div>
      </header>
      <div className={`reptile-check${stuck.length ? " is-blocked" : ""}`}>
        <Icon name="people" />
        <div>
          <strong>{stuck.length ? `Senza incaricati · ${missing}` : "Tutti i settori sono coperti"}</strong>
          <p>
            {month === undefined
              ? "Puoi prenotare ora. Il torneo resterà in sospeso finché ci saranno settori scoperti."
              : `Al ritmo attuale la gara è prevista a luglio dell’anno scolastico ${getSchoolYear(month)}. Se la preparazione ritarda, si passa al luglio successivo.`}
          </p>
          {stuck.length > 0 && onOpenSchool && (
            <button type="button" className="text-button" onClick={onOpenSchool}>Gestisci collaboratori</button>
          )}
        </div>
      </div>
      <div className={`reptile-check${free < required ? " is-warning" : ""}`}>
        <Icon name="wrench" />
        <div>
          <strong>Spade libere oggi · {free} su {required}</strong>
          <p>{free < required
            ? `${free + 1 === required ? "Ne manca una" : `Ne mancano ${required - free}`}. La gara può svolgersi, ma se mancheranno anche a luglio la resa sarà più bassa.`
            : "Hai abbastanza spade per tutte le coppie. Conta la disponibilità il giorno della gara."}</p>
        </div>
      </div>
      <footer className="reptile-booking">
        <p>Affitto <b>{formatReptileEuros(cost)}</b> · Rimborso in caso di annullamento <b>{formatReptileEuros(refund)}</b></p>
        <button type="button" className="primary" disabled={!canOrganizeReptile(state)} onClick={onOrganize}>
          {stuck.length ? "Organizza comunque" : "Organizza"} · {formatReptileEuros(cost)}
        </button>
        {state.school.euros < cost && (
          <span className="reptile-action-note">Fondi insufficienti. Hai {formatReptileEuros(state.school.euros)}.</span>
        )}
      </footer>
    </section>
  );
}
