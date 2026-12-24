import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  GYM_SABER_COLORS,
  GYM_STAGES,
  getGymFighterCount,
  getGymStageIndex,
} from "../../content/gymStages";
import { useGameSelector } from "../../game/GameStateContext";
import { getCalendarMonth } from "../../game/calendar";
import type { GameState } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { GymMatchCourt } from "./GymMatchCourt";
import { GymActor } from "./GymPair";
import { gymHonours } from "./gymHonours";
import { firstReptileVictory } from "../../game/superbaHistory";
import { gymRoster, sameGymCollaborators, sameGymContacts, type GymPair, type GymSeat } from "./gymRoster";
import { SportLight } from "./AthleteLights";
import { gymFormLogos, sameLogos } from "./gymFormLogos";
import { gymSeating } from "./gymSeating";
import { GymPanorama, GymScenery } from "./GymPanorama";
import { useGymAudience } from "./useGymAudience";
import { Vedetta } from "./gymView/vedetta/Vedetta";
import { GymLayer } from "./GymLayers";
import { PAIR_GAP, getGymLayout, getRackSide, mirrorX, type GymLayout, type RackSide } from "./gymHall";
import { GymRackSwap, type RackTurns } from "./GymRackSwap";
import { GYM_FIRST_LIFESPAN_MS, GYM_LIFESPAN_MS, GYM_MAX_WALKING_PAIRS, between } from "./gymRack";
import { canSpar, type RackHold } from "./gymSparring";
import type { GymBox } from "./gymBox";

const BLUE_SABER = GYM_SABER_COLORS.common;
const gymContacts = (state: GameState) => state.contacts;
const gymCollaborators = (state: GameState) => state.collaborators;

// The five blades on the rack: yellow, green, red and two blue, as asked by the school.
const RACK_SABERS = [
  GYM_SABER_COLORS.legendary,
  GYM_SABER_COLORS.rare,
  GYM_SABER_COLORS["secret-legendary"],
  BLUE_SABER,
  BLUE_SABER,
];

const RACK_BOX: GymBox = { x: 752, y: 86, w: 66, h: 68 };
const RACK_BODY_BOX: GymBox = { x: 756, y: 92, w: 58, h: 62 };
const mirrorBox = (box: GymBox, side: RackSide): GymBox => (side > 0 ? box : { ...box, x: 640 - box.x - box.w });

// How often the scene looks for a pair whose time on the mat is up. Not the
// game tick: it only reads refs and sets state when a pair actually leaves.
const RACK_CHECK_MS = 1_500;

interface RackWalk {
  id: number;
  pair: number;
  side: RackSide;
  to: GymPair;
}

// Al cambio si avanza nella fila di entrambi gli atleti, solo a scambio
// concluso, con una coppia per volta su ciascuna rastrelliera.
function useRackSwaps(seats: GymSeat[], layout: GymLayout) {
  const fighterCount = seats.length;
  const enabled = fighterCount >= 2;
  const turns = useRef<number[]>([]);
  const [lineup, setProfiles] = useState(() => seats.map(seat => seat(0)));
  // Una nuova capienza aggiunge o toglie posti. Chi è ancora in campo
  // conserva anche aspetto, divisa e arma fino al passaggio alla rastrelliera.
  const profiles = lineup.length === fighterCount ? lineup : seats.map((seat, i) => lineup[i] ?? seat(0));
  if (profiles !== lineup) setProfiles(profiles);
  const [walks, setWalks] = useState<RackWalk[]>([]);
  // One hold per pair (four at most), shared with the pair's component.
  const h0 = useRef<RackHold>({ away: false, busy: false });
  const h1 = useRef<RackHold>({ away: false, busy: false });
  const h2 = useRef<RackHold>({ away: false, busy: false });
  const h3 = useRef<RackHold>({ away: false, busy: false });
  // One turn per rack: the right one first, the left one second.
  const racks = useMemo(() => [1, -1].map((): RackTurns => {
    let owner: number | null = null;
    return {
      claim: (id) => {
        if (owner !== null && owner !== id) return false;
        owner = id;
        return true;
      },
      release: (id) => {
        if (owner === id) owner = null;
      },
    };
  }), []);
  const due = useRef<number[]>([]);
  const nextId = useRef(0);
  const live = useRef({ walks, layout, seats });
  useEffect(() => {
    live.current = { walks, layout, seats };
  });

  // A new layout (more pairs, no rack) starts the clocks again, staggered.
  useEffect(() => {
    if (!enabled) return undefined;
    const now = Date.now();
    due.current = Array.from({ length: Math.floor(fighterCount / 2) }, () => now + between(Math.random, GYM_FIRST_LIFESPAN_MS));
    const holds = [h0, h1, h2, h3];
    return () => {
      holds.forEach((hold) => {
        hold.current.away = false;
      });
      setWalks([]);
      turns.current = [];
    };
  }, [enabled, fighterCount]);

  useEffect(() => {
    if (!enabled) return undefined;
    const holds = [h0, h1, h2, h3];
    const timer = window.setInterval(() => {
      const { walks: walking, layout: scene, seats: queue } = live.current;
      if (!canSpar()) return;
      const now = Date.now();
      const pair = due.current.findIndex((at, index) => {
        const side = getRackSide(scene, index);
        return now >= at
          && !walking.some((walk) => walk.pair === index)
          && walking.filter((walk) => walk.side === side).length < GYM_MAX_WALKING_PAIRS
          && !holds[index].current.busy;
      });
      if (pair < 0) return;
      holds[pair].current.away = true;
      nextId.current += 1;
      // Prenota gli ingressi una sola volta, anche se la scuola cambia durante il tragitto.
      const turn = (turns.current[pair] ?? 0) + 1;
      const walk: RackWalk = {
        id: nextId.current,
        pair,
        side: getRackSide(scene, pair),
        to: [queue[2 * pair](turn), queue[2 * pair + 1](turn)],
      };
      live.current.walks = [...walking, walk];
      setWalks((list) => [...list, walk]);
    }, RACK_CHECK_MS);
    return () => window.clearInterval(timer);
  }, [enabled]);

  const onDone = useCallback((id: number) => {
    const walk = live.current.walks.find((item) => item.id === id);
    if (!walk) return;
    const rest = live.current.walks.filter((item) => item.id !== id);
    live.current.walks = rest;
    [h0, h1, h2, h3][walk.pair].current.away = false;
    due.current[walk.pair] = Date.now() + between(Math.random, GYM_LIFESPAN_MS);
    turns.current[walk.pair] = (turns.current[walk.pair] ?? 0) + 1;
    setProfiles((current) => {
      const next = [...current];
      next.splice(2 * walk.pair, 2, ...walk.to);
      return next;
    });
    setWalks(rest);
  }, []);

  const away = (pair: number) => walks.some((walk) => walk.pair === pair);
  return { profiles, walks, holds: [h0, h1, h2, h3], racks, onDone, away };
}

