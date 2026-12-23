import { getEmailPresentationLevel } from "../../content/emailPresentation";
import { GADGET_EVENT_STALL_PEOPLE_SHARE } from "../../content/gadgets";
import {
  getAgonistCourseMaximumStatGain,
  getAnnualFormTrainingLimit,
  getFundsGainMultiplier,
  getInstructorSelfTrainingTier,
  getMaxGameSpeed,
  getNetworkCourseSpeedBonus,
  getNetworkEventContactMultiplier,
  getNetworkSponsorIncome,
  getOfficialStatsVisibilityTier,
  getPagoSportAllCourseSpeedBonus,
  getPagoSportTechnicianSpeedBonus,
  getSISTechnicianCourseSpeedBonus,
  getSponsorIncome,
  getTrialDurationMs,
  getUpgradeEffectTotal,
  isAgonistCourseUnlocked,
  isAthleticPreparationUnlocked,
  type UpgradeEffect,
} from "../../content/upgrades";
import { GAME_CONFIG, getTechnicalArenaDurationMs } from "../../game/config";
import { getCashAdvanceRate } from "../../game/debt";
import { getGadgetFollowerReach, getGadgetMemberReach } from "../../game/gadgetEconomy";
import {
  getSocialContentCharacters,
  getSocialDoubleFollowerChance,
  getSocialFollowerChance,
  getSocialFollowerValue,
} from "../../game/social";
import type { UpgradeLevels } from "../../game/types";
import { getFlowCap, getPerfectPhraseChance } from "../../game/writingRhythm";
import { formatCurrency, formatPercent, formatStat, formatWholeCurrency } from "../../shared/formatters";

type Measure = UpgradeEffect | ((levels: UpgradeLevels) => number);
type FormatChange = (delta: number, next: number) => string;

const numberFormatter = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 });
const amount: FormatChange = (delta) => `+${numberFormatter.format(delta)}`;
const percent: FormatChange = (delta) => `+${formatPercent(delta)}`;
const reduction: FormatChange = (delta) => `−${formatPercent(delta)}`;
const rateChange: FormatChange = (delta, next) => `${formatPercent(next - delta)} → ${formatPercent(next)}`;
const unlocked = () => "Disponibile";

