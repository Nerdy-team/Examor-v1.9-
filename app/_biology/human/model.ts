// The human body: 43 layers (skin, muscles, bones, vessels, organs…) of real scan data, each with its parts named, and a
// light copy of each on the same points for weak computers. Credits: public/models/body/CREDITS.txt.

import { useEffect, useState } from "react";
import * as THREE from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export const MODEL_URL = "/models/body/human-body.glb";
const WAYS_URL = "/models/body/lymph-ways.json";

export interface Shape {
  full: THREE.BufferGeometry;
  lite: THREE.BufferGeometry;
  /** the names of its parts, by their number */
  names: string[];
  position: THREE.Vector3;
  scale: THREE.Vector3;
}
export interface Model {
  layers: Map<string, Shape>;
  /** the ways the lymphocytes go along the lymph vessels */
  ways: [number, number, number][][];
}

let ready: Model | null = null;
let coming: Promise<Model> | null = null;

export function loadModel(): Promise<Model> {
  return (coming ??= (async () => {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const [gltf, ways] = await Promise.all([loader.loadAsync(MODEL_URL), fetch(WAYS_URL).then((r) => r.json() as Promise<Model["ways"]>)]);
    const nodes = new Map(gltf.scene.children.map((n) => [n.name, n as THREE.Mesh]));
    const layers: Model["layers"] = new Map();
    for (const [name, n] of nodes) {
      const lite = nodes.get(`${name}~`)?.geometry;
      if (name.endsWith("~") || !lite) continue;
      n.geometry.computeBoundingSphere();
      lite.boundingSphere = n.geometry.boundingSphere;
      layers.set(name, { full: n.geometry, lite, names: (n.userData.parts as string[] | undefined) ?? [], position: n.position.clone(), scale: n.scale.clone() });
    }
    return (ready = { layers, ways });
  })().catch((e: unknown) => {
    coming = null; // (tried again the next time it is asked for)
    throw e;
  }));
}

/** the model, once it is there */
export function useModel(): Model | null {
  const [m, set] = useState(ready);
  useEffect(() => {
    let on = true;
    if (!m) loadModel().then((x) => on && set(x), () => {});
    return () => void (on = false);
  }, [m]);
  return m;
}
