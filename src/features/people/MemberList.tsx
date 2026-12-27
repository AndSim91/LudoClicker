import type { ApplyAppearance } from "../../game/athleteAppearance";
import { getMemberFavorites } from "../../game/memberPreferences";
import { AppearanceEditor } from "./AppearanceEditor";
import { FavoriteControls, FavoriteLimitNotice, FavoriteStar } from "./MemberFavorites";
import { MemberPortrait } from "./MemberPortrait";
import { getFormBonusMultiplier, getRenewalProtection } from "../../game/reputation";
import { usePhone } from "../../shared/usePhone";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import { OfficialStatValue } from "../../components/common/OfficialStatValue";
import { Icon } from "../../components/common/Icon";
import { FilterChip, FilterGroup, ListFilterBar, type ActiveListFilter } from "../../components/common/ListFilterBar";
import { getCollaboratorAssignmentLabel } from "../../content/collaboratorRoles";
import { FORM_DEFINITIONS, getVisibleForms } from "../../content/forms";
import { getFormLogo } from "../../content/formLogos";
import { getFormTrainingYear, isSummerBreak } from "../../game/calendar";
import { collectRenewalNeeds, renewalAdvice } from "./renewalAdvice";
import { COURSE_IMMUNITY_MEMBER_LIMIT, getAthleteImmunityStatus } from "../../game/athleteImmunity";
import {
  areAllFormBranchesUnlocked,
  getAnnualFormTrainingLimit,
  getInstructorBranchCapacityBonus,
  isAgonistCourseUnlocked,
  isCourseXUnlocked,
  getOfficialStatsVisibilityTier,
} from "../../content/upgrades";
import { useGameSelector, useGameStateSlices } from "../../game/GameStateContext";
import { onlyMasteryChanged } from "../../game/tickChanges";
import { GAME_CONFIG } from "../../game/config";
import { getGroupedMemberCount } from "../../game/memberGroups";
import { DEPARTURE_FREE_MEMBERS } from "../../game/membershipFlow";
import type {
  Collaborator,
  Contact,
  FormId,
  FormTrainingStartMode,
  GameState,
} from "../../game/types";
import { EnrollmentCancellationDialog } from "./EnrollmentCancellationDialog";
import { FormPathMap } from "./FormPathMap";
import { MemberCard } from "./MemberCard";
import { FormLogoStrip, PersonName } from "./PersonPresentation";
import { TrainingControl } from "./TrainingControl";
import {
  COLLABORATOR_PERMANENCE_LABEL,
  COLLABORATOR_PERMANENCE_LEVEL,
  PROTECTED_RENEWAL,
  formatFormPath,
  getMemberPermanence,
  type MemberPermanence,
  type MemberPresentation,
} from "./peoplePresentation";
import { MemberPermanenceLabel } from "./MemberPermanenceLabel";
import {
  getContactPreparation,
  hasUnlockedOfficialStats,
  getHiddenStatsHint,
} from "../../game/athleteStats";
import {
  getPresentedRarityLabel,
  getRarityClassName,
} from "../../shared/rarityPresentation";
import {
  matchesRarityFilter,
  RARITY_FILTER_VALUES,
  rarityFilterClassName,
  rarityFilterLabel,
} from "./rarityFilter";
import { toggleValue, usePersistentFilters } from "../../shared/usePersistentFilters";
import { usePersistentTableSort } from "../../shared/usePersistentTableSort";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import { STORAGE_KEYS } from "../../shared/storageKeys";
import {
  compareMemberText,
  getMemberNextFormLabel,
  getMemberStudent,
  sortMembers,
  type MemberSort,
  type MemberSortContext,
  type MemberSortKey,
} from "./memberSorting";

const CONTACT_STATUS_LABELS: Record<Contact["status"], string> = {
  available: "Disponibile",
  writing: "In scrittura",
  invited: "Invitato",
  trialScheduled: "Prova prenotata",
  enrolled: "Iscritto",
  departed: "Ha lasciato la scuola",
  lost: "Perso",
};

const MEMBERS_PER_PAGE = 25;
const MEMBER_CARDS_PER_PAGE = 24;
type MemberView = "table" | "cards";

function readMemberView(phone: boolean): MemberView {
  try {
    const selected = window.localStorage.getItem(phone ? STORAGE_KEYS.phoneMemberView : STORAGE_KEYS.memberView);
    return selected === "cards" || selected === "table" ? selected : phone ? "cards" : "table";
  } catch {
    return phone ? "cards" : "table";
  }
}

