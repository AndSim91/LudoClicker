function draw(source: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0);
  return canvas;
}

// Una sola composizione alla volta per tribuna. Se il browser non consente
// il trasferimento o il worker fallisce, manteniamo la stessa resa su canvas.
export function createGalleryRaster() {
  let worker: Worker | undefined;
  let finish: ((result: Blob | null) => void) | undefined;
  let supported = typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined"
    && typeof createImageBitmap === "function";

  function stop() {
    supported = false;
    worker?.terminate();
    worker = undefined;
    finish?.(null);
  }

  function encode(target: Worker, bitmap: ImageBitmap) {
    return new Promise<Blob | null>(resolve => {
      const timeout = window.setTimeout(stop, 5000);
      finish = result => {
        window.clearTimeout(timeout);
        finish = undefined;
        resolve(result);
      };
      target.postMessage(bitmap, [bitmap]);
    });
  }

  async function render(source: HTMLImageElement, current: () => boolean, replacing: boolean) {
    const canvas = draw(source);
    if (!canvas) return null;
    // Per il primo disegno e lo zoom conserviamo la conversione nativa: niente
    // attesa di avvio del worker mentre sono ancora visibili i vettori.
    if (supported && replacing) {
      let bitmap: ImageBitmap | undefined;
      try {
        if (!worker) {
          worker = new Worker(new URL("./galleryWorker.ts", import.meta.url), { type: "module" });
          worker.onmessage = ({ data }: MessageEvent<Blob | null>) => finish?.(data);
          worker.onerror = event => {
            event.preventDefault();
            stop();
          };
          worker.onmessageerror = stop;
        }
        bitmap = await createImageBitmap(canvas);
        if (!current()) return null;
        if (worker) {
          const png = await encode(worker, bitmap);
          if (png) return png;
        }
        stop();
      } catch {
        stop();
      } finally {
        bitmap?.close();
      }
    }
    if (!current()) return null;
    return new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
  }

  return { render, dispose: stop };
}
