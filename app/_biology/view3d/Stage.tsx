"use client";
// The 3D view: black, lit softly, the level shown now, and the camera. Going down a level, the camera dives to the element
// and the scene fades to black; the inner level comes in diving too. Going up, it pulls back and the outer level comes in
// from where the inner one sits in it. The scale bar is written here, every frame, from the camera's distance.

import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { type Lesson, type LevelDef, levelPath, type Vec3 } from "../core/lesson";
import { fmtLength, niceLength } from "../core/math";
import { type Move, useView, view } from "../core/view";
import { LessonCtx } from "./Pick";
import { photoView } from "../core/photo";
import { type Quality, useQuality } from "../core/quality";
import { lessonEnds, ownPicture } from "./own";

/** the black veil over the canvas and the scale bar's parts, written to directly (no React render per frame) */
export const overlay = {
  fade: null as HTMLDivElement | null,
  bar: null as HTMLDivElement | null,
  barText: null as HTMLSpanElement | null,
};

export default function Stage({ lesson }: { lesson: Lesson }) {
  const level = useView((s) => s.level);
  const q = useQuality();
  const def = lesson.levels[level];
  const down = useRef<[number, number] | null>(null);
  useEffect(() => () => lessonEnds.forEach((f) => f()), [lesson]);
  return (
    <div
      className="absolute inset-0"
      onPointerDown={(e) => (down.current = [e.clientX, e.clientY])}
      data-testid="bio-stage"
    >
      <Canvas
        // (a new canvas when the quality goes to or from low: edge smoothing is set when it starts)
        key={q === "low" ? "low" : "fine"}
        dpr={q === "low" ? 1 : [1, 2]}
        camera={{ fov: 35, near: 0.05, far: 600, position: [0, 6, 34] }}
        gl={{ antialias: q !== "low", preserveDrawingBuffer: true }}
        // cells cut away: their parts are clipped by planes of their own
        onCreated={({ gl }) => void (gl.localClippingEnabled = true)}
        raycaster={{ params: { Points: { threshold: 0.18 }, Line: { threshold: 0.1 }, Mesh: {}, LOD: {}, Sprite: {} } }}
        onPointerMissed={(e) => {
          // a click on nothing (not the end of a turn of the camera) clears the selection
          const d = down.current;
          if (e.type === "click" && d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 5) view.deselect();
        }}
      >
        <color attach="background" args={["#000000"]} />
        <ambientLight intensity={0.45} />
        <hemisphereLight args={["#cfe3ff", "#1b1024", 0.7]} />
        <directionalLight position={[10, 14, 12]} intensity={1.8} />
        <directionalLight position={[-12, -4, -10]} intensity={0.5} color="#9d8cff" />
        <LessonCtx.Provider value={lesson}>
          <PhotoReg />
          <Speed q={q} />
          <Rig lesson={lesson} />
          {def && <def.Scene key={def.id} />}
        </LessonCtx.Provider>
      </Canvas>
      <Cursor />
    </div>
  );
}

/**
 * Keeps the lab smooth on a weak computer. Auto and low: when frames come too slowly the view is drawn with fewer pixels,
 * and with more again once they come fast (never above the screen's); if even the fewest are too slow (auto), or always
 * (low), it is drawn at most 30 times a second, taking over the drawing (a frame too soon is skipped).
 */