function storeMemberView(view: MemberView, phone: boolean): void {
  try {
    window.localStorage.setItem(phone ? STORAGE_KEYS.phoneMemberView : STORAGE_KEYS.memberView, view);
  } catch {
    // ponytail: a blocked storage only forgets the choice.
  }
}
const MEMBER_SORT_KEYS = [
  "name",
  "rarity",
  "path",
  "arena",
  "style",
  "status",
  "next-form",
] as const satisfies readonly MemberSortKey[];
const MEMBER_SORT_OPTIONS: { value: MemberSortKey; label: string }[] = [
  { value: "name", label: "Nome" },
  { value: "rarity", label: "Rarità" },
  { value: "path", label: "Percorso" },
  { value: "arena", label: "Arena" },
  { value: "style", label: "Stile" },
  { value: "status", label: "Umore" },
  { value: "next-form", label: "Prossimo passo" },
];
const MEMBER_FILTER_DEFAULTS = {
  rarities: [] as string[],
  forms: [] as string[],
  arenaMin: "",
  styleMin: "",
  statuses: [] as string[],
  nextForms: [] as string[],
  favorites: false,
  open: false,
};
type MemberFilters = typeof MEMBER_FILTER_DEFAULTS;
const formName = (formId: string) =>
  FORM_DEFINITIONS.find((form) => form.id === formId)?.longName ?? formId;

function withSelected(options: string[], selected: readonly string[]): string[] {
  return [...options, ...selected.filter((value) => !options.includes(value))];
}

function sortedOptions(values: ReadonlySet<string>): string[] {
  return [...values].sort(compareMemberText);
}

const NO_NEXT_FORM = "Nessuna Forma disponibile";

function getDisplayedMemberStatus(
  contact: Contact,
  context: MemberSortContext,
  socialUnlocked: boolean,
): MemberPermanence {
  const collaborator = context.collaboratorsByContactId.get(contact.id);
  if (collaborator) {
    // 14/10/2026: above «Entusiasta», with the assignment in the tooltip.
    const profile = collaborator.assignment
      ? `Incarico: ${getCollaboratorAssignmentLabel(collaborator.assignment, socialUnlocked)}`
      : "Ancora senza incarico";
    return {
      departureRisk: 0,
      level: COLLABORATOR_PERMANENCE_LEVEL,
      label: COLLABORATOR_PERMANENCE_LABEL,
      detail: PROTECTED_RENEWAL.collaborator,
      profile,
    };
  }
  const immunity = getAthleteImmunityStatus(context.immunityContext, contact);
  return getMemberPermanence(
    contact.forms, contact.rarity, immunity, context.renewalProtection,
    (context.immunityContext.activeMembers ?? 0) < COURSE_IMMUNITY_MEMBER_LIMIT,
  );
}

type MemberPresentationCache = WeakMap<Contact, MemberPresentation>;

function createMemberPresentationReader(
  context: MemberSortContext,
  socialUnlocked: boolean,
  cache: MemberPresentationCache,
): (contact: Contact) => MemberPresentation {
  return (contact) => {
    const student = getMemberStudent(contact, context);
    const cached = cache.get(contact);
    // Un corso o un cambio d'incarico modifica solo la riga interessata.
    if (cached?.student === student) return cached;
    const name = cached?.name ?? `${contact.firstName} ${contact.lastName}`;
    const visibleForms = context.courseXUnlocked ? student.forms : getVisibleForms(student.forms, false);
    // La Maestria cambia spesso, ma a parità di contatto, Forme e titoli i punteggi restano identici.
    const titles = "instructorForms" in student ? student : undefined;
    const previous = cached && "instructorForms" in cached.student ? cached.student : undefined;
    const sameScores = cached && cached.student.forms === student.forms &&
      previous?.instructorForms === titles?.instructorForms && previous?.technicianForms === titles?.technicianForms;
    const presentation: MemberPresentation = {
      contact,
      student,
      name,
      path: formatFormPath(visibleForms),
      visibleFormCount: visibleForms.length,
      searchableText: cached?.searchableText ?? `${name} ${contact.email}`.toLocaleLowerCase("it-IT"),
      permanence: getDisplayedMemberStatus(contact, context, socialUnlocked),
      nextForm: getMemberNextFormLabel(contact, context),
      preparation: sameScores ? cached.preparation : hasUnlockedOfficialStats(student.forms, context.statsTier)
        ? getContactPreparation(contact, student.forms, context.courseXUnlocked, titles, context.formBonusMultiplier)
        : undefined,
    };
    cache.set(contact, presentation);
    return presentation;
  };
}