function useGymSetting(stateOverride?: GameState) {
  const activeMembers = useGameSelector((state) => state.school.activeMembers, stateOverride);
  const sponsorContracts = useGameSelector((state) => state.upgrades["sponsor-contracts"] ?? 0, stateOverride);
  const formLogos = useGameSelector(gymFormLogos, stateOverride, sameLogos);
  const contacts = useGameSelector(gymContacts, stateOverride, sameGymContacts);
  const owned = useGameSelector((state) => state.appearancePurchases, stateOverride);
  const collaborators = useGameSelector(gymCollaborators, stateOverride, sameGymCollaborators);
  const groups = useGameSelector((state) => state.memberGroups, stateOverride);
  const tournaments = useGameSelector((state) => state.tournaments, stateOverride);
  const medalLogo = useGameSelector((state) => firstReptileVictory(state)?.edition?.logo, stateOverride);
  const cthulhuWins = useGameSelector((state) => state.finale?.cthulhu?.wins ?? 0, stateOverride);
  const won = useMemo(() => gymHonours(tournaments, cthulhuWins), [tournaments, cthulhuWins]);
  const stage = getGymStageIndex(activeMembers);
  const fighterCount = getGymFighterCount(activeMembers);
  const layout = useMemo(() => getGymLayout(stage), [stage]);
  const waiting = layout.threshold >= 250 && layout.venue !== "hall";
  const audienceSize = layout.venue === "hall" ? 36 : waiting ? gymSeating(layout.threshold).seats.length * 2 : 0;
  const sampleSize = fighterCount + audienceSize;
  const seats = useMemo(() => {
    // Prepariamo le file aggiornate soltanto se qualcuno deve davvero entrare.
    let queue: GymSeat[] | undefined;
    return Array.from({ length: sampleSize }, (_, i): GymSeat => turn => {
      queue ??= gymRoster(contacts, collaborators, groups ?? [], sampleSize, owned);
      return queue[i](turn);
    });
  }, [contacts, collaborators, groups, sampleSize, owned]);
  const spectators = useMemo(() => seats.slice(fighterCount), [seats, fighterCount]);
  return { venue: { stage, layout, won, medalLogo, formLogos, sponsorContracts }, spectators, seats, fighterCount };
}

const NO_SEATS: GymSeat[] = [];

