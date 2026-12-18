"use client";
// Self and non-self — the ABO blood groups (a diagram): for each group, a red cell with its antigens and, under it, its
// plasma with its antibodies (A: antigen A, anti-B; B: antigen B, anti-A; AB: both antigens, no antibody; O: no
// antigen, anti-A and anti-B). Then the rhesus: antigen D on the red cells (Rh+) or not (Rh-); no anti-D is made
// without a contact with Rh+ blood.

import { useFrame, useThree } from "@react-three/fiber";
import { useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { TextPool, Texts } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { ABO, antibodies, type Abo, GROUP_WORD } from "./abo";
import { AG_A, AG_B, AG_D, faceOn, Kit, KitMeshes, PLASMA_COLOR, rnd } from "./bloodArt";
import { groupsAt } from "./timing";

const COLS = [-21, -7, 7, 21];
const CELL_Y = 5;
const PANE_Y = -6.5;
const RH_X = [-11, 11];

const W: Record<string, Tx> = {
  cells: { en: "Red cells", fr: "Hématies", ar: "الكريات الحمراء" },
  plasma: { en: "Plasma", fr: "Plasma", ar: "البلازما" },
  none: { en: "no antibody", fr: "aucun anticorps", ar: "لا جسم مضاد" },
  d: { en: "antigen D", fr: "antigène D", ar: "مولد الضد D" },
  noD: { en: "no antigen D", fr: "pas d'antigène D", ar: "لا يوجد مولد الضد D" },
  antiD: { en: "No anti-D at birth: made only after a contact with Rh+ blood", fr: "Pas d'anti-D à la naissance : produit seulement après un contact avec du sang Rh+", ar: "لا يوجد ضد D طبيعيا: يُنتج فقط بعد التماس مع دم \u2066Rh+\u2069" },
};

const kit = new Kit();
const words = new Texts();
const Q = new THREE.Quaternion();
const C = new THREE.Vector3();
const V = new THREE.Vector3();

function antibodyWord(g: Abo, lang: "en" | "fr" | "ar") {
  const ab = antibodies(g);
  const list = [ab.antiA && "anti-A", ab.antiB && "anti-B"].filter(Boolean);
  return list.length ? list.join(" + ") : tx(W.none, lang);
}

/** the ABO groups shown; their antigens named too */
const aboSnap = () => {
  const g = groupsAt(clock.get().t);
  return (g.abo > 0.5 ? 1 : 0) + (g.abo > 0.5 && g.names > 0.5 ? 1 : 0);
};

export function GroupsScene() {
  const lang = useLang();
  const camera = useThree((s) => s.camera);
  const shown = useSyncExternalStore(clock.subscribe, aboSnap, () => 2);
  const abo = shown > 0;
  const named = shown > 1;
  useFrame(() => {
    const t = clock.get().t;
    const g = groupsAt(t);
    words.toward.copy(camera.position).normalize();
    if (g.abo > 0.01) {
      ABO.forEach((grp, i) => {
        const x = COLS[i];
        kit.cell(C.set(x, CELL_Y + Math.sin(t * 0.6 + i) * 0.25, 0), faceOn(Q, t * 0.12 + i, Math.sin(t * 0.4 + i) * 0.15), { abo: grp, rh: false }, g.abo, g.names);
        const ab = antibodies(grp);
        const kinds = [...(ab.antiA ? (["A", "A", "A"] as const) : []), ...(ab.antiB ? (["B", "B", "B"] as const) : [])];
        kinds.forEach((k, j) => {
          const u = (j + 0.5) / kinds.length;
          V.set(x - 4 + u * 8 + Math.sin(t * 0.7 + j) * 0.3, PANE_Y + (j % 2 ? 1.2 : -1.2) + Math.cos(t * 0.5 + j * 2) * 0.3, 0.6);
          kit.freeY(k, V, Math.PI / 2 + Math.sin(t * 0.4 + j + i) * 0.5 + rnd(i * 7 + j, 1) * 0.6, 0.95 * g.abo);
        });
        if (g.abo > 0.5) {
          words.put(`${tx(GROUP_WORD, lang)} ${grp}`, C.set(x, CELL_Y + 6.3, 0), 1.35, "#f5f5f7", 0.3);
          words.put(antibodyWord(grp, lang), C.set(x, PANE_Y - 5, 0), 0.95, ab.antiA && ab.antiB ? "#f5f5f7" : ab.antiA ? AG_A : ab.antiB ? AG_B : "#8e8e93", 0.3);
        }
      });
      if (g.abo > 0.5) {
        words.put(tx(W.cells, lang), C.set(-31, CELL_Y, 0), 0.9, "#aeaeb2", 0.3);
        words.put(tx(W.plasma, lang), C.set(-31, PANE_Y, 0), 0.9, PLASMA_COLOR, 0.3);
      }
    }
    if (g.rh > 0.01) {
      RH_X.forEach((x, i) => {
        const rh = i === 0;
        kit.cell(C.set(x, 3 + Math.sin(t * 0.6 + i) * 0.25, 0), faceOn(Q, t * 0.12 + i, 0.1), { abo: "O", rh }, 1.3 * g.rh, g.rh);
        if (g.rh > 0.5) {
          words.put(rh ? "Rh+" : "Rh−", C.set(x, 10.2, 0), 1.8, rh ? AG_D : "#f5f5f7", 0.3);
          words.put(tx(rh ? W.d : W.noD, lang), C.set(x, -3.6, 0), 1, rh ? AG_D : "#8e8e93", 0.3);
        }
      });
      if (g.rh > 0.5) words.put(tx(W.antiD, lang), C.set(0, -9, 0), 0.9, "#aeaeb2", 0.3);
    }
    kit.done();
    words.done();
  });
  return (
    <group>
      <KitMeshes kit={kit} cells={6} abs={30} />
      <Panes />
      <TextPool max={14} pool={words} />
      <Label id="rbc" at={[COLS[0] - 1.5, CELL_Y + 3.6, 0]} visible={abo} />
      <Label id="antigenA" at={[COLS[0] + 3.9, CELL_Y + 1.6, 0.8]} visible={named} />
      <Label id="antigenB" at={[COLS[1] + 3.9, CELL_Y + 1.6, 0.8]} visible={named} />
      <Label id="plasma" at={[COLS[2] - 4.6, PANE_Y + 3.2, 0.9]} visible={abo} />
      <Label id="antiB" at={[COLS[0] + 1.3, PANE_Y + 2, 0.8]} visible={abo} />
      <Label id="antiA" at={[COLS[1] + 1.3, PANE_Y + 2, 0.8]} visible={abo} />
      <Label id="antigenD" at={[RH_X[0] + 2.9, 5.6, 1]} visible={!abo} />
    </group>
  );
}

/** the plasma under each red cell: a pale yellow pane */
const panes: (THREE.Mesh | null)[] = [];
function Panes() {
  useFrame(() => {
    const k = groupsAt(clock.get().t).abo;
    panes.forEach((m) => {
      if (!m) return;
      m.visible = k > 0.01;
      m.scale.setScalar(Math.max(0.001, k));
    });
  });
  return (
    <Pick id="plasma">
      {COLS.map((x, i) => (
        <mesh key={x} ref={(m) => void (panes[i] = m)} position={[x, PANE_Y, -0.4]}>
          <boxGeometry args={[10.5, 6.6, 0.6]} />
          <meshStandardMaterial color={PLASMA_COLOR} transparent opacity={0.2} emissive={PLASMA_COLOR} emissiveIntensity={0.45} depthWrite={false} />
        </mesh>
      ))}
    </Pick>
  );
}
