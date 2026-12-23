import type { GadgetProductId, GameState, UpgradeId, UpgradeLevels } from "../game/types";
import { GAME_CONFIG } from "../game/config";
import { formatCurrency } from "../shared/formatters";

export type UpgradeCategory =
  | "speed"
  | "writing"
  | "charisma"
  | "welcome"
  | "equipment"
  | "gadget"
  | "instructors"
  | "organization"
  | "secrets"
  | "network"
  | "social";

export type UpgradeEffect =
  | "writingPower"
  | "perfectPhraseChance"
  | "flowMaxMultiplier"
  | "editorialAutomationMultiplier"
  | "emailInitialProgress"
  | "socialCopyShare"
  | "creativityPoint"
  | "eventContactsMultiplier"
  | "eventAttendanceMultiplier"
  | "enrollmentProgress"
  | "trialDurationReductionMs"
  | "instructorEnrollmentEffectiveness"
  | "failedTrialRetryChance"
  | "socialContentTier"
  | "socialFollowerChanceTier"
  | "socialEventPromotionTier"
  | "socialFollowerValueTier"
  | "equipmentWearReduction"
  | "equipmentAutomationMultiplier"
  | "equipmentPreparedWorkCapacity"
  | "equipmentSwordRepairWorkReduction"
  | "automationMultiplier"
  | "masteryExperienceMultiplier"
  | "tutoringExperienceBonus"
  | "membershipIncomeMultiplier"
  | "incomeMultiplier"
  | "productivityPerLegend"
  | "quickTeacherTrainingUnlock"
  | "officialStatsVisibilityTier"
  | "instructorSelfTrainingTier"
  | "eventCopyCapacity"
  | "officialSwordSupplierUnlock"
  | "jukeboxUnlock"
  | "annualFormCapacity"
  | "instructorBranchCapacity"
  | "trainingExamSuccessChance"
  | "unrestrictedFormBranches"
  | "instructorStudentCapacity"
  | "instructorTeachingSpeed"
  | "agonistCourseTier"
  | "agonistCourseStatMaximum"
  | "athleticPreparationPower"
  | "sisTechnicianCourseUnlock"
  | "courseCostReduction"
  | "courseXUnlock"
  | "gadgetMemberReachTier"
  | "gadgetFollowerReachTier"
  | "gadgetDevelopmentSpeed"
  | "gadgetRevisionSpeed"
  | "gadgetSalesCapacity"
  | "gadgetSalesConversion"
  | "gadgetCrossSell"
  | "gadgetRarityChanceMultiplier"
  | "gadgetWorkCapacity"
  | "gadgetEventStall"
  | "socialExtraFollowers"
  | "eventCooldownReduction"
  | "departureRiskReduction"
  | "referralChance"
  | "depositInterestRate"
  | "courseSpeedBonus"
  | "foundationReputationBonus"
  | "networkEventContactBonus"
  | "enrollmentFormOneChance"
  | "networkSponsorIncome"
  | "athleteBaseStatsBonus"
  | "legendaryAppearanceBonus"
  | "foundationReputationDouble"
  | "cashAdvanceLevel"
  | "legacy"
  | "gameSpeedLevel"
  | "fundsGainBonus"
  | "sponsorContracts";

export interface UpgradeDefinition {
  id: UpgradeId;
  category: UpgradeCategory;
  title: string;
  emphasizedTitlePart?: string;
  description: string;
  effectLabel: string;
  effect: UpgradeEffect;
  effectPerLevel: number;
  effectStartingLevel?: number;
  effectLevelCap?: number;
  additionalEffectsPerLevel?: Partial<Record<UpgradeEffect, number>>;
  effectsByLevel?: Array<Partial<Record<UpgradeEffect, number>>>;
  baseCost: number;
  costGrowth: number;
  levelCosts?: number[];
  maxLevel: number;
  requiredFame: number;
  requiredUnlocks?: Array<keyof GameState["unlocks"]>;
  /** Levels bought in this node's own branch needed to open it (1 level = 1 point). */
  requiredBranchPoints?: number;
  /** Narrative links to other branches: points needed there. */
  requiredCategoryPoints?: Partial<Record<UpgradeCategory, number>>;
  /** Narrative links only: a node that transforms or follows another one. */
  requiredUpgradeLevels?: Partial<Record<UpgradeId, number>>;
  requiredGadgetProduct?: GadgetProductId;
  /** Record of active members of the current school needed to open the node. */
  requiredPeakMembers?: number;
  /** Completed foundations (network.schoolCount), excluding the active school. */
  requiredNetworkSchools?: number;
  /** Same count per level, indexed by the level already owned. */
  levelNetworkSchools?: number[];
  /** Acquisto manuale a prezzo fisso, escluso dai punti e dal completamento del ramo. */
  optional?: boolean;
  hidden?: boolean;
  secretHint?: string;
  /** One line per level, shown in the dialog (the lenders of «Anticipo di cassa»). */
  levelNotes?: string[];
}

export const UPGRADE_CATEGORIES: Array<{
  id: UpgradeCategory;
  title: string;
  /** What the branch improves for the player, in the «i» next to its name. No spoilers of hidden nodes. */
  description: string;
}> = [
  { id: "speed", title: "Scrittura", description: "Ogni tasto vale di più: le email partono prima e la [[a:Redazione]] corre da sola." },
  { id: "writing", title: "Creatività", description: "Email più chiare e più belle: più **Contatti** prenotano la lezione di prova." },
  { id: "charisma", title: "Carisma", description: "Più gente si ferma allo stand, e più gente lascia i suoi contatti." },
  { id: "welcome", title: "Accoglienza", description: "Una prima lezione che non si dimentica: più prove diventano **Iscritti**." },
  { id: "equipment", title: "Attrezzatura", description: "**Spade** che si consumano meno e si riparano da sole. O quasi." },
  { id: "gadget", title: "Gadget", description: "Gadget pronti prima e venduti a più gente: anche il banchetto porta entrate." },
  { id: "instructors", title: "Insegnamento", description: "[[a:Istruttori]] più preparati e corsi più efficaci: gli allievi crescono prima." },
  { id: "organization", title: "Organizzazione", description: "Collaboratori coordinati: più lavoro automatico, meno euro dispersi per strada." },
  { id: "network", title: "Network delle Onde", description: "Più il [[Network]] è grande, più ogni scuola ne approfitta." },
  { id: "secrets", title: "Percorsi Segreti", description: "Si rivelano solo compiendo imprese particolari. Il resto è un segreto, appunto." },
];

const LEVEL_GROWTH = 1;
const [baseFollowerValue, ...marketingValues] = GAME_CONFIG.socialFollowerValues.map(formatCurrency);
const noFame = 0;
export const TIME_IS_MONEY_MAX_LEVEL = 4;

