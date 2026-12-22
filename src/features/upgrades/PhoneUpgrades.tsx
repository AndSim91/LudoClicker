import { useEffect, useState, type ReactNode } from "react";
import {
  BookOpen, Check, ChevronDown, ChevronsUp, CircleHelp, ClipboardList, Feather, Gauge,
  Gift, GraduationCap, Handshake, Keyboard, LockKeyhole, Mail, Music, Network, Sparkles,
  Award, CalendarDays, Eye, FileCheck, PackageOpen, Presentation, QrCode, ShieldCheck,
  ShoppingBag, SpellCheck, Swords, UsersRound, Wrench, type LucideIcon,
} from "lucide-react";
import { KeywordText } from "../../components/common/KeywordText";
import {
  UPGRADE_CATEGORIES, UPGRADE_DEFINITIONS, getUpgradeCategoryPoints, getUpgradeCost,
  isPermanentUpgrade, type UpgradeCategory, type UpgradeDefinition,
} from "../../content/upgrades";
import type { GameState, UpgradeId } from "../../game/types";
import { formatCurrency, formatStat } from "../../shared/formatters";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { PhoneBranchPanel } from "./PhoneBranchPanel";
import { phoneUpgradePreview } from "./phoneUpgradePreview";
import {
  getCategoryTitle, getUpgradeLockReason, getUpgradeStatus,
  isUpgradeCategoryVisible, isUpgradeHidden, isUpgradeVisible, networkSchoolLabel,
} from "./upgradeStatus";
import { useUpgradeSpark } from "./useUpgradeSpark";

const branches: Record<UpgradeCategory, LucideIcon> = {
  speed: Keyboard, writing: Feather, charisma: UsersRound, welcome: Handshake,
  organization: ClipboardList, instructors: GraduationCap, equipment: Wrench,
  gadget: Gift, network: Network, secrets: Sparkles, social: Mail,
};
const icons: Partial<Record<UpgradeId, LucideIcon>> = {
  "writing-rhythm": Gauge, "quick-phrases": ChevronsUp, "stock-phrases": Sparkles,
  "automatic-signature": Feather, "spell-check": SpellCheck, "professional-email": Mail,
  "prepared-presentation": Presentation, "qr-cards": QrCode, "official-supplier": Swords,
  "pre-event-check": ShieldCheck, "gadget-showcase": ShoppingBag, "gadget-design-tools": PackageOpen,
  "talent-eye": Eye, "shared-calendar": CalendarDays, "collaborator-shifts": GraduationCap,
  "operational-priorities": Award,
  "standard-procedures": FileCheck, "e-learning": BookOpen, jukebox: Music,
};

interface Actions {
  state: GameState;
  onSelect: (id: UpgradeId, anchor: HTMLButtonElement) => void;
  onBuy: (id: UpgradeId) => void;
}

function price(state: GameState, item: UpgradeDefinition) {
  return getUpgradeCost(item, state.upgrades[item.id], state.upgrades);
}

function missingFunds(amount: number) {
  return Number.isInteger(amount) ? `${formatStat(amount)} €` : formatCurrency(amount);
}

function Benefit({ text }: { text: string }) {
  // Keep the before/after values together when the label needs a line of its own.
  const [label, value, extra] = text.split(" · ");
  if (!value || extra || !/^[+−×\d]/.test(value)) return <KeywordText text={text} />;
  return <><KeywordText text={label} /> <span className="phone-upgrade-gain"><KeywordText text={value} /></span></>;
}

