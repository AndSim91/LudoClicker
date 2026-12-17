import { phase } from "../../people/sceneMotion";

export const PRIZES = [
  { side: -1, metal: "gold", color: "#ffc035", start: 1.84 },
  { side: 1, metal: "azure", color: "#36c5ff", start: 2.86 },
] as const;
export type Prize = (typeof PRIZES)[number];

export const wave = (a: number, b: number, time: number) => Math.sin(Math.PI * phase(a, b, time));