const UPGRADE_CATALOG: UpgradeDefinition[] = [
  // Scrittura
  { id: "comfortable-keyboard", category: "speed", title: "Tastiera comoda", description: "Tasti morbidi, ogni pressione rende di più. E finalmente niente briciole tra la G e la H.", effectLabel: "Ogni livello: +0,2 caratteri a ogni tasto · Livello 5: +1 · Con Frasi fatte, anche +0,15% di Frase perfetta a livello", effect: "writingPower", effectPerLevel: 0.2, additionalEffectsPerLevel: { perfectPhraseChance: 0.0015 }, baseCost: 50, costGrowth: LEVEL_GROWTH, levelCosts: [50, 100, 200, 400, 800], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 0 },
  { id: "writing-rhythm", category: "speed", title: "Ritmo di battitura", description: "Se non ti fermi entri nel Flusso, e ogni tasto vale di più. Alzarsi per il caffè diventa un rischio calcolato.", effectLabel: "Livello 1: sblocca il Flusso, che fa valere i tasti fino al doppio · Ogni livello in più: il tetto sale di uno · Livello 4: fino a ×5", effect: "flowMaxMultiplier", effectPerLevel: 1, baseCost: 100, costGrowth: LEVEL_GROWTH, levelCosts: [100, 250, 600, 1_500], maxLevel: 4, requiredFame: noFame, requiredBranchPoints: 2 },
  { id: "quick-phrases", category: "speed", title: "Frasi rapide", description: "Le formule di sempre si scrivono da sole. Il cervello, nel frattempo, può pensare alla cena.", effectLabel: "Ogni livello: +0,4 caratteri a ogni tasto · Livello 5: +2 · Con Frasi fatte, anche +0,15% di Frase perfetta a livello", effect: "writingPower", effectPerLevel: 0.4, additionalEffectsPerLevel: { perfectPhraseChance: 0.0015 }, baseCost: 150, costGrowth: LEVEL_GROWTH, levelCosts: [150, 300, 600, 1_200, 2_400], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 2 },
  { id: "stock-phrases", category: "speed", title: "Frasi fatte", description: "Certe frasi escono perfette al primo colpo. Nessuno sa come, nessuno chiede.", effectLabel: "Livello 1: sblocca la Frase perfetta, che chiude la frase in corso in un colpo · Ogni livello: +0,25% di probabilità · Con gli altri nodi di Scrittura arriva fino al 5%", effect: "perfectPhraseChance", effectPerLevel: 0.0025, baseCost: 400, costGrowth: LEVEL_GROWTH, levelCosts: [400, 800, 1_600, 3_200, 6_400], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 3 },
  { id: "automatic-signature", category: "speed", title: "Firma automatica", description: "Saluti, firma e recapiti in fondo a ogni email, senza toccare un tasto. La [[a:Redazione]] ringrazia e accelera.", effectLabel: "Ogni livello: [[a:Redazione]] e [[a:Social]] lavorano il 10% più in fretta · Livello 5: +50%", effect: "editorialAutomationMultiplier", effectPerLevel: 0.1, baseCost: 300, costGrowth: LEVEL_GROWTH, levelCosts: [300, 600, 1_200, 2_400, 4_800], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 4 },
  { id: "smart-fields", category: "speed", title: "Campi intelligenti", description: "Nome, luogo e orario si compilano da soli. Ogni email nuova parte già avviata, come chi arriva in palestra già cambiato.", effectLabel: "Ogni livello: ogni nuova email parte già scritta al 5% · Livello 5: al 25% · Con Frasi fatte, anche +0,15% di Frase perfetta a livello", effect: "emailInitialProgress", effectPerLevel: 0.05, additionalEffectsPerLevel: { perfectPhraseChance: 0.0015 }, baseCost: 600, costGrowth: LEVEL_GROWTH, levelCosts: [600, 1_200, 2_400, 4_800, 9_600], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 6 },
  { id: "social-content-synthesis", category: "speed", title: "Sintesi dei contenuti", description: "Un post non deve per forza essere un romanzo. Meno parole, stessi like.", effectLabel: "Ogni livello: 5.000 caratteri in meno per pubblicare un contenuto Social · da 50.000 a 25.000 al livello 5", effect: "socialContentTier", effectPerLevel: 1, baseCost: 2_500, costGrowth: LEVEL_GROWTH, levelCosts: [2_500, 5_000, 10_000, 20_000, 40_000], maxLevel: 5, requiredFame: noFame, requiredUnlocks: ["social"], requiredBranchPoints: 9 },
  { id: "instant-review", category: "speed", title: "Revisione istantanea", description: "Qualcuno rilegge mentre scrivi. I refusi non arrivano neanche al secondo paragrafo.", effectLabel: "Ogni livello: [[a:Redazione]] e [[a:Social]] lavorano il 15% più in fretta · Livello 5: +75% · Con Frasi fatte, anche +0,3% di Frase perfetta a livello", effect: "editorialAutomationMultiplier", effectPerLevel: 0.15, additionalEffectsPerLevel: { perfectPhraseChance: 0.003 }, baseCost: 2_500, costGrowth: LEVEL_GROWTH, levelCosts: [2_500, 5_000, 10_000, 20_000, 40_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 11 },
  { id: "mail-merge", category: "speed", title: "Fusione documenti", description: "Un pezzo di ogni email finisce anche sui Social. Scrivi una volta, pubblichi due: il sogno di ogni Redazione.", effectLabel: "Ogni livello: il 5% del lavoro sulle email fa avanzare anche i contenuti Social, senza rallentare l'email · Livello 5: il 25%", effect: "socialCopyShare", effectPerLevel: 0.05, baseCost: 25_000, costGrowth: LEVEL_GROWTH, levelCosts: [25_000, 37_500, 56_000, 84_000, 127_000], maxLevel: 5, requiredFame: noFame, requiredUnlocks: ["social"], requiredBranchPoints: 25 },

  // Creatività
  { id: "spell-check", category: "writing", title: "Controllo ortografico", description: "Addio refusi e «qual'è». L'email resta la stessa, ma ora si può mandare senza arrossire.", effectLabel: "Livello 1: email nuove nel catalogo · Ogni livello: +1 punto Creatività, cioè più **Contatti** che prenotano la prova dopo l'email", effect: "creativityPoint", effectPerLevel: 1, baseCost: 50, costGrowth: LEVEL_GROWTH, levelCosts: [50, 100, 200, 400, 800], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 0 },
  { id: "professional-email", category: "writing", title: "Email professionale", description: "Paragrafi, firma e spazi al posto giusto. Ancora niente HTML, ma almeno sembra scritta da un adulto.", effectLabel: "Livello 1: email nuove nel catalogo · Ogni livello: +1 punto Creatività (più prove prenotate)", effect: "creativityPoint", effectPerLevel: 1, baseCost: 100, costGrowth: LEVEL_GROWTH, levelCosts: [100, 200, 400, 800, 1_600], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 5 },
  { id: "personalized-invite", category: "writing", title: "Invito personalizzato", description: "Arriva l'HTML: colori, titoli, un'impaginazione vera. Chi la riceve si sente invitato, non spammato.", effectLabel: "Livello 1: arrivano le email HTML · Ogni livello: +1 punto Creatività (più prove prenotate)", effect: "creativityPoint", effectPerLevel: 1, baseCost: 150, costGrowth: LEVEL_GROWTH, levelCosts: [150, 300, 600, 1_200, 2_400], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 10 },
  { id: "call-to-action", category: "writing", title: "Call to action", description: "Un pulsante grande con scritto «Prova gratis». Cliccarlo è più facile che ignorarlo.", effectLabel: "Livello 1: email nuove nel catalogo · Ogni livello: +1 punto Creatività (più prove prenotate)", effect: "creativityPoint", effectPerLevel: 1, baseCost: 300, costGrowth: LEVEL_GROWTH, levelCosts: [300, 600, 1_200, 2_400, 4_800], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 15 },
  { id: "email-layout", category: "writing", title: "Impaginazione", description: "Logo in alto, foto al centro, orari in fondo. Finalmente l'occhio sa dove guardare.", effectLabel: "Livello 1: email nuove nel catalogo · Ogni livello: +1 punto Creatività (più prove prenotate)", effect: "creativityPoint", effectPerLevel: 1, baseCost: 600, costGrowth: LEVEL_GROWTH, levelCosts: [600, 1_200, 2_400, 4_800, 9_600], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 20 },
  { id: "winning-advertising", category: "writing", title: "Pubblicità vincente", description: "L'email diventa un volantino completo, e funziona anche sui Social. I **follower** arrivano, a volte persino in coppia.", effectLabel: "Ogni livello: +1 punto Creatività · Probabilità che un contenuto Social porti un **follower**: 50% senza il nodo, poi 60% · 70% · 80% · 90% · 95% · Livello 5: il 5% dei follower arriva in coppia", effect: "creativityPoint", effectPerLevel: 1, additionalEffectsPerLevel: { socialFollowerChanceTier: 1 }, baseCost: 5_000, costGrowth: LEVEL_GROWTH, levelCosts: [5_000, 10_000, 20_000, 40_000, 80_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 25 },
  { id: "marketing-course", category: "writing", title: "Corso di Marketing", description: "Qualcuno ha seguito un corso, e si vede: l'email spiega lo sport per bene. E ogni **follower** ora vale qualche centesimo in più.", effectLabel: `Ogni livello +1 punto Creatività · Ogni **follower** rende al mese ${baseFollowerValue} senza il nodo, poi ${marketingValues.join(" · ")}`, effect: "creativityPoint", effectPerLevel: 1, additionalEffectsPerLevel: { socialFollowerValueTier: 1 }, baseCost: 10_000, costGrowth: LEVEL_GROWTH, levelCosts: [10_000, 15_000, 22_500, 34_000, 51_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 30 },
  { id: "influencer-project", category: "writing", title: "Progetto Influencer", description: "Ring light, sorriso e un balletto che nessuno aveva chiesto. I **follower**, però, arrivano.", effectLabel: "Ogni livello: +1 **follower** sicuro per ogni contenuto Social · Livello 5: +5", effect: "socialExtraFollowers", effectPerLevel: 1, baseCost: 25_000, costGrowth: LEVEL_GROWTH, levelCosts: [25_000, 50_000, 100_000, 200_000, 400_000], maxLevel: 5, requiredFame: noFame, requiredUnlocks: ["social"], requiredBranchPoints: 35 },
  { id: "sponsor-contracts", category: "writing", title: "Contratti di sponsorizzazione", description: "Ogni contratto genera entrate mensili. I marchi compaiono sui teli da 2.000 iscritti e sulla fascia LED da 5.000.", effectLabel: "Ogni nuovo sponsor paga ogni mese in base alla **Fama** · 1 € · 2 € · 3 € · 5 € per punto di **Fama**", effect: "sponsorContracts", effectPerLevel: 1, baseCost: 10_000, costGrowth: LEVEL_GROWTH, levelCosts: [10_000, 30_000, 80_000, 200_000], maxLevel: 4, requiredFame: noFame, requiredPeakMembers: 1_000, requiredBranchPoints: 35, levelNotes: ["Sartoria Cruna dell'Ago", "F4 Basito · Solo Basilico Genovese", "Focacceria Inquartata di Strutto", "Lama di Luce, partner tecnico di LudoSport"] },

  // Carisma
  { id: "prepared-presentation", category: "charisma", title: "Presentazione preparata", description: "Tre frasi provate davanti allo specchio, per spiegare LudoSport in trenta secondi. Lo specchio non si è iscritto, i passanti sì.", effectLabel: "Ogni livello: +4% **Contatti** a ogni evento · Livello 5: +20%", effect: "eventContactsMultiplier", effectPerLevel: 0.04, baseCost: 50, costGrowth: LEVEL_GROWTH, levelCosts: [50, 100, 200, 400, 800], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 0 },
  { id: "qr-cards", category: "charisma", title: "Biglietti con QR code", description: "Un quadratino stampato e l'indirizzo è già lì. Nessuno deve più dettare «punto, trattino basso, due».", effectLabel: "Ogni livello: +4% **Contatti** a ogni evento · Livello 5: +20%", effect: "eventContactsMultiplier", effectPerLevel: 0.04, baseCost: 100, costGrowth: LEVEL_GROWTH, levelCosts: [100, 200, 400, 800, 1_600], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 3 },
  { id: "coordinated-demo", category: "charisma", title: "Dimostrazione coordinata", description: "Due atleti, una coreografia provata, nessun ginocchio sbucciato. Il pubblico resta fino alla fine.", effectLabel: "Ogni livello: +5% pubblico a ogni evento · Livello 5: +25%", effect: "eventAttendanceMultiplier", effectPerLevel: 0.05, baseCost: 150, costGrowth: LEVEL_GROWTH, levelCosts: [150, 300, 600, 1_200, 2_400], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 8 },
  { id: "recognizable-stand", category: "charisma", title: "Stand riconoscibile", description: "Bandiera alta, striscione luminoso, spade in vista. Ci trovano anche senza chiedere al punto informazioni.", effectLabel: "Ogni livello: +7% pubblico a ogni evento · Livello 5: +35%", effect: "eventAttendanceMultiplier", effectPerLevel: 0.07, baseCost: 300, costGrowth: LEVEL_GROWTH, levelCosts: [300, 600, 1_200, 2_400, 4_800], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 13 },
  { id: "event-multiverse", category: "charisma", title: "Eventi nel Multiverso", description: "Lo stesso evento in più universi paralleli. Il pubblico non nota la differenza, il tesoriere sì.", effectLabel: "Livello 1: lo stesso evento può girare in 2 copie insieme · Livello 2: in 3 · Ogni copia costa il doppio della precedente e trova meno **Contatti** (−25%, poi −50%)", effect: "eventCopyCapacity", effectPerLevel: 1, baseCost: 4_000, costGrowth: LEVEL_GROWTH, levelCosts: [4_000, 20_000], maxLevel: 2, requiredFame: noFame, requiredBranchPoints: 15 },
  { id: "demo-set", category: "charisma", title: "Set da dimostrazione", description: "Spade riservate alle dimostrazioni, sempre accese e mai rotte. Le vedono anche dal fondo della piazza.", effectLabel: "Ogni livello: +6% pubblico a ogni evento · Livello 5: +30%", effect: "eventAttendanceMultiplier", effectPerLevel: 0.06, baseCost: 600, costGrowth: LEVEL_GROWTH, levelCosts: [600, 1_200, 2_400, 4_800, 9_600], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 18 },
  { id: "difficult-questions", category: "charisma", title: "Risposte alle domande difficili", description: "«Ma fa male?» «Quanto costa?» «Serve essere in forma?» Ormai c'è una risposta pronta per tutto. Quasi.", effectLabel: "Ogni livello: +6% **Contatti** a ogni evento · Livello 5: +30%", effect: "eventContactsMultiplier", effectPerLevel: 0.06, baseCost: 5_000, costGrowth: LEVEL_GROWTH, levelCosts: [5_000, 10_000, 20_000, 40_000, 80_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 23 },
  { id: "not-that-thing", category: "charisma", title: "No, non è esattamente quella cosa", description: "La risposta definitiva alla domanda che fanno tutti. Detta con un sorriso, per la millesima volta.", effectLabel: "Ogni livello: +8% **Contatti** a ogni evento · Livello 5: +40%", effect: "eventContactsMultiplier", effectPerLevel: 0.08, baseCost: 10_000, costGrowth: LEVEL_GROWTH, levelCosts: [10_000, 25_000, 50_000, 100_000, 200_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 30 },
  { id: "busy-calendar", category: "charisma", title: "Calendario fitto", description: "Tra un evento e l'altro c'è giusto il tempo di ricaricare le spade. E il telefono.", effectLabel: "Ogni livello: −10% di attesa prima di poter ripetere un evento · Livello 5: −50%", effect: "eventCooldownReduction", effectPerLevel: 0.1, baseCost: 25_000, costGrowth: LEVEL_GROWTH, levelCosts: [25_000, 50_000, 100_000, 200_000, 400_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 33 },

  // Accoglienza
  { id: "welcome-procedure", category: "welcome", title: "Procedura di benvenuto", description: "Qualcuno aspetta all'ingresso, mostra lo spogliatoio e presta una spada. La prima lezione fa meno paura.", effectLabel: "Ogni livello: +1% di probabilità che chi fa la prova si iscriva · Livello 5: +5%", effect: "enrollmentProgress", effectPerLevel: 0.01, baseCost: 50, costGrowth: LEVEL_GROWTH, levelCosts: [50, 100, 200, 400, 800], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 0 },
  { id: "clear-material", category: "welcome", title: "Materiale informativo chiaro", description: "Orari, costi e percorso spiegati in un foglio solo. A prova di JarJar.", effectLabel: "Ogni livello: +1,5% di probabilità che chi fa la prova si iscriva · Livello 5: +7,5%", effect: "enrollmentProgress", effectPerLevel: 0.015, baseCost: 150, costGrowth: LEVEL_GROWTH, levelCosts: [150, 300, 600, 1_200, 2_400], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 3 },
  { id: "tested-intro", category: "welcome", title: "Lezione introduttiva collaudata", description: "Sempre la stessa lezione, rifinita a ogni prova. La prima croce viene bene a tutti.", effectLabel: "Ogni livello: +2% di probabilità che chi fa la prova si iscriva · Livello 5: +10%", effect: "enrollmentProgress", effectPerLevel: 0.02, baseCost: 300, costGrowth: LEVEL_GROWTH, levelCosts: [300, 600, 1_200, 2_400, 4_800], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 8 },
  { id: "prepared-room", category: "welcome", title: "Sala preparata", description: "Uniformi lavate e stirate, spade in fila, luci accese prima di cominciare. Chi entra si sente atteso, e la prova scorre più in fretta.", effectLabel: "Ogni livello: +2,5% di probabilità di iscrizione e la prova dura 1 secondo in meno (mai sotto i 10) · Livello 5: +12,5%", effect: "enrollmentProgress", effectPerLevel: 0.025, additionalEffectsPerLevel: { trialDurationReductionMs: 1_000 }, baseCost: 600, costGrowth: LEVEL_GROWTH, levelCosts: [600, 1_200, 2_400, 4_800, 9_600], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 13 },
  { id: "group-chat", category: "welcome", title: "Chat di Gruppo", description: "Promemoria, foto dell'allenamento e trecento buongiorno al giorno. Chi è nel gruppo, a fine anno rinnova.", effectLabel: "Ogni livello: −10% di probabilità che un **Iscritto** non rinnovi a fine anno · Livello 5: −50%", effect: "departureRiskReduction", effectPerLevel: 0.1, baseCost: 500, costGrowth: LEVEL_GROWTH, levelCosts: [500, 1_000, 2_000, 4_000, 8_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 16 },
  { id: "dedicated-helper", category: "welcome", title: "Collaboratore dedicato", description: "Un allievo esperto si mette accanto a ogni nuovo arrivato. L'[[a:Istruttore]] insegna meglio, e nessuno resta in fondo alla sala a guardarsi le scarpe.", effectLabel: "Ogni livello: +3% di probabilità di iscrizione e [[a:Istruttori]] il 10% più efficaci nel convincere chi prova · Livello 5: +15% e +50%", effect: "enrollmentProgress", effectPerLevel: 0.03, additionalEffectsPerLevel: { instructorEnrollmentEffectiveness: 0.1 }, baseCost: 2_500, costGrowth: LEVEL_GROWTH, levelCosts: [2_500, 5_000, 10_000, 20_000, 40_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 18 },
  { id: "order-welcome", category: "welcome", title: "Accoglienza dell'Ordine", description: "Due chiacchiere sul porkside dopo la lezione. Nessuno sa spiegare bene perché funzioni, ma funziona.", effectLabel: "Ogni livello: +4% di probabilità che chi fa la prova si iscriva · Livello 5: +20%", effect: "enrollmentProgress", effectPerLevel: 0.04, baseCost: 5_000, costGrowth: LEVEL_GROWTH, levelCosts: [5_000, 10_000, 20_000, 40_000, 80_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 23 },
  { id: "memorable-experience", category: "welcome", title: "Esperienza memorabile", description: "Alla prima lezione si insegna un pezzo della Settima. Chi prova non se lo scorda, e chi guarda dalle altre classi chiede quando tocca a lui.", effectLabel: "Ogni livello: +6% di probabilità di iscrizione e +5% che dalla prova arrivi un **Contatto** in più · Livello 5: +30% e +25%", effect: "enrollmentProgress", effectPerLevel: 0.06, additionalEffectsPerLevel: { failedTrialRetryChance: 0.05 }, baseCost: 10_000, costGrowth: LEVEL_GROWTH, levelCosts: [10_000, 25_000, 50_000, 100_000, 200_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 28, requiredCategoryPoints: { instructors: 10 } },
  { id: "bring-a-friend", category: "welcome", title: "Porta un amico", description: "La prova è gratis anche per l'amico. L'amico, di solito, non lo sapeva.", effectLabel: "Ogni livello: +3% di probabilità che un nuovo **Iscritto** porti un amico tra i **Contatti** · Livello 5: 15%", effect: "referralChance", effectPerLevel: 0.03, baseCost: 25_000, costGrowth: LEVEL_GROWTH, levelCosts: [25_000, 50_000, 100_000, 200_000, 400_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 33 },

  // Attrezzatura
  { id: "official-supplier", category: "equipment", title: "Fornitore ufficiale", description: "Un conto aperto con Lama di Luce: le spade nuove arrivano quando servono. Il listino, purtroppo, arriva insieme a loro.", effectLabel: "Sblocca l'acquisto delle **Spade**", effect: "officialSwordSupplierUnlock", effectPerLevel: 1, baseCost: 500, costGrowth: LEVEL_GROWTH, levelCosts: [500], maxLevel: 1, requiredFame: noFame, requiredBranchPoints: 0 },
  { id: "jukebox", category: "equipment", title: "Jukebox", description: "Una colonna sonora per le tue giornate in palestra. Scegli tu cosa ascoltare, anche quando cambi scuola.", effectLabel: "Apre il **Jukebox delle Onde** e il negozio musicale. I brani si acquistano a parte. Non cambia i punti o i prezzi del ramo.", effect: "jukeboxUnlock", effectPerLevel: 1, baseCost: 2_500, costGrowth: LEVEL_GROWTH, maxLevel: 1, requiredFame: noFame, optional: true, requiredUpgradeLevels: { "official-supplier": 1 } },
  { id: "pre-event-check", category: "equipment", title: "Controllo prima dell'uso", description: "Uno sguardo a lame, else e batterie prima di uscire. Meglio accorgersene in palestra che a metà dimostrazione.", effectLabel: "Ogni livello: le **Spade** si consumano il 2% in meno in eventi e corsi · Livello 5: −10%", effect: "equipmentWearReduction", effectPerLevel: 0.02, baseCost: 100, costGrowth: LEVEL_GROWTH, levelCosts: [100, 200, 400, 800, 1_600], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 0 },
  { id: "maintenance-kit", category: "equipment", title: "Kit di manutenzione", description: "Cacciaviti, saldatore e nastro isolante nella stessa cassetta. Le riparazioni vanno più veloci, e nessuno usa più le chiavi di casa.", effectLabel: "Ogni livello: i collaboratori dell'[[a:Attrezzatura]] riparano il 10% più in fretta · Livello 5: +50%", effect: "equipmentAutomationMultiplier", effectPerLevel: 0.1, baseCost: 250, costGrowth: LEVEL_GROWTH, levelCosts: [250, 500, 1_000, 2_000, 4_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 4 },
  { id: "wave-rollup", category: "equipment", title: "Roll-up delle Onde", description: "Un telo in un tubo: si srotola in tre secondi, si riarrotola in venti minuti di imprecazioni. Ma il logo si vede dal fondo della piazza.", effectLabel: "Ogni livello: +5% **Contatti** a ogni evento · Livello 5: +25%", effect: "eventContactsMultiplier", effectPerLevel: 0.05, baseCost: 750, costGrowth: LEVEL_GROWTH, levelCosts: [750, 1_500, 3_000, 6_000, 12_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 6 },
  { id: "organized-rack", category: "equipment", title: "Banco da lavoro", description: "Un banco tutto per le spade. Nei momenti morti i collaboratori preparano i pezzi, così al prossimo guasto mezzo lavoro è già fatto.", effectLabel: "Nei momenti morti l'[[a:Attrezzatura]] mette da parte lavoro pronto per i guasti · Ogni livello: la scorta può arrivare al 2% dell'usura massima delle **Spade** · Livello 5: al 10%", effect: "equipmentPreparedWorkCapacity", effectPerLevel: 0.02, baseCost: 500, costGrowth: LEVEL_GROWTH, levelCosts: [500, 750, 1_000, 1_500, 2_500], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 9 },
  { id: "essential-parts", category: "equipment", title: "Ricambi essenziali", description: "Interruttori, molle e batterie di scorta nel cassetto. Una spada rotta torna in sala in metà del tempo.", effectLabel: "Ogni livello: 15 punti di lavoro in meno per riparare una **Spada** rotta · da 150 a 75 al livello 5", effect: "equipmentSwordRepairWorkReduction", effectPerLevel: 15, baseCost: 1_000, costGrowth: LEVEL_GROWTH, levelCosts: [1_000, 2_000, 4_000, 8_000, 16_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 13 },
  { id: "checklist", category: "equipment", title: "Lista di controllo", description: "Una lista appesa al muro: cosa si controlla, quando e chi lo fa. Le spade si consumano meno, e le discussioni pure.", effectLabel: "Ogni livello: le **Spade** si consumano il 4% in meno in eventi e corsi · Livello 5: −20%", effect: "equipmentWearReduction", effectPerLevel: 0.04, baseCost: 2_500, costGrowth: LEVEL_GROWTH, levelCosts: [2_500, 5_000, 10_000, 20_000, 40_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 18 },
  { id: "equipment-register", category: "equipment", title: "Registro dell'attrezzatura", description: "Ogni spada ha la sua scheda: guasti, riparazioni, chi l'ha usata per ultimo. Il colpevole, adesso, ha un nome.", effectLabel: "Ogni livello: i collaboratori dell'[[a:Attrezzatura]] riparano il 10% più in fretta · Livello 5: +50%", effect: "equipmentAutomationMultiplier", effectPerLevel: 0.1, baseCost: 5_000, costGrowth: LEVEL_GROWTH, levelCosts: [5_000, 10_000, 20_000, 40_000, 80_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 23 },
  { id: "all-fixed", category: "equipment", title: "Le abbiamo messe a posto tutte", description: "Una frase detta tante volte. Stavolta è vera.", effectLabel: "Ogni livello: le **Spade** si consumano il 4% in meno in eventi e corsi · Livello 5: −20%", effect: "equipmentWearReduction", effectPerLevel: 0.04, baseCost: 10_000, costGrowth: LEVEL_GROWTH, levelCosts: [10_000, 25_000, 50_000, 100_000, 200_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 28, requiredUpgradeLevels: { "official-supplier": 1, "pre-event-check": 1, "maintenance-kit": 1, "organized-rack": 1, "essential-parts": 1, "checklist": 1, "equipment-register": 1, "wave-rollup": 1 } },

  // Gadget
  { id: "gadget-showcase", category: "gadget", title: "Vetrina della scuola", description: "Una teca all'ingresso con magliette, toppe e portachiavi. Prima o poi tutti gli iscritti ci passano davanti, e qualcuno si ferma.", effectLabel: "Quota degli **Iscritti** che vede il catalogo: 10% · 20% · 35% · 50% · 75% · 100% al livello 5", effect: "gadgetMemberReachTier", effectPerLevel: 1, baseCost: 2_500, costGrowth: LEVEL_GROWTH, levelCosts: [2_500, 5_000, 10_000, 25_000, 50_000], maxLevel: 5, requiredFame: noFame, requiredUnlocks: ["gadget"], requiredBranchPoints: 0 },
  { id: "gadget-design-tools", category: "gadget", title: "Strumenti di progettazione", description: "Un programma di disegno e qualche ora di stampante 3D. Il primo prototipo arriva prima, e somiglia di più al disegno.", effectLabel: "Ogni livello: il primo prototipo si sviluppa il 20% più in fretta · Livello 5: +100%, cioè in metà tempo", effect: "gadgetDevelopmentSpeed", effectPerLevel: 0.2, baseCost: 5_000, costGrowth: LEVEL_GROWTH, levelCosts: [5_000, 10_000, 20_000, 40_000, 80_000], maxLevel: 5, requiredFame: noFame, requiredUnlocks: ["gadget"], requiredBranchPoints: 0 },
  { id: "gadget-order-management", category: "gadget", title: "Gestione degli ordini", description: "Un foglio di calcolo al posto dei post-it. Ogni mese si seguono più ordini, e se ne perdono meno.", effectLabel: "Ogni livello: +20% di proposte di vendita gestite ogni mese · Livello 5: il doppio", effect: "gadgetSalesCapacity", effectPerLevel: 0.2, baseCost: 10_000, costGrowth: LEVEL_GROWTH, levelCosts: [10_000, 20_000, 40_000, 80_000, 160_000], maxLevel: 5, requiredFame: noFame, requiredUnlocks: ["gadget"], requiredBranchPoints: 2 },
  { id: "gadget-revision-lab", category: "gadget", title: "Laboratorio revisioni", description: "Un angolo dove smontare, correggere e riprovare. Il secondo tentativo arriva prima, e il terzo, se serve, ancora prima.", effectLabel: "Ogni livello: le revisioni si preparano il 20% più in fretta · Livello 5: +100%, cioè in metà tempo", effect: "gadgetRevisionSpeed", effectPerLevel: 0.2, baseCost: 5_000, costGrowth: LEVEL_GROWTH, levelCosts: [5_000, 10_000, 20_000, 40_000, 80_000], maxLevel: 5, requiredFame: noFame, requiredUnlocks: ["gadget"], requiredBranchPoints: 3 },
  { id: "gadget-online-store", category: "gadget", title: "Negozio online", description: "Il catalogo arriva anche ai **follower**, che comprano dal divano. Non serve neanche venire in palestra, purtroppo.", effectLabel: "Quota dei **follower** che vede il catalogo: 1% · 3% · 5% · 10% · 20% · 35% · 50% · 75% · 100% al livello 9", effect: "gadgetFollowerReachTier", effectPerLevel: 1, baseCost: 5_000, costGrowth: LEVEL_GROWTH, levelCosts: [5_000, 7_500, 11_000, 17_000, 25_000, 38_000, 57_000, 85_000, 128_000], maxLevel: 9, requiredFame: noFame, requiredUnlocks: ["gadget", "social"], requiredBranchPoints: 3 },
  { id: "rhythm-gamer", category: "gadget", title: "Rhythm Gamer", description: "Anni di giochi musicali, finalmente messi a bilancio. Il collaudo va a tempo.", effectLabel: "Ogni livello: +20% di probabilità di aprire la rarità successiva dopo il collaudo · Livello 5: il doppio", effect: "gadgetRarityChanceMultiplier", effectPerLevel: 0.2, baseCost: 7_500, costGrowth: LEVEL_GROWTH, levelCosts: [7_500, 15_000, 30_000, 60_000, 120_000], maxLevel: 5, requiredFame: noFame, requiredUnlocks: ["gadget"], requiredBranchPoints: 5 },
  { id: "gadget-sales-training", category: "gadget", title: "Formazione commerciale", description: "I collaboratori imparano a proporre senza insistere. Chi era indeciso, alla fine, compra.", effectLabel: "Ogni livello: su 100 proposte, 2 vendite in più · Livello 5: 10 in più", effect: "gadgetSalesConversion", effectPerLevel: 0.02, baseCost: 15_000, costGrowth: LEVEL_GROWTH, levelCosts: [15_000, 30_000, 60_000, 120_000, 240_000], maxLevel: 5, requiredFame: noFame, requiredUnlocks: ["gadget"], requiredBranchPoints: 8 },
  { id: "gadget-event-stall", category: "gadget", title: "Banchetto agli eventi", description: "Un tavolino pieghevole, una tovaglia con il logo e un collaboratore che sorride a chiunque passi. Si vende quello che il laboratorio riesce a preparare, non un portachiavi di più.", effectLabel: "Agli [[Eventi]] seguiti dai collaboratori, ogni livello: il 5% delle persone incontrate compra un gadget, fino a +10% delle vendite del laboratorio nel mese · Livello 5: il 25%, fino a +50%", effect: "gadgetEventStall", effectPerLevel: 1, baseCost: 20_000, costGrowth: LEVEL_GROWTH, levelCosts: [20_000, 40_000, 80_000, 160_000, 320_000], maxLevel: 5, requiredFame: noFame, requiredUnlocks: ["gadget"], requiredBranchPoints: 10 },
  { id: "gadget-cross-selling", category: "gadget", title: "Vendita abbinata", description: "«Con la maglietta, la toppa è a metà prezzo.» Ogni tanto un ordine se ne porta dietro un altro.", effectLabel: "Ogni livello: +5% di probabilità che una vendita ne porti un'altra, di un altro gadget · Livello 5: 25%", effect: "gadgetCrossSell", effectPerLevel: 0.05, baseCost: 25_000, costGrowth: LEVEL_GROWTH, levelCosts: [25_000, 50_000, 100_000, 200_000, 400_000], maxLevel: 5, requiredFame: noFame, requiredUnlocks: ["gadget"], requiredGadgetProduct: "mug", requiredBranchPoints: 12 },
  { id: "multitasking", category: "gadget", title: "Multitasking", description: "Due progetti sullo stesso tavolo, poi tre. Le colle si somigliano tutte.", effectLabel: "Livello 1: due lavori insieme · Livello 2: tre · ognuno alla velocità piena del laboratorio", effect: "gadgetWorkCapacity", effectPerLevel: 1, baseCost: 150_000, costGrowth: LEVEL_GROWTH, levelCosts: [150_000, 750_000], maxLevel: 2, requiredFame: noFame, requiredUnlocks: ["gadget"], requiredBranchPoints: 20 },

  // Insegnamento
  { id: "talent-eye", category: "instructors", title: "Occhio del Maestro", description: "Certi talenti si riconoscono da come impugnano la spada. Altri da come la fanno cadere.", effectLabel: "Senza il nodo Arena e Stile degli atleti restano «?» · Livello 1: si vedono dopo il Corso Y · Livello 2: si vedono dall'iscrizione", effect: "officialStatsVisibilityTier", effectPerLevel: 1, baseCost: 1_000, costGrowth: LEVEL_GROWTH, levelCosts: [1_000, 10_000], maxLevel: 2, requiredFame: noFame, requiredBranchPoints: 0 },
  { id: "technical-arena", category: "instructors", title: "Percorso Tecnico", description: "Sblocca Arena Tecnica, il primo passo per chi vuole combattere sul serio. Ogni livello la rende più breve, non più facile.", effectLabel: "Livello 1: apre il corso Arena Tecnica (120 secondi) · Ogni livello in più: 20 secondi in meno · Livello 5: 40 secondi", effect: "agonistCourseTier", effectPerLevel: 1, baseCost: 1_000, costGrowth: LEVEL_GROWTH, levelCosts: [1_000, 2_000, 5_000, 7_500, 10_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 0 },
  {
    id: "instructor-versatility",
    category: "instructors",
    title: "Master of none",
    description: "[[a:Istruttori]] che sanno un po' di tutto, ed è proprio questo il punto. Più rami a testa, più promossi ai corsi e, alla fine, scelta libera dopo il Corso Y.",
    effectLabel: "Livelli 1–2: ogni [[a:Istruttore]] può insegnare un ramo in più · Livello 3: +10 punti percentuali di promossi ai corsi · Livello 4: +20 · Livello 5: dopo il Corso Y si scelgono tutti i rami",
    effect: "instructorBranchCapacity",
    effectPerLevel: 0,
    effectsByLevel: [
      { instructorBranchCapacity: 1 },
      { instructorBranchCapacity: 1 },
      { trainingExamSuccessChance: 0.1 },
      { trainingExamSuccessChance: 0.1 },
      { unrestrictedFormBranches: 1 },
    ],
    baseCost: 2_000,
    costGrowth: LEVEL_GROWTH,
    levelCosts: [2_000, 4_000, 8_000, 16_000, 32_000],
    maxLevel: 5,
    requiredFame: noFame,
    requiredBranchPoints: 1,
  },
  { id: "e-learning", category: "instructors", title: "Istruttori in e-Learning", description: "Il corso è registrato e gli [[a:Istruttori]] lo seguono da soli. Le domande si fanno nei commenti, le risposte arrivano a volte.", effectLabel: "Per ogni Forma, avvia il primo corso ordinario nel Centro didattico. Appena un collega è abilitato, gli altri [[a:Istruttori]] si iscrivono da soli se ci sono fondi · Livello 1 per Forma 1 · Livello 2 anche per Forma 2 · Livello 3 anche per Corso Y · Chi si forma così impara e insegna più lentamente finché un Tecnico della Forma non lo aggiorna", effect: "instructorSelfTrainingTier", effectPerLevel: 1, baseCost: 1_500, costGrowth: LEVEL_GROWTH, levelCosts: [1_500, 6_000, 20_000], maxLevel: 3, requiredFame: noFame, requiredUnlocks: ["forms"], requiredBranchPoints: 3 },
  { id: "sis-accreditation", category: "instructors", title: "Tu conosci la SIS?", description: "Si aprono le candidature alla Scuola Internazionale Superiore. I Corsi Tecnici vanno più veloci, e la domanda del titolo trova finalmente risposta.", effectLabel: "Livello 1: apre i Corsi Tecnici della SIS · Livello 2: corsi il 10% più veloci · Livello 3: +20% · Livello 4: +30%", effect: "sisTechnicianCourseUnlock", effectPerLevel: 1, effectLevelCap: 1, baseCost: 5_000, costGrowth: LEVEL_GROWTH, levelCosts: [5_000, 10_000, 20_000, 40_000], maxLevel: 4, requiredFame: noFame, requiredBranchPoints: 9 },
  { id: "cost-of-service", category: "instructors", title: "Il costo del Servizio", description: "Attestati da Istruttore e qualifiche da Tecnico costano un po' meno. Il Servizio resta impagabile, ma almeno la quota scende.", effectLabel: "Ogni livello: corsi per Istruttori e Tecnici il 5% più economici · Livello 5: −25%", effect: "courseCostReduction", effectPerLevel: 0.05, baseCost: 2_500, costGrowth: LEVEL_GROWTH, levelCosts: [2_500, 5_000, 10_000, 25_000, 50_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 10 },
  { id: "promiscuous-instructor", category: "instructors", title: "Didattica di gruppo", description: "Ogni [[a:Istruttore]] segue fino a sei allievi. Se è anche Tecnico, può formare in parallelo fino a sei colleghi, anche su Forme diverse.", effectLabel: "Livelli 1–5 · Un posto in più per classe, da 2 a 6, sia per gli allievi sia per i colleghi dei Tecnici. Livello 6 · Un corso in più all'anno per ogni persona.", effect: "instructorStudentCapacity", effectPerLevel: 1, effectLevelCap: 5, baseCost: 10_000, costGrowth: LEVEL_GROWTH, levelCosts: [10_000, 25_000, 50_000, 100_000, 200_000, 400_000], maxLevel: 6, requiredFame: noFame, requiredBranchPoints: 12 },
  {
    id: "agonist-course-intensity",
    category: "instructors",
    title: "Nessun Rancore",
    emphasizedTitlePart: "Rancor",
    description: "Arena Tecnica diventa Corso Agonisti, poi arriva la Preparazione agonistica. Si combatte più forte, e a fine assalto ci si stringe la mano.",
    effectLabel: "Livello 1: Arena Tecnica diventa Corso Agonisti (1.000 €, 60 secondi) · Livelli 2–4: il corso può dare fino a +4 in Arena e Stile · Livello 5: apre la Preparazione agonistica · Livelli 6–10: Preparazione il 10% più efficace a livello · Livello 10: anche fino a +5 in Arena e Stile",
    effect: "agonistCourseStatMaximum",
    effectPerLevel: 0,
    effectsByLevel: [
      {},
      { agonistCourseStatMaximum: 1 },
      { agonistCourseStatMaximum: 1 },
      { agonistCourseStatMaximum: 1 },
      {},
      { athleticPreparationPower: 0.1 },
      { athleticPreparationPower: 0.1 },
      { athleticPreparationPower: 0.1 },
      { athleticPreparationPower: 0.1 },
      { agonistCourseStatMaximum: 1, athleticPreparationPower: 0.1 },
    ],
    baseCost: 25_000,
    costGrowth: LEVEL_GROWTH,
    levelCosts: [25_000, 37_500, 56_000, 84_000, 127_000, 190_000, 285_000, 427_000, 641_000, 961_000],
    maxLevel: 10,
    requiredFame: noFame,
    requiredBranchPoints: 28,
    requiredUpgradeLevels: { "technical-arena": 3 },
  },
  { id: "pagosport", category: "instructors", title: "PagoSport", description: "Un piano formativo più ampio, un corso in più all'anno e tutto più veloce. Il nome lo dice: non è gratis.", effectLabel: "Livello 1: un corso in più all'anno per ogni persona · Livello 2: Corsi Tecnici il 50% più veloci · Livello 3: tutti i corsi il 50% più veloci", effect: "annualFormCapacity", effectPerLevel: 1, effectLevelCap: 1, baseCost: 100_000, costGrowth: LEVEL_GROWTH, levelCosts: [100_000, 150_000, 225_000], maxLevel: 3, requiredFame: noFame, requiredBranchPoints: 38 },

  // Organizzazione
  { id: "shared-calendar", category: "organization", title: "Manuale operativo", description: "Tutto quello che si impara, scritto in un manuale. I collaboratori crescono più in fretta, e nessuno deve rispiegare tutto da capo.", effectLabel: "Ogni livello: i collaboratori guadagnano Maestria il 10% più in fretta · Livello 5: +50%", effect: "masteryExperienceMultiplier", effectPerLevel: 0.1, baseCost: 500, costGrowth: LEVEL_GROWTH, levelCosts: [500, 1_000, 2_000, 4_000, 8_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 0 },
  // Gli identificativi originali conservano gli acquisti nei salvataggi precedenti.
  { id: "collaborator-shifts", category: "organization", title: "Tutoraggio", description: "Perché reinventare la ruota quando qualcuno può spiegarti come si fa?", effectLabel: "Ogni livello dà +20% di esperienza a chi ha un collega con un grado di Maestria superiore nello stesso settore. Il bonus vale una sola volta e arriva al +100% al livello 5.", effect: "tutoringExperienceBonus", effectPerLevel: 0.2, baseCost: 2_500, costGrowth: LEVEL_GROWTH, levelCosts: [2_500, 5_000, 10_000, 20_000, 40_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 3 },
  { id: "standard-procedures", category: "organization", title: "Procedure standard", description: "Ogni lavoro ripetitivo ha la sua procedura. Le automazioni girano più in fretta, e nessuno inventa più scorciatoie creative.", effectLabel: "Ogni livello: tutti i collaboratori lavorano il 5% più in fretta · Livello 5: +25%", effect: "automationMultiplier", effectPerLevel: 0.05, baseCost: 5_000, costGrowth: LEVEL_GROWTH, levelCosts: [5_000, 10_000, 20_000, 40_000, 80_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 8 },
  { id: "training-office", category: "organization", title: "Ufficio formazione", description: "Un ufficio, un foglio di calcolo e una sola domanda: quale Forma ci manca? Chi ha più Maestria parte per primo, gli altri fanno il tifo.", effectLabel: "Nella scheda Istruttori, l’Ufficio sceglie la Forma con meno insegnanti e il collaboratore con più Maestria. «Max» avvia tutti i corsi possibili con i Fondi disponibili. Per i Tecnici serve la SIS.", effect: "quickTeacherTrainingUnlock", effectPerLevel: 1, baseCost: 15_000, costGrowth: LEVEL_GROWTH, levelCosts: [15_000], maxLevel: 1, requiredFame: noFame, requiredBranchPoints: 8 },
  { id: "registration-form", category: "organization", title: "Modulo di iscrizione", description: "Un modulo solo, chiaro, da firmare una volta. Le quote arrivano tutte, e la segreteria smette di rincorrere le persone.", effectLabel: "Ogni livello: +5% di entrate dalle quote mensili · Livello 5: +25%", effect: "membershipIncomeMultiplier", effectPerLevel: 0.05, baseCost: 5_000, costGrowth: LEVEL_GROWTH, levelCosts: [5_000, 10_000, 20_000, 40_000, 80_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 13 },
  { id: "operational-priorities", category: "organization", title: "Scuola di eccellenza", description: "Un buon collaboratore fa il proprio lavoro. Una Leggenda insegna agli altri come farlo meglio.", effectLabel: "Ogni collaboratore con il grado di Maestria Leggenda aumenta del 2% la produttività degli altri nello stesso settore, fino al +20%. Conta il grado, qualunque sia la rarità.", effect: "productivityPerLegend", effectPerLevel: 0.02, baseCost: 25_000, costGrowth: LEVEL_GROWTH, levelCosts: [25_000], maxLevel: 1, requiredFame: noFame, requiredBranchPoints: 18, requiredUpgradeLevels: { "collaborator-shifts": 1 } },
  { id: "order-secretariat", category: "organization", title: "A.N.D.E.R.", description: "Arriva A.N.D.E.R., che si occupa di notifiche, quote e pratiche. Non dorme, non sbaglia, e ci tiene a farlo sapere.", effectLabel: "Ogni livello: +10% sulle entrate mensili di quote e Social · Livello 5: +50%", effect: "incomeMultiplier", effectPerLevel: 0.1, baseCost: 10_000, costGrowth: LEVEL_GROWTH, levelCosts: [10_000, 25_000, 50_000, 100_000, 200_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 18 },
  { id: "deposit-account", category: "organization", title: "Conto deposito", description: "La banca paga poco, ma paga. Il tesoriere dorme meglio.", effectLabel: "Ogni livello: ogni mese +0,5% di interessi sui **Fondi**, contando al massimo 250.000 € · Livello 5: +2,5%, fino a 6.250 € al mese", effect: "depositInterestRate", effectPerLevel: 0.005, baseCost: 10_000, costGrowth: LEVEL_GROWTH, levelCosts: [10_000, 20_000, 40_000, 80_000, 160_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 23 },
  // Andrea, 08/10: un creditore per livello; il tasso scende dal 20% al 5% (src/game/debt.ts).
  { id: "cash-advance", category: "organization", title: "Anticipo di cassa", description: "A volte i soldi non bastano e bisogna chiedere dei Prestiti per rendere una Scuola veramente grandiosa. Ma attento a scegliere con chi contrai i tuoi debiti...", effectLabel: "Nella Pianificazione delle Onde puoi spendere più dei **Fondi**: il debito si restituisce in 12 rate mensili, con gli interessi del creditore · Livello 1: +20% · 2: +16,25% · 3: +12,5% · 4: +8,75% · Livello 5: +5%", effect: "cashAdvanceLevel", effectPerLevel: 1, baseCost: 3_000, costGrowth: LEVEL_GROWTH, levelCosts: [3_000, 6_000, 12_000, 24_000, 48_000], maxLevel: 5, requiredFame: noFame, requiredBranchPoints: 8, levelNotes: [
    "La Yakuza (+20%): niente scartoffie, solo contanti. Il tuo contatto non conosce la tua lingua, ma sa bene dove abiti.",
    "Tuo cugino (+16,25%): ti fa volentieri un prestito, ma lo ricorderà a ogni festa comandata in famiglia fino alla fine dei tuoi giorni.",
    "Un politico locale (+12,5%): fondi per lo sport giovanile, dice. Ma in cambio vorrà che presenziamo, spade in mano, a ogni campagna elettorale.",
    "Un genovese (+8,75%): ha detto sì senza pensarci due volte. Ha preparato un piano di rientro in 12 punti, e c'è scritto che dobbiamo ripagargli con gli interessi pure la penna.",
    "Banca SanPolaris (+5%): i tassi sono molto vantaggiosi, ma dopo aver parlato col direttore abbiamo aperto un conto, un fondo pensione e una polizza sulla vita delle spade.",
  ] },

  // Network delle Onde: si apre con le scuole fondate.
  { id: "multi-site-coordination", category: "network", title: "Coordinamento multi-sede", description: "Le scuole del Network condividono strumenti e procedure. Quello che funziona in una sede, adesso funziona in tutte.", effectLabel: "Ogni livello: tutti i collaboratori lavorano il 10% più in fretta · Livello 5: +50%", effect: "automationMultiplier", effectPerLevel: 0.1, baseCost: 25_000, costGrowth: LEVEL_GROWTH, levelCosts: [25_000, 50_000, 100_000, 200_000, 400_000], maxLevel: 5, requiredFame: noFame, requiredNetworkSchools: 1, requiredBranchPoints: 0 },
  {
    id: "time-is-money", category: "network", title: "Il tempo è denaro",
    description: "Abbiamo scoperto che il tempo scorre più velocemente quando ci si diverte, quindi abbiamo deciso che ci stiamo divertendo moltissimo.",
    effectLabel: "Ogni livello dà +5% ai Fondi guadagnati (massimo +20%) e sblocca una velocità in più (2×, 3×, 4×, 5×). Puoi cambiarla accanto alla pausa. Le email scritte da te restano al tuo ritmo.",
    effect: "gameSpeedLevel", effectPerLevel: 1, additionalEffectsPerLevel: { fundsGainBonus: 0.05 },
    baseCost: 25_000, costGrowth: LEVEL_GROWTH, levelCosts: [25_000, 150_000, 500_000, 1_000_000],
    maxLevel: TIME_IS_MONEY_MAX_LEVEL, requiredFame: noFame, requiredBranchPoints: 0,
    requiredNetworkSchools: 1, levelNetworkSchools: [1, 2, 3, 4],
  },
  { id: "instructor-exchange", category: "network", title: "Scambio di Istruttori", description: "Un mese qui, un mese là. Tornano con idee nuove e una valigia di spade da riparare.", effectLabel: "Ogni livello: tutti i corsi il 10% più veloci · Livello 5: +50%", effect: "courseSpeedBonus", effectPerLevel: 0.1, baseCost: 20_000, costGrowth: LEVEL_GROWTH, levelCosts: [20_000, 40_000, 80_000, 160_000, 320_000], maxLevel: 5, requiredFame: noFame, requiredNetworkSchools: 2, requiredBranchPoints: 0 },
  { id: "recommendation-letters", category: "network", title: "Lettere di raccomandazione", description: "Tre righe firmate dalla Sede madre aprono porte che nemmeno sapevi chiuse.", effectLabel: "Ogni livello: +1 punto **Reputazione** alla prossima fondazione · Livello 3: +3", effect: "foundationReputationBonus", effectPerLevel: 1, baseCost: 100_000, costGrowth: LEVEL_GROWTH, levelCosts: [100_000, 300_000, 900_000], maxLevel: 3, requiredFame: noFame, requiredNetworkSchools: 3, requiredBranchPoints: 0 },
  { id: "network-circuit", category: "network", title: "Circuito del Network", description: "Le scuole si passano piazze, date e contatti. Il gazebo, invece, se lo tengono stretto.", effectLabel: "Ogni livello: +1% di **Contatti** dagli eventi per ogni scuola del [[Network]]", effect: "networkEventContactBonus", effectPerLevel: 0.01, baseCost: 100_000, costGrowth: LEVEL_GROWTH, levelCosts: [100_000, 200_000, 400_000, 800_000, 1_600_000], maxLevel: 5, requiredFame: noFame, requiredNetworkSchools: 4, requiredBranchPoints: 0 },
  { id: "masters-roll", category: "network", title: "Albo dei Maestri", description: "Gli [[a:Istruttori]] del [[Network]] seguono i nuovi arrivati anche prima che arrivino. Non chiedere come.", effectLabel: "Ogni livello: +10% che un nuovo **Iscritto** arrivi con la Forma 1 · Livello 5: 50%", effect: "enrollmentFormOneChance", effectPerLevel: 0.1, baseCost: 150_000, costGrowth: LEVEL_GROWTH, levelCosts: [150_000, 300_000, 600_000, 1_200_000, 2_400_000], maxLevel: 5, requiredFame: noFame, requiredNetworkSchools: 5, requiredBranchPoints: 0 },
  { id: "national-sponsor", category: "network", title: "Sponsor nazionale", description: "Un marchio, sei scuole, un solo contratto. Il logo va sulla manica sinistra.", effectLabel: "Ogni livello: +1.000 € al mese per ogni scuola del [[Network]]", effect: "networkSponsorIncome", effectPerLevel: 1_000, baseCost: 500_000, costGrowth: LEVEL_GROWTH, levelCosts: [500_000, 1_500_000, 4_500_000], maxLevel: 3, requiredFame: noFame, requiredNetworkSchools: 6, requiredBranchPoints: 0 },
  { id: "network-arena", category: "network", title: "Arena del Network", description: "Chi arriva ha già visto combattere sette scuole. Si nota dal primo saluto.", effectLabel: "Ogni livello: Arena e Stile di partenza dei nuovi atleti +5% · Livello 3: +15%", effect: "athleteBaseStatsBonus", effectPerLevel: 0.05, baseCost: 1_000_000, costGrowth: LEVEL_GROWTH, levelCosts: [1_000_000, 3_000_000, 9_000_000], maxLevel: 3, requiredFame: noFame, requiredNetworkSchools: 7, requiredBranchPoints: 0 },
  { id: "legends-visit", category: "network", title: "Leggende in visita", description: "Otto scuole fanno rumore. Qualche [[r:Leggendario]] passa a vedere di persona.", effectLabel: "Ogni livello: +20% di probabilità di trovare [[r:Leggendari]] tra i nuovi **Contatti** · Livello 3: +60%", effect: "legendaryAppearanceBonus", effectPerLevel: 0.2, baseCost: 2_000_000, costGrowth: LEVEL_GROWTH, levelCosts: [2_000_000, 6_000_000, 18_000_000], maxLevel: 3, requiredFame: noFame, requiredNetworkSchools: 8, requiredBranchPoints: 0 },
  { id: "grand-council", category: "network", title: "Gran Consiglio", description: "Nove scuole, un tavolo, nessuno d'accordo. Però votano tutti per te.", effectLabel: "La **Reputazione** della prossima fondazione vale il doppio", effect: "foundationReputationDouble", effectPerLevel: 1, baseCost: 10_000_000, costGrowth: LEVEL_GROWTH, levelCosts: [10_000_000], maxLevel: 1, requiredFame: noFame, requiredNetworkSchools: 9, requiredBranchPoints: 0 },
  // Percorsi Segreti: si scoprono con le imprese, non con i punti.
  { id: "project-x", category: "secrets", title: "Corso X", description: "Un anno dedicato a una Forma 1 più avanzata e ai primi rudimenti di Forma 2 in arena. Chi ci arriva, di solito, non torna indietro.", effectLabel: "Apre il Corso X, con le sue qualifiche da Istruttore e Tecnico", effect: "courseXUnlock", effectPerLevel: 1, baseCost: 1, costGrowth: LEVEL_GROWTH, levelCosts: [1], maxLevel: 1, requiredFame: noFame, secretHint: "Vincere il torneo più superbo dell'anno è solo l'inizio" },
  { id: "divine-touch", category: "secrets", title: "ToccoDiGilo", description: "Gli [[a:Istruttori]] insegnano le Forme a una velocità che non ha spiegazioni. Meglio non chiederne.", effectLabel: "Gli [[a:Istruttori]] insegnano le Forme quasi all'istante (+9999%)", effect: "instructorTeachingSpeed", effectPerLevel: 99.99, baseCost: 1_000_000, costGrowth: LEVEL_GROWTH, levelCosts: [1_000_000], maxLevel: 1, requiredFame: noFame, secretHint: "Esistono forze più grandi di quanto avresti mai potuto immaginare" },

  // Nodi storici: restano nel formato del salvataggio, ma non producono più effetti.
  { id: "athletic-preparation", category: "instructors", title: "Preparazione agonistica", description: "Voce storica accorpata in Nessun Rancore.", effectLabel: "Effetto trasferito", effect: "legacy", effectPerLevel: 0, baseCost: 0, costGrowth: LEVEL_GROWTH, maxLevel: 5, requiredFame: noFame, hidden: true },
  { id: "social-editorial-plan", category: "social", title: "Piano editoriale", description: "Voce storica accorpata in Pubblicità vincente.", effectLabel: "Effetto trasferito", effect: "legacy", effectPerLevel: 0, baseCost: 0, costGrowth: LEVEL_GROWTH, maxLevel: 5, requiredFame: noFame, hidden: true },
  { id: "social-content-distribution", category: "social", title: "Promozione degli eventi", description: "Voce storica conservata per la compatibilità dei salvataggi.", effectLabel: "Nessun effetto", effect: "legacy", effectPerLevel: 0, baseCost: 0, costGrowth: LEVEL_GROWTH, maxLevel: 5, requiredFame: noFame, hidden: true },
  { id: "social-sponsorships", category: "social", title: "Sponsorizzazioni", description: "Voce storica accorpata nel Corso di Marketing.", effectLabel: "Effetto trasferito", effect: "legacy", effectPerLevel: 0, baseCost: 0, costGrowth: LEVEL_GROWTH, maxLevel: 5, requiredFame: noFame, hidden: true },
  { id: "extra-form", category: "instructors", title: "Doppio Corso", description: "Voce storica accorpata in Didattica di gruppo.", effectLabel: "Effetto trasferito", effect: "legacy", effectPerLevel: 0, baseCost: 0, costGrowth: LEVEL_GROWTH, maxLevel: 1, requiredFame: noFame, hidden: true },
  { id: "tiamat-instructor", category: "instructors", title: "Istruttore Tiamat", description: "Voce storica accorpata in Didattica di gruppo.", effectLabel: "Effetto trasferito", effect: "legacy", effectPerLevel: 0, baseCost: 0, costGrowth: LEVEL_GROWTH, maxLevel: 4, requiredFame: noFame, hidden: true },
];

export const UPGRADE_DEFINITIONS: UpgradeDefinition[] = UPGRADE_CATALOG;

export function createInitialUpgradeLevels(): UpgradeLevels {
  return Object.fromEntries(
    UPGRADE_DEFINITIONS.map((definition) => [definition.id, 0]),
  ) as UpgradeLevels;
}

export function getUpgradeDefinition(id: UpgradeId) {
  return UPGRADE_DEFINITIONS.find((upgrade) => upgrade.id === id);
}

/** Il Jukebox è facoltativo e non incide su costi o requisiti di Attrezzatura. */
// Per levels object: the game never modifies one in place (new object on purchase).
const categoryPointsCache = new WeakMap<UpgradeLevels, Map<UpgradeCategory, number>>();

/**
 * Upgrades that stay for the whole career (Andrea, 14/10): the levels bought
 * survive every foundation and the next ones are bought in later schools. They
 * cost no branch points.
 */
export const PERMANENT_UPGRADE_IDS: readonly UpgradeId[] = ["project-x", "time-is-money", "jukebox"];

export function isPermanentUpgrade(upgradeId: UpgradeId): boolean {
  return PERMANENT_UPGRADE_IDS.includes(upgradeId);
}

/** The levels of the permanent upgrades, to lay over a new school's fresh upgrades. */
export function getPermanentUpgradeLevels(levels: UpgradeLevels): Partial<UpgradeLevels> {
  const kept: Partial<UpgradeLevels> = {};
  for (const id of PERMANENT_UPGRADE_IDS) {
    if ((levels[id] ?? 0) > 0) kept[id] = levels[id];
  }
  return kept;
}

export function getUpgradeCategoryPoints(
  levels: UpgradeLevels,
  category: UpgradeCategory,
): number {
  let points = categoryPointsCache.get(levels);
  if (!points) {
    points = new Map();
    for (const definition of UPGRADE_DEFINITIONS) {
      if (definition.hidden || definition.optional) continue;
      points.set(
        definition.category,
        (points.get(definition.category) ?? 0) + (levels[definition.id] ?? 0),
      );
    }
    categoryPointsCache.set(levels, points);
  }
  return points.get(category) ?? 0;
}

export type MissingUpgradeRequirement =
  | { kind: "points"; category: UpgradeCategory; required: number; current: number }
  | { kind: "upgrade"; definition: UpgradeDefinition; level: number };

/**
 * Every requirement that opens a node, in display order: its branch points,
 * then narrative links (points of another branch, a node at a given level).
 */
export function getUpgradeRequirements(
  levels: UpgradeLevels,
  definition: UpgradeDefinition,
): Array<MissingUpgradeRequirement & { met: boolean }> {
  const requirements: Array<MissingUpgradeRequirement & { met: boolean }> = [];
  const pointsFor = (category: UpgradeCategory, required: number) => {
    const current = getUpgradeCategoryPoints(levels, category);
    requirements.push({ kind: "points", category, required, current, met: current >= required });
  };
  if (definition.requiredBranchPoints) pointsFor(definition.category, definition.requiredBranchPoints);
  for (const [category, required = 0] of Object.entries(definition.requiredCategoryPoints ?? {})) {
    pointsFor(category as UpgradeCategory, required);
  }
  for (const [id, level = 0] of Object.entries(definition.requiredUpgradeLevels ?? {})) {
    const required = getUpgradeDefinition(id as UpgradeId);
    if (!required) continue;
    requirements.push({
      kind: "upgrade",
      definition: required,
      level,
      met: (levels[required.id] ?? 0) >= level,
    });
  }
  return requirements;
}

export function getMissingUpgradeRequirement(
  levels: UpgradeLevels,
  definition: UpgradeDefinition,
): MissingUpgradeRequirement | undefined {
  return getUpgradeRequirements(levels, definition).find((requirement) => !requirement.met);
}

export function hasCompletedUpgradePrerequisites(
  levels: UpgradeLevels,
  definition: UpgradeDefinition,
) {
  return !getMissingUpgradeRequirement(levels, definition);
}

/**
 * Prices climb by 20% for every level already bought in the same branch, and
 * go back down at every new school (upgrades start from zero there): the
 * reason to found one. The Network dell'Ordine (already gated by schools) and
 * the secret paths (Corso X at 1 €) keep their own prices.
 *
 * Balance of 15/10/2026 (Andrea): every branch costs about the same to complete,
 * 250 M € for 44 points, in proportion to its points (Organizzazione, 37 points,
 * about 210 M; Gadget, 51, about 290 M). The curve is the same for all; each
 * branch has its own scale on the catalogue prices, so that the cheapest way to
 * complete it adds up to that total (checked in upgrades.test.ts). A new node
 * changes the total: the test fails and the scale has to be computed again.
 */
export const UPGRADE_PRICING = { branchGrowth: 0.2, baseScale: 0.25 };

export const UPGRADE_COMPLETION_TARGET = { euros: 250_000_000, points: 44 };

export const UPGRADE_PRICING_BY_CATEGORY: Partial<Record<UpgradeCategory, { branchGrowth: number; baseScale: number }>> = {
  speed: { branchGrowth: 0.2, baseScale: 0.308 },
  writing: { branchGrowth: 0.2, baseScale: 0.113 },
  charisma: { branchGrowth: 0.2, baseScale: 0.15 },
  welcome: { branchGrowth: 0.2, baseScale: 0.0926 },
  equipment: { branchGrowth: 0.2, baseScale: 0.367 },
  gadget: { branchGrowth: 0.2, baseScale: 0.0174 },
  instructors: { branchGrowth: 0.2, baseScale: 0.0499 },
  organization: { branchGrowth: 0.2, baseScale: 0.502 },
};

export function getUpgradePricing(category: UpgradeCategory) {
  return UPGRADE_PRICING_BY_CATEGORY[category] ?? UPGRADE_PRICING;
}

/** Completed foundations needed to buy the next level of a node. */
export function getRequiredNetworkSchools(
  definition: UpgradeDefinition,
  currentLevel: number,
): number | undefined {
  return definition.levelNetworkSchools?.[currentLevel] ?? definition.requiredNetworkSchools;
}

/** Fastest game speed the player may choose: 1×, plus one step per level of «Il tempo è denaro». */
export function getMaxGameSpeed(levels: UpgradeLevels): number {
  return 1 + getUpgradeEffectTotal(levels, "gameSpeedLevel");
}

/** The bonus applies to earnings only, independently of the selected speed. */
export function getFundsGainMultiplier(levels: UpgradeLevels): number {
  return 1 + getUpgradeEffectTotal(levels, "fundsGainBonus");
}

export function getUpgradeCost(
  definition: UpgradeDefinition,
  currentLevel: number,
  levels?: UpgradeLevels,
) {
  const localCost = definition.levelCosts?.[currentLevel] ??
    definition.baseCost * definition.costGrowth ** currentLevel;
  if (definition.category === "network" || definition.category === "secrets" || definition.optional) {
    return Math.round(localCost);
  }
  const branchPoints = levels ? getUpgradeCategoryPoints(levels, definition.category) : 0;
  const pricing = getUpgradePricing(definition.category);
  return Math.round(
    localCost * pricing.baseScale * (1 + pricing.branchGrowth) ** branchPoints,
  );
}

export function getUpgradePrimaryEffectTotal(
  levels: UpgradeLevels,
  upgradeId: UpgradeId,
): number {
  const definition = getUpgradeDefinition(upgradeId);
  if (!definition) return 0;
  return getDefinitionEffectTotal(
    definition,
    levels[upgradeId] ?? 0,
    definition.effect,
  );
}

function getDefinitionEffectTotal(
  definition: UpgradeDefinition,
  level: number,
  effect: UpgradeEffect,
): number {
  const cappedLevel = Math.min(
    level,
    definition.effectLevelCap ?? definition.maxLevel,
  );
  const effectiveLevel = Math.max(
    0,
    cappedLevel - (definition.effectStartingLevel ?? 1) + 1,
  );
  const repeatedEffectPerLevel =
    (definition.effect === effect ? definition.effectPerLevel : 0) +
    (definition.additionalEffectsPerLevel?.[effect] ?? 0);
  const scheduledEffect = definition.effectsByLevel
    ?.slice(0, cappedLevel)
    .reduce((total, levelEffects) => total + (levelEffects[effect] ?? 0), 0) ?? 0;
  return effectiveLevel * repeatedEffectPerLevel + scheduledEffect;
}

// The game never edits a levels object in place (a purchase makes a new one), so
// each effect is summed once per levels object: the engine asks thousands of times
// a second, and every answer used to walk the whole catalog.
const upgradeEffectTotalsCache = new WeakMap<UpgradeLevels, Map<UpgradeEffect, number>>();

export function getUpgradeEffectTotal(
  levels: UpgradeLevels,
  effect: UpgradeEffect,
): number {
  let totals = upgradeEffectTotalsCache.get(levels);
  if (!totals) {
    totals = new Map();
    upgradeEffectTotalsCache.set(levels, totals);
  }
  const cached = totals.get(effect);
  if (cached !== undefined) return cached;
  const total = UPGRADE_DEFINITIONS.reduce(
    (sum, definition) =>
      sum + getDefinitionEffectTotal(definition, levels[definition.id] ?? 0, effect),
    0,
  );
  totals.set(effect, total);
  return total;
}

export function getUpgradeEffectMaximum(effect: UpgradeEffect): number {
  return UPGRADE_DEFINITIONS.reduce(
    (total, definition) =>
      total +
      getDefinitionEffectTotal(definition, definition.maxLevel, effect),
    0,
  );
}

export function getTrainingExamSuccessChanceBonus(levels: UpgradeLevels): number {
  return getUpgradeEffectTotal(levels, "trainingExamSuccessChance");
}

export function getInstructorBranchCapacityBonus(levels: UpgradeLevels): number {
  return getUpgradeEffectTotal(levels, "instructorBranchCapacity");
}

export function areAllFormBranchesUnlocked(levels: UpgradeLevels): boolean {
  return getUpgradeEffectTotal(levels, "unrestrictedFormBranches") > 0;
}

/** Branches an Istruttore collaborator can study (Master of none). */
export function getInstructorStudentBranchCapacity(levels: UpgradeLevels): number {
  return areAllFormBranchesUnlocked(levels)
    ? 3
    : Math.min(3, 1 + getInstructorBranchCapacityBonus(levels));
}

export function getAnnualFormTrainingLimit(levels: UpgradeLevels): number {
  return 1 + Number((levels["promiscuous-instructor"] ?? 0) >= 6) +
    Number((levels.pagosport ?? 0) >= 1);
}

export function getAgonistCourseMaximumStatGain(levels: UpgradeLevels): number {
  return Math.min(5, 1 + getUpgradeEffectTotal(levels, "agonistCourseStatMaximum"));
}

/** Percorso Tecnico 1: Arena Tecnica (poi Corso Agonisti con Nessun Rancore). */
export function isTechnicalArenaUnlocked(levels: UpgradeLevels): boolean {
  return (levels["technical-arena"] ?? 0) >= 1;
}

export function isAgonistCourseUnlocked(levels: UpgradeLevels): boolean {
  return (levels["agonist-course-intensity"] ?? 0) >= 1;
}

export function isAthleticPreparationUnlocked(levels: UpgradeLevels): boolean {
  return (levels["agonist-course-intensity"] ?? 0) >= 5;
}

export function getPagoSportAllCourseSpeedBonus(levels: UpgradeLevels): number {
  return (levels.pagosport ?? 0) >= 3 ? 0.5 : 0;
}

export function getPagoSportTechnicianSpeedBonus(levels: UpgradeLevels): number {
  return (levels.pagosport ?? 0) >= 2 ? 0.5 : 0;
}

export function getSISTechnicianCourseSpeedBonus(levels: UpgradeLevels): number {
  return Math.max(0, Math.min(3, (levels["sis-accreditation"] ?? 0) - 1)) * 0.1;
}

export function getQualifyingCourseCostMultiplier(levels: UpgradeLevels): number {
  return 1 - Math.min(0.25, getUpgradeEffectTotal(levels, "courseCostReduction"));
}

export function applyQualifyingCourseDiscount(
  levels: UpgradeLevels,
  cost: number,
): number {
  return Math.round(cost * getQualifyingCourseCostMultiplier(levels) * 100) / 100;
}

export function getCreativityProgress(levels: UpgradeLevels): number {
  return Math.min(1, getUpgradeEffectTotal(levels, "creativityPoint") / 35);
}

export function getTrialDurationMs(levels: UpgradeLevels, baseDurationMs: number): number {
  return Math.max(
    10_000,
    baseDurationMs - getUpgradeEffectTotal(levels, "trialDurationReductionMs"),
  );
}

export function getEquipmentPreparedWorkMaximum(state: Pick<GameState, "equipment" | "upgrades">): number {
  return state.equipment.totalSwords * 100 * Math.min(
    0.1,
    getUpgradeEffectTotal(state.upgrades, "equipmentPreparedWorkCapacity"),
  );
}

export function getEquipmentSwordRepairWork(levels: UpgradeLevels): number {
  return Math.max(
    75,
    150 - getUpgradeEffectTotal(levels, "equipmentSwordRepairWorkReduction"),
  );
}

export function isOfficialSwordSupplierUnlocked(levels: UpgradeLevels): boolean {
  return getUpgradeEffectTotal(levels, "officialSwordSupplierUnlock") >= 1;
}

/** Occhio del Maestro: 0 never, 1 after Corso Y, 2 from enrolment. */
export function getOfficialStatsVisibilityTier(levels: UpgradeLevels): number {
  return Math.min(2, getUpgradeEffectTotal(levels, "officialStatsVisibilityTier"));
}

/** Istruttori in e-Learning: how far Istruttori train themselves (0 none, 1 Forma 1, 2 Forma 2, 3 Corso Y). */
export function getInstructorSelfTrainingTier(levels: UpgradeLevels): number {
  return Math.min(3, getUpgradeEffectTotal(levels, "instructorSelfTrainingTier"));
}

/** Eventi nel Multiverso: extra copies of the same event that may run at once. */
export function getEventExtraCopies(levels: UpgradeLevels): number {
  return Math.min(2, getUpgradeEffectTotal(levels, "eventCopyCapacity"));
}

/** Eventi nel Multiverso: every running copy finds 25% fewer contacts (−25%, −50%). */
export function getEventCopyContactMultiplier(runningCopies: number): number {
  return Math.max(0.5, 1 - 0.25 * runningCopies);
}

/** Chat di Gruppo: share of the annual non-renewal risk taken away. */
export function getDepartureRiskReduction(levels: UpgradeLevels): number {
  return Math.min(0.5, getUpgradeEffectTotal(levels, "departureRiskReduction"));
}

/** Calendario fitto: what is left of the wait before an event can run again. */
export function getEventCooldownMultiplier(levels: UpgradeLevels): number {
  return 1 - Math.min(0.5, getUpgradeEffectTotal(levels, "eventCooldownReduction"));
}

/** Scambio di Istruttori: read straight from its level, it runs for every course start. */
export function getNetworkCourseSpeedBonus(levels: UpgradeLevels): number {
  return Math.min(5, levels["instructor-exchange"] ?? 0) * 0.1;
}

/** Network delle Onde: effects that grow with the schools in the network. */
export function getNetworkEventContactMultiplier(levels: UpgradeLevels, schoolCount: number): number {
  return 1 + getUpgradeEffectTotal(levels, "networkEventContactBonus") * Math.max(0, schoolCount);
}

/**
 * Contratti di sponsorizzazione (15/10, provisional amounts): each level signs the
 * next sponsor, who pays every month for each point of the school's Fama.
 */
export const SPONSOR_FAME_RATES = [1, 2, 3, 5];

export function getSponsorIncome(levels: UpgradeLevels, fame: number): number {
  const signed = Math.min(SPONSOR_FAME_RATES.length, levels["sponsor-contracts"] ?? 0);
  return SPONSOR_FAME_RATES.slice(0, signed).reduce((sum, rate) => sum + rate, 0) * Math.max(0, fame);
}

export function getNetworkSponsorIncome(levels: UpgradeLevels, schoolCount: number): number {
  return getUpgradeEffectTotal(levels, "networkSponsorIncome") * Math.max(0, schoolCount);
}

/** Multitasking: benches in the Gadget laboratory, 1 + level (at most 3). */
export function getGadgetWorkCapacity(levels: UpgradeLevels): number {
  return 1 + Math.min(2, getUpgradeEffectTotal(levels, "gadgetWorkCapacity"));
}

/** Rhythm Gamer: ×(1 + 0,2 per livello) on the chance to open the next rarity. */
export function getGadgetRarityChanceMultiplier(levels: UpgradeLevels): number {
  return 1 + getUpgradeEffectTotal(levels, "gadgetRarityChanceMultiplier");
}

export function isQuickTeacherTrainingUnlocked(levels: UpgradeLevels): boolean {
  return getUpgradeEffectTotal(levels, "quickTeacherTrainingUnlock") >= 1;
}

export function isSISTechnicianCourseUnlocked(levels: UpgradeLevels): boolean {
  return getUpgradeEffectTotal(levels, "sisTechnicianCourseUnlock") >= 1;
}

export function isCourseXUnlocked(levels: UpgradeLevels): boolean {
  return getUpgradeEffectTotal(levels, "courseXUnlock") >= 1;
}
