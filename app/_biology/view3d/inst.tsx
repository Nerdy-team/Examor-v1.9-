"use client";
// Things that move every frame, drawn as instances: balls and sticks (molecules, strands of beads), letters on bases,
// short texts (5′, 3′), and labels that follow something moving.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clock } from "../core/clock";
import { Label } from "./Label";

export const BALL = new THREE.IcosahedronGeometry(1, 2);
export const STICK = new THREE.CylinderGeometry(1, 1, 1, 10, 1);
export const BOX = new THREE.BoxGeometry(1, 1, 1);

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const S = new THREE.Vector3();
const D = new THREE.Vector3();
const MID = new THREE.Vector3();
const Y = new THREE.Vector3(0, 1, 0);
const COL = new THREE.Color();

type P3 = THREE.Vector3 | readonly [number, number, number];
const at = (p: P3, out: THREE.Vector3) => (p instanceof THREE.Vector3 ? out.copy(p) : out.set(p[0], p[1], p[2]));
const A = new THREE.Vector3();
const B = new THREE.Vector3();

/** a pen writing instances into a mesh, frame after frame: put what is seen, then `done()` */
export class Pen {
  n = 0;
  constructor(public mesh: THREE.InstancedMesh | null) {}
  /** the mesh it writes to (from the mesh's ref) */
  attach(m: THREE.InstancedMesh | null) {
    this.mesh = m;
  }
  ball(p: P3, r: number, color?: string) {
    const m = this.mesh;
    if (!m || this.n >= m.instanceMatrix.count || r <= 1e-4) return;
    M.compose(at(p, A), Q.identity(), S.setScalar(r));
    m.setMatrixAt(this.n, M);
    if (color) m.setColorAt(this.n, COL.set(color));
    this.n++;
  }
  stick(a: P3, b: P3, r: number, color?: string) {
    const m = this.mesh;
    if (!m || this.n >= m.instanceMatrix.count || r <= 1e-4) return;
    at(a, A);
    at(b, B);
    D.subVectors(B, A);
    const len = D.length();
    if (len < 1e-4) return;
    Q.setFromUnitVectors(Y, D.multiplyScalar(1 / len));
    M.compose(MID.addVectors(A, B).multiplyScalar(0.5), Q, S.set(r, len, r));
    m.setMatrixAt(this.n, M);
    if (color) m.setColorAt(this.n, COL.set(color));
    this.n++;
  }
  /** a box of sizes w × h × d, turned by q (none: square to the axes) */
  box(p: P3, w: number, h: number, d: number, color?: THREE.ColorRepresentation, q?: THREE.Quaternion) {
    const m = this.mesh;
    if (!m || this.n >= m.instanceMatrix.count || w <= 1e-4 || h <= 1e-4 || d <= 1e-4) return;
    M.compose(at(p, A), q ?? Q.identity(), S.set(w, h, d));
    m.setMatrixAt(this.n, M);
    if (color) m.setColorAt(this.n, COL.set(color));
    this.n++;
  }
  done() {
    const m = this.mesh;
    if (!m) return;
    m.count = this.n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.boundingSphere = null;
    this.n = 0;
  }
}

/** an instanced mesh of balls or sticks with a colour per instance; `pen` is filled by the caller every frame */
export function Instances({
  kind,
  max,
  pen,
  roughness = 0.45,
  emissive = 0.12,
  opacity = 1,
  tinted = false,
}: {
  kind: "ball" | "stick" | "box";
  max: number;
  pen: Pen;
  roughness?: number;
  emissive?: number;
  opacity?: number;
  /** the glow in each instance's own colour (not white, which pales the colours) */
  tinted?: boolean;
}) {
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness,
      emissive: new THREE.Color(emissive, emissive, emissive),
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity >= 1,
    });
    // lit by scaling its colour when selected (see Pick's highlight)
    m.userData.instanced = true;
    if (tinted) {
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          ["#include <emissivemap_fragment>", "#ifdef USE_COLOR", "totalEmissiveRadiance *= vColor.rgb;", "#endif"].join("\n"),
        );
      };
      m.customProgramCacheKey = () => "tinted";
    }
    return m;
  }, [roughness, emissive, opacity, tinted]);
  return (
    <instancedMesh
      ref={(m) => {
        pen.attach(m);
        if (m && !m.instanceColor) {
          // every instance has its colour
          m.setColorAt(0, COL.set("#ffffff"));
          m.count = 0;
        }
      }}
      args={[kind === "ball" ? BALL : kind === "box" ? BOX : STICK, mat, max]}
      frustumCulled={false}
    />
  );
}

