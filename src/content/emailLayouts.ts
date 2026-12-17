import { EMAIL_CATALOG } from "./emailCatalog";

// Le immagini fanno parte del sorgente digitato. A parità di contenuto,
// le varianti hanno percorsi della stessa lunghezza per mantenere il costo.
const ONDE = { name: "onde", hero: "lezione-prova.jpg", video: "video-demo.jpg" } as const;
const LAYOUTS = [
  { name: "arena", hero: "duello-genova.jpg", video: "video-sala.jpg" },
  { name: "prova", hero: "prova-eventi.webp", video: "video-demo.jpg" },
  { name: "scuola", hero: "scuola-genova.jpg", video: "video-sala.jpg" },
  ONDE,
] as const;

// La campagna segue il catalogo in ordine. Il modello salvato basta a
// ritrovare la stessa impaginazione in bozza, dopo il caricamento e in Posta.
const layoutsByTemplate = new Map(
  EMAIL_CATALOG.map(({ id }, index) => [id, LAYOUTS[index % LAYOUTS.length]]),
);

export function getEmailLayout(level: number, templateId?: string) {
  if (level < 4 || !templateId) return ONDE;
  return layoutsByTemplate.get(templateId) ?? ONDE;
}
