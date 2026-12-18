"use client";
// Photosynthesis, lesson 1 — Engelmann's experiment (1882), under the microscope (1 unit = 5 µm): a filament of
// Spirogyra (a green alga: a row of cells, each with its ribbon-shaped chloroplast in a spiral) on a slide lit by a light
// spread into a spectrum along it — violet at one end, red at the other. Aerobic bacteria swim all over the slide; as
// the alga gives off O₂ where its pigments absorb, they gather there: around the violet-blue and the red parts, few in
// the green. A board counts them in each band of colour, over the absorption spectrum of the extract. On the bench, the
// student's light (the whole spectrum, white, red, green or blue) is used instead.

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { useLang } from "../../i18n";
import { tubeGeometry } from "../../view3d/geometry";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { CHLORO_COLOR, Glow, type LitFn, glassMaterial } from "../photo/shared";
import { type BoardData, boardKey, drawBoard, makeBoard } from "./specBoard";
import { bacteriaFor, FILAMENT_R, HALF, L_MAX, L_MIN, LIGHT_COLOR, N_BACTERIA, wavelengthRGB, xAt } from "./spectra";
import { engelmannView } from "./specState";

export const SPIROGYRA_COLOR = "#bfe9c0";
export const BACTERIA_COLOR = "#eef0f6";
export const SLIDE_COLOR = "#e8f4ff";

const CELLS = 7;
const CELL_L = (2 * HALF + 2) / CELLS;
const X0 = -HALF - 1;
const SLIDE_Y = -5;
const BOARD: Vec3 = [0, 10, -20];
const BOARD_W = 30;
const BOARD_H = 16.4;

let _board: ReturnType<typeof makeBoard> | null = null;
const board = () => (_board ??= makeBoard());
/** the light on the slide: its colour along x (violet to red, or one colour), as a texture */
const TEX_N = 150;
let _lightTex: THREE.DataTexture | null = null;
function lightTex() {
  if (_lightTex) return _lightTex;
  const t = new THREE.DataTexture(new Uint8Array(TEX_N * 4), TEX_N, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  _lightTex = t;
  return t;
}
/** the strip of light under the filament, and its glow rising behind it (fading upward) */
let _light: { strip: THREE.BufferGeometry; glow: THREE.BufferGeometry } | null = null;
function light() {
  if (_light) return _light;
  const strip = new THREE.PlaneGeometry(2 * HALF, 10).rotateX(-Math.PI / 2).translate(0, SLIDE_Y + 0.12, 0);
  const glow = new THREE.PlaneGeometry(2 * HALF, 6, 1, 1).translate(0, SLIDE_Y + 3.12, -1.2);
  // the glow: full at the slide, nothing at its top
  const col = new Float32Array(4 * 3);
  col.set([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]);
  glow.setAttribute("color", new THREE.BufferAttribute(col, 3));
  _light = { strip, glow };
  return _light;
}

const CW = new THREE.Color();
const bugs = new Pen(null);
const P = new THREE.Vector3();
const D = new THREE.Vector3();
const A = new THREE.Vector3();
const B = new THREE.Vector3();

function Light({ lit }: { lit?: LitFn }) {
  const last = useRef("");
  useFrame(() => {
    const v = engelmannView(clock.get().t);
    if (v.light === last.current) return;
    last.current = v.light;
    const t = lightTex();
    const d = t.image.data as Uint8Array;
    CW.set(LIGHT_COLOR[v.light]);
    for (let i = 0; i < TEX_N; i++) {
      const c = v.light === "spectrum" ? wavelengthRGB(L_MIN + ((L_MAX - L_MIN) * (i + 0.5)) / TEX_N) : [CW.r, CW.g, CW.b];
      d.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], i * 4);
    }
    t.needsUpdate = true;
  });
  return (
    <group>
      <Pick id="microspectrum">
        <Glow id="microspectrum" lit={lit}>
          <mesh geometry={light().strip}>
            <meshBasicMaterial map={lightTex()} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        </Glow>
      </Pick>
      <mesh geometry={light().glow}>
        <meshBasicMaterial map={lightTex()} vertexColors transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

function Bacteria({ lit }: { lit?: LitFn }) {
  useFrame(() => {
    const t = clock.get().t;
    const v = engelmannView(t);
    const list = bacteriaFor(v.light);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const k = b.goes ? v.gather : 0;
      // swimming: a wander about where it is, smaller once it has gathered
      const w = 1.4 * (1 - 0.7 * k);
      const s = t * 0.9 + b.ph;
      P.set(b.h[0] + (b.g[0] - b.h[0]) * k + Math.sin(s * 1.3) * w, b.h[1] + (b.g[1] - b.h[1]) * k + Math.cos(s * 1.1) * w * 0.6, b.h[2] + (b.g[2] - b.h[2]) * k + Math.sin(s * 0.8 + 1) * w * 0.6);
      D.set(Math.cos(s * 1.3) * 1.3, -Math.sin(s * 1.1) * 0.66, Math.cos(s * 0.8 + 1) * 0.48).normalize().multiplyScalar(0.32);
      bugs.stick(A.copy(P).sub(D), B.copy(P).add(D), 0.13, BACTERIA_COLOR);
    }
    bugs.done();
  });
  return (
    <Pick id="bacteria">
      <Glow id="bacteria" lit={lit}>
        <Instances kind="stick" max={N_BACTERIA} pen={bugs} emissive={0.45} roughness={0.4} />
      </Glow>
    </Pick>
  );
}

