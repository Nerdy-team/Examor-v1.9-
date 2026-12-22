// Pictures of the 3D view for exams. The view registers its canvas and camera, every label shown registers its element
// and the point it names; a capture hides the on-screen labels, takes the canvas, turns the glowing picture on black into
// a textbook picture on white (black → white, glows → clean colours, dark outlines where things end), draws the labels
// itself (with names, with numbers and a key, or none), and crops round what is shown. Words written in the scene (letters
// of bases, names of amino acids, titles) are drawn apart and laid on top as ink: through the filter they would come out
// hollow and blurred.

import { useSyncExternalStore } from "react";
import * as THREE from "three";

const reg: { canvas: HTMLCanvasElement | null; camera: THREE.Camera | null; gl: THREE.WebGLRenderer | null; scene: THREE.Scene | null } = {
  canvas: null,
  camera: null,
  gl: null,
  scene: null,
};

/** a level that draws itself: its canvas, and its picture on white (no filter: it knows how to look on paper) */
let own: { canvas: HTMLCanvasElement; paper: () => void } | null = null;

export const photoView = {
  own(o: typeof own) {
    own = o;
  },
  register(canvas: HTMLCanvasElement, camera: THREE.Camera, gl?: THREE.WebGLRenderer, scene?: THREE.Scene) {
    reg.canvas = canvas;
    reg.camera = camera;
    reg.gl = gl ?? null;
    reg.scene = scene ?? null;
  },
  unregister(canvas: HTMLCanvasElement) {
    if (reg.canvas === canvas) {
      reg.canvas = null;
      reg.camera = null;
      reg.gl = null;
      reg.scene = null;
    }
  },
};

/** the words written in the scene: sprites of text (textMaterial marks its materials with their aspect) */
function wordsIn(scene: THREE.Scene): THREE.Sprite[] {
  const out: THREE.Sprite[] = [];
  scene.traverse((o) => {
    const s = o as THREE.Sprite;
    if (s.isSprite && s.visible && (s.material as THREE.SpriteMaterial)?.userData?.aspect !== undefined && !(s.material as THREE.SpriteMaterial).userData.printed && seen(s)) out.push(s);
  });
  return out;
}

/** words as ink on paper: white and grey letters dark, their dark edge a white halo, coloured words kept, darker */
export function ink(src: ImageData): ImageData {
  const d = src.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const mx = Math.max(d[i], d[i + 1], d[i + 2]);
    const mn = Math.min(d[i], d[i + 1], d[i + 2]);
    const sat = mx > 0 ? (mx - mn) / mx : 0;
    if (sat < 0.3) {
      const v = 255 * (1 - (mx / 255) * 0.93);
      d[i] = d[i + 1] = d[i + 2] = v;
    } else {
      d[i] *= 0.72;
      d[i + 1] *= 0.72;
      d[i + 2] *= 0.72;
    }
  }
  return src;
}

const WORDS_LAYER = 31;

export interface LabelReg {
  /** the element named */
  id: string;
  /** the label's sprite: its place is the point named */
  obj: THREE.Object3D;
  /** its name stands beside it, this far (px on screen; to the left if negative), not above it */
  beside?: number;
}
const labels = new Set<LabelReg>();
export const photoLabels = {
  add: (l: LabelReg) => void labels.add(l),
  remove: (l: LabelReg) => void labels.delete(l),
};

// ── while a picture is taken, the labels on screen are hidden ──
let taking = false;
const listeners = new Set<() => void>();
const setTaking = (v: boolean) => {
  taking = v;
  listeners.forEach((f) => f());
};
export const usePhotoTaking = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => void listeners.delete(f);
    },
    () => taking,
    () => false,
  );

const frames = (n: number) =>
  new Promise<void>((resolve) => {
    const step = (k: number) => (k ? requestAnimationFrame(() => step(k - 1)) : resolve());
    step(n);
  });

export type LabelMode = "names" | "numbers" | "none";

export interface Picture {
  url: string;
  w: number;
  h: number;
  /** numbers mode: the names in the order of their numbers */
  key: string[];
}

const seen = (o: THREE.Object3D) => {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
};

/**
 * The glowing picture on black as a textbook picture on white: how bright a pixel is says how much of its colour is
 * laid on the white (black stays white), the colour itself kept clean and a little darker so it prints; where the
 * brightness changes sharply (the edge of a part), a dark outline of that colour.
 */
