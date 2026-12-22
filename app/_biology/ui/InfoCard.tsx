"use client";
// The corner window of the element clicked: its small 3D model turning, its name, size, what it is doing now, a short
// definition, and "Zoom in" when it has a level under it.

import { Canvas, useFrame } from "@react-three/fiber";
import { BookOpen, X, ZoomIn } from "lucide-react";
import { useRef, type ReactNode } from "react";
import type * as THREE from "three";
import { usePhase, useStep } from "../core/clock";
import { deeperOf, type Lesson } from "../core/lesson";
import { useView, view } from "../core/view";
import { tx, useLang } from "../i18n";
import { STRINGS } from "../strings";
import { BodyPiece } from "../human/minis";
import { type System, SYSTEM_NAMES } from "../human/state";

export function InfoCard({
  lesson,
  lessons,
  onLesson,
}: {
  lesson: Lesson;
  lessons: Lesson[];
  onLesson: (id: string, entry?: { level?: string; t?: number }) => void;
}) {
  const lang = useLang();
  const s = STRINGS[lang];
  const sel = useView((v) => v.selected);
  const phase = usePhase(lesson.phases);
  const step = useStep(lesson.phases);
  const level = useView((v) => v.level);
  const el = sel ? lesson.elements[sel.id] : null;
  if (!sel || !el) return null;
  // a part of the body: its own name and shape; the lesson's organs keep their window
  const part = sel.part && sel.id === "body" ? sel.part : null;
  const title = part ? part.name[0].toUpperCase() + part.name.slice(1) : tx(el.name, lang);
  const about = tx(part ? SYSTEM_NAMES[part.system as System] : el.def, lang);
  const now = (step && el.now?.[step.id]) ?? el.now?.[phase.id];
  const to = part ? null : deeperOf(lesson, el.id, level);
  const deeper = to ? lesson.levels[to] : null;
  const other = el.lesson ? lessons.find((l) => l.id === el.lesson!.lesson) : null;
  return (
    <aside
      key={part ? `${part.layer} ${part.part}` : el.id}
      className="bio-card bio-glass pointer-events-auto flex w-[300px] flex-col overflow-hidden rounded-2xl"
      aria-label={title}
      data-testid="bio-card"
    >
      <div className="relative h-[150px] bg-[radial-gradient(circle_at_50%_45%,rgb(255_255_255/0.07),transparent_70%)]">
        <Canvas dpr={[1, 2]} camera={{ position: [0, 0.5, 4.4], fov: 35 }} gl={{ antialias: true }} data-testid="bio-mini">
          <ambientLight intensity={0.5} />
          <hemisphereLight args={["#cfe3ff", "#1b1024", 0.7]} />
          <directionalLight position={[3, 4, 5]} intensity={1.8} />
          <Spin>
            {part ? <BodyPiece pieces={[{ layer: part.layer, part: part.part }]} /> : <el.Mini />}
          </Spin>
        </Canvas>
        <button
          type="button"
          aria-label={s.close}
          title={s.close}
          onClick={() => view.deselect()}
          className="absolute end-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-(--b-field) text-(--b-ink-2) hover:bg-(--b-field-hover)"
          data-testid="bio-card-close"
        >
          <X size={14} strokeWidth={2.4} />
        </button>
      </div>
      <div className="flex flex-col gap-2.5 px-4 pt-3 pb-4">
        <h2 className="flex items-center gap-2 text-[15px] leading-snug font-semibold" dir="auto">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: el.color }} />
          <span dir="auto">{title}</span>
        </h2>
        {(el.size || now) && (
          <div className="flex flex-col divide-y divide-(--b-sep) overflow-hidden rounded-xl bg-(--b-group) text-[13px]">
            {el.size && <Row label={s.size}>{tx(el.size, lang)}</Row>}
            {now && <Row label={s.now}>{tx(now, lang)}</Row>}
          </div>
        )}
        {about !== title && (
          <p className="text-[13px] leading-relaxed text-(--b-ink-2)" dir="auto" data-testid="bio-card-def">
            {about}
          </p>
        )}
        {deeper && (
          <button
            type="button"
            onClick={() => view.dive(deeper.id, sel.point)}
            className="flex h-8 items-center justify-center gap-1.5 rounded-full bg-(--b-accent) text-[13px] font-semibold text-[#fff] transition-opacity hover:opacity-90"
            data-testid="bio-zoom"
          >
            <ZoomIn size={15} strokeWidth={2.4} />
            {s.zoomIn} · {tx(deeper.name, lang)}
          </button>
        )}
        {other && (
          <button
            type="button"
            onClick={() => onLesson(other.id, { level: el.lesson!.level, t: el.lesson!.t })}
            className="flex h-8 items-center justify-center gap-1.5 rounded-full bg-(--b-field) px-3 text-[13px] font-semibold text-(--b-ink) transition-colors hover:bg-(--b-field-hover)"
            data-testid="bio-card-lesson"
          >
            <BookOpen size={15} strokeWidth={2.2} />
            <span dir="auto">{tx(other.title, lang)}</span>
            <span className="text-[11px] text-(--b-soft)" dir="auto">
              {tx(other.program, lang)}
            </span>
          </button>
        )}
      </div>
    </aside>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-3 py-1.5">
      <span className="shrink-0 text-(--b-soft)">{label}</span>
      <span className="text-end font-medium text-(--b-ink)" dir="auto">
        {children}
      </span>
    </div>
  );
}

/** turns the model slowly, a little tilted */
function Spin({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.5;
  });
  return (
    <group rotation={[0.25, 0, 0]}>
      <group ref={ref}>{children}</group>
    </group>
  );
}
