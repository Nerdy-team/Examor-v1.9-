"use client";
// The lesson's opening: a light microscope on the bench, its lamp lighting up; then the view dives down the eyepiece into
// its black lens, and the specimens' round fields come in out of the black. The microscope is a mesh file made with Sculta
// (sculta/models/microscope.sculta → public/models/sculta/microscope.glb), given the lab's soft clay look here.
// Everything is a function of the lesson time, placed from the level's home camera (not the live one): played from the
// home view the lens comes straight at the eye; paused, the camera can turn round the microscope.

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three-stdlib";
import { clock, useAfter } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { ramp } from "../../core/math";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { HOME, poseAt } from "./microscopePose";
import { T_DIVE, T_INTO, T_LAMP } from "./timing";

export { BEINGS_CAMERA } from "./microscopePose";

export const MICROSCOPE_URL = "/models/sculta/microscope.glb";

const local = new THREE.Matrix4();

/** the soft clay look of the lab (as the Hill desk lamp): each colour glows a little of itself; glass made plainly
 *  see-through (no transmission pass); the lens a flat black, so it fills the view at the end of the dive */
function clayed(src: THREE.Object3D): THREE.Object3D {
  const root = src.clone(true);
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const m = mesh.material as THREE.MeshStandardMaterial;
    if (mesh.name === "lens") {
      mesh.material = new THREE.MeshBasicMaterial({ color: "#000000" });
      return;
    }
    if ((m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
      mesh.material = new THREE.MeshStandardMaterial({ color: m.color, roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false });
      return;
    }
    const c = m.clone();
    if (mesh.name !== "lamp") {
      c.emissive.copy(c.color);
      c.emissiveIntensity = 0.08;
    }
    mesh.material = c;
  });
  return root;
}

function Model() {
  const { scene } = useGLTF(MICROSCOPE_URL);
  const root = useMemo(() => clayed(scene), [scene]);
  return <primitive object={root} />;
}

/** the bench it stands on (metres, its top at the microscope's foot) */
function Bench() {
  const geo = useMemo(() => new RoundedBoxGeometry(0.95, 0.03, 0.5, 3, 0.01), []);
  return (
    <mesh geometry={geo} position={[0, -0.0151, -0.02]}>
      <meshStandardMaterial color="#4a5663" roughness={0.7} emissive="#4a5663" emissiveIntensity={0.08} />
    </mesh>
  );
}

/** the opening, in the beings level: shown until the view is through the eyepiece */
export function MicroscopeDive() {
  const ref = useRef<THREE.Group>(null);
  const shown = useRef(true);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const t = clock.get().t;
    const on = t < T_DIVE;
    g.visible = on;
    if (!on && !shown.current) return;
    shown.current = on;
    poseAt(t, local);
    g.matrix.multiplyMatrices(HOME, local);
    g.matrixWorldNeedsUpdate = true;
    const lamp = g.getObjectByName("lamp") as THREE.Mesh | undefined;
    const mat = lamp?.material as THREE.MeshStandardMaterial | undefined;
    if (mat) mat.emissiveIntensity = 0.15 + 1.6 * ramp(t, T_LAMP[0], T_LAMP[1]);
  });
  return (
    <group>
      <group ref={ref} matrixAutoUpdate={false}>
        <Pick id="microscope">
          <Suspense fallback={null}>
            <Model />
          </Suspense>
          <Bench />
        </Pick>
      </group>
      <MicroscopeLabel />
    </group>
  );
}

/** its name above it while it stands on the bench */
function MicroscopeLabel() {
  const at = useMemo(() => {
    const m = new THREE.Matrix4();
    poseAt(0, m);
    return new THREE.Vector3(0, 0.332, 0).applyMatrix4(m).applyMatrix4(HOME).toArray() as Vec3;
  }, []);
  const gone = useAfter(T_INTO[0] + 0.3);
  return <Label id="microscope" at={at} visible={!gone} />;
}

/** the small turning model for the element's window (about 2 units across) */
export function MicroscopeMini() {
  return (
    <group scale={6.2} position={[0, -1, 0]} rotation={[0.15, -0.6, 0]}>
      <Suspense fallback={null}>
        <Model />
      </Suspense>
    </group>
  );
}

