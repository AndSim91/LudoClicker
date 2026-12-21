const SVG = "http://www.w3.org/2000/svg";

// Una sola immagine trasparente per i settori fermi, senza tetto, fari o atleti in pedana.
// I colori e le pose arrivano da SpectatorLibrary, compresa la fila con le spade alzate.
async function galleryImage(walls: SVGSVGElement, width: number, height: number) {
  const snapshot = document.createElementNS(SVG, "svg");
  snapshot.setAttribute("viewBox", walls.getAttribute("viewBox")!);
  snapshot.setAttribute("width", String(width));
  snapshot.setAttribute("height", String(height));
  const defs = document.createElementNS(SVG, "defs");
  for (const id of ["gym-audience", "gym-stands", "gym-railing"]) {
    defs.append(walls.querySelector("#" + id)!.cloneNode(true));
  }
  snapshot.append(defs);
  for (const gallery of walls.querySelectorAll(".gym-gallery")) snapshot.append(gallery.cloneNode(true));

  const source = new Image();
  source.src = "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(snapshot));
  await source.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas non disponibile");
  ctx.drawImage(source, 0, 0);
  const image = document.createElementNS(SVG, "image");
  const frame = walls.viewBox.baseVal;
  image.setAttribute("x", String(frame.x));
  image.setAttribute("y", String(frame.y));
  image.setAttribute("width", String(frame.width));
  image.setAttribute("height", String(frame.height));
  image.setAttribute("preserveAspectRatio", "none");
  const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
  if (!png) throw new Error("Impossibile preparare la tribuna");
  const url = URL.createObjectURL(png);
  try {
    const preload = new Image();
    preload.src = url;
    await preload.decode();
    image.setAttribute("href", url);
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
  return image;
}

export function watchGallery(walls: SVGSVGElement) {
  const audience = walls.querySelector("#gym-audience")!;
  const galleries = [...walls.querySelectorAll<SVGGElement>(".gym-gallery")];
  let generation = 0;
  let cache: SVGImageElement | undefined;
  function reset() {
    generation++;
    if (cache) {
      cache.remove();
      URL.revokeObjectURL(cache.href.baseVal);
    }
    cache = undefined;
    for (const gallery of galleries) gallery.removeAttribute("display");
    delete walls.dataset.cached;
  }
  function update() {
    reset();
    const version = generation;
    const bounds = walls.getBoundingClientRect();
    const width = Math.round(bounds.width * devicePixelRatio);
    const height = Math.round(bounds.height * devicePixelRatio);
    if (!width || !height || !audience.firstElementChild || !galleries.length) return;
    // Con zoom estremi manteniamo i vettori anziché ridurre la risoluzione.
    if (width * height > 16_777_216) return;
    void galleryImage(walls, width, height).then(image => {
      if (version !== generation) {
        URL.revokeObjectURL(image.href.baseVal);
        return;
      }
      cache = image;
      galleries[0].before(image);
      for (const gallery of galleries) gallery.setAttribute("display", "none");
      walls.dataset.cached = "true";
    }).catch(() => { /* Rimane il pubblico vettoriale originale. */ });
  }

  const observer = new MutationObserver(update);
  observer.observe(audience, { childList: true });
  return { update, dispose() { observer.disconnect(); reset(); } };
}
