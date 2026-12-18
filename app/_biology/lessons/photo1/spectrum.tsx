"use client";
// Photosynthesis, lesson 1 — the optical bench (1 unit = 1 cm): a lamp's white light through a slit, then (in the
// spectra's second step) through a cuvette of the crude extract, then a glass prism that spreads it into the visible
// spectrum on a white screen — violet bent the most, red the least. With the extract in the way, the violet-blue and the
// red go dark on the screen: the pigments hold them back. Above, a board draws the absorption spectrum. On the bench, the
// student's cuvette, wavelength and measures are shown instead.

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { Glow, type LitFn, glassMaterial } from "../photo/shared";
import { CAROTENE_COLOR, CHLA_COLOR, CHLB_COLOR, EXTRACT_COLOR, SOLVENT_COLOR } from "./chroma";
import { type BoardData, boardKey, drawBoard, makeBoard } from "./specBoard";
import { absorbance, L_MAX, L_MIN, type Pigment, wavelengthRGB } from "./spectra";
import { absorbView } from "./specState";

export const LAMP_COLOR = "#fff6d8";
export const PRISM_COLOR = "#dff3ff";
export const SCREEN_COLOR = "#f4f4f0";
/** the liquid in the cuvette, for each thing it can hold */
export const CUVETTE_LIQUID: Record<Pigment, string> = { solvent: SOLVENT_COLOR, extract: EXTRACT_COLOR, chla: CHLA_COLOR, chlb: CHLB_COLOR, caro: CAROTENE_COLOR };

const BEAM_Y = 8;
const LAMP_X = -25;
const SLIT_X = -19;
const CUV: Vec3 = [-13, 7.3, 0];
const CUV_REST: Vec3 = [-13, 1.8, 8];
const PRISM_X = -4;
/** the screen: its centre, its turn (its face toward the prism and the eye) */
const SCREEN: Vec3 = [12, BEAM_Y, 0];
const SCREEN_TURN = 0.7;
/** the spectrum on the screen: violet low (bent most), red high */
const Y_VIOLET = 3.6;
const Y_RED = 12.4;
const STRIP_W = 1.6;
const N = 90;
const BOARD: Vec3 = [-5, 15.2, -13];
const BOARD_W = 22;
const BOARD_H = 12;

const yOf = (l: number) => Y_VIOLET + ((l - L_MIN) / (L_MAX - L_MIN)) * (Y_RED - Y_VIOLET);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 32);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const std = (color: string, emissive = 0.1, roughness = 0.45) => <meshStandardMaterial color={color} roughness={roughness} emissive={color} emissiveIntensity={emissive} />;

/** the screen's face, in the world: a point at height y and sideways offset s */
const SCREEN_Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), SCREEN_TURN);
const onScreen = (y: number, s: number, out = new THREE.Vector3()) => out.set(-0.2, y - BEAM_Y, s).applyQuaternion(SCREEN_Q).add(new THREE.Vector3(...SCREEN));
const APEX = new THREE.Vector3(PRISM_X + 1, BEAM_Y, 0);
/** how much of the way from the screen back to the prism the fan stops */
const FAN_GAP = 0.04;

/** the light after the cuvette: what the liquid lets through of each wavelength (1 all, 0 nothing) */
const passed = (p: Pigment, inBeam: number, l: number) => 1 - inBeam * 0.93 * absorbance(p, l);

// changed every frame (made once, here)
let _fan: THREE.BufferGeometry | null = null;
let _strip: THREE.BufferGeometry | null = null;
/** the colours along the wavelengths (400 nm on the left), as a texture: what reaches the screen, and the fan */
const TEX_N = 150;
let _tex: { fan: THREE.DataTexture; strip: THREE.DataTexture } | null = null;
function textures() {
  if (_tex) return _tex;
  const make = () => {
    const t = new THREE.DataTexture(new Uint8Array(TEX_N * 4), TEX_N, 1);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  _tex = { fan: make(), strip: make() };
  return _tex;
}
let _beam2: THREE.MeshStandardMaterial | null = null;
let _liquid: THREE.MeshStandardMaterial | null = null;
let _board: ReturnType<typeof makeBoard> | null = null;
const board = () => (_board ??= makeBoard());
const beam2Material = () => (_beam2 ??= new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 1.2, transparent: true, opacity: 0.8, toneMapped: false }));
const liquidMaterial = () => (_liquid ??= new THREE.MeshStandardMaterial({ color: EXTRACT_COLOR, roughness: 0.15, transparent: true, opacity: 0.85, emissive: EXTRACT_COLOR, emissiveIntensity: 0.25 }));

