import {
  ArrowRight, ChevronDown, Coins, GraduationCap, Info, Layers, RefreshCw, Trophy, UsersRound,
} from "lucide-react";
import type { ReactNode, SyntheticEvent } from "react";

import { TOURNAMENT_DEFINITIONS } from "../../content/tournaments";
import { ANNUAL_SUBJECT_LABELS } from "../../game/annualReport";
import { getGameMonthName } from "../../game/calendar";
import type { AnnualHighlight, AnnualPlacement, AnnualReport, AnnualSubject } from "../../game/types";
import { formatShortCurrency, formatStat, formatVote, formatWholeCurrency } from "../../shared/formatters";
import { usePhone } from "../../shared/usePhone";
import "../../styles/pagella.css";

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

function tournamentName(placement: AnnualPlacement) {
  return TOURNAMENT_DEFINITIONS[placement.level].label.replace(/^Torneo | Alpha$/g, "");
}

function metric(subject: AnnualSubject, { placement, previousPlacement }: AnnualReport) {
  switch (subject) {
    case "enrollment": return "Nuovi iscritti";
    case "loyalty": return "Rinnovi";
    case "teaching": return "Forme per iscritto";
    case "administration": return "Prove annullate";
    case "finances": return "Media mensile";
    case "tournaments": {
      if (placement && previousPlacement && placement.level !== previousPlacement.level) return "Tornei diversi";
      const best = placement ?? previousPlacement;
      return best ? tournamentName(best) : "Piazzamento";
    }
  }
}

function valueLabel(subject: AnnualSubject, value?: number, placement?: AnnualPlacement, compact = false) {
  if (subject === "tournaments") {
    if (!placement) return "—";
    return compact ? `${placement.place}°` : `${placement.place}° ${tournamentName(placement)}`;
  }
  if (value === undefined) return "—";
  if (compact) {
    if (subject === "enrollment") return formatStat(value);
    if (subject === "teaching") return formatVote(value);
    if (subject === "finances") return value >= 10_000 ? formatShortCurrency(value) : formatWholeCurrency(value);
    return `${Math.round(value * 100)}%`;
  }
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
    <div className="annual-box review-highlight" data-tutorial-region="planning-highlight">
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

export function PagellaPage({ report, warning }: { report: AnnualReport; warning?: ReactNode }) {
  const phone = usePhone();
  const compare = Boolean(report.previousNumbers || report.previousGrades);
  return (
    <div className={phone ? "annual-pagella phone-pagella" : "annual-pagella"}>
      {report.highlight && <Highlight highlight={report.highlight} />}
      <div className={`annual-box review-grades${compare ? " has-previous" : ""}`} data-tutorial-region="planning-grades">
        <div className="review-row review-labels">
          <span>Materia</span>
          {compare && <span>{yearLabel(report.schoolYear - 1)}</span>}
          <span>{yearLabel(report.schoolYear)}</span>
          <span>Voto</span>
        </div>
        {report.grades.map(({ subject, grade, text }) => {
          const Icon = SUBJECT_ICONS[subject];
          const previous = report.previousGrades?.[subject];
          const current = valueLabel(subject, report.numbers?.[subject], report.placement, phone);
          const before = valueLabel(subject, report.previousNumbers?.[subject], report.previousPlacement, phone);
          const label = phone && subject === "tournaments" ? "Agonismo" : ANNUAL_SUBJECT_LABELS[subject];
          return (
            <details key={subject} onToggle={revealDetails}>
              <summary className="review-row">
                <strong><Icon />{phone ? <span>{label}<small>{metric(subject, report)}</small></span> : label}</strong>
                <span className="review-values">
                  {compare && <span aria-label={phone ? `${yearLabel(report.schoolYear - 1)}, ${before}` : undefined}>
                    {!phone && <small>{yearLabel(report.schoolYear - 1)}</small>}
                    {before}
                  </span>}
                  <span aria-label={phone ? `${yearLabel(report.schoolYear)}, ${current}` : undefined}>
                    {!phone && <small>{yearLabel(report.schoolYear)}</small>}
                    {phone || current !== "—" ? current : grade ? "Vedi dettagli" : "Senza voto"}
                  </span>
                </span>
                <span className="review-votes">
                  {compare && !phone && <><span aria-label={`Voto precedente ${previous ?? "assente"}`}>{previous ?? "—"}</span><ArrowRight /></>}
                  <b className={`review-vote grade-${grade ?? "none"}`} aria-label={grade ? `Voto ${grade}` : "Senza voto"}>
                    {grade ?? "—"}
                  </b>
                </span>
                <ChevronDown />
              </summary>
              <div className="review-detail">
                {phone && compare && <p>{yearLabel(report.schoolYear - 1)} · {valueLabel(subject, report.previousNumbers?.[subject], report.previousPlacement)} · Voto {previous ?? "—"}</p>}
                {phone && <p>{yearLabel(report.schoolYear)} · {valueLabel(subject, report.numbers?.[subject], report.placement)} · Voto {grade ?? "—"}</p>}
                <b>{text}</b><p>{EXPLANATIONS[subject]}</p>
              </div>
            </details>
          );
        })}
      </div>
      {warning}
      <details className="review-help" onToggle={revealDetails}>
        <summary><Info />Come si calcolano i voti?</summary>
        <p>La scala va da A (massimo) a E (minimo). Il confronto vale solo con l’anno precedente della stessa scuola.
          Apri una materia per vedere i dati e i criteri. Un trattino indica un dato non disponibile.</p>
      </details>
    </div>
  );
}
