import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getGymFighterCount, getGymSaberRarities, getGymStageIndex, GYM_STAGES } from "../../content/gymStages";
import { createInitialCollaboratorMastery } from "../../content/mastery";
import { createInitialState } from "../../game/engine";
import type { GymPair } from "./gymRoster";
import { GymRackSwap } from "./GymRackSwap";
import { BoutPair } from "../arena/BoutPair";
import { startBoutView } from "../arena/boutChoreography";
import { GymReferees } from "./GymReferees";
import { getGymLayout, getRackSide, PAIR_GAP, TAPE_RADIUS } from "./gymHall";
import { GymScene } from "./GymScene";
import { GymTapeRing } from "./GymTapeRing";
import { GymBoutPair } from "./GymBoutPair";
import { GymMatchCourt } from "./GymMatchCourt";
import { GymInView } from "./gymBoutRenderer";

const from: GymPair = [
  { id: "a", uniform: "initiate", form: 2, saber: "#6fb6ff" },
  { id: "b", uniform: "novice", form: 1, saber: "#6fb6ff" },
];
const to: GymPair = [
  { id: "c", uniform: "#32b87c", form: 3, branch: "Staffa", saber: "#ffd166" },
  { id: "d", uniform: "#ef4545", form: 4, branch: "Doppia spada corta", saber: "#ff52cc" },
];

