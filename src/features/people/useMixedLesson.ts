import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { FormId } from "../../game/types";
import { getSceneStudentCount } from "./instructorLesson";
import { fillLesson, sampleLesson, type LessonSchool } from "./mixedLesson";

const LESSON_INTERVAL_MS = 10_000;

export interface LessonInfo {
  studentsInCourses: number;
  activeMembers: number;
  schoolYear: number;
  coverage: readonly FormId[];
  hasInstructors: boolean;
  hasTechnician: boolean;
  children?: ReactNode;
}

function readLesson(school: LessonSchool | undefined, info: LessonInfo, turn: number) {
  // Conserviamo anche i posti nascosti da un pannello stretto, senza trattenere
  // l'intera rubrica della scuola per la durata della lezione.
  const count = school && info.hasInstructors
    ? getSceneStudentCount(info.studentsInCourses, info.activeMembers, false) : 0;
  const pupils = school && count ? fillLesson(sampleLesson(school, count, [], turn), count, []) : [];
  return { info, pupils, turn };
}

export function useMixedLesson(school: LessonSchool | undefined, info: LessonInfo, still: boolean) {
  const [lesson, setLesson] = useState(() => readLesson(school, info, 0));
  const latest = useRef({ school, info, still });
  useLayoutEffect(() => { latest.current = { school, info, still }; });
  const enabled = !!school;
  useEffect(() => {
    if (!enabled) return;
    // Anche una classe vuota ha il proprio turno. I dieci secondi decorrono
    // dal cambio mostrato, senza recuperare scadenze arretrate dopo una pausa.
    const timer = window.setTimeout(() => {
      const { school, info, still } = latest.current;
      setLesson(readLesson(school, info, still ? 0 : lesson.turn + 1));
    }, LESSON_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, lesson]);
  return lesson;
}