function UpgradeRow({ item, state, onBuy, onSelect }: Actions & { item: UpgradeDefinition }) {
  const level = state.upgrades[item.id];
  const status = getUpgradeStatus(state, item);
  const spark = useUpgradeSpark(level, status);
  const mystery = !isUpgradeVisible(state, item);
  const cost = price(state, item);
  const missing = cost - state.school.euros;
  const available = status === "available";
  const SymbolIcon = mystery ? CircleHelp : icons[item.id] ?? branches[item.category];
  const benefit = mystery ? "Mostra indizio" : status === "locked" ? getUpgradeLockReason(state, item)
    : phoneUpgradePreview(state, item);
  const details = (button: HTMLButtonElement) => onSelect(item.id, button);
  return (
    <div className={`phone-upgrade-row${spark.className}`} data-branch={item.category} data-status={status}>
      <button type="button" className="phone-upgrade-info" onClick={e => details(e.currentTarget)}
        aria-label={mystery ? "Percorso segreto · Indizio" : `${item.title} · Dettagli · livello ${level} di ${item.maxLevel} · ${benefit}`}>
        <span key={spark.id} className="phone-upgrade-icon" style={spark.style} aria-hidden="true">
          <SymbolIcon />
          {!mystery && <svg className="phone-upgrade-ring" viewBox="0 0 44 44">
            <circle cx="22" cy="22" r="20" />
            <circle cx="22" cy="22" r="20" pathLength="1" strokeDasharray={`${level / item.maxLevel} 1`} />
          </svg>}
        </span>
        <span className="phone-upgrade-copy">
          <strong>{mystery ? "???" : item.title}{" "}
            {!mystery && <small>{level}/{item.maxLevel}{isPermanentUpgrade(item.id) && " · Fisso"}</small>}
          </strong>
          <span><Benefit text={benefit ?? ""} /></span>
        </span>
      </button>
      {available ? (
        <button type="button" className="phone-upgrade-price" disabled={missing > 0}
          aria-label={`Compra ${item.title} per ${formatStat(cost)} €${missing > 0 ? `, mancano ${missingFunds(missing)}` : ""}`}
          onClick={() => onBuy(item.id)}>
          {formatStat(cost)} €
          {missing > 0 && <small>Mancano<br />{missingFunds(missing)}</small>}
        </button>
      ) : <span className="phone-upgrade-mark">{status === "completed" ? <Check /> : <LockKeyhole />}</span>}
    </div>
  );
}

function UpgradeBranches(props: Actions) {
  const { state } = props;
  const [branch, setBranch] = useState<UpgradeCategory | null>(null);
  usePhoneBack(Boolean(branch), () => setBranch(null));
  return UPGRADE_CATEGORIES.filter(c => isUpgradeCategoryVisible(state, c.id)).map(c => {
    const all = UPGRADE_DEFINITIONS.filter(d => d.category === c.id && !d.hidden);
    const items = all.filter(d => !isUpgradeHidden(state, d));
    const open = items.filter(d => getUpgradeStatus(state, d) === "available");
    const count = open.filter(d => price(state, d) <= state.school.euros).length;
    const minCost = Math.min(...open.map(item => price(state, item)));
    const nearest = !count && open.filter(item => price(state, item) === minCost).map(d => d.title).join(" o ");
    const complete = items.length === all.length && items.every(d => getUpgradeStatus(state, d) === "completed");
    const points = getUpgradeCategoryPoints(state.upgrades, c.id);
    const expanded = branch === c.id;
    const BranchIcon = branches[c.id];
    return (
      <section key={c.id} data-branch={c.id} className="phone-upgrade-group">
        <button type="button" className="phone-branch" aria-expanded={expanded}
          aria-controls={`upgrade-branch-${c.id}`} onClick={() => setBranch(expanded ? null : c.id)}>
          <span className="phone-upgrade-icon"><BranchIcon /></span>
          <span><strong>{c.title}</strong>
            <small>{c.id === "secrets" ? "Indizi" : c.id === "network" ? networkSchoolLabel(state.network.schoolCount)
              : `${points} ${points === 1 ? "punto" : "punti"} nel ramo`}</small>
            {nearest && <small>{nearest}</small>}
          </span>
          {complete ? <b>Completo</b> : open.length > 0 && (
            <span className="phone-branch-cost">
              {count ? <><b>Da {formatStat(minCost)} €</b><small>{count} {count === 1 ? "disponibile" : "disponibili"}</small></>
                : <><small>Mancano</small><strong>{missingFunds(minCost - state.school.euros)}</strong></>}
            </span>
          )}
          <ChevronDown size={18} />
        </button>
        <PhoneBranchPanel id={`upgrade-branch-${c.id}`} open={expanded}>
          <p><KeywordText text={c.description} /></p>
          {items.map(item => <UpgradeRow key={item.id} {...props} item={item} />)}
          {all.length > items.length && <p>Ancora da scoprire nel ramo · {all.length - items.length}</p>}
        </PhoneBranchPanel>
      </section>
    );
  });
}