function SortableHeader({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string;
  sortKey: MemberSortKey;
  sort: MemberSort | null;
  onSort: (key: MemberSortKey) => void;
}) {
  const active = sort?.key === sortKey;
  return (
    <span role="columnheader" aria-sort={active ? sort.direction : "none"}>
      <button
        type="button"
        className={`member-sort-button${active ? " is-active" : ""}`}
        aria-label={`Ordina per ${label}`}
        onClick={() => onSort(sortKey)}
      >
        <span>{label}</span>
        <span className="member-sort-indicator" aria-hidden="true">
          {active ? (sort.direction === "ascending" ? "↑" : "↓") : "↕"}
        </span>
      </button>
    </span>
  );
}

/** A long address wraps at the «@» first, not in the middle of a word. */
function withBreakAfterAt(email: string) {
  const at = email.indexOf("@");
  return at < 0 ? email : <>{email.slice(0, at)}<wbr />{email.slice(at)}</>;
}

// La maestria non compare nei filtri, nell'ordinamento o nel percorso degli
// iscritti. I comandi dei corsi continuano a ricevere la mappa aggiornata per ID.
const staff = (state: GameState) => state.collaborators;
function sameStudents(a: Collaborator[], b: Collaborator[]) {
  return a === b || (a.length === b.length && a.every((person, i) =>
    person === b[i] || onlyMasteryChanged(person, b[i])));
}

