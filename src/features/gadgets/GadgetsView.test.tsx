import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/initialState";
import type { GadgetProductState, GadgetRarityState, GameState } from "../../game/types";
import { PHONE_QUERY } from "../../shared/usePhone";
import { GadgetProductArtwork } from "./GadgetArtwork";
import { GadgetsView } from "./GadgetsView";

vi.mock("./GadgetArtwork", () => ({
  GadgetProductArtwork: vi.fn(({ productId }: { productId: string }) => (
    <div data-testid={`gadget-artwork-${productId}`} />
  )),
  GadgetProcessArtwork: ({ productId }: { productId: string }) => (
    <div data-testid={`gadget-process-artwork-${productId}`} />
  ),
  GadgetBenchArtwork: () => <div data-testid="gadget-workshop-artwork" />,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const handlers = () => ({
  onStartProject: vi.fn(),
  onStartRevision: vi.fn(),
  onQueue: vi.fn(),
  onEditQueue: vi.fn(),
  onStartMinigame: vi.fn(),
  onSkipMinigame: vi.fn(),
  onCompleteMinigame: vi.fn(),
  onDismissMinigameResult: vi.fn(),
});

function unlockedState(): GameState {
  const initial = createInitialState(1_000, "Manager");
  return {
    ...initial,
    school: {
      ...initial.school,
      activeMembers: 2_000,
      peakActiveMembers: 2_000,
      euros: 50_000,
    },
    unlocks: { ...initial.unlocks, gadget: true },
    gadgets: {
      ...initial.gadgets,
      products: {
        ...initial.gadgets.products,
        wristband: { ...initial.gadgets.products.wristband, unlocked: true },
      },
    },
  };
}

function withCommonRarity(
  product: GadgetProductState,
  rarity: Partial<GadgetRarityState>,
  productState: Partial<GadgetProductState> = {},
): GadgetProductState {
  return {
    ...product,
    ...productState,
    rarities: {
      ...product.rarities,
      common: {
        ...product.rarities.common,
        unlocked: true,
        ...rarity,
      },
    },
  };
}

function runningMinigameState(): GameState {
  const initial = unlockedState();
  return {
    ...initial,
    gadgets: {
      ...initial.gadgets,
      minigame: {
        productId: "wristband",
        kind: "development",
        rarity: "common",
        seed: 123,
        previousQuality: 0,
        status: "running",
      },
    },
  };
}

function openPolsino() {
  fireEvent.click(screen.getByRole("button", { name: "Dettagli e varianti di Polsino" }));
}

describe("GadgetsView desktop", () => {
  it("separates current sales from the average and lets the player manage a waiting order", () => {
    const state = unlockedState();
    const actions = handlers();
    const onOpenStaff = vi.fn();
    state.gadgets.monthlyRevenue.units = 8;
    state.gadgets.monthlyRevenue.recentUnits = [6, 0, 9];
    state.gadgets.monthlyRevenue.recentIncome = [600, 0, 900];
    state.gadgets.activeWorks = [{ productId: "keychain", kind: "development", rarity: "common", completedWorkMs: 1 }];
    const view = render(<GadgetsView state={state} onOpenStaff={onOpenStaff} {...actions} />);
    expect(screen.getByText("8 pz")).toBeVisible();
    expect(screen.getByText("5 pz")).toBeVisible();
    expect(screen.getByText("Ricavi medi al mese")).toHaveTextContent(/500\s*€/);
    expect(screen.getByText("Ultimi 3 mesi conclusi")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Collaboratori assegnati ai Gadget · 0/ }));
    expect(onOpenStaff).toHaveBeenCalledOnce();
    const card = within(screen.getByRole("article", { name: "Polsino" }));
    fireEvent.click(card.getByRole("button", { name: /Accoda progetto/ }));
    const order = { productId: "wristband", kind: "development", rarity: "common" } as const;
    expect(actions.onQueue).toHaveBeenCalledExactlyOnceWith(order);
    expect(actions.onStartProject).not.toHaveBeenCalled();
    const queued = { ...state, gadgets: { ...state.gadgets, workQueue: [order] } };
    view.rerender(<GadgetsView state={queued} onOpenStaff={onOpenStaff} {...actions} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "1 in coda" }));
    expect(screen.getByRole("dialog", { name: "Coda di lavoro" })).toHaveTextContent("In attesa di collaboratori");
    fireEvent.click(screen.getByRole("button", { name: "Togli Polsino dalla coda" }));
    expect(actions.onEditQueue).toHaveBeenCalledExactlyOnceWith("wristband", "remove");
  });

  it("shows all variants and the price on each card and starts work only on request", () => {
    const state = unlockedState();
    state.gadgets.products.keychain.unlocked = true;
    state.gadgets.products.wristband = withCommonRarity(state.gadgets.products.wristband,
      { quality: 75, unitsSold: 123, totalProfit: 1845 },
      { projectPurchased: true, prototypeCompleted: true, accepted: true });
    state.gadgets.monthlyRevenue.totals.wristband = 90;
    const actions = handlers();
    render(<GadgetsView state={state} {...actions} />);
    const card = screen.getByRole("article", { name: "Polsino" });
    const product = within(card);
    expect(product.getByText("75%")).toBeVisible();
    expect(product.getByText("123")).toBeVisible();
    expect(product.getByText(/90\s*€/)).toBeVisible();
    expect(product.getByRole("progressbar", { name: /Possibilità di salto a Raro/ })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Scegli lavoro" }));
    expect(card).toHaveClass("is-choice");
    fireEvent.change(screen.getByLabelText("Ordina catalogo"), { target: { value: "revenue" } });
    expect(screen.getAllByRole("article")[0]).toBe(card);
    expect(actions.onStartRevision).not.toHaveBeenCalled();
    fireEvent.click(product.getByRole("button", { name: /Migliora qualità · 500/ }));
    expect(actions.onStartRevision).toHaveBeenCalledExactlyOnceWith("wristband");
  });

  it("keeps the quick test and only offers the ready test on its own card", () => {
    const state = runningMinigameState();
    state.gadgets.minigame!.status = "ready";
    state.gadgets.products.keychain.unlocked = true;
    state.school.euros = 0;
    const actions = handlers();
    render(<GadgetsView state={state} {...actions} />);
    expect(screen.getByRole("button", { name: "Avvia collaudo" })).toBeVisible();
    const keychain = within(screen.getByRole("article", { name: "Portachiavi" }));
    expect(keychain.getByRole("button", { name: /Avvia progetto/ })).toBeDisabled();
    expect(keychain.queryByRole("button", { name: "Collauda" })).toBeNull();
    const product = within(screen.getByRole("article", { name: "Polsino" }));
    expect(product.getByRole("button", { name: /Salta/ })).toHaveAccessibleDescription(/50%/);
    fireEvent.click(product.getByRole("button", { name: "Collauda" }));
    expect(actions.onStartMinigame).toHaveBeenCalledExactlyOnceWith("wristband");
  });
});

