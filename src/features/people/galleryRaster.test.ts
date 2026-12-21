import { afterEach, expect, it, vi } from "vitest";
import { createGalleryRaster } from "./galleryRaster";

function setup() {
  vi.useFakeTimers();
  const post = vi.fn();
  const terminate = vi.fn();
  const bitmap = { width: 3066, close: vi.fn() };
  const native = new Blob(["native"]);
  const toBlob = vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(cb => cb(native));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: vi.fn() } as unknown as CanvasRenderingContext2D);
  let reply!: (result: Blob | null) => void;
  vi.stubGlobal("OffscreenCanvas", class {});
  vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));
  vi.stubGlobal("Worker", class {
    postMessage = post;
    terminate = terminate;
    onmessage!: (event: { data: Blob | null }) => void;
    constructor() { reply = data => this.onmessage({ data }); }
  });
  const image = new Image();
  Object.defineProperties(image, { naturalWidth: { value: 1533 }, naturalHeight: { value: 177 } });
  const raster = createGalleryRaster();
  const render = (replacing = true) => raster.render(image, () => true, replacing);
  return { image, render, reply: (data: Blob | null) => reply(data), raster, post, terminate, bitmap, native, toBlob };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("usa la conversione nativa all'apertura e trasferisce i pixel al worker per i cambi del pubblico", async () => {
  const { image, render, reply, raster, post, bitmap, native, toBlob } = setup();
  expect(await render(false)).toBe(native);
  expect(post).not.toHaveBeenCalled();
  expect(createImageBitmap).toHaveBeenCalledWith(image, { resizeWidth: 3066, resizeHeight: 354, resizeQuality: "high" });
  const update = render();
  await vi.advanceTimersByTimeAsync(0);
  expect(post).toHaveBeenCalledWith({ bitmap, width: 1533, height: 177 }, [bitmap]);
  const result = new Blob(["png"]);
  reply(result);
  expect(await update).toBe(result);
  expect(toBlob).toHaveBeenCalledOnce();
  expect(bitmap.close).toHaveBeenCalledTimes(2);
  raster.dispose();
});

it("mantiene la risoluzione fisica con zoom elevato e rilascia un'immagine già superata", async () => {
  const { raster, post, bitmap } = setup();
  const source = new Image();
  Object.defineProperties(source, { naturalWidth: { value: 6144 }, naturalHeight: { value: 708 } });
  expect(await raster.render(source, () => false, true)).toBeNull();
  expect(createImageBitmap).toHaveBeenCalledWith(source, { resizeWidth: 6144, resizeHeight: 708, resizeQuality: "high" });
  expect(post).not.toHaveBeenCalled();
  expect(bitmap.close).toHaveBeenCalledOnce();
  raster.dispose();
});

it("ripiega sul disegno originale se il browser non crea bitmap dal vettore", async () => {
  const { render, native, post, raster } = setup();
  vi.mocked(createImageBitmap).mockRejectedValueOnce(new Error("SVG non supportato"));
  expect(await render()).toBe(native);
  expect(await render()).toBe(native);
  expect(createImageBitmap).toHaveBeenCalledOnce();
  expect(post).not.toHaveBeenCalled();
  raster.dispose();
});

it("mantiene il campionamento anche se non può avviare il worker", async () => {
  const { render, native, raster, post, bitmap } = setup();
  vi.stubGlobal("Worker", class { constructor() { throw new Error("Worker non consentito"); } });
  expect(await render()).toBe(native);
  expect(await render()).toBe(native);
  expect(createImageBitmap).toHaveBeenCalledTimes(2);
  expect(bitmap.close).toHaveBeenCalledTimes(2);
  expect(post).not.toHaveBeenCalled();
  raster.dispose();
});

it("in caso di timeout chiude il worker e usa la stessa conversione anche agli aggiornamenti successivi", async () => {
  const { render, raster, post, terminate, native } = setup();
  const update = render();
  await vi.advanceTimersByTimeAsync(5100);
  expect(await update).toBe(native);
  expect(terminate).toHaveBeenCalledOnce();
  expect(await render()).toBe(native);
  expect(post).toHaveBeenCalledOnce();
  raster.dispose();
});
