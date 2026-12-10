import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProfileNameDialog } from "./ProfileNameDialog";

afterEach(() => cleanup());

describe("ProfileNameDialog", () => {
  it("shows Ander as an example, not as a filled-in name", () => {
    render(<ProfileNameDialog onSubmit={vi.fn()} />);

    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("placeholder", "es. Ander");
    expect(input).toHaveValue("");
  });

  it("explains why Inizia is disabled until a name is typed", () => {
    const onSubmit = vi.fn();
    render(<ProfileNameDialog onSubmit={onSubmit} />);

    const button = screen.getByRole("button", { name: "Inizia" });
    expect(button).toBeDisabled();
    expect(screen.getByText("Scrivi il tuo nome per iniziare.")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "  " } });
    expect(button).toBeDisabled();

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Eva" } });
    expect(button).toBeEnabled();
    expect(screen.queryByText("Scrivi il tuo nome per iniziare.")).not.toBeInTheDocument();

    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith("Eva");
  });
});
