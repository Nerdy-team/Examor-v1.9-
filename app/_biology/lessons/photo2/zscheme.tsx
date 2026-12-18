"use client";
// Photosynthesis, lesson 2 — the Z scheme: the electron's energy along the chain, from water to NADP⁺ (redox potential
// downward, so energy goes up): P680 lifted by light to P680*, down through pheophytin, plastoquinone, b6f and
// plastocyanin to P700, lifted again by light to P700*, down through ferredoxin and the reductase to NADP⁺. Its points
// also say where the electron is in the membrane, so the window and the 3D view move one electron together. To an exam
// as a picture, with the names or blank.

import { Check, FilePlus2 } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { saveToExamLibrary } from "@/app/_labkit/examLibrary";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { X } from "../photo/thylakoid";
import { tripAt } from "./timing";

type Lang = "en" | "fr" | "ar";
export const Z_TITLE: Tx = { en: "Z scheme", fr: "Schéma en Z", ar: "المخطط ⁦Z⁩" };
const W = {
  energy: { en: "Energy", fr: "Énergie", ar: "الطاقة" },
  names: { en: "To the exam", fr: "Vers l'examen", ar: "إلى الاختبار" },
  blank: { en: "Blank", fr: "Vierge", ar: "فارغ" },
  added: { en: "Added", fr: "Ajouté", ar: "أضيف" },
} satisfies Record<string, Tx>;

export interface ZNode {
  id: string;
  name: string;
  /** redox potential (V): lower is higher energy */
  e: number;
  /** across the scheme */
  x: number;
  /** where it is in the thylakoid membrane (the preview's coordinates) */
  at: Vec3;
  /** a point the electron passes on its way here (a carrier moving) */
  via?: Vec3;
  /** reached by light (a jump) */
  light?: boolean;
}
export const Z: ZNode[] = [
  { id: "p680", name: "P680", e: 1.0, x: 0.6, at: [X.psii, -2.5, 0] },
  { id: "p680x", name: "P680*", e: -0.8, x: 0.6, at: [X.psii, -2.5, 0], light: true },
  { id: "pheo", name: "Pheo", e: -0.5, x: 1.4, at: [X.psii + 4, 1.4, 1] },
  { id: "pq", name: "PQ", e: 0, x: 2.2, at: [X.b6f - 5.5, 0.4, 2], via: [X.psii + 9, 0.6, 2] },
  { id: "b6f", name: "b6f", e: 0.3, x: 3, at: [X.b6f, -2.5, 1] },
  { id: "pc", name: "PC", e: 0.37, x: 3.8, at: [X.psi - 2, -7.6, 1], via: [X.b6f + 1, -7.4, 1] },
  { id: "p700", name: "P700", e: 0.48, x: 4.6, at: [X.psi, -2.5, 0] },
  { id: "p700x", name: "P700*", e: -1.3, x: 4.6, at: [X.psi, -2.5, 0], light: true },
  { id: "fd", name: "Fd", e: -0.42, x: 5.4, at: [X.psi + 7, 8.6, 1], via: [X.psi + 1, 5.4, 0.5] },
  { id: "fnr", name: "FNR", e: -0.36, x: 6.2, at: [X.fnr, 6.6, 0.5] },
  { id: "nadp", name: "NADP⁺", e: -0.32, x: 7.1, at: [X.fnr + 5, 10.5, 0.5] },
];
/** the water the electron came from, before P680 */
const WATER = { name: "H₂O", e: 0.82, x: 0 };

/** where the electron is in the membrane, from its place along the Z (a fractional node index) */
export function zPoint(k: number, out: { x: number; y: number; z: number }): typeof out {
  const i = Math.max(0, Math.min(Z.length - 1, Math.floor(k)));
  const u = Math.min(1, Math.max(0, k - i));
  const a = Z[i].at;
  if (i >= Z.length - 1 || u === 0) return Object.assign(out, { x: a[0], y: a[1], z: a[2] });
  const b = Z[i + 1].at;
  const via = Z[i + 1].via;
  const lerp = (p: Vec3, q: Vec3, w: number) => Object.assign(out, { x: p[0] + (q[0] - p[0]) * w, y: p[1] + (q[1] - p[1]) * w, z: p[2] + (q[2] - p[2]) * w });
  if (!via) return lerp(a, b, u);
  return u < 0.4 ? lerp(a, via, u / 0.4) : lerp(via, b, (u - 0.4) / 0.6);
}

