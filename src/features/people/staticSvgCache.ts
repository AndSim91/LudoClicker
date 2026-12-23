import { createGalleryRaster } from "./galleryRaster";
import { watchSvgSize } from "./watchSvgSize";
import { sceneQuality } from "../../shared/graphicsQuality";

const SVG = "http://www.w3.org/2000/svg";

type Bounds = Pick<DOMRect, "x" | "y" | "width" | "height">;
interface StaticDrawing {
  definitions: Element[];
  bounds: Bounds;
  reuse?: { last?: { svg: string; png: Blob } };
}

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
  const copy = group.cloneNode(true) as SVGGElement;
  // Durante la sostituzione l'originale resta nascosto dietro la copia pronta.
  copy.removeAttribute("display");
  snapshot.append(copy);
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
  return cacheVectorInFrame(group, {
    x: Math.floor(box.x) - pad, y: Math.floor(box.y) - pad,
    width: Math.ceil(box.width) + 2 * pad + 1, height: Math.ceil(box.height) + 2 * pad + 1,
  }, definitions);
}

export function cacheVectorInFrame(group: SVGGElement, bounds: Bounds, definitions?: Element[]) {
  const { x, y, width: w, height: h } = bounds;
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
async function snapshotImage(
  group: SVGGElement, drawing: StaticDrawing,
  raster: ReturnType<typeof createGalleryRaster>, current: () => boolean, replacing: boolean,
) {
  const frame = pixelFrame(group, drawing.bounds);
  if (!frame) return;
  // La sorgente include profili, disposizione, dimensioni fisiche e allineamento
  // ai pixel. Basta una differenza per tornare ai vettori e rifare la tribuna.
  const svg = sourceUrl(group, frame, drawing.definitions);
  const last = drawing.reuse?.last;
  if (last?.svg === svg) return imageAt(frame, URL.createObjectURL(last.png));
  const source = new Image();
  source.src = svg;
  await source.decode();
  if (!current()) return;
  const png = await raster.render(source, current, replacing || sceneQuality().scale < 1);
  if (!png || !current()) return;
  const url = URL.createObjectURL(png);
  try {
    const preload = new Image();
    preload.src = url;
    await preload.decode();
    if (drawing.reuse && current()) drawing.reuse.last = { svg, png };
    return imageAt(frame, url);
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export function cacheStaticSvg(group: SVGGElement | null, drawing: StaticDrawing) {
  const scene = group?.ownerSVGElement;
  if (!group || !scene || typeof ResizeObserver === "undefined") return;
  const raster = createGalleryRaster();
  let cache: SVGImageElement | undefined;
  let disposed = false;
  let running = false;
  let pending = false;
  let timer: number | undefined;
  const current = () => !disposed && !pending;
  const release = (image: SVGImageElement) => {
    image.onerror = null;
    URL.revokeObjectURL(image.getAttribute("href")!);
  };
  const showOriginal = () => {
    if (!cache) return;
    cache.remove();
    release(cache);
    group.removeAttribute("display");
    cache = undefined;
  };
  const update = async () => {
    timer = undefined;
    if (disposed || running) return;
    running = true;
    pending = false;
    try {
      const image = await snapshotImage(group, drawing, raster, current, !!cache);
      if (!current()) {
        if (image) release(image);
        return;
      }
      if (!image) return showOriginal();
      image.onerror = () => {
        if (drawing.reuse) drawing.reuse.last = undefined;
        showOriginal();
      };
      if (cache) {
        cache.replaceWith(image);
        release(cache);
      } else {
        group.before(image);
        group.setAttribute("display", "none");
      }
      cache = image;
    } catch {
      if (current()) showOriginal();
    } finally {
      running = false;
      if (pending && !disposed) schedule();
    }
  };

  // Una sola richiesta in coda, anche se cambiano più allievi durante il lavoro.
  // La finestra parte al primo cambio e non viene prolungata dai successivi.
  const schedule = () => {
    pending = true;
    if (!running && timer === undefined) timer = window.setTimeout(update, 100);
  };
  const unwatch = watchSvgSize(scene, () => {
    // Allo zoom la vecchia risoluzione non basta: usa subito i vettori.
    showOriginal();
    window.clearTimeout(timer);
    pending = true;
    void update();
  });
  const observer = new MutationObserver(schedule);
  for (const source of drawing.definitions) observer.observe(source, { childList: true });
  if (!drawing.definitions.length) {
    observer.observe(group, { childList: true, subtree: true, attributes: true, attributeFilter: ["fill", "d", "transform"] });
  }
  return () => {
    disposed = true;
    unwatch();
    observer.disconnect();
    window.clearTimeout(timer);
    raster.dispose();
    showOriginal();
  };
}