function Speed({ q }: { q: Quality }) {
  const setDpr = useThree((s) => s.setDpr);
  const st = useRef({ dpr: 0, last: 0, sum: 0, n: 0, slow: 0, capped: false, drawn: 0 });
  useFrame(({ gl, scene, camera }) => {
    // a level that draws itself, at its own pace
    if (ownPicture.current) return ownPicture.current();
    const s = st.current;
    const now = performance.now();
    const top = q === "low" ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const floor = q === "low" ? 0.6 : 0.7;
    if (!s.dpr) s.dpr = top;
    // the frames' pace (a frame after a pause says nothing of how fast it draws)
    const gap = now - s.last;
    s.last = now;
    if (q !== "high" && gap < 250) {
      s.sum += gap;
      s.n++;
      if (s.n >= 40) {
        const avg = s.sum / s.n;
        s.sum = 0;
        s.n = 0;
        const next = avg > 40 ? Math.max(floor, s.dpr * 0.8) : avg < 22 ? Math.min(top, s.dpr * 1.15) : s.dpr;
        if (Math.abs(next - s.dpr) > 0.01) {
          s.dpr = next;
          setDpr(next);
        }
        // already at the fewest pixels and still slow: the frames are capped (auto), until it is fast again
        s.slow = avg > 45 && s.dpr <= floor + 0.01 ? s.slow + 1 : avg < 24 ? 0 : s.slow;
        s.capped = s.slow >= 2;
      }
    }
    const cap = q === "low" || (q === "auto" && s.capped);
    if (cap && now - s.drawn < 1000 / 30 - 2) return;
    s.drawn = now;
    gl.render(scene, camera);
  }, 1);
  return null;
}

/** the canvas and camera, for pictures for exams */
function PhotoReg() {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const c = gl.domElement;
    photoView.register(c, camera, gl, scene);
    return () => photoView.unregister(c);
  }, [gl, camera, scene]);
  return null;
}

/** the pointer becomes a hand over anything that can be clicked */
function Cursor() {
  const hovered = useView((s) => s.hovered);
  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "";
    return () => void (document.body.style.cursor = "");
  }, [hovered]);
  return null;
}

interface Pose {
  p: THREE.Vector3;
  t: THREE.Vector3;
}

interface Leg {
  from: Pose;
  to: Pose;
  dur: number;
  /** the veil's opacity at the start and the end, and the share of the leg over which it changes */
  fade: [number, number, number, number];
  ease: (x: number) => number;
  /** done at the end of the leg (switching the level) */
  end?: () => void;
}

const easeIn = (x: number) => x * x * x;
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

const v3 = (a: Vec3) => new THREE.Vector3(...a);

function homeOf(def: LevelDef, zoom = 1): Pose {
  const t = v3(def.camera.target);
  return { p: v3(def.camera.position).sub(t).multiplyScalar(zoom).add(t), t };
}