// ── texts on sprites ────────────────────────────────────────────────────────────────────────────────────────────────

const texts = new Map<string, THREE.SpriteMaterial>();

/** a sprite material with a short text (a base's letter, 5′…), white with a dark edge so it reads over anything */
export function textMaterial(text: string, color = "#ffffff", size = 64, stroke = true): THREE.SpriteMaterial {
  const key = `${text}|${color}|${size}|${stroke ? 1 : 0}`;
  const hit = texts.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  const g = cv.getContext("2d")!;
  const font = `700 ${size}px 'Segoe UI', -apple-system, system-ui, sans-serif`;
  g.font = font;
  const w = Math.ceil(g.measureText(text).width + size * 0.5);
  cv.width = Math.max(w, size);
  cv.height = Math.ceil(size * 1.3);
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  // a word with Arabic in it reads right to left (else a Latin word at its end lands on the wrong side)
  g.direction = /[؀-ۿ]/.test(text) ? "rtl" : "ltr";
  g.lineJoin = "round";
  g.lineWidth = size * 0.16;
  g.strokeStyle = "rgba(0,0,0,0.85)";
  if (stroke) g.strokeText(text, cv.width / 2, cv.height / 2);
  g.fillStyle = color;
  g.fillText(text, cv.width / 2, cv.height / 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  m.userData.aspect = cv.width / cv.height;
  // printed on something (no outline): pictures for exams keep it with the thing, not inked apart
  m.userData.printed = !stroke;
  texts.set(key, m);
  return m;
}

/** a pool of text sprites, written every frame: `put(text, p, height)`, then `done()` */
export class Texts {
  n = 0;
  sprites: (THREE.Sprite | null)[] = [];
  /** moved toward the camera a little so it sits in front of the thing it names */
  toward = new THREE.Vector3();
  /** `stroke`: a dark outline (off for words printed on something light) */
  put(text: string, p: P3, h: number, color = "#ffffff", lift = 0.6, stroke = true) {
    const s = this.sprites[this.n];
    if (!s) return;
    const m = textMaterial(text, color, 64, stroke);
    if (s.material !== m) s.material = m;
    at(p, s.position).addScaledVector(this.toward, lift);
    s.scale.set(h * (m.userData.aspect as number), h, 1);
    s.visible = true;
    this.n++;
  }
  done() {
    for (let i = this.n; i < this.sprites.length; i++) {
      const s = this.sprites[i];
      if (s) s.visible = false;
    }
    this.n = 0;
  }
}

export function TextPool({ max, pool }: { max: number; pool: Texts }) {
  const list = useMemo(() => Array.from({ length: max }, (_, i) => i), [max]);
  return (
    <group>
      {list.map((i) => (
        <sprite key={i} ref={(s) => void (pool.sprites[i] = s)} visible={false} renderOrder={5} />
      ))}
    </group>
  );
}

/** a label that follows something moving */
export function MovingLabel({ id, visible = true, unscaled = false, side, where }: { id: string; visible?: boolean; unscaled?: boolean; side?: "above" | "below" | "left" | "right"; where: (t: number, out: THREE.Vector3) => THREE.Vector3 }) {
  const ref = useRef<THREE.Group>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (ref.current) ref.current.position.copy(where(clock.get().t, v));
  });
  return (
    <group ref={ref}>
      <Label id={id} at={[0, 0, 0]} visible={visible} unscaled={unscaled} side={side} />
    </group>
  );
}
