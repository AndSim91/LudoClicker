import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { GenoaHarbor } from "./GenoaHarbor";
import { frameHarbor } from "./harborGeometry";

afterEach(cleanup);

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
