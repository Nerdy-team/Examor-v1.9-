"use client";
// Self and non-self — the cells of the defence (not to scale): a B lymphocyte and a T lymphocyte, each with its own
// receptors, a macrophage, red cells around them.

import type { Vec3 } from "../../core/lesson";
import { Label } from "../../view3d/Label";
import { Lymphocyte, Macrophage, RedCells } from "../immunity/cells";

const B_AT: Vec3 = [-17, 2, 0];
const T_AT: Vec3 = [0, -3, 2];
const M_AT: Vec3 = [18, 2, -2];
const RBCS: Vec3[] = [
  [-6, 11, -8],
  [9, -12, -4],
  [-25, -10, -6],
  [26, -11, -8],
  [8, 12, -10],
];

export function BloodScene() {
  return (
    <group>
      <Lymphocyte kind="B" at={B_AT} seed={1} pick="bcell" receptorPick="bcr" />
      <Lymphocyte kind="T" at={T_AT} seed={4} r={5.4} pick="tcell" receptorPick="tcr" />
      <Macrophage at={M_AT} pick="macrophage" />
      <RedCells at={RBCS} pick="rbc" />
      <Label id="bcell" at={[B_AT[0] - 2, B_AT[1] + 7.2, 0]} />
      <Label id="bcr" at={[B_AT[0] + 4.6, B_AT[1] - 4.4, 3]} />
      <Label id="tcell" at={[T_AT[0] + 1, T_AT[1] + 6.6, T_AT[2]]} />
      <Label id="tcr" at={[T_AT[0] - 4.2, T_AT[1] - 3.8, T_AT[2] + 3]} />
      <Label id="macrophage" at={[M_AT[0] + 1, M_AT[1] + 9, 0]} />
      <Label id="rbc" at={[RBCS[1][0], RBCS[1][1] + 2.6, RBCS[1][2]]} />
    </group>
  );
}
