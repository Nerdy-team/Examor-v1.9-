"use client";
// Photosynthesis, style preview — the colours of every part, and the pieces the scenes share: still instances filled
// once (cells, chloroplasts, thylakoid discs, protein beads), and proteins as space-filling clusters of small beads.

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useLayoutEffect, useMemo, useRef } from "react";
import { clock } from "../../core/clock";
import { Lit } from "../../view3d/Pick";
import * as THREE from "three";
import type { Vec3 } from "../../core/lesson";
import { rng } from "../../core/math";

// ── the leaf ──
export const CUTICLE_COLOR = "#e4ff9a";
export const EPIDERMIS_COLOR = "#d6f2ff";
export const PALISADE_COLOR = "#c8f5d0";
export const SPONGY_COLOR = "#d4f5c4";
export const GUARD_COLOR = "#5fd36a";
export const XYLEM_COLOR = "#e0864a";
export const PHLOEM_COLOR = "#ffd27a";
export const SHEATH_COLOR = "#b8e0a0";
export const AIR_COLOR = "#7fd0ff";
export const LIGHT_COLOR = "#fff3a0";
export const CO2_COLOR = "#aeb4bb";
export const O2_COLOR = "#ff6a5a";

// ── the chloroplast ──
export const CHLORO_COLOR = "#8cc63f";
/** a chloroplast in a cell: its pale olive edge and its dark green inside (the grana seen through) */
export const CHLORO_SHELL = "#b5dc5c";
export const CHLORO_CORE = "#2f9a35";
export const NUCLEUS_COLOR = "#a66cff";
export const MITO_COLOR = "#ff8a3d";
export const VACUOLE_COLOR = "#a8dcff";
export const OUTER_COLOR = "#cdea7a";
export const INNER_COLOR = "#8cc63f";
export const STROMA_COLOR = "#b7d86a";
export const THYLAKOID_COLOR = "#2e9a35";
export const LAMELLA_COLOR = "#4fb848";
export const STARCH_COLOR = "#f4f1e4";
export const GLOBULE_COLOR = "#ffd84a";
export const CPDNA_COLOR = "#ff6fa8";
export const RIBO_COLOR = "#e6f3ff";

// ── the thylakoid membrane ──
export const LIPID_COLOR = "#f0dfb0";
export const PSII_COLOR = "#30d158";
export const LHC_COLOR = "#b4f06a";
export const OEC_COLOR = "#64d2ff";
export const PQ_COLOR = "#ffd60a";
export const B6F_COLOR = "#ff9f0a";
export const PC_COLOR = "#0a84ff";
export const PSI_COLOR = "#00c7be";
export const FD_COLOR = "#ff375f";
export const FNR_COLOR = "#bf5af2";
export const CF0_COLOR = "#d4a017";
export const CF1A_COLOR = "#ffcc66";
export const CF1B_COLOR = "#ff8c42";
export const ELECTRON_COLOR = "#fff36a";
export const PROTON_COLOR = "#ff6b3d";
export const WATER_COLOR = "#4aa8ff";
export const NADPH_COLOR = "#ff9ff3";
export const ATP_COLOR = "#ffe14d";

// ── the Calvin cycle (carbon beads) ──
export const CARBON_COLOR = "#c7ccd1";
export const PHOSPHATE_COLOR = "#ffcf40";
export const OXYGEN_COLOR = "#ff5a4a";
export const RUBISCO_COLOR = "#58c7ff";

/** one still instance: where, its sizes (an ellipsoid or a box of these half-sizes), its turn, its colour */
export interface Item {
  p: Vec3;
  s: Vec3;
  q?: THREE.Quaternion;
  c: string;
}

const M = new THREE.Matrix4();
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const Q0 = new THREE.Quaternion();
const COL = new THREE.Color();

/**
 * Glass (the look of the reference cell): a bright edge where the surface turns away from the eye, more opaque there too,
 * in the instance's own colour mixed with white; the middle stays see-through. `rim` 0 is no glass. Also glows in each
 * instance's own colour.
 */
function glassify(m: THREE.MeshStandardMaterial, rim: number, tinted: boolean) {
  // lit (selected, pointed at, or lit by the lesson): Pick's highlight writes uHi, which brightens the glow and the edge
  // (scaling the colour, as for other instances, would not show on glass)
  const hi = { value: 0 };
  (m as unknown as { uniforms: Record<string, { value: number }> }).uniforms = { uHi: hi };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = { value: rim };
    shader.uniforms.uHi = hi;
    const col = tinted ? "vColor.rgb" : "diffuseColor.rgb";
    shader.fragmentShader =
      "uniform float uRim;\nuniform float uHi;\n" +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        [
          "#include <emissivemap_fragment>",
          tinted ? "#ifdef USE_COLOR\ntotalEmissiveRadiance *= vColor.rgb;\n#endif" : "",
          "float fres = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6);",
          `totalEmissiveRadiance = totalEmissiveRadiance * (1.0 + 1.6 * uHi) + ${col} * uHi * 0.35;`,
          `totalEmissiveRadiance += mix(${col}, vec3(1.0), 0.6) * fres * max(uRim, 0.35 * uHi) * (1.0 + 1.4 * uHi);`,
          "diffuseColor.a = clamp(diffuseColor.a + fres * uRim * 0.55 + uHi * 0.1, 0.0, 1.0);",
        ].join("\n"),
      );
  };
  m.customProgramCacheKey = () => `glass-${tinted}-${rim > 0}`;
}

