"use client";
// Self and non-self — a transfusion (a diagram): the donor's blood runs from its bag into a vessel of the recipient,
// whose plasma holds its antibodies. When they meet the donor's red cells' antigens (A into a group B recipient, who has
// anti-A), they hold them together: agglutination, the transfusion is impossible. Group O red cells carry no antigen A
// or B and pass. An Rh- recipient takes only Rh- blood (Rh+ blood would make it produce anti-D).

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { TextPool, Texts } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { antibodies, antigens, bloodWord, compatible } from "./abo";
import { DISC_R, faceOn, Kit, KitMeshes, PLASMA_COLOR, rnd } from "./bloodArt";
import { transfusions } from "./cardState";
import { transAt } from "./timing";

const BAG: Vec3 = [0, 7.5, 0];
const X0 = 7;
const X1 = 37;
const VY = -1.5;
const VR = 5.5;
const K = 0.6;
const GAP = DISC_R * K * 2 + 0.8;
const PACKED: Vec3[] = [[0, 0, 0], ...Array.from({ length: 6 }, (_, i): Vec3 => [Math.cos((i * Math.PI) / 3 + 0.3) * GAP, Math.sin((i * Math.PI) / 3 + 0.3) * GAP, 0])];
const PAIRS: [number, number][] = [...Array.from({ length: 6 }, (_, i): [number, number] => [0, i + 1]), ...Array.from({ length: 6 }, (_, i): [number, number] => [i + 1, ((i + 1) % 6) + 1])];
const OWN: Vec3[] = [
  [12, 2, -1.5],
  [19, -4.2, -1.5],
  [26, 2.4, -1.5],
  [33, -4, -1.5],
];

