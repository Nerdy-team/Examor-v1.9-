"use client";
// The humoral response — an antibody (immunoglobulin G; units: Å), space-filling as the textbooks' models, coloured by
// domain. Its parts named one after the other: two heavy chains, two light chains, the disulfide bridges holding them
// together, the variable regions at the tips of the arms (the two antigen-binding sites) and the constant region.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { BEADS, BRIDGES, DOMAINS, type Kind, SS_COLOR } from "../immunity/antibody";
import { AB_PARTS, abNamed, abPartAt } from "./timing";

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

const KINDS: Kind[] = ["vh", "vl", "cl", "ch1", "ch2", "ch3"];
/** which named parts each domain belongs to (0 heavy, 1 light, 3 variable, 4 constant) */
const PARTS_OF: Record<Kind, number[]> = { vh: [0, 3], ch1: [0, 4], ch2: [0, 4], ch3: [0, 4], vl: [1, 3], cl: [1, 4] };
const litOf = (k: Kind, t: number) => Math.max(...PARTS_OF[k].map((i) => abPartAt(i, t)));
/** how much any part is being named now (the others dim then) */
const anyLit = (t: number) => Math.max(...AB_PARTS.map((_, i) => abPartAt(i, t)));

// the materials, brighter or dimmer every frame: made once, outside React
let mats: { domain: Record<Kind, THREE.MeshStandardMaterial>; bridge: THREE.MeshStandardMaterial } | null = null;
function materials() {
  if (mats) return mats;
  const domain = {} as Record<Kind, THREE.MeshStandardMaterial>;
  for (const k of KINDS) {
    domain[k] = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5, emissive: new THREE.Color(0.08, 0.08, 0.08) });
    // its instances carry their colours: lit by scaling them (see Pick's highlight)
    domain[k].userData.instanced = true;
  }
  mats = { domain, bridge: new THREE.MeshStandardMaterial({ color: SS_COLOR, emissive: SS_COLOR, emissiveIntensity: 0.5, roughness: 0.4 }) };
  return mats;
}

const BALL = new THREE.IcosahedronGeometry(1, 1);
function Domain({ kind }: { kind: Kind }) {
  const mat = materials().domain[kind];
  const list = useMemo(() => BEADS.filter((b) => b.kind === kind), [kind]);
  return (
    <instancedMesh
      ref={(m) => {
        if (!m || m.userData.done) return;
        const M = new THREE.Matrix4();
        const c = new THREE.Color();
        list.forEach((b, i) => {
          m.setMatrixAt(i, M.makeScale(b.r, b.r, b.r).setPosition(b.p));
          m.setColorAt(i, c.set(b.color));
        });
        m.instanceMatrix.needsUpdate = true;
        m.userData.done = true;
      }}
      args={[BALL, mat, list.length]}
    />
  );
}

function Bridges() {
  const mat = materials().bridge;
  const rods = useMemo(
    () =>
      BRIDGES.map(([a, b]) => {
        const va = new THREE.Vector3(...a);
        const vb = new THREE.Vector3(...b);
        const d = vb.clone().sub(va);
        return { p: va.clone().add(vb).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), len: d.length(), a: va, b: vb };
      }),
    [],
  );
  return (
    <>
      {rods.map((r, i) => (
        <group key={i}>
          <mesh position={r.p} quaternion={r.q} scale={[1.3, r.len, 1.3]} material={mat}>
            <cylinderGeometry args={[1, 1, 1, 10]} />
          </mesh>
          <mesh position={r.a} scale={2.2} material={mat} geometry={BALL} />
          <mesh position={r.b} scale={2.2} material={mat} geometry={BALL} />
        </group>
      ))}
    </>
  );
}

const W: Record<string, Tx> = {
  heavy: { en: "Two heavy chains (the long ones)", fr: "Deux chaînes lourdes (les longues)", ar: "سلسلتان ثقيلتان (الطويلتان)" },
  light: { en: "Two light chains (the short ones)", fr: "Deux chaînes légères (les courtes)", ar: "سلسلتان خفيفتان (القصيرتان)" },
  disulfide: { en: "Disulfide bridges hold the four chains together", fr: "Des ponts disulfure relient les quatre chaînes", ar: "جسور ثنائية الكبريت تربط السلاسل الأربع" },
  variable: { en: "Variable regions: the two antigen-binding sites", fr: "Régions variables : les deux sites de fixation de l'antigène", ar: "المنطقتان المتغيرتان: موقعا تثبيت مولد الضد" },
  constant: { en: "Constant region: the same in all antibodies of a class", fr: "Région constante : la même pour tous les anticorps d'une classe", ar: "المنطقة الثابتة: نفسها في كل الأجسام المضادة من نفس الصنف" },
  whole: { en: "An antibody (immunoglobulin): a Y of four chains", fr: "Un anticorps (immunoglobuline) : un Y de quatre chaînes", ar: "جسم مضاد (غلوبولين مناعي): شكل Y من أربع سلاسل" },
};
const CAPTION = [W.heavy, W.light, W.disulfide, W.variable, W.constant];
const CAPTION_COLOR = ["#7aa8ff", "#c7b0ff", "#ffcc33", "#b78cff", "#5ad1e8"];

/** the part being named now (−1: none) */
const nowSnap = () => {
  const t = clock.get().t;
  let best = -1;
  let k = 0.3;
  AB_PARTS.forEach((_, i) => {
    const v = abPartAt(i, t);
    if (v > k) {
      k = v;
      best = i;
    }
  });
  return best;
};
const namedSnap = () => abNamed(clock.get().t);
const at = (k: Kind, s: number, out: number, lift = 0): Vec3 => {
  const d = DOMAINS.find((x) => x.kind === k && Math.sign(x.c.x) === s)!;
  return [d.c.x + s * out, d.c.y + lift, 10];
};

export function AntibodyStudyScene() {
  const lang = useLang();
  const g = useRef<THREE.Group>(null);
  const now = useSyncExternalStore(clock.subscribe, nowSnap, () => -1);
  const named = useSyncExternalStore(clock.subscribe, namedSnap, () => AB_PARTS.length);
  useFrame(() => {
    const t = clock.get().t;
    if (g.current) g.current.rotation.y = Math.sin(t * 0.25) * 0.35;
    // the part named now bright, the rest dimmed
    const any = anyLit(t);
    const m = materials();
    for (const k of KINDS) {
      const my = litOf(k, t);
      m.domain[k].color.setScalar(1 + 0.8 * my - 0.62 * any * (1 - my));
    }
    const ss = abPartAt(2, t);
    m.bridge.emissiveIntensity = 0.5 + 1.2 * ss - 0.35 * any * (1 - ss);
  });
  return (
    <group>
      <group ref={g}>
        <Pick id="antibody">
          {KINDS.map((k) => (
            <Domain key={k} kind={k} />
          ))}
        </Pick>
        <Pick id="disulfide">
          <Bridges />
        </Pick>
        {named > 0 && <Label id="heavychain" at={at("ch2", 1, 16)} />}
        {named > 1 && <Label id="lightchain" at={at("cl", -1, 18)} />}
        {named > 2 && <Label id="disulfide" at={[10, 9, 12]} />}
        {named > 3 && <Label id="variable" at={at("vl", -1, 16, 12)} />}
        {named > 4 && <Label id="constant" at={at("ch3", -1, 16, -6)} />}
      </group>
      <Word at={[0, -102, 0]} text={tx(now >= 0 ? CAPTION[now] : W.whole, lang)} color={now >= 0 ? CAPTION_COLOR[now] : "#e5e5ea"} h={9} />
    </group>
  );
}
