import type { Point } from "../athleteShape";

export type ShopPart = Element | null | undefined;
export type FindPart = (id: string) => ShopPart;
export const r2 = (n: number) => Math.round(n * 100) / 100;
export const xy = (x: number, y: number) => `translate(${r2(x)} ${r2(y)})`;
export const rot = (a: number, x = 0, y = 0) => `rotate(${r2(a)} ${x} ${y})`;
export const sc = (x: number, y = x) => `scale(${x} ${y})`;
export const clip = (n: number) => Math.max(0, Math.min(1, n));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const blend = (a: Point, b: Point, k: number): Point => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
export function set(n: ShopPart, k: string, v: number | string) {
  if (n && n.getAttribute(k) !== String(v)) n.setAttribute(k, String(v));
}
export const move = (n: ShopPart, tr: string) => set(n, "transform", tr);
export const alpha = (n: ShopPart, u: number) => set(n, "opacity", Math.round(1000 * clip(u)) / 1000);
export const show = (n: ShopPart, s: boolean) => set(n, "display", s ? "inline" : "none");
