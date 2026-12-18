import { Fragment, useLayoutEffect, useState } from "react";
import { hitSeal, RECOVERY_MS } from "../../game/cthulhuRitual";
import type { CthulhuTiming } from "../../game/types";
import { ActionAthlete } from "../people/ActionAthlete";
import { actionPose, EXCHANGE_MS, firstContact, PREPARE_MS, ritualMove, type RitualMove } from "./cthulhuChoreography";
import type { CthulhuLineup } from "./cthulhuLineup";
import { TEAM_SIZE } from "../../game/cthulhuRitual";
import { Thread } from "./CthulhuWard";
import { CthulhuTeam } from "./CthulhuTeam";
import "../../styles/cthulhu-action.css";

type Pose = ReturnType<typeof actionPose>;
type Turn = { turn: number; index: number; team: CthulhuLineup; active?: number; feedback?: CthulhuTiming };

function Tendril({ move, feedback, elapsed, contact }: {
  move: RitualMove; feedback?: CthulhuTiming; elapsed: number; contact: Pose["contact"];
}) {
  const { x, y } = contact;
  const spark = move.opening && firstContact(move.opening);
  const reaction = feedback && elapsed >= move.duration ? (hitSeal(feedback) ? "repelled" : "surge") : undefined;
  const curve = `M188 90 C154 80 174 38 139 53 S134 ${y} ${x} ${y}`;
  return (
    <>
      <g className="seal-tendril" data-reaction={reaction}>
        <path d="M206 93Q148 102 154 66Q147 48 138 64L120 58Q122 23 160 45Q173 53 181 71Z" fill="#041923" />
        <g strokeLinecap="round">
          <path d={curve} stroke="#02141f" strokeWidth="17" />
          <path d={curve} stroke="#216b64" strokeWidth="12" />
          <path d={curve} stroke="#89dab3" strokeWidth="3" strokeDasharray="1 6" />
        </g>
        <path d="M161 97Q175 90 181 94L177 88L193 93L203 91L200 94L213 96Q199 103 161 97Z" fill="#99ffe6" />
        <g transform={`translate(${x} ${y})`}>
          <circle r="9" fill="#051c29" stroke="#73baa1" />
          <path d="M-5 0 0-6 5 0 0 6Z" fill="#ffb365" />
        </g>
      </g>
      {spark && feedback && hitSeal(feedback) && elapsed >= EXCHANGE_MS && (
        <g transform={`translate(${spark.x} ${spark.y})`}>
          <g className="seal-sparks">
            <path d="M-23-18L-3-3 -6-23 2-4 23-16 5 0 16 15 0 5-15 17-5 0Z" fill="#fffade" />
            <circle r="12" stroke="currentColor" strokeWidth="1.5" />
          </g>
        </g>
      )}
      {move.leap && reaction === "repelled" && (
        <g transform={`translate(${move.distance} 150)`}>
          <g className="seal-landing" fill="currentColor">
            <ellipse rx="39" ry="5" stroke="currentColor" strokeWidth="1.4" fill="none" />
            <path d="M-14 0Q-40-3-48-15L-36-2-58-5Q-38 2-14 0M14 0Q43-5 45-11L39-2 55-4Q42 2 14 0" />
          </g>
        </g>
      )}
      {reaction === "repelled" && (
        <g transform={`translate(${x} ${y})`}>
          <g className="seal-contact">
            <circle r="13" stroke="currentColor" strokeWidth="2" />
            <path d="M0-27 4-5 22-18 6-2 31 0 6 3 19 19 2 6 0 28-3 5-23 13-7 0-18-15-3-5Z" fill="#fffade" />
          </g>
        </g>
      )}
    </>
  );
}

// I fotogrammi aggiornano solo il gruppo sul molo, mai l'orologio del tocco.
function useActionTime(feedback?: CthulhuTiming) {
  const [elapsed, setElapsed] = useState(0);
  useLayoutEffect(() => {
    const start = performance.now();
    const length = feedback ? RECOVERY_MS : PREPARE_MS;
    let frame: number;
    const advance = () => {
      const ms = Math.min(length, performance.now() - start);
      setElapsed(ms);
      if (ms < length) frame = requestAnimationFrame(advance);
    };
    advance();
    return () => cancelAnimationFrame(frame);
  }, [feedback]);
  return elapsed;
}

function Action({ turn, active, feedback, team, index }: Turn) {
  const alternate = index < 3 * TEAM_SIZE ? Math.floor(index / TEAM_SIZE) % 2 === 1 : index % 2 === 0;
  const elapsed = useActionTime(feedback);
  if (active === undefined) {
    return team.map(({ x, y, side, profile, known }, i) => {
      const { saber } = profile;
      const pose = actionPose(ritualMove(turn, i), feedback, elapsed, true);
      return (
        <Fragment key={profile.id}>
          <g className="abyss-threads">
            <Thread x={x - side * pose.tip.x} y={y + pose.tip.y - 150 - pose.jump * 29} saber={saber} />
          </g>
          <g transform={`translate(${x} ${y}) scale(${-side} 1) translate(0 -150)`}>
            <ActionAthlete profile={known ? profile : undefined} alternate={alternate} className="seal-performer" pose={pose} saber={saber} />
          </g>
        </Fragment>
      );
    });
  }
  const { side, profile, known } = team[active];
  const { saber } = profile;
  const move = ritualMove(turn);
  const pose = actionPose(move, feedback, elapsed, false);
  return (
    <g transform={`translate(0 471) scale(${-side * 2} 2) translate(-50 -150)`} color={saber}>
      <Tendril move={move} contact={pose.contact} feedback={feedback} elapsed={elapsed} />
      <g className="seal-solo">
        <ActionAthlete profile={known ? profile : undefined} alternate={alternate} className="seal-performer" pose={pose} saber={saber} />
      </g>
    </g>
  );
}

export function CthulhuAction(props: Turn) {
  return (
    <>
      {props.active !== undefined && <CthulhuTeam team={props.team} resting={props.active} />}
      <Action {...props} />
    </>
  );
}