describe("GadgetsView mobile", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === PHONE_QUERY }));
  });

  it("rerenders only the product card whose compact data changed", () => {
    const state = unlockedState();
    const actions = handlers();
    const view = render(<GadgetsView state={state} {...actions} />);
    const artwork = vi.mocked(GadgetProductArtwork);
    artwork.mockClear();
    const updatedWristband = {
      ...state.gadgets.products.wristband,
      rarities: {
        ...state.gadgets.products.wristband.rarities,
        common: {
          ...state.gadgets.products.wristband.rarities.common,
          unitsSold: 1,
        },
      },
    };

    view.rerender(
      <GadgetsView
        state={{
          ...state,
          contacts: Array.from({ length: 1_000 }, (_, index) => ({
            ...state.contacts[0],
            id: `stress-contact-${index}`,
          })),
          gadgets: {
            ...state.gadgets,
            products: {
              ...state.gadgets.products,
              wristband: updatedWristband,
            },
          },
        }}
        {...actions}
      />,
    );

    expect(artwork).toHaveBeenCalledTimes(1);
    expect(artwork.mock.calls[0][0]).toMatchObject({ productId: "wristband" });
  });

  it("shows the compact catalog information and starts the paid Polsino project", () => {
    const actions = handlers();
    render(<GadgetsView state={unlockedState()} {...actions} />);

    expect(screen.getByText("200")).toBeVisible();
    openPolsino();
    expect(actions.onStartProject).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Pubblico", { exact: false, selector: "summary" }));
    // Products whose requirement is not met yet stay hidden.
    expect(screen.queryByText("Tazza")).not.toBeInTheDocument();
    expect(screen.getByText(/vendite extra per regali, sostituzioni e acquisti ripetuti/)).toBeVisible();
    expect(screen.getByText(/Non consumano il pubblico che diventerà raggiungibile/)).toBeVisible();
    expect(screen.queryByText(/recupero|margine|proiezione/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Avvia progetto/ }));
    expect(actions.onStartProject).toHaveBeenCalledWith("wristband");
  });

  it("shows only sold units and earned profit for an accepted product", () => {
    const initial = unlockedState();
    const selling: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            initial.gadgets.products.wristband,
            { quality: 75, unitsSold: 123, totalProfit: 1_845 },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
        },
      },
    };

    render(<GadgetsView state={selling} {...handlers()} />);
    openPolsino();

    expect(screen.getByRole("columnheader", { name: "Vendute" })).toBeVisible();
    expect(screen.getByText("123")).toBeVisible();
    expect(screen.getByText("Ricavi totali")).toBeVisible();
    expect(screen.getByRole("cell", { name: /1\.845/ })).toBeVisible();
    expect(screen.getByRole("cell", { name: /75%/ })).toBeVisible();
  });

  it("stamps a mastered rarity and replays its collaudo for fun without touching the save", () => {
    const initial = unlockedState();
    const mastered: GameState = {
      ...initial,
      network: { ...initial.network, gadgetMastery: { wristband: ["common"] } },
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            initial.gadgets.products.wristband,
            { quality: 100 },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
        },
      },
    };
    const actions = handlers();
    const onPracticeRunningChange = vi.fn();
    render(<GadgetsView state={mastered} {...actions} onPracticeRunningChange={onPracticeRunningChange} />);

    openPolsino();
    fireEvent.click(screen.getByRole("button", { name: /Maestria Comune · Rigioca per allenarti/ }));
    expect(screen.getByText("Prova libera · Comune")).toBeVisible();
    expect(onPracticeRunningChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole("button", { name: "Pausa collaudo" }));
    fireEvent.click(screen.getByRole("button", { name: "Abbandona il tentativo" }));
    expect(screen.getByText(/solo per il gusto di farla/)).toBeVisible();
    expect(onPracticeRunningChange).toHaveBeenLastCalledWith(false);
    fireEvent.click(screen.getByRole("button", { name: "Chiudi" }));

    expect(screen.queryByText("Prova libera")).toBeNull();
    expect(actions.onCompleteMinigame).not.toHaveBeenCalled();
    expect(actions.onStartMinigame).not.toHaveBeenCalled();
  });

  it("keeps the best quality after a worse revision result", () => {
    const initial = unlockedState();
    const result: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        minigame: {
          productId: "wristband",
          kind: "revision",
          rarity: "common",
          seed: 123,
          previousQuality: 75,
          status: "result",
          score: 20,
        },
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            initial.gadgets.products.wristband,
            { quality: 75 },
            { projectPurchased: true, prototypeCompleted: true },
          ),
        },
      },
    };

    render(<GadgetsView state={result} {...handlers()} />);

    expect(screen.getByRole("dialog", { name: /Polsino/ })).toBeVisible();
    expect(screen.getByText("20%")).toBeVisible();
    expect(screen.getByText("La qualità massima resta al 75%.")).toBeVisible();
  });

  it("shows one row per unlocked rarity and improves only the highest one", () => {
    const initial = unlockedState();
    const common = withCommonRarity(
      initial.gadgets.products.wristband,
      { quality: 100, unitsSold: 180, totalProfit: 3_600 },
      { projectPurchased: true, prototypeCompleted: true, accepted: true },
    );
    const selling: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: {
            ...common,
            rarities: {
              ...common.rarities,
              rare: {
                ...common.rarities.rare,
                unlocked: true,
                quality: 64,
                unitsSold: 30,
                totalProfit: 480,
              },
            },
          },
        },
      },
    };

    render(<GadgetsView state={selling} {...handlers()} />);
    openPolsino();

    expect(screen.getByText("Comune")).toBeVisible();
    expect(screen.getByRole("rowheader", { name: "Raro" })).toBeVisible();
    expect(screen.getByRole("cell", { name: /64%/ })).toBeVisible();
    expect(screen.getByRole("button", { name: /Migliora qualità.*625/ })).toBeVisible();
    expect(document.querySelector(".gadget-row.rarity-rare")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Probabilità di salto Ultra Raro 18%/ })).toBeVisible();
  });

  it("shows the chance and the score threshold before buying a revision", () => {
    const initial = unlockedState();
    const product = withCommonRarity(
      initial.gadgets.products.wristband,
      { quality: 93, unitsSold: 163 },
      { projectPurchased: true, prototypeCompleted: true, accepted: true },
    );
    const selling: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: { ...initial.gadgets.products, wristband: product },
      },
    };

    render(<GadgetsView state={selling} {...handlers()} />);
    expect(screen.getByText("38,5%")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /^Polsino.*Probabilità di salto Raro 38,5%/ }));
    expect(screen.getByText(/almeno il 50%/)).toBeVisible();
    expect(screen.getByRole("complementary", { name: "Azioni Gadget" })).toHaveTextContent("Migliora qualità");
    expect(screen.queryByRole("table")).toBeNull();
    openPolsino();
    expect(screen.getByText(/Rhythm Gamer/)).toBeVisible();
    expect(screen.getAllByText("38,5%")).toHaveLength(1);
  });

  it("keeps the phone bar from paid revision to test and ignores an accidental second tap after skipping", () => {
    const state = unlockedState();
    const actions = handlers();
    state.gadgets.products.wristband = withCommonRarity(state.gadgets.products.wristband,
      { quality: 50, unitsSold: 12 }, { projectPurchased: true, prototypeCompleted: true, accepted: true });
    const view = render(<GadgetsView state={state} {...actions} />);
    fireEvent.click(screen.getByRole("button", { name: /^Polsino.*Qualità 50%.*Probabilità di salto Raro 13,5%/ }));
    const bar = within(screen.getByRole("complementary", { name: "Azioni Gadget" }));
    fireEvent.click(bar.getByRole("button", { name: /Migliora qualità · 500/ }));
    expect(actions.onStartRevision).toHaveBeenCalledExactlyOnceWith("wristband");

    const work = { productId: "wristband", kind: "revision", rarity: "common", opportunityRarity: "rare" } as const;
    view.rerender(<GadgetsView {...actions} state={{ ...state, gadgets: { ...state.gadgets,
      activeWorks: [{ ...work, completedWorkMs: 12000 }] } }} />);
    expect(bar.getByText("Revisione in corso")).toBeVisible();
    expect(screen.queryByText("Probabilità di salto")).toBeNull();
    expect(screen.queryByText(/Raro/)).toBeNull();

    view.rerender(<GadgetsView {...actions} state={{ ...state, gadgets: { ...state.gadgets,
      minigame: { ...work, status: "ready", seed: 123, previousQuality: 50 } } }} />);
    expect(bar.getByRole("button", { name: "Avvia collaudo" })).toBeVisible();
    expect(screen.getAllByRole("button", { name: /Salta/ })).toHaveLength(1);
    expect(screen.queryByText(/Raro/)).toBeNull();
    fireEvent.click(bar.getByRole("button", { name: "Salta · 50%" }));
    expect(actions.onSkipMinigame).toHaveBeenCalledExactlyOnceWith("wristband");
    view.rerender(<GadgetsView {...actions} state={state} />);
    fireEvent.click(bar.getByRole("button", { name: /Migliora qualità/ }), { detail: 2 });
    expect(actions.onStartRevision).toHaveBeenCalledTimes(1);
  });

  it("stops offering a higher rarity at the obtainable maximum", () => {
    const initial = unlockedState();
    const product = withCommonRarity(
      initial.gadgets.products.wristband,
      { quality: 100 },
      { projectPurchased: true, prototypeCompleted: true, accepted: true },
    );
    const withLegendaryQuality = (quality: number): GameState => ({
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: {
            ...product,
            rarities: {
              ...product.rarities,
              rare: { ...product.rarities.rare, unlocked: true, quality: 100 },
              "ultra-rare": {
                ...product.rarities["ultra-rare"],
                unlocked: true,
                quality: 100,
              },
              legendary: {
                ...product.rarities.legendary,
                unlocked: true,
                quality,
              },
            },
          },
        },
      },
    });
    const actions = handlers();
    const view = render(<GadgetsView state={withLegendaryQuality(99)} {...actions} />);
    openPolsino();
    const productCard = screen.getByRole("button", { name: /^Polsino/ }).closest("article");

    expect(productCard).toHaveClass("rarity-legendary");
    expect(screen.queryByText("Probabilità di salto")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Migliora qualità/ })).toBeVisible();
    expect(screen.queryByText(/Leggendario Segreto/)).not.toBeInTheDocument();

    view.rerender(<GadgetsView state={withLegendaryQuality(100)} {...actions} />);

    expect(screen.queryByText("Probabilità di salto")).not.toBeInTheDocument();
    expect(screen.getByText("Qualità massima", { selector: "strong" })).toBeVisible();
  });

  it("announces the offered rarity in the rhythm game without showing its chance", () => {
    const initial = unlockedState();
    const product = withCommonRarity(
      initial.gadgets.products.wristband,
      { quality: 80, unitsSold: 200 },
      { projectPurchased: true, prototypeCompleted: true, accepted: true },
    );
    const running: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: { ...initial.gadgets.products, wristband: product },
        minigame: {
          productId: "wristband",
          kind: "revision",
          rarity: "common",
          opportunityRarity: "rare",
          seed: 123,
          previousQuality: 80,
          status: "running",
        },
      },
    };

    render(<GadgetsView state={running} {...handlers()} />);

    expect(screen.getByText("Occasione: Raro")).toBeVisible();
    expect(screen.getByRole("dialog", { name: "Polsino" })).toHaveClass("rarity-rare");
    expect(screen.getByTestId("gadget-process-artwork-wristband")).toBeInTheDocument();
    expect(screen.getByText("Concept")).toBeVisible();
    expect(screen.getByText("Bozza")).toBeVisible();
    expect(screen.getByText("Render 3D")).toBeVisible();
    expect(screen.getByText("Prototipo")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Corsia 1: ← oppure A" }).querySelector("svg"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/probabilità/i)).not.toBeInTheDocument();
  });

  it("keeps the rhythm controls visible after a transient blur on touch devices", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query === "(hover: none) and (pointer: coarse)",
      })),
    );
    render(<GadgetsView state={runningMinigameState()} {...handlers()} />);
    fireEvent(window, new Event("blur"));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Corsia/ })).toHaveLength(4);
  });

  it("still pauses the touch rhythm game when the page is actually hidden", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query === "(hover: none) and (pointer: coarse)",
      })),
    );
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");

    render(<GadgetsView state={runningMinigameState()} {...handlers()} />);
    fireEvent(document, new Event("visibilitychange"));

    expect(screen.getByRole("alertdialog", { name: "Scheda non attiva" })).toBeVisible();
  });
  it("offers «Salta» next to a ready collaudo", () => {
    const state = unlockedState();
    const actions = handlers();
    render(<GadgetsView
      {...actions}
      state={{
        ...state,
        gadgets: {
          ...state.gadgets,
          products: {
            ...state.gadgets.products,
            wristband: { ...state.gadgets.products.wristband, projectPurchased: true },
          },
          minigame: {
            productId: "wristband",
            kind: "development",
            rarity: "common",
            seed: 1,
            previousQuality: 0,
            status: "ready",
          },
        },
      }}
    />);
    fireEvent.click(screen.getByRole("button", { name: "Salta · 50%" }));
    expect(actions.onSkipMinigame).toHaveBeenCalledWith("wristband");
    expect(actions.onStartMinigame).not.toHaveBeenCalled();
  });

  it("shows a Gadget di carriera not back yet as «In arrivo» with the sales still missing", () => {
    const state = unlockedState();
    const keychain = state.gadgets.products.keychain;
    render(<GadgetsView {...handlers()} state={{
      ...state,
      network: { ...state.network, gadgetBest: { "sticker-set": { common: 80 } } },
      gadgets: {
        ...state.gadgets,
        products: {
          ...state.gadgets.products,
          keychain: withCommonRarity(keychain, { unlocked: true, quality: 100, unitsSold: 18 }, {
            unlocked: true, projectPurchased: true, prototypeCompleted: true, accepted: true,
          }),
        },
      },
    }} />);
    expect(screen.getByText("Sbloccato tra 82 vendite di Portachiavi")).toBeTruthy();
    expect(screen.getByText("Set di Adesivi")).toBeTruthy();
    // Never on sale before: still hidden, no spoilers.
    expect(screen.queryByText("Tazza")).toBeNull();
  });

  it("explains the first spend, separates staff management and keeps an unfunded project disabled", () => {
    const state = unlockedState();
    state.gadgets.products.wristband.unlocked = false;
    state.gadgets.products.keychain.unlocked = true;
    state.school.euros = 750;
    const actions = handlers();
    const staff = vi.fn();
    const view = render(<GadgetsView state={state} {...actions} onOpenStaff={staff} />);
    expect(screen.getByText("Crea il primo Portachiavi")).toBeVisible();
    expect(screen.getByText(/Mancano 250/)).toBeVisible();
    expect(screen.getByRole("button", { name: /Avvia progetto · 1\.000/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Gestisci Collaboratori" }));
    expect(staff).toHaveBeenCalledOnce();
    expect(actions.onStartProject).not.toHaveBeenCalled();
    view.rerender(<GadgetsView {...actions} state={{ ...state, school: { ...state.school, euros: 1000 } }} />);
    fireEvent.click(screen.getByRole("button", { name: /Avvia progetto · 1\.000/ }));
    expect(actions.onStartProject).toHaveBeenCalledWith("keychain");
  });

  it("keeps the selected row when a test arrives and does not expose a paid opportunity", () => {
    const state = unlockedState();
    const actions = handlers();
    const view = render(<GadgetsView state={state} {...actions} />);
    openPolsino();
    const ready = { ...runningMinigameState().gadgets.minigame!, productId: "keychain" as const,
      kind: "revision" as const, status: "ready" as const, opportunityRarity: "rare" as const };
    const next = {
      ...state,
      upgrades: { ...state.upgrades, multitasking: 1 },
      gadgets: { ...state.gadgets, minigame: ready, minigameQueue: [{ ...ready, productId: "mug" as const }],
        activeWorks: [{ productId: "tshirt" as const, kind: "revision" as const,
          rarity: "common" as const, completedWorkMs: 180000 }] },
    };
    view.rerender(<GadgetsView state={next} {...actions} />);
    expect(screen.getByRole("region", { name: "Dettaglio Polsino" })).toBeVisible();
    expect(screen.getByText("1 altro collaudo")).toBeVisible();
    expect(screen.getByRole("progressbar", { name: "Avanzamento Maglietta" })).toHaveAttribute("aria-valuenow", "10");
    expect(screen.getByText("Scegli lavoro")).toBeVisible();
    expect(screen.queryByText(/Occasione Raro/)).toBeNull();
    expect(screen.getByRole("button", { name: /Salta · 50/ })).toHaveAccessibleDescription(/qualità migliore/);
    fireEvent.click(screen.getByRole("button", { name: "Avvia collaudo" }));
    expect(actions.onStartMinigame).toHaveBeenCalledWith("keychain");
  });

  it("warns about a free return before a paid attempt, including extra sales", () => {
    const state = unlockedState();
    state.gadgets.products.wristband = withCommonRarity(state.gadgets.products.wristband,
      { quality: 100, unitsSold: 23, extraUnitsSold: 5 },
      { projectPurchased: true, prototypeCompleted: true, accepted: true });
    state.network.gadgetBest = { wristband: { rare: 63 } };
    const actions = handlers();
    render(<GadgetsView state={state} {...actions} />);
    openPolsino();
    expect(screen.getByText(/Tra 2 vendite torna gratis Polsino · Raro/)).toBeVisible();
    expect(screen.getByText(/Ancora 77 vendite/)).toBeVisible();
    expect(screen.queryByText("Tazza")).toBeNull();
    expect(screen.getByText("27%")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Tenta Raro · 500/ }));
    expect(actions.onStartRevision).toHaveBeenCalledWith("wristband");
  });

  it("orders by this month on demand, leaving rows in place until the next sort", () => {
    const state = unlockedState();
    const actions = handlers();
    state.gadgets.products.keychain.unlocked = true;
    state.gadgets.monthlyRevenue.totals.wristband = 90;
    const view = render(<GadgetsView state={state} {...actions} />);
    const top = () => screen.getAllByRole("article")[0];
    expect(top()).toHaveTextContent("Portachiavi");
    fireEvent.change(screen.getByLabelText("Ordina catalogo"), { target: { value: "revenue" } });
    expect(top()).toHaveTextContent("Polsino");
    const updated = { ...state, gadgets: { ...state.gadgets, monthlyRevenue: {
      ...state.gadgets.monthlyRevenue, totals: { ...state.gadgets.monthlyRevenue.totals, keychain: 105 },
    } } };
    view.rerender(<GadgetsView state={updated} {...actions} />);
    expect(top()).toHaveTextContent("Polsino");
    fireEvent.click(screen.getByLabelText("Bottega delle Onde · Statistiche e collaboratori"));
    expect(screen.getByText(/195\s*€/)).toBeVisible();
    fireEvent.click(screen.getByText("Riordina"));
    expect(top()).toHaveTextContent("Portachiavi");
    view.rerender(<GadgetsView {...actions} state={{ ...updated, school: { ...state.school, currentMonth: 10 } }} />);
    expect(screen.queryByText(/195\s*€/)).toBeNull();
  });
});
