// Pictures painted on the 3D pieces, drawn on canvases here (no files to fetch, so it works offline): the graduations of a
// piece of glassware along its height, a bottle's paper label, an instrument's screen.

import * as THREE from "three";
import { specOf } from "../catalog/glass";
import { marksOf, markY } from "../core/vessel";
import { arcOf, sleeveRadius } from "./geometry";

const FONT = "600 {px}px Inter, -apple-system, 'Segoe UI', Arial, sans-serif";
const font = (px: number) => FONT.replace("{px}", String(px));

const gradCache = new Map<string, THREE.CanvasTexture | null>();

/** The graduations of a piece of glassware, on a strip as tall as the piece (v = y / h), for its front sleeve. Long marks
 *  carry their number. Null when it has none. */
export function graduationTexture(kind: string): THREE.CanvasTexture | null {
  if (gradCache.has(kind)) return gradCache.get(kind)!;
  const marks = marksOf(kind);
  if (!marks.length) {
    gradCache.set(kind, null);
    return null;
  }
  const s = specOf(kind);
  // the same scale across as up (px per mm), so the numbers are not stretched round the glass
  const pxPerMm = Math.min(16, 8192 / s.h);
  const H = Math.round(s.h * pxPerMm);
  const ys = marks.map((m) => markY(kind, m));
  const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
  const arcMm = sleeveRadius(kind, midY) * arcOf(kind);
  const W = Math.min(2048, Math.max(32, Math.round(arcMm * pxPerMm)));
  const k = W / arcMm; // px per mm across (= pxPerMm unless clamped)
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  g.clearRect(0, 0, W, H);
  g.fillStyle = "#ffffff";
  g.strokeStyle = "#ffffff";
  const fine = s.family === "burette" || s.family === "pipetteGrad";
  // a single line all round (volumetric flask, pipette): drawn across the whole strip
  const ring = s.family === "volumetric" || s.family === "pipetteVol";
  // sizes in mm, as printed on real glassware
  const textMm = fine ? 2.3 : 4;
  const lens = fine ? { text: 3.2, long: 2.2, short: 1.3 } : { text: 7, long: 7, short: 4 };
  g.font = font(textMm * pxPerMm);
  g.textBaseline = "middle";
  g.lineCap = "round";
  // (squeezed across when the strip had to be narrower than the scale wants)
  g.setTransform(k / pxPerMm, 0, 0, 1, 0, 0);
  const across = (mm: number) => mm * pxPerMm;
  const x0 = ring ? 0 : W / 2 / (k / pxPerMm) - across(fine ? 1.6 : 3.5);
  for (const m of marks) {
    const y = H - markY(kind, m) * pxPerMm;
    const len = ring ? W / (k / pxPerMm) : across(m.text ? lens.text : m.long ? lens.long : lens.short);
    g.lineWidth = Math.max(1.5, pxPerMm * (fine ? 0.16 : 0.3));
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(x0 + len, y);
    g.stroke();
    if (m.text && !ring) g.fillText(m.text, x0 + len + across(0.6), y);
  }
  // an Erlenmeyer flask has its capacity printed between its top mark and its shoulder, centred; the strip is laid out
  // for the marks' height, so the words are widened back where the cone is narrower
  if (s.family === "erlenmeyer" && s.capacity) {
    const shoulder = s.h - (s.shape?.neckH ?? 35);
    const top = Math.max(...ys);
    const yText = top + 0.45 * (shoulder - top);
    g.save();
    g.translate(W / 2 / (k / pxPerMm), H - yText * pxPerMm);
    g.scale(sleeveRadius(kind, midY) / sleeveRadius(kind, yText), 1);
    g.font = font(textMm * Math.min(1.35, s.w / 60) * pxPerMm);
    g.textAlign = "center";
    g.fillText(`${s.capacity} mL`, 0, 0);
    g.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  gradCache.set(kind, t);
  return t;
}

const labelCache = new Map<string, THREE.CanvasTexture>();

/** A bottle's paper label: its lines (the formula big, then its concentration), in a frame. */
export function labelTexture(lines: string[], accent = "#0a84ff"): THREE.CanvasTexture {
  const key = `${accent}|${lines.join("\n")}`;
  const hit = labelCache.get(key);
  if (hit) return hit;
  const W = 512;
  const H = 320;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#fbfaf6";
  g.fillRect(0, 0, W, H);
  g.fillStyle = accent;
  g.fillRect(0, 0, W, 34);
  g.fillStyle = "#1d1d1f";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const [first, ...rest] = lines;
  let px = 96;
  g.font = font(px);
  while (px > 30 && g.measureText(first ?? "").width > W * 0.86) g.font = font((px -= 4));
  g.fillText(first ?? "", W / 2, rest.length ? 140 : 175);
  g.fillStyle = "#4a4a50";
  rest.forEach((l, i) => {
    let p = 44;
    g.font = font(p);
    while (p > 18 && g.measureText(l).width > W * 0.88) g.font = font((p -= 2));
    g.fillText(l, W / 2, 232 + i * 52);
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  labelCache.set(key, t);
  return t;
}

const screenCache = new Map<string, THREE.CanvasTexture>();

/** An instrument's screen with its reading (one line per channel), right-aligned like a display (a logger's lines: from the
 *  left); a long reading is drawn smaller so it fits. Dim when the instrument is off. The last few are kept. */
export function screenTexture(lines: string[], align: "right" | "left" = "right", off = false): THREE.CanvasTexture {
  const key = `${align}|${off ? 1 : 0}|${lines.join("|")}`;
  const hit = screenCache.get(key);
  if (hit) return hit;
  const W = 512;
  const H = 256;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  g.fillStyle = off ? "#1a1d1c" : "#1c2a24";
  g.fillRect(0, 0, W, H);
  g.fillStyle = off ? "#4a564f" : "#b9f5cf";
  g.textBaseline = "middle";
  g.textAlign = align;
  const n = Math.max(1, lines.length);
  let px = n === 1 ? 92 : n === 2 ? 70 : n === 3 ? 56 : 46;
  const face = (v: number) => `600 ${v}px ui-monospace, 'SF Mono', Consolas, monospace`;
  g.font = face(px);
  const widest = Math.max(...lines.map((l) => g.measureText(l).width), 1);
  if (widest > W - 56) g.font = face((px = Math.floor((px * (W - 56)) / widest)));
  lines.forEach((l, i) => g.fillText(l, align === "right" ? W - 28 : 28, (H * (i + 0.5)) / n));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  screenCache.set(key, t);
  // (readings change all the time: the oldest pictures go)
  if (screenCache.size > 64) {
    const [old, tex] = screenCache.entries().next().value!;
    screenCache.delete(old);
    tex.dispose();
  }
  return t;
}

const tagCache = new Map<string, { tex: THREE.CanvasTexture; w: number; h: number }>();

/** A piece's name on a pill (light or dark), and its size in px at 1x. */
export function tagTexture(text: string, dark: boolean, rtl: boolean, paper = false): { tex: THREE.CanvasTexture; w: number; h: number } {
  const key = `${dark ? 1 : 0}|${rtl ? 1 : 0}|${paper ? 1 : 0}|${text}`;
  const hit = tagCache.get(key);
  if (hit) return hit;
  const k = 3;
  const px = 11.5;
  const cv = document.createElement("canvas");
  const g = cv.getContext("2d")!;
  g.font = font(px * k);
  const w = Math.ceil(g.measureText(text).width / k + 18);
  const h = 22;
  cv.width = w * k;
  cv.height = h * k;
  g.scale(k, k);
  g.font = font(px);
  g.fillStyle = paper ? "rgba(233,226,212,0.96)" : dark ? "rgba(44,46,52,0.94)" : "rgba(255,255,255,0.95)";
  g.strokeStyle = paper ? "rgba(70,60,45,0.25)" : dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)";
  g.lineWidth = 1;
  g.beginPath();
  g.roundRect(0.5, 0.5, w - 1, h - 1, h / 2);
  g.fill();
  g.stroke();
  g.fillStyle = paper ? "#2a2724" : dark ? "#f2f2f7" : "#1d1d1f";
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.direction = rtl ? "rtl" : "ltr";
  g.fillText(text, w / 2, h / 2 + 0.5);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const out = { tex, w, h };
  tagCache.set(key, out);
  return out;
}

const printCache = new Map<string, THREE.CanvasTexture>();

/** Words printed on a piece (a meter's unit, a terminal's name, a knob's scale): dark or light letters on nothing, w × h px
 *  for every 1 × 1 of the decal it goes on (so it keeps its shape). */
export function printTexture(text: string, light = false, w = 256, h = 64): THREE.CanvasTexture {
  const key = `${light ? 1 : 0}|${w}x${h}|${text}`;
  const hit = printCache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d")!;
  g.fillStyle = light ? "#f2f2f7" : "#2c2c30";
  g.textAlign = "center";
  g.textBaseline = "middle";
  let px = Math.round(h * 0.7);
  g.font = font(px);
  while (px > 8 && g.measureText(text).width > w * 0.94) g.font = font((px -= 2));
  g.fillText(text, w / 2, h / 2 + 1);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  printCache.set(key, t);
  return t;
}

let meshTex: THREE.CanvasTexture | null = null;

/** A wire gauze's mesh, repeated */
export function wireMeshTexture(): THREE.CanvasTexture {
  if (meshTex) return meshTex;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#9aa0a8";
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "#5d636b";
  g.lineWidth = 3;
  for (let k = 0; k <= 64; k += 16) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k, 64);
    g.moveTo(0, k);
    g.lineTo(64, k);
    g.stroke();
  }
  meshTex = new THREE.CanvasTexture(cv);
  meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping;
  meshTex.repeat.set(10, 10);
  meshTex.colorSpace = THREE.SRGBColorSpace;
  meshTex.anisotropy = 8;
  return meshTex;
}