function Rig({ lesson }: { lesson: Lesson }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const height = useThree((s) => s.size.height);
  const legs = useRef<Leg[]>([]);
  const time = useRef(0);
  const level = useView((s) => s.level);
  const move = useView((s) => s.move);
  const placed = useRef("");

  const limits = (def: LevelDef | null) => {
    const c = controls.current;
    if (!c) return;
    c.minDistance = def ? def.camera.min : 0;
    c.maxDistance = def ? def.camera.max : Infinity;
  };
  const put = (pose: Pose) => {
    camera.position.copy(pose.p);
    controls.current?.target.copy(pose.t);
    camera.lookAt(pose.t);
    controls.current?.update();
  };
  const now = (): Pose => ({ p: camera.position.clone(), t: controls.current?.target.clone() ?? new THREE.Vector3() });

  // a level shown without a move (the lesson opened): the camera at its place at once
  useEffect(() => {
    const def = lesson.levels[level];
    if (!def || legs.current.length || placed.current === level) return;
    placed.current = level;
    limits(def);
    put(homeOf(def));
    if (overlay.fade) overlay.fade.style.opacity = "0";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson, level]);

  const planMove = (m: Move, from: string, target: LevelDef, start: Pose): Leg[] => {
    const home = homeOf(target);
    if (m.kind === "look") {
      const to = m.pose ? { p: v3(m.pose.position), t: v3(m.pose.target) } : home;
      return [{ from: start, to, dur: 1.4, fade: [0, 0, 0, 1], ease: easeInOut }];
    }
    if (m.kind === "home") {
      return [{ from: start, to: homeOf(target, view.get().homeZoom), dur: 0.8, fade: [0, 0, 0, 1], ease: easeInOut }];
    }
    const arrive = (from: Pose): Leg => ({
      from,
      to: home,
      dur: 1.05,
      fade: [1, 0, 0, 0.75],
      ease: easeOut,
      end: () => {
        limits(target);
        placed.current = target.id;
        view.set({ moving: false });
        // the new level asked to be framed from farther while the camera was on its way
        if (Math.abs(view.get().homeZoom - 1) > 1e-3) view.home();
      },
    });
    const switchTo = () => {
      placed.current = target.id;
      view.set({ level: target.id });
    };
    if (m.kind === "in") {
      const point = v3(m.point ?? [0, 0, 0]);
      const dir = start.p.clone().sub(point).normalize();
      const close = start.p.distanceTo(point) * 0.06;
      const dive: Leg = {
        from: start,
        to: { p: point.clone().addScaledVector(dir, close), t: point },
        dur: 0.85,
        fade: [0, 1, 0.45, 1],
        ease: easeIn,
        end: switchTo,
      };
      const far = home.p.clone().sub(home.t).multiplyScalar(2.6).add(home.t);
      return [dive, arrive({ p: far, t: home.t.clone() })];
    }
    // out: pull back, then come out of the inner level's place in the outer one
    const back = start.p.clone().sub(start.t).multiplyScalar(3).add(start.t);
    const pull: Leg = { from: start, to: { p: back, t: start.t.clone() }, dur: 0.7, fade: [0, 1, 0.3, 1], ease: easeIn, end: switchTo };
    const path = levelPath(lesson, from).map((l) => l.id);
    const child = path[path.indexOf(target.id) + 1];
    const anchor = v3(target.anchors[child] ?? target.camera.target);
    const homeDir = home.p.clone().sub(home.t);
    const near = { p: anchor.clone().addScaledVector(homeDir, 0.12), t: anchor };
    return [pull, arrive(near)];
  };

  // a move asked for
  useEffect(() => {
    if (!move) return;
    const from = view.get().level;
    const target = lesson.levels[move.level];
    if (!target) return;
    legs.current = planMove(move, from, target, now());
    time.current = 0;
    limits(null);
    view.set({ moving: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [move?.n]);

  const bar = useRef({ px: -1, text: "" });

  useFrame((_, dt) => {
    const leg = legs.current[0];
    if (leg) {
      time.current += Math.min(dt, 0.05);
      const x = Math.min(time.current / leg.dur, 1);
      const k = leg.ease(x);
      camera.position.lerpVectors(leg.from.p, leg.to.p, k);
      controls.current?.target.lerpVectors(leg.from.t, leg.to.t, k);
      camera.lookAt(controls.current?.target ?? leg.to.t);
      const [a, b, s0, s1] = leg.fade;
      const f = s1 > s0 ? Math.min(Math.max((x - s0) / (s1 - s0), 0), 1) : 1;
      if (overlay.fade) overlay.fade.style.opacity = String(a + (b - a) * f);
      if (x >= 1) {
        legs.current.shift();
        time.current = 0;
        leg.end?.();
        if (!legs.current.length) {
          if (overlay.fade) overlay.fade.style.opacity = "0";
          if (view.get().moving) view.set({ moving: false });
          limits(lesson.levels[view.get().level]);
        }
      }
    }
    // the scale bar: the real length of about 140 px at the distance looked at
    const def = lesson.levels[view.get().level];
    const c = controls.current;
    if (def && c && overlay.bar && overlay.barText) {
      const d = camera.position.distanceTo(c.target);
      const perPx = ((2 * d * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(height, 1)) * def.unit;
      // a level with no real size (a diagram, unit 0) has no scale bar
      const L = def.unit > 0 ? niceLength(perPx * 140) : 0;
      const px = def.unit > 0 ? Math.round(L / perPx) : 0;
      const text = def.unit > 0 ? fmtLength(L) : "";
      if (px !== bar.current.px || text !== bar.current.text) {
        bar.current = { px, text };
        overlay.bar.style.width = `${px}px`;
        overlay.bar.style.visibility = px > 0 ? "visible" : "hidden";
        overlay.barText.textContent = text;
      }
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.6}
      zoomSpeed={0.9}
      panSpeed={0.6}
    />
  );
}
