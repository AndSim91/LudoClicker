import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SpectatorLibrary } from "./GymGrandstand";
import { GymWaiting } from "./GymWaiting";
import type { GymAthlete } from "./gymRoster";
import { POSES } from "./athletePoses";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const fan: GymAthlete = { id: "a", uniform: "novice", gender: "male", form: 1, saber: "#6fb6ff" };
const crowd = (first: GymAthlete, second: GymAthlete) =>
  <svg><SpectatorLibrary audience={[first, second]} /></svg>;

it("ignora le luci non mostrate e aggiorna arma, colore e aspetto nei posti che li mostrano", () => {
  const view = render(crowd(fan, fan));
  const image = () => view.container.querySelector("#gym-audience image")!;
  const initial = image();
  const quiet = () => view.container.querySelector("#gym-audience-rest image")!;
  const still = quiet();
  const drawing = (image: Element) => new DOMParser().parseFromString(
    decodeURIComponent(image.getAttribute("href")!.split(",")[1]), "image/svg+xml",
  );
  expect(drawing(still).querySelector(".gym-cheer")).toBeNull();
  expect(drawing(initial).querySelectorAll("svg > g")).toHaveLength(1);
  const serialize = vi.spyOn(XMLSerializer.prototype, "serializeToString");
  const staff: GymAthlete = { ...fan, id: "b", branch: "Staffa", saber: "#ff8080" };
  view.rerender(crowd(staff, { ...fan }));
  expect(serialize).not.toHaveBeenCalled();
  expect(image()).toBe(initial);
  view.rerender(crowd(staff, staff));
  expect(image()).not.toBe(initial);
  expect(quiet()).toBe(still);
  expect(view.container.querySelector(".gym-cheer .is-staff")).toHaveAttribute("color", staff.saber);
  view.rerender(crowd({ ...staff, uniform: "initiate" }, { ...staff, saber: "#ffaabb" }));
  expect(quiet()).not.toBe(still);
  const svg = decodeURIComponent(image().getAttribute("href")!);
  expect(svg).toContain('data-uniform="initiate"');
  expect(svg).toContain("#ffaabb");
});

it("non ricalcola l'esultanza di un vicino quando cambia solo il posto a braccia conserte", () => {
  const view = render(crowd(fan, fan));
  const pose = vi.spyOn(POSES, "result");
  view.rerender(crowd({ ...fan, uniform: "initiate" }, { ...fan }));
  expect(pose).not.toHaveBeenCalled();
  expect(view.container.querySelector('[data-uniform="initiate"]')).not.toBeNull();
});

it("conserva i 28 movimenti dell'Arena quando cambia una sola divisa", () => {
  const profiles = Array.from({ length: 28 }, () => ({ ...fan }));
  const view = render(<GymWaiting threshold={2_000} profiles={profiles} />);
  const spectators = () => [...view.container.querySelectorAll<SVGGElement>(".gym-onlooker")];
  const before = spectators();
  expect(before).toHaveLength(28);
  view.rerender(<GymWaiting threshold={2_000} profiles={profiles.map((p, i) => i === 3 ? { ...p, uniform: "initiate" } : { ...p })} />);
  spectators().forEach((node, i) => {
    expect(node).toBe(before[i]);
    expect(node.style.animationDelay).toBe(`${-i * 1.7}s`);
    expect(node.querySelector("[data-uniform]")).toHaveAttribute("data-uniform", i === 3 ? "initiate" : "novice");
  });
});
