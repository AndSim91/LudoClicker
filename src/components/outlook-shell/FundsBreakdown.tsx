import {
  BadgePercent, Banknote, Bot, CalendarDays, ChartPie, CircleEllipsis, GraduationCap,
  HandCoins, Landmark, Megaphone, Music2, Network, Package, ReceiptText, RotateCcw,
  ScrollText, Shirt, Swords, Target, TrendingUp, Trophy, UserPlus, Users,
  Wrench, Zap, type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";

import { FUND_CATEGORIES, type FundCategory, type FundsMonth } from "../../game/fundsReport";
import { FundsAmount } from "./FundsAmount";

// Keep the same colour and symbol when the ranking or the period changes.
const categories: Record<FundCategory, [LucideIcon, string]> = {
  course: [GraduationCap, "#48c9c4"],
  upgrade: [TrendingUp, "#f7b755"],
  swords: [Swords, "#80adff"],
  repair: [Wrench, "#f38f96"],
  events: [CalendarDays, "#bd99ef"],
  gadgets: [Package, "#8ad482"],
  appearance: [Shirt, "#e789cd"],
  music: [Music2, "#7ed3f0"],
  debt: [Landmark, "#fc9771"],
  unexpected: [Zap, "#e0d16a"],
  challenges: [Target, "#a9aff7"],
  fees: [Users, "#48c9c4"],
  trials: [UserPlus, "#bd99ef"],
  network: [Network, "#80adff"],
  social: [Megaphone, "#e789cd"],
  sponsors: [HandCoins, "#f7b755"],
  deposit: [BadgePercent, "#fc9771"],
  prizes: [Trophy, "#e0d16a"],
  missions: [ScrollText, "#7ed3f0"],
  advance: [Banknote, "#a9aff7"],
  refunds: [RotateCcw, "#f38f96"],
  admin: [ReceiptText, "#80b9b1"],
  other: [CircleEllipsis, "#a6afc0"],
};

const percent = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1 });
function shareLabel(share: number) {
  if (share < 0.0005) return "<0,1%";
  if (share >= 0.9995 && share < 1) return ">99,9%";
  return percent.format(share * 100) + "%";
}

export function FundsBreakdown({ direction, summary, total }: {
  direction: "expenses" | "income";
  summary: FundsMonth;
  total: number;
}) {
  const spending = direction === "expenses";
  const rows = (Object.keys(summary[direction]) as FundCategory[])
    .map(key => {
      const [Icon, color] = categories[key];
      const amount = summary[direction][key] ?? 0;
      return { key, name: FUND_CATEGORIES[key], Icon, color, amount, share: amount / total };
    })
    .filter(row => row.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const top = rows[0];
  if (!top) {
    return (
      <div className="funds-empty">
        <ChartPie size={36} aria-hidden="true" />
        <p>{spending ? "Nessuna spesa" : "Nessuna entrata"} in questo periodo.</p>
      </div>
    );
  }
  let offset = 0;
  const segments: string[] = [];
  for (const { color, share } of rows) {
    const start = offset;
    offset += share * 100;
    segments.push(`${color} ${start}% ${offset}%`);
  }

  return (
    <div className="funds-breakdown">
      <div className="funds-leader">
        <div className="funds-chart" aria-hidden="true"
          style={{ background: `conic-gradient(${segments.join(",")})`, "--category": top.color } as CSSProperties}>
          <div><top.Icon size={24} /><strong>{shareLabel(top.share)}</strong></div>
        </div>
        <div className="funds-highlight">
          <span>{spending ? "Spesa principale" : "Entrata principale"}</span>
          <strong className="game-title">{top.name}</strong>
          <b><FundsAmount amount={top.amount} compactAt={1e12} /></b>
        </div>
      </div>
      <ol aria-label={spending ? "Uscite per categoria" : "Entrate per categoria"} tabIndex={0}>
        {rows.map(({ key, name, Icon, amount, color, share }) => (
          <li key={key} style={{ "--category": color } as CSSProperties}>
            <Icon size={18} aria-hidden="true" />
            <strong>{name}</strong>
            <span>{shareLabel(share)}</span>
            <b><FundsAmount amount={amount} /></b>
            <div className="funds-track" aria-hidden="true"><div style={{ width: `${share * 100}%` }} /></div>
          </li>
        ))}
      </ol>
      {spending && summary.automaticExpenses > 0 && (
        <div className="funds-automatic">
          <Bot size={17} aria-hidden="true" />
          <span>Spese automatiche incluse</span><strong><FundsAmount amount={summary.automaticExpenses} /></strong>
        </div>
      )}
    </div>
  );
}
