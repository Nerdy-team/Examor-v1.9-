"use client";
// Drugs and the synapse — the pain pathway on the see-through leg and the spinal cord of the first lessons (a diagram,
// not to scale). A pin pricks the shin; the pain receptors (free nerve endings) send impulses along the pain fibre, up the
// leg and the nerve, through the dorsal root (its cell body in the ganglion) into the dorsal horn. There it passes the
// message to a relay neuron that crosses over and climbs to the brain, where the pain area lights. A magnifier shows the
// dorsal horn: the pain fibre's button, the relay neuron under it, and an enkephalin neuron's button resting on it; a
// message coming down from the brain sets the enkephalin neuron to work and fewer impulses pass.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { Instances, Pen, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { BODY_S, CORD, cw, GANGLION, INSET_R, KNEE } from "../nerve/leg";
import { LegAndCord } from "../nerve/reflex";
import { brainGeometry } from "../self/anatomy";
import { brainAt, enkAt, impulsesAt, pinAt, span, synapseAt } from "./timing";

export const PAIN_COLOR = "#ffcc00";
export const RELAY_COLOR = "#bf5af2";
export const ENK_COLOR = "#30d5c8";
export const BRAIN_COLOR = "#f2a7bc";
export const PIN_COLOR = "#d1d1d6";

// ── where things are (the leg's and the cord's own numbers, from the first lesson) ──
/** the pin's tip in the skin of the shin, and the way it comes in (from the front, a little from below) */
const PIN_TIP: Vec3 = [KNEE[0] + 4.35, KNEE[1] - 16, 0.8];
const PIN_DIR = new THREE.Vector3(1, -0.18, 0.12).normalize();
const PIN_LEN = 9;
/** the free nerve endings under the pricked skin */
const ENDING: Vec3 = [KNEE[0] + 3.1, KNEE[1] - 15.6, 1.4];
const ENDINGS: Vec3[] = [
  [KNEE[0] + 4.2, KNEE[1] - 14.6, 1.0],
  [KNEE[0] + 4.3, KNEE[1] - 15.7, 1.6],
  [KNEE[0] + 4.1, KNEE[1] - 16.9, 0.9],
  [KNEE[0] + 3.8, KNEE[1] - 17.6, 1.9],
];
/** the cells in the dorsal horn (on the cord's cut) */
export const HORN: Vec3 = cw(3.05, 3.55);
const RELAY_BODY: Vec3 = cw(2.55, 2.75);
const ENK_BODY: Vec3 = cw(1.45, 4.5);
/** the pain fibre: from the skin, up the shank and the thigh with the nerve, into the cord by the dorsal root */
export const PAIN_PATH: Vec3[] = [
  ENDING,
  [KNEE[0] + 3.0, KNEE[1] - 9, 1.6],
  [KNEE[0] + 2.4, KNEE[1] - 2.5, 1.9],
  [KNEE[0] - 6, KNEE[1] + 3.4, 2.3],
  [-6, 12.6, 2.45],
  [-14, 13.15, 2.5],
  [-21, 13.55, 2.5],
  [-27.2, 14.5, 2.75],
  [-32.0, 18.4, 3.05],
  cw(15.1, 2.1, 3.4),
  cw(13.8, 4.7, 3.55),
  cw(11.8, 6.05, 3.75),
  cw(9.4, 6.45, 3.95),
  cw(6.9, 5.4, 5.1),
  cw(4.5, 4.4),
  HORN,
];
/** the relay neuron's axon: it crosses to the other side, climbs in the white matter, leaves the cut for the brain */
const BRAIN_AT: Vec3 = [-80, 46, 0];
const PAIN_AREA: Vec3 = [-80.5, 53.4, 2.6];
export const RELAY_PATH: Vec3[] = [RELAY_BODY, cw(1.3, 1.5), cw(-0.7, 0.35), cw(-3.8, -0.35), cw(-6.8, -0.5, 5.5), cw(-9.2, 3.4, 5.8), [-71.5, 31.5, 6.2], [-77, 36.5, 5], [-79.5, 41.5, 3.2], [-80, 47, 2.8], PAIN_AREA];
/** the fibre coming down from the brainstem to the enkephalin neuron */
export const DOWN_PATH: Vec3[] = [[-78.2, 38.6, 3.8], [-70, 33.5, 5.6], cw(-1.6, 8.6), cw(0.4, 6.4), ENK_BODY];
/** the magnifier over the dorsal horn: its centre and radius, and what is inside (its own numbers, ×4) */
const BUB: Vec3 = [-25, 41, 6];
const BUB_R = 10;
const B_PAIN: Vec3[] = [[11.5, -3.2, 0], [6.5, -1.6, 0.2], [3.4, -0.2, 0.3], [1.4, 0.3, 0.3]];
const B_PAIN_BULB: Vec3 = [1.1, 0.35, 0.3];
const B_RELAY_SOMA: Vec3 = [-4.6, -4.6, 0];
const B_RELAY_DEN: Vec3[] = [B_RELAY_SOMA, [-2.4, -2.7, 0.1], [0.2, -1.55, 0.2]];
const B_RELAY_AXON: Vec3[] = [B_RELAY_SOMA, [-7.6, -5.6, 0], [-10.8, -4.2, 0]];
const B_ENK: Vec3[] = [[-2.6, 10.6, 0], [-1.6, 6.2, 0.2], [0, 3.6, 0.3], [0.7, 2.55, 0.3]];
const B_ENK_BULB: Vec3 = [0.85, 2.25, 0.3];
const bub = (p: Vec3): Vec3 => [BUB[0] + p[0], BUB[1] + p[1], BUB[2] + p[2]];

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}
const curves = new Map<string, THREE.CatmullRomCurve3>();
function curveOf(pts: Vec3[], key: string) {
  let c = curves.get(key);
  if (!c) curves.set(key, (c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal")));
  return c;
}
const tube = (pts: Vec3[], key: string, r: number, n = 200) => new THREE.TubeGeometry(curveOf(pts, key), n, r, 7, false);

// ── the materials lit in the frame loop (made once) ──
interface Mats {
  pain: THREE.MeshStandardMaterial;
  relay: THREE.MeshStandardMaterial;
  enk: THREE.MeshStandardMaterial;
  area: THREE.SpriteMaterial;
  syn: THREE.SpriteMaterial;
}
let mats: Mats | null = null;
function painMats(): Mats {
  if (mats) return mats;
  const neuron = (c: string) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.4 });
  const spot = (c: string) => new THREE.SpriteMaterial({ map: dotTexture(), color: c, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 });
  mats = { pain: neuron(PAIN_COLOR), relay: neuron(RELAY_COLOR), enk: neuron(ENK_COLOR), area: spot("#ff8a3d"), syn: spot("#fff3b0") };
  return mats;
}

