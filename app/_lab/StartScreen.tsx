"use client";

import { ArrowLeft, Copy, FlaskConical, FolderOpen, Search, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { fitView } from "./edit";
import { Sim } from "./engine";
import { useLab } from "./i18n";
import type { ExpInfo } from "./labStore";
import { READY_MADE, pick, type ReadyMade } from "./presets";
import { HAND_FONT, circlePts, line } from "./draw";
import { SceneSvg } from "./SceneSvg";
import { EllipseCineArt, FramesArt, GravitationArt, KeplerCineArt, MoonArt, PlanetsArt, SatelliteCineArt, SpaceStartArt } from "./spaceArt";
import { LEVELS, SCENES } from "./scenes";
import type { Experiment, SceneKind } from "./types";

// Where the Lab opens: an empty scene of one of the scene types, a ready-made experiment (sorted by year, unit and lesson, as in
// the official program), or one of the teacher's own experiments. Every picture here is the real scene, drawn small.

// drawn twice the size of the card and scaled down, so the labels stay small beside the objects
const TW = 640;
const TH = 360;

function Thumb({ make, dark, fresh }: { make: () => Experiment; dark: boolean; fresh?: boolean }) {
  const drawn = useMemo(() => {
    const e = make();
    e.display.windows = [];
    // the same framing as when it opens (a scene is about 1040 px wide), fitted when the experiment says nothing
    e.view = fresh || e.scene === "space" ? fitView(e, TW, TH, 60) : { ...e.view, zoom: (e.view.zoom * TW) / 1040 };
    return { e, sim: new Sim(e) };
    // (a ready-made experiment never changes)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="pointer-events-none">
      <SceneSvg exp={drawn.e} sim={drawn.sim} frame={0} W={TW} H={TH} dark={dark} bare />
    </div>
  );
}

/** The projectile experiment's own picture, drawn by hand as the Lab's hand-drawn style draws (wobbly ink on graph paper,
 *  coloured-pencil hatching): a ball on its parabola, the launch v₀ and α, the summit S and its height H, the images of
 *  the chronophotography and the range d (an illustration, not the scene) */
function ProjectileArt() {
  const inkC = "#2a2a2a";
  const O = { x: 70, y: 280 };
  const R = 470;
  const top = 190;
  const at = (s: number) => ({ x: O.x + R * s, y: O.y - 4 * top * s * (1 - s) });
  const curve = Array.from({ length: 41 }, (_, k) => at(k / 40));
  const dots = Array.from({ length: 13 }, (_, k) => at(k / 12));
  const ball = at(0.3);
  const len = Math.hypot(R, 4 * top);
  const u = { x: R / len, y: (-4 * top) / len };
  const v0 = { x: O.x + u.x * 96, y: O.y + u.y * 96 };
  const S = at(0.5);
  const I = at(1);
  const hand = (pts: { x: number; y: number }[], seed: number, closed = false, amp = 1.4) => line(pts, closed, true, seed, amp);
  // an arrow as a hand draws it: the line, then the two strokes of its head
  const arrow = (a: { x: number; y: number }, b: { x: number; y: number }, color: string, seed: number, w = 2.6) => {
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / L;
    const uy = (b.y - a.y) / L;
    const h = 14;
    const wing = (sd: number) => ({ x: b.x - ux * h - uy * h * 0.5 * sd, y: b.y - uy * h + ux * h * 0.5 * sd });
    return (
      <g stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={hand([a, b], seed)} />
        <path d={hand([wing(1), b, wing(-1)], seed + 1, false, 0.8)} />
      </g>
    );
  };
  const text = (x: number, y: number, s: string, size = 30, anchor: "start" | "middle" | "end" = "start", color = inkC) => (
    <text x={x} y={y} fontSize={size} fontFamily={HAND_FONT} fill={color} textAnchor={anchor}>
      {s}
    </text>
  );
  // the grass: little tufts along the ground
  const tufts: string[] = [];
  for (let x = 14; x < 640; x += 23) {
    const k = (x * 7) % 5;
    tufts.push(`M${x},${O.y} l${-3 - (k % 2)},${-8 - k} M${x + 3},${O.y} l1,${-10 - k} M${x + 6},${O.y} l${4 + (k % 3)},${-7 - k}`);
  }
  const grid: ReactNode[] = [];
  for (let x = 20; x < 640; x += 40) grid.push(<line key={`gx${x}`} x1={x} y1={0} x2={x} y2={360} />);
  for (let y = 20; y < 360; y += 40) grid.push(<line key={`gy${y}`} x1={0} y1={y} x2={640} y2={y} />);
  const cloud = (cx: number, cy: number, sc: number, seed: number) => {
    const pts = [
      { x: cx - 46 * sc, y: cy + 8 * sc },
      { x: cx - 40 * sc, y: cy - 8 * sc },
      { x: cx - 18 * sc, y: cy - 16 * sc },
      { x: cx, y: cy - 26 * sc },
      { x: cx + 24 * sc, y: cy - 18 * sc },
      { x: cx + 44 * sc, y: cy - 6 * sc },
      { x: cx + 48 * sc, y: cy + 8 * sc },
    ];
    return <path d={hand(pts, seed, true, 1.2)} fill="#ffffff" stroke="#8aa5c8" strokeWidth={2} strokeLinejoin="round" />;
  };
  // the arc of α, from the horizontal up to v₀
  const alphaArc = Array.from({ length: 7 }, (_, k) => {
    const a = (k / 6) * Math.atan2(-u.y, u.x);
    return { x: O.x + Math.cos(a) * 44, y: O.y - Math.sin(a) * 44 };
  });
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Projectile" className="pointer-events-none">
      <defs>
        <pattern id="pa-yellow" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#f5b915" strokeWidth="2.2" />
        </pattern>
        <pattern id="pa-orange" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#ea580c" strokeWidth="2" />
        </pattern>
        <pattern id="pa-earth" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <line x1="0" y1="0" x2="0" y2="9" stroke="#b08a5a" strokeWidth="1.6" opacity="0.7" />
        </pattern>
      </defs>
      {/* the paper */}
      <rect width="640" height="360" fill="#faf7ee" />
      <g stroke="#ece6d3" strokeWidth={1}>
        {grid}
      </g>
      {/* the sun and the clouds */}
      <path d={hand(circlePts({ x: 562, y: 62 }, 23, 18), 12, true, 1.2)} fill="#fdeaa0" />
      <path d={hand(circlePts({ x: 562, y: 62 }, 24, 18), 11, true, 1.6)} fill="url(#pa-yellow)" stroke="#d99a06" strokeWidth={2.2} />
      <g stroke="#d99a06" strokeWidth={2} strokeLinecap="round">
        {Array.from({ length: 8 }, (_, k) => {
          const a = (k / 8) * Math.PI * 2 + 0.2;
          return <line key={k} x1={562 + Math.cos(a) * 32} y1={62 + Math.sin(a) * 32} x2={562 + Math.cos(a) * 42} y2={62 + Math.sin(a) * 42} />;
        })}
      </g>
      {cloud(160, 72, 1, 21)}
      {cloud(440, 112, 0.75, 22)}
      {/* the ground: the earth hatched, the grass, the line of the ground */}
      <rect x="0" y={O.y} width="640" height={360 - O.y} fill="url(#pa-earth)" />
      <path d={tufts.join(" ")} stroke="#4f9a3b" strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <path d={hand([{ x: 0, y: O.y }, { x: 640, y: O.y }], 31, false, 1.6)} stroke={inkC} strokeWidth={2.6} fill="none" />
      {/* the parabola, its images, the summit and its height */}
      <path d={hand(curve, 41, false, 1)} fill="none" stroke="#555" strokeWidth={2} strokeDasharray="8 7" strokeLinecap="round" />
      {dots.map((p, k) => (
        <path key={k} d={hand(circlePts(p, 3.6, 8), 50 + k, true, 0.6)} fill={inkC} />
      ))}
      <path d={hand([S, { x: S.x, y: O.y }], 61)} stroke={inkC} strokeWidth={1.8} strokeDasharray="6 6" fill="none" />
      {text(S.x + 9, (S.y + O.y) / 2 + 8, "H")}
      {text(S.x, S.y - 14, "S", 30, "middle")}
      {/* the launch: v₀ and α */}
      <path d={hand([O, { x: O.x + 124, y: O.y }], 71)} stroke={inkC} strokeWidth={1.6} strokeDasharray="6 6" fill="none" />
      <path d={hand(alphaArc, 72, false, 0.8)} stroke={inkC} strokeWidth={2} fill="none" />
      {text(O.x + 52, O.y - 12, "α", 28)}
      {arrow(O, v0, "#1f2937", 81, 3)}
      {text(v0.x - 64, v0.y + 8, "v₀", 30)}
      <path d={hand([{ x: v0.x - 62, y: v0.y - 22 }, { x: v0.x - 40, y: v0.y - 22 }], 82, false, 0.5)} stroke={inkC} strokeWidth={1.8} fill="none" />
      <path d={`M${v0.x - 45},${v0.y - 26} l5,4 l-5,4`} stroke={inkC} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      {/* the ball in flight, its speed lines, its weight */}
      <g stroke="#9ca3af" strokeWidth={2} strokeLinecap="round">
        <line x1={ball.x - 34} y1={ball.y + 26} x2={ball.x - 22} y2={ball.y + 12} />
        <line x1={ball.x - 40} y1={ball.y + 14} x2={ball.x - 26} y2={ball.y - 1} />
      </g>
      {arrow(ball, { x: ball.x, y: ball.y + 66 }, "#dc2626", 91, 2.8)}
      {text(ball.x + 10, ball.y + 66, "P", 26, "start", "#dc2626")}
      <path d={hand(circlePts(ball, 13, 14), 93, true, 0.8)} fill="#fdba74" />
      <path d={hand(circlePts(ball, 14, 14), 92, true, 1)} fill="url(#pa-orange)" stroke="#9a3412" strokeWidth={2.4} />
      {/* O, I and the range d */}
      <path d={hand(circlePts(O, 4.5, 8), 101, true, 0.6)} fill={inkC} />
      <path d={hand(circlePts(I, 4.5, 8), 102, true, 0.6)} fill={inkC} />
      {text(O.x - 32, O.y + 34, "O")}
      {text(I.x + 6, I.y + 34, "I")}
      {arrow({ x: (O.x + I.x) / 2 - 22, y: 326 }, { x: O.x + 2, y: 326 }, inkC, 111, 2)}
      {arrow({ x: (O.x + I.x) / 2 + 22, y: 326 }, { x: I.x - 2, y: 326 }, inkC, 112, 2)}
      {text((O.x + I.x) / 2, 336, "d", 30, "middle")}
    </svg>
  );
}

/** The falling ball's own picture, drawn by hand as the projectile's: the ball's images further and further apart, its
 *  weight P, the air's force f and its speed v, the height h of the fall, and beside it the graph v(t) going up to v_lim */
function FallArt() {
  const inkC = "#2a2a2a";
  const hand = (pts: { x: number; y: number }[], seed: number, closed = false, amp = 1.4) => line(pts, closed, true, seed, amp);
  const arrow = (a: { x: number; y: number }, b: { x: number; y: number }, color: string, seed: number, w = 2.6) => {
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / L;
    const uy = (b.y - a.y) / L;
    const h = 13;
    const wing = (sd: number) => ({ x: b.x - ux * h - uy * h * 0.5 * sd, y: b.y - uy * h + ux * h * 0.5 * sd });
    return (
      <g stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={hand([a, b], seed)} />
        <path d={hand([wing(1), b, wing(-1)], seed + 1, false, 0.8)} />
      </g>
    );
  };
  const text = (x: number, y: number, s: string, size = 28, anchor: "start" | "middle" | "end" = "start", color = inkC) => (
    <text x={x} y={y} fontSize={size} fontFamily={HAND_FONT} fill={color} textAnchor={anchor}>
      {s}
    </text>
  );
  const grid: ReactNode[] = [];
  for (let x = 20; x < 640; x += 40) grid.push(<line key={`gx${x}`} x1={x} y1={0} x2={x} y2={360} />);
  for (let y = 20; y < 360; y += 40) grid.push(<line key={`gy${y}`} x1={0} y1={y} x2={640} y2={y} />);
  // the images of the fall, further and further apart (y grows as t²)
  const X = 190;
  const G = 300;
  const imgs = Array.from({ length: 7 }, (_, k) => ({ x: X, y: 34 + 4.6 * k * k }));
  const ball = imgs[imgs.length - 1];
  const tufts: string[] = [];
  for (let x = 14; x < 330; x += 23) {
    const k = (x * 7) % 5;
    tufts.push(`M${x},${G} l${-3 - (k % 2)},${-8 - k} M${x + 3},${G} l1,${-10 - k} M${x + 6},${G} l${4 + (k % 3)},${-7 - k}`);
  }
  // the graph v(t): a curve going up to the dashed line of v_lim
  const gx = 385;
  const gy = 250;
  const gw = 220;
  const gh = 170;
  const vt = Array.from({ length: 25 }, (_, k) => {
    const t = k / 24;
    return { x: gx + t * gw, y: gy - gh * 0.78 * Math.tanh(t * 3.2) };
  });
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Falling ball" className="pointer-events-none">
      <defs>
        <pattern id="fa-orange" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#ea580c" strokeWidth="2" />
        </pattern>
        <pattern id="fa-earth" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <line x1="0" y1="0" x2="0" y2="9" stroke="#b08a5a" strokeWidth="1.6" opacity="0.7" />
        </pattern>
      </defs>
      <rect width="640" height="360" fill="#faf7ee" />
      <g stroke="#ece6d3" strokeWidth={1}>
        {grid}
      </g>
      {/* the ground under the fall */}
      <rect x="0" y={G} width="330" height={360 - G} fill="url(#fa-earth)" />
      <path d={tufts.join(" ")} stroke="#4f9a3b" strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <path d={hand([{ x: 0, y: G }, { x: 330, y: G }], 31, false, 1.6)} stroke={inkC} strokeWidth={2.6} fill="none" />
      {/* the height h of the fall */}
      <path d={hand([{ x: 70, y: imgs[0].y }, { x: 70, y: G }], 41)} stroke={inkC} strokeWidth={1.6} fill="none" />
      <path d={hand([{ x: 60, y: imgs[0].y }, { x: X - 16, y: imgs[0].y }], 42)} stroke={inkC} strokeWidth={1.2} strokeDasharray="5 5" fill="none" />
      <path d={`M70,${imgs[0].y} l-5,10 M70,${imgs[0].y} l5,10 M70,${G} l-5,-10 M70,${G} l5,-10`} stroke={inkC} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      {text(46, (imgs[0].y + G) / 2 + 8, "h", 30, "end")}
      {/* the images, the ball, its forces and its speed */}
      {imgs.slice(0, -1).map((p, k) => (
        <path key={k} d={hand(circlePts(p, 4, 8), 50 + k, true, 0.6)} fill={inkC} />
      ))}
      {text(X + 14, imgs[0].y + 8, "O", 24)}
      {arrow({ x: ball.x, y: ball.y }, { x: ball.x, y: ball.y - 58 }, "#2563eb", 61, 2.6)}
      {text(ball.x + 12, ball.y - 46, "f", 26, "start", "#2563eb")}
      {arrow({ x: ball.x - 6, y: ball.y }, { x: ball.x - 6, y: ball.y + 62 }, "#dc2626", 63, 2.6)}
      {text(ball.x - 16, ball.y + 60, "P", 26, "end", "#dc2626")}
      {arrow({ x: ball.x + 6, y: ball.y }, { x: ball.x + 6, y: ball.y + 46 }, inkC, 65, 2.6)}
      {text(ball.x + 16, ball.y + 44, "v", 26)}
      <path d={hand(circlePts(ball, 12, 10), 93, true, 0.8)} fill="#fdba74" />
      <path d={hand(circlePts(ball, 13, 12), 92, true, 1)} fill="url(#fa-orange)" stroke="#9a3412" strokeWidth={2.4} />
      {/* the graph v(t) */}
      <rect x={gx - 18} y={gy - gh - 30} width={gw + 46} height={gh + 70} rx={6} fill="#fffdf6" stroke="#d6cfb8" strokeWidth={1.5} />
      {arrow({ x: gx, y: gy }, { x: gx + gw + 18, y: gy }, inkC, 71, 1.8)}
      {arrow({ x: gx, y: gy }, { x: gx, y: gy - gh - 14 }, inkC, 73, 1.8)}
      <path d={hand([{ x: gx, y: gy - gh * 0.78 }, { x: gx + gw, y: gy - gh * 0.78 }], 75, false, 0.8)} stroke="#7c3aed" strokeWidth={1.8} strokeDasharray="7 6" fill="none" />
      {text(gx + gw, gy - gh * 0.78 - 10, "v_lim", 20, "end", "#6d28d9")}
      <path d={hand(vt, 77, false, 0.7)} stroke="#ea580c" strokeWidth={2.8} fill="none" strokeLinecap="round" />
      {text(gx + 8, gy - gh - 6, "v", 24)}
      {text(gx + gw + 14, gy + 26, "t", 24, "end")}
    </svg>
  );
}

