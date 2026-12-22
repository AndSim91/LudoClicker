import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LUDODEX_LEGENDARIES } from "../../content/ludowiki";
import { createInitialCollaboratorMastery } from "../../content/mastery";
import { createInitialState } from "../../game/engine";
import { GameStateProvider } from "../../game/GameStateContext";
import type { Contact } from "../../game/types";
import { LudoWikiView } from "./LudoWikiView";
import { getLegendaryDossier } from "./ludodexPresentation";

afterEach(cleanup);

function createAndreaContact(now: number): Contact {
  return {
    id: "ludodex-andrea",
    firstName: "Andrea",
    lastName: "Simonazzi",
    email: "andrea.simonazzi@ludosport.net",
    source: "tournament",
    acquiredAt: now,
    status: "enrolled",
    rarity: "legendary",
    specialProfileId: "andrea-simonazzi",
    forms: ["form-1", "course-x", "form-2"],
    arenaBase: 80,
    styleBase: 70,
    tournamentExperience: 2,
    enrolledMonth: 9,
  };
}

describe("LudoWikiView", () => {
  it("permette di provare armi, Forme e sequenze anche senza iscritti, senza toccare la partita", () => {
    const state = createInitialState(1_000, "Duelli");
    const before = structuredClone(state);
    render(<LudoWikiView state={state} />);
    fireEvent.click(screen.getByRole("tab", { name: "Duelli" }));
    const left = within(screen.getByRole("region", { name: "Atleta A" }));
    fireEvent.change(left.getByLabelText("Tecnica decisiva"), { target: { value: "Fendente alla testa · F1" } });
    fireEvent.click(left.getByRole("button", { name: "Aggiungi tecnica" }));
    fireEvent.change(left.getByLabelText("Tecnica decisiva 2"), { target: { value: "Disarmo" } });
    fireEvent.change(left.getByLabelText("Arma"), { target: { value: "Staffa" } });
    expect(left.getByLabelText("Tecnica decisiva")).toHaveValue("");
    expect(left.getByLabelText("Tecnica decisiva 2")).toHaveValue("Disarmo");
    expect(left.getByRole("button", { name: "Forma 4 Staffa" })).toBeDisabled();
    fireEvent.click(left.getByRole("button", { name: "Prova sequenza" }));
    fireEvent.click(screen.getByRole("button", { name: "0,25×" }));
    fireEvent.click(screen.getByRole("button", { name: "Pausa duello" }));
    expect(screen.getByRole("button", { name: "Riprendi duello" })).toBeVisible();
    expect(state).toEqual(before);
  });

  it("starts with a fully locked Ludodex and never exposes locked names through search", () => {
    const state = createInitialState(1_000, "Verifica UI");
    render(<LudoWikiView state={state} />);

    expect(screen.getByRole("heading", { name: "LudoWiki" })).toBeVisible();
    expect(screen.getByText(`0 / ${LUDODEX_LEGENDARIES.length}`)).toBeVisible();
    expect(screen.getByRole("heading", { name: "Leggendario sconosciuto" })).toBeVisible();
    expect(document.querySelector(".athlete-figure")).toBeNull();
    expect(screen.getAllByText("#001")).toHaveLength(2);
    expect(screen.queryByText("Voce 001")).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: "Cerca nel Ludodex" }), {
      target: { value: "Andrea Simonazzi" },
    });

    expect(screen.getByText("Nessun dossier trovato")).toBeVisible();
    expect(screen.queryByText("Andrea Simonazzi")).not.toBeInTheDocument();
  });

  it("shows a met but never enrolled Leggendario as a partial card (4.2)", () => {
    const initial = createInitialState(1_000, "Verifica UI");
    const state = {
      ...initial,
      legendaryCollaborators: {
        ...initial.legendaryCollaborators,
        encounteredProfileIds: ["andrea-simonazzi" as const],
      },
    };
    render(<LudoWikiView state={state} />);

    expect(screen.getByText(`0 / ${LUDODEX_LEGENDARIES.length}`)).toBeVisible();
    expect(screen.getByRole("heading", { name: "Andrea Simonazzi" })).toBeVisible();
    expect(screen.getByText("Incontrato · mai iscritto")).toBeVisible();
    expect(document.querySelector('.ludodex-row .athlete-portrait [data-hair="topknot"]')).toBeInTheDocument();
    expect(document.querySelector(".ludodex-row .sport-light")).toBeNull();
    expect(document.querySelector('.ludodex-dossier .athlete-full-portrait [data-hair="topknot"] .sport-light.is-long')).toBeInTheDocument();
    expect(screen.queryByText("Arena base")).not.toBeInTheDocument();
  });

  it("distinguishes known names from complete dossiers, including external opponents", () => {
    const state = createInitialState(1_000, "Verifica UI");
    state.legendaryCollaborators.encounteredProfileIds = ["andrea-simonazzi", "eva-parodi", "daniele-maggi"];
    state.legendaryCollaborators.enrolledProfileIds = ["andrea-simonazzi"];
    render(<LudoWikiView state={state} />);

    expect(screen.getByText("Leggendari incontrati").parentElement).toHaveTextContent("Leggendari incontrati3");
    expect(screen.getByText(`1 / ${LUDODEX_LEGENDARIES.length}`)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Incontrati" }));
    expect(screen.getAllByRole("button", { name: /Apri dossier di/ })).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: /Apri dossier di Daniele Maggi/ }));
    expect(document.querySelector('.athlete-full-portrait [data-hair="ringlets"] .sport-light')).toBeInTheDocument();
    expect(screen.getByText(/Sconfiggilo una volta/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Completi" }));
    expect(screen.getAllByRole("button", { name: /Apri dossier di/ })).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "Andrea Simonazzi" })).toBeVisible();
  });

  it("usa il taglio dell'iscritto nel catalogo e nel dossier anche con un contatto più recente", () => {
    const state = createInitialState(1_000, "Verifica UI");
    const enrolled = createAndreaContact(2_000);
    state.legendaryCollaborators.enrolledProfileIds = ["andrea-simonazzi"];
    state.contacts = [
      { ...enrolled, favorite: true, appearance: { hair: "hawk" } },
      { ...createAndreaContact(3_000), id: "altro-contatto", status: "lost" },
    ];
    const { container, rerender } = render(<LudoWikiView state={state} />);
    expect(container.querySelectorAll('.ludodex-layout [data-hair="topknot"]')).toHaveLength(2);
    rerender(<LudoWikiView state={{ ...state, appearancePurchases: ["hair:hawk"] }} />);
    expect(container.querySelector('.ludodex-mark [data-hair="hawk"]')).toBeInTheDocument();
    expect(container.querySelector('.athlete-full-portrait [data-hair="hawk"]')).toBeInTheDocument();
    expect(container.querySelector(".ludodex-mark button")).toBeNull();
  });

  it("mostra nel dossier i colori scelti e le due spade apprese come collaboratore", () => {
    const state = createInitialState(1_000, "Verifica UI");
    const contact = createAndreaContact(2_000);
    state.legendaryCollaborators.enrolledProfileIds = ["andrea-simonazzi"];
    state.appearancePurchases = ["tunic:sky", "blade:fuchsia"];
    state.contacts = [{ ...contact, appearance: { tunic: "#45cdff", blade: "#ff52cc" } }];
    state.collaborators = [{
      id: "staff", contactId: contact.id, displayName: "Andrea Simonazzi", joinedAt: 3_000,
      assignment: null, mastery: createInitialCollaboratorMastery(), rarity: "legendary",
      forms: [...contact.forms, "course-y", "form-3-double"], instructorForms: [],
    }];
    const { container } = render(<LudoWikiView state={state} />);
    const figure = container.querySelector(".ludodex-dossier .athlete-full-portrait")!;
    expect(figure.querySelector('[data-uniform="academic"] [fill="#45cdff"]')).toBeInTheDocument();
    expect(figure.querySelectorAll('.sport-light.is-dual[color="#ff52cc"]')).toHaveLength(2);
    expect(container.querySelector(".ludodex-catalog .athlete-full-portrait")).toBeNull();
  });

  it("opens a complete dossier without a placeholder for a missing biography", () => {
    const now = 2_000;
    const initial = createInitialState(now, "Verifica UI");
    const state = {
      ...initial,
      contacts: [...initial.contacts, createAndreaContact(now)],
      legendaryCollaborators: {
        ...initial.legendaryCollaborators,
        enrolledProfileIds: ["andrea-simonazzi" as const],
      },
    };
    render(<LudoWikiView state={state} />);

    expect(screen.getByText(`1 / ${LUDODEX_LEGENDARIES.length}`)).toBeVisible();
    expect(screen.getByRole("heading", { name: "Andrea Simonazzi" })).toBeVisible();
    expect(screen.getByText("Attualmente nella scuola")).toBeVisible();
    expect(screen.getByLabelText("Valori di base")).toHaveTextContent("Arena base80");
    expect(screen.getByLabelText("Valori di base")).toHaveTextContent("Stile base70");
    expect(screen.queryByText("Forme numeriche")).not.toBeInTheDocument();
    expect(screen.queryByText("Esperienza tornei")).not.toBeInTheDocument();
    expect(screen.queryByText("Forme e corsi conservati")).not.toBeInTheDocument();
    expect(screen.queryByText("Scoperta permanente")).not.toBeInTheDocument();
    expect(screen.getByText("LudoSport Genova - Ordine delle Onde")).toBeVisible();
    expect(screen.getByText("10° contatto della scuola iniziale")).toBeVisible();
    expect(screen.getByText("Invia l'email, completa la prova in palestra e ottieni l'iscrizione.")).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Biografia" })).not.toBeInTheDocument();
    expect(screen.queryByText(/sarà aggiunta in un secondo momento/)).not.toBeInTheDocument();
  });

  it("reconstructs a permanent dossier after the contact is no longer in the current school", () => {
    const initial = createInitialState(3_000, "Verifica UI");
    const state = {
      ...initial,
      legendaryCollaborators: {
        ...initial.legendaryCollaborators,
        enrolledProfileIds: ["andrea-simonazzi" as const],
        retainedProgress: {
          "andrea-simonazzi": {
            forms: ["form-1" as const, "course-y" as const, "form-3-staff" as const],
            instructorForms: [],
            joinedAt: 1_000,
            arenaBase: 90,
            styleBase: 80,
            tournamentExperience: 1,
          },
        },
      },
    };
    const andrea = LUDODEX_LEGENDARIES.find((entry) => entry.id === "andrea-simonazzi")!;

    const dossier = getLegendaryDossier(state, andrea);
    expect(dossier).toMatchObject({
      currentStatus: "remembered",
      arenaBase: 90,
      styleBase: 80,
    });

    render(<LudoWikiView state={state} />);
    expect(screen.getByText("Conservato dal Network delle scuole")).toBeVisible();
    expect(document.querySelector('.athlete-full-portrait [data-hair="topknot"] .sport-light.is-staff')).toBeInTheDocument();
    expect(screen.getByText("90")).toBeVisible();
    expect(screen.getByText("80")).toBeVisible();
    expect(screen.queryByText("Scoperta permanente")).not.toBeInTheDocument();
  });

  it.each(["pausa", "VELOCITÀ", "velocita", "Il tempo è denaro"])("finds the speed controls in chapter text by '%s'", (term) => {
    render(<LudoWikiView initialSection="manual" state={createInitialState(4_000, "Verifica UI")} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Cerca nel manuale" }), { target: { value: term } });
    expect(screen.getByRole("heading", { name: "Pausa e velocità" })).toBeVisible();
    expect(screen.getByText(/Usa Pausa e Riprendi/)).toBeVisible();
  });

  it("provides searchable technical chapters, diagrams, numbers and related navigation", () => {
    render(<LudoWikiView state={createInitialState(4_000, "Verifica UI")} />);

    fireEvent.click(screen.getByRole("tab", { name: "Manuale di gioco" }));

    expect(screen.getByRole("heading", { name: "Prove e iscrizioni" })).toBeVisible();
    expect(screen.getByText("15 s")).toBeVisible();
    expect(screen.getByText(/A 500 iscritti attivi raggiunge il massimo di 160 €/)).toBeVisible();
    expect(screen.getByText("3 iscritti × € 40 = € 120 al mese")).toBeVisible();
    expect(screen.getByText(/Forme, attestati e qualifiche non la cambiano/)).toBeVisible();
    expect(screen.getByRole("figure", { name: "Schema del flusso: Prove e iscrizioni" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Rarità e Leggendari" }));
    expect(screen.getByRole("heading", { name: "Rarità e Leggendari" })).toBeVisible();
    expect(screen.getByText("5% in coda")).toBeVisible();

    fireEvent.change(screen.getByRole("textbox", { name: "Cerca nel manuale" }), {
      target: { value: "Gadget" },
    });
    expect(screen.getByRole("heading", { name: "Gadget" })).toBeVisible();
  });

  it("shows base and current chances only in the searchable rarity chapter", () => {
    const state = createInitialState(4_000, "Verifica UI");
    const { rerender } = render(
      <GameStateProvider state={state}><LudoWikiView initialSection="manual" /></GameStateProvider>,
    );
    expect(screen.queryByRole("region", { name: "Sistema di rarità" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: "Cerca nel manuale" }), {
      target: { value: "Probabilità e rarità" },
    });
    const overview = screen.getByRole("region", { name: "Sistema di rarità" });
    const [common, rare, ultraRare, legendary] = within(overview).getAllByRole("article");
    expect(common).toHaveTextContent("Comune72,5% in codaProva dopo l'email40%");
    expect(rare).toHaveTextContent("Raro15% in codaProva dopo l'email50%");
    expect(ultraRare).toHaveTextContent("Ultra Raro7,5% in codaProva dopo l'email75%");
    expect(ultraRare).toHaveTextContent("Email → iscritto (base)17,5%");
    expect(ultraRare).toHaveTextContent("Diventa collaboratore completando il Corso Y");
    expect(legendary).toHaveTextContent("Leggendario5% in codaProva dopo l'email100%");
    expect(legendary).toHaveTextContent("Collaboratore dall'iscrizione");
    expect(overview).not.toHaveTextContent("Pity");

    const upgrades = { ...state.upgrades, "spell-check": 1, "welcome-procedure": 1 };
    rerender(
      <GameStateProvider state={{ ...state, upgrades }}>
        <LudoWikiView initialSection="manual" />
      </GameStateProvider>,
    );
    expect(common).toHaveTextContent("Prova dopo l'email41,29%Base 40%");
    expect(common).toHaveTextContent("Iscrizione dopo la prova62,88%Base 62,5% · max 100%");
    expect(common).toHaveTextContent("Email → iscritto (base)25%");
  });

  it("lists the non-recruitable opponents too, as external entries", () => {
    expect(LUDODEX_LEGENDARIES.find((entry) => entry.id === "daniele-maggi")).toMatchObject({ external: true });
    expect(LUDODEX_LEGENDARIES.find((entry) => entry.id === "adriano-panico")).toMatchObject({ external: true });
    expect(LUDODEX_LEGENDARIES).toHaveLength(32);
  });

  it("defines school, encounter location and acquisition method for every Legendary", () => {
    for (const legendary of LUDODEX_LEGENDARIES) {
      expect(legendary.initialSchool).not.toHaveLength(0);
      expect(legendary.foundAt).not.toHaveLength(0);
      expect(legendary.acquisition).not.toHaveLength(0);
    }

    expect(LUDODEX_LEGENDARIES.find((entry) => entry.id === "marco-palena")).toMatchObject({
      initialSchool: "LudoSport Alpha · Torino",
      foundAt: "Torneo Accademico Alpha",
    });
    expect(LUDODEX_LEGENDARIES.find((entry) => entry.id === "simone-pedrazzi")).toMatchObject({
      initialSchool: "LudoSport Aemilia · Modena",
      foundAt: "Champion's Arena",
    });
    expect(LUDODEX_LEGENDARIES.find((entry) => entry.id === "lorenzo-ferrario")).toMatchObject({
      initialSchool: "LudoSport Alpha · Milano",
      foundAt: "Chronicles of Ludosport",
    });
  });
});
