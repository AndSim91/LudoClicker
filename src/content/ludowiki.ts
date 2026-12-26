import { FORM_DEFINITIONS } from "./forms";
import { COLLABORATOR_MASTERY_LEVELS } from "./mastery";
import { PERSON_RARITIES } from "./rarities";
import {
  SECRET_LEGENDARIES,
  SECRET_LEGENDARY_IDS,
  getSecretLegendaryProfile,
  type SecretLegendaryId,
} from "./secretLegendaries";
import { UPGRADE_COMPLETION_TARGET, UPGRADE_PRICING } from "./upgrades";
import { SPECIAL_COLLABORATORS } from "./specialCollaborators";
import { TOURNAMENT_DEFINITIONS } from "./tournaments";
import { GAME_CONFIG } from "../game/config";
import { getReputationStep } from "../game/reputation";
import { FOLLOWER_TRANSFER_RULE, SOCIAL_EVENT_RATE } from "./social";
import {
  FINALE_REQUIRED_SCHOOLS,
  FINALE_REQUIRED_SECRET_LEGENDARIES,
} from "../game/finale";
import { formatCurrency, formatList, formatPercent, formatStat } from "../shared/formatters";
import type { SpecialCollaboratorId } from "../game/types";

export interface LudodexLegendary {
  id: SpecialCollaboratorId;
  firstName: string;
  lastName: string;
  kind: "standard" | "secret";
  /** Numero fisso del Ludodex (09/10/2026): non dipende dalla posizione nella lista. */
  ludodexNumber: number;
  secretLegendaryId?: SecretLegendaryId;
  /** Non si iscrive mai (Panico, Maggi): la scheda si apre alla prima sconfitta. */
  external?: true;
  initialSchool: string;
  foundAt: string;
  acquisition: string;
  biography?: string;
}

/**
 * Numeri fissi del Ludodex (approvati il 09/10/2026, nell'ordine di allora):
 * prima i Leggendari, poi i Segreti per torneo. Un nuovo Leggendario prende il
 * primo numero libero in fondo, senza spostare gli altri.
 */
export const LUDODEX_NUMBERS: Record<SpecialCollaboratorId, number> = {
  "andrea-simonazzi": 1,
  "eva-parodi": 2,
  "andrea-ferrari": 3,
  "marco-gabriele-fedozzi": 4,
  "matteo-scarzello": 5,
  "chris-usai": 6,
  "guglielmo-oliveri": 7,
  "niccolo-efrati": 8,
  "marco-palena": 9,
  "lorenzo-todaro": 10,
  "elisa-brondolo": 11,
  "ruggero-pini": 12,
  "adriano-panico": 13,
  "pietro-scarica": 14,
  "piero-dipalo": 15,
  "sara-magnifico": 16,
  "daniele-panizza": 17,
  "marco-brondolo": 18,
  "daniele-maggi": 19,
  "enrico-giovanetti": 20,
  "francesco-d-addosio": 21,
  "jacopo-viola": 22,
  "pierluigi-chimienti": 23,
  "marcello-lovo": 24,
  "simone-pedrazzi": 25,
  // Chronicles nell'ordine delle sfide, dal più debole al più forte (09/10/2026).
  "debora-girelli": 26,
  "andrea-pini": 27,
  "antonio-rocchitelli": 28,
  "ugo-cesare-tonelli": 29,
  "paolo-scalzulli": 30,
  "carlos-jimenez-moyano": 31,
  "lorenzo-ferrario": 32,
};

/** «#005»: il numero del Ludodex come lo mostra il gioco. */
export function formatLudodexNumber(legendary: Pick<LudodexLegendary, "ludodexNumber">): string {
  return `#${String(legendary.ludodexNumber).padStart(3, "0")}`;
}

const STANDARD_LUDODEX_LEGENDARIES: LudodexLegendary[] = SPECIAL_COLLABORATORS.map(
  (profile) => ({
    ...profile,
    kind: "standard",
    ludodexNumber: LUDODEX_NUMBERS[profile.id],
    foundAt: profile.id === "andrea-simonazzi"
      ? `${GAME_CONFIG.guaranteedAndreaContactPosition}° contatto della scuola iniziale`
      : "Nuovi contatti, dopo lo sblocco delle rarità avanzate",
    acquisition: "Invia l'email, completa la prova in palestra e ottieni l'iscrizione.",
  }),
);

function getSecretLegendaryDiscovery(id: SecretLegendaryId): Pick<
  LudodexLegendary,
  "initialSchool" | "foundAt" | "acquisition"
> {
  const profile = getSecretLegendaryProfile(id);
  const initialSchool = profile.school.city
    ? `${profile.school.name} · ${profile.school.city}`
    : profile.school.name;
  if (profile.recruitment === "never") {
    return {
      initialSchool,
      foundAt: TOURNAMENT_DEFINITIONS[profile.level].label,
      acquisition: `Non si iscrive mai. Battilo in torneo: ogni sconfitta vale una donazione di ${formatCurrency(profile.defeatRewardEuros ?? 0)} alla scuola.`,
    };
  }
  if (profile.level === "chronicles") {
    return {
      initialSchool,
      foundAt: "Chronicles of Ludosport",
      acquisition: "Vinci una disciplina nelle Chronicles, poi supera la sfida Leggendaria al meglio delle tre.",
    };
  }
  return {
    initialSchool,
    foundAt: TOURNAMENT_DEFINITIONS[profile.level].label,
    acquisition: "Batti il Leggendario nella sua disciplina per sbloccare una prova in palestra. Completala con successo per ottenere l'iscrizione.",
  };
}

