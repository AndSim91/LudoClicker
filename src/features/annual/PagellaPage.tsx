import {
  ArrowRight, CalendarDays, ChevronDown, Coins, FileText, GraduationCap, Info,
  Layers, RefreshCw, Swords, Trophy, UsersRound,
} from "lucide-react";
import type { SyntheticEvent } from "react";

import { TOURNAMENT_DEFINITIONS } from "../../content/tournaments";
import { ANNUAL_SUBJECT_LABELS } from "../../game/annualReport";
import { getGameMonthName } from "../../game/calendar";
import type { AnnualHighlight, AnnualPlacement, AnnualReport, AnnualSubject } from "../../game/types";
import { formatStat, formatVote, formatWholeCurrency } from "../../shared/formatters";
import { ReviewWindow, type PlanningToggle } from "./ReviewWindow";

const SUBJECT_ICONS = {
  enrollment: UsersRound, loyalty: RefreshCw, teaching: GraduationCap,
  tournaments: Trophy, administration: Layers, finances: Coins,
};

const EXPLANATIONS: Record<AnnualSubject, string> = {
  enrollment: "Contano i nuovi iscritti. Nei primi tre anni le soglie sono più basse. Una variazione di almeno il 25% sposta il voto di un livello.",
  loyalty: "Conta la quota di iscritti rimasti. Una differenza di almeno 5 punti percentuali sposta il voto di un livello. Nell’anno iniziale non c’è voto.",
  teaching: "Le Forme insegnate per iscritto sono rapportate a 12 mesi, contando solo quelli con le Forme attive. Una variazione di almeno il 25% sposta il voto di un livello.",
  tournaments: "Conta il miglior risultato, tenendo conto del livello del torneo e del piazzamento. Il Torneo Scolastico è escluso.",
  administration: "Meno prove si annullano, meglio è. Una differenza di almeno 3 punti percentuali sposta il voto di un livello. Se oltre un quarto delle spade è danneggiato, perdi un livello.",
  finances: "Conta la crescita delle entrate medie mensili. Senza una media precedente utile si confrontano gli ultimi due mesi con i primi due. Un blocco per debiti abbassa il voto.",
};

function valueLabel(subject: AnnualSubject, value?: number, placement?: AnnualPlacement) {
  if (subject === "tournaments") {
    if (!placement) return "—";
    const name = TOURNAMENT_DEFINITIONS[placement.level].label.replace(/^Torneo | Alpha$/g, "");
    return `${placement.place}° ${name}`;
  }
  if (value === undefined) return "—";
  switch (subject) {
    case "enrollment": return `${formatStat(value)} ${value === 1 ? "nuovo" : "nuovi"}`;
    case "loyalty": return `${Math.round(value * 100)}%`;
    case "teaching": return `${formatVote(value)} Forme per iscritto`;
    case "administration": return `${Math.round(value * 100)}% prove annullate`;
    case "finances": return `${formatWholeCurrency(value)} al mese`;
  }
}

function revealDetails({ currentTarget }: SyntheticEvent<HTMLDetailsElement>) {
  if (currentTarget.open) currentTarget.scrollIntoView?.({ block: "nearest" });
}

function Highlight({ highlight }: { highlight: AnnualHighlight }) {
  const title = highlight.category === 2 ? highlight.title.split(": ")[0] : highlight.title;
  const more = title !== highlight.title || highlight.mentions.length > 0;
  const banner = (
    <span className="review-banner">
      <img alt="" src="/assets/annual-trophy.webp" />
      <span>
        <b>{highlight.month ? getGameMonthName(highlight.month) : "Il dato dell’anno"}</b>
        <strong>{title}</strong>
      </span>
      {more && <ChevronDown />}
    </span>
  );
  return (
    <div className="review-highlight" data-tutorial-region="planning-highlight">
      {more ? (
        <details onToggle={revealDetails}>
          <summary>{banner}</summary>
          {title !== highlight.title && <p>{highlight.title}</p>}
          {highlight.mentions.map((mention) => <p key={mention}>{mention}</p>)}
        </details>
      ) : banner}
    </div>
  );
}

