import { expect, it, vi } from "vitest";
import { setSvgAttribute } from "./svgAttribute";

it("salta i valori invariati e rispetta le modifiche apportate da altre pose", () => {
  const part = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const write = vi.spyOn(part, "setAttribute");
  setSvgAttribute(part, "opacity", 0);
  setSvgAttribute(part, "opacity", "0");
  expect(write).toHaveBeenCalledTimes(1);
  part.removeAttribute("opacity");
  setSvgAttribute(part, "opacity", 0);
  setSvgAttribute(part, "opacity", .8);
  expect(write).toHaveBeenCalledTimes(3);
  expect(part.getAttribute("opacity")).toBe("0.8");
});
