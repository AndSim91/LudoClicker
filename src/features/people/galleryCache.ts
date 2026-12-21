import { cacheStaticSvg } from "./staticSvgCache";

// Il muro condiviso con la lezione resta visibile anche a palestra fuori campo.
// SpectatorLibrary sostituisce l'immagine in #gym-audience al cambio dei profili.
export function watchGallery(group: SVGGElement | null) {
  const walls = group?.ownerSVGElement;
  if (!walls) return;
  const audience = walls.querySelector("#gym-audience");
  const stands = walls.querySelector("#gym-stands");
  const railing = walls.querySelector("#gym-railing");
  if (!audience || !stands || !railing) return;
  return cacheStaticSvg(group, {
    definitions: [audience, stands, railing],
    // getBBox includerebbe anche i posti tagliati dalle finestre di ogni fila.
    bounds: { x: -410, y: -20, width: 1460, height: 160 },
  });
}