/** The pendulum's own picture, drawn by hand as the others: the pivot under a hatched beam, the rope and the ball let go from
 *  θ₀, its earlier images along the arc, the vertical and the angle θ, and beside it the graph θ(t) */
function PendulumArt() {
  const inkC = "#2a2a2a";
  const hand = (pts: { x: number; y: number }[], seed: number, closed = false, amp = 1.4) => line(pts, closed, true, seed, amp);
  const text = (x: number, y: number, s: string, size = 28, anchor: "start" | "middle" | "end" = "start", color = inkC) => (
    <text x={x} y={y} fontSize={size} fontFamily={HAND_FONT} fill={color} textAnchor={anchor}>
      {s}
    </text>
  );
  const grid: ReactNode[] = [];
  for (let x = 20; x < 640; x += 40) grid.push(<line key={`gx${x}`} x1={x} y1={0} x2={x} y2={360} />);
  for (let y = 20; y < 360; y += 40) grid.push(<line key={`gy${y}`} x1={0} y1={y} x2={640} y2={y} />);
  const piv = { x: 180, y: 46 };
  const L = 240;
  const at = (deg: number) => ({ x: piv.x + L * Math.sin((deg * Math.PI) / 180), y: piv.y + L * Math.cos((deg * Math.PI) / 180) });
  const th0 = 28;
  const ball = at(th0);
  const ghosts = [-28, -20, -10, 0, 10, 20].map(at);
  const arc = Array.from({ length: 9 }, (_, k) => at(-30 + (k * 60) / 8));
  const R = 70;
  const thArc = Array.from({ length: 6 }, (_, k) => {
    const a = (((k / 5) * th0) * Math.PI) / 180;
    return { x: piv.x + R * Math.sin(a), y: piv.y + R * Math.cos(a) };
  });
  // θ(t): a cosine
  const gx = 385;
  const gy = 190;
  const gw = 220;
  const ga = 70;
  const curve = Array.from({ length: 41 }, (_, k) => ({ x: gx + (k / 40) * gw, y: gy - ga * Math.cos((k / 40) * Math.PI * 4) }));
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Simple pendulum" className="pointer-events-none">
      <defs>
        <pattern id="pe-orange" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#ea580c" strokeWidth="2" />
        </pattern>
        <pattern id="pe-beam" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#6b7280" strokeWidth="1.6" />
        </pattern>
      </defs>
      <rect width="640" height="360" fill="#faf7ee" />
      <g stroke="#ece6d3" strokeWidth={1}>
        {grid}
      </g>
      {/* the beam and the pivot */}
      <rect x={piv.x - 70} y={piv.y - 18} width={140} height={18} fill="url(#pe-beam)" />
      <path d={hand([{ x: piv.x - 70, y: piv.y }, { x: piv.x + 70, y: piv.y }], 11)} stroke={inkC} strokeWidth={2.6} fill="none" />
      {/* the arc it swings along, its earlier images, the vertical and θ */}
      <path d={hand(arc, 21, false, 0.8)} stroke="#9ca3af" strokeWidth={1.6} strokeDasharray="6 6" fill="none" />
      {ghosts.map((p, k) => (
        <path key={k} d={hand(circlePts(p, 4, 8), 30 + k, true, 0.6)} fill="#6b7280" />
      ))}
      <path d={hand([piv, { x: piv.x, y: piv.y + L + 20 }], 41)} stroke={inkC} strokeWidth={1.6} strokeDasharray="6 6" fill="none" />
      <path d={hand(thArc, 42, false, 0.6)} stroke={inkC} strokeWidth={2} fill="none" />
      {text(piv.x + 18, piv.y + R + 30, "θ", 28)}
      <path d={hand([piv, ball], 51, false, 0.8)} stroke={inkC} strokeWidth={2.2} fill="none" />
      <path d={hand(circlePts(piv, 4, 8), 52, true, 0.5)} fill={inkC} />
      {text(piv.x - 12, piv.y + L + 44, "O", 26, "end")}
      <path d={hand(circlePts(at(0), 3.5, 8), 53, true, 0.5)} fill={inkC} />
      {text(piv.x + 26, (piv.y + ball.y) / 2 + 30, "l", 28)}
      <path d={hand(circlePts(ball, 14, 10), 93, true, 0.8)} fill="#fdba74" />
      <path d={hand(circlePts(ball, 15, 12), 92, true, 1)} fill="url(#pe-orange)" stroke="#9a3412" strokeWidth={2.4} />
      {/* the graph θ(t) */}
      <rect x={gx - 18} y={gy - ga - 34} width={gw + 46} height={2 * ga + 70} rx={6} fill="#fffdf6" stroke="#d6cfb8" strokeWidth={1.5} />
      <path d={hand([{ x: gx, y: gy }, { x: gx + gw + 16, y: gy }], 61, false, 0.6)} stroke={inkC} strokeWidth={1.8} fill="none" />
      <path d={hand([{ x: gx, y: gy + ga + 12 }, { x: gx, y: gy - ga - 18 }], 62, false, 0.6)} stroke={inkC} strokeWidth={1.8} fill="none" />
      <path d={hand(curve, 63, false, 0.6)} stroke="#2563eb" strokeWidth={2.8} fill="none" strokeLinecap="round" />
      {text(gx + 8, gy - ga - 12, "θ", 24)}
      {text(gx + gw + 14, gy + 26, "t", 24, "end")}
      <path d={`M${gx},${gy - ga - 26} m-5,10 l5,-10 l5,10 M${gx + gw + 16},${gy} m-10,-5 l10,5 l-10,5`} stroke={inkC} strokeWidth={1.8} fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** The block pulled by a hanging mass, drawn by hand as the others: the table, the block with T, f and a, the rope over the
 *  pulley, the hanging mass with its weight, its height h above the floor */
function TablePulleyArt() {
  const inkC = "#2a2a2a";
  const hand = (pts: { x: number; y: number }[], seed: number, closed = false, amp = 1.4) => line(pts, closed, true, seed, amp);
  const arrow = (a: { x: number; y: number }, b: { x: number; y: number }, color: string, seed: number, w = 2.6) => {
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / L;
    const uy = (b.y - a.y) / L;
    const h = 12;
    const wing = (sd: number) => ({ x: b.x - ux * h - uy * h * 0.5 * sd, y: b.y - uy * h + ux * h * 0.5 * sd });
    return (
      <g stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={hand([a, b], seed)} />
        <path d={hand([wing(1), b, wing(-1)], seed + 1, false, 0.8)} />
      </g>
    );
  };
  const text = (x: number, y: number, s: string, size = 26, anchor: "start" | "middle" | "end" = "start", color = inkC) => (
    <text x={x} y={y} fontSize={size} fontFamily={HAND_FONT} fill={color} textAnchor={anchor}>
      {s}
    </text>
  );
  const grid: ReactNode[] = [];
  for (let x = 20; x < 640; x += 40) grid.push(<line key={`gx${x}`} x1={x} y1={0} x2={x} y2={360} />);
  for (let y = 20; y < 360; y += 40) grid.push(<line key={`gy${y}`} x1={0} y1={y} x2={640} y2={y} />);
  const top = 150;
  const edge = 470;
  const pul = { x: edge + 16, y: top - 16 };
  const R = 16;
  const blk = { x: 200, y: top - 50, w: 110, h: 50 };
  const hang = { x: pul.x + R - 22, y: 218, w: 44, h: 52 };
  const floorY = 330;
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Block pulled by a hanging mass" className="pointer-events-none">
      <defs>
        <pattern id="tp-wood" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <line x1="0" y1="0" x2="0" y2="9" stroke="#b08a5a" strokeWidth="1.8" />
        </pattern>
        <pattern id="tp-block" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#2563eb" strokeWidth="1.8" />
        </pattern>
        <pattern id="tp-mass" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#6b7280" strokeWidth="1.8" />
        </pattern>
      </defs>
      <rect width="640" height="360" fill="#faf7ee" />
      <g stroke="#ece6d3" strokeWidth={1}>
        {grid}
      </g>
      {/* the table and the floor */}
      <path d={hand([{ x: 60, y: top }, { x: edge, y: top }, { x: edge, y: top + 16 }, { x: 60, y: top + 16 }], 11, true, 1)} fill="url(#tp-wood)" stroke={inkC} strokeWidth={2.2} />
      <path d={hand([{ x: 90, y: top + 16 }, { x: 90, y: floorY }], 12)} stroke={inkC} strokeWidth={2.2} fill="none" />
      <path d={hand([{ x: edge - 30, y: top + 16 }, { x: edge - 30, y: floorY }], 13)} stroke={inkC} strokeWidth={2.2} fill="none" />
      <path d={hand([{ x: 20, y: floorY }, { x: 620, y: floorY }], 14, false, 1.4)} stroke={inkC} strokeWidth={2.6} fill="none" />
      {/* the pulley and the rope */}
      <path d={hand([{ x: edge, y: top + 4 }, pul], 15, false, 0.6)} stroke={inkC} strokeWidth={2.2} fill="none" />
      <path d={hand(circlePts(pul, R, 16), 16, true, 0.8)} fill="#e5e7eb" stroke={inkC} strokeWidth={2.2} />
      <path d={hand([{ x: blk.x + blk.w, y: blk.y + 22 }, { x: pul.x, y: pul.y - R }], 17, false, 0.6)} stroke={inkC} strokeWidth={1.8} fill="none" />
      <path d={hand([{ x: pul.x + R, y: pul.y }, { x: pul.x + R, y: hang.y }], 18, false, 0.6)} stroke={inkC} strokeWidth={1.8} fill="none" />
      {/* the block, its forces and its acceleration */}
      <path d={hand([{ x: blk.x, y: blk.y }, { x: blk.x + blk.w, y: blk.y }, { x: blk.x + blk.w, y: blk.y + blk.h }, { x: blk.x, y: blk.y + blk.h }], 21, true, 1)} fill="url(#tp-block)" stroke="#1d4ed8" strokeWidth={2.4} />
      {text(blk.x + blk.w / 2, blk.y + 34, "m", 26, "middle")}
      {arrow({ x: blk.x + blk.w + 4, y: blk.y + 22 }, { x: blk.x + blk.w + 74, y: blk.y + 22 }, "#16a34a", 22)}
      {text(blk.x + blk.w + 60, blk.y + 8, "T", 24, "middle", "#16a34a")}
      {arrow({ x: blk.x - 4, y: blk.y + blk.h - 6 }, { x: blk.x - 56, y: blk.y + blk.h - 6 }, "#dc2626", 24)}
      {text(blk.x - 44, blk.y + blk.h - 16, "f", 24, "middle", "#dc2626")}
      {arrow({ x: blk.x + 20, y: blk.y - 18 }, { x: blk.x + 92, y: blk.y - 18 }, "#7c3aed", 26, 2.2)}
      {text(blk.x + 100, blk.y - 12, "a", 24, "start", "#7c3aed")}
      {/* the hanging mass, its weight, its height h */}
      <path d={hand([{ x: hang.x, y: hang.y }, { x: hang.x + hang.w, y: hang.y }, { x: hang.x + hang.w, y: hang.y + hang.h }, { x: hang.x, y: hang.y + hang.h }], 31, true, 1)} fill="url(#tp-mass)" stroke={inkC} strokeWidth={2.4} />
      {text(hang.x + hang.w / 2, hang.y + 34, "m′", 22, "middle")}
      {arrow({ x: hang.x + hang.w + 18, y: hang.y + hang.h / 2 }, { x: hang.x + hang.w + 18, y: hang.y + hang.h / 2 + 46 }, "#dc2626", 32)}
      {text(hang.x + hang.w + 30, hang.y + hang.h / 2 + 44, "P′", 22, "start", "#dc2626")}
      <path d={hand([{ x: hang.x - 14, y: hang.y + hang.h }, { x: hang.x - 14, y: floorY }], 33)} stroke={inkC} strokeWidth={1.4} fill="none" />
      <path d={`M${hang.x - 14},${hang.y + hang.h} l-4,8 M${hang.x - 14},${hang.y + hang.h} l4,8 M${hang.x - 14},${floorY} l-4,-8 M${hang.x - 14},${floorY} l4,-8`} stroke={inkC} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      {text(hang.x - 22, (hang.y + hang.h + floorY) / 2 + 8, "h", 24, "end")}
    </svg>
  );
}

