"use client";
// Photosynthesis, style preview — one chloroplast cut open (its front half taken off): the envelope's two membranes
// seen as two lines at the cut, the stroma, grana (stacks of thylakoid discs) joined by stroma lamellae, starch grains,
// plastoglobules, the chloroplast's own DNA and its small ribosomes.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import * as THREE from "three";
import type { Vec3 } from "../../core/lesson";
import { tubeGeometry } from "../../view3d/geometry";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import {
  BALL_GEO,
  CPDNA_COLOR,
  DISC_GEO,
  GLOBULE_COLOR,
  Glow,
  INNER_COLOR,
  type Item,
  LAMELLA_COLOR,
  type LitFn,
  OUTER_COLOR,
  RIBO_COLOR,
  STARCH_COLOR,
  STROMA_COLOR,
  Still,
  THYLAKOID_COLOR,
  glassMaterial,
  seeded,
} from "./shared";

/** the chloroplast's half-sizes */
const R: Vec3 = [13, 5.4, 7.6];
/** the front half is taken off (z > 0) */
const CUT = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
const DISC_R = 1.3;
const DISC_H = 0.24;
const DISC_STEP = 0.36;

const inside = (p: Vec3, m = 0.86) => (p[0] / R[0]) ** 2 + (p[1] / R[1]) ** 2 + (p[2] / R[2]) ** 2 < m * m;
const BOX_GEO = new THREE.BoxGeometry(1, 1, 1);

interface Granum {
  c: Vec3;
  n: number;
}

function build() {
  const r = seeded(77);
  const grana: Granum[] = [];
  for (const z of [-4.3, -0.9])
    for (let x = -9.6; x <= 9.6; x += 3.2) {
      const c: Vec3 = [x + (z > -2 ? 1.6 : 0) + (r() - 0.5) * 0.6, (r() - 0.5) * 1.2, z + (r() - 0.5) * 0.6];
      const n = 6 + Math.floor(r() * 6);
      const top: Vec3 = [c[0] + Math.sign(c[0]) * DISC_R, c[1] + (n * DISC_STEP) / 2, c[2] - DISC_R];
      if (!inside(top, 0.9) || !inside([c[0] + Math.sign(c[0]) * DISC_R, c[1] - (n * DISC_STEP) / 2, c[2] - DISC_R], 0.9)) continue;
      grana.push({ c, n });
    }
  const discs: Item[] = [];
  for (const g of grana)
    for (let i = 0; i < g.n; i++) {
      const y = g.c[1] + (i - (g.n - 1) / 2) * DISC_STEP;
      discs.push({ p: [g.c[0], y, g.c[2]], s: [DISC_R, DISC_H, DISC_R], c: i % 2 ? THYLAKOID_COLOR : "#3fb047" });
    }
  // stroma lamellae: flat bridges from a disc of one granum to a disc of its neighbour
  const lamellae: Item[] = [];
  const link = (a: Granum, b: Granum) => {
    const ya = a.c[1] + (Math.floor(r() * a.n) - (a.n - 1) / 2) * DISC_STEP;
    const yb = b.c[1] + (Math.floor(r() * b.n) - (b.n - 1) / 2) * DISC_STEP;
    const A = new THREE.Vector3(a.c[0], ya, a.c[2]);
    const B = new THREE.Vector3(b.c[0], yb, b.c[2]);
    const d = B.clone().sub(A);
    const len = d.length() - DISC_R * 1.6;
    if (len <= 0.2) return;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
    const m = A.clone().add(B).multiplyScalar(0.5);
    lamellae.push({ p: [m.x, m.y, m.z], s: [len, 0.1, 0.75], q, c: LAMELLA_COLOR });
  };
  for (let i = 0; i < grana.length; i++)
    for (let j = i + 1; j < grana.length; j++) {
      const d = Math.hypot(grana[i].c[0] - grana[j].c[0], grana[i].c[2] - grana[j].c[2]);
      if (d < 4.6) {
        link(grana[i], grana[j]);
        if (r() < 0.5) link(grana[i], grana[j]);
      }
    }
  const nearGranum = (p: Vec3, m: number) => grana.some((g) => Math.hypot(p[0] - g.c[0], p[2] - g.c[2]) < DISC_R + m && Math.abs(p[1] - g.c[1]) < (g.n * DISC_STEP) / 2 + m);
  const starch: Item[] = [
    { p: [-6.4, -2.6, -3], s: [1.7, 0.9, 1.2], c: STARCH_COLOR },
    { p: [3.6, 2.7, -3.6], s: [1.5, 0.85, 1.1], c: STARCH_COLOR },
    { p: [9.6, -1.8, -2.4], s: [1.2, 0.8, 1.0], c: STARCH_COLOR },
  ];
  const globules: Item[] = [];
  while (globules.length < 16) {
    const p: Vec3 = [(r() - 0.5) * 22, (r() - 0.5) * 7, -r() * 6];
    if (inside(p, 0.84) && !nearGranum(p, 0.5)) globules.push({ p, s: [0.34, 0.34, 0.34], c: GLOBULE_COLOR });
  }
  const ribos: Item[] = [];
  while (ribos.length < 260) {
    const p: Vec3 = [(r() - 0.5) * 24, (r() - 0.5) * 9, -r() * 7 + 0.4];
    if (inside(p, 0.9) && !nearGranum(p, 0.2)) ribos.push({ p, s: [0.13, 0.13, 0.13], c: RIBO_COLOR });
  }
  return { grana, discs, lamellae, starch, globules, ribos };
}

