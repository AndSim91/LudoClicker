import { memo, useLayoutEffect, useRef } from "react";
import { useGameTimeSource } from "../../../game/GameTimeContext";
import { AthleteAtDesk } from "../AthleteAtDesk";
import { athleteProfile } from "../athleteMotion";
import { playScene } from "../sceneMotion";
import { bindWorkshop } from "./bindWorkshop";
import { Workbench, WorkshopFront } from "./Workbench";
import { WorkshopArt } from "./WorkshopArt";
import type { WorkshopSetup } from "./workshopModel";
import "./workshop.css";

const operator = athleteProfile(
  ["form-1", "course-x", "form-2", "course-y", "form-3-long", "form-4-long"],
  "martina",
);

function Goggles() {
  return (
    <g>
      <path d="M-7 95L6 95" stroke="#b86636" strokeWidth="1.55" />
      <path d="M-7 94.6L6 94.6" stroke="#ffcf79" strokeWidth=".43" />
      <path
        d="M-.4 94L7.1 93.3Q8.7 95 7.5 98.2L3.1 98.5L.7 97Z"
        fill="url(#of-glass)"
        stroke="#1c293f"
        strokeWidth=".74"
      />
      <path d="M.5 94L7 93.4M2 95L3 97" stroke="#fff2c0" strokeWidth=".46" fill="none" />
      <ellipse id="of-goggles" cx="6" cy="96" rx="9" ry="7" fill="url(#of-azure)" />
    </g>
  );
}

function stillFrame({ task, phase }: WorkshopSetup) {
  if (task === "sword") return { open: 0.88, battery: 0.58, solder: 0.68, test: 1.4 }[phase];
  if (task === "wear") return 2.45;
  if (task === "prepare") return 3.35;
  return task === "waiting" ? 3.8 : 0.9;
}

export const WorkshopScene = memo(function WorkshopScene({
  active,
  ...setup
}: WorkshopSetup & { active: boolean }) {
  const root = useRef<SVGSVGElement>(null);
  const paused = useGameTimeSource()?.isPaused;
  const clock = useRef({ time: 0, task: setup.task, phase: setup.phase });
  useLayoutEffect(() => {
    const time = clock.current;
    if (time.task !== setup.task || time.phase !== setup.phase) {
      time.time = 0;
      time.task = setup.task;
      time.phase = setup.phase;
    }
    return playScene(
      active && !paused && setup.task !== "empty",
      time,
      bindWorkshop(root.current!, setup),
      paused ? time.time : stillFrame(setup),
    );
  });
  const bench = <Workbench setup={setup} />;
  return (
    <svg
      ref={root}
      className="workshop-scene"
      viewBox="0 0 1200 316"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-task={setup.task}
      data-phase={setup.task === "sword" ? setup.phase : undefined}
    >
      <WorkshopArt setup={setup} />
      {setup.task === "empty" ? (
        bench
      ) : (
        <g transform="translate(513 257) scale(1.09)">
          <AthleteAtDesk profile={operator} headgear={<Goggles />}>
            <g transform={`scale(${1 / 1.09}) translate(-513 -257)`}>{bench}</g>
          </AthleteAtDesk>
        </g>
      )}
      <WorkshopFront setup={setup} />
    </svg>
  );
});