function yearLabel(year: number) {
  return year === 0 ? "Anno iniziale" : `Anno ${year}`;
}

export function PagellaPage({ report }: { report: AnnualReport }) {
  const compare = Boolean(report.previousNumbers || report.previousGrades);
  return (
    <>
      {report.highlight && <Highlight highlight={report.highlight} />}
      <div className={`review-grades${compare ? " has-previous" : ""}`} data-tutorial-region="planning-grades">
        <div className="review-row review-labels">
          <span>Materia</span>
          {compare && <span>{yearLabel(report.schoolYear - 1)}</span>}
          <span>{yearLabel(report.schoolYear)}</span>
          <span>Voto</span>
        </div>
        {report.grades.map(({ subject, grade, text }) => {
          const Icon = SUBJECT_ICONS[subject];
          const previous = report.previousGrades?.[subject];
          const current = valueLabel(subject, report.numbers?.[subject], report.placement);
          return (
            <details key={subject} onToggle={revealDetails}>
              <summary className="review-row">
                <strong><Icon />{ANNUAL_SUBJECT_LABELS[subject]}</strong>
                <span className="review-values">
                  {compare && (
                    <span>
                      <small>{yearLabel(report.schoolYear - 1)}</small>
                      {valueLabel(subject, report.previousNumbers?.[subject], report.previousPlacement)}
                    </span>
                  )}
                  <span>
                    <small>{yearLabel(report.schoolYear)}</small>
                    {current !== "—" ? current : grade ? "Vedi dettagli" : "Senza voto"}
                  </span>
                </span>
                <span className="review-votes">
                  {compare && <><span aria-label={`Voto precedente ${previous ?? "assente"}`}>{previous ?? "—"}</span><ArrowRight /></>}
                  <b className={`review-vote grade-${grade ?? "none"}`} aria-label={grade ? `Voto ${grade}` : "Senza voto"}>
                    {grade ?? "—"}
                  </b>
                </span>
                <ChevronDown />
              </summary>
              <div className="review-detail"><b>{text}</b><p>{EXPLANATIONS[subject]}</p></div>
            </details>
          );
        })}
      </div>
      <details className="review-help" onToggle={revealDetails}>
        <summary><Info />Come si calcolano i voti?</summary>
        <p>La scala va da A (massimo) a E (minimo). Il confronto vale solo con l’anno precedente della stessa scuola.
          Apri una materia per vedere i dati e i criteri. Un trattino indica un dato non disponibile.</p>
      </details>
    </>
  );
}

export function JulyPagella({ report, planningToggle, onSelect }: {
  report: AnnualReport;
  planningToggle?: PlanningToggle;
  onSelect: (index: number) => void;
}) {
  const missed = report.cancelledTrials;
  return (
    <div className="annual-layer is-review" role="dialog" aria-modal="true" aria-labelledby="annual-title">
      <ReviewWindow
        title="Pagella"
        subtitle={report.schoolYear ? `Anno scolastico ${report.schoolYear}` : "Anno iniziale · Gennaio – Luglio"}
        tabs={[{ label: "Pagella", icon: FileText }, { label: "Pianificazione", icon: CalendarDays }]}
        active={0} onSelect={onSelect} planningToggle={planningToggle}
        footer={<>
          {missed ? (
            <span className="review-warning"><Swords />
              {formatStat(missed)} {missed === 1 ? "prova annullata" : "prove annullate"} per mancanza di spade.
            </span>
          ) : null}
          <button type="button" className="review-primary" onClick={() => onSelect(1)}>
            Pianifica il nuovo anno <ArrowRight />
          </button>
        </>}
      >
        <PagellaPage report={report} />
      </ReviewWindow>
    </div>
  );
}
