"use client";
// Small models cut out of the human body itself, for the corner window: whole layers (the thymus, the spleen…), one part (a
// muscle, a bone), or what lies in a place (the nodes of an armpit). About 2 units across.

import { useMemo } from "react";
import * as THREE from "three";
import { LAYERS } from "./looks";
import { type Shape, useModel } from "./model";

interface Piece {
  layer: string;
  /** one part of it (else all) */
  part?: number;
  color?: string;
  /** only what lies nearer than r to this place (metres) */
  near?: { x: number; y: number; z: number; r: number };
}

/** the triangles of a piece, the points shared with the body's; the box they fill (metres) */
export function cutOut(s: Shape, { part, near }: Pick<Piece, "part" | "near">): { geo: THREE.BufferGeometry; box: THREE.Box3 } {
  const from = s.lite.index!.array;
  const pos = s.lite.getAttribute("position");
  const data = s.lite.getAttribute("_data");
  const p = new THREE.Vector3();
  const place = (i: number) => p.fromBufferAttribute(pos, i).multiply(s.scale).add(s.position);
  const keep: number[] = [];
  const box = new THREE.Box3();
  for (let t = 0; t < from.length; t += 3) {
    const a = from[t];
    if (part !== undefined && data.getZ(a) + 256 * data.getW(a) !== part) continue;
    if (near && Math.hypot(place(a).x - near.x, p.y - near.y, p.z - near.z) > near.r) continue;
    for (let k = 0; k < 3; k++) {
      keep.push(from[t + k]);
      box.expandByPoint(place(from[t + k]));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", pos);
  geo.setAttribute("normal", s.lite.getAttribute("normal"));
  geo.setIndex(keep);
  geo.boundingSphere = s.lite.boundingSphere;
  return { geo, box };
}

export function BodyPiece({ pieces, glass }: { pieces: Piece[]; glass?: string }) {
  const model = useModel();
  const key = JSON.stringify(pieces);
  const cut = useMemo(() => {
    if (!model) return null;
    const box = new THREE.Box3();
    const all = (JSON.parse(key) as Piece[]).flatMap((p) => {
      const s = model.layers.get(p.layer);
      if (!s) return [];
      const c = cutOut(s, p);
      box.union(c.box);
      return [{ geo: c.geo, s, color: p.color ?? LAYERS[p.layer].tone }];
    });
    const size = box.getSize(new THREE.Vector3());
    return { all, k: 2.1 / Math.max(size.x, size.y, size.z, 1e-4), c: box.getCenter(new THREE.Vector3()) };
  }, [model, key]);
  if (!cut) return null;
  return (
    <group scale={cut.k}>
      <group position={[-cut.c.x, -cut.c.y, -cut.c.z]}>
        {cut.all.map(({ geo, s, color }, i) => (
          <mesh key={i} geometry={geo} position={s.position} scale={s.scale}>
            {glass ? (
              <meshStandardMaterial color={glass} emissive={glass} emissiveIntensity={0.25} transparent opacity={0.5} roughness={0.35} />
            ) : (
              <meshStandardMaterial color={color} roughness={0.42} />
            )}
          </mesh>
        ))}
      </group>
    </group>
  );
}
