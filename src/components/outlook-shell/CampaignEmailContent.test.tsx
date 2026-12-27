import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EMAIL_TEMPLATES } from "../../content/emailTemplates";
import { getEmailBuildSource } from "../../content/emailBuild";
import { createInitialState } from "../../game/engine";
import { CampaignEmailContent } from "./CampaignEmailContent";

afterEach(() => cleanup());

describe("CampaignEmailContent", () => {
  it("shows the HTML editor and the larger mail preview from level 3", () => {
    const initialEmail = createInitialState(1_000, "Andrea Ungaro").emails[0];
    const email = { ...initialEmail, presentationLevel: 3 as const };
    render(
      <CampaignEmailContent
        email={email}
        revealedCharacters={15}
        showCaret
        showHtmlEditor
      />,
    );

    expect(screen.getByLabelText("Composizione HTML dell'email")).toBeVisible();
    expect(screen.getByLabelText("Anteprima dell'email in costruzione")).toBeVisible();
    expect(screen.getByLabelText("Codice HTML scritto")).toHaveTextContent("<!doctype html>");
    expect(screen.queryByRole("img", { name: "Struttura dell'email in costruzione" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Ciao/)).not.toBeInTheDocument();
  });

  it.each([0, 1, 2] as const)("shows only plain text construction at level %i", (level) => {
    const initialEmail = createInitialState(1_000, "Andrea Ungaro").emails[0];
    const email = { ...initialEmail, presentationLevel: level };

    render(
      <CampaignEmailContent
        email={email}
        revealedCharacters={0}
        showCaret
        showHtmlEditor
      />,
    );

    const label = ["Bozza disastrata", "Controllo ortografico", "Email professionale"][level];
    expect(screen.getByLabelText(`Email in formato ${label}`)).toBeVisible();
    expect(screen.queryByLabelText("Composizione HTML dell'email")).not.toBeInTheDocument();
  });

  it("reveals the initial campaign as plain text after the structure is built", () => {
    const email = createInitialState(1_000, "Andrea Ungaro").emails[0];
    render(<CampaignEmailContent email={email} revealedCharacters={email.body.length} />);

    expect(screen.getByLabelText("Email in formato Bozza disastrata")).toHaveAttribute(
      "data-email-presentation",
      "0",
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("marks level zero grammar errors like a spell checker", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const body = "Ciao Nome, la prova è gratuita perchè puoi provore Udosport.";
    // Legacy save: no stored positions, the old word list finds the errors.
    const email = {
      ...initial.emails[0],
      body,
      typos: undefined,
      presentationLevel: 0 as const,
      revealedCharacters: body.length,
    };

    const { container } = render(<CampaignEmailContent email={email} />);

    expect(
      Array.from(container.querySelectorAll(".level-zero-grammar-error"), (node) =>
        node.textContent,
      ),
    ).toEqual(["perchè", "provore", "Udosport"]);
  });

  it("waits for an incorrect word to be fully typed before marking it", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const body = "Ciao Nome, puoi provore questo sport.";
    const start = body.indexOf("provore");
    const email = {
      ...initial.emails[0],
      body,
      typos: { subject: [], body: [[start, start + "provore".length]] as [number, number][] },
      presentationLevel: 0 as const,
    };
    const errorEnd = body.indexOf("provore") + "provore".length;
    const { container, rerender } = render(
      <CampaignEmailContent email={email} revealedCharacters={errorEnd - 1} />,
    );

    expect(container.querySelector(".level-zero-grammar-error")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Email in formato Bozza disastrata")).toHaveTextContent(
      body.slice(0, errorEnd - 1),
    );

    rerender(<CampaignEmailContent email={email} revealedCharacters={errorEnd} />);

    expect(container.querySelector(".level-zero-grammar-error")).toHaveTextContent("provore");
  });

  it("renders catalog 2 as plain text with its complete signature", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const body = EMAIL_TEMPLATES[0].body("Nome", "Andrea Ungaro", 2);
    const email = {
      ...initial.emails[0],
      body,
      presentationLevel: 2 as const,
      revealedCharacters: body.length,
    };

    render(<CampaignEmailContent email={email} />);

    expect(screen.getByLabelText("Email in formato Email professionale")).toHaveTextContent(
      "Andrea Ungaro, Ordine delle Onde - Genova",
    );
    expect(screen.getByLabelText("Email in formato Email professionale")).toHaveTextContent(
      /^Ciao Nome,/,
    );
    expect(screen.queryByText(EMAIL_TEMPLATES[0].subject)).not.toBeInTheDocument();
    expect(screen.queryByText("IL PROSSIMO PASSO")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Composizione HTML dell'email")).not.toBeInTheDocument();
  });

  it("only highlights the portion of the professional signature already typed", () => {
    const body = EMAIL_TEMPLATES[0].body("Nome", "Andrea Ungaro", 2);
    const email = {
      ...createInitialState(1_000).emails[0],
      body,
      presentationLevel: 2 as const,
    };
    const start = body.indexOf("Andrea Ungaro");
    const { container, rerender } = render(
      <CampaignEmailContent email={email} revealedCharacters={start} showCaret />,
    );
    expect(container.querySelector(".typed-signature")).toBeNull();

    rerender(<CampaignEmailContent email={email} revealedCharacters={start + 3} showCaret />);
    expect(container.querySelector(".typed-signature")).toHaveTextContent(/^And$/);
    expect(container.querySelector(".typed-copy")?.textContent).toBe(body.slice(0, start + 3));
  });

  it.each([
    [3, 0, "onde"],
    [4, 0, "arena"],
    [5, 1, "prova"],
    [6, 2, "scuola"],
    [7, 3, "onde"],
    [7, 0, "arena"],
  ] as const)("keeps level %i, template %i (%s) after sending", (level, index, layout) => {
    const template = EMAIL_TEMPLATES[index];
    const email = {
      ...createInitialState(1_000).emails[0],
      templateId: template.id,
      body: template.body("Nome", "Andrea Ungaro", level),
      presentationLevel: level,
    };
    const { container, rerender } = render(<CampaignEmailContent email={email} showHtmlEditor />);
    const sections = () => Array.from(
      container.querySelectorAll(`.campaign-email-final-stage-${level} [class^="final-email-"]`),
      element => element.className,
    );
    const images = () => Array.from(container.querySelectorAll("img"), image => image.src);
    const preview = sections();
    const photos = images();
    expect(container.firstElementChild).toHaveAttribute("data-mail-layout", layout);
    expect(preview).toContain("final-email-title");
    expect(preview.includes("final-email-hero")).toBe(level >= 4);
    expect(preview.includes("final-email-contacts")).toBe(level >= 5);
    expect(preview.includes("final-email-video-image")).toBe(level >= 6);
    expect(preview.includes("final-email-footer")).toBe(level === 7);
    expect(screen.queryByLabelText("Codice HTML scritto")).not.toBeInTheDocument();

    rerender(<CampaignEmailContent email={email} />);
    expect(container.firstElementChild).toHaveAttribute("data-mail-layout", layout);
    expect(sections()).toEqual(preview);
    expect(images()).toEqual(photos);
  });

  it("mostra le fasi di scrittura fino al carattere che completa il logo", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const levelSevenCopy = EMAIL_TEMPLATES[0].body("Nome", "Andrea Ungaro", 7);
    const email = {
      ...initial.emails[0],
      body: levelSevenCopy,
      presentationLevel: 7 as const,
      revealedCharacters: 0,
    };
    const source = getEmailBuildSource(email);
    const logoEnd = source.indexOf(">", source.indexOf("<img ")) + 1;
    const editor = (n: number) => <CampaignEmailContent email={email} revealedCharacters={n} showHtmlEditor />;
    const { container, rerender } = render(editor(15));

    expect(screen.getByLabelText("Codice HTML scritto")).toHaveTextContent("<!doctype html>");
    expect(container.querySelector(".email-source-preview-canvas")).toBeEmptyDOMElement();
    expect(screen.queryByText("Ciao! Grazie di aver provato il nostro sport al MegaCon di Genova!")).not.toBeInTheDocument();
    expect(screen.queryByText("COME PRENOTARE")).not.toBeInTheDocument();
    expect(screen.getByText("Impaginazione dell’invito…")).toBeVisible();
    rerender(editor(source.indexOf("</style>") + 8));
    expect(screen.getByText("Preparazione dell’intestazione…")).toBeVisible();
    rerender(editor(logoEnd - 1));
    expect(screen.getByText("Inserimento del logo…")).toBeVisible();
    expect(container.querySelector(".email-source-preview img")).toBeNull();
    rerender(editor(logoEnd));
    expect(container.querySelector(".email-source-preview img")).toBeInTheDocument();
    expect(screen.getByText("Codice HTML")).toBeVisible();
    expect(container.querySelector("[data-preparing]")).toBeNull();
  });

  it("renders the complete HTML email with local imagery and typed sections", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const levelSevenCopy = EMAIL_TEMPLATES[0].body("Nome", "Andrea Ungaro", 7);
    const email = {
      ...initial.emails[0],
      body: levelSevenCopy,
      presentationLevel: 7 as const,
      revealedCharacters: levelSevenCopy.length,
    };
    render(<CampaignEmailContent email={email} />);

    expect(screen.getByLabelText("Email finale in formato HTML")).toHaveAttribute(
      "data-email-presentation",
      "7",
    );
    expect(screen.getByRole("img", { name: "LudoSport Genova" })).toHaveAttribute(
      "src",
      "/email-assets/ordine-onde.png",
    );
    expect(screen.getByText(/grazie per l'interesse dimostrato durante il nostro incontro/i)).toBeVisible();
    expect(screen.getByText(/PRENOTA ORA/)).toBeVisible();
    expect(screen.getByText(/^P\.S\./)).toBeVisible();
    expect(screen.getByText("DA VEDERE")).toBeVisible();
    expect(screen.queryByText(/Andrea Ungaro · Ordine delle Onde/)).not.toBeInTheDocument();
  });
});
