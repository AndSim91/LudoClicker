import { MAX_SEAL_FACTOR, SEAL_SIZE } from "../game/cthulhuRitual";
import { CTHULHU, fightCthulhu, getChallengers, scoreTeam, type Challenger } from "../game/cthulhu";
import { getSpendableEuros } from "../game/debt";
import { FINALE_REQUIRED_SECRET_LEGENDARIES, getFinaleRequirements } from "../game/finale";
import type { GameState } from "../game/types";

const { teamSize } = CTHULHU;
// Potenziale massimo con tutti i tocchi riusciti.
const score = CTHULHU.score / MAX_SEAL_FACTOR;
const total = (a: Challenger) => a.arena + a.style;

const superaPotenza = (team: Challenger[]) => {
  const { arena, style } = scoreTeam(team);
  return arena > score && style > score;
};

/** I migliori sei di due classifiche separate potrebbero essere dodici persone. */
export function squadraPronta(athletes: Challenger[]): Challenger[] | undefined {
  if (athletes.length < teamSize) return;
  const ranked = [...athletes].sort((a, b) => total(b) - total(a) || a.arena - b.arena);
  const top = ranked.slice(0, teamSize);
  if (superaPotenza(top)) return top;
  if (top.reduce((sum, a) => sum + total(a), 0) <= 2 * score) return;
  // Limite per ciascuna disciplina tra gli atleti ancora disponibili. Scarta
  // anche le rose fortissime in un solo fronte senza provare tutte le sestine.
  const arenaMax = new Float64Array(ranked.length + 1);
  const stileMax = new Float64Array(ranked.length + 1);
  for (let i = ranked.length - 1; i >= 0; i--) {
    arenaMax[i] = Math.max(arenaMax[i + 1], ranked[i].arena);
    stileMax[i] = Math.max(stileMax[i + 1], ranked[i].style);
  }
  const team: Challenger[] = [];

  // In ordine di somma decrescente, appena la miglior somma residua non basta,
  // nessuna delle combinazioni successive può superare entrambe le soglie.
  function cerca(start: number, arena: number, stile: number): boolean {
    const posti = teamSize - team.length;
    if (!posti) return superaPotenza(team);
    for (let i = start; i <= ranked.length - posti; i++) {
      if (arena + posti * arenaMax[i] <= score || stile + posti * stileMax[i] <= score) break;
      if (i > start && ranked[i].arena === ranked[i - 1].arena && ranked[i].style === ranked[i - 1].style) continue;
      let limite = arena + stile;
      for (let j = i; j < i + posti; j++) limite += total(ranked[j]);
      if (limite <= 2 * score) break;
      team.push(ranked[i]);
      if (cerca(i + 1, arena + ranked[i].arena, stile + ranked[i].style)) return true;
      team.pop();
    }
    return false;
  }

  return cerca(0, 0, 0) ? team : undefined;
}

/** Prove indipendenti dalla partita: la sequenza casuale del giocatore resta intatta. */
function provaFinali(team: Challenger[], seed: number) {
  const prove = 64;
  const timings = Array(SEAL_SIZE).fill("good");
  let vittorie = 0;
  for (let i = 0; i < prove; i++) {
    const { result, nextSeed } = fightCthulhu(team, seed, timings);
    if (result.won) vittorie++;
    seed = nextSeed;
  }
  return { prove, vittorie };
}

export function misuraCthulhu(state: GameState) {
  const athletes = getChallengers(state);
  const squadra = squadraPronta(athletes);
  const sei = squadra ?? athletes.sort((a, b) => total(b) - total(a)).slice(0, teamSize);
  const { arena, style } = scoreTeam(sei);
  const requisiti = getFinaleRequirements(state);
  return {
    mese: state.school.currentMonth, candidati: athletes.length,
    segreti: requisiti.secretLegendaries, sbloccato: requisiti.unlocked,
    segretiCompleti: requisiti.secretLegendaries === FINALE_REQUIRED_SECRET_LEGENDARIES,
    fondi: getSpendableEuros(state) >= CTHULHU.cost,
    arena, stile: style, pronta: !!squadra,
    ...(squadra ? provaFinali(squadra, state.randomSeed) : {}),
  };
}