// Keep each button under the same finger across purchases, including when a new
// node opens earlier in the catalogue. Re-entering the tab refreshes the list.
function AvailableUpgrades({ affordable, ...props }: Actions & {
  affordable: UpgradeDefinition[];
}) {
  const [rows, setRows] = useState(affordable);
  const added = affordable.filter(item => !rows.includes(item));
  if (added.length) setRows([...rows, ...added]);
  return rows.map((item, index) => (
    <div key={item.id}>
      {rows[index - 1]?.category !== item.category && <h3 data-branch={item.category}>{getCategoryTitle(item.category)}</h3>}
      <UpgradeRow {...props} item={item} />
    </div>
  ));
}

function NextUpgrades({ available, ...props }: Actions & { available: UpgradeDefinition[] }) {
  const next = [...available].sort((a, b) => price(props.state, a) - price(props.state, b)).slice(0, 3);
  return <>
    <p className="phone-upgrade-empty">
      {next.length ? "Prossimi acquisti" : "Hai completato tutti i potenziamenti aperti."}
    </p>
    {next.map(item => <UpgradeRow key={item.id} {...props} item={item} />)}
  </>;
}

function PurchaseNotice({ state, available }: { state: GameState; available: UpgradeDefinition[] }) {
  const [last, setLast] = useState({ levels: state.upgrades, available });
  const [message, setMessage] = useState("");
  if (last.levels !== state.upgrades) {
    const bought = UPGRADE_DEFINITIONS.filter(d => state.upgrades[d.id] > last.levels[d.id]);
    const opened = available.filter(item => !last.available.includes(item) && !bought.includes(item));
    setLast({ levels: state.upgrades, available });
    if (bought.length) {
      const first = bought[0];
      const count = bought.reduce((sum, d) => sum + state.upgrades[d.id] - last.levels[d.id], 0);
      const text = count === 1 ? `${first.title} · Livello ${state.upgrades[first.id]}/${first.maxLevel}` : `${count} livelli acquistati`;
      const unlocked = opened.length > 2 ? `${opened.length} nuovi potenziamenti` : opened.map(d => d.title).join(", ");
      setMessage(text + (unlocked ? ` · Sblocchi · ${unlocked}` : ""));
    }
  }
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 2400);
    return () => window.clearTimeout(timer);
  }, [message]);
  return <div className="phone-upgrade-notice" role="status">{message}</div>;
}

type UpgradeTab = "available" | "branches" | "bonuses";

export function PhoneUpgrades({ buyAll, benefits, ...props }: Actions & {
  buyAll: ReactNode;
  benefits: { label: string; value: string }[];
}) {
  const [tab, setTab] = useState<UpgradeTab>("available");
  function switchTab(next: UpgradeTab, button: HTMLButtonElement) {
    if (tab === next) return;
    button.closest(".shop-view")?.scrollTo?.({ top: 0 });
    setTab(next);
  }
  const { state } = props;
  const available = UPGRADE_DEFINITIONS.filter(item => isUpgradeVisible(state, item) && getUpgradeStatus(state, item) === "available");
  const affordable = available.filter(item => price(state, item) <= state.school.euros);
  return <section className="phone-upgrades" aria-label="Piano degli Upgrade">
    <div className="phone-upgrade-tabs">
      <button type="button" aria-pressed={tab === "available"} onClick={e => switchTab("available", e.currentTarget)}>
        Disponibili <b>{affordable.length}</b>
      </button>
      <button type="button" aria-pressed={tab === "branches"} onClick={e => switchTab("branches", e.currentTarget)}>Tutti i rami</button>
      <button type="button" aria-pressed={tab === "bonuses"} onClick={e => switchTab("bonuses", e.currentTarget)}>
        Bonus <b>{benefits.length}</b>
      </button>
    </div>
    <div className="phone-upgrade-content" key={tab}>
      {tab === "bonuses" ? (
        <dl className="phone-upgrade-bonuses" aria-label="Bonus totali">
          {benefits.map(benefit => (
            <div key={benefit.label}><dt>{benefit.label}</dt><dd>{benefit.value}</dd></div>
          ))}
        </dl>
      ) : tab === "branches" ? <UpgradeBranches {...props} />
        : affordable.length ? <AvailableUpgrades {...props} affordable={affordable} />
          : <NextUpgrades {...props} available={available} />}
    </div>
    <div className="phone-upgrade-bulk">
      <PurchaseNotice state={state} available={available} />
      <div className="phone-upgrade-funds">Fondi <strong>{formatCurrency(state.school.euros)}</strong></div>
      {tab !== "bonuses" && buyAll}
    </div>
  </section>;
}