/** ready-made experiments drawn as a picture of their own instead of their scene */
/** The incline, the pulley and the hanging mass, drawn by hand as the others: the incline at α on the bench, the block with
 *  T, f and a along it, the rope over the pulley at the top, the hanging mass with its weight, its height h above the floor */
function InclinePulleyArt() {
  const inkC = "#2a2a2a";
  const hand = (pts: { x: number; y: number }[], seed: number, closed = false, amp = 1.4) => line(pts, closed, true, seed, amp);
  const arrow = (a: { x: number; y: number }, b: { x: number; y: number }, color: string, seed: number, w = 2.6) => {
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / L;
    const uy = (b.y - a.y) / L;
    const h = 12;
    const wing = (sd: number) => ({ x: b.x - ux * h - uy * h * 0.5 * sd, y: b.y - uy * h + ux * h * 0.5 * sd });
    return (
      <g stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={hand([a, b], seed)} />
        <path d={hand([wing(1), b, wing(-1)], seed + 1, false, 0.8)} />
      </g>
    );
  };
  const text = (x: number, y: number, s: string, size = 26, anchor: "start" | "middle" | "end" = "start", color = inkC) => (
    <text x={x} y={y} fontSize={size} fontFamily={HAND_FONT} fill={color} textAnchor={anchor}>
      {s}
    </text>
  );
  const grid: ReactNode[] = [];
  for (let x = 20; x < 640; x += 40) grid.push(<line key={`gx${x}`} x1={x} y1={0} x2={x} y2={360} />);
  for (let y = 20; y < 360; y += 40) grid.push(<line key={`gy${y}`} x1={0} y1={y} x2={640} y2={y} />);
  const benchY = 250;
  const floorY = 336;
  const al = (25 * Math.PI) / 180;
  const foot = { x: 110, y: benchY };
  const run = 330;
  const top = { x: foot.x + run, y: benchY - run * Math.tan(al) };
  // up the incline and away from it (the screen's y goes down)
  const u = { x: Math.cos(al), y: -Math.sin(al) };
  const nrm = { x: -Math.sin(al), y: -Math.cos(al) };
  const at = (s: number, o: number) => ({ x: foot.x + u.x * s + nrm.x * o, y: foot.y + u.y * s + nrm.y * o });
  const bw = 80;
  const bh = 46;
  const s0 = 110;
  const L = run / Math.cos(al);
  const R = 14;
  const pul = at(L + 18, bh / 2 - R);
  const hang = { x: pul.x + R - 20, y: 218, w: 40, h: 50 };
  const corners = [at(s0, 0), at(s0 + bw, 0), at(s0 + bw, bh), at(s0, bh)];
  const front = at(s0 + bw, bh / 2);
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Incline, pulley and hanging mass" className="pointer-events-none">
      <defs>
        <pattern id="ip-wood" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <line x1="0" y1="0" x2="0" y2="9" stroke="#b08a5a" strokeWidth="1.8" />
        </pattern>
        <pattern id="ip-slope" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#c9b48a" strokeWidth="1.6" />
        </pattern>
        <pattern id="ip-block" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#2563eb" strokeWidth="1.8" />
        </pattern>
        <pattern id="ip-mass" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#6b7280" strokeWidth="1.8" />
        </pattern>
      </defs>
      <rect width="640" height="360" fill="#faf7ee" />
      <g stroke="#ece6d3" strokeWidth={1}>
        {grid}
      </g>
      {/* the bench and the floor */}
      <path d={hand([{ x: 40, y: benchY }, { x: top.x, y: benchY }, { x: top.x, y: benchY + 14 }, { x: 40, y: benchY + 14 }], 11, true, 1)} fill="url(#ip-wood)" stroke={inkC} strokeWidth={2.2} />
      <path d={hand([{ x: 70, y: benchY + 14 }, { x: 70, y: floorY }], 12)} stroke={inkC} strokeWidth={2.2} fill="none" />
      <path d={hand([{ x: top.x - 30, y: benchY + 14 }, { x: top.x - 30, y: floorY }], 13)} stroke={inkC} strokeWidth={2.2} fill="none" />
      <path d={hand([{ x: 20, y: floorY }, { x: 620, y: floorY }], 14, false, 1.4)} stroke={inkC} strokeWidth={2.6} fill="none" />
      {/* the incline and its angle α */}
      <path d={hand([foot, { x: top.x, y: benchY }, top], 15, true, 1)} fill="url(#ip-slope)" stroke={inkC} strokeWidth={2.4} />
      <path d={hand(Array.from({ length: 7 }, (_, k) => ({ x: foot.x + 58 * Math.cos((-al * k) / 6), y: foot.y + 58 * Math.sin((-al * k) / 6) })), 16, false, 0.5)} stroke={inkC} strokeWidth={1.6} fill="none" />
      {text(foot.x + 66, foot.y - 8, "α", 24)}
      {/* the pulley and the rope */}
      <path d={hand([top, pul], 17, false, 0.6)} stroke={inkC} strokeWidth={2.2} fill="none" />
      <path d={hand(circlePts(pul, R, 16), 18, true, 0.8)} fill="#e5e7eb" stroke={inkC} strokeWidth={2.2} />
      <path d={hand([front, at(L + 18, bh / 2)], 19, false, 0.6)} stroke={inkC} strokeWidth={1.8} fill="none" />
      <path d={hand([{ x: pul.x + R, y: pul.y }, { x: pul.x + R, y: hang.y }], 20, false, 0.6)} stroke={inkC} strokeWidth={1.8} fill="none" />
      {/* the block, the friction down the incline, its acceleration up it */}
      <path d={hand(corners, 21, true, 1)} fill="url(#ip-block)" stroke="#1d4ed8" strokeWidth={2.4} />
      {text(at(s0 + bw / 2, bh / 2).x, at(s0 + bw / 2, bh / 2).y + 9, "m", 26, "middle")}
      {arrow(at(s0 + bw + 4, bh / 2 + 10), at(s0 + bw + 64, bh / 2 + 10), "#16a34a", 22)}
      {text(at(s0 + bw + 50, bh / 2 + 32).x, at(s0 + bw + 50, bh / 2 + 32).y, "T", 24, "middle", "#16a34a")}
      {arrow(at(s0 - 4, 8), at(s0 - 56, 8), "#dc2626", 24)}
      {text(at(s0 - 40, 34).x, at(s0 - 40, 34).y, "f", 24, "middle", "#dc2626")}
      {arrow(at(s0 + 8, bh + 18), at(s0 + 74, bh + 18), "#7c3aed", 26, 2.2)}
      {text(at(s0 + 84, bh + 22).x, at(s0 + 84, bh + 22).y, "a", 24, "start", "#7c3aed")}
      {/* the hanging mass, its weight, its height h */}
      <path d={hand([{ x: hang.x, y: hang.y }, { x: hang.x + hang.w, y: hang.y }, { x: hang.x + hang.w, y: hang.y + hang.h }, { x: hang.x, y: hang.y + hang.h }], 31, true, 1)} fill="url(#ip-mass)" stroke={inkC} strokeWidth={2.4} />
      {text(hang.x + hang.w / 2, hang.y + 33, "m′", 20, "middle")}
      {arrow({ x: hang.x + hang.w + 16, y: hang.y + 14 }, { x: hang.x + hang.w + 16, y: hang.y + 60 }, "#dc2626", 32)}
      {text(hang.x + hang.w + 28, hang.y + 58, "P′", 22, "start", "#dc2626")}
      <path d={hand([{ x: hang.x + hang.w + 70, y: hang.y + hang.h }, { x: hang.x + hang.w + 70, y: floorY }], 33)} stroke={inkC} strokeWidth={1.4} fill="none" />
      <path d={`M${hang.x + hang.w + 70},${hang.y + hang.h} l-4,8 M${hang.x + hang.w + 70},${hang.y + hang.h} l4,8 M${hang.x + hang.w + 70},${floorY} l-4,-8 M${hang.x + hang.w + 70},${floorY} l4,-8`} stroke={inkC} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <path d={hand([{ x: hang.x + hang.w + 4, y: hang.y + hang.h }, { x: hang.x + hang.w + 78, y: hang.y + hang.h }], 34, false, 0.5)} stroke={inkC} strokeWidth={1.2} strokeDasharray="4 5" fill="none" />
      {text(hang.x + hang.w + 80, (hang.y + hang.h + floorY) / 2 + 8, "h", 24, "start")}
    </svg>
  );
}