/** the filament: glass cells end to end, a spiral chloroplast in each, a nucleus in the middle */
function Filament({ lit }: { lit?: LitFn }) {
  const wall = useMemo(() => glassMaterial({ color: SPIROGYRA_COLOR, opacity: 0.12, rim: 1.1 }), []);
  const ribbons = useMemo(
    () =>
      Array.from({ length: CELLS }, (_, c) => {
        const x0 = X0 + c * CELL_L + 0.3;
        const pts: Vec3[] = [];
        for (let i = 0; i <= 40; i++) {
          const u = i / 40;
          const a = u * Math.PI * 2 * 1.3 + c * 1.1;
          pts.push([x0 + u * (CELL_L - 0.6), Math.cos(a) * (FILAMENT_R - 0.5), Math.sin(a) * (FILAMENT_R - 0.5)]);
        }
        return tubeGeometry(`spirogyra-${c}`, pts, 0.42, 8, 4);
      }),
    [],
  );
  return (
    <group>
      <Pick id="spirogyra" rim={0.5}>
        <Glow id="spirogyra" lit={lit}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={wall}>
            <cylinderGeometry args={[FILAMENT_R, FILAMENT_R, 2 * HALF + 2, 48, 1, true]} />
          </mesh>
          {Array.from({ length: CELLS + 1 }, (_, c) => (
            <mesh key={c} position={[X0 + c * CELL_L, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={wall}>
              <cylinderGeometry args={[FILAMENT_R, FILAMENT_R, 0.12, 48]} />
            </mesh>
          ))}
          {Array.from({ length: CELLS }, (_, c) => (
            <mesh key={c} position={[X0 + (c + 0.5) * CELL_L, 0, 0]} scale={0.55}>
              <sphereGeometry args={[1, 20, 14]} />
              <meshStandardMaterial color="#a66cff" emissive="#a66cff" emissiveIntensity={0.35} roughness={0.4} />
            </mesh>
          ))}
        </Glow>
      </Pick>
      <Pick id="chloroplast">
        <Glow id="chloroplast" lit={lit}>
          {ribbons.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshStandardMaterial color={CHLORO_COLOR} emissive={CHLORO_COLOR} emissiveIntensity={0.35} roughness={0.4} />
            </mesh>
          ))}
        </Glow>
      </Pick>
    </group>
  );
}

function ActionBoard({ lit }: { lit?: LitFn }) {
  const lang = useLang();
  const langRef = useRef(lang);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);
  const last = useRef("");
  useFrame(() => {
    const v = engelmannView(clock.get().t);
    const d: BoardData = { curves: [{ pigment: "extract", drawn: 1, strong: false }], bars: { counts: v.counts, shown: v.bars } };
    const key = boardKey(d, langRef.current);
    if (key === last.current) return;
    last.current = key;
    drawBoard(board().cv, d, langRef.current);
    board().tex.needsUpdate = true;
  });
  return (
    <Pick id="actionspectrum">
      <Glow id="actionspectrum" lit={lit}>
        <mesh position={BOARD}>
          <planeGeometry args={[BOARD_W, BOARD_H]} />
          <meshBasicMaterial map={board().tex} transparent toneMapped={false} />
        </mesh>
      </Glow>
    </Pick>
  );
}

/** Engelmann's slide; in a lesson: its parts lit in turn */
export function EngelmannScene({ lit }: { lit?: LitFn } = {}) {
  return (
    <group>
      <mesh position={[0, SLIDE_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2 * HALF + 8, 14]} />
        <meshStandardMaterial color={SLIDE_COLOR} transparent opacity={0.12} roughness={0.2} depthWrite={false} />
      </mesh>
      <Light lit={lit} />
      <Filament lit={lit} />
      <Bacteria lit={lit} />
      <ActionBoard lit={lit} />
      <Label id="spirogyra" at={[X0 + 0.5 * CELL_L, FILAMENT_R, 0]} side="above" />
      <Label id="chloroplast" at={[X0 + 1.5 * CELL_L, -FILAMENT_R + 0.6, FILAMENT_R - 0.6]} side="below" />
      <Label id="microspectrum" at={[xAt((L_MIN + L_MAX) / 2), SLIDE_Y, 5]} side="below" />
      <Label id="bacteria" at={[xAt(440), FILAMENT_R + 1.6, 1]} side="above" />
      <Label id="actionspectrum" at={[BOARD[0] - BOARD_W / 2, BOARD[1] + BOARD_H / 2 - 1, BOARD[2]]} side="left" />
    </group>
  );
}