export function textbook(src: ImageData): ImageData {
  const { width: W, height: H, data } = src;
  const out = new ImageData(W, H);
  const o = out.data;
  const a = new Float32Array(W * H);
  for (let i = 0, p = 0; p < W * H; p++, i += 4) a[p] = Math.max(data[i], data[i + 1], data[i + 2]) / 255;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      const i = p * 4;
      const k = a[p];
      // the edge: how much the brightness changes around (a Sobel's size)
      let edge = 0;
      if (x > 0 && y > 0 && x < W - 1 && y < H - 1) {
        const gx = a[p - W + 1] + 2 * a[p + 1] + a[p + W + 1] - a[p - W - 1] - 2 * a[p - 1] - a[p + W - 1];
        const gy = a[p + W - 1] + 2 * a[p + W] + a[p + W + 1] - a[p - W - 1] - 2 * a[p - W] - a[p - W + 1];
        edge = Math.min(1, Math.hypot(gx, gy) * 1.6);
      }
      const m = Math.max(k, 1e-6);
      for (let c = 0; c < 3; c++) {
        const chroma = data[i + c] / 255 / m;
        const fill = 255 * (1 - k) + 255 * chroma * 0.8 * k;
        const line = 255 * chroma * 0.32;
        o[i + c] = fill + (line - fill) * edge * 0.75;
      }
      o[i + 3] = 255;
    }
  return out;
}