const B = build();
/** where the grana are (their centres), and the chloroplast's half-sizes */
export const GRANA: Vec3[] = B.grana.map((g) => g.c);
export const CHLORO_R = R;
/** the granum the thylakoid is opened from: one of the front row, near the middle */
const FRONT = B.grana.filter((g) => g.c[2] > -2).sort((a, b) => Math.abs(a.c[0] - 1) - Math.abs(b.c[0] - 1))[0] ?? B.grana[0];
/** the front granum's discs (they spread apart to show the thylakoids), and all the others */
const isFront = (d: Item) => d.p[0] === FRONT.c[0] && d.p[2] === FRONT.c[2];
const FRONT_DISCS = B.discs.filter(isFront);
const OTHER_DISCS = B.discs.filter((d) => !isFront(d));
/** how far apart the front granum's discs go, at most (added to each step between two discs) */
const SPREAD = 0.55;
export const A_THYLAKOID: Vec3 = [FRONT.c[0], FRONT.c[1] + (FRONT.n * DISC_STEP) / 2 - DISC_STEP, FRONT.c[2] + DISC_R * 0.7];

/** the chloroplast's DNA: two small tangled loops */
function loop(c: Vec3, rad: number, seed: number): Vec3[] {
  const r = seeded(seed);
  return Array.from({ length: 19 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const w = 1 + (r() - 0.5) * 0.5;
    return [c[0] + Math.cos(a) * rad * w, c[1] + Math.sin(a * 2) * 0.35, c[2] + Math.sin(a) * rad * w] as Vec3;
  });
}
const DNA_AT: Vec3[] = [
  [-1.6, -3.0, -3.4],
  [7.2, 2.8, -1.8],
];

/**
 * a ring at the cut (a membrane, or the space between): a flat colour, and when lit (Pick's highlight writes uHi) it turns
 * toward a bright colour, so even the dark space between the membranes lights up
 */
function ringMaterial(color: string, bright: string) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const hi = { value: 0 };
  (m as unknown as { uniforms: Record<string, { value: number }> }).uniforms = { uHi: hi };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uHi = hi;
    shader.uniforms.uBright = { value: new THREE.Color(bright) };
    shader.fragmentShader =
      "uniform float uHi;\nuniform vec3 uBright;\n" +
      shader.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uBright, clamp(uHi, 0.0, 1.0) * 0.85);");
  };
  m.customProgramCacheKey = () => "photo-ring";
  return m;
}

/** the front half of the envelope, taken off as the chloroplast opens (changed every frame) */
let _front: THREE.MeshPhysicalMaterial | null = null;
const frontMaterial = () => (_front ??= glassMaterial({ color: OUTER_COLOR, opacity: 0.8, rim: 1 }));
const FRONT_GEO = new THREE.SphereGeometry(1, 64, 40, 0, Math.PI);

/** the front half: in place while the chloroplast is whole, lifted up and toward the eye as it opens, then gone */
function FrontHalf({ open }: { open: () => number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const m = ref.current;
    if (!m) return;
    const k = open();
    m.visible = k < 0.98;
    m.position.set(0, k * 10, k * 2);
    m.rotation.x = -k * 0.35;
    frontMaterial().opacity = 0.8 * (1 - k) ** 2;
  });
  return <mesh ref={ref} geometry={FRONT_GEO} scale={R} material={frontMaterial()} />;
}

/**
 * the chloroplast cut open; in a lesson: its parts lit in turn, its front half lifted off as much as `open` says (none
 * given: already off), the front granum's discs spread apart as much as `explode` says
 */
