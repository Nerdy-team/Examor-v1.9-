"use client";
// Self and non-self — agglutination (a diagram): group A red cells in two drops. Anti-B serum on the left: its
// antibodies meet no antigen B, the cells stay apart. Anti-A serum on the right: each antibody holds an antigen A of
// one cell and one of another by its two tips; the cells clump together (agglutination).

import { useFrame, useThree } from "@react-three/fiber";
import { useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { smooth } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { TextPool, Texts } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { DISC_R, faceOn, Kit, KitMeshes, rnd } from "./bloodArt";
import { agglutAt } from "./timing";

const ZONE = [-16, 16];
const K = 0.68; // the cells' size here
/** scattered cells in a drop (the same both sides) */
const SCATTER: Vec3[] = Array.from({ length: 7 }, (_, i) => [((i % 4) - 1.5) * 6.4 + (rnd(i, 1) - 0.5) * 1.6 + (i >= 4 ? 3.2 : 0), (i >= 4 ? -4.2 : 3.4) + (rnd(i, 2) - 0.5) * 1.8, 0]);
/** packed: one in the middle, six round it */
const GAP = DISC_R * K * 2 + 0.9;
const PACKED: Vec3[] = [[0, -0.5, 0], ...Array.from({ length: 6 }, (_, i): Vec3 => [Math.cos((i * Math.PI) / 3 + 0.3) * GAP, -0.5 + Math.sin((i * Math.PI) / 3 + 0.3) * GAP, 0])];
/** the pairs of touching cells (in the packed drop), each held by an antibody */
const PAIRS: [number, number][] = [...Array.from({ length: 6 }, (_, i): [number, number] => [0, i + 1]), ...Array.from({ length: 6 }, (_, i): [number, number] => [i + 1, ((i + 1) % 6) + 1])];

const W: Record<string, Tx> = {
  left: { en: "Group A red cells + anti-B serum", fr: "Hématies du groupe A + sérum anti-B", ar: "كريات حمراء من الزمرة A + مصل ضد B" },
  right: { en: "Group A red cells + anti-A serum", fr: "Hématies du groupe A + sérum anti-A", ar: "كريات حمراء من الزمرة A + مصل ضد A" },
  no: { en: "No agglutination", fr: "Pas d'agglutination", ar: "لا يحدث ارتصاص" },
  yes: { en: "Agglutination", fr: "Agglutination", ar: "ارتصاص" },
};

const kit = new Kit();
const words = new Texts();
const Q = new THREE.Quaternion();
const C = new THREE.Vector3();
const V = new THREE.Vector3();
const D = new THREE.Vector3();
const Nn = new THREE.Vector3();
const T1 = new THREE.Vector3();
const T2 = new THREE.Vector3();
const POS = Array.from({ length: 7 }, () => new THREE.Vector3());
const A_BLOOD = { abo: "A" as const, rh: false };

const doneSnap = () => agglutAt(clock.get().t).clump > 0.6;

export function AgglutScene() {
  const lang = useLang();
  const camera = useThree((s) => s.camera);
  const clumped = useSyncExternalStore(clock.subscribe, doneSnap, () => false);
  useFrame(() => {
    const t = clock.get().t;
    const a = agglutAt(t);
    const k = a.clump;
    words.toward.copy(camera.position).normalize();
    // left: the cells stay apart, the anti-B antibodies wander among them
    SCATTER.forEach((p, i) => kit.cell(C.set(ZONE[0] + p[0] + Math.sin(t * 0.5 + i) * 0.4, p[1] + Math.cos(t * 0.4 + i * 2) * 0.4, 0), faceOn(Q, t * 0.1 + i, 0.15 * Math.sin(t * 0.3 + i)), A_BLOOD, K));
    for (let j = 0; j < 12; j++) {
      const drop = (1 - a.serum) * 5;
      V.set(ZONE[0] + (rnd(j, 3) - 0.5) * 24 + Math.sin(t * 0.6 + j) * 0.8, (rnd(j, 4) - 0.5) * 13 + drop + Math.cos(t * 0.5 + j) * 0.6, 1.2);
      if (a.serum > 0.01) kit.freeY("B", V, t * 0.5 + j * 1.3, 0.75 * a.serum);
    }
    // right: the cells are drawn together, an antibody between each two that touch
    SCATTER.forEach((p, i) => {
      POS[i].set(ZONE[1] + p[0] + (PACKED[i][0] - p[0]) * k, p[1] + (PACKED[i][1] - p[1]) * k, 0);
      POS[i].x += Math.sin(t * 0.5 + i) * 0.4 * (1 - k);
      kit.cell(POS[i], faceOn(Q, t * 0.1 + i * (1 - k) + i, 0), A_BLOOD, K);
    });
    PAIRS.forEach(([i, j], n) => {
      D.subVectors(POS[j], POS[i]).normalize();
      Nn.set(-D.y, D.x, 0).multiplyScalar(n % 2 ? 1 : -1);
      T1.copy(POS[i]).addScaledVector(D, DISC_R * K + 0.2);
      T2.copy(POS[j]).addScaledVector(D, -DISC_R * K - 0.2);
      // free, coming down, until the cells are near enough to be held
      const free = V.set(ZONE[1] + (rnd(n, 5) - 0.5) * 24, (rnd(n, 6) - 0.5) * 13 + (1 - a.serum) * 5, 1.2);
      if (a.clump < 0.55) {
        if (a.serum > 0.01) kit.freeY("A", free.lerp(C.addVectors(T1, T2).multiplyScalar(0.5), smooth(a.clump / 0.55)), t * 0.5 + n * 1.3, 0.75 * a.serum);
      } else kit.bridge("A", T1, T2, Nn, 0.75);
    });
    words.put(tx(W.left, lang), C.set(ZONE[0], 10.6, 0), 1.0, "#f5f5f7", 0.3);
    words.put(tx(W.right, lang), C.set(ZONE[1], 10.6, 0), 1.0, "#f5f5f7", 0.3);
    if (a.verdict) {
      words.put(tx(W.no, lang), C.set(ZONE[0], -10.5, 0), 1.2, "#30d158", 0.3);
      words.put(tx(W.yes, lang), C.set(ZONE[1], -10.5, 0), 1.2, "#ff453a", 0.3);
    }
    kit.done();
    words.done();
  });
  return (
    <group>
      <KitMeshes kit={kit} cells={14} abs={30} />
      <Drops />
      <TextPool max={4} pool={words} />
      <Label id="antigenA" at={[ZONE[0] + SCATTER[1][0] + 2.4, SCATTER[1][1] + 1.6, 0.8]} />
      <Label id="antiB" at={[ZONE[0] - 9, -7, 1.2]} />
      <Label id="antiA" at={[ZONE[1] + 9, -7, 1.2]} visible={!clumped} />
      <Label id="agglutination" at={[ZONE[1] + GAP * 0.5, GAP * 0.3, 1.2]} visible={clumped} />
    </group>
  );
}

/** the two drops (on a slide), faint */
function Drops() {
  return (
    <group>
      {ZONE.map((x) => (
        <mesh key={x} position={[x, 0, -1.2]} scale={[15, 10, 1]}>
          <circleGeometry args={[1, 48]} />
          <meshBasicMaterial color="#3a0a10" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
