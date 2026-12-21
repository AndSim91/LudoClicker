import { afterEach, expect, it, vi } from "vitest";
import { createGalleryRaster } from "./galleryRaster";

function setup() {
  vi.useFakeTimers();
  const post = vi.fn();
  const terminate = vi.fn();
  const bitmap = { close: vi.fn() };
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
  const raster = createGalleryRaster();
  const render = (replacing = true) => raster.render(image, () => true, replacing);
  return { render, reply: (data: Blob | null) => reply(data), raster, post, terminate, bitmap, native, toBlob };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("usa la conversione nativa all'apertura e trasferisce i pixel al worker per i cambi del pubblico", async () => {
  const { render, reply, raster, post, bitmap, native, toBlob } = setup();
  expect(await render(false)).toBe(native);
  expect(post).not.toHaveBeenCalled();
  const update = render();
  await vi.advanceTimersByTimeAsync(0);
  expect(post).toHaveBeenCalledWith(bitmap, [bitmap]);
  const result = new Blob(["png"]);
  reply(result);
  expect(await update).toBe(result);
  expect(toBlob).toHaveBeenCalledOnce();
  expect(bitmap.close).toHaveBeenCalledOnce();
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
