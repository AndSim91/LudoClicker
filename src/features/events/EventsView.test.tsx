import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ACQUISITION_EVENTS } from "../../content/events";
import { createInitialState } from "../../game/engine";
import { createFinaleGame } from "../../game/testing/finale";
import type { AcquisitionEvent } from "../../game/types";
import { EventArt } from "./EventArt";
import { EventsView } from "./EventsView";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.theme;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("EventsView", () => {
  it("nasconde i numeri delle barre in lista e in griglia e aggiorna il rischio con i bonus", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const state = createInitialState(1_000);
    state.school.fame = 10;
    const { container, rerender } = render(<EventsView state={state} onStart={vi.fn()} />);
    const meter = (title: string, name: string) =>
      within(screen.getByRole("heading", { name: title }).closest("article")!).getByRole("meter", { name });
    expect(container.querySelector(".event-list")).toHaveAttribute("data-layout", "list");
    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(meter("Volantinaggio", "Potenzialità")).toHaveAttribute("aria-valuetext", "Molto bassa");
    expect(meter("Volantinaggio", "Rischio")).toHaveAttribute("aria-valuenow", "0");
    expect(meter("Volantinaggio", "Rischio")).toHaveAttribute("aria-valuetext", "Nessuno");
    for (const bar of screen.getAllByRole("meter")) expect(bar).not.toHaveTextContent(/\d/);
    expect(meter("Lezioni all'aperto", "Rischio")).toHaveAttribute("aria-valuenow", "3");

    const next = {
      ...state,
      school: { ...state.school, fame: 15 },
      upgrades: { ...state.upgrades, "all-fixed": 5 },
    };
    rerender(<EventsView state={next} onStart={vi.fn()} />);
    expect(container.querySelector(".event-list")).toHaveAttribute("data-layout", "grid");
    expect(screen.getAllByRole("article")).toHaveLength(5);
    for (const bar of screen.getAllByRole("meter")) {
      expect(bar).not.toHaveTextContent(/\d/);
      expect(bar).not.toHaveAttribute("title");
    }
    expect(meter("Lezioni all'aperto", "Rischio")).toHaveAttribute("aria-valuetext", "Basso");
    expect(meter("Lezioni all'aperto", "Rischio")).toHaveAttribute("aria-valuenow", "2");
    expect(container.querySelectorAll('[role="meter"][aria-valuenow="0"]')).toHaveLength(1);
  });

  it("mostra il porto solo con la gestione dei settori sbloccata in modalità Onde", () => {
    const state = createInitialState(1_000);
    state.unlocks.collaborators = true;
    const { container, rerender } = render(<EventsView state={state} onStart={vi.fn()} />);
    const scene = () => container.querySelector(".sector-scene.is-events");
    expect(scene()).toBeNull();
    state.collaboratorManagement.aggregateViewUnlocked = true;
    rerender(<EventsView state={state} onStart={vi.fn()} />);
    expect(scene()).toHaveClass("is-idle");
    document.documentElement.dataset.theme = "light";
    rerender(<EventsView state={state} onStart={vi.fn()} />);
    expect(scene()).toBeNull();
  });

  it("uses the singular only for one pending invitation, including the draft", () => {
    const state = createInitialState(1_000);
    state.contacts = state.contacts.slice(0, 1);
    const { rerender } = render(<EventsView state={state} onStart={vi.fn()} />);
    expect(screen.getByText("1 contatto da invitare")).toBeVisible();
    rerender(<EventsView state={{ ...state, contacts: [] }} onStart={vi.fn()} />);
    expect(screen.getByText("0 contatti da invitare")).toBeVisible();
  });

  it("has a distinct symbol for every event, including secret ones", () => {
    const { container } = render(
      <>{ACQUISITION_EVENTS.map(({ id }) => <EventArt key={id} id={id} />)}</>,
    );
    const symbols = Array.from(container.querySelectorAll("svg"), (svg) => svg.innerHTML);
    expect(symbols).not.toContain("");
    expect(new Set(symbols).size).toBe(ACQUISITION_EVENTS.length);
  });

  it("illustrates only visible events in Onde and removes the images in Outlook", async () => {
    const { container } = render(<EventsView state={createInitialState(1_000)} onStart={vi.fn()} />);
    const images = () => container.querySelectorAll(".event-row .event-art");
    expect(images()).toHaveLength(2);
    for (const image of images()) expect(image).toHaveAttribute("aria-hidden", "true");

    document.documentElement.dataset.theme = "light";
    await waitFor(() => expect(images()).toHaveLength(0));
    expect(screen.getByRole("button", { name: "Partecipa gratis" })).toBeEnabled();
  });

  it("does not bypass the ordinary Eldorado requirements at the end of the game", () => {
    render(<EventsView state={createFinaleGame()} onStart={vi.fn()} />);
    expect(screen.queryByText("Avvia il finale")).toBeNull();
    expect(screen.queryByText("Eldorado")).toBeNull();
  });

  it("does not start the shared clock without running events or cooldowns", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000);
    const intervalSpy = vi.spyOn(window, "setInterval");

    render(<EventsView state={createInitialState(1_000)} onStart={() => undefined} />);

    expect(intervalSpy).not.toHaveBeenCalled();
  });

  it("does not render completed activity history", () => {
    const initial = createInitialState(1_000);
    const event: AcquisitionEvent = {
      id: "activity-without-contacts",
      definitionId: "park-sparring",
      title: "Attività storica",
      location: "Centro di Genova",
      startedAt: 2_000,
      resolvesAt: 3_000,
      cost: 0,
      peopleMet: 0,
      demonstrationsGiven: 0,
      contactReward: 0,
      membersUsed: 0,
      equipmentUsed: 0,
      wearAdded: 0,
      status: "completed",
    };

    render(
      <EventsView state={{ ...initial, acquisitionEvents: [event] }} onStart={() => undefined} />,
    );

    expect(screen.queryByRole("heading", { name: "Attività completate" }))
      .not.toBeInTheDocument();
    expect(screen.queryByText("Attività storica")).not.toBeInTheDocument();
  });

  it("starts with only flyering and sea kata at very low potential", () => {
    render(<EventsView state={createInitialState(1_000)} onStart={() => undefined} />);

    expect(screen.getAllByText("Resa: molto bassa")).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Volantinaggio" })).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Kata contro le onde del mare" }),
    ).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Sparring al parco" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Lezioni all'aperto" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Prossimo sblocco:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Previsione:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/persone →/)).not.toBeInTheDocument();
  });

  it("shows the wear a Kata adds before starting it", () => {
    const initial = createInitialState(1_000);
    const state = {
      ...initial,
      school: { ...initial.school, activeMembers: 5, euros: 100 },
      equipment: { ...initial.equipment, availableSwords: 6 },
    };
    render(<EventsView state={state} onStart={() => undefined} />);

    const kata = screen
      .getByRole("heading", { name: "Kata contro le onde del mare" })
      .closest(".event-row");
    expect(kata).toHaveTextContent("50,00 € · 10 secondi · +10 usura");
    const flyering = screen
      .getByRole("heading", { name: "Volantinaggio" })
      .closest(".event-row");
    expect(flyering).toHaveTextContent("Gratis · 5 secondi");
    expect(flyering).not.toHaveTextContent("usura");
  });

  it("shows the five-second duration only while the Events tutorial is pending", () => {
    const initial = createInitialState(1_000);
    const { rerender } = render(<EventsView state={initial} onStart={() => undefined} />);
    const tutorialRow = screen
      .getByRole("heading", { name: "Volantinaggio" })
      .closest("article");
    expect(within(tutorialRow!).getByText("5 secondi")).toBeVisible();
    expect(tutorialRow).toHaveAttribute("data-tutorial-region", "park-sparring-event");
    expect(within(tutorialRow!).getByRole("button", { name: "Partecipa gratis" })).toHaveAttribute(
      "data-tutorial-region",
      "park-sparring-action",
    );

    rerender(
      <EventsView
        state={{
          ...initial,
          tutorial: {
            completedSceneIds: ["first-event"],
            skippedSceneIds: [],
          },
        }}
        onStart={() => undefined}
      />,
    );
    const normalRow = screen.getByRole("heading", { name: "Volantinaggio" }).closest("article");
    expect(within(normalRow!).getByText("10 secondi")).toBeVisible();
  });

  it("reveals higher potential events as the school gains members", () => {
    const initial = createInitialState(1_000);
    render(
      <EventsView
        state={{
          ...initial,
          school: {
            ...initial.school,
            activeMembers: 60,
            peakActiveMembers: 60,
            fame: 200,
          },
        }}
        onStart={() => undefined}
      />,
    );

    expect(screen.getByRole("heading", { name: "Mele Comics" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "CairoMix" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "CogoComix" })).toBeVisible();
    expect(screen.getByText("Resa: alta")).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Burtomics" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Fama della scuola/)).not.toBeInTheDocument();
  });

  it("keeps events unlocked when current members fall below the fame record", () => {
    const initial = createInitialState(1_000);
    render(
      <EventsView
        state={{
          ...initial,
          school: {
            ...initial.school,
            activeMembers: 70,
            peakActiveMembers: 70,
            fame: 250,
          },
        }}
        onStart={() => undefined}
      />,
    );

    expect(screen.getByRole("heading", { name: "Burtomics" })).toBeVisible();
  });

  it("shows members and swords available for concurrent events", () => {
    const initial = createInitialState(1_000);
    const running: AcquisitionEvent = {
      id: "running-public-demo",
      definitionId: "public-demo",
      title: "Dimostrazione pubblica",
      location: "Piazza De Ferrari",
      startedAt: Date.now(),
      resolvesAt: Date.now() + 45_000,
      cost: 80,
      peopleMet: 10,
      demonstrationsGiven: 4,
      contactReward: 1,
      membersUsed: 2,
      equipmentUsed: 4,
      wearAdded: 8,
      status: "running",
    };

    render(
      <EventsView
        state={{
          ...initial,
          school: { ...initial.school, activeMembers: 5 },
          equipment: { ...initial.equipment, availableSwords: 2 },
          acquisitionEvents: [running],
        }}
        onStart={() => undefined}
      />,
    );

    expect(screen.getByText("3 iscritti liberi su 5")).toBeVisible();
    const equipmentPanel = screen.getByRole("region", {
      name: "Risorse disponibili per gli eventi",
    });
    expect(within(equipmentPanel).getByText("2 spade pronte su 6")).toBeVisible();
  });

  it("offers cancellation for a running event", () => {
    const initial = createInitialState(1_000);
    const event: AcquisitionEvent = {
      id: "running-public-demo",
      definitionId: "public-demo",
      title: "Dimostrazione pubblica",
      location: "Piazza De Ferrari",
      startedAt: 2_000,
      resolvesAt: 47_000,
      cost: 120,
      peopleMet: 10,
      demonstrationsGiven: 4,
      contactReward: 3,
      membersUsed: 2,
      equipmentUsed: 4,
      wearAdded: 10,
      status: "running",
    };
    const onCancel = vi.fn();

    render(
      <EventsView
        state={{ ...initial, acquisitionEvents: [event] }}
        onStart={() => undefined}
        onCancel={onCancel}
      />,
    );

    const cancel = screen.getByRole("button", { name: /^Annulla · \d+:\d{2}$/ });
    // At rest the button says «In corso»; «Annulla» is the hover label.
    expect(cancel.querySelector(".event-action-text:not(.event-action-cancel)")).toHaveTextContent(/^In corsofinisce tra/);
    expect(cancel.querySelector(".event-action-cancel")).toHaveTextContent("Annulla");
    fireEvent.click(cancel);

    expect(onCancel).toHaveBeenCalledWith(event.id);
  });

  it("shows a realtime cooldown and disables the event action", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000);
    const initial = createInitialState(1_000);
    const now = Date.now();

    render(
      <EventsView
        state={{
          ...initial,
          activities: {
            eventCooldowns: {
              "park-sparring": {
                kind: "realtime",
                startedAt: now,
                availableAt: now + 5_000,
              },
            },
          },
        }}
        onStart={() => undefined}
      />,
    );

    expect(screen.getByRole("button", { name: "Di nuovo tra 5 secondi" })).toBeDisabled();
    // The wait drains the button from full to empty.
    const cooldownFill = screen
      .getByRole("button", { name: "Di nuovo tra 5 secondi" })
      .querySelector(".event-action-fill.is-cooldown");
    expect(cooldownFill).toHaveStyle({ "--progress-shift": "0%" });
  });

  it("shows calendar cooldowns in game months", () => {
    const initial = createInitialState(1_000);

    render(
      <EventsView
        state={{
          ...initial,
          school: {
            ...initial.school,
            activeMembers: 20,
            fame: 50,
            nextFeeAt: Date.now() + 60_000,
          },
          activities: {
            eventCooldowns: {
              "local-event": {
                kind: "calendar",
                startedMonthPosition: initial.school.currentMonth,
                availableAtMonth: initial.school.currentMonth + 3,
              },
            },
          },
        }}
        onStart={() => undefined}
      />,
    );

    expect(screen.getByRole("button", { name: "Di nuovo tra 3 mesi" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Di nuovo tra 3 mesi" }).querySelector(".event-action-fill"),
    ).not.toBeNull();
  });

  it("marks damaged swords as unavailable until maintenance", () => {
    const initial = createInitialState(1_000);
    render(
      <EventsView
        state={{
          ...initial,
          school: {
            ...initial.school,
            activeMembers: 10,
            peakActiveMembers: 10,
            fame: 10,
            euros: 240,
          },
          equipment: { ...initial.equipment, availableSwords: 5, damagedSwords: 1 },
        }}
        onStart={() => undefined}
      />,
    );

    const equipmentPanel = screen.getByRole("region", {
      name: "Risorse disponibili per gli eventi",
    });
    expect(within(equipmentPanel).getByText("5 spade pronte su 6")).toBeVisible();
    expect(screen.getByText("1 spada rotta. Riparala dal menu Spade.")).toBeVisible();
    expect(within(equipmentPanel).queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows no swords available when every sword is damaged", () => {
    const initial = createInitialState(1_000);
    render(
      <EventsView
        state={{
          ...initial,
          equipment: { ...initial.equipment, availableSwords: 0, wear: 0, damagedSwords: 6 },
        }}
        onStart={() => undefined}
      />,
    );

    const equipmentPanel = screen.getByRole("region", {
      name: "Risorse disponibili per gli eventi",
    });
    expect(within(equipmentPanel).getByText("0 spade pronte su 6")).toBeVisible();
    expect(screen.getByText("6 spade rotte. Riparale dal menu Spade.")).toBeVisible();
  });

  it("does not show calendar date boxes in the event list", () => {
    const { container } = render(
      <EventsView state={createInitialState(1_000)} onStart={() => undefined} />,
    );

    expect(container.querySelector(".event-date")).not.toBeInTheDocument();
    expect(screen.queryByText("OGGI")).not.toBeInTheDocument();
    expect(screen.queryByText("18:30")).not.toBeInTheDocument();
  });
});
