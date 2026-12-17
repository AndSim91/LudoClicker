import { memo } from "react";
import { getGymLayout, TAPE_RADIUS } from "./gymHall";
import { GymTapeRing } from "./GymTapeRing";
import { FloorCrest } from "./GymParquet";
import { SCENE_HEIGHT } from "./instructorLesson";

// La palestra e la lezione sono sulla stessa pagina. Riutilizziamo soltanto
// le sue quinte SVG, senza istanziare altri duelli, arbitri o timer.
export const LessonBackdrop = memo(function LessonBackdrop({ stage, width }: { stage: number; width: number }) {
  const { venue, threshold, frame } = getGymLayout(stage);
  const room = venue === "room";
  const hall = venue === "hall";
  const horizon = hall ? 136 : room ? 139 : 131;
  const floor = 73;
  const height = horizon - frame.y;
  const scale = floor / height;
  const span = Math.min(width / scale, frame.w);
  const backdropWidth = Math.min(width, frame.w * scale);
  const wing = (width - backdropWidth) / 2;
  const view = `${320 - span / 2} ${frame.y} ${span} ${height}`;
  return (
    <svg className={`iscene-backdrop is-${venue}`} data-members={threshold}
      viewBox={`0 0 ${width} ${SCENE_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="lesson-depth" x2="0" y2="1">
          <stop stopColor="#03162b" stopOpacity=".05" />
          <stop offset=".37" stopColor="#011329" stopOpacity=".14" />
          <stop offset=".62" stopColor="#031025" stopOpacity=".64" />
          <stop offset=".83" stopColor="#011027" stopOpacity=".23" />
          <stop offset="1" stopColor="#00091e" stopOpacity=".65" />
        </linearGradient>
        <radialGradient id="lesson-pool">
          <stop stopColor={hall ? "#77eaff" : "#ffda8b"} stopOpacity=".38" />
          <stop offset="1" stopColor="#97d5ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={width} height={SCENE_HEIGHT} fill="#05172c" />
      {wing > 0 && (
        <g>
          <defs>
            <linearGradient id="lesson-wing" x2="0" y2="1">
              <stop stopColor="#031025" />
              <stop offset=".48" stopColor={hall ? "#143958" : "#254554"} />
              <stop offset="1" stopColor="#040d18" />
            </linearGradient>
          </defs>
          {[0, 1].map(side => (
            <g key={side} transform={side ? `translate(${width} 0) scale(-1 1)` : undefined}>
              <rect width={wing + 1} height={floor} fill="url(#lesson-wing)" />
              <path d={`M0 0L${wing} 24H0Z`} fill="#020c1c" />
              <path d={`M0 7L${wing} 23M0 22H${wing}M0 65H${wing}`} stroke="#54718a" strokeWidth=".6" />
              <path d={`M${wing - 2} 0V${floor}`} stroke="#031226" strokeWidth="4" />
              <path d={`M${wing - 4} 0V${floor}`} stroke={hall ? "#4989ac" : "#b88e57"} strokeWidth=".8" />
            </g>
          ))}
        </g>
      )}
      <svg width={backdropWidth} x={wing} height={floor} viewBox={view} overflow="hidden">
        {room && (
          <>
            <use href="#gym-walls" />
            {stage < 2 ? (
              <g transform="translate(320 0)">
                <g className="gym-bulb" style={{ transformOrigin: "0 0" }}>
                  <use href="#gym-fixture-320" x="-320" />
                </g>
              </g>
            ) : <><use href="#gym-fixture-219" /><use href="#gym-fixture-421" /></>}
          </>
        )}
        <use href="#gym-interior" />
      </svg>
      <svg y={floor} width={width} height={SCENE_HEIGHT - floor}
        viewBox={`${320 - span / 2} ${horizon} ${span} ${room ? 53 : hall ? 76 : 66}`}
        preserveAspectRatio="none" overflow="hidden">
        <use href="#gym-surface" />
      </svg>
      <path d={`M0 ${floor}H${width}`} stroke={hall ? "#75e3ff" : "#ffce88"} strokeOpacity=".58" />
      <ellipse cx={width / 2} cy="99" rx={width * .67} ry="30" fill="url(#lesson-pool)" />
      {hall ? (
        <ellipse cx={width / 2} cy="98" rx={width * .49} ry="22" stroke="#adf3ff"
          strokeOpacity=".64" strokeWidth="1.25" fill="#308d96" fillOpacity=".15" />
      ) : stage >= 1 && (
        <g transform={`translate(${width / 2} 98) scale(${width * .49 / TAPE_RADIUS} 1.65) translate(0 -154)`}
          opacity=".62">
          <GymTapeRing cx={0} black={threshold >= 500} />
        </g>
      )}
      {threshold >= 500 && (
        <g transform={`translate(${width / 2} 98) scale(.8) translate(0 -154)`} opacity=".74">
          <FloorCrest cx={0} dark={hall} />
        </g>
      )}
      <rect width={width} height={SCENE_HEIGHT} fill="url(#lesson-depth)" />
    </svg>
  );
});
