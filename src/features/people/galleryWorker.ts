// Il browser risolve i riferimenti SVG nella pagina. Il worker riceve i pixel
// alla risoluzione originale, senza passare una copia dei dati a JavaScript.
self.onmessage = async ({ data: bitmap }: MessageEvent<ImageBitmap>) => {
  try {
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext("bitmaprenderer");
    if (!context) throw new Error("Canvas non disponibile");
    context.transferFromImageBitmap(bitmap);
    self.postMessage(await canvas.convertToBlob({ type: "image/png" }));
  } catch {
    self.postMessage(null);
  } finally {
    bitmap.close();
  }
};

export {};
