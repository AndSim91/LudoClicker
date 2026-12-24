import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ACQUISITION_EVENTS } from "../../content/events";
import { createInitialState } from "../../game/engine";
import { startAcquisitionEvent } from "../../game/eventFlow";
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
  it("mantiene un elenco compatto e mostra i dati aggiornati solo toccando il titolo", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const state = createInitialState(1_000);
    state.school.fame = 10;
    const onStart = vi.fn();
    const onDialogOpenChange = vi.fn();
    const { container, rerender } = render(
      <EventsView state={state} onStart={onStart} onDialogOpenChange={onDialogOpenChange} />,
    );
    expect(container.querySelector(".event-list")).toHaveAttribute("data-layout", "list");
    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(screen.queryByRole("meter")).toBeNull();
    const title = screen.getByRole("button", { name: "Volantinaggio" });
    fireEvent.click(title);
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("Centro di Genova")).toBeVisible();
    expect(dialog.getByRole("meter", { name: "Potenziale" })).toHaveAttribute("aria-valuetext", "Molto basso");
    expect(dialog.getByRole("meter", { name: "Usura" })).toHaveAttribute("aria-valuenow", "0");
    expect(onDialogOpenChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(dialog.getByRole("button", { name: "Chiudi" }));
    expect(onDialogOpenChange).toHaveBeenLastCalledWith(false);
    expect(onStart).not.toHaveBeenCalled();

    const lesson = screen.getByRole("button", { name: "Lezioni all'aperto" });
    fireEvent.click(lesson);
    const wear = screen.getByRole("meter", { name: "Usura" });
    expect(wear).toHaveAttribute("aria-valuenow", "3");
    expect(wear).toHaveAttribute("aria-valuetext", "+30");
    const next = {
      ...state,
      school: { ...state.school, fame: 15 },
      upgrades: { ...state.upgrades, "all-fixed": 5 },
    };
    rerender(<EventsView state={next} onStart={onStart} onDialogOpenChange={onDialogOpenChange} />);
    expect(wear).toHaveAttribute("aria-valuenow", "2");
    fireEvent.click(screen.getByRole("button", { name: "Chiudi" }));
    expect(container.querySelector(".event-list")).toHaveAttribute("data-layout", "list");
    expect(screen.getAllByRole("article")).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Partecipa gratis" }));
    expect(onStart).toHaveBeenCalledWith("park-sparring");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("spiega gli eventi a pagamento bloccati per debito e lascia attivi quelli gratuiti", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const state = createInitialState(Date.now());
    state.school.euros = 1000;
    state.school.activeMembers = 8;
    state.debt = { principal: 1000, monthsLeft: 0, firstMonth: 1 };
    render(<EventsView state={state} onStart={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Partecipa gratis" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Debito scaduto" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Kata contro le onde del mare" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("saldalo per avviare eventi a pagamento");
  });

  it("conserva il filtro e chiede conferma per copie e interruzioni", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const state = createInitialState(Date.now());
    state.school.euros = 1000;
    state.school.activeMembers = 8;
    state.upgrades["event-multiverse"] = 2;
    const active = startAcquisitionEvent(state, "kata-sea-waves", Date.now());
    const onStart = vi.fn();
    const onCancel = vi.fn();
    render(<EventsView state={active} onStart={onStart} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: "In corso 1" }));
    expect(screen.getAllByRole("article")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Kata contro le onde del mare" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Altra copia/ }));
    expect(screen.getByText("100 €")).toBeVisible();
    expect(screen.getByText("−25%")).toBeVisible();
    expect(onStart).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Avvia copia" }));
    expect(onStart).toHaveBeenCalledWith("kata-sea-waves");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: /^Annulla ·/ }));
    fireEvent.click(screen.getByRole("button", { name: "Continua" }));
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^Annulla ·/ }));
    fireEvent.click(screen.getByRole("button", { name: "Interrompi" }));
    expect(onCancel).toHaveBeenCalledWith(active.acquisitionEvents[0].id);
  });

  it("su mobile anima il Porto anche prima del Consiglio e senza collaboratori in Eventi", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const state = createInitialState(1_000);
    const { container, rerender } = render(<EventsView state={state} onStart={vi.fn()} />);
    const scene = () => container.querySelector(".sector-scene.is-events");
    expect(scene()?.querySelector(".port-event")).toBeInTheDocument();
    expect(scene()).not.toHaveClass("is-idle");
    state.unlocks.collaborators = true;
    state.collaboratorManagement.aggregateViewUnlocked = true;
    rerender(<EventsView state={state} onStart={vi.fn()} />);
    expect(scene()).not.toHaveClass("is-idle");
    document.documentElement.dataset.theme = "light";
    rerender(<EventsView state={state} onStart={vi.fn()} />);
    expect(scene()).toBeNull();
  });

  it("su desktop mostra il porto solo con la gestione dei settori sbloccata in modalità Onde", () => {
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