export function MemberList({
  state: stateOverride,
  members,
  collaboratorsById,
  onStartTraining,
  onToggleFavorite,
  onApplyAppearance,
  onCancelEnrollment,
}: {
  state?: GameState;
  members: Contact[];
  collaboratorsById: Map<string, Collaborator>;
  onStartTraining: (
    personId: string,
    formId: FormId,
    mode?: FormTrainingStartMode,
  ) => void;
  onApplyAppearance?: ApplyAppearance;
  onToggleFavorite: (contactId: string) => void;
  onCancelEnrollment: (contactId: string) => void;
}) {
  const state = useGameStateSlices(
    ["memberGroups", "narrative", "network", "school", "tournaments", "unlocks", "upgrades",
      "debt", "equipment", "collaboratorManagement"],
    stateOverride,
  );
  const groupedMembers = getGroupedMemberCount(state);
  const students = useGameSelector(staff, stateOverride, sameStudents);
  const teaching = useGameSelector(game => game.automation.autoTeachingEnabled, stateOverride);
  const collaboratorsByContactId = useMemo(
    () => new Map(students.map(student => [student.contactId, student])),
    [students],
  );
  const favorites = useMemo(() => getMemberFavorites(members), [members]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingIndex = favorites.findIndex(contact => contact.id === editingId);
  const editing = favorites[editingIndex];
  const editorRef = useRef<HTMLDivElement>(null);
  const focusEditor = useCallback((element: HTMLDivElement | null) => {
    editorRef.current = element;
    element?.focus({ preventScroll: true });
    element?.scrollIntoView?.({ block: "nearest" });
  }, []);
  const toggleFavorite = (id: string) => {
    if (editingId === id) setEditingId(favorites.find(contact => contact.id !== id)?.id ?? null);
    onToggleFavorite(id);
  };
  const [requestedPage, setRequestedPage] = useState(0);
  const phone = usePhone();
  const [view, setView] = useState<MemberView>(() => readMemberView(phone));
  const outlook = useOutlookTheme();
  const pageSize = view === "cards" ? MEMBER_CARDS_PER_PAGE : MEMBERS_PER_PAGE;
  const changeView = (next: MemberView) => {
    storeMemberView(next, phone);
    setView(next);
    setRequestedPage(0);
  };
  const {
    sort,
    setSort,
    resetSort,
  } = usePersistentTableSort<MemberSort>({
    storageId: "members",
    allowedKeys: MEMBER_SORT_KEYS,
    defaultSort: null,
  });
  const [search, setSearch] = useState("");
  const [filters, setFilters] = usePersistentFilters<MemberFilters>("members", MEMBER_FILTER_DEFAULTS);
  const [cancellationTarget, setCancellationTarget] = useState<Contact | null>(null);
  usePhoneBack(Boolean(cancellationTarget), () => setCancellationTarget(null));
  usePhoneBack(Boolean(editingId), () => setEditingId(null));
  const cancellationTriggerRef = useRef<HTMLButtonElement | null>(null);
  const deferredSearch = useDeferredValue(search);
  const currentMonth = state.school.currentMonth;
  const schoolProtection = state.narrative.mediatorSchoolYear === getFormTrainingYear(currentMonth)
    ? "Grazie al Mediatore, a fine giugno tutti rinnoveranno."
    : state.school.activeMembers <= DEPARTURE_FREE_MEMBERS
      ? `Se a fine giugno la scuola ha meno di ${DEPARTURE_FREE_MEMBERS + 1} iscritti, tutti rinnovano.`
      : undefined;
  const annualTrainingLimit = getAnnualFormTrainingLimit(state.upgrades);
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const formBonusMultiplier = getFormBonusMultiplier({ network: state.network });
  // Gli altri progressi del Network non cambiano l'umore degli iscritti.
  const { chat, network, combined } = getRenewalProtection(state);
  const renewalProtection = useMemo(() => ({ chat, network, combined }), [chat, network, combined]);
  // Only the 500-Iscritti threshold matters here, so the list does not rebuild at every enrollment.
  const courseOnly = state.school.activeMembers >= COURSE_IMMUNITY_MEMBER_LIMIT;
  const agonistCourseGrantsStats = isAgonistCourseUnlocked(state.upgrades);
  const immunityContext = useMemo(() => ({
    currentMonth,
    tournamentQualification: state.tournaments.qualification,
    activeMembers: courseOnly ? COURSE_IMMUNITY_MEMBER_LIMIT : 0,
    agonistCourseGrantsStats,
  }), [currentMonth, state.tournaments.qualification, courseOnly, agonistCourseGrantsStats]);
  const sortContext = useMemo(
    () => ({
      currentTrainingYear: getFormTrainingYear(currentMonth),
      annualTrainingLimit,
      agonistCourseUnlocked: isAgonistCourseUnlocked(state.upgrades),
      instructorBranchCapacity: Math.min(
        3,
        1 + getInstructorBranchCapacityBonus(state.upgrades),
      ),
      unrestrictedFormBranches: areAllFormBranchesUnlocked(state.upgrades),
      immunityContext,
      renewalProtection,
      courseXUnlocked,
      statsTier: getOfficialStatsVisibilityTier(state.upgrades),
      formBonusMultiplier,
      collaboratorsByContactId,
    }),
    [
      collaboratorsByContactId,
      formBonusMultiplier,
      renewalProtection,
      currentMonth,
      annualTrainingLimit,
      state.upgrades,
      courseXUnlocked,
      immunityContext,
    ],
  );
  // La cache delle righe sopravvive ai cambi dei singoli collaboratori.
  const presentationCache = useMemo<MemberPresentationCache>(
    () => new WeakMap(),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps are the cache key
    [currentMonth, annualTrainingLimit, state.upgrades, courseXUnlocked, immunityContext, state.unlocks.social, formBonusMultiplier, renewalProtection],
  );
  const getMemberPresentation = useMemo(
    () => createMemberPresentationReader(sortContext, state.unlocks.social, presentationCache),
    [sortContext, state.unlocks.social, presentationCache],
  );
  const summer = isSummerBreak(currentMonth);
  const advise = state.unlocks.forms && !schoolProtection && !summer;
  const needs = useMemo(() => advise
    ? collectRenewalNeeds(members, state.memberGroups, sortContext, getMemberPresentation)
    : null, [advise, members, state.memberGroups, sortContext, getMemberPresentation]);
  const renewal = useMemo(() => needs && renewalAdvice(state, needs, favorites.length, teaching),
    [needs, state, favorites.length, teaching]);
  // Solo il pannello Filtri aperto richiede le opzioni di tutta la scuola
  // anche quando nella tabella compaiono soltanto i preferiti.
  const candidates = filters.favorites && !filters.open ? favorites : members;
  const memberPresentations = useMemo(
    () => candidates.map(getMemberPresentation),
    [getMemberPresentation, candidates],
  );
  const filterOptions = useMemo(() => {
    if (!filters.open) return { rarities: [], forms: [], statuses: [], nextForms: [] };
    const statuses = new Set<string>();
    const nextForms = new Set<string>();
    const learnedForms = new Set<string>();
    let hasSecretLegendary = false;
    for (const presentation of memberPresentations) {
      statuses.add(presentation.permanence.label);
      nextForms.add(presentation.nextForm ?? NO_NEXT_FORM);
      for (const formId of presentation.student.forms) learnedForms.add(formId);
      if (presentation.contact.secretLegendaryId) hasSecretLegendary = true;
    }
    return {
      // ponytail: a secret rarity shows up only once one is in the school (no spoilers).
      rarities: RARITY_FILTER_VALUES.filter((value) => value !== "secret-legendary" || hasSecretLegendary),
      forms: FORM_DEFINITIONS.map((form) => form.id).filter((formId) => learnedForms.has(formId)),
      statuses: sortedOptions(statuses),
      nextForms: sortedOptions(nextForms),
    };
  }, [filters.open, memberPresentations]);
  const filteredMembers = useMemo(() => {
    const normalizedSearch = deferredSearch.trim().toLocaleLowerCase("it-IT");
    const minimumArena = filters.arenaMin === "" ? undefined : Number(filters.arenaMin);
    const minimumStyle = filters.styleMin === "" ? undefined : Number(filters.styleMin);
    if (!normalizedSearch && !filters.favorites && !filters.rarities.length && !filters.forms.length &&
      minimumArena === undefined && minimumStyle === undefined && !filters.statuses.length && !filters.nextForms.length) {
      return memberPresentations;
    }
    const filtered: MemberPresentation[] = [];
    for (const presentation of memberPresentations) {
      const { contact } = presentation;
      if (normalizedSearch && !presentation.searchableText.includes(normalizedSearch)) continue;
      if (filters.favorites && !contact.favorite) continue;
      if (!matchesRarityFilter(filters.rarities, contact.rarity, Boolean(contact.secretLegendaryId))) continue;
      if (!filters.forms.every((formId) => presentation.student.forms.includes(formId as FormId))) continue;
      if (minimumArena !== undefined) {
        const arena = presentation.preparation?.arena ?? null;
        if (arena === null || arena < minimumArena) continue;
      }
      if (minimumStyle !== undefined) {
        const style = presentation.preparation?.style ?? null;
        if (style === null || style < minimumStyle) continue;
      }
      if (filters.statuses.length > 0 && !filters.statuses.includes(presentation.permanence.label)) continue;
      if (filters.nextForms.length > 0 && !filters.nextForms.includes(presentation.nextForm ?? NO_NEXT_FORM)) continue;
      filtered.push(presentation);
    }
    return filtered;
  }, [deferredSearch, filters, memberPresentations]);
  const sortedMembers = useMemo(
    () => sortMembers(filteredMembers, sort),
    [filteredMembers, sort],
  );
  const pageCount = Math.max(1, Math.ceil(filteredMembers.length / pageSize));
  const page = Math.min(requestedPage, pageCount - 1);
  const firstMember = page * pageSize;
  const visibleMembers = sortedMembers.slice(firstMember, firstMember + pageSize);
  const handleSort = (key: MemberSortKey) => {
    setRequestedPage(0);
    setSort((current) =>
      current?.key === key
        ? {
            key,
            direction: current.direction === "ascending" ? "descending" : "ascending",
          }
        : { key, direction: "ascending" },
    );
  };
  const selectSort = (key: MemberSortKey | null) => {
    setRequestedPage(0);
    if (!key) {
      resetSort();
      return;
    }
    setSort((current) => ({
      key,
      direction: current?.key === key ? current.direction : "ascending",
    }));
  };
  const reverseSort = () => {
    setRequestedPage(0);
    setSort((current) => current
      ? {
          ...current,
          direction: current.direction === "ascending" ? "descending" : "ascending",
        }
      : current,
    );
  };
  const updateFilters = (patch: Partial<MemberFilters>) => {
    setRequestedPage(0);
    setFilters((current) => ({ ...current, ...patch }));
  };
  const toggleIn = (key: "rarities" | "forms" | "statuses" | "nextForms", value: string) => {
    setRequestedPage(0);
    setFilters((current) => ({ ...current, [key]: toggleValue(current[key], value) }));
  };
  const resetFilters = () => {
    setSearch("");
    updateFilters({ ...MEMBER_FILTER_DEFAULTS, open: filters.open });
  };
  const activeFilters: ActiveListFilter[] = [
    ...filters.rarities.map((value) => ({
      key: `rarity-${value}`,
      label: rarityFilterLabel(value),
      className: rarityFilterClassName(value),
      onRemove: () => toggleIn("rarities", value),
    })),
    ...filters.forms.map((formId) => ({
      key: `form-${formId}`,
      label: formName(formId),
      onRemove: () => toggleIn("forms", formId),
    })),
    ...(filters.arenaMin !== ""
      ? [{ key: "arena", label: `Arena ≥ ${filters.arenaMin}`, onRemove: () => updateFilters({ arenaMin: "" }) }]
      : []),
    ...(filters.styleMin !== ""
      ? [{ key: "style", label: `Stile ≥ ${filters.styleMin}`, onRemove: () => updateFilters({ styleMin: "" }) }]
      : []),
    ...filters.statuses.map((value) => ({
      key: `status-${value}`,
      label: value,
      onRemove: () => toggleIn("statuses", value),
    })),
    ...filters.nextForms.map((value) => ({
      key: `next-${value}`,
      label: value,
      onRemove: () => toggleIn("nextForms", value),
    })),
  ];
  const filtering = filteredMembers.length !== members.length;
  const closeCancellationDialog = useCallback(() => {
    cancellationTriggerRef.current?.focus();
    setCancellationTarget(null);
  }, []);
  const confirmCancellation = useCallback(() => {
    if (!cancellationTarget) return;
    const contactId = cancellationTarget.id;
    setCancellationTarget(null);
    onCancelEnrollment(contactId);
  }, [cancellationTarget, onCancelEnrollment]);

  return (
    <section className={`people-table member-development-list${view === "cards" ? " is-cards" : ""}`} aria-label="Iscritti">
      {renewal && (
        <details className="renewal-summary">
          <summary>
            Rinnovi di giugno
            <strong>{renewal.total.toLocaleString("it-IT")} da seguire</strong>
          </summary>
          <p>L’umore dipende dalla Forma raggiunta, dalla rarità e dalle protezioni attive. Qui trovi gli iscritti con umore Indifferente, Infelice o Ostile di tutta la scuola.</p>
          <div>{Array.from(renewal.counts, ([reason, count]) => (
            <span key={reason}><b>{count.toLocaleString("it-IT")}</b> {reason}</span>
          ))}</div>
          {renewal.total > 0 && <p>{phone ? "Apri la scheda dell’allievo" : "Passa sull’umore o selezionalo con la tastiera"} per sapere come intervenire.</p>}
        </details>
      )}
      <ListFilterBar
        id="members"
        noun="iscritti"
        search={search}
        searchLabel="Filtra iscritti per nome o email"
        onSearch={(value) => {
          setRequestedPage(0);
          setSearch(value);
        }}
        favorites={
          <FavoriteControls count={favorites.length} filtered={filters.favorites} editing={!!editing}
            onFilter={() => updateFilters({ favorites: !filters.favorites })}
            onEdit={onApplyAppearance ? () => setEditingId(editing ? null : favorites[0]?.id ?? null) : undefined} />
        }
        drawerOpen={filters.open}
        onToggleDrawer={() => setFilters((current) => ({ ...current, open: !current.open }))}
        activeFilters={activeFilters}
        onResetFilters={resetFilters}
        sortOptions={MEMBER_SORT_OPTIONS}
        sort={sort}
        onSortChange={selectSort}
        onReverseSort={reverseSort}
        count={
          <>
            {filtering
              ? <><strong>{filteredMembers.length.toLocaleString("it-IT")}</strong> di {members.length.toLocaleString("it-IT")} iscritti</>
              : <><strong>{members.length.toLocaleString("it-IT")}</strong> iscritti</>}
            {groupedMembers > 0 ? (
              <span title={`Per non rallentare il gioco, oltre i ${GAME_CONFIG.materialEnrolledMembersLimit.toLocaleString("it-IT")} iscritti i Comuni meno forti finiscono in archivio: frequentano, pagano e seguono i corsi come tutti, ma senza scheda. Al prossimo corso ne ricevono una.`}>
                {" "}+ {groupedMembers.toLocaleString("it-IT")} in archivio
              </span>
            ) : null}
          </>
        }
        extra={
          <span className="member-view-switch" role="group" aria-label="Vista degli iscritti">
            <button type="button" aria-pressed={view === "table"} onClick={() => changeView("table")}>
              <Icon name="menu" />Tabella
            </button>
            <button type="button" aria-pressed={view === "cards"} onClick={() => changeView("cards")}>
              <Icon name="tasks" />Schede
            </button>
          </span>
        }
      >
        <FilterGroup label="Rarità">
          {filterOptions.rarities.map((value) => (
            <FilterChip
              key={value}
              className={rarityFilterClassName(value)}
              pressed={filters.rarities.includes(value)}
              onToggle={() => toggleIn("rarities", value)}
            >
              {rarityFilterLabel(value)}
            </FilterChip>
          ))}
        </FilterGroup>
        <FilterGroup label="Forme imparate">
          {withSelected(filterOptions.forms, filters.forms).map((formId) => (
            <FilterChip
              key={formId}
              className="is-form"
              title={formName(formId)}
              pressed={filters.forms.includes(formId)}
              onToggle={() => toggleIn("forms", formId)}
            >
              <img src={getFormLogo(formId as FormId).assetPath} alt="" />
              {FORM_DEFINITIONS.find((form) => form.id === formId)?.shortName ?? formId}
            </FilterChip>
          ))}
          {filterOptions.forms.length === 0 ? <span className="list-filter-empty">Ancora nessuna Forma imparata</span> : null}
        </FilterGroup>
        <div className="list-filter-group" role="group" aria-label="Arena e Stile minimi">
          <small>Arena e Stile minimi</small>
          <div className="list-filter-chips">
            <label className="list-filter-number">
              <span>Arena ≥</span>
              <input
                type="number"
                min="0"
                aria-label="Filtra iscritti per Arena minima"
                value={filters.arenaMin}
                onChange={(event) => updateFilters({ arenaMin: event.target.value })}
              />
            </label>
            <label className="list-filter-number">
              <span>Stile ≥</span>
              <input
                type="number"
                min="0"
                aria-label="Filtra iscritti per Stile minimo"
                value={filters.styleMin}
                onChange={(event) => updateFilters({ styleMin: event.target.value })}
              />
            </label>
          </div>
        </div>
        <FilterGroup label="Umore" wide>
          {withSelected(filterOptions.statuses, filters.statuses).map((value) => (
            <FilterChip key={value} pressed={filters.statuses.includes(value)} onToggle={() => toggleIn("statuses", value)}>
              {value}
            </FilterChip>
          ))}
        </FilterGroup>
        <FilterGroup label="Prossimo passo" wide>
          {withSelected(filterOptions.nextForms, filters.nextForms).map((value) => (
            <FilterChip key={value} pressed={filters.nextForms.includes(value)} onToggle={() => toggleIn("nextForms", value)}>
              {value}
            </FilterChip>
          ))}
        </FilterGroup>
      </ListFilterBar>
      <FavoriteLimitNotice count={favorites.length} />
      {editing && onApplyAppearance && (
        <div id="favorite-editor" ref={focusEditor} tabIndex={-1}>
          <AppearanceEditor contact={editing} student={getMemberPresentation(editing).student}
            onApply={onApplyAppearance} onClose={() => setEditingId(null)}
            navigation={{
              index: editingIndex,
              count: favorites.length,
              move: step => setEditingId(favorites[(editingIndex + step + favorites.length) % favorites.length].id),
            }} />
        </div>
      )}
      <div className="people-row people-head member-row">
        <SortableHeader label="Nome" sortKey="name" sort={sort} onSort={handleSort} />
        <SortableHeader label="Rarità" sortKey="rarity" sort={sort} onSort={handleSort} />
        <SortableHeader label="Percorso" sortKey="path" sort={sort} onSort={handleSort} />
        <SortableHeader label="Arena" sortKey="arena" sort={sort} onSort={handleSort} />
        <SortableHeader label="Stile" sortKey="style" sort={sort} onSort={handleSort} />
        <SortableHeader label="Umore" sortKey="status" sort={sort} onSort={handleSort} />
        <SortableHeader
          label="Prossimo passo"
          sortKey="next-form"
          sort={sort}
          onSort={handleSort}
        />
        <span className="member-actions-header" aria-hidden="true" />
      </div>
      <div className={view === "cards" ? "member-card-grid" : "member-table-rows"}>
      {visibleMembers.map((presentation) => {
        const { contact } = presentation;
        // School-wide protections affect the explanation, not the individual mood or its filters.
        const explanation = schoolProtection ?? (summer ? "Pausa estiva. Da settembre riprendono i corsi per il prossimo rinnovo." : undefined);
        const permanence = explanation && presentation.permanence.level > 0
          ? { ...presentation.permanence, detail: explanation }
          : { ...presentation.permanence, advice: renewal?.forMember(contact) };
        const collaborator = collaboratorsByContactId.get(contact.id);
        const memberStudent = presentation.student;
        const memberForms = memberStudent.forms;
        const preparation = presentation.preparation;
        const portrait = (
          <MemberPortrait contact={contact} student={memberStudent} onApply={onApplyAppearance}
            selected={contact.id === editingId} onEdit={() => {
              setEditingId(contact.id);
              focusEditor(editorRef.current);
            }} />
        );
        const favoriteButton = (
          <FavoriteStar contact={contact} count={favorites.length} onToggle={toggleFavorite} />
        );
        const cancelButton = (
          <button
            type="button"
            className="member-cancel-enrollment"
            aria-label={contact.favorite
              ? `Iscrizione protetta per ${contact.firstName} ${contact.lastName}: atleta preferito`
              : `Annulla l'iscrizione di ${contact.firstName} ${contact.lastName}`}
            title={contact.favorite
              ? "Rimuovi l'atleta dai preferiti per annullare l'iscrizione"
              : "Annulla iscrizione"}
            disabled={contact.favorite === true}
            onClick={(event) => {
              cancellationTriggerRef.current = event.currentTarget;
              setCancellationTarget(contact);
            }}
          >
            <Icon name="close" />
          </button>
        );
        const training = (
          <>
            <TrainingControl
              personId={collaborator?.id ?? contact.id}
              displayName={`${contact.firstName} ${contact.lastName}`}
              student={memberStudent}
              course={memberStudent.training ?? collaborator?.instructorCourse ?? collaborator?.technicianCourse}
              state={stateOverride}
              collaboratorsById={collaboratorsById}
              onStartTraining={onStartTraining}
              variant="roster"
              trainingMode="student-only"
            />
            {(contact.agonistCourseCompletions ?? 0) > 0 ? (
              <small className="member-agonist-course-message">
                Potenziale totale +{
                  (contact.agonistCourseArenaBonus ?? contact.agonistCourseCompletions ?? 0) +
                  (contact.agonistCourseStyleBonus ?? contact.agonistCourseCompletions ?? 0)
                }
              </small>
            ) : null}
          </>
        );
        if (view === "cards") {
          return (
            <MemberCard
              key={contact.id}
              contact={contact}
              forms={memberForms}
              pathMap={!outlook}
              collaborator={collaborator}
              path={presentation.path}
              status={permanence.label}
              permanence={permanence}
              preparation={preparation}
              hiddenStatsHint={getHiddenStatsHint(sortContext.statsTier)}
              portrait={portrait}
              favoriteButton={favoriteButton}
              cancelButton={cancelButton}
              training={training}
            />
          );
        }
        return (
          <div
            className={`people-row member-row ${getRarityClassName(contact.rarity, Boolean(contact.secretLegendaryId))}`}
            key={contact.id}
          >
            <div className="member-name" data-label="Nome">
              {favoriteButton}
              {portrait}
              <span className="member-identity">
                <PersonName
                  displayName={`${contact.firstName} ${contact.lastName}`}
                  rarity={contact.rarity}
                  secretLegendary={Boolean(contact.secretLegendaryId)}
                />
                <span className={`member-email rarity-address ${getRarityClassName(contact.rarity, Boolean(contact.secretLegendaryId))}`}>
                  {withBreakAfterAt(contact.email)}
                </span>
              </span>
            </div>
            <span className="member-rarity-cell" data-label="Rarità">
              <strong
                className={`member-rarity rarity-name ${getRarityClassName(contact.rarity, Boolean(contact.secretLegendaryId))}`}
              >
                {getPresentedRarityLabel(
                  contact.rarity,
                  Boolean(contact.secretLegendaryId),
                )}
              </strong>
            </span>
            <div className="member-path" data-label="Percorso">
              {/* Onde: la mappa basta, il nome resta nel tooltip e nel filtro (06/10). */}
              {outlook ? <strong>{presentation.path}</strong> : null}
              {outlook ? (
                <FormLogoStrip
                  forms={memberForms}
                  instructorForms={collaborator?.instructorForms}
                  technicianForms={collaborator?.technicianForms}
                  eLearningForms={collaborator?.eLearningInstructorForms}
                />
              ) : (
                <FormPathMap
                  forms={memberForms}
                  instructorForms={collaborator?.instructorForms}
                  technicianForms={collaborator?.technicianForms}
                  eLearningForms={collaborator?.eLearningInstructorForms}
                />
              )}
            </div>
            <span className="member-stat" data-label="Arena">
              {preparation ? (
                <OfficialStatValue value={preparation.arena} />
              ) : (
                <span className="member-stat-locked" title={getHiddenStatsHint(sortContext.statsTier)}>???</span>
              )}
            </span>
            <span className="member-stat" data-label="Stile">
              {preparation ? (
                <OfficialStatValue value={preparation.style} />
              ) : (
                <span className="member-stat-locked" title={getHiddenStatsHint(sortContext.statsTier)}>???</span>
              )}
            </span>
            <span className="member-status" data-label="Umore">
              {/* Every row here is an active member: only other states are worth a word. */}
              {contact.status === "enrolled" ? null : <span>{CONTACT_STATUS_LABELS[contact.status]}</span>}
              <MemberPermanenceLabel permanence={permanence} />
            </span>
            <div className="member-training-cell" data-label="Prossimo passo">
              {training}
            </div>
            {cancelButton}
          </div>
        );
      })}
      </div>
      {filteredMembers.length === 0 ? (
        <div className="member-filter-empty">Nessun iscritto corrisponde ai filtri.</div>
      ) : null}
      {pageCount > 1 ? (
        <nav className="list-pagination" aria-label="Pagine iscritti">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setRequestedPage((current) => Math.max(0, current - 1))}
          >
            Precedente
          </button>
          <span>
            Pagina {page + 1} di {pageCount}
          </span>
          <button
            type="button"
            disabled={page === pageCount - 1}
            onClick={() => setRequestedPage((current) => Math.min(pageCount - 1, current + 1))}
          >
            Successiva
          </button>
        </nav>
      ) : null}
      {cancellationTarget ? (
        <EnrollmentCancellationDialog
          contact={cancellationTarget}
          onClose={closeCancellationDialog}
          onConfirm={confirmCancellation}
        />
      ) : null}
    </section>
  );
}
