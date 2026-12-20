import { useEffect, useState, type ReactNode } from "react";
import {
  BookOpen, Check, ChevronDown, ChevronsUp, CircleHelp, ClipboardList, Feather, Gauge,
  Gift, GraduationCap, Handshake, Keyboard, LockKeyhole, Mail, Music, Network, Sparkles,
  SpellCheck, UsersRound, Wrench, type LucideIcon,
} from "lucide-react";
import { KeywordText } from "../../components/common/KeywordText";
import {
  UPGRADE_CATEGORIES, UPGRADE_DEFINITIONS, getUpgradeCategoryPoints, getUpgradeCost,
  isPermanentUpgrade, type UpgradeCategory, type UpgradeDefinition,
} from "../../content/upgrades";
import type { GameState, UpgradeId } from "../../game/types";
import { formatCurrency, formatStat } from "../../shared/formatters";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { phoneUpgradePreview } from "./phoneUpgradePreview";
import {
  getCategoryTitle, getUpgradeLockReason, getUpgradeStatus,
  isUpgradeCategoryVisible, isUpgradeHidden, isUpgradeVisible,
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
  "shared-calendar": BookOpen, jukebox: Music,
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
    <div className={`phone-upgrade-row${spark.className}`} data-branch={item.category}>
      <button type="button" className="phone-upgrade-info" onClick={e => details(e.currentTarget)}
        aria-label={mystery ? "Percorso segreto · Indizio" : `${item.title} · Dettagli · livello ${level} di ${item.maxLevel} · ${benefit}`}>
        <span key={spark.id} className="phone-upgrade-icon" style={spark.style}><SymbolIcon /></span>
        <span>
          <strong>{mystery ? "???" : item.title}{" "}
            {!mystery && <small>{level}/{item.maxLevel}{isPermanentUpgrade(item.id) && " · Fisso"}</small>}
          </strong>
          <span><KeywordText text={benefit ?? ""} /></span>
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
    const nearest = open.filter(item => price(state, item) === minCost);
    const points = getUpgradeCategoryPoints(state.upgrades, c.id);
    const expanded = branch === c.id;
    const BranchIcon = branches[c.id];
    return (
      <section key={c.id} data-branch={c.id} className="phone-upgrade-group">
        <button type="button" className="phone-branch" aria-expanded={expanded}
          onClick={event => {
            const button = event.currentTarget;
            setBranch(expanded ? null : c.id);
            if (!expanded) requestAnimationFrame(() => button.scrollIntoView({ block: "start" }));
          }}>
          <span className="phone-upgrade-icon"><BranchIcon /></span>
          <span><strong>{c.title}</strong>
            <small>{c.id === "secrets" ? "Indizi" : c.id === "network" ? "Scuole fondate · " + state.network.schoolCount
              : `${points} ${points === 1 ? "punto" : "punti"} nel ramo`}</small>
            {!count && nearest.length > 0 &&
              <small>Mancano {missingFunds(minCost - state.school.euros)} per {nearest.map(d => d.title).join(" o ")}</small>}
          </span>
          {count > 0 && <b>{count} ora</b>}
          {items.length === all.length && items.every(d => getUpgradeStatus(state, d) === "completed") && <b>Completo</b>}
          <ChevronDown size={18} />
        </button>
        {expanded && <>
          <p><KeywordText text={c.description} /></p>
          {items.map(item => <UpgradeRow key={item.id} {...props} item={item} />)}
          {all.length > items.length && <p>Ancora da scoprire nel ramo · {all.length - items.length}</p>}
        </>}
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
      {rows[index - 1]?.category !== item.category && <h3>{getCategoryTitle(item.category)}</h3>}
      <UpgradeRow {...props} item={item} />
    </div>
  ));
}

function NextUpgrades({ available, ...props }: Actions & { available: UpgradeDefinition[] }) {
  const next = [...available].sort((a, b) => price(props.state, a) - price(props.state, b)).slice(0, 3);
  return <>
    <p className="phone-upgrade-empty">
      {next.length ? "I prossimi acquisti più vicini" : "Hai completato tutti i potenziamenti aperti."}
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

export function PhoneUpgrades({ buyAll, benefits, ...props }: Actions & { buyAll: ReactNode; benefits: ReactNode }) {
  const [showAll, setShowAll] = useState(false);
  const { state } = props;
  const available = UPGRADE_DEFINITIONS.filter(item => isUpgradeVisible(state, item) && getUpgradeStatus(state, item) === "available");
  const affordable = available.filter(item => price(state, item) <= state.school.euros);
  return <section className="phone-upgrades" aria-label="Piano degli Upgrade">
    <div className="phone-upgrade-tabs">
      <button type="button" aria-pressed={!showAll} onClick={() => setShowAll(false)}>
        Disponibili ora <b>{affordable.length}</b>
      </button>
      <button type="button" aria-pressed={showAll} onClick={() => setShowAll(true)}>Tutti i rami</button>
    </div>
    <div className="phone-upgrade-tools">{benefits}</div>
    {showAll ? <UpgradeBranches {...props} />
      : affordable.length ? <AvailableUpgrades {...props} affordable={affordable} />
        : <NextUpgrades {...props} available={available} />}
    <div className="phone-upgrade-bulk">{buyAll}</div>
    <PurchaseNotice state={state} available={available} />
  </section>;
}
