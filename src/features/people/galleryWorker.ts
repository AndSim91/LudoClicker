// Il campionamento più fitto resta temporaneo. La copia memorizzata occupa
// sempre un solo pixel per pixel fisico, anche durante lo zoom.
self.onmessage = async ({ data }: MessageEvent<{ bitmap: ImageBitmap; width: number; height: number }>) => {
  const { bitmap, width, height } = data;
  try {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas non disponibile");
    context.drawImage(bitmap, 0, 0, width, height);
    self.postMessage(await canvas.convertToBlob({ type: "image/png" }));
  } catch {
    self.postMessage(null);
  } finally {
    bitmap.close();
  }
};

export {};
