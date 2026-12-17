import { ChartNoAxesColumnIncreasing, ClipboardList, FileText, TrendingUp, Trophy } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";

import { getFormDefinition } from "../../content/forms";
import { TOURNAMENT_DEFINITIONS } from "../../content/tournaments";
import {
  ANNUAL_SUBJECT_LABELS, ANNUAL_SUBJECTS, describeAnnualSubjects, getAnnualYearData,
  getBestTournament, type AnnualYearData,
} from "../../game/annualReport";
import { getGameMonthName } from "../../game/calendar";
import type { AnnualPlanSummary, GameState, TournamentLevel } from "../../game/types";
import { formatCurrency, formatStat } from "../../shared/formatters";
import { describeSchoolYear } from "./annualLabels";
import { AnnualOverview } from "./AnnualOverview";
import { PagellaPage } from "./PagellaPage";
import { ReviewWindow, type PlanningToggle } from "./ReviewWindow";

const TOURNAMENT_MONTHS: Partial<Record<TournamentLevel, string>> = {
  champions: "Novembre",
  school: "Dicembre",
  academy: "Aprile",
  national: "Giugno",
};

function Progress({ state, data }: { state: GameState; data: AnnualYearData }) {
  const texts = describeAnnualSubjects(state, data);
  const graded = state.annual?.report?.schoolYear === data.schoolYear;
  return (
    <section className="review-panel">
      <h3><TrendingUp />Risultati per materia</h3>
      <dl className="review-progress">
        {ANNUAL_SUBJECTS.map((subject) => (
          <div key={subject}><dt>{ANNUAL_SUBJECT_LABELS[subject]}</dt><dd>{texts[subject]}</dd></div>
        ))}
      </dl>
      <p>{graded ? "La pagella di luglio è già disponibile. Qui i dati continuano ad aggiornarsi fino ad agosto."
        : "I voti saranno disponibili a inizio luglio, nella pagella."}</p>
    </section>
  );
}

function YearTournaments({ data }: { data: AnnualYearData }) {
  const best = getBestTournament(data);
  return (
    <section className="review-panel">
      <h3><Trophy />Tornei disputati</h3>
      {data.tournaments.length === 0 ? <p>Nessun torneo disputato quest’anno.</p> : (
        <div className="annual-tournaments">
          {data.tournaments.map(({ result, place }) => (
            <div key={result.id} className="annual-tournament">
              <span className="month">{TOURNAMENT_MONTHS[result.level]}</span>
              <span className="name">
                {TOURNAMENT_DEFINITIONS[result.level].label}
                {result.level === "school" && <small>Escluso dal voto</small>}
                {best?.result.id === result.id && <small>Miglior risultato valido per la pagella</small>}
              </span>
              <span className={`annual-pill${place === 1 ? " is-win" : place <= 3 ? " is-podium" : ""}`}>
                {Number.isFinite(place) ? `${place}° posto` : "Fuori classifica"}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PlanSummary({ plan }: { plan: AnnualPlanSummary }) {
  const courses = plan.courses.map((course) =>
    `${course.track === "technician" ? "Corso Tecnici" : "Corso Istruttori"} · ${getFormDefinition(course.formId)?.longName ?? course.formId}${course.count > 1 ? ` ×${course.count}` : ""}`);
  const bought = plan.swordsBought === 1 ? "1 spada nuova" : `${formatStat(plan.swordsBought)} spade nuove`;
  const swords = [plan.repaired ? "Riparazione spade" : "", plan.swordsBought > 0 ? bought : ""].filter(Boolean);
  return (
    <div className="annual-readonly">
      <div><b>Spesa totale</b><span>{formatCurrency(plan.spent)}</span></div>
      {plan.borrowed > 0 ? <div><b>Prestito iniziale</b><span>{formatCurrency(plan.borrowed)} in 12 rate</span></div> : null}
      <div><b>SIS</b><span>{courses.length ? courses.join(", ") : "Nessun corso"}</span></div>
      <div><b>Spade</b><span>{swords.length ? swords.join(", ") : "Nessuna spesa"}</span></div>
      {plan.upgrades ? <div><b>Upgrade</b><span>{plan.upgrades} {plan.upgrades === 1 ? "livello" : "livelli"}</span></div> : null}
    </div>
  );
}

function periodLabel(data: AnnualYearData) {
  const start = getGameMonthName(data.start.month);
  const end = getGameMonthName(data.now.month);
  const year = data.schoolYear === 0 ? "Anno iniziale" : `Anno ${data.schoolYear}`;
  return `${year} · ${start === end ? start : start + " – " + end}`;
}

/** Read-only report opened from Scuola. Only the July flow can edit a plan. */
export function AnnualReportLayer({ state, now, onClose, planningToggle }: {
  state: GameState;
  now: number;
  onClose: () => void;
  planningToggle?: PlanningToggle;
}) {
  const report = state.annual?.report;
  const data = useMemo(() => getAnnualYearData(state, now), [state, now]);
  const [active, setActive] = useState(0);
  const [showPlan, setShowPlan] = useState(false);
  const archived = active === 3 && report;
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    if (element.showModal) element.showModal();
    else element.setAttribute("open", "");
    element.focus();
    return () => element.close?.();
  }, []);
  const tabs = [
    { label: "Panoramica", icon: ChartNoAxesColumnIncreasing },
    { label: "Andamento", icon: TrendingUp },
    { label: "Tornei", icon: Trophy },
    ...(report ? [{ label: "Ultima pagella", icon: FileText }] : []),
  ];
  return (
    <dialog ref={dialog} className="annual-layer is-review" aria-labelledby="annual-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <ReviewWindow
        title="Report annuale"
        subtitle={archived ? `Pagella ${describeSchoolYear(archived)}` : periodLabel(data)}
        tabs={tabs} active={active} onSelect={(index) => { setActive(index); setShowPlan(false); }}
        planningToggle={planningToggle}
        footer={<>
          {archived && (archived.plan ? (
            <button type="button" className="review-history" onClick={() => setShowPlan(!showPlan)}>
              {showPlan ? <><FileText />Torna alla pagella</> : <><ClipboardList />Piano di luglio</>}
            </button>
          ) : <span className="review-no-plan">Nessun piano confermato.</span>)}
          <button type="button" className="review-close" aria-keyshortcuts="Escape" onClick={onClose}>
            <kbd aria-hidden="true">Esc</kbd> Chiudi e riprendi
          </button>
        </>}
      >
        {active === 0 && <AnnualOverview data={data} />}
        {active === 1 && <Progress state={state} data={data} />}
        {active === 2 && <YearTournaments data={data} />}
        {archived && (showPlan && archived.plan ? (
          <section className="review-panel review-archive">
            <h3><ClipboardList />Riepilogo del piano di luglio</h3>
            <PlanSummary plan={archived.plan} />
          </section>
        ) : <PagellaPage report={archived} />)}
      </ReviewWindow>
    </dialog>
  );
}
