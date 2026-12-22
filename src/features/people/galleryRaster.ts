// Campioniamo il vettore due volte per asse per conservare i contorni sottili.
// Limitiamo solo il buffer temporaneo, mai la risoluzione fisica richiesta.
function sample(source: HTMLImageElement, width: number, height: number) {
  const scale = width * height <= 1_048_576 && width <= 4096 ? 2 : 1;
  return createImageBitmap(source, {
    resizeWidth: width * scale, resizeHeight: height * scale, resizeQuality: "high",
  });
}

function nativePng(source: HTMLImageElement | ImageBitmap, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0, width, height);
  return new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
}

// Una sola composizione alla volta per tribuna. Se il browser non consente
// il trasferimento o il worker fallisce, manteniamo la stessa resa su canvas.
export function createGalleryRaster() {
  let worker: Worker | undefined;
  let finish: ((result: Blob | null) => void) | undefined;
  let canSample = typeof createImageBitmap === "function";
  let canEncode = typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined";

  function stop() {
    canEncode = false;
    worker?.terminate();
    worker = undefined;
    finish?.(null);
  }

  function encode(target: Worker, bitmap: ImageBitmap, width: number, height: number) {
    return new Promise<Blob | null>(resolve => {
      const timeout = window.setTimeout(stop, 5000);
      finish = result => {
        window.clearTimeout(timeout);
        finish = undefined;
        resolve(result);
      };
      target.postMessage({ bitmap, width, height }, [bitmap]);
    });
  }

  async function render(source: HTMLImageElement, current: () => boolean, background: boolean) {
    const { naturalWidth: width, naturalHeight: height } = source;
    if (canSample) {
      let bitmap: ImageBitmap | undefined;
      try {
        // Il browser disegna direttamente l'SVG. Evitiamo di ridisegnare tutte
        // le copie su un canvas della pagina prima di trasferirle al worker.
        bitmap = await sample(source, width, height);
        if (!current()) return null;
        if (!background || !canEncode) return nativePng(bitmap, width, height);
        if (!worker) {
          worker = new Worker(new URL("./galleryWorker.ts", import.meta.url), { type: "module" });
          worker.onmessage = ({ data }: MessageEvent<Blob | null>) => finish?.(data);
          worker.onerror = event => {
            event.preventDefault();
            stop();
          };
          worker.onmessageerror = stop;
        }
        const png = await encode(worker, bitmap, width, height);
        if (png) return png;
        stop();
      } catch {
        if (!bitmap) canSample = false;
        stop();
        // Se il worker non si avvia, la bitmap non è stata trasferita.
        if (bitmap?.width && current()) return nativePng(bitmap, width, height);
      } finally {
        bitmap?.close();
      }
    }
    return current() ? nativePng(source, width, height) : null;
  }

  return { render, dispose: stop };
}
