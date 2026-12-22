"use client";
// An element's name in the scene: a dark pill on a thin stem with a dot on the element. It keeps its size on screen, is
// drawn over everything, and selects its element when clicked. Hidden with the "Labels" switch.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { photoLabels, usePhotoTaking } from "../core/photo";
import * as THREE from "three";
import type { Vec3 } from "../core/lesson";
import { useView, view } from "../core/view";
import { tx, useLang } from "../i18n";
import { useLesson } from "./Pick";

let family = "";

/** the label font: the system's, then Inter, then Noto Sans Arabic for Arabic letters (the page's own fonts) */
function fontFamily(): string {
  if (family) return family;
  const root = document.querySelector(".bio") ?? document.body;
  const css = getComputedStyle(root);
  const inter = css.getPropertyValue("--font-inter").trim();
  const arabic = css.getPropertyValue("--font-arabic").trim();
  family = ["'Segoe UI'", "-apple-system", inter, arabic, "system-ui", "sans-serif"].filter(Boolean).join(", ");
  return family;
}

const cache = new Map<string, { tex: THREE.CanvasTexture; w: number; h: number }>();
const ARABIC = /[؀-ۿ]/;

type Side = "above" | "below" | "left" | "right";

function labelTexture(text: string, color: string, on: boolean, side: Side = "above", reach?: number) {
  const key = `${on ? 1 : 0}|${color}|${side}|${reach ?? ""}|${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const k = 3;
  const px = 12;
  const vertical = side === "above" || side === "below";
  const stem = reach ?? (vertical ? 12 : 22);
  const ph = 24;
  const font = `600 ${px}px ${fontFamily()}`;
  const cv = document.createElement("canvas");
  const g = cv.getContext("2d")!;
  g.font = font;
  const pw = Math.ceil(g.measureText(text).width + 26);
  // above / below: the pill over / under a vertical stem; left / right: the pill beside a level stem
  const w = vertical ? pw : pw + stem;
  const h = vertical ? ph + stem : ph;
  const x0 = side === "right" ? stem : 0;
  const y0 = side === "below" ? stem : 0;
  cv.width = w * k;
  cv.height = h * k;
  g.scale(k, k);
  // the pill
  g.fillStyle = on ? "rgba(10,132,255,0.95)" : "rgba(28,28,30,0.86)";
  g.strokeStyle = on ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.16)";
  g.lineWidth = 1;
  g.beginPath();
  g.roundRect(x0 + 0.5, y0 + 0.5, pw - 1, ph - 1, ph / 2);
  g.fill();
  g.stroke();
  // the element's colour, a dot in the pill
  g.fillStyle = color;
  g.beginPath();
  const rtl = ARABIC.test(text);
  g.arc(x0 + (rtl ? pw - 11 : 11), y0 + ph / 2, 3, 0, Math.PI * 2);
  g.fill();
  // the name
  g.fillStyle = "#f5f5f7";
  g.font = font;
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.direction = rtl ? "rtl" : "ltr";
  g.fillText(text, x0 + pw / 2 + (rtl ? -4 : 4), y0 + ph / 2 + 0.5);
  // the stem and the dot on the element
  g.strokeStyle = "rgba(255,255,255,0.55)";
  g.fillStyle = "#ffffff";
  g.beginPath();
  if (side === "above") {
    g.moveTo(w / 2, ph);
    g.lineTo(w / 2, h - 3);
    g.stroke();
    g.beginPath();
    g.arc(w / 2, h - 2.5, 2.2, 0, Math.PI * 2);
  } else if (side === "below") {
    g.moveTo(w / 2, 3);
    g.lineTo(w / 2, stem);
    g.stroke();
    g.beginPath();
    g.arc(w / 2, 2.5, 2.2, 0, Math.PI * 2);
  } else if (side === "right") {
    g.moveTo(3, ph / 2);
    g.lineTo(stem, ph / 2);
    g.stroke();
    g.beginPath();
    g.arc(2.5, ph / 2, 2.2, 0, Math.PI * 2);
  } else {
    g.moveTo(pw, ph / 2);
    g.lineTo(w - 3, ph / 2);
    g.stroke();
    g.beginPath();
    g.arc(w - 2.5, ph / 2, 2.2, 0, Math.PI * 2);
  }
  g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const out = { tex, w, h };
  cache.set(key, out);
  return out;
}

const WS = new THREE.Vector3();

/** unscaled: inside a scaled group, keep the usual size on screen (the group's scale undone); side: the pill above its
 * dot (the usual), or beside it on a level stem, for stacked parts named from the side; reach: the
 * stem's length (px); lit: as when it is clicked; onSelect: what a click does (else
 * it opens its element's window) */
export function Label({ id, at, visible = true, unscaled = false, side = "above", reach, lit = false, onSelect }: { id: string; at: Vec3; visible?: boolean; unscaled?: boolean; side?: Side; reach?: number; lit?: boolean; onSelect?: () => void }) {
  const lesson = useLesson();
  const lang = useLang();
  const shown = useView((s) => s.labels);
  const on = useView((s) => s.selected?.id === id) || lit;
  const el = lesson.elements[id];
  const H = useThree((s) => s.size.height);
  const fov = useThree((s) => (s.camera as THREE.PerspectiveCamera).fov);
  const tag = useMemo(() => (el ? labelTexture(tx(el.name, lang), el.color, on, side, reach) : null), [el, lang, on, side, reach]);
  const taking = usePhotoTaking();
  const place = useRef<THREE.Group>(null);
  const spr = useRef<THREE.Sprite>(null);
  const live = !!tag && shown && visible;
  // named on the pictures for exams (which draw the labels themselves)
  useEffect(() => {
    const g = place.current;
    if (!live || !g) return;
    const r = { id, obj: g, beside: reach && (side === "left" ? -reach : side === "right" ? reach : undefined) };
    photoLabels.add(r);
    return () => photoLabels.remove(r);
  }, [live, id, side, reach]);
  // a sprite whose size does not change with distance: its scale is a share of the screen's height
  const k = (2 * Math.tan(((fov / 2) * Math.PI) / 180)) / Math.max(H, 1);
  useFrame(() => {
    const g = place.current;
    const s = spr.current;
    if (!unscaled || !g || !s || !tag) return;
    g.getWorldScale(WS);
    s.scale.set((tag.w * k) / Math.max(WS.x, 1e-6), (tag.h * k) / Math.max(WS.y, 1e-6), 1);
  });
  if (!tag || !live) return null;
  return (
    <group ref={place} position={at}>
    <sprite
      ref={spr}
      visible={!taking}
      scale={[tag.w * k, tag.h * k, 1]}
      center={side === "above" ? [0.5, 0] : side === "below" ? [0.5, 1] : side === "right" ? [0, 0.5] : [1, 0.5]}
      renderOrder={20}
      onClick={(e) => {
        if (e.delta > 4 || view.get().moving) return;
        e.stopPropagation();
        if (onSelect) onSelect();
        else view.select(id, at);
      }}
    >
      <spriteMaterial map={tag.tex} sizeAttenuation={false} depthTest={false} depthWrite={false} transparent toneMapped={false} />
    </sprite>
    </group>
  );
}
