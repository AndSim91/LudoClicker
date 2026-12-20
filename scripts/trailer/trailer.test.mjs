import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, it, expect, vi, afterEach } from "vitest";
import { plan, fps, total, members, timeAt } from "./timeline.mjs";
import { queueRenderer, relevant } from "./auto.mjs";

describe("Trailer verticale V11", () => {
  it("offre ad Admin le due tracce integre anche senza una generazione locale", () => {
    const tracks = JSON.parse(readFileSync("public/trailer/tracks.json", "utf8"));
    for (const [type, ext] of [
      ["video", "mp4"],
      ["audio", "m4a"],
    ]) {
      const { name, bytes } = tracks[type];
      expect(name).toMatch(/^[a-f0-9]{20}\.(mp4|m4a)$/);
      const data = readFileSync("public/trailer/" + name);
      expect(bytes).toBeGreaterThan(0);
      expect(bytes).toBeLessThanOrEqual(80_000_000);
      expect(data.length).toBe(bytes);
      expect(name).toBe(createHash("sha256").update(data).digest("hex").slice(0, 20) + "." + ext);
    }
  });

  it("mantiene durata, atleti reali e montaggio senza scene successive alla Champions", () => {
    expect(total).toBe(1125);
    expect(plan.map((s) => s.id)).toEqual([
      "room",
      "office",
      "port",
      "gym1",
      "gym25",
      "gym50",
      "gym100",
      "gym250",
      "gym500",
      "gym1000",
      "introLesson",
      "lesson",
      "champions",
      "live",
      "harbor",
      "legend",
    ]);
    expect(plan.find((s) => s.id === "live")).toMatchObject({ first: 30 * fps, frames: 5 * fps });
    for (const s of plan) {
      expect(timeAt(s, 0)).toBe(s.start);
      expect(timeAt(s, s.frames - 1)).toBeCloseTo(s.end);
    }
  });
  it("passa da 1 a 1.000 senza fermarsi fino alla prima lezione", () => {
    const counts = plan
      .filter((s) => s.id.startsWith("gym"))
      .flatMap((s) => Array.from({ length: s.frames }, (_, i) => members(s.first + i)));
    expect(counts[0]).toBe(1);
    expect(counts.at(-1)).toBe(1000);
    expect(counts.every((n, i) => i === 0 || n > counts[i - 1])).toBe(true);
  });
});
describe("Rigenerazione automatica", () => {
  afterEach(() => vi.useRealTimers());
  it("intercetta anche fondali e stili, senza ricorsione sulle esportazioni", () => {
    for (const file of [
      "src/features/harbor/GenoaHarbor.tsx",
      "src\\styles\\people.css",
      "public/assets/ludoclicker-logo.png",
      "public/form-assets/logos/form-1.png",
      "scripts/trailer/stage/arena.jsx",
    ])
      expect(relevant(file)).toBe(true);
    for (const file of [
      "src/features/people/GymScene.test.tsx",
      "README.md",
      "public/trailer/tracks.json",
      "public\\trailer\\521a418cf542e7f05fb5.m4a",
      "outputs/trailer/trailer.json",
      "outputs/trailer/test.mp4",
    ])
      expect(relevant(file)).toBe(false);
  });
  it("accorpa i salvataggi e riparte una sola volta quando la regia cambia durante il lavoro", async () => {
    vi.useFakeTimers();
    let finish;
    const run = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      )
      .mockResolvedValue(0);
    const q = queueRenderer(run, 50);
    q.request();
    q.request();
    await vi.advanceTimersByTimeAsync(50);
    q.request();
    q.request();
    await vi.advanceTimersByTimeAsync(100);
    expect(run).toHaveBeenCalledTimes(1);
    finish(2);
    await vi.advanceTimersByTimeAsync(50);
    expect(run).toHaveBeenCalledTimes(2);
    q.request();
    q.close();
    await vi.advanceTimersByTimeAsync(100);
    expect(run).toHaveBeenCalledTimes(2);
  });
  it("riprova se la verifica finale scarta una ripresa superata", async () => {
    vi.useFakeTimers();
    const run = vi.fn().mockResolvedValueOnce(2).mockResolvedValue(0);
    const q = queueRenderer(run, 10);
    q.request();
    await vi.advanceTimersByTimeAsync(30);
    expect(run).toHaveBeenCalledTimes(2);
    q.close();
  });
});