const scaleCache = new Map<string, THREE.CanvasTexture>();

/** A straight scale printed along a piece (the gas syringe's mL, the thermometer's °C): from `from` to `to`, a long mark
 *  with its number every `big`, a short one every `small`; drawn left to right, `lengthMm` long, `heightMm` high. */
export function scaleTexture(from: number, to: number, big: number, small: number, lengthMm: number, heightMm: number): THREE.CanvasTexture {
  const key = [from, to, big, small, lengthMm, heightMm].join("|");
  const hit = scaleCache.get(key);
  if (hit) return hit;
  const k = 12; // px per mm
  const W = Math.round(lengthMm * k);
  const H = Math.round(heightMm * k);
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  g.strokeStyle = g.fillStyle = "#26292e";
  g.lineWidth = 2;
  g.textAlign = "center";
  g.textBaseline = "top";
  g.font = font(Math.round(H * 0.42));
  const n = Math.round((to - from) / small);
  for (let i = 0; i <= n; i++) {
    const v = from + i * small;
    const x = 6 + ((W - 12) * i) / n;
    const long = Math.abs(v / big - Math.round(v / big)) < 1e-6;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, long ? H * 0.45 : H * 0.25);
    g.stroke();
    if (long) g.fillText(String(Math.round(v)), x, H * 0.5);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  scaleCache.set(key, t);
  return t;
}

let backdrop: THREE.CanvasTexture | null = null;

/** The studio's wall (the photo's): warm grey, lighter a little above the middle, darker toward the edges, with a faint grain
 *  like a painted wall. Drawn once. */
export function backdropTexture(): THREE.CanvasTexture {
  if (backdrop) return backdrop;
  const W = 1024;
  const H = 640;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  const grad = g.createRadialGradient(W * 0.5, H * 0.38, 40, W * 0.5, H * 0.5, W * 0.62);
  grad.addColorStop(0, "#8a847b");
  grad.addColorStop(0.55, "#67625b");
  grad.addColorStop(1, "#34312d");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // (a faint grain: the same every time)
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 9000; k++) {
    const a = 0.025 + rnd() * 0.035;
    g.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    g.fillRect(rnd() * W, rnd() * H, 1.5, 1.5);
  }
  backdrop = new THREE.CanvasTexture(cv);
  backdrop.colorSpace = THREE.SRGBColorSpace;
  return backdrop;
}
