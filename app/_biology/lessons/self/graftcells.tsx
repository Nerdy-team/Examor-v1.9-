"use client";
// Self and non-self — why a graft is accepted or rejected (units: µm). Left: a graft cell from the same strain, its CMH
// the same as the receiver's (orange); one of the receiver's T lymphocytes touches it, recognises the self, and leaves.
// Right: a graft cell from another strain, its CMH different (blue); the lymphocyte recognises the non-self: the graft
// cell is destroyed. The CMH molecules decide whether a graft is accepted or rejected.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { lerp, rng } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { blobGeometry } from "../../view3d/geometry";
import { dotTexture } from "../../view3d/materials";
import { BodyCell, CMH1_COLOR, Lymphocyte, Markers } from "../immunity/cells";
import { graftCellsAt } from "./timing";

export const SELF_CMH = CMH1_COLOR;
export const OTHER_CMH = "#ff64c8";

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

const L: Vec3 = [-15, 0, 0];
const R: Vec3 = [15, 0, 0];
const CELL_R = 6;
const T_R = 3.8;
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** the lymphocyte's way: from afar, to touching the graft cell; the first then leaves */
const WAY = {
  left: { from: add(L, [-11, 8, 0]), touch: add(L, [-7.2, 4.0, 1.5]), away: add(L, [-12, 7.5, 2]) },
  right: { from: add(R, [11, 8, 0]), touch: add(R, [7.2, 4.0, 1.5]), away: add(R, [7.2, 4.0, 1.5]) },
};
/** the destroyed graft cell's pieces */
const PIECES = (() => {
  const r = rng(71);
  return Array.from({ length: 11 }, () => ({ d: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), s: 0.8 + r() * 1.1 }));
})();
const V = new THREE.Vector3();
const lerp3 = (a: Vec3, b: Vec3, k: number, out: THREE.Vector3) => out.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

function Tcell({ side }: { side: "left" | "right" }) {
  const g = useRef<THREE.Group>(null);
  const w = WAY[side];
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const s = graftCellsAt(clock.get().t);
    if (s.leave > 0 && side === "left") lerp3(w.touch, w.away, s.leave, V);
    else lerp3(w.from, w.touch, s.come, V);
    o.position.copy(V);
  });
  return (
    <group ref={g}>
      <Lymphocyte kind="T" at={[0, 0, 0]} r={T_R} seed={side === "left" ? 5 : 9} pick="tcell" receptorPick="tcr">
        <Markers r={T_R + 0.05} n={12} kind="cmh1" seed={side === "left" ? 21 : 23} pick="cmh1" tint={SELF_CMH} />
      </Lymphocyte>
      {side === "left" && <Label id="tcell" at={[0, T_R + 1.2, 0]} />}
    </group>
  );
}

function Flash({ side }: { side: "left" | "right" }) {
  const s = useRef<THREE.Sprite>(null);
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: side === "left" ? "#30d158" : "#ff453a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), [side]);
  const at = useMemo((): Vec3 => {
    const w = WAY[side].touch;
    const c = side === "left" ? L : R;
    return [lerp(w[0], c[0], 0.42), lerp(w[1], c[1], 0.42), lerp(w[2], c[2], 0.42) + 1];
  }, [side]);
  useFrame(() => {
    const o = s.current;
    if (!o) return;
    const f = graftCellsAt(clock.get().t).flash;
    o.visible = f > 0.01;
    o.scale.setScalar(3 + 9 * f);
  });
  return <sprite ref={s} position={at} material={mat} visible={false} />;
}

