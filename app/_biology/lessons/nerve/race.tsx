"use client";
// The nerve message — the propagation (a diagram, not to scale; along the fibres 1 unit = 1 mm). First a bare fibre:
// the active zone (charges reversed) and the resting zone ahead are joined by local currents, which depolarise it to the
// threshold — the impulse moves on zone by zone; the zone behind is refractory, so it cannot go back. Then a myelinated
// fibre: the myelin insulates, the currents run from one node of Ranvier to the next and the impulse jumps (saltatory
// conduction). Then both are stimulated together and race; two recording electrodes 30 mm apart give the delay and so
// the speed (about 1 m/s and 100 m/s; the myelinated one is shown slowed far more, the counters give the real times).

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { Instances, MovingLabel, Pen, TextPool, Texts, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { AXON_COLOR, REC_COLOR } from "./bench";
import { bareFrontAt, FIBRE, myelAt, NODES, PROP_END, PROP_R, PROP_STIM, propLayout, RACE_SHOT, raceMsAt, SHEATHS, span } from "./timing";

export const BARE_COLOR = AXON_COLOR;
export const MYELIN_COLOR = "#dfe6ff";
export const NODE_COLOR = "#64d2ff";
export const AP_GLOW = "#9fe6ff";
export const REFRACTORY_COLOR = "#5e5ce6";
export const CURRENT_COLOR = "#ffe066";
const PLUS = "#ff9f6a";
const MINUS = "#7ab8ff";

/** the radii: the bare fibre, the myelinated fibre's axon and its sheaths */
export const R_BARE = 2.2;
export const R_AX = 1.1;
export const R_SH = 2.7;
export const SH_LEN = 8.2;
/** the fibres' centre on the screen (the window opens on the left) */
const CX = -1;
const LEN = FIBRE.to - FIBRE.from;
const MID = (FIBRE.from + FIBRE.to) / 2;

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

/** a myelin sheath (a Schwann cell wound round the axon): a long cushion, rounded at both ends, along x */
export function sheathGeometry(len = SH_LEN, r = R_SH, inner = R_AX + 0.05) {
  const h = len / 2;
  const pts: THREE.Vector2[] = [];
  const e = 0.9;
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(inner + (r - inner) * Math.sin(a), -h + e * (1 - Math.cos(a))));
  }
  pts.push(new THREE.Vector2(r, h - e));
  for (let i = 8; i >= 0; i--) {
    const a = (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(inner + (r - inner) * Math.sin(a), h - e * (1 - Math.cos(a))));
  }
  const g = new THREE.LatheGeometry(pts, 40);
  g.rotateZ(-Math.PI / 2);
  return g;
}

