import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { GenoaHarbor } from "./GenoaHarbor";
import { frameHarbor } from "./harborGeometry";

afterEach(cleanup);

it("ritaglia le fasce di stelle al vetro senza cambiare ritmo o tagliare i bordi", () => {
  const { bounds } = frameHarbor(20, -40, 720, { left: 220, top: 10, bottom: 60 });
  const { container } = render(<>
    <GenoaHarbor water={false} />
    <GenoaHarbor water={false} bounds={bounds} />
  </>);
  const [whole, window] = container.querySelectorAll(".genoa-harbor");
  const clipped = window.querySelectorAll("path.genoa-stars");
  const original = whole.querySelectorAll("path.genoa-stars");
  expect(clipped).toHaveLength(original.length);
  original.forEach((band, i) => {
    const strokes = [...band.getAttribute("d")!.matchAll(/M(\d+) (\d+)h\d+/g)];
    const visible = strokes.filter(([, x, y]) => Number(x) >= 397 && Number(y) >= 99 && Number(y) <= 201);
    expect(visible.length).toBeLessThan(strokes.length);
    expect(clipped[i]).toHaveAttribute("d", visible.map(([d]) => d).join(""));
    expect(clipped[i].getAttribute("style")).toBe(band.getAttribute("style"));
  });
  expect(window.querySelectorAll(".genoa-meteor")).toHaveLength(2);
  expect(window.querySelectorAll("g.genoa-stars")).toHaveLength(2);
});

it("salta solo le animazioni fuori dal vetro mantenendo le fasi delle stelle e i transiti", () => {
  const { container } = render(<>
    <GenoaHarbor water={false} />
    <GenoaHarbor water={false} bounds={{ left: 0, bottom: 125 }} />
  </>);
  const [whole, roof] = container.querySelectorAll(".genoa-harbor");
  expect(whole.querySelector(".genoa-lift")).toBeInTheDocument();
  expect(roof.querySelector(".genoa-lift")).toBeNull();
  const stars = (scene: Element) => [...scene.querySelectorAll("g.genoa-stars")]
    .map((star) => [star.getAttribute("transform"), star.getAttribute("style")]);
  // La stella a quota 129 ha ancora parte dell'alone dentro il vetro.
  expect(stars(roof)).toEqual(stars(whole).filter((_, i) => [3, 4, 5, 7].includes(i)));
  expect(roof.querySelectorAll(".genoa-meteor")).toHaveLength(2);
  expect(roof.querySelector(".genoa-beam")).toBeInTheDocument();
});

it("mantiene fasi e transiti attraverso le finestre, comprese le creste al limite del vetro", () => {
  const { bounds } = frameHarbor(570, -56, 570, { left: 757, bottom: 228 });
  const { container } = render(<>
    <GenoaHarbor lights="stars" />
    <GenoaHarbor lights="stars" bounds={bounds} />
    <GenoaHarbor bounds={{ left: 0, bottom: 779 - 56 }} />
  </>);
  const [whole, office, edge] = container.querySelectorAll(".genoa-harbor");
  expect(whole.querySelectorAll(".genoa-wave")).toHaveLength(3);
  expect(edge.querySelectorAll(".genoa-wave")).toHaveLength(1);
  expect(office.querySelector(".genoa-lift, .genoa-wave")).toBeNull();
  expect(office.querySelector(".genoa-ferry .genoa-wake")).toBeInTheDocument();
  expect(office.querySelectorAll(".genoa-meteor")).toHaveLength(2);
  const reflections = [...whole.querySelectorAll(".genoa-ripple")];
  // Il riflesso a 451 può entrare nel vetro anche se la sua origine è fuori.
  expect(office.querySelector(".genoa-ripple")?.outerHTML).toBe(reflections[8].outerHTML);
});

it("può affiancare il porto animato e un dettaglio fermo senza condividere i gradienti", () => {
  const { container } = render(
    <svg>
      <GenoaHarbor width={640} height={360} />
      <GenoaHarbor x={640} viewBox="1170 311 125 146" animated={false} />
    </svg>,
  );
  const [harbor, tower] = container.querySelectorAll(".genoa-harbor");
  expect(harbor).toHaveAttribute("data-animated", "true");
  expect(tower).toHaveAttribute("data-animated", "false");
  expect(tower).toHaveAttribute("viewBox", "1170 311 125 146");
  for (const scene of [harbor, tower]) {
    const gradients = scene.querySelectorAll("defs [id]");
    expect(gradients.length).toBeGreaterThan(0);
    for (const paint of gradients) expect(document.getElementById(paint.id)).toBe(paint);
  }
});