/** the graft cell from another strain: whole, then destroyed (it shrinks, breaks into pieces that drift apart) */
function ForeignCell() {
  const cell = useRef<THREE.Group>(null);
  const pieces = useRef<THREE.Group>(null);
  const geo = useMemo(() => blobGeometry(1, 0.18, 17, 3), []);
  useFrame(() => {
    const k = graftCellsAt(clock.get().t).kill;
    if (cell.current) {
      cell.current.visible = k < 0.98;
      cell.current.scale.setScalar(Math.max(1e-3, 1 - 0.85 * k));
    }
    const p = pieces.current;
    if (p) {
      p.visible = k > 0.15;
      p.children.forEach((c, i) => {
        const d = PIECES[i];
        c.position.copy(d.d).multiplyScalar(2 + 7 * k);
        c.scale.setScalar(d.s * (1 - 0.45 * k));
      });
    }
  });
  return (
    <group position={R}>
      <group ref={cell}>
        <BodyCell at={[0, 0, 0]} r={CELL_R} pick="graft">
          <Markers r={CELL_R + 0.05} n={24} kind="cmh1" seed={31} pick="othercmh" tint={OTHER_CMH} />
        </BodyCell>
      </group>
      <group ref={pieces} visible={false}>
        {PIECES.map((_, i) => (
          <mesh key={i} geometry={geo}>
            <meshStandardMaterial color="#c8f5dc" transparent opacity={0.6} roughness={0.35} emissive="#5fd3a0" emissiveIntensity={0.55} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const W: Record<string, Tx> = {
  same: { en: "Graft from the same strain", fr: "Greffon de la même lignée", ar: "طعم من نفس السلالة" },
  other: { en: "Graft from another strain", fr: "Greffon d'une autre lignée", ar: "طعم من سلالة أخرى" },
  self: { en: "Same CMH: self — accepted", fr: "Même CMH : soi — accepté", ar: "نفس الـ CMH: ذات — يُقبل" },
  non: { en: "Different CMH: non-self — rejected", fr: "CMH différent : non-soi — rejeté", ar: "CMH مختلف: لاذات — يُرفض" },
  end: { en: "The CMH molecules decide whether a graft is accepted or rejected", fr: "Les molécules du CMH décident de l'acceptation ou du rejet d'un greffon", ar: "جزيئات الـ CMH تحدد قبول الطعم أو رفضه" },
};

const stateSnap = () => {
  const s = graftCellsAt(clock.get().t);
  return (s.flash > 0.3 || s.leave > 0 ? 1 : 0) + (s.done ? 2 : 0);
};

export function GraftCellsScene() {
  const lang = useLang();
  const st = useSyncExternalStore(clock.subscribe, stateSnap, () => 3);
  const met = (st & 1) === 1 || (st & 2) === 2;
  const done = (st & 2) === 2;
  return (
    <group>
      <group position={L}>
        <BodyCell at={[0, 0, 0]} r={CELL_R} pick="graft">
          <Markers r={CELL_R + 0.05} n={24} kind="cmh1" seed={3} pick="cmh1" tint={SELF_CMH} />
        </BodyCell>
      </group>
      <ForeignCell />
      <Tcell side="left" />
      <Tcell side="right" />
      <Flash side="left" />
      <Flash side="right" />
      <Word at={[L[0], 13.5, 0]} text={tx(W.same, lang)} color="#e5e5ea" h={1.3} />
      <Word at={[R[0], 13.5, 0]} text={tx(W.other, lang)} color="#e5e5ea" h={1.3} />
      {met && <Word at={[L[0], -9.5, 0]} text={tx(W.self, lang)} color="#30d158" h={1.25} />}
      {met && <Word at={[R[0], -9.5, 0]} text={tx(W.non, lang)} color="#ff6b62" h={1.25} />}
      {done && <Word at={[0, -12.6, 0]} text={tx(W.end, lang)} color="#ffd60a" h={1.15} />}
      <Label id="cmh1" at={[L[0] + 4.6, -3.6, 3]} />
      <Label id="othercmh" at={[R[0] - 4.6, -3.6, 3]} visible={!done} />
      <Label id="graft" at={[R[0], 7.4, 0]} visible={!met} />
    </group>
  );
}
