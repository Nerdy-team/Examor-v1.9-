// Real-looking tissue: one physically based material per layer, its colour and fine relief worked out from the place in the
// body (fibres along each muscle, trabeculae in the cut femur, lobules of the lung…), baked contact shadows, an optional
// glass state (bright edges, clear middle) and a glow for the lesson's organ.
import * as THREE from "three";

export type Uniforms = Record<string, THREE.IUniform>;
/** the body's feet are at y = 0 in the numbers its patterns were made for; the scene has its middle at 0 */
export const MIDDLE = 0.855;

// The patterns come from two small tiling blocks of numbers made once at the start (worked out for each pixel they were half
// of all the drawing time). Far away their averaged copies are read, so nothing shimmers.
function block(n: number, format: THREE.PixelFormat, ch: number, fill: (d: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>) {
  const t = new THREE.Data3DTexture(fill(new Uint8Array(n * n * n * ch)), n, n, n);
  Object.assign(t, { format, type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, unpackAlignment: 1, needsUpdate: true });
  return t;
}
let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const makeSmooth = () => block(64, THREE.RedFormat, 1, (d) => { for (let i = 0; i < d.length; i++) d[i] = rnd() * 256; return d; });
// cells: distance to the nearest and to the second nearest of scattered points, 12 cells of 8 steps
const makeCells = () => block(96, THREE.RGFormat, 2, (d) => {
  const C = 12, F = 8, N = C * F, P = new Float32Array(C * C * C * 3).map(rnd), near = new Float32Array(81);
  for (let cz = 0; cz < C; cz++) for (let cy = 0; cy < C; cy++) for (let cx = 0; cx < C; cx++) {
    let m = 0; for (let z = -1; z < 2; z++) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const q = (((cz + z + C) % C) * C * C + ((cy + y + C) % C) * C + ((cx + x + C) % C)) * 3; near[m++] = x + P[q]; near[m++] = y + P[q + 1]; near[m++] = z + P[q + 2]; }
    for (let z = 0; z < F; z++) for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
      const X = (x + 0.5) / F, Y = (y + 0.5) / F, Z = (z + 0.5) / F; let a = 9, b = 9;
      for (let i = 0; i < 81; i += 3) { const u = near[i] - X, v = near[i + 1] - Y, w = near[i + 2] - Z, r = u * u + v * v + w * w; if (r < a) { b = a; a = r; } else if (r < b) b = r; }
      const o = ((cz * F + z) * N * N + (cy * F + y) * N + cx * F + x) * 2; d[o] = Math.min(255, Math.sqrt(a) * 170); d[o + 1] = Math.min(255, Math.sqrt(b) * 170);
    }
  }
  return d;
});
const NOISE = /* glsl */ `uniform highp sampler3D uSmooth,uCells;
float n3(vec3 p){vec3 i=floor(p),f=fract(p);return texture(uSmooth,(i+f*f*(3.-2.*f)+.5)/64.).r;}
float fbm(vec3 p){return .5*n3(p)+.27*n3(p*2.03+7.1)+.15*n3(p*4.1+3.3)+.08*n3(p*8.2);}
vec2 wor(vec3 p){return texture(uCells,p/12.).rg*1.5;}
float veins(vec3 p){float q=abs(n3(p)-.5)*2.,r=abs(n3(p*2.3+9.)-.5)*2.;return max(smoothstep(.09,.0,q),.6*smoothstep(.1,.0,r));}
`;
// The picture's last step (film curve, screen colours) is done here, because the body is drawn into a kept picture.
export const FILM = /* glsl */ `vec3 film(vec3 c){c*=.98/.6;c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);return mix(1.055*pow(c,vec3(1./2.4))-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}`;
// each: sets `col` (linear colour), `hgt` (relief, mm), `rgh` (roughness); p in mm, A = the layer's own value, AO
const KIND: Record<string, string> = {
  skin: `float m=fbm(p*.03),s=fbm(p*.35);col=mix(vec3(.42,.215,.14),vec3(.53,.29,.195),m);col*=.93+.14*s;col=mix(col,vec3(.42,.12,.09),A*.8);col=mix(col*vec3(.80,.55,.48),col,smoothstep(.1,.85,AO));hgt=.10*n3(p*2.6)+.05*n3(p*6.);rgh=.60+.1*s;`,
  muscle: `vec3 ax=normalize(vAx+1e-5);float L=dot(p,ax);vec3 q=p-ax*L;float f=n3(q*.55+ax*L*.018),g=n3(q*1.7+ax*L*.05),k=n3(q*4.2+ax*L*.12);float fib=.45*f+.33*g+.22*k;
    vec3 red=mix(vec3(.16,.018,.014),vec3(.50,.075,.05),smoothstep(.2,.8,fib));red=mix(red,vec3(.60,.22,.16),smoothstep(.62,.85,g)*.35);
    vec3 ten=mix(vec3(.42,.33,.25),vec3(.72,.65,.54),smoothstep(.25,.75,.5*g+.5*k));float t=smoothstep(.30,.62,A+(fib-.5)*.55);col=mix(red,ten,t);hgt=(.55*g+.45*k)*mix(.55,.28,t);rgh=mix(.46,.36,t);`,
  bone: `float m=fbm(p*.05),s=fbm(p*.6);col=mix(vec3(.42,.32,.20),vec3(.66,.56,.40),smoothstep(.25,.7,m*.6+s*.4));col=mix(col*vec3(.62,.48,.36),col,smoothstep(.15,.8,AO));float w=wor(p*.9).x;hgt=.22*s-.12*smoothstep(.28,.1,w);rgh=.62;`,
  cartilage: `float s=fbm(p*.3);col=mix(vec3(.40,.44,.41),vec3(.60,.64,.57),s);hgt=.1*s;rgh=.3;`,
  tooth: `col=vec3(.86,.82,.72)*(.94+.1*fbm(p*.4));hgt=0.;rgh=.18;`,
  cut: `float d=A*20.,up=smoothstep(.72,.875,p.y/1000.),w0=mix(5.6,1.1,smoothstep(.05,.75,up));w0+=(fbm(p*.25)-.5)*1.1;
    float cort=smoothstep(w0+.35,w0-.35,d);vec3 sp=p*vec3(.56,.46,.56);vec2 v=wor(sp+.35*n3(p*.3));float bar=1.-smoothstep(.05,.24,v.y-v.x);bar*=mix(.25,1.,smoothstep(.0,.5,up));
    vec3 redm=mix(vec3(.20,.008,.010),vec3(.56,.05,.035),fbm(p*.9));vec3 yel=mix(vec3(.62,.38,.10),vec3(.86,.62,.24),fbm(p*.35));vec3 mar=mix(yel,redm,smoothstep(.12,.55,up+(fbm(p*.08)-.5)*.35));
    vec3 ivory=mix(vec3(.70,.60,.44),vec3(.90,.83,.70),fbm(p*1.1));col=mix(mar,ivory*vec3(1.,.93,.86),bar*.92);col=mix(col,ivory,cort);hgt=mix(bar*1.1,1.1+.1*n3(p*3.),cort);rgh=mix(.32,.55,max(bar,cort));marrow=(1.-cort)*(1.-bar)*smoothstep(.12,.55,up);`,
  artery: `col=mix(vec3(.45,.025,.02),vec3(.66,.07,.05),fbm(p*.5));hgt=.12*n3(p*1.4);rgh=.3;`,
  vein: `col=mix(vec3(.055,.085,.24),vec3(.12,.17,.40),fbm(p*.5));hgt=.12*n3(p*1.4);rgh=.32;`,
  nerve: `col=mix(vec3(.72,.60,.28),vec3(.88,.79,.48),fbm(p*.6));hgt=.15*n3(p*2.);rgh=.4;`,
  airway: `if(uMarrow>.5&&abs(p.x)>31.&&p.y<1450.)discard;col=mix(vec3(.66,.52,.47),vec3(.86,.77,.70),fbm(p*.4));hgt=.12*n3(p*1.6);rgh=.34;`,
  brain: `float s=fbm(p*.5);col=mix(vec3(.60,.38,.34),vec3(.80,.60,.54),s);col=mix(vec3(.34,.10,.09),col,smoothstep(.05,.62,AO));col=mix(col,vec3(.42,.04,.05),veins(p*.085)*.65);hgt=.18*s+.25*veins(p*.085);rgh=.32;`,
  heart: `float s=fbm(p*.35),f=fbm(vec3(p.x+p.y*.5,p.y*.3,p.z)*.08);col=mix(vec3(.28,.035,.03),vec3(.52,.10,.075),s);col=mix(col,vec3(.80,.56,.26),smoothstep(.56,.72,f)*.75);hgt=.35*s+.3*smoothstep(.56,.72,f);rgh=.3;`,
  liver: `vec2 v=wor(p*.62);float s=fbm(p*.06);col=mix(vec3(.17,.035,.022),vec3(.30,.075,.045),s);col*=.86+.22*smoothstep(.0,.35,v.y-v.x);hgt=.03*smoothstep(0.,.4,v.y-v.x);rgh=.3;`,
  stomach: `float s=fbm(p*.12);col=mix(vec3(.60,.27,.22),vec3(.80,.48,.40),s);col=mix(col,vec3(.46,.03,.035),veins(p*.06)*.6);hgt=.3*fbm(vec3(p.x,p.y*.4,p.z)*.35)+.25*veins(p*.06);rgh=.3;`,
  gut: `float s=fbm(p*.15);col=mix(vec3(.62,.28,.23),vec3(.84,.52,.43),s);col=mix(col,vec3(.50,.05,.05),veins(p*.11)*.5);hgt=.35*n3(p*.9)+.2*veins(p*.11);rgh=.28;`,
  colon: `float s=fbm(p*.1);col=mix(vec3(.50,.26,.20),vec3(.74,.50,.38),s);col=mix(col,vec3(.45,.05,.05),veins(p*.08)*.45);hgt=.3*n3(p*.6)+.2*veins(p*.08);rgh=.33;`,
  fat: `vec2 v=wor(p*.28);col=mix(vec3(.60,.38,.15),vec3(.72,.49,.22),smoothstep(0.,.5,v.y-v.x)*.6+.4*fbm(p*.1));col=mix(col,vec3(.5,.05,.05),veins(p*.05)*.5);hgt=.45*smoothstep(0.,.6,v.y-v.x);rgh=.42;`,
  pancreas: `vec2 v=wor(p*.25);col=mix(vec3(.50,.27,.16),vec3(.66,.41,.25),smoothstep(0.,.5,v.y-v.x)*.6+.4*fbm(p*.2));hgt=.6*smoothstep(0.,.4,v.y-v.x);rgh=.4;`,
  gall: `col=mix(vec3(.10,.16,.04),vec3(.22,.32,.09),fbm(p*.2));hgt=.1*n3(p*1.);rgh=.22;`,
  kidney: `float s=fbm(p*.12);col=mix(vec3(.25,.05,.04),vec3(.42,.11,.08),s);hgt=.12*fbm(p*.5);rgh=.26;`,
  lung: `vec2 v=wor(p*.085+.12*n3(p*.1));float e=smoothstep(.0,.11,v.y-v.x),s=fbm(p*.05);vec2 w=wor(p*.34);col=mix(vec3(.44,.19,.18),vec3(.62,.34,.31),s);col*=mix(.70,1.,e);col=mix(col,vec3(.20,.13,.15),smoothstep(.62,.78,fbm(p*.22+11.))*.42);hgt=.6*e+.3*smoothstep(0.,.3,w.y-w.x);rgh=.42;`,
  spleen: `float s=fbm(p*.22),r=fbm(p*1.3);col=mix(vec3(.13,.018,.045),vec3(.31,.055,.095),s*.65+r*.35);hgt=.35*fbm(p*.45)+.12*r;rgh=.24;`,
  thymus: `float s=fbm(p*.5);col=mix(vec3(.34,.10,.075),vec3(.62,.34,.26),clamp(A*1.05-.05,0.,1.));col=mix(col,vec3(.70,.48,.24),smoothstep(.55,.72,fbm(p*.12))*.5);col=mix(col,vec3(.5,.05,.06),veins(p*.13)*.45);hgt=.35*s;rgh=.36;`,
  lymph: `float s=fbm(p*.4);col=mix(vec3(.06,.26,.10),vec3(.22,.52,.24),s);hgt=.12*n3(p*1.5);rgh=.32;`,
  node: `float s=fbm(p*.7);vec2 v=wor(p*.55);col=mix(vec3(.10,.27,.09),vec3(.42,.58,.26),s*.55+.45*smoothstep(0.,.45,v.y-v.x));hgt=.4*smoothstep(0.,.45,v.y-v.x);rgh=.3;`,
  tonsil: `vec2 v=wor(p*.42);col=mix(vec3(.38,.04,.04),vec3(.80,.32,.28),smoothstep(.12,.42,v.x));hgt=1.*smoothstep(.1,.45,v.x);rgh=.26;`,
  tongue: `float w=wor(p*1.1).x;col=mix(vec3(.55,.16,.15),vec3(.78,.38,.34),fbm(p*.3));hgt=.4*(1.-w);rgh=.38;`,
  sclera: `col=mix(vec3(.80,.76,.72),vec3(.60,.18,.15),veins(p*.35)*.16);hgt=0.;rgh=.14;`,
  iris: `float r=n3(p*3.);col=mix(vec3(.05,.022,.008),vec3(.20,.09,.03),r);hgt=0.;rgh=.3;`,
  black: `col=vec3(.003);hgt=0.;rgh=.08;`,
  hair: `float k=n3(vec3(p.x*3.,p.y*.22,p.z*3.)),g=n3(vec3(p.x*8.,p.y*.4,p.z*8.));col=mix(vec3(.006,.004,.003),vec3(.050,.030,.018),k*.6+g*.4);hgt=1.1*k+.6*g;rgh=.42;`,
  lig: `float k=n3(vec3(p.x*2.,p.y*.4,p.z*2.));col=mix(vec3(.46,.37,.28),vec3(.68,.61,.50),k*.6+.4*fbm(p*.09));hgt=.4*k;rgh=.38;`,
};