const glows = new Pen(null);
const zoom = new Pen(null);
const P = new THREE.Vector3();
const PIN_Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), PIN_DIR);

/** the pin: a steel shaft with a round head, sliding in and out along its line */
function Pin() {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const k = pinAt(clock.get().t);
    if (!ref.current) return;
    const back = 3.2 + (1 - k) * 4;
    ref.current.position.set(PIN_TIP[0] + PIN_DIR.x * back, PIN_TIP[1] + PIN_DIR.y * back, PIN_TIP[2] + PIN_DIR.z * back);
  });
  return (
    <Pick id="pin">
      <group ref={ref} quaternion={PIN_Q}>
        <mesh position={[0, PIN_LEN / 2 - 3.2, 0]}>
          <cylinderGeometry args={[0.16, 0.02, PIN_LEN, 10]} />
          <meshStandardMaterial color={PIN_COLOR} emissive={PIN_COLOR} emissiveIntensity={0.45} metalness={0.6} roughness={0.25} />
        </mesh>
        <mesh position={[0, PIN_LEN - 3.2 + 0.5, 0]}>
          <sphereGeometry args={[0.85, 20, 14]} />
          <meshStandardMaterial color="#ff453a" emissive="#ff453a" emissiveIntensity={0.5} roughness={0.35} />
        </mesh>
      </group>
    </Pick>
  );
}

