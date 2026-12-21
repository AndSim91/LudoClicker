export const HILT_GROUPS = ["Ispirate a Polaris EVO", "Originali LudoClicker"] as const;

export const HILTS = {
  "cobalt-nebula": { name: "Cobalt Nebula", finish: "Zaffiro", group: HILT_GROUPS[0], price: 10_000 },
  "blood-moon": { name: "Blood Moon", finish: "Rubino", group: HILT_GROUPS[0], price: 10_000 },
  "dark-matter": { name: "Dark Matter", finish: "Ossidiana", group: HILT_GROUPS[0], price: 15_000 },
  lanterna: { name: "Lanterna", finish: "Rame", group: HILT_GROUPS[1], price: 25_000 },
  abisso: { name: "Abisso", finish: "Petrolio", group: HILT_GROUPS[1], price: 25_000 },
  meridiana: { name: "Meridiana", finish: "Eclissi", group: HILT_GROUPS[1], price: 25_000 },
} as const;

export type HiltId = keyof typeof HILTS;
export const HILT_IDS = Object.keys(HILTS) as HiltId[];