/** a glass material for one mesh (an envelope, a vacuole, a pot's glaze…) */
export function glassMaterial({ color, opacity = 0.15, rim = 0.9, side = THREE.FrontSide, clip }: { color: string; opacity?: number; rim?: number; side?: THREE.Side; clip?: THREE.Plane[] }) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.15, transparent: true, opacity, depthWrite: false, side, emissive: color, emissiveIntensity: 0.06 });
  if (clip) m.clippingPlanes = clip;
  glassify(m, rim, false);
  return m;
}

/** many still things of one shape, filled once (a ball of radius 1, a cylinder of radius 1 and height 1, a capsule…) */
export function Still({
  items,
  geo,
  roughness = 0.45,
  emissive = 0.15,
  opacity = 1,
  physical = false,
  glass = 0,
  move,
}: {
  items: Item[];
  geo: THREE.BufferGeometry;
  roughness?: number;
  emissive?: number;
  opacity?: number;
  /** glossy (a clear coat) */
  physical?: boolean;
  /** a glass edge of this strength (0: none) */
  glass?: number;
  /** moved every frame: instance i's place, given its still place in `p`, changed in place */
  move?: (i: number, p: THREE.Vector3) => void;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => {
    const o = { color: "#ffffff", roughness, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 };
    const m = physical || glass ? new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 1, clearcoatRoughness: 0.2 }) : new THREE.MeshStandardMaterial(o);
    m.emissive = new THREE.Color(emissive, emissive, emissive);
    glassify(m, glass, true);
    m.userData.instanced = true;
    return m;
  }, [roughness, emissive, opacity, physical, glass]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    items.forEach((it, i) => {
      M.compose(P.set(...it.p), it.q ?? Q0, S.set(...it.s));
      m.setMatrixAt(i, M);
      m.setColorAt(i, COL.set(it.c));
    });
    m.count = items.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  useFrame(() => {
    const m = ref.current;
    if (!move || !m) return;
    items.forEach((it, i) => {
      P.set(...it.p);
      move(i, P);
      M.compose(P, it.q ?? Q0, S.set(...it.s));
      m.setMatrixAt(i, M);
    });
    m.instanceMatrix.needsUpdate = true;
    m.boundingSphere = null;
  });
  return <instancedMesh ref={ref} args={[geo, mat, Math.max(1, items.length)]} />;
}

export const BALL_GEO = new THREE.IcosahedronGeometry(1, 2);
export const DISC_GEO = new THREE.CylinderGeometry(1, 1, 1, 40, 1);

/** a region of a protein: an ellipsoid (centre, half-sizes) and its colour */
export interface Lobe {
  c: Vec3;
  r: Vec3;
  color: string;
}

/** a protein as a space-filling cluster: its lobes filled with small beads, a little uneven, lit a little by depth */
export function cluster(lobes: Lobe[], seed: number, bead = 1.05): Item[] {
  const r = rng(seed);
  const out: Item[] = [];
  const step = bead * 1.25;
  for (const L of lobes) {
    const base = new THREE.Color(L.color);
    for (let x = -L.r[0]; x <= L.r[0]; x += step)
      for (let y = -L.r[1]; y <= L.r[1]; y += step)
        for (let z = -L.r[2]; z <= L.r[2]; z += step) {
          const jx = x + (r() - 0.5) * step * 0.6;
          const jy = y + (r() - 0.5) * step * 0.6;
          const jz = z + (r() - 0.5) * step * 0.6;
          const d = (jx / L.r[0]) ** 2 + (jy / L.r[1]) ** 2 + (jz / L.r[2]) ** 2;
          if (d > 1) continue;
          // the inside is never seen: keep the beads near the surface only
          if (d < 0.45) continue;
          const rad = bead * (0.85 + r() * 0.45);
          const col = base.clone().offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.12);
          out.push({ p: [L.c[0] + jx, L.c[1] + jy, L.c[2] + jz], s: [rad, rad, rad], c: `#${col.getHexString()}` });
        }
  }
  return out;
}

/** a seeded generator, one number per call */
export const seeded = rng;

/** how much the lesson lights a part at a time (0 none, 1 fully) */
export type LitFn = (id: string, t: number) => number;

/** a part lit by the lesson, if the lesson lights parts (the preview does not) */
export function Glow({ id, lit, children }: { id: string; lit?: LitFn; children: ReactNode }) {
  if (!lit) return <>{children}</>;
  return (
    <Lit id={id} k={() => lit(id, clock.get().t)}>
      {children}
    </Lit>
  );
}
