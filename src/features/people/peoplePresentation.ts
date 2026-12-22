import { getFormDefinition, getVisibleForms, type FormDefinition } from "../../content/forms";
import { COURSE_IMMUNITY_MEMBER_LIMIT, getYearlyRiskReduction, type AthleteImmunityReason, type AthleteImmunityStatus } from "../../game/athleteImmunity";
import { GAME_CONFIG } from "../../game/config";
import { getMemberAnnualDepartureChance } from "../../game/formulas";
import type { Collaborator, Contact, FormId, PersonRarity } from "../../game/types";
import type { TrainingOption } from "./TrainingOptionPicker";

export function formatFormPath(forms: FormId[], courseXUnlocked = true): string {
  const visibleForms = courseXUnlocked ? forms : getVisibleForms(forms, false);
  if (visibleForms.length === 0) return "Da iniziare · Forma 1";
  const latest = getFormDefinition(visibleForms.at(-1)!);
  return latest?.longName ?? visibleForms.at(-1)!;
}

/**
 * Permanenza (Andrea, 14/10/2026, concept C3 «Voce delle Onde»): the yearly departure
 * risk as a mood, from 0 (safe this year) to 5. No percentages on screen.
 */
export const PERMANENCE_LABELS = ["Entusiasta", "Affezionato", "Felice", "Indifferente", "Infelice", "Ostile"] as const;
/** Collaboratori (and so every Leggendario): one step above «Entusiasta». */
export const COLLABORATOR_PERMANENCE_LEVEL = -1;
export const COLLABORATOR_PERMANENCE_LABEL = "Collaboratore delle Onde";

export interface MemberPermanence {
  departureRisk: number;
  level: number;
  label: string;
  detail: string;
  profile?: string;
}

/** Un'unica riga per i filtri, l'ordinamento e le due viste degli iscritti. */
export interface MemberPresentation {
  contact: Contact;
  student: Contact | Collaborator;
  name: string;
  path: string;
  visibleFormCount: number;
  searchableText: string;
  permanence: MemberPermanence;
  nextForm: string | null;
  preparation?: { arena: number; style: number };
}

export function getPermanenceLevel(chance: number) {
  if (chance < 0.1) return 1;
  if (chance < 0.3) return 2;
  if (chance < 0.5) return 3;
  if (chance < 0.7) return 4;
  return 5;
}

const RENEWAL_OUTLOOK = {
  Affezionato: "A fine giugno quasi certamente rinnoverà.",
  Felice: "A fine giugno probabilmente rinnoverà.",
  Indifferente: "Sta ancora decidendo se rinnovare a fine giugno.",
  Infelice: "A fine giugno potrebbe lasciare la scuola.",
  Ostile: "A fine giugno probabilmente lascerà la scuola.",
};

export const PROTECTED_RENEWAL: Record<AthleteImmunityReason, string> = {
  legendary: "Gli allievi leggendari rinnovano sempre.",
  collaborator: "Chi collabora con la scuola rinnova sempre.",
  "recent-enrollment": "Grazie alla nuova iscrizione, non rischia di lasciare la scuola fino a settembre.",
  "tournament-qualification": "Finché ha un posto nel prossimo torneo, il rinnovo di giugno è garantito.",
  "gym-course": "Grazie al corso iniziato quest’anno, il rinnovo di giugno è garantito.",
};

function getCourseDetail(courseRiskReduction: number): string | null {
  const { form, arenaTecnica, agonist } = GAME_CONFIG.courseDepartureReduction;
  if (courseRiskReduction === agonist) return "Il Corso Agonisti";
  if (courseRiskReduction === arenaTecnica) return "L’Arena Tecnica";
  if (courseRiskReduction === form) return "Il corso iniziato quest’anno";
  return null;
}

function getRenewalHelp(courseRiskReduction: number, hasChat: boolean, courseGuaranteesRenewal: boolean): string {
  if (courseGuaranteesRenewal) {
    return `Avvia un corso per questo allievo entro giugno. Sotto i ${COURSE_IMMUNITY_MEMBER_LIMIT} iscritti, il corso garantisce il rinnovo.`;
  }
  const course = getCourseDetail(courseRiskReduction);
  if (course && hasChat) return `${course} e la Chat di Gruppo riducono il rischio di abbandono.`;
  if (course) return `${course} riduce il rischio di abbandono.`;
  if (hasChat) return "La Chat di Gruppo riduce il rischio di abbandono. Un corso lo ridurrebbe ancora.";
  return "Iniziare un corso riduce il rischio di abbandono.";
}

export function getMemberPermanence(
  forms: FormId[],
  rarity: PersonRarity,
  immunity: Pick<AthleteImmunityStatus, "annualRollout" | "reasons" | "courseRiskReduction">,
  chatRiskReduction = 0,
  courseGuaranteesRenewal = false,
): MemberPermanence {
  if (immunity.annualRollout) {
    return { departureRisk: 0, level: 0, label: PERMANENCE_LABELS[0], detail: PROTECTED_RENEWAL[immunity.reasons[0]] };
  }
  const chance = getMemberAnnualDepartureChance(
    forms,
    rarity,
    getYearlyRiskReduction(immunity, chatRiskReduction),
  );
  const level = getPermanenceLevel(chance);
  const label = PERMANENCE_LABELS[level];
  const detail = chance === 0
    ? "Con la Forma e la rarità attuali, il rinnovo di giugno è garantito."
    : `${RENEWAL_OUTLOOK[label]} ${getRenewalHelp(immunity.courseRiskReduction, chatRiskReduction > 0, courseGuaranteesRenewal)}`;
  return { departureRisk: chance, level, label, detail };
}

export function getTrainingStageLabel({ id, branch }: FormDefinition): string {
  if (branch) return "Specializzazione d'arma";
  return id === "form-6" || id === "form-7" ? "Formazione avanzata" : "Formazione di base";
}

/** La scelta manuale prevale sul primo corso suggerito finché resta disponibile. */
export function getSelectedTrainingOption<T extends TrainingOption>(
  options: readonly T[],
  selectedFormId: FormId | "",
): T | undefined {
  return options.find((option) => option.definition.id === selectedFormId) ?? options[0];
}