/** The ball sinking in a liquid, drawn by hand as the others: the glass of liquid, the ball with its weight P, Archimedes'
 *  thrust Π and the fluid friction f, its images closer at first then evenly spaced, and beside it v rising to v_lim */
function ArchimedesArt() {
  const inkC = "#2a2a2a";
  const hand = (pts: { x: number; y: number }[], seed: number, closed = false, amp = 1.4) => line(pts, closed, true, seed, amp);
  const arrow = (a: { x: number; y: number }, b: { x: number; y: number }, color: string, seed: number, w = 2.6) => {
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / L;
    const uy = (b.y - a.y) / L;
    const h = 12;
    const wing = (sd: number) => ({ x: b.x - ux * h - uy * h * 0.5 * sd, y: b.y - uy * h + ux * h * 0.5 * sd });
    return (
      <g stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={hand([a, b], seed)} />
        <path d={hand([wing(1), b, wing(-1)], seed + 1, false, 0.8)} />
      </g>
    );
  };
  const text = (x: number, y: number, s: string, size = 26, anchor: "start" | "middle" | "end" = "start", color = inkC) => (
    <text x={x} y={y} fontSize={size} fontFamily={HAND_FONT} fill={color} textAnchor={anchor}>
      {s}
    </text>
  );
  const grid: ReactNode[] = [];
  for (let x = 20; x < 640; x += 40) grid.push(<line key={`gx${x}`} x1={x} y1={0} x2={x} y2={360} />);
  for (let y = 20; y < 360; y += 40) grid.push(<line key={`gy${y}`} x1={0} y1={y} x2={640} y2={y} />);
  const gl = { x1: 120, x2: 300, top: 40, bottom: 322 };
  const surface = 76;
  const cx = (gl.x1 + gl.x2) / 2;
  const r = 15;
  // the images every τ: closer at first, then evenly spaced at v_lim
  const ys = [surface + r + 2, surface + r + 10, surface + r + 30, surface + r + 58, surface + r + 88];
  const ball = { x: cx, y: ys[ys.length - 1] + 52 };
  // v against t beside the glass
  const G = { x: 360, y: 300, w: 240, h: 200 };
  const vl = 150;
  const tau = 52;
  const curve = Array.from({ length: 25 }, (_, k) => {
    const tt = (k / 24) * G.w;
    return { x: G.x + tt, y: G.y - vl * (1 - Math.exp(-tt / tau)) };
  });
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Ball sinking in a liquid" className="pointer-events-none">
      <defs>
        <pattern id="ar-liquid" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#93c5fd" strokeWidth="1.6" />
        </pattern>
        <pattern id="ar-ball" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#b45309" strokeWidth="1.8" />
        </pattern>
      </defs>
      <rect width="640" height="360" fill="#faf7ee" />
      <g stroke="#ece6d3" strokeWidth={1}>
        {grid}
      </g>
      {/* the glass and the liquid */}
      <path d={hand([{ x: gl.x1 + 3, y: surface }, { x: gl.x2 - 3, y: surface }, { x: gl.x2 - 3, y: gl.bottom - 3 }, { x: gl.x1 + 3, y: gl.bottom - 3 }], 11, true, 1)} fill="url(#ar-liquid)" stroke="none" />
      <path d={hand([{ x: gl.x1 + 3, y: surface }, { x: cx - 30, y: surface + 2 }, { x: cx, y: surface - 1 }, { x: cx + 40, y: surface + 2 }, { x: gl.x2 - 3, y: surface }], 12, false, 0.8)} stroke="#2563eb" strokeWidth={2} fill="none" />
      <path d={hand([{ x: gl.x1, y: gl.top }, { x: gl.x1, y: gl.bottom }, { x: gl.x2, y: gl.bottom }, { x: gl.x2, y: gl.top }], 13, false, 1)} stroke={inkC} strokeWidth={2.6} fill="none" strokeLinejoin="round" />
      <path d={hand([{ x: 60, y: gl.bottom + 4 }, { x: 330, y: gl.bottom + 4 }], 14, false, 1.2)} stroke={inkC} strokeWidth={2.4} fill="none" />
      {/* its images, then the ball with P, Π and f */}
      {ys.map((y, k) => (
        <path key={k} d={hand(circlePts({ x: cx, y }, r, 14), 20 + k, true, 0.6)} stroke="#9a6b3a" strokeWidth={1.4} strokeDasharray="3 4" fill="none" />
      ))}
      <path d={hand(circlePts(ball, r, 16), 27, true, 0.8)} fill="url(#ar-ball)" stroke="#92400e" strokeWidth={2.4} />
      {arrow({ x: ball.x, y: ball.y + 4 }, { x: ball.x, y: ball.y + 74 }, "#dc2626", 31)}
      {text(ball.x + 10, ball.y + 74, "P", 24, "start", "#dc2626")}
      {arrow({ x: ball.x - 9, y: ball.y - 4 }, { x: ball.x - 9, y: ball.y - 54 }, "#0f9a94", 33)}
      {text(ball.x - 18, ball.y - 40, "Π", 24, "end", "#0f9a94")}
      {arrow({ x: ball.x + 9, y: ball.y - 4 }, { x: ball.x + 9, y: ball.y - 30 }, "#ea580c", 35, 2.4)}
      {text(ball.x + 18, ball.y - 22, "f", 24, "start", "#ea580c")}
      {/* v against t: the tangent at the origin, v_lim, τ */}
      <path d={hand([{ x: G.x, y: G.y }, { x: G.x + G.w + 10, y: G.y }], 41, false, 0.8)} stroke={inkC} strokeWidth={2} fill="none" />
      <path d={hand([{ x: G.x, y: G.y }, { x: G.x, y: G.y - G.h }], 42, false, 0.8)} stroke={inkC} strokeWidth={2} fill="none" />
      {text(G.x + G.w + 6, G.y + 24, "t", 22, "end")}
      {text(G.x - 8, G.y - G.h + 12, "v", 22, "end")}
      <path d={hand([{ x: G.x, y: G.y - vl }, { x: G.x + G.w, y: G.y - vl }], 43, false, 0.6)} stroke="#7c3aed" strokeWidth={1.6} strokeDasharray="7 6" fill="none" />
      {text(G.x + G.w, G.y - vl - 10, "v_lim", 20, "end", "#6d28d9")}
      <path d={hand([{ x: G.x, y: G.y }, { x: G.x + tau, y: G.y - vl }], 44, false, 0.4)} stroke="#334155" strokeWidth={1.4} strokeDasharray="5 5" fill="none" />
      <path d={hand([{ x: G.x + tau, y: G.y - vl }, { x: G.x + tau, y: G.y }], 45, false, 0.4)} stroke="#334155" strokeWidth={1.2} strokeDasharray="3 5" fill="none" />
      {text(G.x + tau, G.y + 24, "τ", 22, "middle")}
      <path d={hand(curve, 46, false, 0.7)} stroke="#2563eb" strokeWidth={2.6} fill="none" />
    </svg>
  );
}

/** A car drawn by hand (its left end at x, its wheels on the road at yb): faded for an image of the chronophotography */
function handCar(x: number, yb: number, seed: number, faded: boolean): ReactNode {
  const hand = (pts: { x: number; y: number }[], sd: number, closed = false, amp = 1.2) => line(pts, closed, true, sd, amp);
  const ink = faded ? "#9ca3af" : "#2a2a2a";
  const body = [
    { x, y: yb - 12 },
    { x, y: yb - 32 },
    { x: x + 22, y: yb - 34 },
    { x: x + 34, y: yb - 52 },
    { x: x + 70, y: yb - 52 },
    { x: x + 84, y: yb - 34 },
    { x: x + 100, y: yb - 30 },
    { x: x + 100, y: yb - 12 },
  ];
  return (
    <g key={`car${seed}`} opacity={faded ? 0.75 : 1}>
      <path d={hand(body, seed, true)} fill={faded ? "none" : "url(#rd-car)"} stroke={ink} strokeWidth={faded ? 1.6 : 2.4} strokeDasharray={faded ? "5 4" : undefined} strokeLinejoin="round" />
      {!faded && <path d={hand([{ x: x + 38, y: yb - 48 }, { x: x + 66, y: yb - 48 }, { x: x + 76, y: yb - 35 }, { x: x + 30, y: yb - 35 }], seed + 1, true, 0.6)} fill="#dbeafe" stroke={ink} strokeWidth={1.6} />}
      {[x + 22, x + 78].map((cx, k) => (
        <path key={k} d={hand(circlePts({ x: cx, y: yb - 11 }, 11, 12), seed + 2 + k, true, 0.6)} fill={faded ? "none" : "#374151"} stroke={ink} strokeWidth={faded ? 1.4 : 2} strokeDasharray={faded ? "4 3" : undefined} />
      ))}
    </g>
  );
}

/** The road under the cars: its edges and the dashed middle line, on graph paper */
function roadPaper(seed: number): ReactNode[] {
  const hand = (pts: { x: number; y: number }[], sd: number, closed = false, amp = 1.2) => line(pts, closed, true, sd, amp);
  const grid: ReactNode[] = [];
  for (let x = 20; x < 640; x += 40) grid.push(<line key={`gx${x}`} x1={x} y1={0} x2={x} y2={360} />);
  for (let y = 20; y < 360; y += 40) grid.push(<line key={`gy${y}`} x1={0} y1={y} x2={640} y2={y} />);
  return [
    <rect key="bg" width="640" height="360" fill="#faf7ee" />,
    <g key="grid" stroke="#ece6d3" strokeWidth={1}>
      {grid}
    </g>,
    <path key="road" d={hand([{ x: 10, y: 200 }, { x: 630, y: 200 }, { x: 630, y: 248 }, { x: 10, y: 248 }], seed, true, 1)} fill="url(#rd-asphalt)" stroke="#2a2a2a" strokeWidth={2.2} />,
    <path key="mid" d={hand([{ x: 16, y: 224 }, { x: 624, y: 224 }], seed + 1, false, 0.6)} stroke="#f8fafc" strokeWidth={3} strokeDasharray="22 16" fill="none" />,
  ];
}

const roadDefs = (
  <defs>
    <pattern id="rd-asphalt" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
      <rect width="7" height="7" fill="#9ca3af" />
      <line x1="0" y1="0" x2="0" y2="7" stroke="#6b7280" strokeWidth="1.6" />
    </pattern>
    <pattern id="rd-car" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
      <rect width="6" height="6" fill="#fecaca" />
      <line x1="0" y1="0" x2="0" y2="6" stroke="#dc2626" strokeWidth="1.8" />
    </pattern>
  </defs>
);

