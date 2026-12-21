import type { GymBox } from "../gymBox";
import type { GymLayout } from "../gymHall";

export interface GymWindow extends GymBox {
  kind: "room" | "arch" | "roof" | "dome";
  label: string;
}

export const ARCH_CENTRES = [50, 154, 258, 382, 486, 590];
export const ARCH_HEIGHT = .6;
export const DOME: GymWindow = { kind: "dome", label: "Cupola", x: -229, y: -147.5, w: 1098, h: 91 };

export function skylight(full: boolean): GymWindow {
  return full
    ? { kind: "roof", label: "Vetrata panoramica", x: -79, y: -104, w: 798, h: 69 }
    : { kind: "roof", label: "Lucernario", x: 82, y: -75, w: 476, h: 43 };
}

// Stesse unità di GymLayer, anche quando il telefono mostra solo una parte della sala.
export function gymWindows({ venue, threshold }: GymLayout): GymWindow[] {
  if (venue === "hall") return [threshold >= 10_000 ? DOME : skylight(threshold >= 5_000)];
  if (venue === "room") return [{ kind: "room", label: "Finestra", x: 596, y: 22, w: 102, h: 67 }];
  const scale = threshold >= 2_000 ? ARCH_HEIGHT : 1;
  return ARCH_CENTRES.map((cx, i) => ({
    kind: "arch", label: `Vetrata ${i + 1}`, x: cx - 37, y: 12 * scale, w: 74, h: 91 * scale,
  }));
}

// Sagoma locale e montanti. I traversi proseguono fuori dal vetro durante il passaggio.
export function glazing({ kind, w, h }: GymWindow) {
  if (kind === "arch") return {
    path: "M0 91V37A37 37 0 0 1 74 37V91Z",
    bars: "M-90 37H180M-90 64H180M37 -90V200M19 37V200M55 37V200M-50 -50L37 37L124 -50",
    thickness: 2, height: 91,
  };
  if (kind === "room") return {
    path: "M0 0H102V67H0Z", bars: "M51 -90V162M-115 31.5H217", thickness: 5, height: h,
  };
  if (kind === "dome") return {
    path: `M0 ${h/2}a${w/2} ${h/2} 0 1 0 ${w} 0a${w/2} ${h/2} 0 1 0 ${-w} 0Z`,
    bars: "", thickness: 0, height: h,
  };
  const full = w > 500;
  const inset = full ? .057 : .083;
  const count = full ? 9 : 5;
  const bars = Array.from({ length: count - 1 }, (_, i) => {
    const top = w * (i + 1) / count;
    const bottom = w * inset + top * (1 - 2 * inset);
    return `M${top} 0L${2 * bottom - top} ${2 * h}`;
  }).join("");
  return {
    path: `M0 ${h*.14}Q${w/2} ${-h*.14} ${w} ${h*.14}L${w*(1-inset)} ${h}H${w*inset}Z`,
    bars, thickness: full ? 7 : 10, height: h,
  };
}