const W: Record<string, Tx> = {
  donor: { en: "Donor", fr: "Donneur", ar: "المعطي" },
  recipient: { en: "Recipient", fr: "Receveur", ar: "المستقبل" },
  plasma: { en: "Recipient's plasma", fr: "Plasma du receveur", ar: "بلازما المستقبل" },
  none: { en: "no antibody", fr: "aucun anticorps", ar: "لا جسم مضاد" },
  ok: { en: "Compatible", fr: "Compatible", ar: "متوافق" },
  abo: { en: "Incompatible: agglutination", fr: "Incompatible : agglutination", ar: "غير متوافق: ارتصاص" },
  rh: { en: "Incompatible: Rh+ blood to an Rh− recipient", fr: "Incompatible : sang Rh+ pour un receveur Rh−", ar: "غير متوافق: دم \u2066Rh+\u2069 لمستقبل \u2066Rh−\u2069" },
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

export function TransfusionScene() {
  const lang = useLang();
  const camera = useThree((s) => s.camera);
  const tube = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(BAG[0], BAG[1] - 4.2, 0), new THREE.Vector3(BAG[0], VY + 1, 0), new THREE.Vector3(X0 - 1, VY, 0), new THREE.Vector3(X0 + 1, VY, 0)]), 40, 0.35, 10), []);
  const glass = useMemo(() => glowMaterial({ color: "#ff6482", power: 2.2, strength: 0.7, base: 0.04 }), []);
  useFrame(() => {
    const t = clock.get().t;
    const list = transfusions();
    const a = transAt(t, list.length);
    const { donor, recipient } = list[a.i];
    const c = compatible(donor, recipient);
    const ag = antigens(donor.abo);
    const ab = antibodies(recipient.abo);
    const kind: "A" | "B" = ag.A && ab.antiA ? "A" : "B";
    words.toward.copy(camera.position).normalize();
    // the recipient's own red cells and antibodies
    OWN.forEach((p, i) => kit.cell(C.set(p[0] + Math.sin(t * 0.4 + i) * 0.6, p[1] + Math.cos(t * 0.5 + i) * 0.4, p[2]), faceOn(Q, t * 0.1 + i, 0.2), recipient, K));
    const kinds = [...(ab.antiA ? (["A"] as const) : []), ...(ab.antiB ? (["B"] as const) : [])];
    for (let j = 0; j < 10 && kinds.length; j++) {
      V.set(X0 + 2 + rnd(j, 1) * (X1 - X0 - 4) + Math.sin(t * 0.6 + j) * 0.6, VY + (rnd(j, 2) - 0.5) * 7 + Math.cos(t * 0.5 + j) * 0.4, 1.5);
      kit.freeY(kinds[j % kinds.length], V, t * 0.5 + j * 1.7, 0.7);
    }
    // the donor's red cells, flowing in; held together if the recipient's antibodies fit their antigens
    const k = c.abo ? 0 : a.clump;
    const cx = X0 - 4 + a.flow * 21;
    for (let i = 0; i < 7; i++) {
      const fx = cx + (i - 3) * 3.6 + (rnd(i, 3) - 0.5);
      const fy = VY + (rnd(i, 4) - 0.5) * 6;
      POS[i].set(fx + (cx + PACKED[i][0] - fx) * k, fy + (VY + PACKED[i][1] - fy) * k, 0.5);
      if (POS[i].x < X0 + 1 || a.flow <= 0) continue;
      kit.cell(POS[i], faceOn(Q, t * 0.2 + i * (1 - k) + i, 0.1), donor, K);
    }
    if (!c.abo && a.clump > 0.55)
      PAIRS.forEach(([i, j], n) => {
        if (POS[i].x < X0 + 1 || POS[j].x < X0 + 1) return;
        D.subVectors(POS[j], POS[i]).normalize();
        Nn.set(-D.y, D.x, 0).multiplyScalar(n % 2 ? 1 : -1);
        T1.copy(POS[i]).addScaledVector(D, DISC_R * K + 0.2);
        T2.copy(POS[j]).addScaledVector(D, -DISC_R * K - 0.2);
        kit.bridge(kind, T1, T2, Nn, 0.7);
      });
    // words
    words.put(bloodWord(donor), C.set(BAG[0], BAG[1] - 0.5, 1.2), 1.3, "#ffffff", 0.3);
    words.put(`${tx(W.donor, lang)} ${bloodWord(donor)}  ${lang === "ar" ? "←" : "→"}  ${tx(W.recipient, lang)} ${bloodWord(recipient)}`, C.set(18, 9.8, 0), 1.3, "#f5f5f7", 0.3);
    const plasma = [ab.antiA && "anti-A", ab.antiB && "anti-B"].filter(Boolean).join(" + ") || tx(W.none, lang);
    words.put(`${tx(W.plasma, lang)}${lang === "fr" ? " :" : ":"} ${plasma}`, C.set(22, VY - VR - 2.8, 0), 1.0, PLASMA_COLOR, 0.3);
    if (a.verdict) words.put(tx(c.ok ? W.ok : c.abo ? W.rh : W.abo, lang), C.set(22, VY - VR - 5.4, 0), 1.4, c.ok ? "#30d158" : "#ff453a", 0.3);
    kit.done();
    words.done();
  });
  return (
    <group>
      <KitMeshes kit={kit} cells={12} abs={24} />
      <Pick id="bag">
        <mesh position={BAG}>
          <boxGeometry args={[6, 8, 1.6]} />
          <meshPhysicalMaterial color="#f2f2f7" transparent opacity={0.35} roughness={0.2} depthWrite={false} />
        </mesh>
        <mesh position={[BAG[0], BAG[1] - 0.8, 0]}>
          <boxGeometry args={[5.2, 6, 1.2]} />
          <meshStandardMaterial color="#8a0c18" roughness={0.4} />
        </mesh>
        <mesh geometry={tube}>
          <meshStandardMaterial color="#b3121f" transparent opacity={0.75} />
        </mesh>
      </Pick>
      <Pick id="vessel">
        <mesh position={[(X0 + X1) / 2, VY, 0]} rotation={[0, 0, Math.PI / 2]} material={glass}>
          <cylinderGeometry args={[VR, VR, X1 - X0, 40, 1, true]} />
        </mesh>
        <mesh position={[(X0 + X1) / 2, VY, -3]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[VR - 0.3, VR - 0.3, X1 - X0, 40, 1, true]} />
          <meshBasicMaterial color={PLASMA_COLOR} transparent opacity={0.05} side={THREE.BackSide} depthWrite={false} />
        </mesh>
      </Pick>
      <TextPool max={5} pool={words} />
      <Label id="bag" at={[BAG[0] + 2.4, BAG[1] + 4.2, 0]} />
      <Label id="vessel" at={[X1 - 3, VY + VR, 0]} />
    </group>
  );
}