/** The car at constant speed, drawn by hand: its images every τ, the same distance d between each two, v⃗ the same */
function UniformArt() {
  const inkC = "#2a2a2a";
  const hand = (pts: { x: number; y: number }[], seed: number, closed = false, amp = 1.2) => line(pts, closed, true, seed, amp);
  const text = (x: number, y: number, s: ReactNode, size = 24, anchor: "start" | "middle" | "end" = "middle", color = inkC) => (
    <text x={x} y={y} fontSize={size} fontFamily={HAND_FONT} fill={color} textAnchor={anchor}>
      {s}
    </text>
  );
  const xs = [20, 150, 280, 410, 520];
  const yb = 200;
  const step = 130;
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Car at constant speed" className="pointer-events-none">
      {roadDefs}
      {roadPaper(11)}
      {xs.slice(0, 4).map((x, k) => handCar(x, yb, 20 + k * 5, true))}
      {handCar(xs[4], yb, 60, false)}
      {/* the images M₀… under the road, the same d between each two */}
      {xs.slice(0, 4).map((x, k) => (
        <g key={`m${k}`}>
          <path d={hand(circlePts({ x: x + 50, y: 272 }, 4, 6), 70 + k, true, 0.4)} fill={inkC} />
          {text(x + 50, 300, <>M<tspan fontSize="0.7em" dy="0.25em">{k}</tspan></>, 22)}
        </g>
      ))}
      {[0, 1, 2].map((k) => (
        <g key={`d${k}`} stroke={inkC} strokeWidth={1.6} fill="none">
          <path d={hand([{ x: xs[k] + 56, y: 336 }, { x: xs[k] + 50 + step - 6, y: 336 }], 80 + k, false, 0.5)} />
          <path d={`M${xs[k] + 56},336 l8,-4 M${xs[k] + 56},336 l8,4 M${xs[k] + 44 + step},336 l-8,-4 M${xs[k] + 44 + step},336 l-8,4`} strokeLinecap="round" />
        </g>
      ))}
      {[0, 1, 2].map((k) => (
        <g key={`dt${k}`}>{text(xs[k] + 50 + step / 2, 328, "d", 22)}</g>
      ))}
      {/* the same speed: v⃗ over the car, and the time between two images */}
      <g stroke="#1d4ed8" strokeWidth={2.8} fill="none" strokeLinecap="round">
        <path d={hand([{ x: xs[4] + 30, y: 110 }, { x: xs[4] + 104, y: 110 }], 90, false, 0.6)} />
        <path d={`M${xs[4] + 104},110 l-12,-6 M${xs[4] + 104},110 l-12,6`} />
      </g>
      {text(xs[4] + 66, 96, "v", 26, "middle", "#1d4ed8")}
      {text(30, 90, "d = v·τ", 30, "start")}
    </svg>
  );
}

/** The braking car, drawn by hand: the reaction distance d_R (the speed unchanged), then the braking distance d_F (skid marks),
 *  the stopping distance d_A */
function BrakingArt() {
  const inkC = "#2a2a2a";
  const hand = (pts: { x: number; y: number }[], seed: number, closed = false, amp = 1.2) => line(pts, closed, true, seed, amp);
  const text = (x: number, y: number, s: ReactNode, size = 24, anchor: "start" | "middle" | "end" = "middle", color = inkC) => (
    <text x={x} y={y} fontSize={size} fontFamily={HAND_FONT} fill={color} textAnchor={anchor}>
      {s}
    </text>
  );
  const sub = (a: string, b: string) => (
    <>
      {a}
      <tspan fontSize="0.7em" dy="0.25em">
        {b}
      </tspan>
    </>
  );
  const yb = 200;
  const x0 = 20;
  const xB = 230;
  const xS = 520;
  const dim = (xa: number, xb: number, y: number, color: string, seed: number) => (
    <g stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <path d={hand([{ x: xa + 4, y }, { x: xb - 4, y }], seed, false, 0.5)} />
      <path d={`M${xa + 4},${y} l9,-4.5 M${xa + 4},${y} l9,4.5 M${xb - 4},${y} l-9,-4.5 M${xb - 4},${y} l-9,4.5`} />
    </g>
  );
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Braking car" className="pointer-events-none">
      {roadDefs}
      {roadPaper(31)}
      {/* skid marks from where the brakes lock */}
      <path d={hand([{ x: xB + 20, y: yb + 3 }, { x: xS + 22, y: yb + 3 }], 40, false, 0.8)} stroke="#111827" strokeWidth={4} strokeDasharray="16 4" opacity={0.6} fill="none" />
      {handCar(x0, yb, 41, true)}
      {handCar(xB - 50, yb, 46, true)}
      {handCar(xS - 50, yb, 51, false)}
      {/* the speed at the start, the moment the driver brakes */}
      <g stroke="#1d4ed8" strokeWidth={2.8} fill="none" strokeLinecap="round">
        <path d={hand([{ x: x0 + 30, y: 120 }, { x: x0 + 120, y: 120 }], 55, false, 0.6)} />
        <path d={`M${x0 + 120},120 l-12,-6 M${x0 + 120},120 l-12,6`} />
      </g>
      {text(x0 + 76, 106, sub("v", "0"), 26, "middle", "#1d4ed8")}
      {text(xB, 92, "STOP!", 26, "middle", "#dc2626")}
      <path d={hand([{ x: xB - 6, y: 100 }, { x: xB - 2, y: 128 }], 56, false, 0.6)} stroke="#dc2626" strokeWidth={2.4} fill="none" />
      {/* the three distances under the road */}
      {[x0 + 50, xB, xS + 50].map((x, k) => (
        <path key={k} d={hand([{ x, y: 254 }, { x, y: k === 1 ? 296 : 342 }], 60 + k, false, 0.4)} stroke={inkC} strokeWidth={1.2} strokeDasharray="4 4" fill="none" />
      ))}
      {dim(x0 + 50, xB, 290, "#2563eb", 70)}
      {text((x0 + 50 + xB) / 2, 282, sub("d", "R"), 24, "middle", "#2563eb")}
      {dim(xB, xS + 50, 290, "#dc2626", 72)}
      {text((xB + xS + 50) / 2, 282, sub("d", "F"), 24, "middle", "#dc2626")}
      {dim(x0 + 50, xS + 50, 336, inkC, 74)}
      {text((x0 + xS + 100) / 2, 328, <>{sub("d", "A")} = {sub("d", "R")} + {sub("d", "F")}</>, 24, "middle")}
    </svg>
  );
}

// ---------- the cards of 4AM, 1AS and 2AS, drawn by hand as the others ----------

type P2 = { x: number; y: number };
const SK = "#2a2a2a";
const hp = (pts: P2[], seed: number, closed = false, amp = 1.2) => line(pts, closed, true, seed, amp);
function hArrow(a: P2, b: P2, color: string, seed: number, w = 2.6): ReactNode {
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / L;
  const uy = (b.y - a.y) / L;
  const h = 12;
  const wing = (sd: number) => ({ x: b.x - ux * h - uy * h * 0.5 * sd, y: b.y - uy * h + ux * h * 0.5 * sd });
  return (
    <g key={`ar${seed}`} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={hp([a, b], seed)} />
      <path d={hp([wing(1), b, wing(-1)], seed + 1, false, 0.8)} />
    </g>
  );
}
function hText(x: number, y: number, s: ReactNode, size = 24, anchor: "start" | "middle" | "end" = "middle", color = SK): ReactNode {
  return (
    <text x={x} y={y} fontSize={size} fontFamily={HAND_FONT} fill={color} textAnchor={anchor}>
      {s}
    </text>
  );
}
const hSub = (a: string, b: string) => (
  <>
    {a}
    <tspan fontSize="0.7em" dy="0.25em">
      {b}
    </tspan>
  </>
);
function paperBg(): ReactNode {
  const grid: ReactNode[] = [];
  for (let x = 20; x < 640; x += 40) grid.push(<line key={`gx${x}`} x1={x} y1={0} x2={x} y2={360} />);
  for (let y = 20; y < 360; y += 40) grid.push(<line key={`gy${y}`} x1={0} y1={y} x2={640} y2={y} />);
  return (
    <>
      <rect width="640" height="360" fill="#faf7ee" />
      <g stroke="#ece6d3" strokeWidth={1}>
        {grid}
      </g>
    </>
  );
}
const hRect = (x: number, y: number, w: number, h: number, seed: number) =>
  hp(
    [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ],
    seed,
    true,
    1,
  );
/** a spring drawn from a to b: its coils across the line */
function zigzag(a: P2, b: P2, coils: number, amp: number): P2[] {
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  const u = { x: (b.x - a.x) / L, y: (b.y - a.y) / L };
  const nrm = { x: -u.y, y: u.x };
  const pts: P2[] = [a, { x: a.x + u.x * L * 0.08, y: a.y + u.y * L * 0.08 }];
  const n = coils * 2;
  for (let k = 1; k < n; k++) {
    const f = 0.08 + (0.84 * k) / n;
    const sd = k % 2 ? 1 : -1;
    pts.push({ x: a.x + u.x * L * f + nrm.x * amp * sd, y: a.y + u.y * L * f + nrm.y * amp * sd });
  }
  pts.push({ x: a.x + u.x * L * 0.92, y: a.y + u.y * L * 0.92 }, b);
  return pts;
}
const SK_DEFS = (
  <defs>
    <pattern id="sk-wood" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
      <line x1="0" y1="0" x2="0" y2="9" stroke="#b08a5a" strokeWidth="1.8" />
    </pattern>
    <pattern id="sk-blue" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
      <line x1="0" y1="0" x2="0" y2="6" stroke="#2563eb" strokeWidth="1.8" />
    </pattern>
    <pattern id="sk-grey" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
      <line x1="0" y1="0" x2="0" y2="5" stroke="#6b7280" strokeWidth="1.8" />
    </pattern>
    <pattern id="sk-orange" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
      <line x1="0" y1="0" x2="0" y2="5" stroke="#ea580c" strokeWidth="1.8" />
    </pattern>
    <pattern id="sk-air" width="16" height="16" patternUnits="userSpaceOnUse">
      <circle cx="8" cy="8" r="1.4" fill="#cbd5e1" />
    </pattern>
  </defs>
);

/** 4AM: the mass hanging from a spring: T up, P down, the same line, T = P */
function HangingArt() {
  const top = 46;
  const m = { x: 290, y: 190, w: 64, h: 64 };
  const cx = m.x + m.w / 2;
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Mass hanging from a spring" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      <path d={hRect(200, top - 16, 250, 16, 11)} fill="url(#sk-wood)" stroke={SK} strokeWidth={2.2} />
      <path d={hp(zigzag({ x: cx, y: top }, { x: cx, y: m.y }, 7, 14), 12, false, 0.6)} stroke={SK} strokeWidth={2.2} fill="none" strokeLinejoin="round" />
      <path d={hRect(m.x, m.y, m.w, m.h, 13)} fill="url(#sk-grey)" stroke={SK} strokeWidth={2.4} />
      {hText(cx, m.y + 42, "m", 26)}
      <path d={hp([{ x: cx, y: 30 }, { x: cx, y: 345 }], 14, false, 0.4)} stroke="#9ca3af" strokeWidth={1.2} strokeDasharray="6 6" fill="none" />
      {hArrow({ x: cx + 4, y: m.y }, { x: cx + 4, y: m.y - 82 }, "#16a34a", 15, 2.8)}
      {hText(cx + 22, m.y - 60, "T", 26, "start", "#16a34a")}
      {hArrow({ x: cx + 4, y: m.y + m.h / 2 }, { x: cx + 4, y: m.y + m.h / 2 + 82 }, "#dc2626", 17, 2.8)}
      {hText(cx + 22, m.y + m.h / 2 + 76, "P", 26, "start", "#dc2626")}
      {hText(500, 150, "T = P", 34)}
      {hText(500, 200, "m·g", 26, "middle", "#6b7280")}
      <path d={hp([{ x: 180, y: top }, { x: 180, y: m.y + m.h / 2 }], 18, false, 0.4)} stroke={SK} strokeWidth={1.4} fill="none" />
      <path d={`M180,${top} l-4,8 M180,${top} l4,8 M180,${m.y + m.h / 2} l-4,-8 M180,${m.y + m.h / 2} l4,-8`} stroke={SK} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      {hText(168, (top + m.y + m.h / 2) / 2 + 8, "l", 26, "end")}
    </svg>
  );
}

