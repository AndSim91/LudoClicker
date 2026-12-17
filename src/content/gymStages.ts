export const GYM_STAGES = [
  { threshold: 0, name: "Palestra di fortuna" },
  { threshold: 25, name: "La prima arena" },
  { threshold: 50, name: "Sala dell'Ordine" },
  { threshold: 100, name: "Palestra attrezzata" },
  { threshold: 250, name: "Arena tecnica" },
  { threshold: 500, name: "Palestra accademica" },
  { threshold: 1_000, name: "Sala delle Forme" },
  { threshold: 2_000, name: "Arena delle Onde" },
  { threshold: 3_000, name: "Palazzetto dello Sport" },
  { threshold: 5_000, name: "Palasport Nazionale" },
  { threshold: 10_000, name: "Tempio delle Onde" },
] as const;

const CHAMPIONSHIP = GYM_STAGES.findIndex((stage) => stage.threshold === 2_000);

/** Athletes on the mat: one, a pair with the rack, three pairs with group training, four at the championship. */
export const getGymFighterCount = (activeMembers: number) =>
  activeMembers >= GYM_STAGES[CHAMPIONSHIP].threshold ? 8
    : activeMembers >= GYM_STAGES[3].threshold ? 6
      : activeMembers >= GYM_STAGES[1].threshold ? 2
        : activeMembers >= 1 ? 1 : 0;

export function getGymStageIndex(activeMembers: number): number {
  let index = 0;
  GYM_STAGES.forEach((stage, stageIndex) => {
    if (activeMembers >= stage.threshold) index = stageIndex;
  });
  return index;
}

export type GymRarity = "common" | "rare" | "ultra-rare" | "legendary" | "secret-legendary";
export type GymRarityCounts = Partial<Record<GymRarity, number>>;

// Palette della rastrelliera e delle lezioni. In palestra il colore della
// lama impugnata è deciso da trainingBlade in base al profilo dell'iscritto.
export const GYM_SABER_COLORS: Record<GymRarity, string> = {
  common: "#6fb6ff",
  rare: "#6bf0b0",
  "ultra-rare": "#d4aeff",
  legendary: "#ffd166",
  "secret-legendary": "#ff6b6b",
};

// Si riserva un posto per rarità, partendo dalle più rare. I posti rimasti
// seguono le proporzioni degli iscritti con il metodo dei maggiori resti.
const RAREST_FIRST: GymRarity[] = ["secret-legendary", "legendary", "ultra-rare", "rare"];

export function getGymSaberRarities(counts: GymRarityCounts, slots: number): GymRarity[] {
  const remaining: Record<GymRarity, number> = {
    common: counts.common ?? 0,
    rare: counts.rare ?? 0,
    "ultra-rare": counts["ultra-rare"] ?? 0,
    legendary: counts.legendary ?? 0,
    "secret-legendary": counts["secret-legendary"] ?? 0,
  };
  const picked: GymRarity[] = [];
  for (const rarity of RAREST_FIRST) {
    if (picked.length < slots && remaining[rarity] > 0) {
      picked.push(rarity);
      remaining[rarity] -= 1;
    }
  }

  const free = slots - picked.length;
  const total = Object.values(remaining).reduce((sum, count) => sum + count, 0);
  if (free <= 0) return picked;
  if (total === 0) return [...picked, ...Array<GymRarity>(free).fill("common")];

  const shares = (Object.keys(remaining) as GymRarity[]).map((rarity) => {
    const exact = (remaining[rarity] / total) * free;
    return { rarity, whole: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let left = free - shares.reduce((sum, share) => sum + share.whole, 0);
  for (const share of [...shares].sort((a, b) => b.rest - a.rest)) {
    if (left === 0) break;
    share.whole += 1;
    left -= 1;
  }
  const proportional = shares.flatMap((share) => Array<GymRarity>(share.whole).fill(share.rarity));
  // La coppia centrale ha la precedenza sugli altri posti del proprio grado.
  proportional.sort((a, b) => Number(a === "common") - Number(b === "common"));
  return [...picked, ...proportional];
}
