"use client";
// Self and non-self — the body's defence: a real human body (scan data, human/), seen through, half open or one system at a
// time. Its immune organs light in turn as the lesson plays: the red bone marrow (where all blood cells are made, and where
// B lymphocytes mature), the thymus (where T lymphocytes mature), the lymph nodes along the lymph vessels, the spleen, the
// tonsils (where lymphocytes meet what has come in); each can be looked at closely. Lymphocytes travel along the vessels.
// Any part answers a click with its name.

import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import type { OrbitControls } from "three-stdlib";
import { clock } from "../../core/clock";
import { photoView } from "../../core/photo";
import { quality, useQuality } from "../../core/quality";
import { useView, view } from "../../core/view";
import { type Hit, Human } from "../../human/human";
import { closeUp, ELEMENT_OF, NAME_AT, NAME_REACH, namesShown, systemOf, turnAt } from "../../human/looks";
import { loadModel } from "../../human/model";
import { body, useBody } from "../../human/state";
import { Label } from "../../view3d/Label";
import { lessonEnds, ownPicture } from "../../view3d/own";
import { type Organ, ORGANS, span } from "./timing";

export const ORGAN_COLOR: Record<Organ, string> = {
  bonemarrow: "#ff9f0a",
  thymus: "#ff6482",
  lymphnodes: "#30d158",
  spleen: "#bf5af2",
  tonsils: "#ff453a",
};
export const BODY_COLOR = "#7fd0ff";

// one body for the lab, kept while the lesson's other levels are shown
let made: Human | null = null;
let making: Promise<Human> | null = null;
const make = () => (making ??= loadModel().then(Human.make).then((h) => (made = h)));
function letGo() {
  const p = making;
  making = made = null;
  void p?.then((h) => h.dispose()).catch(() => {});
}
lessonEnds.add(letGo);

/** the organ looked at closely (null: the whole body), its window with it */
export function lookAt(o: Organ | null) {
  if (view.get().moving) return;
  body.set({ view: "glass", focus: o });
  if (o) view.look(closeUp(o), { id: o, point: NAME_AT[o] });
  else view.look(null, { id: "body", point: [0, 0, 0] });
}

const far = new THREE.SphereGeometry(20, 16, 12);

export function BodyScene() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  const [human, setHuman] = useState(made);
  const state = useBody();
  const q = useQuality();
  const move = useView((s) => s.move);
  const shown = useMemo(() => new Set(namesShown(state)), [state]);
  const turnNow = () => (state.view === "glass" && !state.focus ? turnAt(clock.get().t) : null);
  const turn = useSyncExternalStore(clock.subscribe, turnNow, turnNow);
  const now = useRef({ dt: 0, t: 0 });

  useEffect(() => {
    let on = true;
    if (!human) make().then((h) => on && setHuman(h), () => void (making = null));
    return () => void (on = false);
  }, [human]);

  // a small ring turns while the body is being made ready
  useEffect(() => {
    if (human) return;
    const ring = document.createElement("div");
    ring.className = "bio-ring";
    ring.dataset.testid = "bio-body-loading";
    gl.domElement.after(ring);
    return () => ring.remove();
  }, [human, gl]);

  // its canvas over the lab's while this level is shown; pictures for exams are taken from it
  useEffect(() => {
    if (!human) return;
    const { width, height } = gl.domElement.getBoundingClientRect();
    human.open(gl.domElement, width, height, body.get(), clock.get().t, camera, quality.get());
    photoView.own({ canvas: human.canvas, paper: () => human.paper() });
    ownPicture.current = () => {
      const picked = view.get().selected?.part ?? null;
      let key = "";
      scene.traverseVisible((o) => {
        const s = o as THREE.Sprite;
        if (s.isSprite) key += `${s.material.map?.id} `;
      });
      const { dt, t } = now.current;
      human.frame(body.get(), picked, camera, TARGET, clock.get().t, t, dt, { scene, key });
    };
    return () => {
      ownPicture.current = null;
      photoView.own(null);
      human.close();
    };
  }, [human, gl, scene, camera]);
  useEffect(() => human?.size(size.width, size.height), [human, size]);
  useEffect(() => human?.quality(q), [human, q]);
  useEffect(() => human?.picture.again(), [human, state]);

  useFrame(({ clock: c }, dt) => {
    now.current = { dt, t: c.elapsedTime };
    if (controls) TARGET.copy(controls.target);
  });

  // the view put back at its place: the whole body again; another level: the same when it comes back
  useEffect(() => {
    if (move?.kind === "home") body.set({ focus: null });
  }, [move]);
  useEffect(() => () => body.set({ focus: null }), []);
  // the lesson plays the organs' step: seen on the whole see-through body
  useEffect(() => {
    let was = clock.get().playing;
    return clock.subscribe(() => {
      const { playing, t } = clock.get();
      const starts = playing && !was;
      was = playing;
      const s = span("organs");
      if (!starts || t < s.start || t >= s.end) return;
      if (body.get().focus) view.home();
      body.set({ view: "glass", focus: null });
    });
  }, []);

  const at = (e: ThreeEvent<PointerEvent | MouseEvent>): Hit | null => (human && !view.get().moving ? human.under((e.pointer.x + 1) / 2, (1 - e.pointer.y) / 2) : null);
  const point = (e: ThreeEvent<PointerEvent | MouseEvent>) => e.ray.at(camera.position.distanceTo(TARGET), new THREE.Vector3()).toArray();
  const hovered = useRef(0);
  return (
    <group>
      {/* everything behind the names answers here: the body itself says what is under the pointer */}
      <mesh
        geometry={far}
        visible={false}
        onPointerMove={(e) => {
          if (e.buttons || performance.now() - hovered.current < 90) return;
          hovered.current = performance.now();
          view.hover(at(e) ? "body" : null);
        }}
        onPointerOut={() => view.hover(null)}
        onClick={(e) => {
          if (e.delta > 4 || view.get().moving) return;
          const h = at(e);
          if (!h) return view.deselect();
          if (h.cell) return view.select("lymphocytes", point(e));
          const id = ELEMENT_OF[h.layer] ?? (h.layer === "femurcut" ? "bonemarrow" : "body");
          view.select(id, point(e), { layer: h.layer, part: h.part, name: h.name, system: systemOf(h.layer) });
        }}
        onDoubleClick={(e) => {
          const h = at(e);
          if (h && !ELEMENT_OF[h.layer]) view.dive("blood", point(e));
        }}
      >
        <meshBasicMaterial side={THREE.BackSide} />
      </mesh>
      {Object.entries(NAME_AT).map(([id, p]) => (
        <Label key={id} id={id} at={p} visible={!!human && shown.has(id)} side={p[0] < 0 ? "left" : "right"} reach={state.focus ? undefined : NAME_REACH[id]} lit={turn === id} onSelect={isOrgan(id) ? () => lookAt(id) : undefined} />
      ))}
    </group>
  );
}
const TARGET = new THREE.Vector3();
const isOrgan = (id: string): id is Organ => (ORGANS as readonly string[]).includes(id);