const snap = () => {
  const t = clock.get().t;
  for (const id of ["control", "relay", "ascend"]) if (t >= span(id).start) return id;
  return "prick";
};

export function PainScene() {
  const lang = useLang();
  const step = useSyncExternalStore(clock.subscribe, snap, () => "control");
  const g = useMemo(
    () => ({
      pain: tube(PAIN_PATH, "pain", 0.2, 320),
      relay: tube(RELAY_PATH, "relay", 0.18),
      down: tube(DOWN_PATH, "down", 0.14),
      endings: ENDINGS.map((e, i) => tube([ENDING, [(ENDING[0] + e[0]) / 2, (ENDING[1] + e[1]) / 2 + 0.2, (ENDING[2] + e[2]) / 2], e], `end${i}`, 0.09, 12)),
      bPain: tube(B_PAIN.map(bub), "bpain", 0.55, 40),
      bRelayDen: tube(B_RELAY_DEN.map(bub), "brden", 0.42, 30),
      bRelayAxon: tube(B_RELAY_AXON.map(bub), "braxon", 0.5, 30),
      bEnk: tube(B_ENK.map(bub), "benk", 0.42, 40),
    }),
    [],
  );
  const brain = useMemo(() => brainGeometry(), []);
  const brainRim = useMemo(() => glowMaterial({ color: BRAIN_COLOR, power: 2, strength: 0.75, base: 0.04 }), []);
  const disk = useMemo(() => new THREE.MeshBasicMaterial({ color: "#07080c", transparent: true, opacity: 0.94, depthWrite: false }), []);
  const ring = useMemo(() => new THREE.MeshBasicMaterial({ color: "#5ac8fa", transparent: true, opacity: 0.55 }), []);
  const M = painMats();
  const areaRef = useRef<THREE.Sprite>(null);
  const coreRef = useRef<THREE.Sprite>(null);
  const synRef = useRef<THREE.Sprite>(null);
  useFrame(() => {
    const t = clock.get().t;
    const S = painMats();
    const now = impulsesAt(t);
    const pc = curveOf(PAIN_PATH, "pain");
    for (const f of now.pain) glows.ball(pc.getPointAt(f, P).toArray() as Vec3, 0.55, "#ffffff");
    const rc = curveOf(RELAY_PATH, "relay");
    for (const f of now.relay) glows.ball(rc.getPointAt(f, P).toArray() as Vec3, 0.5, "#f3d1ff");
    const dc = curveOf(DOWN_PATH, "down");
    for (const f of now.down) glows.ball(dc.getPointAt(f, P).toArray() as Vec3, 0.45, "#c9fff8");
    // in the magnifier: the impulses' last stretch on the pain fibre, then the relay neuron's first
    const bp = curveOf(B_PAIN.map(bub), "bpain");
    for (const f of now.pain) if (f > 0.93) glows.ball(bp.getPointAt((f - 0.93) / 0.07, P).toArray() as Vec3, 0.75, "#ffffff");
    const ba = curveOf(B_RELAY_AXON.map(bub), "braxon");
    for (const f of now.relay) if (f < 0.06) glows.ball(ba.getPointAt(f / 0.06, P).toArray() as Vec3, 0.7, "#f3d1ff");
    const be = curveOf(B_ENK.map(bub), "benk");
    for (const f of now.down) if (f > 0.8) glows.ball(be.getPointAt((f - 0.8) / 0.2, P).toArray() as Vec3, 0.6, "#c9fff8");
    glows.done();
    // the zoom lines from the dorsal horn to the magnifier
    for (const a of [2.2, -0.75]) zoom.stick(HORN, [BUB[0] + BUB_R * Math.cos(a), BUB[1] + BUB_R * Math.sin(a), BUB[2] - 0.6], 0.06, "#5ac8fa");
    zoom.done();
    const syn = synapseAt(t);
    const enk = enkAt(t);
    S.pain.emissiveIntensity = 0.35 + (now.pain.length ? 0.5 : 0);
    S.relay.emissiveIntensity = 0.35 + (now.relay.length ? 0.5 : 0) + 0.6 * syn;
    S.enk.emissiveIntensity = 0.35 + 0.9 * enk + (now.down.length ? 0.4 : 0);
    S.syn.opacity = syn;
    if (synRef.current) synRef.current.scale.setScalar(2 + 3 * syn);
    const b = brainAt(t);
    S.area.opacity = b;
    if (areaRef.current) areaRef.current.scale.setScalar(7 + 9 * b);
    if (coreRef.current) coreRef.current.scale.setScalar(2.5 + 3 * b);
  });
  return (
    <group>
      <LegAndCord />
      <Pin />
      <Pick id="nociceptor">
        {g.endings.map((geo, i) => (
          <mesh key={i} geometry={geo} material={M.pain} />
        ))}
      </Pick>
      <Pick id="painfibre">
        <mesh geometry={g.pain} material={M.pain} />
        {/* its cell body in the ganglion, on its short stalk */}
        <mesh position={BODY_S} scale={0.6} material={M.pain}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
        <mesh position={[(BODY_S[0] + GANGLION[0]) / 2, (BODY_S[1] + GANGLION[1] + 0.25) / 2, (BODY_S[2] + GANGLION[2]) / 2]} material={M.pain}>
          <cylinderGeometry args={[0.12, 0.12, 1.1, 6]} />
        </mesh>
      </Pick>
      <Pick id="relay">
        <mesh geometry={g.relay} material={M.relay} />
        <mesh position={RELAY_BODY} scale={0.5} material={M.relay}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
      </Pick>
      <Pick id="enkneuron">
        <mesh position={ENK_BODY} scale={0.42} material={M.enk}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
      </Pick>
      <Pick id="descending">
        <mesh geometry={g.down} material={M.enk} />
      </Pick>
      <Pick id="brain">
        <group position={BRAIN_AT} rotation={[0, Math.PI / 2, 0]} scale={7}>
          <mesh geometry={brain} position={[0, -15.35, -0.05]}>
            <meshStandardMaterial color={BRAIN_COLOR} emissive={BRAIN_COLOR} emissiveIntensity={0.12} transparent opacity={0.22} depthWrite={false} />
          </mesh>
          <mesh geometry={brain} position={[0, -15.35, -0.05]} material={brainRim} />
        </group>
      </Pick>
      <sprite ref={areaRef} position={PAIN_AREA} material={M.area} renderOrder={8} />
      <sprite ref={coreRef} position={PAIN_AREA} material={M.area} renderOrder={9} />
      {/* the magnifier over the dorsal horn */}
      <mesh position={[BUB[0], BUB[1], BUB[2] - 0.8]} material={disk} renderOrder={-1}>
        <circleGeometry args={[BUB_R, 72]} />
      </mesh>
      <mesh position={[BUB[0], BUB[1], BUB[2] - 0.75]} material={ring}>
        <ringGeometry args={[BUB_R - 0.1, BUB_R + 0.1, 96]} />
      </mesh>
      <mesh position={HORN} material={ring}>
        <ringGeometry args={[1.5, 1.68, 40]} />
      </mesh>
      <Instances tinted kind="stick" max={2} pen={zoom} emissive={0.6} />
      <Pick id="painfibre">
        <mesh geometry={g.bPain} material={M.pain} />
        <mesh position={bub(B_PAIN_BULB)} scale={1.35} material={M.pain}>
          <sphereGeometry args={[1, 24, 16]} />
        </mesh>
      </Pick>
      <Pick id="relay">
        <mesh geometry={g.bRelayDen} material={M.relay} />
        <mesh geometry={g.bRelayAxon} material={M.relay} />
        <mesh position={bub(B_RELAY_SOMA)} scale={2.2} material={M.relay}>
          <sphereGeometry args={[1, 24, 16]} />
        </mesh>
      </Pick>
      <Pick id="enkneuron">
        <mesh geometry={g.bEnk} material={M.enk} />
        <mesh position={bub(B_ENK_BULB)} scale={0.95} material={M.enk}>
          <sphereGeometry args={[1, 20, 14]} />
        </mesh>
      </Pick>
      <sprite ref={synRef} position={bub([0.6, -0.9, 1.2])} material={M.syn} renderOrder={8} />
      <Instances tinted kind="ball" max={120} pen={glows} emissive={1.1} />
      <Word at={[BUB[0], BUB[1] - BUB_R - 1.8, BUB[2]]} text={tx(W.horn, lang)} color="#c9d6ff" h={1.6} />
      <Word at={[CORD[0], CORD[1] - INSET_R - 1.8, 3]} text={tx(W.cord, lang)} color="#c9d6ff" h={1.6} />
      <Word at={[-20, -51, 6]} text={tx(W[step], lang)} color={STEP_COLOR[step]} h={2.2} />
      {step === "prick" && (
        <>
          <Label id="pin" side="right" at={[PIN_TIP[0] + PIN_DIR.x * 8, PIN_TIP[1] + PIN_DIR.y * 8 + 1, PIN_TIP[2]]} />
          <Label id="nociceptor" side="left" at={[ENDING[0] - 0.4, ENDING[1], ENDING[2]]} />
        </>
      )}
      {step === "ascend" && (
        <>
          <Label id="painfibre" side="below" at={[-10, 12.8, 2.6]} />
          <Label id="ganglion" at={[GANGLION[0], GANGLION[1] + 1.4, GANGLION[2]]} />
          <Label id="dorsalhorn" side="left" at={cw(-3.4, 4.6)} />
        </>
      )}
      {step === "relay" && (
        <>
          <Label id="relay" side="left" at={bub([B_RELAY_SOMA[0] - 2.4, B_RELAY_SOMA[1], 1])} />
          <Label id="brain" side="right" at={[BRAIN_AT[0] + 10.5, BRAIN_AT[1] + 1, 1]} />
        </>
      )}
      {step === "control" && (
        <>
          <Label id="enkneuron" side="right" at={bub([B_ENK_BULB[0] + 1.2, B_ENK_BULB[1] + 0.8, 1])} />
          <Label id="descending" side="right" at={[-68.5, 33, 5.8]} />
        </>
      )}
    </group>
  );
}

