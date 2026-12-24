import { HARBOR } from "../../harbor/harborGeometry";
import type { GymViewport } from "./gymCamera";

export const phoneTravel = { enter: 1100, leave: 740 };

// Sul telefono si sposta solo la fotografia già usata dalle finestre.
// Il porto animato compare a dimensioni reali, senza ingrandire i tracciati.
export function phoneLookout(
  gym: HTMLElement, pan: HTMLElement, zoom: HTMLElement, { width, height, pane }: GymViewport,
) {
  const view = pan.parentElement!;
  const still = zoom.querySelector<HTMLElement>(".gym-harbor-still")!;
  const city = zoom.querySelector<HTMLElement>(".gym-harbor-city")!;
  const end = width * HARBOR.height / HARBOR.width;
  const scale = Math.min(.55, pane.w / width, pane.h / end);
  const w = width * scale;
  const h = end * scale;
  // Il comando «Guarda Genova» può indicare una finestra fuori dallo schermo.
  const x = Math.max(0, Math.min(width - w, pane.x + (pane.w - w) / 2));
  const y = Math.max(0, Math.min(height - h, pane.y + (pane.h - h) / 2));
  const timing = { duration: phoneTravel.enter, fill: "both" } as const;
  const move = { ...timing, easing: "cubic-bezier(.36, 0, .18, 1)" };
  zoom.dataset.moving = "phone";

  const animations = [
    still.animate([
      { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 0 },
      { opacity: 1, offset: .24 },
      { transform: "translate(0px, 0px) scale(1)", opacity: 1, offset: .9 },
      { transform: "translate(0px, 0px) scale(1)", opacity: 1 },
    ], move),
    pan.animate([{ opacity: 1 }, { opacity: 0, offset: .55 }, { opacity: 0 }], timing),
    city.animate([
      { opacity: 0, visibility: "hidden" },
      { opacity: 0, visibility: "hidden", offset: .72 },
      { opacity: 1, visibility: "visible" },
    ], timing),
  ];

  // In verticale la palestra è già in 16:9. Evita di creare livelli per la
  // pagina e i collaboratori anche se il browser arrotonda una frazione di pixel.
  if (Math.abs(height - end) < .5) return animations;

  // In orizzontale o a palestra ingrandita riserva una sola volta lo spazio
  // massimo. Scorre solo il bordo inferiore, con i contenuti che lo seguono.
  const slot = Math.max(height, end);
  view.style.minHeight = `${slot}px`;
  const shift = (factor: number) => {
    const from = { translate: `0 ${factor * (slot - height)}px` };
    const to = { translate: `0 ${factor * (slot - end)}px` };
    return end > height ? [from, { ...from, offset: .28 }, to] : [from, to];
  };
  animations.push(view.animate(shift(-1), move), pan.animate(shift(1), move), zoom.animate(shift(1), move));
  const dialog = zoom.closest("dialog");
  if (dialog) {
    animations.push(dialog.animate(shift(.5), move));
  } else {
    for (let next = gym.nextElementSibling; next; next = next.nextElementSibling) {
      animations.push(next.animate(shift(-1), move));
    }
  }
  return animations;
}
