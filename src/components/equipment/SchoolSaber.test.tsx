import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getEquipmentRepairStatus } from "../../game/equipment";
import { formatWholeCurrency } from "../../shared/formatters";
import { SchoolSaber } from "./SchoolSaber";

afterEach(cleanup);

const equipment = (overrides: Partial<{ totalSwords: number; availableSwords: number; damagedSwords: number; wear: number }>) => ({
  totalSwords: 31,
  availableSwords: 14,
  damagedSwords: 1,
  wear: 89,
  ...overrides,
});

function propsFor(eq: ReturnType<typeof equipment>, euros: number) {
  return { equipment: eq, repair: getEquipmentRepairStatus(eq, euros), onRepair: vi.fn() };
}

describe("SchoolSaber", () => {
  it.each([
    { eq: { damagedSwords: 0, wear: 0, availableSwords: 15 }, euros: 1_000, kind: "none", label: "Spade in ordine" },
    { eq: {}, euros: 12_480, kind: "full", label: /^Ripara tutto · 428/ },
    { eq: {}, euros: 301, kind: "partial", label: /^Riparazione parziale · 300/ },
    { eq: {}, euros: 180, kind: "short", label: /^Servono 250/ },
    { eq: { damagedSwords: 0, availableSwords: 0 }, euros: 1_000, kind: "blocked", label: /^Usura sulle spade in uso/ },
  ])("colours the ring and enables the grip only when actionable: $kind", ({ eq, euros, kind, label }) => {
    const props = propsFor(equipment(eq), euros);
    const { container } = render(<SchoolSaber {...props} />);
    expect(container.querySelector(".school-saber")).toHaveClass(`repair-${kind}`);
    const hilt = screen.getByRole("button", { name: label });
    const enabled = kind === "full" || kind === "partial";
    expect(hilt).toHaveProperty("disabled", !enabled);
    fireEvent.click(hilt);
    expect(props.onRepair).toHaveBeenCalledTimes(enabled ? 1 : 0);
  });

  it("keeps the hilt the same element when the repair is done", () => {
    const { rerender } = render(<SchoolSaber {...propsFor(equipment({}), 12_480)} />);
    const hilt = screen.getByRole("button", { name: /^Ripara tutto/ });
    rerender(<SchoolSaber {...propsFor(equipment({ damagedSwords: 0, wear: 0, availableSwords: 15 }), 12_052)} />);
    expect(screen.getByRole("button", { name: "Spade in ordine" })).toBe(hilt);
  });

  it("orders the blade from the hilt: free, worn, in use, broken", () => {
    const { container } = render(<SchoolSaber {...propsFor(equipment({}), 0)} />);
    const bands = [...container.querySelectorAll(".school-saber-blade > span")];
    expect(bands.map((band) => band.className)).toEqual(["is-healthy", "is-wear", "is-in-use", "is-broken"]);
    const width = (index: number) => Number.parseFloat((bands[index] as HTMLElement).style.width);
    expect(width(0) + width(1)).toBeCloseTo((14 / 31) * 100);
    expect(width(1)).toBeCloseTo(4);
    expect(width(2)).toBeCloseTo((16 / 31) * 100);
    expect(width(3)).toBeCloseTo((1 / 31) * 100);
  });

  it("shows the exact repair price inside the clickable grip and keeps the blade independent", () => {
    const props = propsFor(equipment({ totalSwords: 17, availableSwords: 11, damagedSwords: 6, wear: 41 }), 2_000);
    const open = vi.fn();
    const { container } = render(<SchoolSaber {...props} bladeButton={{ onClick: open }} />);
    const grip = container.querySelector(".school-saber-grip")!;
    const price = grip.querySelector(".school-saber-price")!;
    expect(price.textContent).toContain(formatWholeCurrency(1_582));
    fireEvent.click(container.querySelector(".school-saber-blade")!);
    expect(open).toHaveBeenCalledOnce();
    expect(props.onRepair).not.toHaveBeenCalled();
    fireEvent.click(price);
    expect(props.onRepair).toHaveBeenCalledOnce();
  });
});