// In Corsi la palestra non è montata. Forniamo a LessonBackdrop gli stessi
// disegni SVG, senza avviare i duelli, i cambi in campo o i turni in tribuna.
export const LessonGym = memo(function LessonGym({ state }: { state?: GameState }) {
  const { venue, spectators } = useGymSetting(state);
  const hall = venue.layout.venue === "hall";
  const audience = useGymAudience(hall ? spectators : NO_SEATS, hall, false);
  // Con display:none il browser perde i gradienti delle lampade e del parquet nei <use>.
  return (
    <div className={hall ? "gym-stage is-hall" : "gym-stage"} aria-hidden="true"
      style={{ position: "absolute", minWidth: 0, width: 0, height: 0 }}>
      <GymScenery {...venue} audience={audience} lesson />
    </div>
  );
});

export const GymScene = memo(function GymScene({ state: stateOverride, compact, onPetVedetta }: {
  state?: GameState;
  compact?: boolean;
  onPetVedetta?: () => void;
}) {
  const showVedetta = useGameSelector((state) => getCalendarMonth(state.school.currentMonth) === 8, stateOverride);
  const { venue, spectators, seats, fighterCount } = useGymSetting(stateOverride);
  const { stage, layout } = venue;
  const judges = layout.threshold >= 250;
  const current = GYM_STAGES[stage];
  const next = GYM_STAGES[stage + 1];
  const fighters = useMemo(() => seats.slice(0, fighterCount), [seats, fighterCount]);
  const rack = useRackSwaps(fighters, layout);
  const { profiles } = rack;
  const pairProfiles = (pair: number): GymPair => [profiles[2 * pair], profiles[2 * pair + 1]];
  const slotX = layout.pairSpots.flatMap((x) => [x, x + PAIR_GAP]);

  return (
    <figure className="gym-scene">
      <GymPanorama {...venue} spectators={spectators} rockyShore={showVedetta && <Vedetta onPet={onPetVedetta} />}>
        {/* Walkers come before the pairs: in the back lane they pass behind them (concept V2). */}
        {rack.walks.map((walk) => walk.pair * 2 + 1 < fighterCount && (
          <GymRackSwap
            key={walk.id}
            id={walk.id}
            homes={[slotX[2 * walk.pair], slotX[2 * walk.pair + 1]]}
            from={pairProfiles(walk.pair)}
            to={walk.to}
            rack={rack.racks[walk.side > 0 ? 0 : 1]}
            side={walk.side}
            onDone={rack.onDone}
          />
        ))}
        {/* Each rack's body is a layer above the walker, who goes behind it; the left
            rack (from 1,000 members) mirrors the right one. Its blades hum in
            two alternating groups (odd ones 2 s ahead). */}
        {stage >= 1
          ? layout.racks.map((side) => (
              <Fragment key={side}>
                <GymLayer box={mirrorBox(RACK_BODY_BOX, side)} className="gym-rack">
                  <g transform={`translate(${mirrorX(785, side)} 0)`}>
                    <ellipse cy="151" rx="34" ry="3" fill="#010611" opacity=".8" />
                    <rect x="-26" y="95" width="52" height="55" rx="3" fill="#061526" stroke="#607286" />
                    <path d="M-25 98H25M-25 143H25" stroke="#ac7e49" strokeWidth="2" />
                    <path d="M-23 147H23" stroke="#547c91" />
                  </g>
                </GymLayer>
                {[0, 1].map((parity) => (
                  <GymLayer key={parity} box={mirrorBox(RACK_BOX, side)} className="gym-rack-lights"
                    style={{ animationDelay: side > 0 ? (parity ? "-2s" : undefined) : (parity ? "-1s" : "-3s") }}>
                    {RACK_SABERS.map((color, i) => i % 2 === parity &&
                      <SportLight key={i} kind="long" x={mirrorX(768 + i * 8.5, side)} y={140} angle={0} color={color} held={false} />)}
                  </GymLayer>
                ))}
              </Fragment>
            ))
          : null}

        {fighterCount === 1 ? <GymActor x={320} facing={1} saber={profiles[0].saber} pose="guard" profile={profiles[0]} /> : null}
        {layout.pairSpots.slice(0, Math.floor(fighterCount / 2)).map((x, index) => (
          <GymMatchCourt
            key={x}
            x={x}
            index={index}
            profiles={pairProfiles(index)}
            judges={judges ? layout.judgeXs[index] : undefined}
            hold={rack.holds[index]}
            away={rack.away(index)}
          />
        ))}
      </GymPanorama>
      {!compact && <figcaption>
        <strong className="game-title">{current.name}</strong>
        <small className="gym-pan-hint">
          <svg width="20" height="12" viewBox="0 0 20 12" aria-hidden="true">
            <path d="M1 6h18M5 2 1 6l4 4m10-8 4 4-4 4" stroke="currentColor" fill="none" strokeWidth="1.5" />
          </svg>
          Scorri
        </small>
        <span>
          {next
            ? `Prossimo traguardo a ${formatStat(next.threshold)} iscritti`
            : "Massimo livello raggiunto"}
        </span>
      </figcaption>}
    </figure>
  );
});