describe("GymScene", () => {
  afterEach(cleanup);

  it.each([
    [0, "Palestra di fortuna"],
    [25, "La prima arena"],
    [50, "Sala dell'Ordine"],
    [100, "Palestra attrezzata"],
    [250, "Arena tecnica"],
    [500, "Palestra accademica"],
    [1_000, "Sala delle Forme"],
    [2_000, "Arena delle Onde"],
    [3_000, "Palazzetto dello Sport"],
    [5_000, "Palasport Nazionale"],
    [10_000, "Tempio delle Onde"],
  ] as const)("unlocks the gym at %i members: %s", (threshold, name) => {
    expect(GYM_STAGES[getGymStageIndex(threshold)].name).toBe(name);
    if (threshold > 0) expect(GYM_STAGES[getGymStageIndex(threshold - 1)].name).not.toBe(name);
  });

  it("names only the current gym and shows the next membership target", () => {
    const initial = createInitialState(1_000);
    render(<GymScene state={{ ...initial, school: { ...initial.school, activeMembers: 0 } }} />);

    expect(screen.getByText("Palestra di fortuna")).toBeInTheDocument();
    expect(screen.getByText("Prossimo traguardo a 25 iscritti")).toBeInTheDocument();
  });

  it("replaces the single bulb and restores the room after marking the first ring", () => {
    const initial = createInitialState(1_000);
    const at = (activeMembers: number) => <GymScene state={{ ...initial, school: { ...initial.school, activeMembers } }} />;
    const view = render(at(0));
    const gym = screen.getByRole("region", { name: "Panorama della palestra" });
    expect(gym.querySelector(".gym-bulb")).not.toBeNull();
    expect(gym.querySelector(".gym-mat, .gym-tape-ring, .gym-actor, .gym-rack")).toBeNull();

    view.rerender(at(1));
    expect(gym.querySelectorAll(".gym-actor")).toHaveLength(1);
    view.rerender(at(25));
    expect(screen.getByText("La prima arena")).toBeInTheDocument();
    expect(screen.getByText("Prossimo traguardo a 50 iscritti")).toBeInTheDocument();
    expect(gym.querySelector(".gym-mat, .gym-renovation")).toBeNull();
    expect(gym.querySelector(".gym-bulb .gym-emission")).not.toBeNull();
    expect(gym.querySelectorAll(".gym-tape-ring")).toHaveLength(1);
    expect(gym.querySelectorAll(".gym-rack-lights .sport-light")).toHaveLength(5);
    expect(gym.querySelector(".gym-banner")).toBeNull();

    view.rerender(at(50));
    expect(gym.querySelector(".gym-bulb")).toBeNull();
    expect(gym.querySelectorAll(".gym-light")).toHaveLength(2);
    expect(gym.querySelector(".gym-banner image")).toHaveAttribute("href", "/assets/orders/onde.webp");
    expect(gym.querySelector(".gym-banner image")).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
    expect(gym.querySelector(".gym-renovation")).not.toBeNull();
    expect(gym.querySelector(".gym-ac")).toBeNull();
    expect(gym.querySelectorAll(".gym-tape-ring")).toHaveLength(1);
  });

  it.each([false, true])("keeps the tape shadow hollow on mobile (black tape: %s)", (black) => {
    const { container } = render(<svg><GymTapeRing cx={320} black={black} /></svg>);
    const shadow = container.querySelector(".gym-tape-ring > :first-child");
    expect(shadow).toHaveAttribute("fill", "none");
    expect(shadow).toHaveAttribute("stroke");
  });

  it("spaces out three rings, seats the waiting athletes along the sides and keeps the central pair at 500", () => {
    const initial = createInitialState(1_000);
    const at = (activeMembers: number) => <GymScene state={{ ...initial, school: { ...initial.school, activeMembers } }} />;
    const view = render(at(100));
    const gym = screen.getByRole("region", { name: "Panorama della palestra" });
    expect(gym.querySelectorAll(".gym-ac")).toHaveLength(2);
    expect(gym.querySelectorAll(".gym-tape-ring")).toHaveLength(3);
    const { pairSpots, judgeXs } = getGymLayout(getGymStageIndex(100));
    const centres = pairSpots.map((x) => x + PAIR_GAP / 2).sort((a, b) => a - b);
    judgeXs[0].forEach((judge, i) => {
      expect(judge).toBeGreaterThan(centres[i] + TAPE_RADIUS);
      expect(judge).toBeLessThan(centres[i + 1] - TAPE_RADIUS);
    });
    expect(gym.querySelector(".gym-waiting, .gym-trophies, .gym-judge")).toBeNull();
    const fighters = [...gym.querySelectorAll<HTMLElement>(".gym-actor")];
    expect(fighters).toHaveLength(6);

    view.rerender(at(250));
    expect(gym.querySelectorAll(".gym-judge")).toHaveLength(2);
    fighters.forEach((fighter) => expect(gym).toContainElement(fighter));
    expect(gym.querySelectorAll(".gym-tape-ring")).toHaveLength(3);
    expect(gym.querySelector(".gym-mat, .gym-crowd-front")).toBeNull();
    expect(gym.querySelector(".gym-trophies")).not.toBeNull();
    expect(gym.querySelector(".gym-trophy, .gym-medal, .gym-photo")).toBeNull();
    const sides = gym.querySelectorAll(".gym-waiting");
    expect(sides).toHaveLength(2);
    sides.forEach((side) => {
      expect(side.querySelector('[data-waiting="standing"] [data-uniform]')).not.toBeNull();
      expect(side.querySelector('[data-waiting="crossed"] [data-uniform]')).not.toBeNull();
      expect(side.querySelector('[data-waiting="knee-up"] [data-uniform]')).not.toBeNull();
      expect(side.querySelector(".sport-light")).toBeNull();
    });

    view.rerender(at(500));
    expect(gym.querySelector(".gym-light, .gym-mat, .gym-ac, .gym-palace")).toBeNull();
    expect(gym.querySelectorAll('.gym-parquet [data-tape="black"]')).toHaveLength(3);
    expect(gym.querySelector(".gym-parquet .gym-floor-crest")).not.toBeNull();
    expect(gym.querySelector(".gym-trophies")).not.toBeNull();
    fighters.slice(0, 2).forEach((fighter) => expect(gym).toContainElement(fighter));
  });

  it("exposes one cup per title, one separate Reptile medal and preserves the cabinet across venues", () => {
    const initial = createInitialState(1_000);
    const school = { ...initial.school, activeMembers: 120 };
    const tournaments = { ...initial.tournaments, firstSchoolTournamentMonth: 12 };
    const view = render(<GymScene state={{ ...initial, tournaments, school }} />);
    const gym = screen.getByRole("region", { name: "Panorama della palestra" });
    const firstPhoto = '.gym-photo[href^="/assets/ander-games/primo-podio.webp?v="]';
    expect(gym.querySelectorAll(".gym-trophy")).toHaveLength(1);
    expect(gym.querySelector('[data-prize="school"]')).not.toBeNull();
    expect(gym.querySelectorAll(firstPhoto)).toHaveLength(1);

    const titles = {
      ...tournaments, academyTitlesCurrentSchool: 4, nationalTitlesCurrentSchool: 5,
      championsVictoryCurrentSchool: true, chroniclesVictoryCurrentSchool: true,
      reptile: { ...tournaments.reptile, victories: 3 },
    };
    const at = (activeMembers: number, wins: number) => <GymScene state={{
      ...initial, tournaments: titles, school: { ...school, activeMembers },
      finale: { completato: true, cthulhu: {
        wins, attempts: 4, retryAtMonth: 0, last: { won: false, team: ["A", "B", "C", "D", "E", "F"], arena: 0, style: 0, broken: 0 },
      } },
    }} />;
    view.rerender(at(250, 0));
    expect(gym.querySelectorAll(".gym-trophy")).toHaveLength(5);
    expect(gym.querySelectorAll(".gym-medal")).toHaveLength(1);
    expect(gym.querySelector('[data-prize="cthulhu"]')).toBeNull();
    for (const members of [500, 3000, 10000]) {
      view.rerender(at(members, 2));
      expect(gym.querySelectorAll(".gym-trophy")).toHaveLength(6);
      expect(gym.querySelectorAll(".gym-photo")).toHaveLength(3);
      expect(gym.querySelectorAll(firstPhoto)).toHaveLength(1);
      expect(gym.querySelectorAll(".gym-certificate")).toHaveLength(3);
      expect(gym.querySelectorAll(".gym-medal")).toHaveLength(1);
      expect(gym.querySelector('[data-prize="cthulhu"]')).not.toBeNull();
    }
  });

  it("mantiene duellanti e pubblico durante le promozioni e veste i nuovi spettatori secondo il grado attuale", () => {
    const initial = createInitialState(1_000);
    const school = (count: number, advanced: boolean) => <GymScene state={{
      ...initial,
      school: { ...initial.school, activeMembers: count },
      memberGroups: [{
        source: "event", count, rarity: "ultra-rare", formBranchPreferences: ["Staffa"],
        forms: advanced ? ["course-y", "form-3-staff", "form-5-long"] : ["form-2"],
      }],
    }} />;
    const view = render(school(250, false));
    const gym = screen.getByRole("region", { name: "Panorama della palestra" });
    expect(gym.querySelectorAll('.gym-waiting [data-uniform="initiate"]')).toHaveLength(14);
    expect(gym.querySelectorAll('.gym-pair .is-long[color="#6fb6ff"]')).toHaveLength(6);
    view.rerender(school(250, true));
    expect(gym.querySelectorAll('.gym-waiting [data-uniform="initiate"]')).toHaveLength(14);
    expect(gym.querySelectorAll('.gym-pair .is-long[color="#6fb6ff"]')).toHaveLength(6);
    expect(gym.querySelector('.gym-actor[data-form="3"] .is-staff')).toBeNull();
    view.rerender(school(5_000, false));
    const lights = gym.querySelectorAll(".gym-cheer .sport-light");
    expect(lights.length).toBeGreaterThan(0);
    lights.forEach((sword) => expect(sword).toHaveAttribute("color", "#6fb6ff"));
    const strip = gym.querySelector("#gym-audience")!;
    const image = strip.querySelector("image")!;
    const original = image.getAttribute("href");
    expect(original).toMatch(/^data:image\/svg\+xml,/);
    expect(gym.querySelectorAll('use[href="#gym-audience"]').length).toBeGreaterThan(1);
    const serialize = vi.spyOn(XMLSerializer.prototype, "serializeToString");
    try {
      view.rerender(school(5_000, false));
      expect(serialize).not.toHaveBeenCalled();
    } finally {
      serialize.mockRestore();
    }
    view.rerender(school(5_000, true));
    expect(strip.querySelector("image")).toBe(image);
    // Cambiando capienza si apre una nuova fila con i profili aggiornati.
    view.rerender(school(250, true));
    expect(gym.querySelectorAll('.gym-waiting [data-uniform="academic"]')).toHaveLength(14);
    view.rerender(school(5_000, true));
    const updated = gym.querySelector("#gym-audience image")!;
    expect(updated).not.toBe(image);
    expect(updated.getAttribute("href")).not.toBe(original);
    expect(decodeURIComponent(updated.getAttribute("href")!)).toContain('data-staff-hands="2"');
    const fans = [...gym.querySelectorAll(".gym-cheer")];
    expect(fans.length).toBeGreaterThan(0);
    for (const fan of fans) {
      expect(fan.querySelector('[data-uniform="academic"]')).not.toBeNull();
      expect(fan.querySelector('.is-staff [data-staff-hands="2"]')).not.toBeNull();
    }
  });

  it("introduces printed sponsors at 2000, a new hall at 3000, LED at 5000 and the harbor at 10000", () => {
    const initial = createInitialState(1_000);
    const at = (activeMembers: number) => <GymScene state={{
      ...initial, school: { ...initial.school, activeMembers }, upgrades: { ...initial.upgrades, "sponsor-contracts": 2 },
    }} />;
    const view = render(at(100));
    const gym = screen.getByRole("region", { name: "Panorama della palestra" });
    expect(getGymFighterCount(100)).toBe(6);
    expect(gym.querySelector("#gym-walls .genoa-harbor .genoa-ripple")).not.toBeNull();
    view.rerender(at(500));
    const harbor = gym.querySelector(".gym-academy .genoa-harbor")!;
    for (const effect of [".genoa-ferry", ".genoa-ripple", ".genoa-lift"]) {
      expect(harbor.querySelector(effect)).not.toBeNull();
    }
    expect(harbor.querySelector(".genoa-waves, .genoa-stars")).toBeNull();
    expect(gym.querySelector(".gym-stage")).not.toHaveClass("is-hall");
    expect(view.container.querySelectorAll(".gym-judge")).toHaveLength(2);
    expect(view.container.querySelectorAll(".gym-judge .judge-uniform")).toHaveLength(2);
    expect(view.container.querySelector(".gym-judge-card")).toBeNull();
    expect(view.container.querySelectorAll(".gym-rack")).toHaveLength(1);
    expect(screen.getByText("Prossimo traguardo a 1.000 iscritti")).toBeInTheDocument();
    view.rerender(at(1_000));
    expect(gym.querySelector(".gym-balcony, .gym-gallery")).toBeNull();
    expect(gym.querySelectorAll("[data-waiting]")).toHaveLength(28);
    expect(gym.querySelectorAll(".gym-floor-crest")).toHaveLength(3);
    expect(gym.querySelector(".gym-ad, .gym-led")).toBeNull();
    view.rerender(at(2_000));
    expect(getGymFighterCount(2_000)).toBe(8);
    expect(view.container.querySelectorAll(".gym-rack")).toHaveLength(2);
    expect(gym.querySelectorAll(".gym-tape-ring")).toHaveLength(4);
    expect(gym.querySelectorAll(".gym-ad")).toHaveLength(2);
    expect(gym.querySelector(".gym-led, .gym-palace")).toBeNull();
    view.rerender(at(3_000));
    expect(gym.querySelector(".gym-palace .gym-roof")).not.toBeNull();
    expect(gym.querySelectorAll(".gym-ad")).toHaveLength(2);
    expect(gym.querySelector(".gym-led, .gym-parquet")).toBeNull();
    view.rerender(at(5_000));
    expect(gym.querySelector(".gym-led")).not.toBeNull();
    expect(gym.querySelector(".gym-ad, .gym-night")).toBeNull();
    view.rerender(at(10_000));
    expect(screen.getByText("Tempio delle Onde")).toBeInTheDocument();
    expect(screen.getByText("Massimo livello raggiunto")).toBeInTheDocument();
    expect(screen.queryByText(/Prossimo traguardo/)).not.toBeInTheDocument();
    expect(gym.querySelector(".gym-roof")).toBeNull();
    const walls = gym.querySelector("#gym-walls")!;
    expect(walls.querySelector(".gym-gallery")).not.toBeNull();
    expect(walls.querySelector(".gym-sweep, .gym-led-scroll")).toBeNull();
    const front = gym.querySelector("#gym-interior")!;
    expect(front.closest("svg")).not.toBe(walls.closest("svg"));
    for (const effect of [".gym-sweep", ".gym-led-scroll"]) {
      expect(front.querySelector(effect)).not.toBeNull();
    }
    expect(gym.querySelectorAll(".gym-night .genoa-harbor")).toHaveLength(2);
    expect(gym.querySelector(".gym-night .genoa-beam")).toBeNull();
    for (const selector of [".gym-led", ".gym-dome", ".gym-lanterna", ".gym-signal", ".gym-firework"]) {
      expect(gym.querySelector(selector)).not.toBeNull();
    }
  });

  it("shows each qualified Form once, leaving out students, courses and departing instructors", () => {
    const state = createInitialState(1_000);
    state.school.activeMembers = 1_000;
    state.collaborators = [{
      id: "teacher", contactId: "c", displayName: "Teacher", joinedAt: 0,
      assignment: "instructor", mastery: createInitialCollaboratorMastery(), rarity: "rare",
      forms: ["form-1", "course-x", "form-2", "course-y", "form-3-long", "form-3-staff", "form-4-long"],
      instructorForms: ["form-1", "form-2", "course-x", "course-y", "form-3-staff", "form-3-long"],
    }];
    const view = render(<GymScene state={state} />);
    const logos = () => [...view.container.querySelectorAll(".gym-form-standard image")].map(el => el.getAttribute("href"));
    expect(logos()).toEqual([1, 2, 3].map(n => `/form-assets/logos/form-${n}.png`));
    view.rerender(<GymScene state={{ ...state, collaboratorManagement: {
      ...state.collaboratorManagement, automaticPendingMoves: { teacher: "events" },
    } }} />);
    expect(logos()).toEqual([]);
  });

  it("keeps four separate, branded and refereed courts from 2000 to the final dome", () => {
    const state = createInitialState(1_000);
    const view = render(<GymScene state={state} />);
    for (const activeMembers of [2_000, 3_000, 5_000, 10_000]) {
      view.rerender(<GymScene state={{ ...state, school: { ...state.school, activeMembers } }} />);
      const { container } = view;
      for (const selector of [".gym-arena", ".gym-pair", ".gym-floor-crest", ".gym-judge.is-shirt", ".gym-judge.is-phone"]) {
        expect(container.querySelectorAll(selector)).toHaveLength(4);
      }
      const patterns = [...container.querySelectorAll(".gym-judge pattern")].map(el => el.id);
      expect(new Set(patterns).size).toBe(4);
      const layout = getGymLayout(getGymStageIndex(activeMembers));
      layout.pairSpots.forEach((x, i) => {
        const cx = x + PAIR_GAP / 2;
        const [left, right] = layout.judgeXs[i];
        expect(left).toBeLessThan(cx - TAPE_RADIUS);
        expect(right).toBeGreaterThan(cx + TAPE_RADIUS);
      });
      const judges = layout.judgeXs.flat().sort((a, b) => a - b);
      judges.slice(1).forEach((x, i) => expect(x - judges[i]).toBeGreaterThan(30));
    }
    const { frame } = getGymLayout(getGymStageIndex(10_000));
    const aperture = view.container.querySelector("#gym-aperture")!;
    expect(Number(aperture.getAttribute("ry")) * 2).toBe(frame.h / 4);
  });

  it("writes only the «OH!» in the Scuola's bouts, the technique names in the tournaments", () => {
    const view = {
      ...startBoutView(),
      effects: [
        { id: 1, kind: "tech" as const, x: 320, y: 60, moment: { kind: "SAPD" as const, name: "Disarmo" } },
        { id: 2, kind: "oh" as const, x: 320, y: 70 },
      ],
    };
    const props = { view, stage: { left: 290, right: 352 }, sabers: { a: "#6fb6ff", b: "#ffd166" } };
    const tournament = render(<svg><BoutPair {...props} /></svg>);
    expect(tournament.container.querySelector(".fd-tech")).not.toBeNull();
    tournament.unmount();
    const school = render(<svg><BoutPair {...props} techniqueNames={false} /></svg>);
    expect(school.container.querySelector(".fd-tech")).toBeNull();
    expect(school.container.querySelector(".fd-oh")).toHaveTextContent("OH!");
  });

  it("sends pairs to the nearest rack as soon as the second one is installed", () => {
    const threeCourts = getGymLayout(getGymStageIndex(1_000));
    expect(threeCourts.racks).toEqual([1, -1]);
    expect(threeCourts.pairSpots.map((_, pair) => getRackSide(threeCourts, pair))).toEqual([1, -1, 1]);
    const fourCourts = getGymLayout(getGymStageIndex(2_000));
    expect(fourCourts.pairSpots.map((_, pair) => getRackSide(fourCourts, pair))).toEqual([-1, 1, -1, 1]);
  });

  it("raises the chequered card on the phone judge, white and yellow on the one in the blue T-shirt", () => {
    const view = render(<GymReferees card={{ id: 1, card: "style" }} />);
    const pattern = view.container.querySelector(".gym-judge.is-phone pattern")!;
    expect(view.container.querySelector(".gym-judge.is-phone .gym-judge-card rect")).toHaveAttribute("fill", `url(#${pattern.id})`);
    expect(view.container.querySelector(".gym-judge.is-shirt .gym-judge-card")).toBeNull();
    view.rerender(<GymReferees card={{ id: 2, card: "yellow" }} />);
    expect(view.container.querySelector(".gym-judge.is-shirt .gym-judge-card rect")).toHaveAttribute("fill", "#ffd166");
    expect(view.container.querySelector(".gym-judge.is-phone .gym-judge-card")).toBeNull();
  });

  it("keeps the Style judge on his chair, which stays there when he gets up", () => {
    const view = render(<GymReferees />);
    const head = () => view.container.querySelector(".gym-judge.is-phone .gym-judge-ink")?.getAttribute("cy");
    expect(view.container.querySelectorAll(".gym-judge-chair")).toHaveLength(1);
    expect(head()).toBe("106");
    view.rerender(<GymReferees styleJudgeUp />);
    expect(view.container.querySelectorAll(".gym-judge-chair")).toHaveLength(1);
    expect(head()).toBe("100");
  });

  it("lets the Style judge write on Servizio and look up (S2), but not while his card is up", () => {
    const view = render(<GymReferees reading />);
    const writing = () => view.container.querySelectorAll(".gym-judge.is-phone .judge-finger, .gym-judge.is-phone .judge-head-up");
    expect(writing()).toHaveLength(2);
    expect(view.container.querySelector(".gym-judge.is-phone text")).toBeNull();
    view.rerender(<GymReferees reading card={{ id: 1, card: "style" }} />);
    expect(writing()).toHaveLength(0);
    view.rerender(<GymReferees reading styleJudgeUp />);
    expect(writing()).toHaveLength(2);
  });

  it("sospende solo la pedana fuori dal panorama, con un margine per il rientro", () => {
    const observations: ((visible: boolean) => void)[] = [];
    const options: IntersectionObserverInit[] = [];
    vi.useFakeTimers();
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void, init: IntersectionObserverInit) {
        observations.push(visible => callback([{ isIntersecting: visible }]));
        options.push(init);
      }
      observe() {}
      disconnect() {}
    });
    try {
      const { container } = render(<div className="gym-pan">
        {[0, 210].map((x, index) => <GymMatchCourt key={x} x={x} index={index} profiles={from}
          judges={[x - 54, x + 116]} hold={{ current: { busy: false, away: false } }} away={false} />)}
      </div>);
      expect(options[0]).toMatchObject({ root: container.firstChild, rootMargin: "0px 48px" });
      const first = container.querySelector(".gym-pair");
      act(() => { observations[0](true); observations[0](false); vi.advanceTimersByTime(150); });
      act(() => { observations[0](true); vi.advanceTimersByTime(500); });
      expect(container.querySelector(".gym-pair")).toBe(first);
      act(() => { observations[0](false); vi.advanceTimersByTime(500); });
      expect(container.querySelectorAll(".gym-pair")).toHaveLength(1);
      expect(container.querySelectorAll(".gym-judge")).toHaveLength(2);
      act(() => observations[0](true));
      expect(container.querySelectorAll(".gym-pair")).toHaveLength(2);
      expect(container.querySelectorAll(".gym-judge")).toHaveLength(4);
    } finally {
      cleanup();
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });

  it("al rientro ritrova il duello in corso e assegna una sola volta il punto anche fuori vista", () => {
    const theme = document.documentElement.dataset.theme;
    document.documentElement.dataset.theme = "dark";
    vi.useFakeTimers();
    const roll = vi.spyOn(Math, "random").mockReturnValue(.2);
    try {
      const point = vi.fn();
      const hold = { current: { busy: false, away: false } };
      const pair = (visible: boolean) => (
        <GymInView value={visible}>
          <GymBoutPair leftX={170} rightX={232} profiles={from} hold={hold} onPoint={point} />
        </GymInView>
      );
      const view = render(pair(false));
      act(() => vi.advanceTimersByTime(3_500));
      expect(hold.current.busy).toBe(true);
      expect(view.container.querySelector(".gym-pair")).toBeNull();
      view.rerender(pair(true));
      expect(view.container.querySelector(".gym-pair.is-sparring")).not.toBeNull();
      view.rerender(pair(false));
      act(() => vi.advanceTimersByTime(5_000));
      expect(point).toHaveBeenCalledTimes(1);
      expect(view.container.querySelector(".gym-pair")).toBeNull();
      view.rerender(pair(true));
      expect(view.container.querySelector(".gym-pair")).not.toBeNull();
      expect(point).toHaveBeenCalledTimes(1);
    } finally {
      roll.mockRestore();
      vi.useRealTimers();
      if (theme === undefined) delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = theme;
    }
  });

  it("conserva le due coppie durante il cambio alla rastrelliera anche se cambia l'elenco", () => {
    const theme = document.documentElement.dataset.theme;
    document.documentElement.dataset.theme = "dark";
    vi.useFakeTimers();
    const random = vi.spyOn(Math, "random").mockReturnValue(.75);
    try {
      const state = createInitialState(1_000);
      const gym = (advanced: boolean) => <GymScene state={{
        ...state, school: { ...state.school, activeMembers: 25 },
        memberGroups: [{ source: "event", count: 25, rarity: "rare", formBranchPreferences: ["Staffa"],
          forms: advanced ? ["course-y", "form-3-staff"] : ["form-2"] }],
      }} />;
      const { container, rerender } = render(gym(false));
      const count = (selector: string) => container.querySelectorAll(selector).length;
      const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
      advance(139_999);
      rerender(gym(true));
      expect(count(".gym-pair .is-long")).toBe(2);
      advance(1_001);
      expect(count(".gym-walker .is-long")).toBe(2);
      rerender(gym(false));
      for (let i = 0; i < 8; i++) advance(7_000);
      expect(count(".gym-walker .is-staff")).toBe(2);
      for (let i = 0; i < 5; i++) advance(7_000);
      expect(count(".gym-walker")).toBe(0);
      expect(count(".gym-pair .is-staff")).toBe(2);
    } finally {
      random.mockRestore();
      vi.useRealTimers();
      if (theme === undefined) delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = theme;
    }
  });

  it("walks a pair to the rack and back with other blades, waiting for the rack", () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    let free = false;
    const rack = { claim: () => free, release: vi.fn() };
    const view = render(
      <GymRackSwap id={7} homes={[170, 232]} from={from} to={to} rack={rack} onDone={onDone} />,
    );
    expect(view.container.querySelectorAll(".gym-walker")).toHaveLength(2);
    // It appears on its own spot, then walks: never drawn straight at the rack.
    const walker = () => view.container.querySelector<HTMLElement>(".gym-walker")!;
    expect(walker().querySelector('[data-uniform="initiate"]')).not.toBeNull();
    expect(walker().style.getPropertyValue("--dx")).toBe("0");
    act(() => vi.advanceTimersByTime(100));
    expect(walker()).toHaveClass("is-walking");
    // One phase per timer: let React render between them.
    const run = (steps: number) => {
      for (let step = 0; step < steps; step += 1) act(() => vi.advanceTimersByTime(7_000));
    };
    run(4);
    expect(view.container.querySelector(".gym-walker")).not.toHaveClass("is-walking");
    expect(onDone).not.toHaveBeenCalled();
    free = true;
    run(12);
    expect(onDone).toHaveBeenCalledWith(7);
    expect(walker().querySelector('[data-uniform="academic"]')).not.toBeNull();
    expect(rack.release).toHaveBeenCalledWith(7);
    expect(walker().querySelector(".sport-light.is-staff")).toHaveAttribute("color", "#ffd166");
    const twins = view.container.querySelectorAll(".sport-light.is-dual");
    expect(twins).toHaveLength(2);
    twins.forEach((sword) => expect(sword).toHaveAttribute("color", "#ff52cc"));
    vi.useRealTimers();
  });

  it("walks to the left rack facing left", () => {
    vi.useFakeTimers();
    const rack = { claim: () => true, release: vi.fn() };
    const view = render(
      <GymRackSwap id={8} homes={[-50, 12]} from={from} to={to} rack={rack} onDone={vi.fn()} side={-1} />,
    );
    const walkers = () => [...view.container.querySelectorAll<HTMLElement>(".gym-walker")].map((walker) => Number(walker.style.getPropertyValue("--dx")));
    for (let step = 0; step < 5; step += 1) act(() => vi.advanceTimersByTime(7_000));
    // At the left rack (stop at 640 − 742 = −102): the left athlete leads, the other a step behind.
    expect(walkers()).toEqual([-102 - -50, -102 + 36 - 12]);
    vi.useRealTimers();
  });

  it("shows every rarity the school has before filling the mat by member share", () => {
    expect(getGymSaberRarities({ common: 40 }, 2)).toEqual(["common", "common"]);
    expect(getGymSaberRarities({ common: 40, legendary: 1 }, 1)).toEqual(["legendary"]);
    expect(getGymSaberRarities({ common: 30, "secret-legendary": 1, legendary: 2 }, 2)).toEqual([
      "secret-legendary",
      "legendary",
    ]);
    expect(getGymSaberRarities({ common: 150, rare: 30, "ultra-rare": 10, legendary: 3 }, 6)).toEqual([
      "legendary",
      "ultra-rare",
      "rare",
      "rare",
      "common",
      "common",
    ]);
    expect(getGymSaberRarities({ rare: 10, common: 10 }, 6)).toEqual([
      "rare",
      "rare",
      "rare",
      "common",
      "common",
      "common",
    ]);
  });
});