// ── the parts changed every frame ──
let mats: {
  active: THREE.MeshBasicMaterial;
  refr: THREE.MeshBasicMaterial;
  nodes: THREE.MeshBasicMaterial[];
  spark: [THREE.SpriteMaterial, THREE.SpriteMaterial];
  tips: [THREE.MeshStandardMaterial[], THREE.MeshStandardMaterial[]];
} | null = null;
function raceMats() {
  if (!mats) {
    const band = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const spark = () => new THREE.SpriteMaterial({ map: dotTexture(), color: "#fff2a8", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const tip = () => new THREE.MeshStandardMaterial({ color: REC_COLOR, emissive: REC_COLOR, emissiveIntensity: 0.3, transparent: true, opacity: 0.75 });
    mats = {
      active: band(AP_GLOW, 0.55),
      refr: band(REFRACTORY_COLOR, 0.4),
      nodes: NODES.map(() => band(NODE_COLOR, 0)),
      spark: [spark(), spark()],
      tips: [
        [tip(), tip()],
        [tip(), tip()],
      ],
    };
  }
  return mats;
}

const beads = new Pen(null);
const charges = new Texts();
const words = new Texts();
const W3 = new THREE.Vector3();

/** where a point of a fibre (x along it, y across, z) is in the scene, the fibre laid out at height y0 and scale s */
function world(x: number, y: number, z: number, y0: number, s: number, out = W3) {
  return out.set(CX + s * x, y0 + s * y, s * z);
}

/** the local currents: two loops (above and below the axis) from x a to x b, inside along r1 and outside along r2, the
 *  beads running forward inside and back outside */
function loops(a: number, b: number, r1: number, r2: number, t: number, y0: number, s: number, n: number, k: number) {
  const cx = (a + b) / 2;
  const rx = (b - a) / 2;
  const cy = (r1 + r2) / 2;
  const ry = (r2 - r1) / 2;
  for (let i = 0; i < n; i++) {
    const th = -Math.PI / 2 + ((i / n) * Math.PI * 2 + t * 2.4);
    // each bead a little comet: its tail behind shows which way the current runs
    for (const [back, r] of [
      [0, 0.26],
      [0.07, 0.18],
      [0.14, 0.11],
    ]) {
      const x = cx + rx * Math.cos(th - back * (6 / (rx + ry)));
      const y = cy + ry * Math.sin(th - back * (6 / (rx + ry)));
      for (const side of [1, -1]) {
        world(x, side * y, 0.3, y0, s);
        beads.ball([W3.x, W3.y, W3.z], r * s * k, CURRENT_COLOR);
      }
    }
  }
}

/** two silver wires touching the fibre from above at x (the stimulating electrodes) and their spark */
function StimWires({ x, r, spark }: { x: number; r: number; spark: THREE.SpriteMaterial }) {
  return (
    <group position={[x, 0, 0]}>
      {[-0.7, 0.7].map((dx) => (
        <mesh key={dx} position={[dx * 1.25, r + 2.1, 0.4]} rotation={[0, 0, dx * 0.22]}>
          <cylinderGeometry args={[0.1, 0.1, 4.2, 8]} />
          <meshStandardMaterial color="#e5e5ea" metalness={0.6} roughness={0.3} emissive="#e5e5ea" emissiveIntensity={0.15} />
        </mesh>
      ))}
      <sprite position={[0, r + 0.3, 1]} scale={[4, 4, 1]} material={spark} renderOrder={8} />
    </group>
  );
}

/** a recording electrode: a glass pipette coming down onto the fibre at x */
function RecTip({ x, r, mat, name }: { x: number; r: number; mat: THREE.Material; name: string }) {
  return (
    <group position={[x, r, 0.2]}>
      <mesh position={[0, 0.6, 0]} material={mat}>
        <cylinderGeometry args={[0.12, 0.02, 1.2, 10]} />
      </mesh>
      <mesh position={[0, 2.6, 0]} material={mat}>
        <cylinderGeometry args={[0.32, 0.12, 2.8, 12]} />
      </mesh>
      <Word at={[0, 4.9, 0]} text={name} color={REC_COLOR} h={1.4} />
    </group>
  );
}

const snapStep = () => {
  const t = clock.get().t;
  for (const id of ["speed", "race", "saltatory"]) if (t >= span(id).start) return id;
  return "local";
};

export function RaceScene() {
  const lang = useLang();
  const step = useSyncExternalStore(clock.subscribe, snapStep, () => "local");
  const MR = raceMats();
  const bare = useRef<THREE.Group>(null);
  const myel = useRef<THREE.Group>(null);
  const active = useRef<THREE.Mesh>(null);
  const refr = useRef<THREE.Mesh>(null);
  const bareRim = useMemo(() => glowMaterial({ color: BARE_COLOR, power: 2.0, strength: 0.8, base: 0.05 }), []);
  const axRim = useMemo(() => glowMaterial({ color: BARE_COLOR, power: 2.0, strength: 0.8, base: 0.06 }), []);
  const fill = useMemo(() => new THREE.MeshStandardMaterial({ color: BARE_COLOR, emissive: BARE_COLOR, emissiveIntensity: 0.15, transparent: true, opacity: 0.14, depthWrite: false }), []);
  const sheathMat = useMemo(() => new THREE.MeshStandardMaterial({ color: MYELIN_COLOR, emissive: MYELIN_COLOR, emissiveIntensity: 0.12, roughness: 0.5, transparent: true, opacity: 0.5, depthWrite: false }), []);
  const sheathRim = useMemo(() => glowMaterial({ color: MYELIN_COLOR, power: 2.6, strength: 0.6, base: 0.02 }), []);
  const sheath = useMemo(() => sheathGeometry(), []);
  const showRec = step === "race" || step === "speed";

  useFrame(({ camera }) => {
    const t = clock.get().t;
    const M = raceMats();
    const L = propLayout(t);
    charges.toward.copy(camera.position).normalize();
    words.toward.copy(charges.toward);
    if (bare.current) {
      bare.current.visible = L.bare.show > 0.01;
      bare.current.position.set(CX, L.bare.y, 0);
      bare.current.scale.setScalar(L.bare.s);
    }
    if (myel.current) {
      myel.current.visible = L.myel.show > 0.01;
      myel.current.position.set(CX, L.myel.y, 0);
      myel.current.scale.setScalar(L.myel.s);
    }
    const inLocal = t < span("local").end;
    const inSalt = t >= span("saltatory").start && t < span("saltatory").end;
    // the bare fibre: the active zone (5 mm behind the front), the refractory zone behind it
    const xf = bareFrontAt(t);
    const band = (m: THREE.Mesh | null, a: number, b: number) => {
      if (!m) return;
      const lo = Math.max(FIBRE.from, a);
      const hi = Math.min(FIBRE.to, b);
      m.visible = xf !== null && hi > lo;
      m.position.x = (lo + hi) / 2;
      m.scale.set(1, Math.max(1e-3, hi - lo), 1);
    };
    band(active.current, (xf ?? 0) - 5, xf ?? 0);
    band(refr.current, (xf ?? 0) - 12.5, (xf ?? 0) - 5);
    if (xf !== null && inLocal) {
      // the charges: + outside and − inside, reversed in the active zone
      for (let x = -29; x <= 27.5; x += 2.8) {
        const on = x >= xf - 5 && x <= xf;
        for (const side of [1, -1]) {
          world(x, side * (R_BARE + 0.95), 0.6, L.bare.y, L.bare.s);
          charges.put(on ? "−" : "+", W3, 1.15, on ? MINUS : PLUS, 0.6);
          world(x, side * (R_BARE - 0.85), 0.6, L.bare.y, L.bare.s);
          charges.put(on ? "+" : "−", W3, 1.0, on ? PLUS : MINUS, 0.6);
        }
      }
      if (xf < PROP_END + 2) loops(xf - 2.5, xf + 3.5, R_BARE - 1.0, R_BARE + 1.5, t, L.bare.y, L.bare.s, 10, 1);
    } else if (inLocal) {
      for (let x = -29; x <= 27.5; x += 2.8)
        for (const side of [1, -1]) {
          world(x, side * (R_BARE + 0.95), 0.6, L.bare.y, L.bare.s);
          charges.put("+", W3, 1.15, PLUS, 0.6);
          world(x, side * (R_BARE - 0.85), 0.6, L.bare.y, L.bare.s);
          charges.put("−", W3, 1.0, MINUS, 0.6);
        }
    }
    // the myelinated fibre: the node firing lit, the one before refractory; the currents run to the next node
    const my = myelAt(t);
    M.nodes.forEach((m, j) => {
      if (j === my.node) {
        m.color.set(AP_GLOW);
        m.opacity = 0.95 - 0.45 * my.u;
      } else if (j === my.node - 1) {
        m.color.set(REFRACTORY_COLOR);
        m.opacity = 0.45;
      } else m.opacity = 0;
    });
    if (inSalt) {
      NODES.forEach((x, j) => {
        const on = j === my.node && my.u < 0.75;
        for (const side of [1, -1]) {
          world(x, side * (R_AX + 0.95), 0.6, L.myel.y, L.myel.s);
          charges.put(on ? "−" : "+", W3, 1.05, on ? MINUS : PLUS, 0.6);
          world(x, side * (R_AX - 0.55), 0.6, L.myel.y, L.myel.s);
          charges.put(on ? "+" : "−", W3, 0.85, on ? PLUS : MINUS, 0.6);
        }
      });
      if (my.node >= 0 && my.node < NODES.length - 1 && my.u > 0.12) loops(NODES[my.node], NODES[my.node + 1], R_AX - 0.5, R_SH + 0.75, t, L.myel.y, L.myel.s, 18, Math.min(1, (my.u - 0.12) * 6));
    }
    // the shocks
    const l = span("local");
    const s = span("saltatory");
    const flash = (t0: number) => (t >= t0 && t < t0 + 0.35 ? 1 - (t - t0) / 0.35 : 0);
    M.spark[0].opacity = Math.max(flash(l.start + 1.5), flash(RACE_SHOT));
    M.spark[1].opacity = Math.max(flash(s.start + 1.5), flash(RACE_SHOT));
    // the recording electrodes light as the impulse passes; the counters
    PROP_R.forEach((x, i) => {
      M.tips[0][i].emissiveIntensity = xf !== null && xf >= x && xf - x < 5 ? 1.4 : 0.3;
      M.tips[1][i].emissiveIntensity = my.x !== null && my.node === NODES.indexOf(x) && my.u < 0.6 ? 1.4 : 0.3;
    });
    const ms = raceMsAt(t);
    if (ms) {
      world(PROP_END - 3, R_BARE + 4.2, 0.5, L.bare.y, L.bare.s);
      words.put(`t = ${ms.bare.toFixed(0)} ms`, W3, 1.3, BARE_COLOR, 0.4);
      world(PROP_END - 3, -R_SH - 2.0, 0.5, L.myel.y, L.myel.s);
      words.put(`t = ${ms.myel.toFixed(2)} ms`, W3, 1.3, NODE_COLOR, 0.4);
    }
    if (t >= span("speed").start) {
      world((PROP_R[0] + PROP_R[1]) / 2, -R_BARE - 2.0, 0.5, L.bare.y, L.bare.s);
      words.put("d = 30 mm   Δt = 30 ms   ≈ 1 m/s", W3, 1.25, BARE_COLOR, 0.4);
      world((PROP_R[0] + PROP_R[1]) / 2, -R_SH - 4.6, 0.5, L.myel.y, L.myel.s);
      words.put("d = 30 mm   Δt = 0.3 ms   ≈ 100 m/s", W3, 1.25, NODE_COLOR, 0.4);
    }
    beads.done();
    charges.done();
    words.done();
  });

  // the labels that follow the impulse on the bare fibre
  const currentAt = (t: number, out: THREE.Vector3) => world((bareFrontAt(t) ?? 0) + 0.5, R_BARE + 1.6, 0.5, 0, 1, out);
  const refrAt = (t: number, out: THREE.Vector3) => world((bareFrontAt(t) ?? 0) - 8.7, -R_BARE - 0.2, 0.5, 0, 1, out);
  return (
    <group>
      {/* the bare fibre */}
      <group ref={bare}>
        <Pick id="bareaxon">
          <mesh position={[MID, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={fill}>
            <cylinderGeometry args={[R_BARE, R_BARE, LEN, 40, 1, true]} />
          </mesh>
          <mesh position={[MID, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={bareRim}>
            <cylinderGeometry args={[R_BARE, R_BARE, LEN, 40, 1, true]} />
          </mesh>
        </Pick>
        <Pick id="actionpotential">
          <mesh ref={active} rotation={[0, 0, Math.PI / 2]} material={MR.active} visible={false} renderOrder={3}>
            <cylinderGeometry args={[R_BARE + 0.12, R_BARE + 0.12, 1, 40, 1, true]} />
          </mesh>
        </Pick>
        <Pick id="refractory">
          <mesh ref={refr} rotation={[0, 0, Math.PI / 2]} material={MR.refr} visible={false} renderOrder={3}>
            <cylinderGeometry args={[R_BARE + 0.1, R_BARE + 0.1, 1, 40, 1, true]} />
          </mesh>
        </Pick>
        <Pick id="stimelectrodes">
          <StimWires x={PROP_STIM} r={R_BARE} spark={MR.spark[0]} />
        </Pick>
        {showRec && (
          <Pick id="recelectrode">
            {PROP_R.map((x, i) => (
              <RecTip key={i} x={x} r={R_BARE} mat={MR.tips[0][i]} name={`R${i + 1}`} />
            ))}
          </Pick>
        )}
      </group>
      {/* the myelinated fibre */}
      <group ref={myel} visible={false}>
        <Pick id="myelinatedaxon">
          <mesh position={[MID, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={fill}>
            <cylinderGeometry args={[R_AX, R_AX, LEN, 32, 1, true]} />
          </mesh>
          <mesh position={[MID, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={axRim}>
            <cylinderGeometry args={[R_AX, R_AX, LEN, 32, 1, true]} />
          </mesh>
        </Pick>
        <Pick id="myelin">
          {SHEATHS.map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <mesh geometry={sheath} material={sheathMat} />
              <mesh geometry={sheath} material={sheathRim} scale={1.01} />
            </group>
          ))}
        </Pick>
        <Pick id="node">
          {NODES.map((x, j) => (
            <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={MR.nodes[j]} renderOrder={3}>
              <cylinderGeometry args={[R_AX + 0.3, R_AX + 0.3, 1.6, 32, 1, true]} />
            </mesh>
          ))}
        </Pick>
        <Pick id="stimelectrodes">
          <StimWires x={PROP_STIM} r={R_SH - 1.2} spark={MR.spark[1]} />
        </Pick>
        {showRec && (
          <Pick id="recelectrode">
            {PROP_R.map((x, i) => (
              <RecTip key={i} x={x} r={R_AX + 0.2} mat={MR.tips[1][i]} name={`R${i + 1}`} />
            ))}
          </Pick>
        )}
      </group>
      <Pick id="localcurrent">
        <Instances tinted kind="ball" max={260} pen={beads} emissive={0.9} />
      </Pick>
      <TextPool max={96} pool={charges} />
      <TextPool max={6} pool={words} />
      <Word at={[1, -14, 6]} text={tx(CAPTION[step], lang)} color={STEP_COLOR[step]} h={1.25} />
      {step === "local" && (
        <>
          <Label id="bareaxon" side="below" at={[CX - 25, -R_BARE - 1.5, 0.5]} />
          <MovingLabel id="localcurrent" side="above" where={currentAt} />
          <MovingLabel id="refractory" side="below" where={refrAt} />
        </>
      )}
      {step === "saltatory" && (
        <>
          <Label id="myelin" side="above" at={[CX + SHEATHS[2], R_SH + 0.2, 0.5]} />
          <Label id="node" side="below" at={[CX + NODES[3], -R_AX - 0.3, 0.8]} />
          <Label id="myelinatedaxon" side="below" at={[CX - 25, -R_SH - 0.2, 0.5]} />
        </>
      )}
      {showRec && (
        <>
          <Label id="bareaxon" side="below" at={[CX - 0.85 * 24, 7.5 - 0.85 * R_BARE - 0.2, 0.5]} />
          <Label id="myelinatedaxon" side="below" at={[CX - 0.85 * 24, -5.5 - 0.85 * R_SH - 0.2, 0.5]} />
        </>
      )}
    </group>
  );
}

const CAPTION: Record<string, Tx> = {
  local: { en: "Local currents depolarise the zone ahead to the threshold; the zone behind is refractory", fr: "Des courants locaux dépolarisent la zone voisine jusqu'au seuil ; la zone en arrière est réfractaire", ar: "تزيل التيارات المحلية استقطاب المنطقة المجاورة حتى العتبة؛ المنطقة الخلفية في فترة استعصاء" },
  saltatory: { en: "Myelin insulates: the currents run from node to node and the impulse jumps", fr: "La myéline isole : les courants vont d'un nœud à l'autre et l'influx saute", ar: "النخاعين عازل: تمر التيارات من عقدة إلى أخرى فتقفز السيالة" },
  race: { en: "Same shock, same distance: the myelinated fibre arrives long before", fr: "Même choc, même distance : la fibre myélinisée arrive bien avant", ar: "نفس الصدمة ونفس المسافة: يصل الليف النخاعيني قبل الآخر بكثير" },
  speed: { en: "Speed = distance ÷ delay: about 1 m/s without myelin, about 100 m/s with it", fr: "Vitesse = distance ÷ délai : environ 1 m/s sans myéline, environ 100 m/s avec", ar: "السرعة = المسافة ÷ مدة التأخر: حوالي 1 m/s دون نخاعين وحوالي 100 m/s معه" },
};
const STEP_COLOR: Record<string, string> = { local: CURRENT_COLOR, saltatory: NODE_COLOR, race: "#f5f5f7", speed: "#f5f5f7" };
