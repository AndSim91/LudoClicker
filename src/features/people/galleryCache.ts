import { cacheStaticSvg } from "./staticSvgCache";

// Il PNG vive quanto la tribuna, anche quando React ne sospende gli effetti.
// Non tratteniamo la pagina né condividiamo immagini tra partite.
const galleries = new WeakMap<SVGGElement, { last?: { svg: string; png: Blob } }>();

// Il muro condiviso con la lezione resta visibile anche a palestra fuori campo.
// SpectatorLibrary sostituisce solo le file modificate al cambio dei profili.
export function watchGallery(group: SVGGElement | null) {
  const walls = group?.ownerSVGElement;
  if (!walls) return;
  const quiet = walls.querySelector("#gym-audience-rest");
  const audience = walls.querySelector("#gym-audience");
  const stands = walls.querySelector("#gym-stands");
  const railing = walls.querySelector("#gym-railing");
  if (!quiet || !audience || !stands || !railing) return;
  const gallery = galleries.get(group) ?? {};
  galleries.set(group, gallery);
  return cacheStaticSvg(group, {
    reuse: gallery,
    definitions: [quiet, audience, stands, railing],
    // getBBox includerebbe anche i posti tagliati dalle finestre di ogni fila.
    bounds: { x: -410, y: -20, width: 1460, height: 160 },
  });
}