const SECRET_LUDODEX_LEGENDARIES: LudodexLegendary[] = SECRET_LEGENDARY_IDS
  .map((id) => ({
    id,
    firstName: SECRET_LEGENDARIES[id].firstName,
    lastName: SECRET_LEGENDARIES[id].lastName,
    kind: "secret",
    ludodexNumber: LUDODEX_NUMBERS[id],
    secretLegendaryId: id,
    ...(getSecretLegendaryProfile(id).recruitment === "never" ? { external: true as const } : {}),
    ...getSecretLegendaryDiscovery(id),
  }));

/**
 * Tutti i Leggendari. Quelli non reclutabili (Panico, Maggi) si scoprono alla
 * prima sconfitta in torneo e non hanno una scena (08/10).
 */
export const LUDODEX_LEGENDARIES: readonly LudodexLegendary[] = [
  ...STANDARD_LUDODEX_LEGENDARIES,
  ...SECRET_LUDODEX_LEGENDARIES,
].sort((a, b) => a.ludodexNumber - b.ludodexNumber);

export type LudoWikiChapterGroup =
  | "Primi passi"
  | "Gestione della scuola"
  | "Crescita"
  | "Competizioni";

export type LudoWikiVisualIcon =
  | "contact"
  | "mail"
  | "send"
  | "clock"
  | "flag"
  | "wrench"
  | "people"
  | "coin"
  | "spark"
  | "trophy"
  | "gift"
  | "trend"
  | "book";

export interface LudoWikiStep {
  icon: LudoWikiVisualIcon;
  label: string;
  detail: string;
}

export interface LudoWikiNumber {
  label: string;
  value: string;
  detail: string;
}

export interface LudoWikiChapter {
  id: string;
  group: LudoWikiChapterGroup;
  title: string;
  summary: string;
  introduction: string;
  steps: readonly LudoWikiStep[];
  numbers: readonly LudoWikiNumber[] | "rarity-overview";
  rules: readonly string[];
  example?: {
    title: string;
    lines: readonly string[];
  };
  note?: string;
  related: readonly string[];
}

const percentage = (value: number) => `${(value * 100).toLocaleString("it-IT", {
  maximumFractionDigits: 1,
})}%`;

const seconds = (milliseconds: number) => `${milliseconds / 1_000} s`;

export const LUDOWIKI_CHAPTER_GROUPS: readonly LudoWikiChapterGroup[] = [
  "Primi passi",
  "Gestione della scuola",
  "Crescita",
  "Competizioni",
];

const lastFeeTier = GAME_CONFIG.membershipFeeTiers.at(-1)!;

