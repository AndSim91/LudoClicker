import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { vectorWithDefs } from "./staticSvgCache";

afterEach(cleanup);

const cache = vectorWithDefs("paint");

// jsdom non calcola gli ingombri SVG.
function drawing(node: SVGGElement | null) {
  if (!node) return;
  Object.defineProperty(node, "getBBox", { configurable: true, value: () => new DOMRect(0, 0, 40, 20) });
  return cache(node);
}

function Scene({ color, count = 1 }: { color?: string; count?: number }) {
  return (
    <svg>
      {color && <defs><linearGradient id="paint"><stop stopColor={color} /></linearGradient></defs>}
      <g key={count} ref={drawing}>
        {Array.from({ length: count }, (_, i) => <rect key={i} x={i * 20} width="20" height="20" fill="url(#paint)" />)}
      </g>
    </svg>
  );
}

it("include solo le risorse della propria scena e mantiene l'originale se ne manca una", () => {
  const { container } = render(<><Scene color="red" /><Scene color="blue" /><Scene /></>);
  const images = container.querySelectorAll("image");
  expect(images).toHaveLength(2);
  expect(decodeURIComponent(images[1].getAttribute("href")!)).toContain('stop-color="blue"');
  fireEvent.error(images[0]);
  fireEvent.load(images[1]);
  const groups = container.querySelectorAll("g");
  expect(groups[0]).not.toHaveAttribute("display");
  expect(groups[1]).toHaveAttribute("display", "none");
  expect(groups[2]).not.toHaveAttribute("display");
});

it("cambia le scorte senza lasciare visibile il disegno precedente", () => {
  const { container, rerender } = render(<Scene color="red" />);
  const old = container.querySelector("image")!;
  fireEvent.load(old);
  rerender(<Scene color="red" count={2} />);
  expect(old.isConnected).toBe(false);
  const current = container.querySelector("image")!;
  expect(decodeURIComponent(current.getAttribute("href")!).match(/<rect /g)).toHaveLength(2);
  expect(current).toHaveAttribute("visibility", "hidden");
  expect(container.querySelector("g")).not.toHaveAttribute("display");
  fireEvent.load(current);
  expect(current).not.toHaveAttribute("visibility");
  expect(container.querySelector("g")).toHaveAttribute("display", "none");
});
