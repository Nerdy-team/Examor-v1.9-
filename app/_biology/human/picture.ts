// How the body gets on the screen, and how finely: drawn into a picture of its own, then copied to the page with the
// lymphocytes over it. A slow computer moves a lighter body with fewer pixels; at rest every computer shows the sharp one,
// kept, so that nothing is drawn again but what goes on by itself.

import * as THREE from "three";
import type { Quality } from "../core/quality";
import { shared } from "./tissue";

/** a layer of the body as it is drawn */
export interface Layer {
  name: string;
  mesh: THREE.Mesh;
  /** the same, only its depth: a glass layer then shows its nearest surface alone */
  pre: THREE.Mesh;
  full: THREE.BufferGeometry;
  lite: THREE.BufferGeometry;
  mat: THREE.Material;
  /** its material when nearly clear, and the one that writes its number and its parts' */
  thin: THREE.Material;
  id: THREE.Material;
  solid: boolean;
}

/** how moving pictures are drawn: light body?, share of the pixels in each direction, samples per pixel for smooth edges */
const LEVELS: [boolean, number, number][] = [
  [false, 1, 4],
  [true, 1, 4],
  [true, 1, 0],
  [true, 0.8, 0],
  [true, 0.65, 0],
  [true, 0.5, 0],
];
const LAST = LEVELS.length - 1;

function quad(fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.Scene {
  const scene = new THREE.Scene();
  const geo = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const vertexShader = "varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}";
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, fragmentShader, vertexShader, depthTest: false, depthWrite: false }));
  mesh.frustumCulled = false;
  return scene.add(mesh);
}

/** the lymphocytes: round points, once inside the body's scene (moving), once over the kept picture (at rest) */
export class Dots {
  at: THREE.BufferAttribute;
  u = { uR: { value: 0.002 }, uH: { value: 1 }, uDepth: { value: null as THREE.Texture | null } };
  inside: THREE.Points;
  scene = new THREE.Scene();
  on = false;
  constructor(n: number) {
    this.at = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const geo = new THREE.BufferGeometry().setAttribute("position", this.at);
    const make = (over: boolean) => {
      const p = new THREE.Points(
        geo,
        new THREE.ShaderMaterial({
          uniforms: { ...this.u, uOver: { value: over ? 1 : 0 } },
          transparent: over,
          depthTest: !over,
          depthWrite: !over,
          vertexShader:
            "uniform float uR,uH;varying float vS;varying vec4 vC;void main(){vec4 m=modelViewMatrix*vec4(position,1.);m.xyz*=1.-uR*1.2/length(m.xyz);gl_Position=vC=projectionMatrix*m;vS=max(1.5,uR*projectionMatrix[1][1]*uH/gl_Position.w);gl_PointSize=vS+1.;}",
          fragmentShader: `uniform highp sampler2D uDepth;uniform float uOver;varying float vS;varying vec4 vC;
            void main(){vec2 q=(gl_PointCoord-.5)*2.*(vS+1.)/vS;float r=length(q),a=clamp((1.-r)*vS*.5+.5,0.,1.);
            if(uOver>.5){vec3 n=vC.xyz/vC.w*.5+.5;if(texture2D(uDepth,n.xy).r<n.z)discard;}else if(a<.5)discard;
            float z=sqrt(max(0.,1.-r*r));gl_FragColor=vec4(mix(vec3(.66,.80,.90),vec3(.97,.99,1.),z*.8+.2*max(0.,-q.y)),uOver>.5?a:1.);}`,
        }),
      );
      p.frustumCulled = false;
      return p;
    };
    this.inside = make(false);
    this.scene.add(make(true));
  }
}