/** 4AM: pulling a block on a table: F and the friction f that holds it, P and R */
function PullArt() {
  const tableY = 236;
  const b = { x: 230, y: tableY - 74, w: 130, h: 74 };
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Pulling a block on a table" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      <path d={hRect(40, tableY, 560, 16, 11)} fill="url(#sk-wood)" stroke={SK} strokeWidth={2.2} />
      <path d={hp([{ x: 80, y: tableY + 16 }, { x: 80, y: 345 }], 12)} stroke={SK} strokeWidth={2.2} fill="none" />
      <path d={hp([{ x: 560, y: tableY + 16 }, { x: 560, y: 345 }], 13)} stroke={SK} strokeWidth={2.2} fill="none" />
      <path d={hRect(b.x, b.y, b.w, b.h, 14)} fill="url(#sk-blue)" stroke="#1d4ed8" strokeWidth={2.4} />
      {hArrow({ x: b.x + b.w, y: b.y + b.h / 2 }, { x: b.x + b.w + 120, y: b.y + b.h / 2 }, "#16a34a", 15, 3)}
      {hText(b.x + b.w + 100, b.y + b.h / 2 - 14, "F", 28, "middle", "#16a34a")}
      {hArrow({ x: b.x, y: tableY - 6 }, { x: b.x - 100, y: tableY - 6 }, "#dc2626", 17, 3)}
      {hText(b.x - 80, tableY - 18, "f", 28, "middle", "#dc2626")}
      {hArrow({ x: b.x + b.w / 2 - 14, y: b.y + b.h / 2 }, { x: b.x + b.w / 2 - 14, y: b.y + b.h / 2 + 90 }, "#b91c1c", 19, 2.4)}
      {hText(b.x + b.w / 2 - 30, b.y + b.h / 2 + 88, "P", 24, "end", "#b91c1c")}
      {hArrow({ x: b.x + b.w / 2 + 14, y: b.y + b.h / 2 }, { x: b.x + b.w / 2 + 14, y: b.y - 50 }, "#2563eb", 21, 2.4)}
      {hText(b.x + b.w / 2 + 30, b.y - 30, "R", 24, "start", "#2563eb")}
      {hText(470, 80, "f = F", 30)}
      {hText(470, 120, "F > μs·m·g ?", 24, "middle", "#6b7280")}
    </svg>
  );
}

/** an air table seen from above */
const airTable = (seed: number) => <path d={hRect(30, 30, 580, 300, seed)} fill="url(#sk-air)" stroke={SK} strokeWidth={2.4} />;

/** 1AS: two pucks colliding on the air table: S and its images, S′ at rest, m·v kept */
function CollisionArt() {
  const y = 160;
  const r = 30;
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Two pucks colliding" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      {airTable(11)}
      {[90, 160].map((x, k) => (
        <path key={k} d={hp(circlePts({ x, y }, r, 14), 20 + k, true, 0.6)} stroke="#9ca3af" strokeWidth={1.6} strokeDasharray="5 4" fill="none" />
      ))}
      <path d={hp(circlePts({ x: 240, y }, r, 16), 23, true, 0.8)} fill="url(#sk-blue)" stroke="#1d4ed8" strokeWidth={2.4} />
      {hText(240, y + 8, "S", 24)}
      <path d={hp(circlePts({ x: 400, y }, r, 16), 24, true, 0.8)} fill="url(#sk-orange)" stroke="#c2410c" strokeWidth={2.4} />
      {hText(400, y + 8, "S′", 24)}
      {hArrow({ x: 240, y: y - 46 }, { x: 330, y: y - 46 }, "#1d4ed8", 25)}
      {hText(286, y - 58, hSub("v", "1"), 24, "middle", "#1d4ed8")}
      {hText(320, 290, <>m₁·v₁ + m₂·v₂ = m₁·v₁′ + m₂·v₂′</>, 24)}
    </svg>
  );
}

/** 1AS: a puck launched on the air table: equal distances in equal times, in a straight line, ΣF = 0 */
function InertiaArt() {
  const a = { x: 80, y: 270 };
  const step = { x: 92, y: -34 };
  const pts = Array.from({ length: 6 }, (_, k) => ({ x: a.x + step.x * k, y: a.y + step.y * k }));
  const end = pts[5];
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Puck launched on an air table" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      {airTable(11)}
      <path d={hp([a, end], 12, false, 0.5)} stroke="#9ca3af" strokeWidth={1.4} strokeDasharray="6 6" fill="none" />
      {pts.slice(0, 5).map((q, k) => (
        <g key={k}>
          <path d={hp(circlePts(q, 4, 6), 30 + k, true, 0.4)} fill={SK} />
          {hText(q.x + 2, q.y + 28, hSub("M", String(k)), 20)}
        </g>
      ))}
      <path d={hp(circlePts(end, 26, 16), 40, true, 0.8)} fill="url(#sk-blue)" stroke="#1d4ed8" strokeWidth={2.4} />
      {hArrow({ x: end.x + 26 * 0.94, y: end.y - 26 * 0.35 }, { x: end.x + 90, y: end.y - 34 }, "#1d4ed8", 41)}
      {hText(end.x + 74, end.y - 48, "v", 24, "middle", "#1d4ed8")}
      {hText(140, 90, "ΣF = 0", 32)}
    </svg>
  );
}

/** 1AS: the puck held by a string: the circle, v along the tangent, T towards the centre */
function CircleArt() {
  const O = { x: 300, y: 180 };
  const R = 120;
  const a = -0.6;
  const p = { x: O.x + R * Math.cos(a), y: O.y + R * Math.sin(a) };
  const tng = { x: Math.sin(a), y: -Math.cos(a) };
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Puck held by a string" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      {airTable(11)}
      <path d={hp(circlePts(O, R, 32), 12, true, 1)} stroke="#9ca3af" strokeWidth={1.6} strokeDasharray="7 7" fill="none" />
      {Array.from({ length: 8 }, (_, k) => {
        const b = a + 0.62 * (k + 1);
        const q = { x: O.x + R * Math.cos(b), y: O.y + R * Math.sin(b) };
        return <path key={k} d={hp(circlePts(q, 4, 6), 50 + k, true, 0.4)} fill={SK} />;
      })}
      <path d={hp(circlePts(O, 6, 8), 13, true, 0.5)} fill={SK} />
      {hText(O.x - 12, O.y + 26, "O", 22, "end")}
      <path d={hp([O, p], 14, false, 0.6)} stroke={SK} strokeWidth={1.8} fill="none" />
      <path d={hp(circlePts(p, 22, 14), 15, true, 0.8)} fill="url(#sk-blue)" stroke="#1d4ed8" strokeWidth={2.4} />
      {hArrow({ x: p.x + tng.x * 22, y: p.y + tng.y * 22 }, { x: p.x + tng.x * 104, y: p.y + tng.y * 104 }, "#1d4ed8", 16)}
      {hText(p.x + tng.x * 104 - 14, p.y + tng.y * 104 + 4, "v", 24, "end", "#1d4ed8")}
      {hArrow({ x: p.x + (O.x - p.x) * 0.2, y: p.y + (O.y - p.y) * 0.2 }, { x: p.x + (O.x - p.x) * 0.62, y: p.y + (O.y - p.y) * 0.62 }, "#16a34a", 18)}
      {hText(p.x + (O.x - p.x) * 0.45 + 10, p.y + (O.y - p.y) * 0.45 + 26, "T", 24, "start", "#16a34a")}
      {hText(520, 120, "v = const", 26)}
      {hText(520, 160, "T = 2π·r / v", 24, "middle", "#6b7280")}
    </svg>
  );
}

/** 2AS: the block sliding down the incline: P, R, f; its height h; then it stops on the bench */
function SlideArt() {
  const benchY = 260;
  const al = (30 * Math.PI) / 180;
  const foot = { x: 380, y: benchY };
  const run = 300;
  const top = { x: foot.x - run, y: benchY - run * Math.tan(al) };
  const u = { x: Math.cos(al), y: Math.sin(al) }; // down the incline
  const nrm = { x: Math.sin(al), y: -Math.cos(al) };
  const at = (s: number, o: number) => ({ x: top.x + u.x * s + nrm.x * o, y: top.y + u.y * s + nrm.y * o });
  const s0 = 60;
  const bw = 70;
  const bh = 44;
  const c = at(s0 + bw / 2, bh / 2);
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Block sliding down an incline" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      <path d={hRect(30, benchY, 590, 14, 11)} fill="url(#sk-wood)" stroke={SK} strokeWidth={2.2} />
      <path d={hp([top, foot, { x: top.x, y: benchY }], 12, true, 1)} fill="url(#sk-grey)" stroke={SK} strokeWidth={2.4} />
      <path d={hp([at(s0, 0), at(s0 + bw, 0), at(s0 + bw, bh), at(s0, bh)], 13, true, 1)} fill="url(#sk-blue)" stroke="#1d4ed8" strokeWidth={2.4} />
      {hArrow(c, { x: c.x, y: c.y + 86 }, "#dc2626", 14)}
      {hText(c.x - 10, c.y + 84, "P", 24, "end", "#dc2626")}
      {hArrow(at(s0 + bw / 2, bh), at(s0 + bw / 2, bh + 64), "#2563eb", 16)}
      {hText(at(s0 + bw / 2, bh + 70).x, at(s0 + bw / 2, bh + 70).y, "R", 24, "middle", "#2563eb")}
      {hArrow(at(s0, 8), at(s0 - 56, 8), "#ea580c", 18)}
      {hText(at(s0 - 40, 32).x, at(s0 - 40, 32).y, "f", 24, "middle", "#ea580c")}
      <path d={hRect(500, benchY - 44, 70, 44, 19)} stroke="#9ca3af" strokeWidth={1.6} strokeDasharray="5 4" fill="none" />
      <path d={hp([{ x: foot.x + 6, y: benchY - 2 }, { x: 500, y: benchY - 2 }], 20, false, 0.6)} stroke="#111827" strokeWidth={3} strokeDasharray="12 4" opacity={0.5} fill="none" />
      <path d={hp([{ x: top.x - 22, y: c.y }, { x: top.x - 22, y: benchY }], 21, false, 0.4)} stroke={SK} strokeWidth={1.4} fill="none" />
      <path d={`M${top.x - 22},${c.y} l-4,8 M${top.x - 22},${c.y} l4,8 M${top.x - 22},${benchY} l-4,-8 M${top.x - 22},${benchY} l4,-8`} stroke={SK} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      {hText(top.x - 32, (c.y + benchY) / 2 + 8, "h", 24, "end")}
      {hText(500, 80, "ΔEm = W(f)", 28)}
    </svg>
  );
}

