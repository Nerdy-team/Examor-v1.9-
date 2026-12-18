"use client";
// Self and non-self — the markers of the self on the cells (not to scale). Every cell with a nucleus carries CMH class I
// molecules (here a body cell); the cells that present antigens to lymphocytes (macrophages, B lymphocytes) carry class
// II as well; red cells, with no nucleus, carry no CMH (their markers are those of their blood group).

import { useMemo, useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import { Lit } from "../../view3d/Pick";
import { cellLit, cellsShown } from "./timing";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { BodyCell, Lymphocyte, Macrophage, Markers, RedCells } from "../immunity/cells";

const CELL: Vec3 = [-24, 0, 0];
const MACRO: Vec3 = [-5, 0, 0];
const BCELL: Vec3 = [12.5, 0.5, 0];
const B_R = 5;
const RBC: Vec3 = [26.5, 0, 0];

const W: Record<string, Tx> = {
  cell: { en: "Every cell with a nucleus: CMH I", fr: "Toute cellule nucléée : CMH I", ar: "كل خلية ذات نواة: CMH I" },
  macro: { en: "Presenting cells: CMH I and CMH II", fr: "Cellules présentatrices : CMH I et CMH II", ar: "الخلايا العارضة: CMH I و CMH II" },
  rbc: { en: "Red cell (no nucleus): no CMH", fr: "Hématie (sans noyau) : pas de CMH", ar: "الكرية الحمراء (بدون نواة): لا CMH" },
};

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

const shownSnap = () => cellsShown(clock.get().t);
const litK = (i: number) => () => cellLit(i, clock.get().t);

export function MarkersScene() {
  const lang = useLang();
  const n = useSyncExternalStore(clock.subscribe, shownSnap, () => 4);
  return (
    <group>
      <Lit id="bodycell" k={litK(0)}>
        <BodyCell at={CELL} pick="bodycell">
          <Markers r={6.05} n={24} kind="cmh1" seed={3} pick="cmh1" />
        </BodyCell>
      </Lit>
      <Lit id="macrophage" k={litK(1)}>
        <Macrophage at={MACRO} pick="macrophage">
          <Markers r={7.4} n={16} kind="cmh1" seed={5} pick="cmh1" />
          <Markers r={7.4} n={14} kind="cmh2" seed={8} pick="cmh2" />
        </Macrophage>
      </Lit>
      <Lit id="bcell" k={litK(2)}>
      <Lymphocyte kind="B" at={BCELL} r={B_R} seed={4} pick="bcell" receptorPick="bcr" receptors={false}>
        <Markers r={B_R + 0.05} n={16} kind="cmh1" seed={11} pick="cmh1" />
        <Markers r={B_R + 0.05} n={12} kind="cmh2" seed={14} pick="cmh2" />
      </Lymphocyte>
      </Lit>
      <Lit id="rbc" k={litK(3)}>
        <RedCells at={[RBC]} pick="rbc" />
      </Lit>
      {n > 0 && <Word at={[CELL[0], -9.5, 0]} text={tx(W.cell, lang)} color="#ff9f0a" h={1.2} />}
      {n > 1 && <Word at={[(MACRO[0] + BCELL[0]) / 2, -11.5, 0]} text={tx(W.macro, lang)} color="#bf5af2" h={1.2} />}
      {n > 3 && <Word at={[RBC[0], -6.5, 0]} text={tx(W.rbc, lang)} color="#ff6482" h={1.1} />}
      <Label id="bodycell" at={[CELL[0] - 2, 7.6, 0]} />
      <Label id="cmh1" at={[CELL[0] + 4.6, 4.2, 2.6]} />
      <Label id="macrophage" at={[MACRO[0] - 2, 9.6, 0]} />
      <Label id="cmh2" at={[MACRO[0] + 6, 4.6, 3]} />
      <Label id="bcell" at={[BCELL[0], BCELL[1] + B_R + 1.6, 0]} />
      <Label id="rbc" at={[RBC[0], 3.6, 0]} />
    </group>
  );
}
