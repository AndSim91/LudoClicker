export const INITIAL_SAVE_COMPATIBILITY_VERSION = 1;

export const GAME_CONFIG = {
  version: 122,
  // Increment this only when a change cannot preserve the meaning of an old save.
  // A different value forces a fresh game instead of weakening the game design
  // to keep an incompatible save alive.
  saveCompatibilityVersion: INITIAL_SAVE_COMPATIBILITY_VERSION,
  initialContacts: 5,
  initialSwords: 6,
  profileNameMaxLength: 80,
  socialUnlockCollaborators: 15,
  // Forme, Area Istruttore and Tornei open together at 10 members of peak, in every school (08/10/2026).
  formsUnlockMembers: 10,
  // The Torneo Scolastico needs 8 athletes with at least Forma 1 (08/10/2026).
  tournamentMinimumMembers: 8,
  guaranteedAndreaContactPosition: 10,
  collaboratorAggregateUnlockCount: 8,
  conversionGuaranteeFailures: 4,
  emailOutcomeMinMs: 10_000,
  emailOutcomeMaxMs: 10_000,
  trialWaitMinMs: 30_000,
  trialWaitMaxMs: 30_000,
  trialDurationMs: 15_000,
  /** La mia giornata: Eventi e Imprevisti, Mancato rinnovo e tutto ciò che non ha una durata propria. */
  dayNotificationVisibilityMs: 10_000,
  // Durate per tipo decise il 09/10/2026 (tempo di gioco).
  dayTrialEnrolledVisibilityMs: 8_000,
  dayTrialLostVisibilityMs: 6_000,
  dayTrialCancelledVisibilityMs: 6_000,
  dayDirectEnrollmentVisibilityMs: 8_000,
  dayTournamentResultVisibilityMs: 15_000,
  progressUpdateIntervalMs: 250,
  gameTickMs: 1_000,
  // ponytail: scadenze vicine si risolvono nello stesso passo (al più 250 ms dopo); passi più fitti costavano CPU senza cambiare il gioco.
  minTickStepMs: 250,
  minimumTrainingDurationMs: 1_000,
  /** Hidden exam: a failed exam adds this share of the base duration. */
  examFailurePenaltyShare: 0.1,
  /** Istruttori in e-Learning: +15 points of failure and a heavier penalty. */
  eLearningExamFailureMalus: 0.15,
  eLearningExamFailurePenaltyShare: 0.25,
  /** An Istruttore who is also Tecnico of the Form: −15 points of failure for their students. */
  technicianTeacherExamBonus: 0.15,
  /** Corso di aggiornamento: share of a normal Corso Istruttori with a Tecnico. */
  refresherCourseDurationShare: 0.5,
  /** e-Learning Corso Istruttori: 200% of the Form instead of 300% (15/10/2026). */
  eLearningInstructorDurationShare: 2 / 3,
  refresherCourseCostShare: 0.25,
  instructorTrainingWhileTeachingDurationMultiplier: 3,
  sendDelayMs: 350,
  maxAutomatedEmailsPerStep: 50,
  // Flusso (manual writing rhythm): see writingRhythm.ts.
  flowMeterMax: 100,
  flowGainPerInput: 2,
  flowDrainPerSecond: 5,
  flowGraceMs: 1_500,
  flowPauseDrainPerSecond: 40,
  flowMaxMultiplier: 5,
  // Frase perfetta: chance per manual input, raised by Scrittura upgrades.
  perfectPhraseMaxChance: 0.05,
  perfectPhraseMaxCharacters: 60,
  monthlyMemberFee: 40,
  // The base fee grows with the record of active members of the current school
  // and never goes back down: 40 € up to ×4 at 500 members.
  membershipFeeTiers: [
    { members: 25, fee: 50 },
    { members: 50, fee: 60 },
    { members: 100, fee: 80 },
    { members: 250, fee: 120 },
    { members: 500, fee: 160 },
  ],
  enrollmentBonus: 50,
  shortGoalActivationBalance: 10_000,
  shortGoalReactivationDelayMs: 60_000,
  gameMonthMs: 60_000,
  secretLegendaryTrialDurationMs: 30_000,
  tutorialSparringDurationMs: 5_000,
  // Andrea Simonazzi nella scuola iniziale è un tutorial: risposta, attesa e
  // prova durano pochi secondi in tutto.
  tutorialAndreaOutcomeMs: 2_000,
  tutorialAndreaTrialWaitMs: 15_000,
  tutorialAndreaTrialDurationMs: 5_000,
  // Il primo Volantinaggio del tutorial porta sempre questi contatti (07/10).
  tutorialSparringContacts: 5,
  equipmentMaintenanceCostPerLoad: 2,
  equipmentDamagedSwordRepairCost: 250,
  equipmentAutomaticCostFactor: 0.75,
  equipmentLoadPerTrial: 2,
  equipmentLoadPerSecretLegendaryTrial: 40,
  equipmentLoadPerAgonistCourse: 20,
  equipmentBreakLoad: 100,
  eventWearMultiplier: 1,
  eventZeroContactProtectionCollaboratorThreshold: 4,
  // Event contacts halve for every `eventContactHalvingMembers` active members beyond
  // the protected ones. Andrea 14/10/2026: the first school stops around 1.000
  // Iscritti, later schools higher. Both numbers grow by `eventContactSchoolGrowth`
  // per founded school (1,27^19 ≈ 100: school 20 about a hundred times school 1).
  // ponytail: tuned with the test engine (4 games, school 1 stops at 950–1.020).
  eventContactProtectedActiveMembers: 520,
  eventContactHalvingMembers: 130,
  eventContactSchoolGrowth: 1.27,
  ultraRareMinimumAppearanceChance: 0.015,
  // Leggendari in squadra (10/10): each one beyond the first (enrolled, waiting
  // for the email or in a trial) takes 75% off the others' appearance; career
  // Reputation cancels it at 25 points and doubles the base at 50
  // (src/game/contacts.ts, getLegendaryEncounterMultiplier).
  legendaryRosterMalus: 0.25,
  // Spinta verso il Consiglio (10/10): first school only, from the first Torneo
  // Scolastico until 8 collaborators, +5% Ultra Rari every month.
  councilBoostMonthsPerStep: 1,
  councilBoostPerStep: 0.05,
  // Mantiene qualche candidato in più per compensare i mancati rinnovi prima del Corso Y.
  councilCandidateTarget: 12,
  // Rete di sicurezza (20/10/2026): from the second school, from this school year on, a
  // school under this many collaborators enrolls every Leggendario at the trial.
  collaboratorSafetyNetSchoolYear: 2,
  collaboratorSafetyNetCollaborators: 3,
  legendaryMalusReputationNeutral: 25,
  legendaryBonusReputationMax: 50,
  ultraRareDeclineStartCollaborators: 8,
  ultraRareFloorCollaborators: 100,
  equipmentMaximumUpgradeWearReduction: 0.5,
  officialSwordCost: 330,
  legendaryEnrollmentChancePerFailure: 0.03,
  // Abbandoni annuali (Andrea, 14/10/2026): rischio di un Comune per Forma più alta
  // (nessuna Forma, F1 … F7; Corso X e Corso Y valgono la Forma prima di loro).
  // Rari 15 punti in meno, Ultra Rari 30 in meno; Leggendari mai.
  annualDepartureChanceByForm: [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2],
  rarityDepartureDiscount: { common: 0, rare: 0.15, "ultra-rare": 0.3, legendary: 1 },
  // Course of the year, from 500 Iscritti (below it saves): share of the risk taken away.
  courseDepartureReduction: { form: 0.5, arenaTecnica: 0.75, agonist: 0.9 },
  collaboratorWritingPerSecond: 5,
  socialEmailWritingShare: 0.95,
  socialContentShareWhileWriting: 0.05,
  technicalArenaBaseCost: 500,
  technicalArenaDurationsMs: [120_000, 100_000, 80_000, 60_000, 40_000],
  agonistCourseBaseCost: 1_000,
  agonistCourseDurationMs: 60_000,
  // Athletic preparation (06/10): one improvement every 2 minutes per point of
  // productivity, every 5 minutes in July and August.
  lessonImprovementIntervalMs: 120_000,
  lessonImprovementSummerIntervalMs: 300_000,
  athleticPreparationFavoriteChance: 0.05,
  socialBaseContentCharacters: 50_000,
  socialBaseFollowerChance: 0.5,
  socialDoubleFollowerChance: 0.05,
  socialEventPromotionPerFollower: 0.000025,
  socialFollowerValues: [0.1, 0.15, 0.2, 0.3, 0.4, 0.5],
  socialFollowerTransfer: {
    minLossPercent: 40,
    maxLossPercent: 60,
    networkScale: 1_500,
    localScale: 2_500,
  },
  equipmentRepairIntervalMs: 1_500,
  equipmentSwordRepairWork: 150,
  narrativeEventMinMembers: 10,
  narrativeEventMinMs: 120_000,
  narrativeEventMaxMs: 300_000,
  narrativeHistoryLimit: 30,
  narrativeNegativeStreakLimit: 2,
  // Prestige (decisione del 07/10): one Accademico title (Arena or Style)
  // opens the foundation of a new school. A national title opens it too.
  prestigeAcademyTitles: 1,
  // Reputazione di rete (src/game/reputation.ts): +20% of the base value per point.
  reputationStep: 0.2,
  // 15/10 (Andrea): Formazione and Genetica +10% per point, the others stay at reputationStep.
  reputationStepByUpgrade: { training: 0.1, genetics: 0.1, socialGadgets: 0.25 } as Partial<Record<string, number>>,
  // The Accademico title that unlocks the prestige (13/10: 2 points like the tournaments, was 1).
  reputationAcademyTitlePoints: 2,
  // A national title (Arena or Style) of the school left behind (15/10: 3, was 2).
  reputationNationalTitlePoints: 3,
  // Tournaments won by the school left behind (15/10: Champion's 4, Reptile/Superba 3, Chronicles 5; were 2).
  reputationTournamentPoints: { champions: 4, reptile: 3, chronicles: 5 },
  // Fama points (15/10): the first at 120 Fama, every next one at twice the Fama of
  // the one before (120, 240, 480 …): ~5 points at 3.000 Fama, 10 at 120.000.
  // Was ⌊√(Fama / 115)⌋, 32 points at 120.000.
  reputationFameFirstPoint: 120,
  reputationFameGrowth: 2,
  reputationUpgradeMaxLevel: 50,
  // Rent value of a school left behind: members × base fee × this share.
  networkRentValueShare: 0.1,
  // Each Reputation point spent on the rent locks this share of that value.
  networkRentPointShare: 0.1,
  // Schools left behind kept on the map of the network: the Sede madre and the latest ones.
  networkMapSchoolsLimit: 50,
  saveIntervalMs: 60_000,
  // Una pagina di inviti con esito. Il ritmo della Redazione usa gli ultimi 60 invii.
  recentEmailsLimit: 75,
  recentYearDigestsLimit: 3,
  /** Available contacts kept as objects; the ordinary ones beyond it become counters. */
  materialAvailableContactsLimit: 100,
  /** Enrolled members kept as objects; the ordinary ones beyond it are grouped (5.000 dal 13/10). */
  materialEnrolledMembersLimit: 5_000,
  /**
   * Natural talents never grouped: Arena + Stile di base at least this share of the
   * highest roll of their rarity at the current Genetica (Andrea, 13/10).
   */
  materialTalentShare: 0.95,
  // Grouping starts only this far past the limit, then brings it back to the limit:
  // members taken out for a course do not trigger a regrouping at every step.
  materialEnrolledMembersSlack: 250,
  recentCompletedTrialsLimit: 500,
  recentMissedTournamentsLimit: 48,
  chroniclesTeamSize: 6,
  chroniclesLegendaryFameReward: 500,
  reptileVenueCost: 10_000,
  // Cancelling gives back this share of the venue.
  reptileCancelRefundShare: 0.5,
  // Share of their power the sectors give to the bars; idle people give everything.
  reptilePreparationShare: 0.5,
  // Collaborators without a sector help the bar furthest behind at half value.
  reptileUnassignedShare: 0.5,
  // A bar filled in this many game months scores 100; slower bars score less.
  reptileExcellentMonths: 3,
  // «La giornata degli imprevisti»: maximum bonus on the resa, reached at this
  // share of the perfect day's points (every trouble solved, one long series).
  reptileMinigameMaxBonusPercent: 25,
  reptileMinigameFullScoreShare: 0.9,
  // With no free sword at all the resa loses this share; linear per missing sword.
  reptileMaxSwordMalus: 0.5,
  reptileSwordWear: 20,
  reptileMaximumGadgetGrossPerTeam: 1_000,
  // Reptile fame level at which the Open becomes, for good, the Torneo della Superba.
  superbaReptileFameLevel: 1,
  // Reptile: base Stile and Arena of the external pairs (×1,1 per earlier victory).
  // 14/10/2026: 300 (was 500, never won by the test engine); above the Nazionale (200).
  reptileStandard: 300,
  // New athletes: Arena and Stile per Reputation point earned, before Genetica (14/10 test at 0,1; 0,2 dal 15/10).
  athleteBaseStatsPerReputation: 0.2,
} as const;

export function getTechnicalArenaDurationMs(level: number): number {
  const durations = GAME_CONFIG.technicalArenaDurationsMs;
  const index = Math.max(0, Math.min(durations.length - 1, Math.floor(level) - 1));
  return durations[index] ?? durations[0];
}