/** Compare the two sets of levels once per benefit, including unlocks and caps. */
export function getBuyAllBenefits(before: UpgradeLevels, after: UpgradeLevels, schoolCount: number) {
  const benefits: { label: string; value: string }[] = [];
  function add(label: string, measure: Measure, format: FormatChange = percent) {
    const read = typeof measure === "string"
      ? (levels: UpgradeLevels) => getUpgradeEffectTotal(levels, measure)
      : measure;
    const current = read(before);
    const next = read(after);
    if (next !== current) benefits.push({ label, value: format(next - current, next) });
  }

  add("Velocità di gioco", getMaxGameSpeed, (_, next) => `fino a ×${next}`);
  add("Fondi guadagnati", getFundsGainMultiplier);
  add("Qualifiche del Corso X", "courseXUnlock", () => "Sbloccate");
  add("Caratteri per tasto", "writingPower", amount);
  add("Contatti per evento", "eventContactsMultiplier");
  add("Creatività delle email", "creativityPoint", (delta) => `+${delta} ${delta === 1 ? "punto" : "punti"}`);
  add("Bonus iscrizioni dopo la prova", "enrollmentProgress");
  add("Velocità dei collaboratori", "automationMultiplier");
  add("Pubblico agli eventi", "eventAttendanceMultiplier");
  add("Attesa tra gli eventi", "eventCooldownReduction", reduction);
  add("Copie simultanee dello stesso evento", "eventCopyCapacity", amount);
  add("Flusso massimo", getFlowCap, (_, next) => `×${next}`);
  add("Probabilità di frase perfetta", (upgrades) => getPerfectPhraseChance({ upgrades }), rateChange);
  add("Velocità di Redazione e Social", "editorialAutomationMultiplier");
  add("Parte già scritta delle nuove email", "emailInitialProgress");
  add("Nuovi modelli di email", getEmailPresentationLevel, () => "Disponibili");
  add("Lavoro sulle email copiato sui Social", "socialCopyShare");
  add("Caratteri richiesti per post", getSocialContentCharacters, (delta) => `−${formatStat(-delta)}`);
  add("Probabilità di un follower per post", getSocialFollowerChance, rateChange);
  add("Probabilità di due follower per post", getSocialDoubleFollowerChance, rateChange);
  add("Follower garantiti per post", "socialExtraFollowers", amount);
  add("Entrate mensili per follower", getSocialFollowerValue, (delta) => `+${formatCurrency(delta)}`);

  add("Durata della prova", (levels) => getTrialDurationMs(levels, GAME_CONFIG.trialDurationMs),
    (delta) => `−${formatStat(-delta / 1_000)} s`);
  add("Efficacia degli istruttori alle prove", "instructorEnrollmentEffectiveness");
  add("Possibilità di ripetere una prova fallita", "failedTrialRetryChance", rateChange);
  add("Rischio di mancato rinnovo", "departureRiskReduction", reduction);
  add("Probabilità di portare un amico", "referralChance", rateChange);
  add("Acquisto di spade", "officialSwordSupplierUnlock", unlocked);
  add("Usura delle spade", "equipmentWearReduction", reduction);
  add("Velocità di manutenzione", "equipmentAutomationMultiplier");
  add("Riserva di manutenzione", "equipmentPreparedWorkCapacity");
  add("Lavoro per riparazione", "equipmentSwordRepairWorkReduction", (delta) => `−${delta} punti`);

  add("Iscritti raggiunti dal catalogo", getGadgetMemberReach, rateChange);
  add("Follower raggiunti dal catalogo", getGadgetFollowerReach, rateChange);
  add("Velocità di sviluppo dei gadget", "gadgetDevelopmentSpeed");
  add("Velocità di revisione dei gadget", "gadgetRevisionSpeed");
  add("Proposte di vendita al mese", "gadgetSalesCapacity");
  add("Probabilità di vendita", "gadgetSalesConversion");
  add("Probabilità di una seconda vendita", "gadgetCrossSell", rateChange);
  add("Probabilità di sbloccare una rarità", "gadgetRarityChanceMultiplier");
  add("Lavori simultanei in laboratorio", "gadgetWorkCapacity", amount);
  add("Acquirenti di gadget agli eventi", "gadgetEventStall", (delta) =>
    `+${formatPercent(delta * GADGET_EVENT_STALL_PEOPLE_SHARE)}`);

  add("Arena e Stile visibili", getOfficialStatsVisibilityTier, (_, next) =>
    next === 1 ? "dopo il Corso Y" : "dall’iscrizione");
  add("Formazione autonoma degli istruttori", getInstructorSelfTrainingTier, (_, next) =>
    ["", "Forma 1", "Forma 2", "Corso Y"][next]);
  add("Rami per istruttore", "instructorBranchCapacity", amount);
  add("Probabilità di superare i corsi", "trainingExamSuccessChance");
  add("Rami dopo il Corso Y", "unrestrictedFormBranches", () => "Tutti");
  add("Posti per istruttore e per tecnico", "instructorStudentCapacity", amount);
  add("Corsi annui per persona", getAnnualFormTrainingLimit, amount);
  add("Corsi tecnici della SIS", "sisTechnicianCourseUnlock", () => "Sbloccati");
  add("Costo dei corsi per istruttori e tecnici", "courseCostReduction", reduction);
  add("Velocità di tutti i corsi", (levels) =>
    getNetworkCourseSpeedBonus(levels) + getPagoSportAllCourseSpeedBonus(levels));
  add("Velocità extra dei corsi tecnici", (levels) =>
    getSISTechnicianCourseSpeedBonus(levels) + getPagoSportTechnicianSpeedBonus(levels));
  if (isAgonistCourseUnlocked(before)) {
    // The Agonists course already replaced the arena, so only branch points remain.
    add("Punti nel ramo Istruttori", "agonistCourseTier", amount);
  } else if (!isAgonistCourseUnlocked(after)) {
    add("Corso Arena Tecnica", "agonistCourseTier", (_, next) =>
      `${getTechnicalArenaDurationMs(next) / 1_000} s`);
  }
  add("Corso Agonisti", (levels) => Number(isAgonistCourseUnlocked(levels)), unlocked);
  add("Arena e Stile dal Corso Agonisti", getAgonistCourseMaximumStatGain, (_, next) => `fino a +${next}`);
  add("Preparazione agonistica", (levels) => Number(isAthleticPreparationUnlocked(levels)), unlocked);
  add("Efficacia della preparazione", "athleticPreparationPower");

  add("Maestria guadagnata", "masteryExperienceMultiplier");
  add("Esperienza con un collega di grado superiore", "tutoringExperienceBonus");
  add("Formazione rapida degli insegnanti", "quickTeacherTrainingUnlock", unlocked);
  add("Produttività per collega di grado Leggenda", "productivityPerLegend", (delta) => `+${formatPercent(delta)} (max +20%)`);
  add("Entrate dalle quote mensili", "membershipIncomeMultiplier");
  add("Entrate da quote e Social", "incomeMultiplier");
  add("Interessi mensili sui fondi", "depositInterestRate");
  add("Credito per la pianificazione", (levels) => getCashAdvanceRate(levels) ?? 0,
    (_, next) => `al ${formatPercent(next)}`);
  add("Sponsor al mese per punto Fama", (levels) => getSponsorIncome(levels, 1),
    (delta) => `+${formatWholeCurrency(delta)}`);
  add("Sponsor del Network al mese", (levels) => getNetworkSponsorIncome(levels, schoolCount),
    (delta) => `+${formatWholeCurrency(delta)}`);
  add("Contatti extra dal Network", (levels) => getNetworkEventContactMultiplier(levels, schoolCount));
  add("Nuovi iscritti con la Forma 1", "enrollmentFormOneChance", rateChange);
  add("Arena e Stile dei nuovi atleti", "athleteBaseStatsBonus");
  add("Probabilità di contatti leggendari", "legendaryAppearanceBonus");
  add("Reputazione alla prossima fondazione", "foundationReputationBonus", amount);
  add("Reputazione alla fondazione", "foundationReputationDouble", () => "×2");
  return benefits;
}
