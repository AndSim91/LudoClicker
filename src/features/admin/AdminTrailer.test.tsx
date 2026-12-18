import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AdminTrailer } from "./AdminTrailer";
import { exportTrailer } from "./exportTrailer";

vi.mock("./exportTrailer", () => ({ exportTrailer: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it("monta al clic, impedisce il doppio avvio e libera il download alla chiusura", async () => {
  const revokeObjectURL = vi.fn();
  vi.stubGlobal("URL", { createObjectURL: () => "blob:trailer", revokeObjectURL });
  const download = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  vi.mocked(exportTrailer).mockResolvedValue(new Blob(["film"]));
  const { unmount } = render(<AdminTrailer />);
  expect(exportTrailer).not.toHaveBeenCalled();
  const button = screen.getByRole("button", { name: /Genera ed esporta/ });
  fireEvent.click(button);
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(exportTrailer).toHaveBeenCalledTimes(1);
  const link = await screen.findByRole("link", { name: "Scarica di nuovo" });
  expect(download).toHaveBeenCalledTimes(1);
  expect(link).toHaveAttribute("download", "LudoClicker-trailer-9x16-45s.mp4");
  unmount();
  expect(revokeObjectURL).toHaveBeenCalledWith("blob:trailer");
});

it("permette di riprovare dopo un errore e annulla la richiesta se si esce", async () => {
  vi.mocked(exportTrailer).mockRejectedValueOnce(Error("offline")).mockImplementation(() => new Promise(() => {}));
  const { unmount } = render(<AdminTrailer />);
  const button = screen.getByRole("button");
  fireEvent.click(button);
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Riprova"));
  expect(button).toBeEnabled();
  fireEvent.click(button);
  const [signal] = vi.mocked(exportTrailer).mock.calls[1];
  unmount();
  expect(signal.aborted).toBe(true);
});