/** 2AS: the horizontal spring and the block: pulled by x₀ from O, Ec and Ep exchange, Em stays */
function SpringArt() {
  const tableY = 250;
  const wallX = 60;
  const b = { x: 260, y: tableY - 56, w: 84, h: 56 };
  const O = 210;
  const G = { x: 400, y: 150, w: 210, h: 100 };
  const curve = (f: (s: number) => number) => Array.from({ length: 25 }, (_, k) => ({ x: G.x + (k / 24) * G.w, y: G.y - G.h * f((k / 24) * 2 * Math.PI) }));
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Horizontal spring and block" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      <path d={hRect(30, tableY, 340, 14, 11)} fill="url(#sk-wood)" stroke={SK} strokeWidth={2.2} />
      <path d={hRect(wallX - 24, tableY - 120, 24, 120, 12)} fill="url(#sk-grey)" stroke={SK} strokeWidth={2.2} />
      <path d={hp(zigzag({ x: wallX, y: b.y + b.h / 2 }, { x: b.x, y: b.y + b.h / 2 }, 8, 12), 13, false, 0.5)} stroke={SK} strokeWidth={2.2} fill="none" strokeLinejoin="round" />
      <path d={hRect(b.x, b.y, b.w, b.h, 14)} fill="url(#sk-blue)" stroke="#1d4ed8" strokeWidth={2.4} />
      <path d={hp([{ x: O, y: b.y - 30 }, { x: O, y: tableY }], 15, false, 0.4)} stroke="#9ca3af" strokeWidth={1.4} strokeDasharray="5 5" fill="none" />
      {hText(O, b.y - 38, "O", 22)}
      <path d={hp([{ x: O, y: tableY + 40 }, { x: b.x + b.w / 2 - O + O, y: tableY + 40 }], 16, false, 0.4)} stroke={SK} strokeWidth={1.4} fill="none" />
      {hText((O + b.x + b.w / 2) / 2, tableY + 34, hSub("x", "0"), 22)}
      <path d={hp([{ x: G.x, y: G.y }, { x: G.x + G.w + 8, y: G.y }], 17, false, 0.6)} stroke={SK} strokeWidth={1.8} fill="none" />
      <path d={hp([{ x: G.x, y: G.y }, { x: G.x, y: G.y - G.h - 16 }], 18, false, 0.6)} stroke={SK} strokeWidth={1.8} fill="none" />
      <path d={hp(curve((s) => Math.cos(s) ** 2), 19, false, 0.6)} stroke="#2563eb" strokeWidth={2.4} fill="none" />
      <path d={hp(curve((s) => Math.sin(s) ** 2), 20, false, 0.6)} stroke="#dc2626" strokeWidth={2.4} fill="none" />
      <path d={hp([{ x: G.x, y: G.y - G.h }, { x: G.x + G.w, y: G.y - G.h }], 21, false, 0.4)} stroke="#16a34a" strokeWidth={2} strokeDasharray="7 5" fill="none" />
      {hText(G.x + G.w + 4, G.y - G.h - 8, "Em", 20, "end", "#16a34a")}
      {hText(G.x - 8, G.y - G.h + 8, "Ep", 20, "end", "#2563eb")}
      {hText(G.x - 8, G.y + 2, "Ec", 20, "end", "#dc2626")}
      {hText(G.x + G.w + 10, G.y + 6, "t", 20, "start")}
    </svg>
  );
}

// ---------- the cards of the experiments drawn from the exams ----------

/** The parachutist: free fall, then the parachute; v(t) up then down to v_lim */
function ParachuteArt() {
  const G = { x: 380, y: 300, w: 230, h: 220 };
  const curve = Array.from({ length: 30 }, (_, k) => {
    const tt = (k / 29) * G.w;
    const t1 = 70;
    const v = tt < t1 ? (tt / t1) * 190 : 50 + 140 * Math.exp(-(tt - t1) / 18);
    return { x: G.x + tt, y: G.y - v };
  });
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Parachutist" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      <path d={hp([{ x: 110, y: 60 }, { x: 140, y: 26 }, { x: 200, y: 18 }, { x: 260, y: 26 }, { x: 290, y: 60 }], 11, false, 1)} fill="#fecaca" stroke="#b91c1c" strokeWidth={2.4} />
      {[110, 160, 240, 290].map((x, k) => (
        <path key={k} d={hp([{ x, y: 60 }, { x: 200, y: 140 }], 12 + k, false, 0.4)} stroke={SK} strokeWidth={1.2} fill="none" />
      ))}
      <path d={hp(circlePts({ x: 200, y: 150 }, 9, 8), 20, true, 0.5)} fill={SK} />
      <path d={hp([{ x: 200, y: 160 }, { x: 200, y: 198 }], 21, false, 0.4)} stroke={SK} strokeWidth={3} fill="none" />
      {hArrow({ x: 220, y: 200 }, { x: 220, y: 290 }, "#dc2626", 22)}
      {hText(232, 284, "P", 24, "start", "#dc2626")}
      {hArrow({ x: 180, y: 200 }, { x: 180, y: 120 }, "#ea580c", 24)}
      {hText(168, 130, "f", 24, "end", "#ea580c")}
      <path d={hp([{ x: G.x, y: G.y }, { x: G.x + G.w + 8, y: G.y }], 30, false, 0.6)} stroke={SK} strokeWidth={1.8} fill="none" />
      <path d={hp([{ x: G.x, y: G.y }, { x: G.x, y: G.y - G.h }], 31, false, 0.6)} stroke={SK} strokeWidth={1.8} fill="none" />
      <path d={hp(curve, 32, false, 0.6)} stroke="#2563eb" strokeWidth={2.6} fill="none" />
      <path d={hp([{ x: G.x, y: G.y - 50 }, { x: G.x + G.w, y: G.y - 50 }], 33, false, 0.4)} stroke="#7c3aed" strokeWidth={1.6} strokeDasharray="6 5" fill="none" />
      {hText(G.x + G.w, G.y - 58, "v_lim", 18, "end", "#6d28d9")}
      {hText(G.x + 70, G.y + 22, hSub("t", "1"), 20)}
      {hText(G.x - 8, G.y - G.h + 14, "v", 20, "end")}
    </svg>
  );
}

/** The weather balloon: Π up, P down, f against its rise */
function BalloonArt() {
  const c = { x: 260, y: 130 };
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Weather balloon rising" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      <path d={hp([{ x: 20, y: 330 }, { x: 620, y: 330 }], 10, false, 1)} stroke={SK} strokeWidth={2.4} fill="none" />
      <path d={hp(circlePts(c, 70, 22), 11, true, 1.2)} fill="#f1f5f9" stroke="#475569" strokeWidth={2.4} />
      <path d={hp([{ x: c.x, y: c.y + 70 }, { x: c.x, y: c.y + 140 }], 12, false, 0.5)} stroke={SK} strokeWidth={1.4} fill="none" />
      <path d={hRect(c.x - 16, c.y + 140, 32, 24, 13)} fill="url(#sk-grey)" stroke={SK} strokeWidth={2} />
      {hArrow({ x: c.x + 10, y: c.y }, { x: c.x + 10, y: c.y - 110 }, "#0f9a94", 14, 3)}
      {hText(c.x + 24, c.y - 90, "Π", 26, "start", "#0f9a94")}
      {hArrow({ x: c.x - 10, y: c.y }, { x: c.x - 10, y: c.y + 50 }, "#dc2626", 16)}
      {hText(c.x - 24, c.y + 48, "P", 24, "end", "#dc2626")}
      {hArrow({ x: c.x - 40, y: c.y - 20 }, { x: c.x - 40, y: c.y + 30 }, "#ea580c", 18, 2.2)}
      {hText(c.x - 54, c.y + 16, "f", 24, "end", "#ea580c")}
      {hText(470, 120, "Π > P", 32)}
      {hText(470, 170, "f = k·v²", 26, "middle", "#6b7280")}
      {[0, 1, 2].map((k) => (
        <path key={k} d={hp(circlePts({ x: c.x, y: 300 - k * 40 }, 5, 6), 20 + k, true, 0.3)} fill="#94a3b8" />
      ))}
    </svg>
  );
}

/** The crane: the load hanging from its cable, T up and P down; v(t): up, steady, down */
function CraneArt() {
  const G = { x: 400, y: 280, w: 210, h: 150 };
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Load lifted by a crane" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      <path d={hp([{ x: 20, y: 330 }, { x: 380, y: 330 }], 10, false, 1)} stroke={SK} strokeWidth={2.4} fill="none" />
      <path d={hp([{ x: 80, y: 330 }, { x: 80, y: 40 }], 11, false, 0.6)} stroke="#ca8a04" strokeWidth={10} fill="none" />
      <path d={hp([{ x: 40, y: 44 }, { x: 330, y: 44 }], 12, false, 0.6)} stroke="#ca8a04" strokeWidth={8} fill="none" />
      <path d={hp([{ x: 250, y: 48 }, { x: 250, y: 170 }], 13, false, 0.4)} stroke={SK} strokeWidth={1.6} fill="none" />
      <path d={hRect(220, 170, 60, 46, 14)} fill="url(#sk-grey)" stroke={SK} strokeWidth={2.2} />
      {hArrow({ x: 262, y: 170 }, { x: 262, y: 96 }, "#16a34a", 15, 3)}
      {hText(276, 110, "T", 26, "start", "#16a34a")}
      {hArrow({ x: 240, y: 194 }, { x: 240, y: 276 }, "#dc2626", 17, 3)}
      {hText(226, 270, "P", 24, "end", "#dc2626")}
      <path d={hp([{ x: G.x, y: G.y }, { x: G.x + G.w + 8, y: G.y }], 20, false, 0.6)} stroke={SK} strokeWidth={1.8} fill="none" />
      <path d={hp([{ x: G.x, y: G.y }, { x: G.x, y: G.y - G.h }], 21, false, 0.6)} stroke={SK} strokeWidth={1.8} fill="none" />
      <path d={hp([{ x: G.x, y: G.y }, { x: G.x + 60, y: G.y - 110 }, { x: G.x + 150, y: G.y - 110 }, { x: G.x + 200, y: G.y }], 22, false, 0.6)} stroke="#2563eb" strokeWidth={2.6} fill="none" />
      {hText(G.x - 8, G.y - G.h + 14, "v", 20, "end")}
      {hText(G.x + G.w + 8, G.y + 22, "t", 20, "end")}
      {hText(G.x + 105, 104, "T = m·g", 20, "middle", "#6b7280")}
    </svg>
  );
}

/** The angles: the same speed, five parabolas, 45° the longest, 30° and 60° landing together */
function AnglesArt() {
  const O = { x: 50, y: 310 };
  const R = 520;
  const para = (deg: number, seed: number, color: string) => {
    const a = (deg * Math.PI) / 180;
    const d = R * Math.sin(2 * a);
    const H = (R / 2) * Math.sin(a) ** 2 * 1.0;
    const pts = Array.from({ length: 25 }, (_, k) => {
      const f = k / 24;
      return { x: O.x + d * f, y: O.y - 4 * H * f * (1 - f) };
    });
    return <path key={deg} d={hp(pts, seed, false, 0.5)} stroke={color} strokeWidth={2.4} fill="none" />;
  };
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Same speed, different angles" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      <path d={hp([{ x: 20, y: O.y }, { x: 620, y: O.y }], 10, false, 1)} stroke={SK} strokeWidth={2.4} fill="none" />
      {para(15, 11, "#94a3b8")}
      {para(30, 12, "#2563eb")}
      {para(45, 13, "#dc2626")}
      {para(60, 14, "#2563eb")}
      {para(75, 15, "#94a3b8")}
      {hText(O.x + R + 4, O.y + 26, "45°", 22, "end", "#dc2626")}
      {hText(O.x + R * Math.sin(Math.PI / 3) - 4, O.y + 26, "30° = 60°", 20, "end", "#2563eb")}
      {hText(330, 60, <>d = {hSub("v", "0")}²·sin 2α / g</>, 26)}
    </svg>
  );
}

/** The ramp: the block slows down up it, leaves it at C and flies */
function RampArt() {
  const foot = { x: 40, y: 300 };
  const al = (25 * Math.PI) / 180;
  const L = 250;
  const C = { x: foot.x + L * Math.cos(al), y: foot.y - L * Math.sin(al) };
  const v = 120;
  const fly = Array.from({ length: 25 }, (_, k) => {
    const s = k / 24;
    const x = C.x + 300 * s;
    const y = C.y - (300 * s) * Math.tan(al) + (300 * s) ** 2 * 0.0042;
    return { x, y: Math.min(foot.y, y) };
  });
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Up a ramp and into the air" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      <path d={hp([{ x: 20, y: foot.y }, { x: 620, y: foot.y }], 10, false, 1)} stroke={SK} strokeWidth={2.4} fill="none" />
      <path d={hp([foot, C, { x: C.x, y: foot.y }], 11, true, 1)} fill="url(#sk-grey)" stroke={SK} strokeWidth={2.2} />
      <g transform={`rotate(${-25} ${foot.x + 80} ${foot.y - 40})`}>
        <path d={hRect(foot.x + 58, foot.y - 60, 44, 26, 12)} fill="url(#sk-blue)" stroke="#1d4ed8" strokeWidth={2.2} />
      </g>
      {hArrow({ x: foot.x + 110, y: foot.y - 70 }, { x: foot.x + 110 + v * Math.cos(al) * 0.7, y: foot.y - 70 - v * Math.sin(al) * 0.7 }, "#1d4ed8", 13)}
      {hText(foot.x + 30, foot.y - 10, hSub("v", "A"), 22, "middle", "#1d4ed8")}
      <path d={hp(fly, 14, false, 0.5)} stroke="#6b7280" strokeWidth={2} strokeDasharray="7 6" fill="none" />
      {hText(C.x, C.y - 16, "C", 26)}
      {hText(C.x + 120, C.y - 70, hSub("v", "C"), 22, "middle", "#1d4ed8")}
      {hText(foot.x + 120, foot.y - 6, "α", 22)}
    </svg>
  );
}

