import { watchSvgSize } from "./watchSvgSize";

const SVG = "http://www.w3.org/2000/svg";

type Bounds = Pick<DOMRect, "x" | "y" | "width" | "height">;
interface StaticDrawing { definitions: Element[]; bounds: Bounds }

// Allineiamo il ritaglio ai pixel fisici per evitare un secondo filtro sui
// dettagli sottili. getBBox esclude i bordi, quindi lasciamo un margine.
function pixelFrame(group: SVGGElement, bounds: Bounds) {
  const scale = group.getScreenCTM();
  if (!scale || !bounds.width || !bounds.height || scale.b || scale.c || scale.a <= 0 || scale.d <= 0) return;
  const sx = scale.a * devicePixelRatio, sy = scale.d * devicePixelRatio;
  const dx = scale.e * devicePixelRatio, dy = scale.f * devicePixelRatio;
  const left = Math.floor((bounds.x - 4) * sx + dx);
  const top = Math.floor((bounds.y - 4) * sy + dy);
  const width = Math.ceil((bounds.x + bounds.width + 4) * sx + dx) - left;
  const height = Math.ceil((bounds.y + bounds.height + 4) * sy + dy) - top;
  // Con zoom estremi manteniamo i vettori anziché ridurre la risoluzione.
  if (!width || !height || width * height > 16_777_216) return;
  return { x: (left - dx) / sx, y: (top - dy) / sy, w: width / sx, h: height / sy, width, height };
}

type Frame = NonNullable<ReturnType<typeof pixelFrame>>;

function sourceUrl(group: SVGGElement, frame: Frame, definitions?: Element[]) {
  const { x, y, w, h, width, height } = frame;
  const snapshot = document.createElementNS(SVG, "svg");
  snapshot.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
  snapshot.setAttribute("preserveAspectRatio", "none");
  snapshot.setAttribute("width", String(width));
  snapshot.setAttribute("height", String(height));
  if (definitions) {
    const defs = document.createElementNS(SVG, "defs");
    for (const node of definitions) defs.append(node.cloneNode(true));
    snapshot.append(defs);
  }
  snapshot.append(group.cloneNode(true));
  return "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(snapshot));
}

function imageAt({ x, y, w, h }: Frame, url: string) {
  const image = document.createElementNS(SVG, "image");
  image.setAttribute("x", String(x));
  image.setAttribute("y", String(y));
  image.setAttribute("width", String(w));
  image.setAttribute("height", String(h));
  image.setAttribute("preserveAspectRatio", "none");
  image.setAttribute("href", url);
  image.dataset.cached = url.startsWith("blob:") ? "png" : "svg";
  return image;
}

// Cerchiamo le risorse nella singola scena: ufficio e filmato Social
// possono essere montati insieme. Senza tutte le risorse resta l'originale.
export function vectorWithDefs(...ids: string[]) {
  return (group: SVGGElement | null) => {
    const scene = group?.ownerSVGElement;
    if (!scene || !group?.getBBox) return;
    const definitions: Element[] = [];
    for (const id of ids) {
      const def = scene.getElementById(id);
      if (!def) return;
      definitions.push(def);
    }
    return cacheVector(group, definitions);
  };
}

// Solo gruppi statici senza trasformazioni proprie o stili ereditati.
// Il browser riusa il disegno vettoriale anche dopo lo zoom.
export function cacheVector(group: SVGGElement | null, definitions?: Element[], pad = 10) {
  if (!group?.getBBox) return;
  const box = group.getBBox();
  if (!box.width || !box.height) return;
  // getBBox esclude spessore dei tratti e aloni delle luci.
  const x = Math.floor(box.x) - pad, y = Math.floor(box.y) - pad;
  const w = Math.ceil(box.width) + 2 * pad + 1, h = Math.ceil(box.height) + 2 * pad + 1;
  const frame = { x, y, w, h, width: w, height: h };
  const image = imageAt(frame, sourceUrl(group, frame, definitions));
  image.setAttribute("visibility", "hidden");
  image.onload = () => {
    image.removeAttribute("visibility");
    group.setAttribute("display", "none");
  };
  group.before(image);
  return () => {
    image.onload = null;
    image.remove();
    group.removeAttribute("display");
  };
}

// Con molte copie annidate del pubblico è più economico comporle in un
// unico PNG trasparente alla risoluzione dello schermo.
async function snapshotImage(group: SVGGElement, drawing: StaticDrawing, current: () => boolean) {
  const frame = pixelFrame(group, drawing.bounds);
  if (!frame) return;
  const source = new Image();
  source.src = sourceUrl(group, frame, drawing.definitions);
  await source.decode();
  if (!current()) return;
  const canvas = document.createElement("canvas");
  canvas.width = frame.width;
  canvas.height = frame.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(source, 0, 0);
  const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
  if (!png || !current()) return;
  const url = URL.createObjectURL(png);
  try {
    const preload = new Image();
    preload.src = url;
    await preload.decode();
    return imageAt(frame, url);
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export function cacheStaticSvg(group: SVGGElement | null, drawing: StaticDrawing) {
  const scene = group?.ownerSVGElement;
  if (!group || !scene || typeof ResizeObserver === "undefined") return;
  let generation = 0;
  let cache: SVGImageElement | undefined;
  const reset = () => {
    generation++;
    if (cache) {
      cache.remove();
      URL.revokeObjectURL(cache.href.baseVal);
      group.removeAttribute("display");
      cache = undefined;
    }
  };
  const update = () => {
    reset();
    const version = generation;
    void snapshotImage(group, drawing, () => version === generation).then(image => {
      if (!image) return;
      if (version !== generation) {
        URL.revokeObjectURL(image.href.baseVal);
        return;
      }
      cache = image;
      group.before(image);
      group.setAttribute("display", "none");
    }).catch(() => { /* Il disegno vettoriale originale resta visibile. */ });
  };

  const unwatch = watchSvgSize(scene, update);
  const observer = new MutationObserver(update);
  for (const source of drawing.definitions) observer.observe(source, { childList: true });
  return () => {
    unwatch();
    observer.disconnect();
    reset();
  };
}
