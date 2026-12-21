import { useCallback, useContext, useEffect, useRef, useState, type RefObject } from "react";
import { GymInView } from "./gymBoutRenderer";
import { GymBoutPair } from "./GymBoutPair";
import { GYM_JUDGE_STAND_CHANCE, GYM_JUDGE_STAND_MS, rollGymCard } from "./gymMatch";
import { GymReferees, type RaisedCard } from "./GymReferees";
import { useJudgeReading } from "./useJudgeReading";
import type { RackHold } from "./gymSparring";
import { PAIR_GAP } from "./gymHall";
import type { GymPair } from "./gymRoster";

/** Ogni coppia ha i propri tempi di lettura e i propri cartellini. */
function useGymMatch() {
  const [card, setCard] = useState<RaisedCard>();
  const [judgeUp, setJudgeUp] = useState(false);
  const [points, setPoints] = useState(0);
  const timers = useRef<number[]>([]);
  const standTimer = useRef<number | undefined>(undefined);
  const later = (ms: number, next: () => void) => timers.current.push(window.setTimeout(next, ms));
  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    window.clearTimeout(standTimer.current);
  }, []);

  const onPoint = useCallback(() => {
    timers.current = [];
    if (standTimer.current === undefined && Math.random() < GYM_JUDGE_STAND_CHANCE) {
      const [min, max] = GYM_JUDGE_STAND_MS;
      setJudgeUp(true);
      standTimer.current = window.setTimeout(() => {
        standTimer.current = undefined;
        setJudgeUp(false);
      }, min + Math.random() * (max - min));
    }
    setPoints((current) => current + 1);
    const raised = rollGymCard(Math.random);
    if (!raised) return;
    later(300, () => setCard({ id: Date.now(), card: raised }));
    later(2_100, () => setCard(undefined));
  }, []);

  return { card, judgeUp, points, onPoint };
}

export function GymMatchCourt({ x, index, profiles, judges, hold, away }: {
  x: number;
  index: number;
  profiles: GymPair;
  judges?: [number, number];
  hold: RefObject<RackHold>;
  away: boolean;
}) {
  const inView = useContext(GymInView);
  const match = useGymMatch();
  const reading = useJudgeReading(match.points);
  return (
    <>
      {inView && judges && (
        <GymReferees card={match.card} styleJudgeUp={match.judgeUp} reading={reading} xs={judges} />
      )}
      <GymBoutPair leftX={x} rightX={x + PAIR_GAP} index={index} profiles={profiles}
        onPoint={judges ? match.onPoint : undefined} hold={hold} away={[away, away]} />
    </>
  );
}
