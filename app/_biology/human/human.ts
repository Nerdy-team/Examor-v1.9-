// The human body drawn in the lab's 3D view, on a canvas of its own laid over it: its renderer is set for this one scene
// (a kept picture, its own film curve and shadows), and keeps its prepared shaders while other levels are shown.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Quality } from "../core/quality";
import { GLOW, LAYERS, looksAt, type Looks } from "./looks";
import type { Model } from "./model";
import { Dots, type Layer, Picture } from "./picture";
import type { BodyState } from "./state";
import { clear, halved, MIDDLE, named, patterns, shared, tissue, type Uniforms } from "./tissue";

interface Drawn extends Layer {
  mat: THREE.MeshPhysicalMaterial;
  u: Uniforms;
  now: number;
  dim: number;
  glow: number;
  names: string[];
}
/** half open: only these are cut at the middle */
const OPEN = new Set(["skin", "muscle", "ligament", "linea", "hair", "brow"]);
const PER_WAY = 5;

export interface Hit {
  layer: string;
  part: number;
  name: string;
  /** a lymphocyte rather than what is behind it */
  cell: boolean;
}

export class Human {
  readonly canvas = document.createElement("canvas");
  readonly renderer: THREE.WebGLRenderer;
  readonly picture: Picture;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 1, 0.05, 600);
  private layers: Drawn[] = [];
  private byName = new Map<string, Drawn>();
  private dots: Dots;
  private ways: THREE.CatmullRomCurve3[];
  private marrow = 0;
  private dirty = true;
  private awake = true;
  private quiet = 0;
  private last = new Float64Array(8);
  private cellTime = NaN;
  private over = "";
  private sizeKey = "";

  private constructor(model: Model) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, depth: false, powerPreference: "high-performance" }));
    Object.assign(this.canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    this.canvas.dataset.testid = "bio-body";
    r.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // (asking waits for each shader)
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    patterns();
    const pm = new THREE.PMREMGenerator(r);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture;
    this.scene.environmentIntensity = 0.3;
    pm.dispose();
    // key light from the upper left, soft fill, two rims from behind to draw the edges on black
    const light = (color: string, k: number, x: number, y: number, z: number) => {
      const l = new THREE.DirectionalLight(color, k);
      l.position.set(x, y - MIDDLE, z);
      this.scene.add(l);
      return l;
    };
    const key = light("#fff0de", 2.35, -1.4, 2.9, 2.6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -0.95, right: 0.95, top: 1, bottom: -1, near: 1, far: 6 });
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.0022;
    key.shadow.radius = 4;
    light("#c9dcff", 0.55, 3, 1.2 + MIDDLE, 2);
    light("#9cc4ff", 2.2, 2.4, 2.2 + MIDDLE, -2.6);
    light("#ffd2b0", 1.3, -2.6, 1.4 + MIDDLE, -2.4);

    for (const [name, d] of Object.entries(LAYERS)) {
      const s = model.layers.get(name);
      if (!s) continue;
      const { mat, u } = tissue(d.kind, { coat: d.coat, axis: !!s.full.attributes._axis });
      const mesh = new THREE.Mesh(s.full, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      if (OPEN.has(name) || name === "lymphvessels") mesh.customDepthMaterial = halved(new THREE.MeshDepthMaterial(), u); // its shadow is cut as well
      const pre = new THREE.Mesh(s.full, halved(new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 8 }), u));
      for (const o of [mesh, pre]) {
        o.position.copy(s.position).setY(s.position.y - MIDDLE);
        o.scale.copy(s.scale);
        this.scene.add(o);
      }
      pre.renderOrder = d.order + 0.4;
      mesh.renderOrder = d.order + 0.5;
      const glow = GLOW[d.group];
      if (glow) (u.uGlowC.value as THREE.Color).set(glow);
      const l: Drawn = { name, mesh, pre, full: s.full, lite: s.lite, mat, thin: clear(d.kind, u), id: named(d.kind, u, this.layers.length), solid: false, u, now: 0, dim: 0, glow: 0, names: s.names };
      this.layers.push(l);
      this.byName.set(name, l);
    }
    this.ways = model.ways.map((w) => new THREE.CatmullRomCurve3(w.map(([x, y, z]) => new THREE.Vector3(x, y - MIDDLE, z))));
    this.dots = new Dots(this.ways.length * PER_WAY);
    this.scene.add(this.dots.inside);
    this.picture = new Picture(r, this.scene, this.camera, this.dots, this.layers);
  }

  /** made ready to be shown at once: every shader prepared */
  static async make(model: Model): Promise<Human> {
    const h = new Human(model);
    h.dots.inside.visible = false;
    // prepared together, for a picture of its own (linear: they give screen colours themselves; the names, drawn straight on
    // the page, do not); for another colour space each would be prepared again, one after the other
    const { outputColorSpace } = h.renderer;
    h.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    await h.renderer.compileAsync(h.scene, h.camera);
    h.renderer.outputColorSpace = outputColorSpace;
    h.picture.warm();
    return h;
  }

  dispose() {
    this.canvas.remove();
    this.picture.dispose();
    this.scene.environment?.dispose();
    for (const l of this.layers) for (const m of [l.mat, l.thin, l.id, l.pre.material as THREE.Material]) m.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  /** put over the lab's canvas; how finely it draws is measured with the body as it will be seen */
  open(over: HTMLElement, w: number, h: number, state: BodyState, t: number, camera: THREE.PerspectiveCamera, q: Quality) {
    over.after(this.canvas);
    this.size(w, h);
    this.follow(camera);
    const looks = looksAt(state, t);
    for (let i = 0; i < 60; i++) this.settle(looks, 0.1);
    this.picture.choose(q);
    this.dirty = this.awake = true;
  }
  close() {
    this.canvas.remove();
  }
  size(w: number, h: number) {
    const key = `${w} ${h} ${window.devicePixelRatio}`;
    if (key === this.sizeKey || w < 1 || h < 1) return;
    this.sizeKey = key;
    this.picture.size(w, h);
    this.awake = true;
  }

  private follow(c: THREE.PerspectiveCamera) {
    this.camera.position.copy(c.position);
    this.camera.quaternion.copy(c.quaternion);
    this.camera.fov = c.fov;
    this.camera.aspect = c.aspect;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  /** brings every layer nearer to how it should look; true while something changes */
  private settle(looks: Looks, dt: number): boolean {
    const k = 1 - Math.exp(-dt * 5.5);
    let moving = false;
    const near = (from: number, to: number) => {
      if (from === to) return to;
      const v = from + (to - from) * k;
      if (Math.abs(to - v) < 0.004) return to;
      moving = true;
      return v;
    };
    for (const l of this.layers) {
      const t = looks.layers[l.name];
      const was = l.now + l.dim * 10 + l.glow * 100;
      l.now = near(l.now, t.g);
      l.dim = near(l.dim, t.dim);
      l.glow = near(l.glow, t.glow);
      if (was !== l.now + l.dim * 10 + l.glow * 100) moving = true;
      const vis = l.now > 0.0005;
      const solid = l.now > 0.985;
      const cut = looks.half ? (OPEN.has(l.name) ? 1 : l.name === "lymphvessels" ? -1 : 0) : 0;
      if (l.mesh.visible !== vis || l.solid !== solid || l.u.uHalf.value !== cut) this.dirty = true;
      l.solid = solid;
      l.mesh.visible = vis;
      l.pre.visible = vis && !solid;
      l.mesh.castShadow = solid;
      l.mat.transparent = !solid;
      l.mat.depthWrite = solid;
      l.mat.side = cut ? THREE.DoubleSide : THREE.FrontSide;
      l.u.uHalf.value = cut;
      l.u.uGlass.value = solid ? 0 : 1 - Math.pow(Math.max(l.now, 0), 0.8);
      l.u.uFade.value = t.g === 0 ? Math.min(1, l.now * 3) : 1;
      l.u.uDim.value = l.dim;
      l.u.uGlow.value = l.glow;
      l.mesh.material = l.now < 0.2 && !looks.half && l.name !== "airway" ? l.thin : l.mat; // nearly clear: the light shader
      if (LAYERS[l.name].group === "muscle") l.u.uPuff.value = looks.half ? -0.004 : 0;
    }
    this.marrow = near(this.marrow, looks.marrow);
    for (const n of ["bone", "femur", "femurcut"]) this.of(n).u.uMarrow.value = this.marrow;
    this.dots.on = this.of("lymphvessels").now > 0.5 && !looks.half;
    return moving;
  }
  private of(name: string): Drawn {
    return this.byName.get(name)!;
  }

  /**
   * One picture. `t`: the lesson's time (the lymphocytes' way), `now`: seconds (the slow glow); `over`: the lab's own scene
   * (the names), drawn on top, and what it shows now (drawn again when it changes).
   */
  frame(state: BodyState, picked: { layer: string; part: number } | null, camera: THREE.PerspectiveCamera, target: THREE.Vector3, t: number, now: number, dt: number, over: { scene: THREE.Scene; key: string }) {
    let moving = this.settle(looksAt(state, t), Math.min(dt, 0.1)) || this.dirty || this.awake;
    this.awake = false;
    for (const l of this.layers) {
      const hi = picked?.layer === l.name ? picked.part : -1;
      if (l.u.uHi.value !== hi) {
        l.u.uHi.value = hi;
        moving = true;
      }
    }
    const pose = [...camera.position.toArray(), camera.quaternion.x, camera.quaternion.y, camera.quaternion.z, camera.quaternion.w, camera.aspect];
    if (pose.some((x, i) => Math.abs(x - this.last[i]) > 1e-5)) {
      this.last.set(pose);
      moving = true;
    }
    this.follow(camera);
    const away = camera.position.distanceTo(target);
    const pul = (shared.uPul.value = 0.5 + 0.5 * Math.sin(now * 2.2));
    // the lymphocytes on their way (drawn far larger than life)
    let cells = false;
    if (this.dots.on && this.cellTime !== t) {
      cells = true;
      this.cellTime = t;
      this.dots.u.uR.value = 0.0008 + 0.0012 * Math.min(1, away / 1.5);
      let i = 0;
      this.ways.forEach((w, j) => {
        for (let n = 0; n < PER_WAY; n++) {
          w.getPoint((t * 0.022 + n / PER_WAY + j * 0.137) % 1, P);
          this.dots.at.setXYZ(i++, P.x, P.y, P.z);
        }
      });
      this.dots.at.needsUpdate = true;
    }
    const changed = over.key !== this.over;
    this.over = over.key;
    let drawn = true;
    if (moving) {
      this.quiet = 0;
      const px = (2 * Math.tan((camera.fov * Math.PI) / 360) * away) / Math.max(1, this.canvas.clientHeight); // a pixel, in metres: thin vessels never get thinner than about two
      const u = (n: string) => this.of(n).u;
      u("lymphvessels").uPuff.value = Math.max(0, px * (state.focus ? 0.72 : 0.42) - 0.0005) / 0.9;
      u("lymphnodes").uPuff.value = Math.max(0, px * 0.5 - 0.0003) / 0.9;
      const half = state.view === "half";
      u("lymphvessels").uCut.value = half ? 0 : -1; // half open: no skin there, so not the vessels that run in it
      u("airway").uMarrow.value = this.of("lung").solid ? 1 : 0; // solid lungs hide the bronchi's branches
      u("skin").uNear.value = half ? 0.008 : 0;
      u("hair").uNear.value = u("brow").uNear.value = half ? 0.011 : 0.002;
      this.picture.live(this.dirty);
      this.dirty = false;
    } else {
      this.quiet += dt;
      const lit = this.marrow > 0 || this.layers.some((l) => l.glow > 0 && l.mesh.visible);
      // (a short pause between two movements is not worth a sharp picture)
      drawn = this.quiet > 0.12 && this.picture.rest(lit, pul, cells || changed);
      if (!drawn && changed) this.over = "";
    }
    this.picture.pace(moving ? dt * 1000 : 0);
    if (drawn) this.names(over.scene, camera);
  }

  /** the lab's own scene (the names) over the body */
  private names(scene: THREE.Scene, camera: THREE.Camera) {
    const bg = scene.background;
    scene.background = null;
    this.renderer.render(scene, camera);
    scene.background = bg;
  }

  /** what is under a point of the view (x, y: 0 … 1 from its top left corner) */
  under(x: number, y: number): Hit | null {
    const hit = this.picture.under(x, y, (l) => l.mesh.visible && (l as Drawn).now >= 0.3);
    if (this.dots.on && (!hit || hit.layer.name.startsWith("lymph"))) {
      const [w, h] = [this.canvas.clientWidth, this.canvas.clientHeight];
      for (let i = 0; i < this.dots.at.count; i++) {
        P.fromBufferAttribute(this.dots.at, i).project(this.camera);
        if (Math.hypot(((P.x + 1) / 2 - x) * w, ((1 - P.y) / 2 - y) * h) < 6) return { layer: "lymphvessels", part: -1, name: "", cell: true };
      }
    }
    if (!hit) return null;
    const names = (hit.layer as Drawn).names;
    return { layer: hit.layer.name, part: hit.part, name: names[hit.part] ?? hit.layer.name, cell: false };
  }

  /** the body alone on white, on its canvas, for a picture on paper */
  paper() {
    this.picture.paper();
    this.awake = true;
  }
  quality(q: Quality) {
    this.picture.choose(q);
    this.awake = this.dirty = true;
  }
}
const P = new THREE.Vector3();