const ART: Record<string, () => ReactNode> = { projectile: ProjectileArt, fall: FallArt, pendulum: PendulumArt, satellite: () => <SatelliteCineArt />, "table-pulley": TablePulleyArt, "incline-pulley": InclinePulleyArt, archimedes: ArchimedesArt, "uniform-road": UniformArt,
  braking: BrakingArt,
  "hanging-equilibrium": HangingArt,
  "friction-pull": PullArt,
  "collision-airtable": CollisionArt,
  "inertia-airtable": InertiaArt,
  "circular-airtable": CircleArt,
  "incline-friction": SlideArt,
  "spring-energy": SpringArt,
  kepler: () => <KeplerCineArt />,
  ellipse: () => <EllipseCineArt />,
  planets: () => <PlanetsArt />,
  moon: () => <MoonArt />,
  gravitation: () => <GravitationArt />,
  frames: () => <FramesArt />,
  parachute: ParachuteArt,
  balloon: BalloonArt,
  crane: CraneArt,
  angles: AnglesArt,
  ramp: RampArt,
};

/** The Workbench, drawn by hand: the bench with the pieces of the experiments laid on it (a block on an incline, a pulley and
 *  its hanging mass, a spring, a ball, a car, a puck, a dynamometer) */
function WorkbenchArt() {
  const top = 230;
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Workbench" className="pointer-events-none">
      {SK_DEFS}
      {paperBg()}
      <path d={hRect(30, top, 580, 18, 11)} fill="url(#sk-wood)" stroke={SK} strokeWidth={2.4} />
      <path d={hp([{ x: 70, y: top + 18 }, { x: 70, y: 350 }], 12)} stroke={SK} strokeWidth={2.4} fill="none" />
      <path d={hp([{ x: 570, y: top + 18 }, { x: 570, y: 350 }], 13)} stroke={SK} strokeWidth={2.4} fill="none" />
      {/* an incline and its block */}
      <path d={hp([{ x: 50, y: top }, { x: 210, y: top }, { x: 210, y: top - 92 }], 14, true, 1)} fill="url(#sk-grey)" stroke={SK} strokeWidth={2.2} />
      <g transform={`rotate(-30 120 ${top - 52})`}>
        <path d={hRect(96, top - 76, 50, 30, 15)} fill="url(#sk-blue)" stroke="#1d4ed8" strokeWidth={2.2} />
      </g>
      {/* a pulley at the corner of a block, its mass */}
      <path d={hRect(240, top - 34, 60, 34, 16)} fill="url(#sk-orange)" stroke="#c2410c" strokeWidth={2.2} />
      <path d={hp([{ x: 300, y: top - 18 }, { x: 330, y: top - 18 }], 17, false, 0.5)} stroke={SK} strokeWidth={1.6} fill="none" />
      <path d={hp(circlePts({ x: 334, y: top - 6 }, 12, 12), 18, true, 0.6)} fill="#e5e7eb" stroke={SK} strokeWidth={2} />
      <path d={hp([{ x: 346, y: top - 6 }, { x: 346, y: top + 70 }], 19, false, 0.5)} stroke={SK} strokeWidth={1.6} fill="none" />
      <path d={hRect(332, top + 70, 28, 34, 20)} fill="url(#sk-grey)" stroke={SK} strokeWidth={2} />
      {/* a spring, a ball, a car */}
      <path d={hp(zigzag({ x: 380, y: top - 14 }, { x: 450, y: top - 14 }, 6, 9), 21, false, 0.4)} stroke={SK} strokeWidth={2} fill="none" strokeLinejoin="round" />
      <path d={hp(circlePts({ x: 478, y: top - 16 }, 16, 14), 22, true, 0.6)} fill="#fecaca" stroke="#b91c1c" strokeWidth={2.2} />
      {handCar(500, top, 23, false)}
      {/* a dynamometer and a puck hanging over the bench */}
      <path d={hp([{ x: 130, y: 20 }, { x: 130, y: 44 }], 24, false, 0.4)} stroke={SK} strokeWidth={1.6} fill="none" />
      <path d={hRect(118, 44, 24, 58, 25)} fill="#f8fafc" stroke="#475569" strokeWidth={2} />
      <path d={hp([{ x: 122, y: 76 }, { x: 138, y: 76 }], 26, false, 0.3)} stroke="#dc2626" strokeWidth={2.4} fill="none" />
      <path d={hp(circlePts({ x: 360, y: 90 }, 26, 16), 27, true, 0.8)} fill="url(#sk-blue)" stroke="#1d4ed8" strokeWidth={2.2} />
      <path d={hp(circlePts({ x: 360, y: 90 }, 10, 10), 28, true, 0.5)} stroke="#1d4ed8" strokeWidth={1.6} fill="none" />
      {hText(520, 90, "+", 54, "middle", "#6b7280")}
    </svg>
  );
}

/** The two ways to start from scratch: the Workbench (every piece of the ready-made experiments, on a bench, an air table or
 *  outdoors) and Space (planets and satellites) */
const EMPTY_STARTS: { scene: SceneKind; name: string; text: string; art: () => ReactNode }[] = [
  { scene: "bench", name: "Workbench", text: "Any experiment from scratch, with every piece of the ready-made ones: on a lab bench, an air table or outdoors.", art: WorkbenchArt },
  { scene: "space", name: "Space", text: "Thousands of kilometres, gravitation of planets.", art: () => <SpaceStartArt /> },
];


export default function StartScreen({ list, onNew, onReadyMade, onOpen, onDelete, onDuplicate, onOpenFile, langPicker }: { list: ExpInfo[]; onNew: (s: SceneKind) => void; onReadyMade: (r: ReadyMade) => void; onOpen: (id: string) => void; onDelete: (id: string) => void; onDuplicate: (id: string) => void; onOpenFile: () => void; langPicker: ReactNode }) {
  const { t, lang } = useLab();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = (r: ReadyMade) => !q || [r.year, pick(r.name, lang), pick(r.lesson, lang), pick(r.unit, lang), pick(r.aim, lang)].some((s) => s.toLowerCase().includes(q));
  const ready = READY_MADE.filter(matches);
  const years = LEVELS.filter((y) => ready.some((r) => r.year === y));
  const mine = list.filter((e) => !q || e.name.toLowerCase().includes(q) || e.level.toLowerCase().includes(q));
  const locale = lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-GB";
  return (
    <div className="h-full overflow-y-auto">
      <header className="lab-toolbar sticky top-0 z-10 flex h-14 items-center gap-3 px-6">
        <button type="button" onClick={() => window.location.assign(new URL("/labs", window.location.href).toString())} className="-ms-2 flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-ink transition-colors hover:bg-(--lab-track)">
          <ArrowLeft size={15} strokeWidth={2.2} className="rtl:-scale-x-100" />
          {t("All labs")}
        </button>
        <span className="h-5 w-px bg-line" />
        <span className="lab-app-icon grid h-8 w-8 place-items-center rounded-[9px] text-white">
          <FlaskConical size={17} strokeWidth={2.2} />
        </span>
        <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink">Nerdy Lab</span>
        <span className="rounded-full bg-(--lab-orange-soft) px-2.5 py-0.5 text-[12px] font-medium text-(--lab-orange)">{t("Preview page")}</span>
        <span className="flex-1" />
        <label className="flex h-8 w-[260px] items-center gap-2 rounded-lg bg-(--lab-track) px-2.5 transition-shadow focus-within:ring-[3px] focus-within:ring-accent/40">
          <Search size={14} strokeWidth={2.2} className="text-faint" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search an experiment…")} className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-faint" />
        </label>
        <button type="button" onClick={onOpenFile} className="flex h-8 items-center gap-1.5 rounded-lg bg-(--lab-track) px-3 text-[13px] font-medium text-ink transition-colors hover:bg-(--lab-track-hover)">
          <FolderOpen size={14} />
          {t("Open a file…")}
        </button>
        {langPicker}
      </header>
      <main className="mx-auto flex max-w-[1180px] flex-col gap-10 px-6 pt-9 pb-7">
        {!q && (
          <section>
            <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.022em] text-ink">{t("Build an experiment, run it, watch its data")}</h1>
            <h2 className="mt-7 mb-3.5 text-[19px] font-semibold tracking-[-0.015em] text-ink">{t("Start from an empty scene")}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {EMPTY_STARTS.map((s) => (
                <button key={s.scene} type="button" onClick={() => onNew(s.scene)} className="lab-card group overflow-hidden rounded-[18px] text-start outline-none hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-accent/50">
                  <div className="aspect-[16/9] overflow-hidden [&_svg]:h-full [&_svg]:w-full" data-paper>
                    {s.art()}
                  </div>
                  <div className="px-4 pt-3 pb-4">
                    <div className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{t(s.name)}</div>
                    <div className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">{t(s.text)}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {mine.length > 0 && (
          <section>
            <h2 className="mb-3.5 text-[19px] font-semibold tracking-[-0.015em] text-ink">{t("My experiments")}</h2>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
              {mine.map((e) => (
                <div key={e.id} className="lab-card group flex items-center gap-3 rounded-[14px] px-4 py-3">
                  <button type="button" onClick={() => onOpen(e.id)} className="flex min-w-0 flex-1 flex-col text-start">
                    <span className="truncate text-[14px] font-medium text-ink">{e.name}</span>
                    <span className="truncate text-[12px] text-faint">
                      {e.level} · {t(SCENES[e.scene].name)} · {new Date(e.time).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </button>
                  <button type="button" title={t("Duplicate")} onClick={() => onDuplicate(e.id)} className="grid h-8 w-8 place-items-center rounded-full text-muted opacity-0 transition-colors group-hover:opacity-100 hover:bg-hover hover:text-ink">
                    <Copy size={14} />
                  </button>
                  <button type="button" title={t("Delete")} onClick={() => onDelete(e.id)} className="grid h-8 w-8 place-items-center rounded-full text-muted opacity-0 transition-colors group-hover:opacity-100 hover:bg-(--lab-red-soft) hover:text-(--lab-red)">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="pb-12">
          <h2 className="mb-2 text-[19px] font-semibold tracking-[-0.015em] text-ink">{t("Ready-made experiments")}</h2>
          {years.length === 0 && <p className="text-[13px] text-faint">{t("Nothing matches your search.")}</p>}
          <div className="flex flex-col gap-8">
            {years.map((y) => {
              const ofYear = ready.filter((r) => r.year === y);
              const units = [...new Set(ofYear.map((r) => pick(r.unit, lang)))];
              return (
                <div key={y}>
                  <div className="mb-2 flex items-center gap-3">
                    <span className="rounded-full bg-accent px-2.5 py-0.5 text-[12px] font-semibold text-white">{y}</span>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                  {units.map((u) => (
                    <div key={u} className="mb-4 last:mb-0">
                      <div className="mb-2.5 text-[13px] font-semibold text-muted">{u}</div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {ofYear
                          .filter((r) => pick(r.unit, lang) === u)
                          .map((r) => (
                            <button key={r.key} type="button" onClick={() => onReadyMade(r)} className="lab-card overflow-hidden rounded-[18px] text-start outline-none hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-accent/50">
                              <div className="aspect-[16/9] overflow-hidden [&_svg]:h-full [&_svg]:w-full" data-paper>
                                {ART[r.key] ? ART[r.key]() : <Thumb dark={false} make={r.build} />}
                              </div>
                              <div className="px-4 pt-3 pb-4">
                                <div className="text-[12px] text-faint">
                                  {pick(r.lesson, lang)} · {t(SCENES[r.scene].name)}
                                </div>
                                <div className="mt-0.5 text-[15px] font-semibold tracking-[-0.01em] text-ink">{pick(r.name, lang)}</div>
                                <div className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">{pick(r.aim, lang)}</div>
                              </div>
                            </button>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
