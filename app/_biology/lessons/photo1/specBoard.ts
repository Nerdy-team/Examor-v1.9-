// Photosynthesis, lesson 1 — the graph board of the spectra, drawn on a canvas (a texture in the scenes): wavelength
// 400–700 nm along the bottom over a strip of its colours, the absorbance up the left; the curves (each drawn so far),
// the absorbances measured, the wavelength read; and Engelmann's bacteria counted in each band of colour, as bars.

import * as THREE from "three";
import type { Tx } from "../../core/lesson";
import { tx } from "../../i18n";
import { absorbance, L_MAX, L_MIN, type Pigment, REGIONS, wavelengthHex } from "./spectra";
import type { Measure } from "./specState";
import { CAROTENE_COLOR, CHLA_COLOR, CHLB_COLOR } from "./chroma";

type Lang = "en" | "fr" | "ar";
/** each pigment's colour on the dark board */
export const CURVE_COLOR: Record<Pigment, string> = { solvent: "#8e8e93", extract: "#3ddc6e", chla: CHLA_COLOR, chlb: CHLB_COLOR, caro: CAROTENE_COLOR };
const W: Record<string, Tx> = {
  absorbance: { en: "Absorbance", fr: "Absorbance", ar: "الامتصاص" },
  bacteria: { en: "Bacteria", fr: "Bactéries", ar: "البكتيريا" },
};

export interface BoardData {
  curves: { pigment: Pigment; drawn: number; strong: boolean }[];
  points?: Measure[];
  marker?: number | null;
  bars?: { counts: number[]; shown: number };
}

/** a canvas and its texture, one per board */
export function makeBoard(w = 1024, h = 560) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { cv, tex };
}

export function drawBoard(cv: HTMLCanvasElement, d: BoardData, lang: Lang) {
  const g = cv.getContext("2d");
  if (!g) return;
  const w = cv.width;
  const h = cv.height;
  g.clearRect(0, 0, w, h);
  g.fillStyle = "rgba(10,16,28,0.92)";
  g.beginPath();
  g.roundRect(4, 4, w - 8, h - 8, 28);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.18)";
  g.lineWidth = 3;
  g.stroke();
  const L = 110;
  const R = w - (d.bars ? 110 : 50);
  const T = 50;
  const B = h - 110;
  const X = (l: number) => L + ((l - L_MIN) / (L_MAX - L_MIN)) * (R - L);
  const Y = (a: number) => B - a * (B - T) * 0.92;
  // the colours of the wavelengths, under the axis
  for (let l = L_MIN; l < L_MAX; l++) {
    g.fillStyle = wavelengthHex(l);
    g.fillRect(X(l), B + 8, X(l + 1) - X(l) + 1, 16);
  }
  g.font = "600 26px 'Segoe UI', system-ui, sans-serif";
  g.textAlign = "center";
  g.fillStyle = "#c7c7cc";
  for (let l = 400; l <= 700; l += 50) {
    g.fillText(String(l), X(l), B + 54);
    g.fillStyle = "rgba(255,255,255,0.08)";
    g.fillRect(X(l) - 1, T, 2, B - T);
    g.fillStyle = "#c7c7cc";
  }
  g.fillText("nm", R + 2, B + 88);
  // axes
  g.strokeStyle = "rgba(255,255,255,0.55)";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(L, T - 10);
  g.lineTo(L, B);
  g.lineTo(R + 10, B);
  if (d.bars) {
    g.moveTo(R, T - 10);
    g.lineTo(R, B);
  }
  g.stroke();
  g.save();
  g.translate(44, (T + B) / 2);
  g.rotate(-Math.PI / 2);
  g.direction = lang === "ar" ? "rtl" : "ltr";
  g.fillStyle = "#3ddc6e";
  g.font = "700 28px 'Segoe UI', system-ui, sans-serif";
  g.fillText(tx(W.absorbance, lang), 0, 0);
  g.restore();
  // Engelmann's counts: one bar per band of colour, in its colour
  if (d.bars && d.bars.shown > 0) {
    const max = Math.max(...d.bars.counts, 1);
    REGIONS.forEach((r, i) => {
      const v = (d.bars!.counts[i] / max) * d.bars!.shown;
      const x0 = X(r.from) + 6;
      const x1 = X(r.to) - 6;
      g.fillStyle = wavelengthHex((r.from + r.to) / 2);
      g.globalAlpha = 0.45;
      g.fillRect(x0, Y(v), x1 - x0, B - Y(v));
      g.globalAlpha = 1;
      g.fillStyle = "#ffffff";
      g.font = "700 24px 'Segoe UI', system-ui, sans-serif";
      if (d.bars!.shown > 0.6) g.fillText(String(Math.round(d.bars!.counts[i] * d.bars!.shown)), (x0 + x1) / 2, Y(v) - 10);
    });
    g.save();
    g.translate(w - 44, (T + B) / 2);
    g.rotate(Math.PI / 2);
    g.direction = lang === "ar" ? "rtl" : "ltr";
    g.fillStyle = "#e5e5ea";
    g.font = "700 28px 'Segoe UI', system-ui, sans-serif";
    g.fillText(tx(W.bacteria, lang), 0, 0);
    g.restore();
  }
  // the curves, each drawn from 400 nm as far as it has got
  for (const c of d.curves) {
    if (c.drawn <= 0) continue;
    const end = L_MIN + (L_MAX - L_MIN) * c.drawn;
    g.strokeStyle = CURVE_COLOR[c.pigment];
    g.globalAlpha = c.strong ? 1 : 0.75;
    g.lineWidth = c.strong ? 7 : 4;
    g.setLineDash(c.strong ? [] : [14, 10]);
    g.beginPath();
    for (let l = L_MIN; l <= end; l += 2) {
      const y = Y(absorbance(c.pigment, l));
      if (l === L_MIN) g.moveTo(X(l), y);
      else g.lineTo(X(l), y);
    }
    g.stroke();
    g.setLineDash([]);
    g.globalAlpha = 1;
  }
  // the wavelength read, and the points measured
  if (d.marker != null) {
    g.strokeStyle = "#ffffff";
    g.globalAlpha = 0.7;
    g.lineWidth = 3;
    g.setLineDash([8, 8]);
    g.beginPath();
    g.moveTo(X(d.marker), T);
    g.lineTo(X(d.marker), B);
    g.stroke();
    g.setLineDash([]);
    g.globalAlpha = 1;
  }
  for (const p of d.points ?? []) {
    g.fillStyle = CURVE_COLOR[p.pigment];
    g.strokeStyle = "#ffffff";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(X(p.lambda), Y(p.a), 11, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
}

/** a key for the board's drawing (drawn again only when it changes) */
export const boardKey = (d: BoardData, lang: string) =>
  `${lang}|${d.curves.map((c) => `${c.pigment}${c.drawn.toFixed(3)}${c.strong ? 1 : 0}`).join(",")}|${(d.points ?? []).map((p) => p.id).join(",")}|${d.marker ?? ""}|${d.bars ? `${d.bars.counts.join(",")}:${d.bars.shown.toFixed(3)}` : ""}`;