const T = (en: string, fr: string, ar: string): Tx => ({ en, fr, ar });
const W: Record<string, Tx> = {
  horn: T("Dorsal horn, magnified", "Corne dorsale, agrandie", "القرن الخلفي مكبرا"),
  cord: T("Spinal cord, magnified", "Moelle épinière, agrandie", "النخاع الشوكي مكبرا"),
  prick: T(
    "The pin stimulates the pain receptors (free nerve endings) in the skin: they send impulses",
    "L'épingle stimule les récepteurs de la douleur (terminaisons nerveuses libres) de la peau : ils émettent des influx",
    "ينبه الدبوس مستقبلات الألم (نهايات عصبية حرة) في الجلد: ترسل سيالات عصبية",
  ),
  ascend: T(
    "The impulses run along the pain fibre (a sensory neuron) and enter the cord by the dorsal root",
    "Les influx parcourent la fibre de la douleur (un neurone sensitif) et entrent dans la moelle par la racine dorsale",
    "تسري السيالات على ليف الألم (عصبون حسي) وتدخل النخاع عبر الجذر الخلفي",
  ),
  relay: T(
    "In the dorsal horn the pain fibre passes the message to a relay neuron, which climbs to the brain: pain is felt",
    "Dans la corne dorsale la fibre de la douleur transmet le message à un neurone relais qui monte au cerveau : la douleur est ressentie",
    "في القرن الخلفي ينقل ليف الألم الرسالة إلى عصبون ناقل يصعد إلى الدماغ: يحس بالألم",
  ),
  control: T(
    "From the brain a message comes down to an enkephalin neuron: fewer impulses pass to the relay neuron",
    "Du cerveau un message descend vers un neurone à enképhaline : moins d'influx passent au neurone relais",
    "تنزل رسالة من الدماغ إلى عصبون إنكيفاليني: تمر سيالات أقل إلى العصبون الناقل",
  ),
};
const STEP_COLOR: Record<string, string> = { prick: "#ffffff", ascend: PAIN_COLOR, relay: RELAY_COLOR, control: ENK_COLOR };