// shared by all: uPul (0 dimmest, 1 brightest moment of the slow glow), uEdge (the glass's edges: light on black, dark on
// a picture for paper), the patterns (made when the body is first shown)
export const shared: Uniforms = { uPul: { value: 0 }, uSmooth: { value: null }, uCells: { value: null }, uEdge: { value: new THREE.Color("#bcd8ea") } };
export function patterns() {
  shared.uSmooth.value ??= makeSmooth();
  shared.uCells.value ??= makeCells();
}

// uHalf: 1 keeps the body's right side (x < 0), -1 the left, 0 both. Inside the shaders, so that opening the body asks for no new ones.
export function halved<M extends THREE.Material>(m: M, u: Uniforms): M {
  m.onBeforeCompile = (s) => {
    s.uniforms.uHalf = u.uHalf;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vHx;").replace("#include <project_vertex>", "#include <project_vertex>\nvHx=(modelMatrix*vec4(transformed,1.)).x;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vHx;uniform float uHalf;").replace("#include <clipping_planes_fragment>", "if(uHalf*vHx>0.)discard;");
  };
  m.customProgramCacheKey = () => "halved"; return m;
}

export function tissue(kind: string, { coat = 0.35, axis = false } = {}): { mat: THREE.MeshPhysicalMaterial; u: Uniforms } {
  const u: Uniforms = { uGlass: { value: 0 }, uDim: { value: 0 }, uGlow: { value: 0 }, uGlowC: { value: new THREE.Color("#ff9f0a") }, uHi: { value: -1 }, uCut: { value: -1 }, uFade: { value: 1 }, uMarrow: { value: 0 }, uPuff: { value: 0 }, uNear: { value: 0 }, uHalf: { value: 0 }, ...shared };
  const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.5, metalness: 0, clearcoat: coat, clearcoatRoughness: 0.28, side: THREE.FrontSide });
  if (kind === "skin") { m.sheen = 0.2; m.sheenRoughness = 0.5; m.sheenColor = new THREE.Color("#ffb59a"); }
  m.forceSinglePass = true; // (otherwise a glass layer seen from both sides asks for new shaders on every frame)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec4 _data;${axis ? "attribute vec3 _axis;" : ""}varying vec3 vP;varying vec2 vD;flat varying float vPart;varying vec3 vAx;uniform float uPuff,uNear;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\ntransformed+=normal*uPuff;vP=(modelMatrix*vec4(position,1.)).xyz*1000.+vec3(0.,${(MIDDLE * 1000).toFixed(1)},0.);vD=_data.xy/255.;vPart=_data.z+_data.w*256.;vAx=${axis ? "_axis" : "vec3(0.)"};`);
    // the skin covers what lies just under it (its depth, not its place, comes nearer)
    if (kind === "skin" || kind === "hair") s.vertexShader = s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n{vec4 c=projectionMatrix*vec4(mvPosition.xyz*(1.+uNear/mvPosition.z),1.);gl_Position.z=c.z/c.w*gl_Position.w;}");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vP;varying vec2 vD;flat varying float vPart;varying vec3 vAx;uniform float uGlass,uDim,uGlow,uHi,uFade,uMarrow,uPul,uCut,uHalf;uniform vec3 uGlowC,uEdge;float marrow=0.,hgtG=0.,rghG=.5;${NOISE}${FILM}`)
      .replace("#include <color_fragment>", `{vec3 p=vP;float A=vD.y,AO=vD.x,hgt=0.,rgh=.5;vec3 col=vec3(.5);
        if(uHalf*vP.x>0.||(uCut>-.5&&vPart==uCut))discard;
        ${KIND[kind]}
        diffuseColor.rgb=col*mix(1.,.55+.45*AO,.8);hgtG=hgt;rghG=rgh;}`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=clamp(rghG,.05,1.);")
      .replace("#include <normal_fragment_maps>", `normal*=faceDirection;{ // relief from the height, by its change across the screen; it fades out where finer than a pixel
        vec3 sx=dFdx(vP),sy=dFdy(vP);float px=max(length(sx),length(sy));float k=(1.-smoothstep(.35,1.6,px))*(1.-uGlass);float hx=dFdx(hgtG),hy=dFdy(hgtG);
        vec3 vx=dFdx(-vViewPosition)*1000.,vy=dFdy(-vViewPosition)*1000.;vec3 r1=cross(vy,normal),r2=cross(normal,vx);float det=dot(vx,r1)*faceDirection;vec3 g=sign(det)*(clamp(hx,-1.5,1.5)*r1+clamp(hy,-1.5,1.5)*r2);
        normal=normalize(mix(normal,normalize(abs(det)*normal-g+1e-9),k*.85));}`)
      .replace("#include <aomap_fragment>", `{float ao=vD.x;vec3 bounce=mix(vec3(ao),pow(vec3(ao),vec3(.62,.95,1.)),.6);reflectedLight.indirectDiffuse*=bounce;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(vec3(1.),bounce,.55);reflectedLight.directSpecular*=mix(.35,1.,ao);
        #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect*=ao*ao;clearcoatSpecularDirect*=mix(.35,1.,ao);
        #endif
      }`)
      .replace("#include <opaque_fragment>", `{ vec3 V=normalize(vViewPosition);float nv=abs(dot(normal,V)),fr=pow(1.-nv,2.4);
        float lum=dot(outgoingLight,vec3(.3,.6,.1));
        ${kind === "skin" ? "outgoingLight+=vec3(.16,.035,.018)*pow(1.-nv,1.6)*(1.-uGlass)*vD.x;" : ""}
        // marrow seen through the bone: warm from within, strongest where one looks straight in
        float mw=uMarrow*${kind === "bone" ? "vD.y" : kind === "cut" ? "marrow" : "0."};float pul=.72+.28*uPul;
        ${kind === "bone" ? "outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.05,.50,.34)+vec3(.80,.045,.018)*(.03+.40*nv*nv*nv)*pul*(.25+1.3*fbm(vP*.16)),mw*.84);" : kind === "cut" ? "outgoingLight+=vec3(.60,.015,.01)*mw*.22*pul;" : ""}
        outgoingLight=mix(outgoingLight,vec3(lum)*vec3(.62,.72,.86)*.42,uDim*(1.-mw*.0));
        outgoingLight+=uGlowC*uGlow*(.5+.5*uPul)*(.02+.42*fr)*pul;
        if(uHi>-.5&&abs(vPart-uHi)<.5)outgoingLight=outgoingLight*1.35+vec3(.10,.16,.22)*(.35+1.8*fr);
        vec3 gl=mix(outgoingLight,uEdge*(.25+.75*fr)*mix(1.,.55,uDim),.72);
        outgoingLight=mix(outgoingLight,gl,uGlass);
        diffuseColor.a=mix(1.,clamp(.035+.62*fr+lum*.10,0.,1.),uGlass)*uFade; }
        gl_FragColor=vec4(film(outgoingLight),diffuseColor.a);`);
  };
  m.customProgramCacheKey = () => "tissue-" + kind + axis;
  return { mat: m, u };
}