/** the fan of colours from the prism to the screen: one thin triangle per step of wavelength */
function fan() {
  if (_fan) return _fan;
  // per step of wavelength: a triangle from the prism to the middle of the way (faint to full), then a quad on to just
  // short of the screen, fading out (where it meets the screen, the spectrum there shows the light)
  const pos = new Float32Array(N * 27);
  const uv = new Float32Array(N * 18);
  const col = new Float32Array(N * 27);
  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const MA = new THREE.Vector3();
  const MB = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const l0 = L_MIN + ((L_MAX - L_MIN) * i) / N;
    const l1 = L_MIN + ((L_MAX - L_MIN) * (i + 1)) / N;
    onScreen(yOf(l0), 0, A).lerp(APEX, FAN_GAP);
    onScreen(yOf(l1), 0, B).lerp(APEX, FAN_GAP);
    MA.copy(APEX).lerp(A, 0.6);
    MB.copy(APEX).lerp(B, 0.6);
    const u0 = i / N;
    const u1 = (i + 1) / N;
    const um = (i + 0.5) / N;
    const v = [APEX, MA, MB, MA, A, B, MA, B, MB];
    const us = [um, u0, u1, u0, u0, u1, u0, u1, u1];
    const k = [0.15, 1, 1, 1, 0.05, 0.05, 1, 0.05, 1];
    v.forEach((p, j) => {
      pos.set([p.x, p.y, p.z], i * 27 + j * 3);
      uv.set([us[j], 0.5], i * 18 + j * 2);
      col.set([k[j], k[j], k[j]], i * 27 + j * 3);
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  _fan = geo;
  return _fan;
}
/** the spectrum on the screen: a strip of quads, one per step of wavelength */
function strip() {
  if (_strip) return _strip;
  const pos = new Float32Array(N * 18);
  const uv = new Float32Array(N * 12);
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < N; i++) {
    const y0 = yOf(L_MIN + ((L_MAX - L_MIN) * i) / N);
    const y1 = yOf(L_MIN + ((L_MAX - L_MIN) * (i + 1)) / N);
    onScreen(y0, -STRIP_W / 2, v[0]);
    onScreen(y0, STRIP_W / 2, v[1]);
    onScreen(y1, STRIP_W / 2, v[2]);
    onScreen(y1, -STRIP_W / 2, v[3]);
    const q = [v[0], v[1], v[2], v[0], v[2], v[3]];
    q.forEach((p, k) => pos.set([p.x, p.y, p.z], i * 18 + k * 3));
    const u0 = i / N;
    const u1 = (i + 1) / N;
    uv.set([u0, 0.5, u0, 0.5, u1, 0.5, u0, 0.5, u1, 0.5, u1, 0.5], i * 12);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  _strip = geo;
  return _strip;
}

const C = new THREE.Color();

function Beams({ lit }: { lit?: LitFn }) {
  const last = useRef("");
  const cuv = useRef<THREE.Group>(null);
  useFrame(() => {
    const v = absorbView(clock.get().t);
    const g = cuv.current;
    if (g) {
      // into the light's way: up from the bench, over, down onto its stand
      const k = v.inBeam;
      const mid: Vec3 = [CUV[0], 12, 4];
      const a = k < 0.5 ? CUV_REST : mid;
      const b = k < 0.5 ? mid : CUV;
      const u = k < 0.5 ? k * 2 : (k - 0.5) * 2;
      g.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
    }
    const key = `${v.pigment}|${v.inBeam.toFixed(3)}`;
    if (key === last.current) return;
    last.current = key;
    liquidMaterial().color.set(CUVETTE_LIQUID[v.pigment]);
    liquidMaterial().emissive.set(CUVETTE_LIQUID[v.pigment]);
    const T = textures();
    const fd = T.fan.image.data as Uint8Array;
    const sd = T.strip.image.data as Uint8Array;
    // the light after the cuvette: the mean of what goes through, as one colour
    let r = 0;
    let gr = 0;
    let b = 0;
    for (let i = 0; i < TEX_N; i++) {
      const l = L_MIN + ((L_MAX - L_MIN) * (i + 0.5)) / TEX_N;
      const k = passed(v.pigment, v.inBeam, l);
      const [cr, cg, cb] = wavelengthRGB(l);
      r += cr * k;
      gr += cg * k;
      b += cb * k;
      fd.set([cr * k * 255, cg * k * 255, cb * k * 255, 255], i * 4);
      const ks = 0.08 + 0.92 * k;
      sd.set([cr * ks * 255, cg * ks * 255, cb * ks * 255, 255], i * 4);
    }
    T.fan.needsUpdate = true;
    T.strip.needsUpdate = true;
    const m = Math.max(r, gr, b, 1e-3);
    C.setRGB(r / m, gr / m, b / m);
    beam2Material().color.copy(C);
    beam2Material().emissive.copy(C);
  });
  const glass = useMemo(() => glassMaterial({ color: PRISM_COLOR, opacity: 0.22, rim: 1.2 }), []);
  const cuvGlass = useMemo(() => glassMaterial({ color: "#e6f6ff", opacity: 0.18, rim: 1.1, side: THREE.DoubleSide }), []);
  const beamLen1 = CUV[0] - 0.7 - (LAMP_X + 2.6);
  const beamLen2 = PRISM_X - 1.2 - (CUV[0] + 0.7);
  return (
    <group>
      {/* the lamp, its stand, and its slit */}
      <Pick id="whitelight">
        <Glow id="whitelight" lit={lit}>
          <mesh geometry={BOX} position={[LAMP_X, BEAM_Y, 0]} scale={[5, 4, 4]}>
            {std("#4a525c", 0.05, 0.35)}
          </mesh>
          <mesh geometry={CYL} position={[LAMP_X + 2.55, BEAM_Y, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1.4, 0.1, 1.4]}>
            <meshStandardMaterial color={LAMP_COLOR} emissive={LAMP_COLOR} emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
          <mesh geometry={CYL} position={[LAMP_X, BEAM_Y / 2 - 1, 0]} scale={[0.35, BEAM_Y - 2, 0.35]}>
            {std("#9aa3ad", 0.05, 0.3)}
          </mesh>
          <mesh geometry={BOX} position={[SLIT_X, BEAM_Y, 0]} scale={[0.3, 5, 5]}>
            {std("#2b3038", 0.05, 0.5)}
          </mesh>
          <mesh geometry={CYL} position={[SLIT_X, BEAM_Y / 2 - 1.25, 0]} scale={[0.3, BEAM_Y - 2.5, 0.3]}>
            {std("#9aa3ad", 0.05, 0.3)}
          </mesh>
          {/* white light, to the cuvette */}
          <mesh geometry={BOX} position={[LAMP_X + 2.6 + beamLen1 / 2, BEAM_Y, 0]} scale={[beamLen1, 0.35, 0.35]}>
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.4} transparent opacity={0.85} toneMapped={false} />
          </mesh>
        </Glow>
      </Pick>
      {/* the light after the cuvette, coloured by what goes through */}
      <mesh geometry={BOX} position={[CUV[0] + 0.7 + beamLen2 / 2, BEAM_Y, 0]} scale={[beamLen2, 0.35, 0.35]} material={beam2Material()} />
      {/* the cuvette's stand, and the cuvette */}
      <mesh geometry={BOX} position={[CUV[0], 2.75, 0]} scale={[2.4, 5.5, 2.4]}>
        {std("#5d6b7a", 0.05, 0.5)}
      </mesh>
      <group ref={cuv}>
        <Pick id="cuvette">
          <Glow id="cuvette" lit={lit}>
            <mesh geometry={BOX} scale={[1.3, 3.6, 1.3]} material={cuvGlass} />
            <mesh geometry={BOX} position={[0, -0.25, 0]} scale={[1.15, 2.9, 1.15]} material={liquidMaterial()} />
          </Glow>
        </Pick>
      </group>
      {/* the prism: a glass triangle, its edges along z */}
      <Pick id="prismglass">
        <Glow id="prismglass" lit={lit}>
          <mesh position={[PRISM_X, BEAM_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.3, 4.2, 2.3]} material={glass}>
            <cylinderGeometry args={[1, 1, 1, 3]} />
          </mesh>
          <mesh geometry={BOX} position={[PRISM_X, (BEAM_Y - 2.2) / 2, 0]} scale={[2.6, BEAM_Y - 2.2, 2.6]}>
            {std("#5d6b7a", 0.05, 0.5)}
          </mesh>
        </Glow>
      </Pick>
      {/* the fan of colours, and the spectrum on the screen */}
      <mesh geometry={fan()}>
        <meshBasicMaterial map={textures().fan} vertexColors transparent opacity={0.4} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <Pick id="spectrumscreen">
        <Glow id="spectrumscreen" lit={lit}>
          <mesh geometry={strip()}>
            <meshBasicMaterial map={textures().strip} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        </Glow>
      </Pick>
    </group>
  );
}

function Screen() {
  const ticks = [400, 500, 600, 700];
  return (
    <group position={SCREEN} quaternion={SCREEN_Q}>
      <mesh geometry={BOX} scale={[0.3, 13, 6]}>
        {std(SCREEN_COLOR, 0.12, 0.9)}
      </mesh>
      <mesh geometry={CYL} position={[0, -BEAM_Y / 2 - 1, 0]} scale={[0.3, 4, 0.3]}>
        {std("#9aa3ad", 0.05, 0.3)}
      </mesh>
      <mesh geometry={BOX} position={[0, -BEAM_Y + 0.25, 0]} scale={[2.5, 0.5, 3.5]}>
        {std("#5d6b7a", 0.05, 0.5)}
      </mesh>
      {ticks.map((l) => {
        const m = textMaterial(l === 700 ? "700 nm" : String(l), "#2b3038", 48, false);
        const h = 0.75;
        return <sprite key={l} material={m} position={[-0.3, yOf(l) - BEAM_Y, STRIP_W / 2 + 0.5 + (h * (m.userData.aspect as number)) / 2]} scale={[h * (m.userData.aspect as number), h, 1]} />;
      })}
    </group>
  );
}

/** the board of the absorption spectrum, drawn again when what it shows changes */
function SpectrumBoard({ lit }: { lit?: LitFn }) {
  const lang = useLang();
  const langRef = useRef(lang);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);
  const last = useRef("");
  useFrame(() => {
    const v = absorbView(clock.get().t);
    const d: BoardData = { curves: v.curves, points: v.points, marker: v.marker };
    const key = boardKey(d, langRef.current);
    if (key === last.current) return;
    last.current = key;
    drawBoard(board().cv, d, langRef.current);
    board().tex.needsUpdate = true;
  });
  return (
    <Pick id="absorption">
      <Glow id="absorption" lit={lit}>
        <mesh position={BOARD}>
          <planeGeometry args={[BOARD_W, BOARD_H]} />
          <meshBasicMaterial map={board().tex} transparent toneMapped={false} />
        </mesh>
      </Glow>
    </Pick>
  );
}

function Bench() {
  return (
    <mesh geometry={BOX} position={[-6, -0.5, 1]} scale={[46, 1, 24]}>
      <meshStandardMaterial color="#3b4552" roughness={0.6} />
    </mesh>
  );
}

/** the optical bench; in a lesson: its parts lit in turn */
export function SpectrumScene({ lit }: { lit?: LitFn } = {}) {
  const top = onScreen(Y_RED + 1.2, 0);
  return (
    <group>
      <Bench />
      <Beams lit={lit} />
      <Screen />
      <SpectrumBoard lit={lit} />
      <Label id="whitelight" at={[LAMP_X, BEAM_Y + 2, 0]} side="above" />
      <Label id="cuvette" at={[CUV[0], CUV[1] + 1.8, 0]} side="above" />
      <Label id="prismglass" at={[PRISM_X, BEAM_Y + 2.1, 0]} side="above" />
      <Label id="spectrumscreen" at={[top.x, top.y, top.z]} side="right" />
      <Label id="absorption" at={[BOARD[0] - BOARD_W / 2, BOARD[1] + BOARD_H / 2 - 1, BOARD[2]]} side="left" />
    </group>
  );
}
