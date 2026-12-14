import { CTHULHU } from "../../game/cthulhu";

export const TEAM_COLORS = ["#6ad5ff", "#ffae6d", "#8effd6", "#f5cf72", "#d9b3ff", "#63ceff"];

const scoreFormat = new Intl.NumberFormat("it-IT", { useGrouping: true, maximumFractionDigits: 2 });

export function formatBattleScore(value: number) {
  return scoreFormat.format(value);
}

// La soglia cade dentro una fascia, lontano dagli estremi. La posizione è
// volutamente approssimativa e non rappresenta una probabilità di vittoria.
const OMENS = [
  "Un sussurro lontano", "Un'eco debole", "Un'eco debole",
  "Un fremito", "Le acque si agitano", "Le acque si agitano",
  "La marea sale", "La marea sale", "L’abisso trema", "L’abisso trema",
];

export function getOmen(total: number) {
  const strength = (Math.max(0, total) / CTHULHU.score) ** 2;
  const band = Math.min(OMENS.length - 1, Math.floor(OMENS.length * strength / (strength + .8)));
  return { label: OMENS[band], position: 5 + band * 10 };
}