export class Picture {
  level = 2;
  private best = 2;
  private fixed = false;
  private bad = new Set<number>();
  private good = 0;
  private times: number[] = [];
  /** how far the kept picture is ready (9: ready) */
  private stage = 0;
  private fine: boolean | null = null;
  private shadowFine = false;
  private w = 4;
  private h = 4;
  /** the kept picture at the dimmest and the brightest moment of the glow; the moving one; the solid parts' depth; one point */
  private a = new THREE.WebGLRenderTarget(4, 4, { samples: 4, generateMipmaps: false });
  private b = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false });
  private m = new THREE.WebGLRenderTarget(4, 4, { samples: 4, generateMipmaps: false });
  private d: THREE.WebGLRenderTarget;
  private one = new THREE.WebGLRenderTarget(1, 1);
  private onlyDepth = new THREE.MeshBasicMaterial({ colorWrite: false });
  private flat = new THREE.Camera();
  private cu = { uA: { value: null as THREE.Texture | null }, uB: { value: null as THREE.Texture | null }, uMix: { value: 0 } };
  private copy = quad(
    "uniform sampler2D uA,uB;uniform float uMix;varying vec2 vUv;void main(){vec3 c=texture2D(uA,vUv).rgb;if(uMix>0.)c=mix(c,texture2D(uB,vUv).rgb,uMix);gl_FragColor=vec4(c,1.);}",
    this.cu,
  );
  private eu = { uA: { value: null as THREE.Texture | null }, uPx: { value: new THREE.Vector2() } };
  // moving pictures have no smoothed edges of their own: here each edge is softened along its direction
  private soften = quad(
    `uniform sampler2D uA;uniform vec2 uPx;varying vec2 vUv;float l(vec3 c){return dot(c,vec3(.3,.59,.11));}
    void main(){vec3 m=texture2D(uA,vUv).rgb;float a=l(texture2D(uA,vUv+vec2(-.5,-.5)*uPx).rgb),b=l(texture2D(uA,vUv+vec2(.5,-.5)*uPx).rgb),c=l(texture2D(uA,vUv+vec2(-.5,.5)*uPx).rgb),d=l(texture2D(uA,vUv+vec2(.5,.5)*uPx).rgb),e=l(m);
    float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.035,hi*.1)){gl_FragColor=vec4(m,1.);return;}
    vec2 g=vec2((c+d)-(a+b),(a+c)-(b+d));g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.008)),-6.,6.)*uPx;
    vec3 A=.5*(texture2D(uA,vUv+g*(-1./6.)).rgb+texture2D(uA,vUv+g*(1./6.)).rgb),B=A*.5+.25*(texture2D(uA,vUv-g*.5).rgb+texture2D(uA,vUv+g*.5).rgb);float q=l(B);gl_FragColor=vec4(q<lo||q>hi?A:B,1.);}`,
    this.eu,
  );

  constructor(
    private r: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    private camera: THREE.PerspectiveCamera,
    private dots: Dots,
    private layers: Layer[],
  ) {
    const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const;
    this.d = new THREE.WebGLRenderTarget(4, 4, { ...near, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType), generateMipmaps: false });
    dots.u.uDepth.value = this.d.depthTexture;
    r.setClearColor(0x000000, 1);
    r.autoClear = false;
  }

  dispose() {
    for (const t of [this.a, this.b, this.m, this.d, this.one]) t.dispose();
  }

  size(w: number, h: number) {
    const k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (w * h)));
    this.r.setPixelRatio(k);
    this.r.setSize(w, h, false);
    this.w = Math.max(1, Math.floor(w * k));
    this.h = Math.max(1, Math.floor(h * k));
    for (const t of [this.a, this.b, this.d]) t.setSize(this.w, this.h);
    this.stage = 0;
  }

  private body(full: boolean) {
    if (this.fine === full) return;
    this.fine = full;
    for (const l of this.layers) l.mesh.geometry = l.pre.geometry = full ? l.full : l.lite;
  }
  private draw(target: THREE.WebGLRenderTarget) {
    this.dots.u.uH.value = target.height;
    this.r.setRenderTarget(target);
    this.r.clear();
    this.r.render(this.scene, this.camera);
    this.r.setRenderTarget(null);
  }
  private show(mix: number, over: boolean) {
    this.cu.uA.value = this.a.texture;
    this.cu.uB.value = this.b.texture;
    this.cu.uMix.value = mix;
    this.r.render(this.copy, this.flat);
    if (!over) return;
    this.dots.u.uH.value = this.h;
    this.r.render(this.dots.scene, this.camera);
  }
  private sharp() {
    this.body(true);
    this.dots.inside.visible = false;
    this.draw(this.a);
  }

  /** something moves */
  live(shadows: boolean) {
    const [lite, part, samples] = LEVELS[this.level];
    const w = Math.max(1, Math.round(this.w * part));
    const h = Math.max(1, Math.round(this.h * part));
    this.stage = 0;
    this.body(!lite);
    this.dots.inside.visible = this.dots.on;
    if (this.m.width !== w || this.m.height !== h || this.m.samples !== samples) {
      this.m.dispose();
      this.m.samples = samples;
      this.m.setSize(w, h);
    }
    if (shadows) {
      this.r.shadowMap.needsUpdate = true;
      this.shadowFine = !lite;
    }
    this.draw(this.m);
    this.eu.uA.value = this.cu.uA.value = this.m.texture;
    this.cu.uMix.value = 0;
    this.eu.uPx.value.set(1 / w, 1 / h);
    this.r.render(samples ? this.copy : this.soften, this.flat);
  }

  /**
   * Nothing moves: the sharp picture, a piece of the work per frame, then only what goes on by itself (`again`: something
   * over the picture changed). True when the page was drawn.
   */
  rest(lit: boolean, pul: number, again: boolean): boolean {
    if (this.stage === 9) {
      if (!lit && !again) return false;
      this.show(lit ? pul : 0, this.dots.on);
      return true;
    }
    const todo = [
      () => {
        if (!this.shadowFine) {
          this.body(true);
          this.r.shadowMap.needsUpdate = this.shadowFine = true;
        }
        shared.uPul.value = 1;
        this.sharp();
        if (!lit) return;
        this.cu.uA.value = this.a.texture;
        this.cu.uB.value = null;
        this.cu.uMix.value = 0;
        this.r.setRenderTarget(this.b);
        this.r.render(this.copy, this.flat);
        this.r.setRenderTarget(null);
      },
      ...(lit ? [() => ((shared.uPul.value = 0), this.sharp())] : []),
      ...(this.dots.on ? [() => this.depth()] : []),
    ];
    todo[this.stage]();
    this.stage++;
    if (this.stage < todo.length) return false; // (the last moving picture stays until the sharp one is whole)
    this.stage = 9;
    this.show(lit ? pul : 0, this.dots.on);
    return true;
  }

  /** the body alone on white, sharp, for a picture on paper */
  paper() {
    const edge = shared.uEdge.value as THREE.Color;
    const was = edge.clone();
    edge.set("#31444f");
    this.r.setClearColor(0xffffff, 1);
    this.sharp();
    this.show(0, false);
    edge.copy(was);
    this.r.setClearColor(0x000000, 1);
    this.stage = 0;
  }

  /** how far the solid parts are, so that a lymphocyte passes behind them */
  private depth() {
    const seen = this.layers.map((l) => [l.mesh.visible, l.pre.visible]);
    this.body(false);
    for (const l of this.layers) {
      l.pre.visible = false;
      l.mesh.visible &&= l.solid && l.name !== "lymphvessels";
    }
    this.dots.inside.visible = false;
    this.scene.overrideMaterial = this.onlyDepth;
    this.r.setRenderTarget(this.d);
    this.r.clear();
    this.r.render(this.scene, this.camera);
    this.r.setRenderTarget(null);
    this.scene.overrideMaterial = null;
    this.layers.forEach((l, i) => ([l.mesh.visible, l.pre.visible] = seen[i]));
  }

  /** the layer and the part under a point of the view (x, y: 0 … 1 from its top left corner) */
  under(x: number, y: number, may: (l: Layer) => boolean): { layer: Layer; part: number } | null {
    const { r, camera: c, layers } = this;
    const was = layers.map((l) => [l.mesh.visible, l.pre.visible, l.mesh.material] as const);
    const dots = this.dots.inside.visible;
    const px = new Uint8Array(4);
    this.body(false);
    for (const l of layers) {
      l.mesh.visible = may(l);
      l.pre.visible = false;
      l.mesh.material = l.id;
    }
    this.dots.inside.visible = false;
    c.setViewOffset(this.w, this.h, x * this.w, y * this.h, 1, 1);
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(this.one);
    r.clear();
    r.render(this.scene, c);
    r.readRenderTargetPixels(this.one, 0, 0, 1, 1, px);
    r.setRenderTarget(null);
    r.setClearColor(0x000000, 1);
    c.clearViewOffset();
    layers.forEach((l, i) => ([l.mesh.visible, l.pre.visible, l.mesh.material] = was[i]));
    this.dots.inside.visible = dots;
    return px[0] ? { layer: layers[px[0] - 1], part: px[1] + 256 * px[2] } : null;
  }

  /** everything drawn once, very small, while it loads: the card then has nothing left to prepare when a view first opens */
  warm() {
    const t = new THREE.WebGLRenderTarget(16, 16, { samples: 4 });
    this.body(false);
    this.dots.inside.visible = true;
    this.r.shadowMap.needsUpdate = true;
    for (const l of this.layers) {
      l.mesh.visible = l.pre.visible = true;
      l.mesh.frustumCulled = l.pre.frustumCulled = false;
    }
    for (const kind of ["mat", "thin", "id"] as const) {
      for (const l of this.layers) l.mesh.material = l[kind];
      this.draw(t);
    }
    for (const l of this.layers) {
      l.mesh.material = l.mat;
      l.mesh.frustumCulled = l.pre.frustumCulled = true;
    }
    t.dispose();
  }

  /** the first level comes from a short measurement, then from how fast moving pictures really come */
  choose(q: Quality) {
    this.fixed = q !== "auto";
    if (q === "high") return void (this.level = 0);
    if (q === "low") return void (this.level = 4);
    const g = this.r.getContext();
    const px = new Uint8Array(4);
    this.level = 2;
    let ms = 1e3;
    for (let i = 0; i < 12; i++) {
      const t = performance.now();
      this.live(i === 0);
      g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
      if (i > 3) ms = Math.min(ms, performance.now() - t); // (the quickest one: the first ones wait for the card to wake up)
      if (i > 6 && ms > 60) break;
    }
    this.level = ms < 3 ? 0 : ms < 5.5 ? 1 : ms < 18 ? 2 : ms < 28 ? 3 : ms < 42 ? 4 : LAST;
    this.best = Math.min(this.level, 2);
  }
  /** another view: a level that was too slow may do now */
  again() {
    this.bad.clear();
    this.good = 0;
  }
  /** how long after the last one this moving picture came (0: nothing moves) */
  pace(ms: number) {
    if (!ms || ms > 250 || this.fixed) return void (this.times.length = 0);
    this.times.push(ms);
    if (this.times.length < 12) return;
    const middle = this.times.sort((x, y) => x - y)[6]; // (a single hitch says nothing)
    this.times.length = 0;
    if (middle > 23 && this.level < LAST) {
      this.bad.add(this.level++);
      this.good = 0;
    } else if (middle < 18.5 && ++this.good > 6 && this.level > this.best && !this.bad.has(this.level - 1)) {
      this.level--;
      this.good = 0;
    }
  }
}
