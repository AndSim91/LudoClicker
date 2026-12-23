import { afterEach, expect, it, vi } from "vitest";
import { watchGallery } from "./galleryCache";

const raster = vi.hoisted(() => ({ render: vi.fn(), dispose: vi.fn() }));
vi.mock("./galleryRaster", () => ({ createGalleryRaster: () => raster }));

function gallery() {
  vi.useFakeTimers();
  let resize!: () => void;
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { resize = callback; }
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", () => ({ addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("Image", class { decode() { return Promise.resolve(); } });
  let id = 0;
  const revoke = vi.fn();
  vi.stubGlobal("URL", { createObjectURL: () => "blob:" + ++id, revokeObjectURL: revoke });
  raster.render.mockResolvedValue(new Blob());

  const scene = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  scene.innerHTML = '<defs><g id="gym-audience-rest"/><g id="gym-audience"/><g id="gym-stands"/><g id="gym-railing"/></defs><g id="seats"/>';
  const seats = scene.querySelector<SVGGElement>("#seats")!;
  const audience = scene.querySelector("#gym-audience")!;
  seats.getScreenCTM = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) as DOMMatrix;
  const dispose = watchGallery(seats)!;
  const change = (name: string) => { audience.textContent = name; };
  const cached = () => scene.querySelector("image")?.getAttribute("href");
  resize();
  return { seats, cached, change, dispose, resize: () => resize(), revoke };
}

afterEach(() => {
  delete document.documentElement.dataset.effects;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it("affida al worker anche la prima immagine quando il livello è ridotto", async () => {
  document.documentElement.dataset.effects = "light";
  const { cached, dispose } = gallery();
  await vi.advanceTimersByTimeAsync(0);
  expect(raster.render.mock.calls[0][2]).toBe(true);
  expect(cached()).toBe("blob:1");
  dispose();
});

it("riusa solo la tribuna sospesa con stesso pubblico e stessa scala", async () => {
  const { seats, dispose, resize, cached, revoke, change } = gallery();
  await vi.advanceTimersByTimeAsync(0);
  dispose();
  expect(revoke).toHaveBeenCalledWith("blob:1");
  const again = watchGallery(seats)!;
  resize();
  await vi.advanceTimersByTimeAsync(0);
  expect(cached()).toBe("blob:2");
  expect(raster.render).toHaveBeenCalledTimes(1);
  seats.getScreenCTM = () => ({ a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }) as DOMMatrix;
  resize();
  await vi.advanceTimersByTimeAsync(0);
  expect(raster.render).toHaveBeenCalledTimes(2);
  change("altro pubblico");
  await vi.advanceTimersByTimeAsync(110);
  expect(raster.render).toHaveBeenCalledTimes(3);
  seats.previousElementSibling!.dispatchEvent(new Event("error"));
  expect(seats).not.toHaveAttribute("display");
  expect(cached()).toBeUndefined();
  again();
});

it("mantiene la tribuna fino allo scambio e compone una sola volta l'ultimo pubblico", async () => {
  const { seats, cached, change, dispose, revoke } = gallery();
  await vi.advanceTimersByTimeAsync(0);
  change("prima");
  await vi.advanceTimersByTimeAsync(40);
  change("ultima");
  await vi.advanceTimersByTimeAsync(50);
  expect(cached()).toBe("blob:1");
  expect(revoke).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(20);
  expect(raster.render).toHaveBeenCalledTimes(2);
  const svg = decodeURIComponent(raster.render.mock.calls[1][0].src);
  expect(svg).toContain("ultima");
  expect(svg).not.toContain('display="none"');
  expect(seats).toHaveAttribute("display", "none");
  expect(cached()).toBe("blob:2");
  expect(revoke).toHaveBeenCalledWith("blob:1");
  dispose();
  expect(revoke).toHaveBeenCalledWith("blob:2");
  expect(raster.dispose).toHaveBeenCalledOnce();
});

it("scarta i risultati superati e annulla gli aggiornamenti alla chiusura", async () => {
  const { cached, change, dispose } = gallery();
  await vi.advanceTimersByTimeAsync(0);
  let complete!: (png: Blob) => void;
  raster.render.mockReturnValueOnce(new Promise<Blob>(resolve => { complete = resolve; }));
  change("in lavorazione");
  await vi.advanceTimersByTimeAsync(110);
  change("nuovo");
  await vi.advanceTimersByTimeAsync(200);
  expect(raster.render).toHaveBeenCalledTimes(2);
  complete(new Blob());
  await vi.advanceTimersByTimeAsync(0);
  expect(cached()).toBe("blob:1");
  await vi.advanceTimersByTimeAsync(110);
  expect(cached()).toBe("blob:2");
  expect(decodeURIComponent(raster.render.mock.calls[2][0].src)).toContain("nuovo");
  change("annullato");
  await vi.advanceTimersByTimeAsync(1);
  dispose();
  await vi.advanceTimersByTimeAsync(200);
  expect(raster.render).toHaveBeenCalledTimes(3);
  expect(cached()).toBeUndefined();
});

it("ripristina i vettori allo zoom e se la nuova immagine non riesce", async () => {
  const { seats, cached, resize, change, dispose } = gallery();
  await vi.advanceTimersByTimeAsync(0);
  resize();
  expect(seats).not.toHaveAttribute("display");
  await vi.advanceTimersByTimeAsync(0);
  expect(cached()).toBe("blob:2");
  raster.render.mockRejectedValueOnce(new Error("png"));
  change("nuovo");
  await vi.advanceTimersByTimeAsync(110);
  expect(cached()).toBeUndefined();
  expect(seats).not.toHaveAttribute("display");
  dispose();
});
