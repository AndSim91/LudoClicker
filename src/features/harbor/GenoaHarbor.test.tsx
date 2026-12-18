import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { GenoaHarbor } from "./GenoaHarbor";

afterEach(cleanup);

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