/** the scheme on a canvas: the points, the steps down, the two light jumps, the electron where it is (k) */
export function drawZ(g: CanvasRenderingContext2D, w: number, h: number, k: number, lang: Lang, look: "panel" | "paper", names = true) {
  const paper = look === "paper";
  const ink = paper ? "#1c1c1e" : "#e5e5ea";
  g.fillStyle = paper ? "#ffffff" : "#0b1220";
  g.fillRect(0, 0, w, h);
  const L = w * 0.13;
  const R = w * 0.95;
  const T = h * 0.08;
  const B = h * 0.92;
  const xOf = (x: number) => L + (x / 8.3) * (R - L);
  const yOf = (e: number) => T + ((e + 1.45) / (1.0 + 1.45 + 0.1)) * (B - T);
  const f = Math.round(h * 0.045);
  // the energy axis, up
  g.strokeStyle = ink;
  g.fillStyle = ink;
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(L * 0.55, B);
  g.lineTo(L * 0.55, T);
  g.stroke();
  g.beginPath();
  g.moveTo(L * 0.55, T - 6);
  g.lineTo(L * 0.55 - 7, T + 8);
  g.lineTo(L * 0.55 + 7, T + 8);
  g.fill();
  g.save();
  g.translate(L * 0.3, (T + B) / 2);
  g.rotate(-Math.PI / 2);
  g.textAlign = "center";
  g.font = `700 ${f}px 'Segoe UI', system-ui, sans-serif`;
  g.direction = lang === "ar" ? "rtl" : "ltr";
  g.fillText(tx(W.energy, lang), 0, 0);
  g.restore();
  const at = (n: { x: number; e: number }) => [xOf(n.x), yOf(n.e)] as const;
  // water to P680
  const [wx, wy] = at(WATER);
  const [p0x, p0y] = at(Z[0]);
  g.strokeStyle = paper ? "#1c1c1e" : "#64d2ff";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(wx, wy);
  g.lineTo(p0x, p0y);
  g.stroke();
  // the steps, light jumps as yellow zigzags
  for (let i = 1; i < Z.length; i++) {
    const [ax, ay] = at(Z[i - 1]);
    const [bx, by] = at(Z[i]);
    if (Z[i].light) {
      g.strokeStyle = paper ? "#1c1c1e" : "#ffd60a";
      g.lineWidth = 3;
      g.beginPath();
      const n = 8;
      for (let j = 0; j <= n; j++) {
        const yy = ay + ((by - ay) * j) / n;
        const xx = ax + (j % 2 ? 9 : -9) * (j > 0 && j < n ? 1 : 0);
        if (j) g.lineTo(xx, yy);
        else g.moveTo(xx, yy);
      }
      g.stroke();
      g.fillStyle = paper ? "#1c1c1e" : "#ffd60a";
      g.font = `700 ${f}px 'Segoe UI', system-ui, sans-serif`;
      g.textAlign = "right";
      g.fillText("☀", ax - 14, (ay + by) / 2);
    } else {
      g.strokeStyle = paper ? "#1c1c1e" : "#8e8e93";
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(bx, by);
      g.stroke();
    }
  }
  // the points and their names
  const here = k < 0 ? -1 : Math.round(k);
  const pts = [WATER, ...Z];
  pts.forEach((n, j) => {
    const [x, y] = at(n);
    const lit = j - 1 === here;
    g.fillStyle = paper ? "#1c1c1e" : lit ? "#fff36a" : "#c7c7cc";
    g.beginPath();
    g.arc(x, y, lit ? 9 : 6, 0, Math.PI * 2);
    g.fill();
    if (!names) return;
    g.font = `${lit ? 700 : 600} ${f}px 'Segoe UI', system-ui, sans-serif`;
    g.textAlign = "left";
    g.fillStyle = paper ? "#1c1c1e" : lit ? "#fff36a" : ink;
    const below = n.e > 0.2;
    g.fillText(n.name, x + 10, y + (below ? f + 6 : -10));
  });
  // the electron
  if (k >= 0 && !paper) {
    const i = Math.min(Z.length - 2, Math.floor(k));
    const u = Math.min(1, k - i);
    const [ax, ay] = at(Z[i]);
    const [bx, by] = at(Z[Math.min(Z.length - 1, i + 1)]);
    g.fillStyle = "#fff36a";
    g.shadowColor = "#fff36a";
    g.shadowBlur = 18;
    g.beginPath();
    g.arc(ax + (bx - ax) * u, ay + (by - ay) * u, 10, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
  }
}

const snap = () => Math.round(tripAt(clock.get().t) * 40);

export function ZPanel() {
  const lang = useLang();
  const ref = useRef<HTMLCanvasElement>(null);
  const k = useSyncExternalStore(clock.subscribe, snap, () => -40) / 40;
  const [done, setDone] = useState<"names" | "blank" | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (c) drawZ(c.getContext("2d")!, c.width, c.height, k, lang, "panel");
  });
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setDone(null), 2200);
    return () => clearTimeout(id);
  }, [done]);
  const toExam = async (names: boolean) => {
    const c = document.createElement("canvas");
    c.width = 1100;
    c.height = 760;
    drawZ(c.getContext("2d")!, c.width, c.height, -1, lang, "paper", names);
    const r = await saveToExamLibrary({ id: `bio-photo-z${names ? "" : "-blank"}`, name: `${tx(Z_TITLE, lang)}${names ? "" : ` · ${tx(W.blank, lang)}`}`, kind: "image", subjects: ["Sciences"], cycles: ["lycee"], src: c.toDataURL("image/png"), ratio: c.width / c.height });
    if (r !== "failed") setDone(names ? "names" : "blank");
  };
  const btn = "flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-(--b-field) text-[12.5px] font-semibold hover:bg-(--b-field-hover)";
  return (
    <div className="flex flex-col gap-2 px-3 pb-3" data-testid="bio-photo-z">
      <canvas ref={ref} width={660} height={460} className="w-full rounded-lg" />
      <div className="flex gap-2">
        <button type="button" onClick={() => toExam(true)} className={btn} data-testid="bio-z-names">
          {done === "names" ? <Check size={13} strokeWidth={2.6} /> : <FilePlus2 size={13} strokeWidth={2.4} />}
          {tx(done === "names" ? W.added : W.names, lang)}
        </button>
        <button type="button" onClick={() => toExam(false)} className={btn} data-testid="bio-z-blank">
          {done === "blank" ? <Check size={13} strokeWidth={2.6} /> : <FilePlus2 size={13} strokeWidth={2.4} />}
          {tx(done === "blank" ? W.added : W.blank, lang)}
        </button>
      </div>
    </div>
  );
}
