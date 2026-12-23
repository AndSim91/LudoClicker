import { useEffect } from "react";
import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SchoolVisit } from "./SchoolVisit";

it("sospende la scuola già visitata e la smonta quando la destinazione richiede la stessa grafica", () => {
  const start = vi.fn();
  const stop = vi.fn();
  function Scene() {
    useEffect(() => {
      start();
      return () => { stop(); };
    }, []);
    return <main />;
  }
  const page = (visible: boolean, retain = true) => (
    <SchoolVisit visible={visible} retain={retain}><Scene /></SchoolVisit>
  );
  const view = render(page(false));
  expect(start).not.toHaveBeenCalled();
  view.rerender(page(true));
  const school = view.getByRole("main");
  view.rerender(page(false));
  expect(school).not.toBeVisible();
  expect(stop).toHaveBeenCalledOnce();
  view.rerender(page(true));
  expect(view.getByRole("main")).toBe(school);
  expect(start).toHaveBeenCalledTimes(2);
  view.rerender(page(false, false));
  expect(school.isConnected).toBe(false);
  view.rerender(page(false));
  expect(view.container).toBeEmptyDOMElement();
  view.unmount();
});