export function ChloroplastScene({ lit, open, explode }: { lit?: LitFn; open?: () => number; explode?: () => number } = {}) {
  const spread = useMemo(() => {
    const n = FRONT_DISCS.length;
    return (i: number, p: THREE.Vector3) => {
      p.y += (i - (n - 1) / 2) * SPREAD * (explode ? explode() : 0);
    };
  }, [explode]);
  const shell = useMemo(() => new THREE.SphereGeometry(1, 64, 40), []);
  const rings = useMemo(() => ({ outer: ringMaterial(OUTER_COLOR, "#fbffe0"), space: ringMaterial("#0d1f12", "#8fe8b0"), inner: ringMaterial(INNER_COLOR, "#eaffc8") }), []);
  // the parts inside are named once the front half is off
  const inside = useSyncExternalStore(clock.subscribe, () => !open || open() > 0.9, () => true);
  const envelope = useMemo(() => glassMaterial({ color: OUTER_COLOR, opacity: 0.4, rim: 1, clip: CUT }), []);
  const dna = useMemo(() => DNA_AT.map((c, i) => tubeGeometry(`photo-cpdna-${i}`, loop(c, 0.75, 5 + i), 0.07, 6, 6)), []);
  return (
    <group>
      {/* the envelope: two membranes, cut; the cut shows them as two lines with the space between */}
      <Pick id="outermembrane">
        <Glow id="outermembrane" lit={lit}>
          <mesh geometry={shell} scale={R} material={envelope} />
          {open && <FrontHalf open={open} />}
          <mesh scale={[R[0], R[1], 1]} material={rings.outer}>
            <ringGeometry args={[0.968, 1, 160]} />
          </mesh>
        </Glow>
      </Pick>
      <Pick id="intermembrane">
        <Glow id="intermembrane" lit={lit}>
          <mesh scale={[R[0], R[1], 1]} position={[0, 0, -0.01]} material={rings.space}>
            <ringGeometry args={[0.946, 0.968, 160]} />
          </mesh>
        </Glow>
      </Pick>
      <Pick id="innermembrane">
        <Glow id="innermembrane" lit={lit}>
          <mesh scale={[R[0], R[1], 1]} material={rings.inner}>
            <ringGeometry args={[0.926, 0.946, 160]} />
          </mesh>
        </Glow>
      </Pick>
      <Pick id="stroma">
        <Glow id="stroma" lit={lit}>
          <mesh geometry={shell} scale={[R[0] * 0.928, R[1] * 0.928, R[2] * 0.928]}>
            <meshStandardMaterial color={STROMA_COLOR} roughness={0.7} side={THREE.BackSide} clippingPlanes={CUT} emissive="#6f8f2a" emissiveIntensity={0.22} />
          </mesh>
        </Glow>
      </Pick>
      <Pick id="ribosome">
        <Glow id="ribosome" lit={lit}>
          <Still items={B.ribos} geo={BALL_GEO} emissive={0.6} glass={0.4} />
        </Glow>
      </Pick>
      <Pick id="thylakoid">
        <Glow id="thylakoid" lit={lit}>
          <Still items={OTHER_DISCS} geo={DISC_GEO} emissive={0.35} roughness={0.35} glass={0.55} />
        </Glow>
      </Pick>
      {/* the granum the thylakoids are shown from: lit as a granum, and with the thylakoids */}
      <Pick id="granum">
        <Glow id="granum" lit={lit}>
          <Glow id="thylakoid" lit={lit}>
            <Still items={FRONT_DISCS} geo={DISC_GEO} emissive={0.35} roughness={0.35} glass={0.55} move={explode ? spread : undefined} />
          </Glow>
        </Glow>
      </Pick>
      <Pick id="lamella">
        <Glow id="lamella" lit={lit}>
          <Still items={B.lamellae} geo={BOX_GEO} emissive={0.35} glass={0.3} />
        </Glow>
      </Pick>
      <Pick id="starch">
        <Glow id="starch" lit={lit}>
          <Still items={B.starch} geo={BALL_GEO} emissive={0.25} glass={0.5} />
        </Glow>
      </Pick>
      <Pick id="plastoglobule">
        <Glow id="plastoglobule" lit={lit}>
          <Still items={B.globules} geo={BALL_GEO} emissive={0.5} glass={0.5} />
        </Glow>
      </Pick>
      <Pick id="cpdna">
        <Glow id="cpdna" lit={lit}>
          {dna.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshStandardMaterial color={CPDNA_COLOR} emissive={CPDNA_COLOR} emissiveIntensity={0.5} />
            </mesh>
          ))}
        </Glow>
      </Pick>
      <Label id="outermembrane" at={[-R[0] * 0.55, R[1] * 0.86, 0.2]} side="above" />
      <Label id="innermembrane" visible={inside} at={[R[0] * 0.6, R[1] * 0.75, 0.2]} side="above" />
      <Label id="intermembrane" visible={inside} at={[-R[0] * 0.96, -1.2, 0.2]} side="left" />
      <Label id="granum" visible={inside} at={[FRONT.c[0] - DISC_R, FRONT.c[1], FRONT.c[2] + 0.6]} side="left" />
      <Label id="thylakoid" visible={inside} at={A_THYLAKOID} side="above" />
      <Label id="lamella" visible={inside} at={B.lamellae.length ? B.lamellae[Math.floor(B.lamellae.length / 2)].p : [0, 0, -2]} side="below" />
      <Label id="stroma" visible={inside} at={[-3.4, 3.4, -2.4]} side="above" />
      <Label id="starch" visible={inside} at={B.starch[0].p} side="below" />
      <Label id="plastoglobule" visible={inside} at={B.globules[0].p} side="right" />
      <Label id="cpdna" visible={inside} at={DNA_AT[0]} side="below" />
      <Label id="ribosome" visible={inside} at={B.ribos[0].p} side="right" />
    </group>
  );
}