/** the view as it is shown, on white, with its labels drawn the chosen way */
export async function capture(mode: LabelMode, nameOf: (id: string) => string, rtl: boolean): Promise<Picture | null> {
  if (!reg.canvas || !reg.camera) return null;
  setTaking(true);
  try {
    await frames(3);
    const src = own?.canvas ?? reg.canvas;
    const W = src.width;
    const H = src.height;
    const k = W / Math.max(1, src.clientWidth);
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.fillStyle = "#000000";
    g.fillRect(0, 0, W, H);
    // the scene without its words, through the filter; then the words alone, as ink, on top
    const { gl, scene } = own ? { gl: null, scene: null } : reg;
    const words = gl && scene ? wordsIn(scene) : [];
    if (gl && scene && words.length) {
      for (const w of words) w.visible = false;
      gl.render(scene, reg.camera);
    }
    own?.paper();
    g.drawImage(src, 0, 0);
    if (!own) g.putImageData(textbook(g.getImageData(0, 0, W, H)), 0, 0);
    if (gl && scene && words.length) {
      const cam = reg.camera;
      const mask = cam.layers.mask;
      const bg = scene.background;
      const clear = gl.getClearColor(new THREE.Color());
      const alpha = gl.getClearAlpha();
      for (const w of words) {
        w.visible = true;
        w.layers.enable(WORDS_LAYER);
      }
      cam.layers.set(WORDS_LAYER);
      scene.background = null;
      gl.setClearColor(0x000000, 0);
      try {
        gl.render(scene, cam);
        const wc = document.createElement("canvas");
        wc.width = W;
        wc.height = H;
        const wg = wc.getContext("2d", { willReadFrequently: true })!;
        wg.drawImage(src, 0, 0);
        wg.putImageData(ink(wg.getImageData(0, 0, W, H)), 0, 0);
        g.drawImage(wc, 0, 0);
      } finally {
        cam.layers.mask = mask;
        for (const w of words) w.layers.disable(WORDS_LAYER);
        scene.background = bg;
        gl.setClearColor(clear, alpha);
        gl.render(scene, cam);
      }
    }

    // what is shown: the parts not white
    const data = g.getImageData(0, 0, W, H).data;
    let x0 = W;
    let y0 = H;
    let x1 = 0;
    let y1 = 0;
    for (let y = 0; y < H; y += 2)
      for (let x = 0; x < W; x += 2) {
        const i = (y * W + x) * 4;
        if (255 - data[i] > 18 || 255 - data[i + 1] > 18 || 255 - data[i + 2] > 18) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }

    // the labels: one per element (the first registered), at its point; the tag above it
    const cam = reg.camera;
    const done = new Set<string>();
    const shown =
      mode === "none"
        ? []
        : [...labels]
            .filter((l) => seen(l.obj) && !done.has(l.id) && (done.add(l.id), true))
            .map((l) => {
              const v = l.obj.getWorldPosition(new THREE.Vector3()).project(cam);
              const a = { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H };
              return { text: nameOf(l.id), a, b: l.beside ? { x: a.x + l.beside * k, y: a.y } : { x: a.x, y: a.y - 30 * k }, beside: l.beside ?? 0, behind: v.z > 1 };
            })
            .filter((l) => !l.behind && l.a.x >= 0 && l.a.x <= W && l.a.y >= 0 && l.a.y <= H)
            .sort((p, q) => p.b.y - q.b.y || p.b.x - q.b.x);
    const key = shown.map((l) => l.text);
    const font = `600 ${Math.round(13 * k)}px "Segoe UI", -apple-system, system-ui, sans-serif`;
    g.font = font;
    const tags = shown.map((l, n) => {
      const text = mode === "numbers" ? String(n + 1) : l.text;
      const tw = g.measureText(text).width;
      const w = mode === "numbers" ? Math.max(22 * k, tw + 12 * k) : tw + 20 * k;
      const h = 22 * k;
      return { ...l, text, w, h, x: l.beside ? (l.beside < 0 ? l.b.x - w : l.b.x) : l.b.x - w / 2, y: l.b.y - h / 2 };
    });
    for (const t of tags) {
      x0 = Math.min(x0, t.x);
      x1 = Math.max(x1, t.x + t.w);
      y0 = Math.min(y0, t.y);
      y1 = Math.max(y1, t.y + t.h);
    }
    if (x1 <= x0 || y1 <= y0) return null;
    for (const t of tags) {
      g.strokeStyle = "#6e6e73";
      g.lineWidth = 1.4 * k;
      g.beginPath();
      g.moveTo(t.a.x, t.a.y);
      g.lineTo(t.b.x, t.beside ? t.b.y : t.b.y + t.h / 2);
      g.stroke();
      g.fillStyle = "#1d1d1f";
      g.beginPath();
      g.arc(t.a.x, t.a.y, 3 * k, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffffff";
      g.strokeStyle = "#1d1d1f";
      g.lineWidth = 1.2 * k;
      g.beginPath();
      g.roundRect(t.x, t.y, t.w, t.h, t.h / 2);
      g.fill();
      g.stroke();
      g.fillStyle = "#1d1d1f";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.direction = rtl ? "rtl" : "ltr";
      g.fillText(t.text, t.x + t.w / 2, t.y + t.h / 2 + 0.5 * k);
    }

    // cropped round what is shown, with a margin; with numbers, the key under it
    const m = 24 * k;
    const cx0 = Math.max(0, Math.floor(x0 - m));
    const cy0 = Math.max(0, Math.floor(y0 - m));
    const cw = Math.min(W, Math.ceil(x1 + m)) - cx0;
    const ch = Math.min(H, Math.ceil(y1 + m)) - cy0;
    const keyLines = mode === "numbers" ? key.map((name, n) => `${n + 1}. ${name}`) : [];
    const cols = keyLines.length > 6 ? 2 : 1;
    const lineH = 20 * k;
    const keyH = keyLines.length ? Math.ceil(keyLines.length / cols) * lineH + 16 * k : 0;
    const out = document.createElement("canvas");
    out.width = cw;
    out.height = ch + keyH;
    const o = out.getContext("2d")!;
    o.fillStyle = "#ffffff";
    o.fillRect(0, 0, out.width, out.height);
    o.drawImage(c, cx0, cy0, cw, ch, 0, 0, cw, ch);
    if (keyLines.length) {
      o.font = `500 ${Math.round(13 * k)}px "Segoe UI", -apple-system, system-ui, sans-serif`;
      o.fillStyle = "#1d1d1f";
      o.textBaseline = "middle";
      o.direction = rtl ? "rtl" : "ltr";
      o.textAlign = rtl ? "right" : "left";
      const colW = cw / cols;
      keyLines.forEach((line, n) => {
        const col = Math.floor(n / Math.ceil(keyLines.length / cols));
        const row = n % Math.ceil(keyLines.length / cols);
        const x = rtl ? cw - 16 * k - col * colW : 16 * k + col * colW;
        o.fillText(line, x, ch + 8 * k + row * lineH + lineH / 2);
      });
    }
    return { url: out.toDataURL("image/png"), w: out.width, h: out.height, key };
  } finally {
    setTaking(false);
  }
}
