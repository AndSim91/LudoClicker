import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LUDODEX_LEGENDARIES } from "../../content/ludowiki";
import { getChallengers } from "../../game/cthulhu";
import { completeChallenge, createChallengeGame } from "../../game/testing/finale";
import { createSecretLegendaryContact } from "../../game/secretLegendaryRoster";
import { createInitialState } from "../../game/engine";
import { LIGHT_INFLATION_CAUSES, LIGHT_INFLATION_MOMENT, getLightInflationEventDescription } from "../../game/lightInflation";
import { CHRONICLES_KEY_MOMENT, FINALE_MOMENT, GADGET_MOMENT, SUPERBA_MOMENT } from "../../game/moments";
import { HILT_FRONT, LIGHT_LENGTH } from "../people/athleteEquipment";
import { FINALE_DURATION_MS, MOMENT_DURATION_MS, MomentLayer } from "./MomentLayer";
import { FinaleCredits } from "./FinaleCredits";
import { describeGenericMoment, getFoundationTitle } from "./momentContent";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("MomentLayer", () => {
  it("riunisce i primi otto collaboratori in divisa e accende il Consiglio prima della chiusura", () => {
    vi.useFakeTimers();
    const state = createInitialState(1_000, "Verifica UI");
    state.collaborators = Array.from({ length: 9 }, (_, i) => ({
      id: String(i), contactId: `person-${i}`, displayName: `Socio ${i + 1}`, joinedAt: 1_000,
      forms: i === 0 ? ["form-1"] : i === 1 ? ["form-2"] : ["course-y"],
      instructorForms: [], assignment: null, rarity: i === 2 ? "legendary" : "common",
    }));
    const dismiss = vi.fn();
    render(<MomentLayer state={state} momentKey="council" onDismiss={dismiss} />);
    const scene = screen.getByRole("dialog", { name: "Nasce il Consiglio delle Onde" });
    expect(scene.querySelector('[clip-path="url(#council-bay)"] .genoa-harbor .genoa-stars')).toBeInTheDocument();
    expect(scene.querySelector('[fill="url(#council-beam)"]')).toBeInTheDocument();
    expect(scene.querySelector(".genoa-beam")).toBeNull();
    expect(scene.querySelectorAll(".council-member .athlete-figure")).toHaveLength(8);
    expect(scene.querySelectorAll('[data-uniform="novice"]')).toHaveLength(1);
    expect(scene.querySelectorAll('[data-uniform="initiate"]')).toHaveLength(1);
    expect(scene.querySelectorAll('[data-uniform="academic"]')).toHaveLength(6);
    expect(scene.querySelector('[data-uniform="academic"] [fill="#ffda37"]')).toBeInTheDocument();
    expect(scene.querySelectorAll(".council-sector")).toHaveLength(5);
    const lights = scene.querySelectorAll(".council-seat-light");
    expect(lights).toHaveLength(8);
    lights.forEach((light) => expect(light).toHaveAttribute("opacity", "0"));
    act(() => { vi.advanceTimersByTime(MOMENT_DURATION_MS); });
    lights.forEach((light) => expect(light).toHaveAttribute("opacity", "1"));
    expect(scene.querySelector(".moment-council")).not.toHaveTextContent(/S[1-9]/);
    expect(scene).toHaveClass("is-finished");
    expect(dismiss).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Chiudi" }));
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it("plays until «Salta», then stays still until «Chiudi» or a click anywhere", () => {
    vi.useFakeTimers();
    const state = createInitialState(1_000, "Verifica UI");
    const onDismiss = vi.fn();
    render(<MomentLayer state={state} momentKey="legendary:eva-parodi" onDismiss={onDismiss} />);

    const dialog = screen.getByRole("dialog", { name: "Eva Parodi" });
    expect(dialog).toBeVisible();
    expect(screen.getByText("Leggendario · #002")).toBeVisible();
    expect(screen.getByText("Si unisce alla nostra Scuola!")).toBeVisible();
    expect(dialog.querySelector('.lg-arrival [data-uniform="academic"] [fill="#ffda37"]')).toBeInTheDocument();
    expect(dialog.querySelector('.lg-arrival [data-joined="true"]')).toBeInTheDocument();
    expect(dialog.querySelector(".lg-arrival .sport-light")).toHaveAttribute("color", "#ffd166");
    // While it plays a click on the scene does nothing; «Salta» and Esc close it.
    fireEvent.click(dialog);
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Salta" }));
    expect(onDismiss).toHaveBeenCalledTimes(2);

    // At the end it does not close on its own.
    act(() => { vi.advanceTimersByTime(MOMENT_DURATION_MS * 3); });
    expect(onDismiss).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Chiudi" }));
    expect(onDismiss).toHaveBeenCalledTimes(3);
    fireEvent.click(dialog);
    expect(onDismiss).toHaveBeenCalledTimes(4);
  });

  it("accoglie il Leggendario Segreto con il Saluto, il numero del Ludodex e sei atleti in nero", () => {
    const { container } = render(
      <MomentLayer state={createInitialState(1_000, "Verifica UI")} momentKey="legendary:pietro-scarica" onDismiss={vi.fn()} />,
    );
    expect(screen.getByRole("dialog", { name: "Pietro Scarica" })).toHaveClass("is-secret");
    expect(screen.getByText("Leggendario Segreto · #014")).toBeVisible();
    expect(container.querySelectorAll(".lg-escort")).toHaveLength(6);
    for (const guard of container.querySelectorAll(".lg-escort")) {
      expect(guard.querySelectorAll('[data-uniform="academic"] [fill="#0f1015"]')).toHaveLength(2);
      expect(guard.querySelector(".sport-light")).toBeInTheDocument();
    }
    expect(container.querySelector('.lg-arrival [data-uniform="academic"] [fill="#ef4545"]')).toBeInTheDocument();
    expect(container.querySelector(".lg-arrival .sport-light")).toHaveAttribute("color", "#ff6b6b");
    expect(container.querySelector(".lg-arrival [data-joined]")).toBeNull();
  });

  it("apre il portale della prima Chiave su sei atleti e conserva l'invito delle Leggende nella replica", () => {
    vi.useFakeTimers();
    const state = createInitialState(1_000, "Verifica UI");
    const { container } = render(
      <MomentLayer state={state} momentKey={CHRONICLES_KEY_MOMENT} onDismiss={vi.fn()} />,
    );
    const body = "Le Leggende di LudoSport hanno deciso che sei degno di sfidarle";
    expect(screen.getByRole("dialog", { name: "La porta delle Chronicles si apre", description: body })).toBeVisible();
    expect(describeGenericMoment(state, CHRONICLES_KEY_MOMENT)).toMatchObject({ kicker: "Prima Chiave", body });
    expect(container.querySelector(".chronicles-key")).toBeInTheDocument();
    const figures = container.querySelectorAll(".chronicles-figure");
    expect(container.querySelectorAll(".chronicles-figure .athlete-figure")).toHaveLength(6);
    figures.forEach(figure => expect(figure).toHaveAttribute("opacity", "0"));
    act(() => { vi.advanceTimersByTime(MOMENT_DURATION_MS); });
    figures.forEach(figure => expect(figure).toHaveAttribute("opacity", "1"));
    expect(container.querySelector(".chronicles-key")).toBeNull();
    expect(screen.getByText("Chiavi disponibili")).toBeInTheDocument();
    expect(screen.getByText("6 atleti")).toBeInTheDocument();
  });

  it("announces Inflazione di Luce with the yearly cause and the price going up", () => {
    const initial = createInitialState(1_000, "Verifica UI");
    const state = {
      ...initial,
      lightInflation: {
        ...initial.lightInflation,
        priceMultiplier: 1.35,
        event: { cause: LIGHT_INFLATION_CAUSES[5], increase: 0.35, occurredAt: 0, visibleUntil: 0 },
      },
    };
    const { container } = render(
      <MomentLayer state={state} momentKey={LIGHT_INFLATION_MOMENT} onDismiss={vi.fn()} />,
    );

    expect(screen.getByRole("dialog", {
      name: "Inflazione di Luce",
      // The causes are an inside joke that Andrea rewrites; the test follows the list.
      description: getLightInflationEventDescription(LIGHT_INFLATION_CAUSES[5]),
    })).toBeVisible();
    expect(container.querySelector(".genoa-harbor .genoa-ripple")).toBeInTheDocument();
    expect(container.querySelector(".moment-price")).toHaveTextContent(
      "Spada per combattimento sportivo330,00 € → 445,50 € (+35%)",
    );
  });

  it("completes both waves on the seventh foundation, including the stars of schools without fame", () => {
    const initial = createInitialState(1_000, "Verifica UI");
    const schools = Array.from({ length: 7 }, (_, index) => ({
      name: index === 0 ? "Ordine delle Onde" : `Scuola ${index + 1}`,
      city: index === 6 ? "Bergamo" : `Città ${index + 1}`,
      ...(index < 2 ? {} : { fame: 1_000 + index * 300 }),
    }));
    const state = {
      ...initial,
      school: { ...initial.school, name: "Scuola del Vento", city: "Torino" },
      network: { ...initial.network, schools, schoolCount: schools.length },
    };
    const { container } = render(<MomentLayer state={state} momentKey="foundation" onDismiss={vi.fn()} />);

    expect(screen.getByRole("dialog", { name: "L'ottava sede dell'Ordine" })).toBeVisible();
    expect(screen.getByText("Scuola 7 entra nel Network con 2.800 di Fama; Scuola del Vento apre a Torino.")).toBeVisible();
    expect(screen.getByText("21 → 25 di 25")).toBeVisible();
    expect(container.querySelectorAll(".moment-star")).toHaveLength(21);
    expect(container.querySelectorAll(".moment-star-new")).toHaveLength(4);
    expect(container.querySelectorAll(".moment-star.is-unknown")).toHaveLength(3);
    expect(container.querySelectorAll(".moment-constellation-ghost circle")).toHaveLength(0);
  });

  it("names the school in Italian ordinals", () => {
    expect(getFoundationTitle(2)).toBe("La seconda sede dell'Ordine");
    expect(getFoundationTitle(11)).toBe("L'undicesima sede dell'Ordine");
    expect(getFoundationTitle(23)).toBe("La ventitreesima sede dell'Ordine");
    expect(getFoundationTitle(28)).toBe("La ventottesima sede dell'Ordine");
    expect(getFoundationTitle(81)).toBe("L'ottantunesima sede dell'Ordine");
    expect(getFoundationTitle(120)).toBe("La centoventesima sede dell'Ordine");
    expect(getFoundationTitle(306)).toBe("La trecentoseiesima sede dell'Ordine");
    expect(getFoundationTitle(1200)).toBe("La sede n° 1.200 dell'Ordine");
  });

  it("passa dal Reptile alla Superba con la Fama della gara conclusa", () => {
    vi.useFakeTimers();
    const initial = createInitialState(1_000, "Verifica UI");
    const state = {
      ...initial,
      tournaments: { ...initial.tournaments, reptile: { ...initial.tournaments.reptile, fameXp: 1_040 } },
    };
    const { container } = render(<MomentLayer state={state} momentKey={SUPERBA_MOMENT} onDismiss={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "Nasce il Torneo della Superba!" })).toBeVisible();
    expect(screen.getByText("Il Torneo Reptile si evolve")).toBeVisible();
    expect(container.querySelector(".moment-superba-art .genoa-harbor .genoa-ripple")).toBeInTheDocument();
    expect(container.querySelector(".genoa-beam")).toBeNull();
    expect(container.querySelector(".superba-tower .superba-lamp")).not.toBeNull();
    expect(container.querySelector(".reptile-medal")).toBeInTheDocument();
    expect(container.querySelector(".superba-medal")).toBeNull();
    expect(container.querySelector(".superba-plaque")?.textContent).toContain("Fama 1.040 · livello 2");
    act(() => { vi.advanceTimersByTime(MOMENT_DURATION_MS); });
    expect(container.querySelector(".reptile-medal")).toBeNull();
    expect(container.querySelector(".superba-medal")).toHaveAttribute("href", "/assets/superba/2024.webp");
    expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
  });

  it.each([[0, "0 · livello 0"], [499, "499 · livello 0"], [500, "500 · livello 1"], [3000, "3.000 · livello 5"]] as const)(
    "anche in LudoWiki legge la Fama attuale del torneo (%i)",
    (fameXp, expected) => {
      const state = createInitialState(1_000, "Verifica UI");
      state.tournaments.reptile.fameXp = fameXp;
      state.school.city = "Savona";
      expect(describeGenericMoment(state, SUPERBA_MOMENT)).toMatchObject({
        kind: "superba", city: "Savona", fameLabel: `Fama ${expected}`,
      });
    },
  );

  it("con movimento ridotto lascia visibili la Fama e la medaglia della Superba", () => {
    document.documentElement.classList.add("reduce-motion");
    try {
      const state = createInitialState(1_000, "Verifica UI");
      state.tournaments.reptile.fameXp = 1538;
      const { container } = render(<MomentLayer state={state} momentKey={SUPERBA_MOMENT} onDismiss={vi.fn()} />);
      expect(screen.getByText("Fama 1.538 · livello 3")).toBeVisible();
      expect(container.querySelector(".reptile-medal")).toBeNull();
      expect(container.querySelector(".superba-medal")).toHaveAttribute("href", "/assets/superba/2024.webp");
    } finally {
      document.documentElement.classList.remove("reduce-motion");
    }
  });

  it.each([
    [true, "I sei prescelti dell'Ordine delle Onde hanno sconfitto il grande antico!", "La città sommersa si richiude"],
    [false, "Gli atleti fuggono dopo che tutte le spade della scuola sono state distrutte dal potere del grande antico.", "Il mondo è ancora in pericolo!"],
  ] as const)("shows the narrative result without scores (win = %s)", (win, body, epilogue) => {
    const state = createChallengeGame(win ? 34_000 : 100, 34_000);
    const team = getChallengers(state).slice(0, 6);
    const result = completeChallenge(state, team.map((person) => person.id), 1_000);
    render(<MomentLayer state={result} momentKey="cthulhu" onDismiss={vi.fn()} />);
    expect(screen.getByText(body)).toBeVisible();
    expect(screen.getByText(epilogue)).toBeVisible();
    const scene = screen.getByRole("dialog");
    expect(scene).not.toHaveTextContent(/Arena|Stile/);
    expect(scene.querySelectorAll(".abyss-guard")).toHaveLength(team.length);
    expect(scene.querySelectorAll(".abyss-salute")).toHaveLength(win ? team.length : 0);
    expect(scene.querySelectorAll(".abyss-drop")).toHaveLength(win ? 0 : team.length);
    expect(screen.getByText(team.map((person) => person.name).join(" · "))).toBeVisible();
  });

  it("waits at the six-athlete salute for Avanti, then starts the complete credits (§ 17.7)", () => {
    vi.useFakeTimers();
    const state = createChallengeGame();
    Object.assign(state.statistics.career!, { previousSchoolMonths: 175, previousSuperbaWins: 3, schoolsRecorded: state.network.schoolCount });
    const onDismiss = vi.fn();
    const { container } = render(<MomentLayer state={state} momentKey={FINALE_MOMENT} onDismiss={onDismiss} />);
    expect(screen.getByRole("dialog", { name: "Il saluto dell’Ordine" })).toBeVisible();
    expect(container.querySelector(".salute-stage .gym-academy")).not.toBeNull();
    expect(container.querySelector(".salute-stage .ending-harbor")).toBeNull();
    expect(container.querySelectorAll(".salute-athlete [data-uniform]")).toHaveLength(6);
    expect(container.querySelectorAll(".salute-athlete .athlete-sleeve")).toHaveLength(12);
    expect(container.querySelectorAll(".salute-athlete .is-long .sport-hilt")).toHaveLength(6);
    expect(container.querySelector(".salute-athlete .sport-glow")).toBeNull();
    expect(container.querySelector(".salute-inlay image")).toHaveAttribute("href", "/assets/ordine-emblem.webp");
    expect(container.querySelector(".salute-contact")).toBeNull();
    act(() => { vi.advanceTimersByTime(FINALE_DURATION_MS * 2); });
    expect(container.querySelector(".salute-contact")).not.toBeNull();
    const blades = container.querySelectorAll(".salute-athlete .is-long .sport-glow path:first-child");
    expect(blades).toHaveLength(6);
    for (const blade of blades) expect(blade).toHaveAttribute("d", `M0 -${HILT_FRONT.long}V-${LIGHT_LENGTH.long}`);
    expect(container.querySelectorAll(".salute-mark")).toHaveLength(25);
    expect(screen.queryByRole("region", { name: "Titoli di coda" })).toBeNull();
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Avanti" }));
    expect(onDismiss).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "L’Ordine è al completo" })).toBeVisible();
    expect(container.querySelector(".ending-emblem image")).toHaveAttribute("href", "/assets/ordine-emblem.webp");
    const credits = screen.getByRole("region", { name: "Titoli di coda" });
    const testers = screen.getByText("Grazie ai tester").closest("section")!;
    expect(testers.querySelector("p")?.textContent).toBe("Per le partite, le segnalazioni e la pazienza");
    expect(testers.querySelector(".rarity-name")).toBeNull();
    const names = Array.from(credits.querySelectorAll("li"), (item) => item.textContent);
    expect(names.slice(0, 7)).toEqual([
      "Matteo Scarzello", "Andrea Ferrari", "Eva Parodi", "Samuele Kni",
      "Simone Frattini", "Niccolò Efrati", "Lorenzo Tresoldi",
    ]);
    expect(names.slice(7)).toEqual(LUDODEX_LEGENDARIES.map((person) => `${person.firstName} ${person.lastName}`));
    const legends = screen.getByText("Leggendari").closest("section")!;
    const secrets = screen.getByText("Leggendari segreti").closest("section")!;
    for (const name of legends.querySelectorAll("li")) expect(name).toHaveClass("rarity-name", "rarity-legendary");
    for (const name of secrets.querySelectorAll("li")) expect(name).toHaveClass("rarity-name", "rarity-secret-legendary");
    expect(secrets.querySelectorAll(".ending-caption")).toHaveLength(1);
    expect(secrets.querySelectorAll(".ending-names")).toHaveLength(3);
    const special = screen.getByRole("region", { name: "Ringraziamenti speciali" });
    expect(secrets.nextElementSibling).toBe(special);
    expect(special.nextElementSibling).toHaveClass("ending-farewell");
    expect(special).toHaveTextContent("Lama di Luce");
    expect(special).toHaveTextContent("Society of LudoSport Masters");
    expect(Array.from(special.querySelectorAll("img"), (logo) => logo.getAttribute("src"))).toEqual([
      "/assets/credits/lama-di-luce.png",
      "/assets/credits/society-of-ludosport-masters.png",
      "/assets/credits/ludosport-20.png",
    ]);
    expect(screen.getByAltText("20 anni di LudoSport")).toBeInTheDocument();
    expect(Array.from(credits.querySelectorAll(".ending-message > *"), (el) => el.textContent)).toEqual([
      "Grazie per aver giocato a LudoClicker",
      "Iscrivetevi al Torneo della Superba!",
      "Oppure iscrivetevi a LudoSport se non lo avete ancora fatto.",
      "...In ogni caso, in quanto a voi, quanto a quello che non potete fare che voi, per voi qualcosa da poter fare dovrebbe esserci.",
    ]);
    expect(screen.getByText("Anni di gioco").nextElementSibling).toHaveTextContent("14");
    expect(screen.getByText("Scuole aperte").nextElementSibling).toHaveTextContent("8");
    const best = getChallengers(state)[0];
    expect(screen.getByText("Atleta più forte").nextElementSibling?.textContent).toBe(best.name);
    expect(credits).not.toHaveTextContent(/Arena|Stile/);
    expect(screen.getByText("Vittorie alla Superba").nextElementSibling).toHaveTextContent("3");
    expect(screen.getByRole("button", { name: "Salta" })).toBeInTheDocument();
    // At 6.5 s — when the other moments end — the finale is still playing.
    act(() => { vi.advanceTimersByTime(MOMENT_DURATION_MS); });
    expect(screen.queryByRole("button", { name: "Continua in modalità libera" })).toBeNull();
    act(() => { vi.advanceTimersByTime(FINALE_DURATION_MS - MOMENT_DURATION_MS); });
    expect(screen.getByRole("button", { name: "Continua in modalità libera" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continua in modalità libera" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])("mostra il cuore solo se il più forte è il Marco Palena segreto (primo = %s)", (secretWins) => {
    const state = createChallengeGame(100, 100);
    const marco = createSecretLegendaryContact(state, "marco-palena", 1_000, "enrolled");
    const homonym = state.contacts.find((person) => person.status === "enrolled" && !person.specialProfileId)!;
    homonym.firstName = marco.firstName;
    homonym.lastName = marco.lastName;
    homonym.arenaBase = 1_000;
    if (secretWins) marco.styleBase = 2_000;
    state.contacts.push(marco);

    render(<FinaleCredits state={state} />);
    const athlete = screen.getByText("Atleta più forte").nextElementSibling!;
    expect(athlete.textContent).toBe(secretWins ? "Marco Palena ❤️" : "Marco Palena");
    if (secretWins) expect(athlete.querySelector(".rarity-name")).toHaveClass("rarity-secret-legendary");
    else expect(athlete.querySelector(".rarity-name")).toBeNull();
    expect(screen.getByText("Marco Palena", { selector: "li" })).toBeInTheDocument();
    expect(marco.lastName).toBe("Palena");
  });

  it("disegna i quattro gadget, poi li rivela in ordine senza nomi o prezzi", () => {
    vi.useFakeTimers();
    const state = createInitialState(1_000, "Verifica UI");
    render(<MomentLayer state={state} momentKey={GADGET_MOMENT} onDismiss={vi.fn()} />);
    const scene = screen.getByRole("dialog", { name: "Apre il Laboratorio Gadget" });
    expect(scene).toHaveTextContent("Nazionale vinto");
    const visible = () => scene.querySelectorAll('.gadget-real[opacity="1"] image');
    expect(visible()).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(2800); });
    expect(visible()).toHaveLength(1);
    expect(visible()[0]).toHaveAttribute("href", "/assets/gadget-lab/keychain.webp");
    act(() => { vi.advanceTimersByTime(MOMENT_DURATION_MS - 2800); });
    expect(Array.from(visible(), image => image.getAttribute("href"))).toEqual(
      ["keychain", "mug", "tshirt", "cap"].map(id => `/assets/gadget-lab/${id}.webp`),
    );
    expect(scene.querySelector(".moment-gadget text")).toBeNull();
    expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
  });

  it("nella replica con animazioni ridotte mostra subito il banco completo", () => {
    const state = createInitialState(1_000);
    const content = describeGenericMoment(state, GADGET_MOMENT);
    document.documentElement.classList.add("reduce-motion");
    try {
      const { container } = render(<MomentLayer state={state} content={content} onDismiss={vi.fn()} />);
      expect(container.querySelectorAll('.gadget-real[opacity="1"] image:not([clip-path])')).toHaveLength(4);
      expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
    } finally {
      document.documentElement.classList.remove("reduce-motion");
    }
  });
});