// A layer seen as nearly clear glass: only its edges and a breath of light show, so nothing of its tissue is worked out.
// Same look as `tissue` with uGlass near 1, for a small part of the work. It shares that material's numbers.
const BASE: Record<string, [number, number, number]> = { skin: [0.47, 0.25, 0.17], bone: [0.52, 0.42, 0.28], cut: [0.5, 0.42, 0.28], cartilage: [0.5, 0.54, 0.49], artery: [0.55, 0.05, 0.035], vein: [0.09, 0.13, 0.32], lung: [0.5, 0.26, 0.24], tooth: [0.8, 0.77, 0.67] };
export function clear(kind: string, u: Uniforms) {
  return new THREE.ShaderMaterial({
    uniforms: { ...u, uBase: { value: new THREE.Color(...(BASE[kind] || [0.5, 0.3, 0.25])) } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 _data;varying vec3 vN,vV;varying float vA;flat varying float vPart;uniform float uPuff;void main(){vec4 m=modelViewMatrix*vec4(position+normal*uPuff,1.);vV=-m.xyz;vN=normalMatrix*normal;vA=_data.x/255.;vPart=_data.z+_data.w*256.;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `${FILM}uniform float uGlass,uDim,uFade,uHi,uCut,uGlow,uPul;uniform vec3 uEdge,uBase,uGlowC;varying vec3 vN,vV;varying float vA;flat varying float vPart;
      void main(){if(uCut>-.5&&vPart==uCut)discard;vec3 N=normalize(vN),V=normalize(vV);float nv=abs(dot(N,V)),fr=pow(1.-nv,2.4);
      vec3 k=mat3(viewMatrix)*vec3(-.338,.70,.627),a=mat3(viewMatrix)*vec3(.577,.529,-.625),b=mat3(viewMatrix)*vec3(-.678,.365,-.626);
      vec3 c=uBase*vA*(.16+.75*max(0.,dot(N,k))+.7*max(0.,dot(N,a))*vec3(.61,.77,1.)+.41*max(0.,dot(N,b))*vec3(1.,.82,.69));
      float lum=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(lum)*vec3(.62,.72,.86)*.42,uDim)+uGlowC*uGlow*(.5+.5*uPul)*(.02+.42*fr);
      if(uHi>-.5&&abs(vPart-uHi)<.5)c=c*1.35+vec3(.10,.16,.22)*(.35+1.8*fr);
      c=mix(c,mix(c,uEdge*(.25+.75*fr)*mix(1.,.55,uDim),.72),uGlass);gl_FragColor=vec4(film(c),mix(1.,clamp(.035+.62*fr+lum*.10,0.,1.),uGlass)*uFade);}`,
  });
}

// Which layer and which part is under the pointer, written as a colour (one point of the screen is drawn with it).
export const named = (kind: string, u: Uniforms, layer: number) => new THREE.ShaderMaterial({
  uniforms: { ...u, uLayer: { value: layer } }, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 _data;flat varying vec2 vPart;varying float vHx;uniform float uPuff,uNear;void main(){vPart=_data.zw;vec3 q=position+normal*uPuff;vHx=(modelMatrix*vec4(q,1.)).x;vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;${kind === "skin" || kind === "hair" ? "vec4 c=projectionMatrix*vec4(m.xyz*(1.+uNear/m.z),1.);gl_Position.z=c.z/c.w*gl_Position.w;" : ""}}`,
  fragmentShader: `uniform float uHalf,uCut,uLayer;flat varying vec2 vPart;varying float vHx;void main(){if(uHalf*vHx>0.||(uCut>-.5&&vPart.x+vPart.y*256.==uCut))discard;gl_FragColor=vec4((uLayer+1.)/255.,vPart/255.,1.);}`,
});
