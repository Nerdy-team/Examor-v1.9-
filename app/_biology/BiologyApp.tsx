"use client";
// Biology Lab. Lives apart from exam making and the other Labs: everything is in app/_biology (plan: PLAN.md).
// Layout: the 3D view fills the window; over it the top bar, the phase title, the level bar, the corner window of the
// element clicked, the scale bar and the timeline.

import "./biology.css";
import { useEffect, useRef, useState } from "react";
import { clock, startClock, usePhase, useStep } from "./core/clock";
import { view } from "./core/view";
import { useAppLang } from "./i18n";
import { LESSONS } from "./lessons";
import { LevelBar, PhaseTitle, ScaleBar, TopBar } from "./ui/Bars";
import { CodeTable } from "./ui/CodeTable";
import { CompareTable } from "./ui/CompareTable";
import { SidePanels } from "./ui/SidePanel";
import { BenchBar } from "./ui/Benches";
import { InfoCard } from "./ui/InfoCard";
import { NextLesson } from "./ui/NextLesson";
import { Timeline } from "./ui/Timeline";
import Stage, { overlay } from "./view3d/Stage";

const KEY = "examor.biology.lesson";

function savedLesson(): string {
  try {
    return localStorage.getItem(KEY) ?? LESSONS[0].id;
  } catch {
    return LESSONS[0].id;
  }
}

export default function BiologyApp() {
  const lang = useAppLang();
  const [lessonId, setLessonId] = useState(savedLesson);
  const lesson = LESSONS.find((l) => l.id === lessonId) ?? LESSONS[0];
  /** where a lesson opened from another one's end starts (a level, a moment) */
  const entry = useRef<{ level?: string; t?: number } | null>(null);
  const openLesson = (id: string, at?: { level?: string; t?: number }) => {
    entry.current = at ?? null;
    setLessonId(id);
  };

  // a lesson opened: its clock from the start (or the moment asked), its top level (or the level asked)
  useEffect(() => {
    const at = entry.current;
    entry.current = null;
    clock.load(lesson.duration);
    view.open(at?.level && lesson.levels[at.level] ? at.level : lesson.root);
    if (at?.t) clock.seek(at.t);
    try {
      localStorage.setItem(KEY, lesson.id);
    } catch {}
  }, [lesson]);

  useEffect(() => startClock(), []);

  // the microscope turns to the one of each phase (at once when the lesson opens, with a fade after)
  const phase = usePhase(lesson.phases);
  const opened = useRef("");
  useEffect(() => {
    if (!lesson.scope) return;
    const first = opened.current !== lesson.id;
    opened.current = lesson.id;
    view.setScope(lesson.scope.at(clock.get().t), first);
  }, [lesson, phase]);

  // the view goes where the new phase (or step, if it names its own level) happens: while the lesson plays, and when
  // the time is moved to another phase (once the timeline is let go of a moment, not through every phase passed).
  // Not when the lesson has just opened (it opens at the level asked).
  const step = useStep(lesson.phases);
  const followed = useRef("");
  useEffect(() => {
    const first = followed.current !== lesson.id;
    followed.current = lesson.id;
    const to = (step && lesson.phaseLevel?.[step.id]) || lesson.phaseLevel?.[phase.id];
    if (first || !to || !lesson.levels[to]) return;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      const v = view.get();
      if (v.bench || v.level === to) return;
      // a dive still on its way (a heavy level coming in): this one after it
      if (v.moving) wait = setTimeout(go, 150);
      else view.dive(to, [0, 0, 0]);
    };
    if (clock.get().playing) go();
    else wait = setTimeout(go, 250);
    return () => clearTimeout(wait);
  }, [lesson, phase, step]);

  // keys: space plays or pauses, the arrows move in time, Escape closes the window
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, [contenteditable=true]")) return;
      if (e.key === " " && !el.closest("button, a, [role=slider]")) {
        e.preventDefault();
        clock.toggle();
      } else if (e.key === "ArrowLeft" && !el.closest("[role=slider]")) clock.seek(clock.get().t - (e.shiftKey ? 10 : 2));
      else if (e.key === "ArrowRight" && !el.closest("[role=slider]")) clock.seek(clock.get().t + (e.shiftKey ? 10 : 2));
      else if (e.key === "Escape") view.deselect();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);

  // window.__bio for end-to-end tests: the clock and the view
  useEffect(() => {
    (window as unknown as { __bio: unknown }).__bio = { clock, view };
  }, []);

  return (
    <div className="bio relative h-screen w-full overflow-hidden select-none" lang={lang} data-testid="bio-root">
      <Stage lesson={lesson} />
      <div ref={(e) => void (overlay.fade = e)} className="pointer-events-none absolute inset-0 bg-[#000]" style={{ opacity: 0 }} />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col">
        <TopBar lesson={lesson} lessons={LESSONS} onLesson={setLessonId} />
        <div className="flex items-start justify-between gap-3 px-3">
          <LevelBar lesson={lesson} />
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-16 flex justify-center">
        <div className="flex flex-col items-center">
          <PhaseTitle lesson={lesson} />
          <BenchBar lesson={lesson} />
        </div>
      </div>
      <div className="pointer-events-none absolute start-3 top-[104px] bottom-[150px] flex flex-col items-start gap-2 overflow-y-auto">
        <CodeTable key={lesson.id} lesson={lesson} onLesson={(id) => openLesson(id)} />
        <CompareTable lesson={lesson} />
        <SidePanels lesson={lesson} />
      </div>
      <div className="pointer-events-none absolute end-3 top-[104px] bottom-[110px] flex flex-col items-end overflow-y-auto">
        <InfoCard lesson={lesson} lessons={LESSONS} onLesson={openLesson} />
      </div>
      <div className="pointer-events-none absolute start-4 bottom-[104px]">
        <ScaleBar />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-[104px] flex justify-center">
        <NextLesson lesson={lesson} lessons={LESSONS} onLesson={openLesson} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
        <Timeline lesson={lesson} />
      </div>
    </div>
  );
}
