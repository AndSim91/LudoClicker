import type { ReptileTeam } from "../../game/types";

const orderLogos: Partial<Record<NonNullable<ReptileTeam["schoolId"]>, string>> = {
  "alpha-ordine-della-cripta": "cripta",
  "alpha-ordine-degli-elementi": "elementi",
  "alpha-ordine-della-spirale": "spirale",
  "alpha-ordine-di-minerva": "minerva",
  "alpha-ordine-dell-equilibrio": "equilibrio",
  "alpha-ordine-del-vento": "vento",
  "alpha-ordine-delle-mura": "mura",
  "alpha-ordine-di-prometeo": "prometeo",
};

/** Per gli ospiti senza stemma (e i vecchi risultati senza schoolId) usiamo le iniziali. */
export function ReptileBanner({ team }: { team: ReptileTeam }) {
  const logo = team.home ? "onde" : team.schoolId && orderLogos[team.schoolId];
  const name = team.schoolName.replace(/^(LudoSport|Ordine de\w+|Ordine di)\s+/i, "");
  const words = name.trim().split(/\s+/);
  const initials = words.length > 1 ? words[0][0] + words.at(-1)![0] : name.slice(0, 2);
  return (
    <span className="reptile-banner" aria-hidden="true">
      {logo ? <img src={`/assets/orders/${logo}.webp`} alt="" /> : initials.toUpperCase()}
    </span>
  );
}
