import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { SchoolBackdrop } from "../arena/VenueBackdrops";
import { RentedRoom } from "../intro/RentedRoom";
import { firstDayTextures } from "../intro/roomLayout";
import { GymNight } from "../people/GymNight";
import { AcademyHall, SchoolHall } from "../tournaments/halls/SchoolHalls";
import { DAYLIGHT, HARBOR, frameHarbor } from "./harborGeometry";

afterEach(cleanup);

it("precarica la stessa alba che appare fra i vetri dell'introduzione", () => {
  const { container } = render(<RentedRoom />);
  expect(firstDayTextures).toContain(DAYLIGHT.sunrise);
  expect(container.querySelector<HTMLElement>(".pov-harbour")?.style.backgroundImage).toContain(DAYLIGHT.sunrise);
  expect(container.querySelectorAll(".pov-gull")).toHaveLength(6);
});

it("la palestra del torneo, la foto e l'Accademia condividono il porto con inquadrature indipendenti", () => {
  const { container } = render(
    <svg>
      <SchoolHall id="school" />
      <SchoolBackdrop animated={false} />
      <AcademyHall id="academy" />
    </svg>,
  );
  const views = [...container.querySelectorAll(".genoa-harbor")];
  expect(views.map(view => view.getAttribute("data-animated"))).toEqual(["true", "false", "true"]);
  for (const view of views) expect(view.querySelector("image")).toHaveAttribute("href", HARBOR.panorama);
  expect(views[1].getAttribute("width")).toEqual(views[0].getAttribute("width"));
  expect(views[2].getAttribute("width")).not.toEqual(views[0].getAttribute("width"));
});

it("il fascio della cupola segue la lampada del ritaglio della torre", () => {
  const { container } = render(<svg><GymNight /></svg>);
  const tower = container.querySelector('[mask="url(#gym-shore)"] .genoa-harbor')!;
  const { lamp } = frameHarbor(Number(tower.getAttribute("x")), Number(tower.getAttribute("y")), Number(tower.getAttribute("width")));
  expect(container.querySelector(".gym-lanterna")).toHaveAttribute("transform", `translate(${lamp.x} ${lamp.y})`);
  expect(container.querySelectorAll(".genoa-beam, .gym-lantern-beam")).toHaveLength(1);
});