export const LUDOWIKI_CHAPTERS: readonly LudoWikiChapter[] = [
  {
    id: "email-contatti",
    group: "Primi passi",
    title: "Email e contatti",
    summary: "Come un contatto entra nella coda e riceve una campagna.",
    introduction: "Le email sono il primo passaggio del ciclo di reclutamento. Scrittura manuale e Collaboratori alimentano la stessa bozza: quando è completa, l'invio e la risposta procedono automaticamente.",
    steps: [
      { icon: "contact", label: "Contatto", detail: "Entra nella coda" },
      { icon: "mail", label: "Bozza", detail: "Completa i caratteri" },
      { icon: "send", label: "Invio", detail: "Parte in automatico" },
      { icon: "clock", label: "Risposta", detail: "Esito registrato" },
    ],
    numbers: [
      { label: "Risposta", value: seconds(GAME_CONFIG.emailOutcomeMinMs), detail: "tempo attuale dopo l'invio" },
      { label: "Attesa prova", value: seconds(GAME_CONFIG.trialWaitMinMs), detail: "dalla risposta all'appuntamento" },
      { label: "Archivio recente", value: `${GAME_CONFIG.recentEmailsLimit}`, detail: "email conservate prima del riepilogo" },
    ],
    rules: [
      "La scrittura automatica e quella manuale completano la stessa campagna.",
      "I domini degli indirizzi ordinari sono scherzosi. Le email restano nel gioco.",
      "Una risposta positiva prenota una prova; una negativa chiude il contatto.",
      "La rarità modifica la probabilità di ottenere la prova.",
      "La Creatività (ramo degli [[Upgrade]]) alza la probabilità di ottenere la prova fino al massimo della rarità e arricchisce l'aspetto dell'email.",
    ],
    related: ["prove-iscrizioni", "rarita-leggendari", "collaboratori-settori"],
  },
  {
    id: "eventi-attrezzatura",
    group: "Primi passi",
    title: "Eventi e attrezzatura",
    summary: "Contatti, capacità della squadra e consumo delle spade.",
    introduction: "Gli [[Eventi]] trasformano il lavoro della scuola in persone incontrate e nuovi **Contatti**. Quasi tutte le attività usano attrezzatura: l'usura accumulata può rompere le **Spade** e ridurre la capacità operativa.",
    steps: [
      { icon: "flag", label: "Evento", detail: "Scegli un'attività" },
      { icon: "people", label: "Squadra", detail: "Assegna capacità" },
      { icon: "wrench", label: "Usura", detail: "Si accumula a ogni attività" },
      { icon: "contact", label: "Contatti", detail: "Registra gli esiti" },
    ],
    numbers: [
      { label: "Dotazione iniziale", value: `${GAME_CONFIG.initialSwords} spade`, detail: "disponibili nella prima scuola" },
      { label: "Rottura", value: `${GAME_CONFIG.equipmentBreakLoad} usura`, detail: "equivale a una spada rotta" },
      { label: "Riparazione", value: `€ ${GAME_CONFIG.equipmentDamagedSwordRepairCost}`, detail: "per ogni spada già rotta" },
    ],
    rules: [
      "Se l'attrezzatura richiesta non è disponibile, l'attività non può partire.",
      "La manutenzione preventiva converte lavoro e denaro in usura rimossa.",
      "Nuove **Spade** si comprano dal fornitore ufficiale, dopo il potenziamento Fornitore ufficiale (Attrezzatura).",
      "[[Upgrade]] e Collaboratori possono ridurre il consumo o automatizzare le riparazioni.",
    ],
    related: ["collaboratori-settori", "upgrade", "gadget"],
  },
  {
    id: "pausa-velocita",
    group: "Primi passi",
    title: "Pausa e velocità",
    summary: "Come fermare il tempo e sbloccare le velocità da 2× a 5×.",
    introduction: "Usa Pausa e Riprendi per fermare e riavviare il tempo. Sul telefono tocca il mese per trovare questi comandi e le velocità sbloccate. Sul computer li trovi nella barra in alto.",
    steps: [
      { icon: "trend", label: "Prima fondazione", detail: "Apri il ramo [[Network delle Onde]] negli [[Upgrade]]" },
      { icon: "coin", label: "Il tempo è denaro", detail: "Compra il primo livello" },
      { icon: "clock", label: "Velocità", detail: "Passa da 1× a 2×" },
    ],
    numbers: [
      { label: "Livello 1 · 2 sedi", value: "2×", detail: "+5% ai **Fondi** guadagnati" },
      { label: "Livello 2 · 3 sedi", value: "3×", detail: "+10% ai **Fondi** guadagnati" },
      { label: "Livello 3 · 4 sedi", value: "4×", detail: "+15% ai **Fondi** guadagnati" },
      { label: "Livello 4 · 5 sedi", value: "5×", detail: "+20% ai **Fondi** guadagnati" },
    ],
    rules: [
      "Conta anche la scuola attiva. Ogni livello aggiunge il 5% ai guadagni, anche quando giochi a 1×.",
      "Sul telefono puoi scegliere la velocità anche durante la pausa. Il gioco riparte quando tocchi Riprendi.",
      "Sul computer il pulsante accanto a Pausa alterna 1× e 2× al primo livello. Dal secondo apre il menu delle velocità.",
      "«Compra tutto» dà la precedenza a questo potenziamento appena hai abbastanza fondi.",
      "La velocità agisce sulle attività automatiche. La scrittura manuale e i minigiochi mantengono il loro ritmo.",
      "Nelle scuole successive conservi i livelli acquistati e la velocità scelta.",
    ],
    related: ["upgrade"],
  },
  {
    id: "prove-iscrizioni",
    group: "Primi passi",
    title: "Prove e iscrizioni",
    summary: "Dal primo appuntamento alla quota mensile dell'iscritto.",
    introduction: "Una prova risolve il tentativo di iscrizione. La probabilità dipende dalla rarità e dai progressi della scuola; garanzie e casi speciali possono intervenire senza cambiare il flusso visibile.",
    steps: [
      { icon: "contact", label: "Contatto", detail: "Mostra interesse" },
      { icon: "mail", label: "Email", detail: "Prenota la prova" },
      { icon: "clock", label: "Prova", detail: "Attendi l'esito" },
      { icon: "people", label: "Iscrizione", detail: "Entra nella scuola" },
    ],
    numbers: [
      { label: "Durata prova", value: seconds(GAME_CONFIG.trialDurationMs), detail: "durata base visibile" },
      { label: "Bonus immediato", value: `€ ${GAME_CONFIG.enrollmentBonus}`, detail: "accreditato all'iscrizione" },
      {
        label: "Quota mensile",
        value: `Da ${GAME_CONFIG.monthlyMemberFee} €`,
        detail: `La quota per persona sale con il record di **Iscritti** della scuola. A ${lastFeeTier.members} iscritti attivi raggiunge il massimo di ${lastFeeTier.fee} €.`,
      },
    ],
    rules: [
      "Il risultato non è sempre garantito, anche dopo una prova prenotata.",
      "Un'iscrizione [[r:Leggendaria]] rende subito disponibile anche il Collaboratore.",
      "Il bonus di iscrizione è separato dalla quota ricorrente mensile.",
      "La quota è la stessa per tutti: Forme, attestati e qualifiche non la cambiano.",
      "Se gli iscritti diminuiscono, la quota resta al livello raggiunto. Trovi tutte le soglie nel capitolo Economia della scuola.",
    ],
    example: {
      title: "Esempio: scuola appena aperta",
      lines: [
        `3 iscritti × € ${GAME_CONFIG.monthlyMemberFee} = € ${3 * GAME_CONFIG.monthlyMemberFee} al mese`,
        `All'iscrizione ricevi inoltre € ${GAME_CONFIG.enrollmentBonus} una tantum.`,
      ],
    },
    note: "Le protezioni dalla sfortuna e le eccezioni narrative restano intenzionalmente non dettagliate: fanno parte del comportamento del gioco, non di una statistica da ottimizzare.",
    related: ["email-contatti", "rarita-leggendari", "economia-scuola"],
  },
  {
    id: "rarita-leggendari",
    group: "Primi passi",
    title: "Rarità e Leggendari",
    summary: "Probabilità e rarità, prove, iscrizioni e Collaboratori.",
    introduction: "La rarità descrive quanto spesso una persona compare e come affronta il reclutamento. I [[r:Leggendari]] hanno nome e cognome fissi, sono unici e vengono registrati permanentemente nel Ludodex dopo la prima iscrizione.",
    steps: [
      { icon: "contact", label: "Comune", detail: "Frequente" },
      { icon: "trend", label: "Raro", detail: "Più selettivo" },
      { icon: "spark", label: "Ultra Raro", detail: "Corso Y per collaborare" },
      { icon: "book", label: "Leggendario", detail: "Unico e permanente" },
    ],
    numbers: "rarity-overview",
    rules: [
      "Le percentuali di coda indicano la distribuzione base dei nuovi contatti.",
      `Gli [[r:Ultra Rari]] si fanno più rari con la squadra: dal ${percentage(PERSON_RARITIES["ultra-rare"].queueAppearanceChance)} fino a ${GAME_CONFIG.ultraRareDeclineStartCollaborators} collaboratori, poi in calo fino all'${percentage(GAME_CONFIG.ultraRareMinimumAppearanceChance)} con ${GAME_CONFIG.ultraRareFloorCollaborators} collaboratori o più; la differenza va a [[r:Comuni]] e [[r:Rari]].`,
      "I [[r:Leggendari]] diventano Collaboratori appena si iscrivono.",
      "Un [[r:Leggendario]] già iscritto resta nel Ludodex anche se lascia la scuola o ne fondi una nuova.",
    ],
    related: ["prove-iscrizioni", "collaboratori-settori", "tornei"],
  },
  {
    id: "economia-scuola",
    group: "Gestione della scuola",
    title: "Economia della scuola",
    summary: "Entrate una tantum, rette, spese e ritmo dei mesi.",
    introduction: "Gli Euro finanziano Forme, attrezzatura, [[Upgrade]] e attività. Le iscrizioni danno un bonus immediato; le rette arrivano invece al cambio mese e crescono con il numero di **Iscritti**.",
    steps: [
      { icon: "people", label: "Iscritti", detail: "Generano rette" },
      { icon: "coin", label: "Entrate", detail: "Finanziano la scuola" },
      { icon: "spark", label: "Investimenti", detail: "Sbloccano crescita" },
      { icon: "trend", label: "Ritorno", detail: "Aumenta la capacità" },
    ],
    numbers: [
      { label: "Mese di gioco", value: seconds(GAME_CONFIG.gameMonthMs), detail: "tempo attivo di base" },
      { label: "Quota base", value: `€ ${GAME_CONFIG.monthlyMemberFee} → € ${lastFeeTier.fee}`, detail: "sale con il record di **Iscritti**" },
    ],
    rules: [
      "Le rette considerano soltanto gli iscritti attivi.",
      "Premi **Fondi** per vedere dove spendi di più. Il bilancio ordina le **Uscite** per categoria e mostra quanto pesano sul totale. Cambia periodo o scegli **Entrate** per vedere da dove arrivano i fondi.",
      `La quota base sale quando la scuola raggiunge per la prima volta ${GAME_CONFIG.membershipFeeTiers.map((tier) => `${tier.members} iscritti (€ ${tier.fee})`).join(", ")}; non scende più, anche se qualcuno lascia, e riparte da € ${GAME_CONFIG.monthlyMemberFee} in una nuova scuola.`,
      "La formazione non alza le quote: serve ai tornei, agli Istruttori e alla **Fama**.",
      "**Follower** e scuole fondate aggiungono altre entrate ricorrenti quando i sistemi sono sbloccati.",
    ],
    related: ["forme-corsi", "social", "rete-scuole"],
  },
  {
    id: "upgrade",
    group: "Gestione della scuola",
    title: "Upgrade",
    summary: "Rami pubblici, punti nel ramo, soglie e legami narrativi.",
    introduction: "Gli [[Upgrade]] trasformano risorse in vantaggi permanenti per la scuola corrente. Ogni livello comprato vale un punto nel suo ramo: i nodi più avanzati si aprono quando nel ramo hai speso abbastanza punti, in qualunque nodo.",
    steps: [
      { icon: "coin", label: "Costo", detail: "Verifica gli Euro" },
      { icon: "book", label: "Punti", detail: "Raggiungi la soglia del ramo" },
      { icon: "spark", label: "Acquisto", detail: "Sblocca l'effetto" },
      { icon: "trend", label: "Sinergia", detail: "Combina i rami" },
    ],
    numbers: [
      { label: "Rami pubblici", value: "8", detail: "Scrittura, Creatività, Carisma, Accoglienza, Attrezzatura, Gadget, Insegnamento e Organizzazione" },
      { label: "Punti", value: "1 a livello", detail: "contano nel ramo del nodo comprato" },
      { label: "Prezzo", value: `+${Math.round(UPGRADE_PRICING.branchGrowth * 100)}% a punto`, detail: `per ogni livello già comprato nello stesso ramo; completare un ramo costa più o meno lo stesso in tutti, circa ${Math.round(UPGRADE_COMPLETION_TARGET.euros / 1e6)} milioni` },
      { label: "Sblocco iniziale", value: "1 iscritto", detail: "insieme alla pagina della scuola" },
    ],
    rules: [
      "Un nodo bloccato dice come si apre: i punti che servono nel ramo o il legame che manca.",
      `Ogni livello comprato rende più cari del ${Math.round(UPGRADE_PRICING.branchGrowth * 100)}% tutti i nodi dello stesso ramo; gli altri rami non cambiano. In una nuova scuola gli [[Upgrade]] ripartono da zero e i prezzi tornano quelli di partenza: le cime dei rami si raggiungono scuola dopo scuola, con la **Reputazione**.`,
      "I nodi del [[Network delle Onde]] e i percorsi segreti hanno prezzi fissi.",
      "Pochi nodi hanno un legame narrativo: il Social, un nodo che ne trasforma un altro, punti di un altro ramo.",
      "Creatività resta una catena: ogni nodo è il catalogo email successivo.",
      "Occhio del Maestro decide quando si vedono Arena e Stile. Eventi nel Multiverso fa girare più copie dello stesso evento, che costano il doppio e trovano meno **Contatti**.",
      "Con **Istruttori in e-Learning**, avvia il primo corso di ogni Forma nel Centro didattico. Per le iscrizioni automatiche serve un Istruttore della scuola già abilitato con il corso ordinario di quella Forma. Chi si forma online impara e insegna più lentamente finché un Tecnico della Forma non lo aggiorna.",
      "Con **Insegnamento automatico** attivo, i Tecnici abilitano tutto l’anno i colleghi che conoscono già la Forma. Se i posti attuali e in arrivo non bastano per gli allievi in attesa, le nuove abilitazioni hanno la precedenza sugli aggiornamenti e-Learning.",
      "A luglio e agosto, chi deve ancora imparare la Forma inizia automaticamente **Impara e abilita** con un Tecnico della scuola, se ci sono posti, spade e Fondi. Un solo pagamento copre la lezione da atleta e l’abilitazione a tariffa interna. Il percorso usa un solo posto annuale.",
      "**Didattica di gruppo** porta da uno a sei i colleghi che ogni Tecnico può seguire insieme, anche su Forme diverse. I posti degli allievi restano separati.",
      "Nell’**Ufficio formazione**, «Impara» insegna la Forma da atleta. «Abilita» dà l’attestato per una Forma già appresa. «Impara e abilita» comprende entrambe le fasi.",
      "Gli Istruttori si dedicano alla **Preparazione atletica** solo quando sono liberi dai corsi, sia come docenti sia come partecipanti. Vale tutto l’anno, anche a luglio e agosto.",
      `La **Preparazione atletica** rende al massimo fino a ${GAME_CONFIG.athleticPreparationFullYield} punti di produttività complessiva. Oltre questa soglia ogni rinforzo aiuta un po’ meno. A ogni lezione un preferito ha al massimo il doppio delle probabilità di essere scelto rispetto a un altro atleta disponibile.`,
      "Calendario fitto accorcia le attese tra gli eventi, Chat di Gruppo trattiene gli iscritti, Porta un amico porta **Contatti**, Progetto Influencer porta **Follower** sicuri, Rhythm Gamer apre prima le rarità dei Gadget, Conto deposito paga interessi sui **Fondi**.",
      "Il [[Network delle Onde]] apre due nodi alla prima fondazione e uno a ogni fondazione successiva fino alla nona. Alcuni effetti crescono con il Network.",
      "«Il tempo è denaro» accelera le attività automatiche fino a 5× e aggiunge il 5% ai **Fondi** guadagnati per livello, fino al 20%.",
      "Multitasking dà al laboratorio [[Gadget]] un secondo e un terzo banco: i collaudi in più aspettano in coda.",
      "I percorsi segreti compaiono soltanto dopo la loro scoperta nel gioco.",
    ],
    related: ["pausa-velocita", "economia-scuola", "collaboratori-settori", "gadget"],
  },
  {
    id: "collaboratori-settori",
    group: "Gestione della scuola",
    title: "Collaboratori e settori",
    summary: "Assegnazioni, Maestria e vantaggi del lavoro in squadra.",
    introduction: "I Collaboratori automatizzano il lavoro della scuola. Ogni collaboratore produce nel settore assegnato e guadagna Maestria per ogni secondo di gioco trascorso in quel ruolo.",
    steps: [
      { icon: "people", label: "Recluta", detail: "Ottieni un profilo idoneo" },
      { icon: "flag", label: "Assegna", detail: "Scegli un settore" },
      { icon: "clock", label: "Lavora", detail: "Accumula tempo attivo" },
      { icon: "trend", label: "Maestria", detail: "Aumenta l'efficacia" },
    ],
    numbers: [
      { label: "Leggendario", value: "×1,5", detail: "moltiplicatore base di produttività" },
      { label: "Ultra Raro", value: "×1", detail: "diventa Collaboratore dopo il Corso Y" },
      { label: "Vista aggregata", value: `${GAME_CONFIG.collaboratorAggregateUnlockCount}`, detail: "Collaboratori per gestire i posti per settore" },
      { label: "Leggenda", value: `+${Math.round(COLLABORATOR_MASTERY_LEVELS.at(-1)!.multiplier * 100)}%`, detail: "dopo due ore nello stesso settore senza bonus" },
    ],
    rules: [
      "Ogni Collaboratore può avere un incarico operativo principale.",
      `La Maestria cresce con il tempo nello stesso settore: ${COLLABORATOR_MASTERY_LEVELS.slice(1).map((level) => `${level.name} +${Math.round(level.multiplier * 100)}% dopo ${level.minimumXp / 60} minuti`).join(", ")}. Negli [[a:Eventi]] riduce invece durata, costo e usura degli eventi automatici: ${COLLABORATOR_MASTERY_LEVELS.slice(1).map((level) => `${level.name} ${Math.round(level.eventMultiplier * 100)}%`).join(", ")}.`,
      "Le Forme non danno bonus ai Collaboratori: rendono più forti gli atleti in Arena e Stile.",
      "Con Tutoraggio, chi ha almeno un collega di grado superiore nello stesso settore riceve +20% di esperienza per livello, fino al +100%. Il bonus si somma al Manuale operativo e vale una sola volta, anche con più colleghi esperti.",
      "Con Scuola di eccellenza, ogni collaboratore di grado Leggenda aumenta del 2% la produttività degli altri nello stesso settore, fino al +20%. Conta la Maestria in quel settore, indipendentemente dalla rarità.",
      "Con l’assegnazione automatica puoi distribuire i collaboratori fra i settori regolando le barre di impegno.",
      "In una nuova scuola i [[r:Leggendari]] ripartono da zero: restano solo Arena e Stile naturali.",
    ],
    related: ["forme-corsi", "social", "eventi-attrezzatura"],
  },
  {
    id: "forme-corsi",
    group: "Crescita",
    title: "Forme e corsi",
    summary: "Percorso tecnico, rami d'arma e Preparazione nei tornei.",
    introduction: "La formazione aumenta il valore dell'iscritto e apre ruoli avanzati. Ogni Forma e ogni corso aggiungono Arena e Stile usati nei tornei, in qualunque ramo; l'arma del ramo più avanzato decide con che cosa si combatte.",
    steps: [
      { icon: "book", label: "Forma 1", detail: "Inizia il percorso" },
      { icon: "spark", label: "Corsi X e Y", detail: "Aprono nuovi ruoli" },
      { icon: "flag", label: "Ramo d'arma", detail: "Scegli la specialità" },
      { icon: "trophy", label: "Forme 6 e 7", detail: "Completa il percorso" },
    ],
    numbers: [
      { label: "Percorsi disponibili", value: `${FORM_DEFINITIONS.length}`, detail: "Forme e corsi nel catalogo" },
      { label: "Tutte le Forme", value: "+90%", detail: "Arena e Stile; +100% con il Corso X" },
      { label: "F1, F2, F6, F7", value: "+10%", detail: "Arena e Stile ciascuna" },
      { label: "Esperienza torneo", value: "+3%", detail: "per punto, fino a 20. Nella prima scuola, dalla seconda stagione fino al primo titolo Accademico, Scolastico e Accademico danno 2 punti a gara." },
    ],
    rules: [
      "Dalla Forma 3 il percorso si divide in Spada Lunga, Staffa e Doppie Spade Corte: ogni Forma vale 10 punti, divisi 5 e 5 con la Lunga, 7,5 in Arena e 2,5 in Stile con la Staffa, 2,5 e 7,5 con le Doppie.",
      "Corso Y aggiunge il 5% in Arena e Stile; il Corso X il 10%, ma solo dopo il suo Percorso Segreto.",
      "In torneo si combatte con l'arma del ramo più avanzato. Con la Spada Lunga puoi usare tutte le Forme apprese per quell'arma, dalla 1 alla 7. Con Staffa o Doppie Spade Corte puoi usare solo le Forme 3, 4 e 5 già apprese per l'arma in mano.",
      "Per ogni attacco e parata, l'atleta usa più spesso le Forme più avanzate. Chi conosce la Forma 4 e la Forma 3 con le Doppie Spade Corte ha il 60% di probabilità di usare la 4 e il 40% di usare la 3.",
      "La Preparazione combina valore base, Forme ed esperienza nei tornei.",
      "Costi, durata e **Spade** richieste sono mostrati prima di avviare ogni formazione.",
    ],
    related: ["tornei", "collaboratori-settori", "economia-scuola"],
  },
  {
    id: "social",
    group: "Crescita",
    title: "Social",
    summary: "Contenuti, Follower, affluenza agli Eventi e sponsorizzazioni.",
    introduction: "Quando la squadra cresce, la [[a:Redazione]] diventa [[a:Social]]. Oltre a scrivere email, i collaboratori pubblicano contenuti per attirare nuovi **Follower**.",
    steps: [
      { icon: "people", label: "Collaboratori", detail: "Producono lavoro" },
      { icon: "mail", label: "Email", detail: "Riceve la quota principale" },
      { icon: "spark", label: "Contenuti", detail: "Completano un ciclo" },
      { icon: "trend", label: "Follower", detail: "**Fama** e rendita" },
    ],
    numbers: [
      { label: "Sblocco", value: `${GAME_CONFIG.socialUnlockCollaborators} collaboratori`, detail: "nella scuola" },
      { label: "Ripartizione base", value: "95% / 5%", detail: "email e contenuti mentre si scrive" },
      { label: "Ciclo contenuto", value: `${GAME_CONFIG.socialBaseContentCharacters.toLocaleString("it-IT")} caratteri`, detail: "requisito base" },
    ],
    rules: [
      "Ogni nuovo **Follower** dai contenuti o dai tornei dà +1 **Fama** alla scuola. Il pubblico iniziale dello sblocco deriva dalla **Fama** già ottenuta e non la aumenta di nuovo.",
      FOLLOWER_TRANSFER_RULE,
      `Con i Social attivi, tutti i **Follower** aumentano l'affluenza agli [[Eventi]] (+${SOCIAL_EVENT_RATE}). Le sponsorizzazioni partono da ${formatCurrency(GAME_CONFIG.socialFollowerValues[0])} al mese per follower e crescono con il Corso di Marketing.`,
      "Senza Collaboratori assegnati ai [[a:Social]], l'automazione del settore non avanza.",
    ],
    related: ["eventi-attrezzatura", "collaboratori-settori", "economia-scuola"],
  },
  {
    id: "tornei",
    group: "Competizioni",
    title: "Tornei",
    summary: "Qualificazioni, Preparazione, circuiti e premi stagionali.",
    introduction: "I tornei confrontano la Preparazione Arena e Stile degli atleti. Forme, valori base ed esperienza determinano le prestazioni; ogni circuito alza lo standard medio del campo.",
    steps: [
      { icon: "people", label: "Atleti", detail: "Scegli gli iscritti" },
      { icon: "trend", label: "Preparazione", detail: "Arena e Stile" },
      { icon: "trophy", label: "Classifica", detail: "Due discipline" },
      { icon: "gift", label: "Premi", detail: "Miglior piazzamento" },
    ],
    numbers: [
      { label: "Sblocco", value: `${GAME_CONFIG.formsUnlockMembers} iscritti`, detail: "insieme a Forme e Istruttori" },
      { label: "Accademico", value: `${TOURNAMENT_DEFINITIONS.academy.standard}`, detail: "standard medio del circuito" },
      { label: "Nazionale / Champion's", value: `${TOURNAMENT_DEFINITIONS.national.standard} / ${TOURNAMENT_DEFINITIONS.champions.standard}`, detail: "standard medi successivi" },
    ],
    rules: [
      "Arena e Stile producono classifiche e premi distinti.",
      "I posti ordinari sono 6. Diventano 12 da 100 iscritti per l’Accademico, 300 per il Nazionale e 501 per la Champion’s Arena. Chi è salito sul podio di una di queste gare ha un invito personale in più per la stessa gara dell’anno dopo, anche con due medaglie.",
      "Entrano i vincitori di Arena e Stile. Con un doppio oro entra anche il secondo in Stile. Chi ha già un invito lascia libero il posto ordinario. Per gli altri posti all’Accademico e al Nazionale si sommano i due piazzamenti. Vince la somma più bassa, poi il miglior piazzamento in Stile.",
      "Per la Champion’s Arena contano i punti di Arena e Stile accumulati allo Scolastico, all’Accademico e al Nazionale. I podi danno un bonus e il Nazionale pesa di più. Trovi il dettaglio nei risultati del Nazionale.",
      "Le ricompense non si sommano più volte nella stessa disciplina: vale il miglior risultato utile.",
      "Puoi battere un Leggendario Segreto anche senza vincere il torneo. Dall'Accademico alla Champion's Arena, un tuo atleta deve vincere lo scontro diretto contro uno specialista di Arena o superare uno specialista di Stile in classifica. Contro un atleta completo basta uno dei due risultati.",
      "Al Reptile e alla Superba una tua coppia deve battere quella del Leggendario Segreto.",
      "Alcuni Leggendari Segreti sconfitti prenotano una lezione di prova e, se va bene, si iscrivono alla scuola. Altri lasciano una donazione."
    ],
    related: ["forme-corsi", "rarita-leggendari", "gadget"],
  },
  {
    id: "gadget",
    group: "Competizioni",
    title: "Gadget",
    summary: "Dal progetto alla qualità, fino alle vendite automatiche.",
    introduction: "Il Laboratorio [[Gadget]] converte Produttività in prodotti vendibili. Ogni articolo va acquistato, sviluppato e collaudato prima di entrare nel catalogo.",
    steps: [
      { icon: "coin", label: "Progetto", detail: "Acquista il prodotto" },
      { icon: "wrench", label: "Sviluppo", detail: "Consuma Produttività" },
      { icon: "spark", label: "Qualità", detail: "Completa la prova" },
      { icon: "gift", label: "Vendite", detail: "Partono in automatico" },
    ],
    numbers: [
      { label: "Sblocco", value: "1ª vittoria al Nazionale", detail: "apre il Laboratorio" },
      { label: "Qualità minima utile", value: "50%", detail: "può sbloccare una nuova rarità" },
      { label: "Guadagno massimo squadra", value: `€ ${GAME_CONFIG.reptileMaximumGadgetGrossPerTeam.toLocaleString("it-IT")}`, detail: "limite per squadra nel Reptile" },
    ],
    rules: [
      "Senza Collaboratori nel settore, progetti e revisioni non avanzano.",
      "Una qualità migliore aumenta probabilità di vendita e guadagno unitario.",
      "Il Pubblico raggiungibile dipende dagli **Iscritti** e, con gli [[Upgrade]], dai **Follower**.",
    ],
    related: ["collaboratori-settori", "social", "tornei"],
  },
  {
    id: "rete-scuole",
    group: "Crescita",
    title: "Network e nuove scuole",
    summary: "Prestigio, requisiti di fondazione e progressi permanenti.",
    introduction: "Fondare una nuova scuola riavvia il ciclo locale, **Fama** compresa, e ti dà punti **Reputazione**. Puoi investirli in sei potenziamenti permanenti, ottenere una rendita fissa dalla scuola che lasci o conservarli per la prossima fondazione. La voce [[Network]] compare con il primo titolo all'Accademico e da lì resta.",
    steps: [
      { icon: "trend", label: "Requisiti", detail: "Completa il ciclo" },
      { icon: "trophy", label: "Accademico", detail: "Vinci Arena o Stile" },
      { icon: "people", label: "Fondazione", detail: "Apri una scuola" },
      { icon: "book", label: "Network", detail: "Conserva i progressi" },
    ],
    numbers: [
      { label: "Titoli all'Accademico", value: `${GAME_CONFIG.prestigeAcademyTitles}`, detail: "in Arena o in Stile, con la scuola corrente" },
      { label: "Reputazione", value: `+${GAME_CONFIG.reputationAcademyTitlePoints} per l'Accademico`, detail: `Guadagni un punto per ogni soglia di Fama raggiunta. Le prime tre sono ${formatList(GAME_CONFIG.reputationFameThresholds.map(formatStat))}. Dalla quarta, ogni soglia è la somma delle due precedenti. Ogni torneo vinto dà il suo bonus una sola volta per scuola, anche sotto la prima soglia di Fama.` },
      { label: "Potenziamenti", value: `Fino a ${GAME_CONFIG.reputationUpgradeMaxLevel} punti per ramo`, detail: `Ogni punto è permanente. Eventi +${formatPercent(getReputationStep("events"))}, Formazione e Genetica +10%, Business Strategy +25%, Scrittura +1 carattere.` },
      { label: "Iscrizioni e Rinnovi", value: `+${formatPercent(getReputationStep("enrollment"))} alla probabilità base di iscrizione per punto`, detail: `Ogni punto riduce anche dello ${formatPercent(GAME_CONFIG.reputationRenewalStep)} il rischio di mancato rinnovo che resta dopo Chat di Gruppo e corsi. Il beneficio continua anche quando si raggiunge la probabilità massima di iscrizione per rarità.` },
      { label: "Rendita", value: `${Math.round(GAME_CONFIG.networkRentPointShare * 100)}% a punto`, detail: "del valore di rendita della scuola lasciata (iscritti × 40 € × 10%)" },
    ],
    rules: [
      "Serve una vittoria al Torneo Accademico, in Arena o in Stile, con la scuola corrente.",
      FOLLOWER_TRANSFER_RULE,
      "I sei rami sono Scrittura (+1 carattere a ogni input, anche per Redazione e Social), Eventi (**Contatti** a ogni evento), Iscrizioni e Rinnovi (prove e rinnovi di giugno), Business Strategy (tutte le entrate tranne le quote degli iscritti, inclusi Social, Gadget, Reptile, Rendita e sponsor del Network, interessi e premi), Formazione (corsi di atleti, Istruttori, Tecnici e agonisti) e Genetica (valori di base dei nuovi atleti e Preparazione atletica).",
      `La mappa del [[Network]] conserva di ogni scuola solo nome, città e **Fama**; tiene la Sede madre e le ultime ${GAME_CONFIG.networkMapSchoolsLimit - 1}, le più vecchie restano contate.`,
      "La spesa è definitiva. I punti negli Upgrade restano per sempre; quelli nella rendita si consumano: bloccano una rendita fissa dalla scuola che lasci e la scuola successiva riparte da 0%.",
      "La rendita non ha tetto: è dove spendere la **Reputazione** quando gli Upgrade sono al massimo.",
      `Il Nazionale aggiunge ${GAME_CONFIG.reputationNationalTitlePoints} punti di **Reputazione**, la Champion's Arena ${GAME_CONFIG.reputationTournamentPoints.champions}, il Reptile o la Superba ${GAME_CONFIG.reputationTournamentPoints.reptile} e le Chronicles ${GAME_CONFIG.reputationTournamentPoints.chronicles}.`,
      "Torneo della Superba e Corso X, una volta sbloccati, restano per sempre.",
      "Il Ludodex e i progressi permanenti dei [[r:Leggendari]] non vengono cancellati.",
      `La sede madre accende la prima stella. Ogni prestigio illumina una sezione del simbolo. Dopo ${FINALE_REQUIRED_SCHOOLS} fondazioni hai ${FINALE_REQUIRED_SCHOOLS + 1} sedi e la costellazione è completa. Se hai scoperto anche tutti i ${FINALE_REQUIRED_SECRET_LEGENDARIES} Leggendari Segreti nel Ludodex, si apre una sfida segreta in Tornei › Open. Per chi non si iscrive mai conta la prima vittoria contro di lui.`,
    ],
    related: ["economia-scuola", "tornei", "rarita-leggendari"],
  },
];
