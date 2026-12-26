// 程序化材質：所有紋理都在瀏覽器端用 canvas 產生，四季與夜燈由共用 uniform 控制
import * as THREE from 'three';
import { rng } from './util.js';

export const G = {
  uSnow: { value: 0 }, uSpr: { value: 0 }, uSum: { value: 0 }, uAut: { value: 1 }, uBare: { value: 0 },
  uNight: { value: 0 }, uLU: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 },
};

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const UNI = 'uniform float uSnow,uSpr,uSum,uAut,uBare,uNight,uLU,uWet,uTime;\n';

/** 為標準材質注入積雪、四季色與點燈。opt.snow 為開始積雪的法線門檻（null 表示不積雪） */
export function patch(mat, opt = {}) {
  const { snow = .55, leaf = 0, puff = 0, light = 0, frag = '', vert = '', uniforms = {}, sway = 0 } = opt;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${UNI} varying vec3 vWP; varying vec3 vWN; varying float vH; ${NOISE} ${opt.vpars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vH=0.;
      #ifdef USE_INSTANCING
        vH=h21(instanceMatrix[3].xz*.37+.5);
        ${sway ? `transformed.x+=sin(uTime*1.3+instanceMatrix[3].x*.3+instanceMatrix[3].z*.2)*${sway.toFixed(3)}*max(0.,position.y);` : ''}
      #endif
      ${puff ? `transformed+=vec3(0.,1.,0.)*step(.2,objectNormal.y)*uSnow*${puff.toFixed(2)};` : ''}
      ${vert}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp_=vec4(transformed,1.); vec3 wn_=objectNormal;
      #ifdef USE_INSTANCING
        wp_=instanceMatrix*wp_; wn_=mat3(instanceMatrix)*wn_;
      #endif
      vWP=(modelMatrix*wp_).xyz; vWN=normalize(mat3(modelMatrix)*wn_);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${UNI} varying vec3 vWP; varying vec3 vWN; varying float vH; ${NOISE} ${opt.fpars || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float snowAmt=0.; float rough_=-1.;
      ${leaf === 1 ? `{ // 闊葉樹
        ${opt.solid ? 'float n=vn3(vWP*2.6), n2=n;' : 'float n=vn3(vWP*1.15), n2=vn3(vWP*3.1); if(uBare>.01 && n2<uBare*.6) discard;'}
        vec3 spr=mix(vec3(.30,.44,.10),vec3(.42,.52,.16),vH), sum=mix(vec3(.10,.22,.045),vec3(.17,.31,.07),vH);
        vec3 aut=vH<.3?vec3(.52,.13,.045):vH<.62?vec3(.62,.30,.05):vH<.85?vec3(.55,.42,.09):vec3(.24,.28,.07);
        vec3 bare=vec3(.17,.135,.11);
        float t=max(.001,uSpr+uSum+uAut+uBare);
        vec3 c=(spr*uSpr+sum*uSum+aut*uAut+bare*uBare)/t;
        diffuseColor.rgb*=c*${opt.solid ? '(.12+1.05*smoothstep(.2,.85,n))' : '(.45+.75*n+.35*n2)'};
      }` : ''}
      ${leaf === 2 ? `{ // 杉
        float n2=vn3(vWP*${opt.solid ? '1.4' : '2.3'}); vec3 c=mix(vec3(.045,.105,.05),vec3(.085,.16,.065),vH);
        c=mix(c,vec3(.10,.13,.06),uAut*.35); diffuseColor.rgb*=c*(.45+1.0*n2)${opt.solid ? '*.8' : ''};
      }` : ''}
      ${leaf === 3 ? `{ // 櫻
        float n=vn3(vWP*2.6); if(uBare>.01 && n<uBare*.62) discard;
        vec3 c=vec3(.86,.62,.68)*uSpr+vec3(.13,.25,.06)*uSum+vec3(.55,.19,.06)*uAut+vec3(.17,.13,.11)*uBare;
        diffuseColor.rgb*=c/max(.001,uSpr+uSum+uAut+uBare)*(.6+.6*n);
      }` : ''}
      ${frag}
      ${snow === null ? '' : `{
        float nz=vn(vWP.xz*.9)*.6+vn(vWP.xz*4.3)*.4;
        snowAmt=smoothstep(${snow.toFixed(3)},${(snow + .16).toFixed(3)},normalize(vWN).y+(nz-.5)*.22)*smoothstep(0.,.55,uSnow+(nz-.5)*.45*step(.02,uSnow)*(1.-uSnow));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.96)*(.93+.09*nz),snowAmt);
      }`}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      if(rough_>=0.) roughnessFactor=rough_;
      roughnessFactor=mix(roughnessFactor,.82,snowAmt); roughnessFactor=mix(roughnessFactor,roughnessFactor*.55,uWet*(1.-snowAmt));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      ${light ? `totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.32)*uLU*${light.toFixed(2)}*(.35+.65*smoothstep(.15,.75,vWN.y+.2));` : ''}
      ${opt.emis || ''}`);
  };
  mat.customProgramCacheKey = () => JSON.stringify([snow, leaf, puff, light, sway, frag.length, vert.length, (opt.emis || '').length, opt.key || '']);
  return mat;
}

function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
let ANISO = 4; export const setAniso = (n) => { ANISO = n; };
export function tex(c, srgb = true, rep = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; return t;
}
const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

/** 葉簇貼圖：上緣留一條不透明帶給遠景實心樹冠使用 */
function leafCanvas(kind) {
  return cv(256, 256, (x, w, h) => {
    const r = rng(kind === 'cedar' ? 91 : 37); x.clearRect(0, 0, w, h);
    if (kind === 'cedar') for (let i = 0; i < 150; i++) { const u = r() * w, v = 26 + r() * 150, l = 34 + r() * 46, g = 120 + r() * 135; x.strokeStyle = rgb(g, g, g); x.lineWidth = 3 + r() * 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + (r() - .5) * 12, v + l * .6, u + (r() - .5) * 26, v + l); x.stroke(); if (u < 20) { x.beginPath(); x.moveTo(u + w, v); x.lineTo(u + w + 4, v + l); x.stroke(); } }
    else for (let i = 0; i < 190; i++) { const a = r() * 6.283, d = Math.pow(r(), .62) * 100, u = 128 + Math.cos(a) * d, v = 142 + Math.sin(a) * d * .96, g = 135 + r() * 120, l = 9 + r() * 9; x.save(); x.translate(u, v); x.rotate(r() * 6.28); x.fillStyle = rgb(g, g, g); x.beginPath(); x.ellipse(0, 0, l, l * .5, 0, 0, 7); x.fill(); x.fillStyle = rgb(g * .8, g * .8, g * .8); x.fillRect(-l, -.6, l * 2, 1.2); x.restore(); }
    x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, w, 16);
  });
}
function thatchCanvas(cut) {
  return cv(512, 512, (x, w, h) => {
    const r = rng(cut ? 5 : 3); x.fillStyle = cut ? '#8d7a5c' : '#75695a'; x.fillRect(0, 0, w, h);
    if (cut) { // 茅的切口
      for (let i = 0; i < 15000; i++) { const v = r(); x.fillStyle = v < .35 ? rgb(52, 40, 28, .75) : rgb(150 + r() * 70, 126 + r() * 55, 84 + r() * 45, .8); const s = 1 + r() * 2.2; x.beginPath(); x.ellipse(r() * w, r() * h, s, s * .7, 0, 0, 7); x.fill(); }
      for (let i = 0; i < 9; i++) { x.fillStyle = rgb(40, 30, 22, .18); x.fillRect(0, i * h / 9 + r() * 8, w, 5); }
      return;
    }
    for (let i = 0; i < 17000; i++) { const v = r(), px = r() * w, py = r() * h, l = 14 + r() * 46; const b = 62 + v * 100; x.strokeStyle = rgb(b * 1.06, b * .96, b * .80, .42); x.lineWidth = .7 + r() * 1.3; for (const o of [0, -h]) { x.beginPath(); x.moveTo(px, py + o); x.lineTo(px + (r() - .5) * 5, py + l + o); x.stroke(); } }
    for (let i = 0; i < 12; i++) { const y = i * h / 12; const g = x.createLinearGradient(0, y, 0, y + h / 12); g.addColorStop(0, rgb(30, 24, 18, .0)); g.addColorStop(.86, rgb(30, 24, 18, .04)); g.addColorStop(1, rgb(24, 18, 12, .3)); x.fillStyle = g; x.fillRect(0, y, w, h / 12); }
    for (let i = 0; i < 26; i++) { const px = r() * w, py = r() * h, s = 20 + r() * 60; const g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, rgb(70, 84, 44, .2)); g.addColorStop(1, rgb(70, 84, 44, 0)); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  });
}
function woodCanvas() {
  return cv(512, 512, (x, w, h) => {
    const r = rng(9), n = 14;
    for (let i = 0; i < n; i++) {
      const x0 = i * w / n, b = 92 + r() * 44; x.fillStyle = rgb(b * 1.0, b * .80, b * .62); x.fillRect(x0, 0, w / n, h);
      for (let k = 0; k < 90; k++) { const px = x0 + r() * w / n; const d = r() < .5 ? -1 : 1; x.strokeStyle = d < 0 ? rgb(30, 20, 14, .16) : rgb(200, 170, 130, .12); x.lineWidth = .6 + r(); x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + 3 * (r() - .5), h * .3, px + 3 * (r() - .5), h * .6, px, h); x.stroke(); }
      x.fillStyle = rgb(14, 9, 6, .8); x.fillRect(x0, 0, 2.2, h);
    }
  });
}
function shojiCanvas(em) {
  return cv(256, 256, (x, w, h) => {
    x.fillStyle = em ? '#f3c887' : '#e9e4d6'; x.fillRect(0, 0, w, h);
    if (em) { const g = x.createRadialGradient(w / 2, h * .6, 10, w / 2, h * .6, w * .7); g.addColorStop(0, '#ffe1a8'); g.addColorStop(1, '#c98440'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    x.fillStyle = em ? '#1c0f06' : '#4b3626'; for (let i = 0; i <= 4; i++) x.fillRect(i * w / 4 - 4, 0, 8, h); for (let i = 0; i <= 4; i++) x.fillRect(0, i * h / 4 - 3.5, w, 7);
  });
}
function speckle(base, amp, n, sz = 1.6, seed = 4) {
  return cv(256, 256, (x, w, h) => { const r = rng(seed); x.fillStyle = rgb(...base); x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const d = (r() - .5) * amp; x.fillStyle = rgb(base[0] + d, base[1] + d, base[2] + d, .6); const s = sz * (.5 + r()); x.fillRect(r() * w, r() * h, s, s); } });
}
function stoneCanvas() {
  return cv(512, 512, (x, w, h) => {
    const r = rng(12); x.fillStyle = '#3c3a34'; x.fillRect(0, 0, w, h);
    const rows = 7; for (let j = 0; j < rows; j++) { let px = -30 * r(); const hh = h / rows; while (px < w) { const ww = 46 + r() * 62, b = 104 + r() * 62; for (const o of [0, w, -w]) { x.fillStyle = rgb(b, b * .985, b * .93); x.beginPath(); x.roundRect(px + 3 + o, j * hh + 3 + r() * 3, ww - 6, hh - 7, 15); x.fill(); } for (let k = 0; k < 30; k++) { x.fillStyle = rgb(b - 40 * r(), b - 30 * r(), b - 40 * r(), .25); x.fillRect(px + r() * ww, j * hh + r() * hh, 5 * r(), 4 * r()); } px += ww; } }
  });
}
function tileCanvas() {
  return cv(256, 256, (x, w, h) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0); g.addColorStop(0, '#23272b'); g.addColorStop(.4, '#596067'); g.addColorStop(1, '#2a2f34'); x.fillStyle = g; x.fillRect(i * 32, j * 32, 32, 32); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(i * 32, j * 32 + 28, 32, 4); } });
}
function metalCanvas() {
  return cv(128, 128, (x, w, h) => { x.fillStyle = '#8b8b8b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(i * 32, 0, 3, h); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(i * 32 + 3, 0, 2, h); } });
}

export let MAT = null;
export function makeMaterials() {
  const LT = tex(leafCanvas('leaf')), CT = tex(leafCanvas('cedar'));
  if (MAT) return MAT;
  const S = (o) => new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, ...o });
  const th = thatchCanvas(false), tc = thatchCanvas(true), wd = woodCanvas(), st = stoneCanvas();
  const thB = tex(th, false), wdB = tex(wd, false), stB = tex(st, false);
  MAT = {
    thatch: patch(S({ map: tex(th), bumpMap: thB, bumpScale: 2.4, roughness: 1 }), { snow: .30, puff: .42, light: 1.0, key: 't' }),
    cut: patch(S({ map: tex(tc), bumpMap: tex(tc, false), bumpScale: 1.6, roughness: 1 }), { snow: .8, light: .9, key: 'c' }),
    wood: patch(S({ map: tex(wd), bumpMap: wdB, bumpScale: .8, roughness: .85 }), { snow: .8, light: .5, key: 'w' }),
    plaster: patch(S({ map: tex(speckle([228, 222, 208], 22, 5000)), roughness: .95 }), { snow: .8, light: .45 }),
    shoji: patch(S({ map: tex(shojiCanvas(false)), emissiveMap: tex(shojiCanvas(true)), emissive: 0xffffff, emissiveIntensity: 1, roughness: .8 }), { snow: null, emis: 'totalEmissiveRadiance*=uNight*1.35;', key: 'sj' }),
    stone: patch(S({ map: tex(st), bumpMap: stB, bumpScale: 2, roughness: .95 }), { snow: .7 }),
    concrete: patch(S({ map: tex(speckle([150, 150, 146], 34, 6000)), roughness: .95 }), { snow: .7 }),
    tile: patch(S({ map: tex(tileCanvas()), roughness: .5, metalness: .1 }), { snow: .5, puff: .25 }),
    metal: patch(S({ map: tex(metalCanvas()), roughness: .55, metalness: .25 }), { snow: .5, puff: .25 }),
    paint: patch(S({ roughness: .45 }), { snow: .85 }),
    cloth: patch(S({ roughness: .95, side: THREE.DoubleSide }), { snow: null }),
    skin: patch(S({ roughness: .75 }), { snow: null, key: 'sk' }),
    straw: patch(S({ map: tex(th), color: 0xffe2a4, roughness: 1 }), { snow: .55 }),
    glow: patch(S({ emissive: 0xffa24a, emissiveIntensity: 1, roughness: .6 }), { snow: null, emis: 'totalEmissiveRadiance*=.12+uNight*2.4;', key: 'gl' }),
    glass: new THREE.MeshStandardMaterial({ color: 0x1b2730, roughness: .12, metalness: .4, vertexColors: true }),
    leaf: patch(S({ map: LT, alphaTest: .42, roughness: 1 }), { snow: .42, leaf: 1 }),
    cedar: patch(S({ map: CT, alphaTest: .42, roughness: 1 }), { snow: .22, leaf: 2 }),
    sakura: patch(S({ map: LT, alphaTest: .42, roughness: 1 }), { snow: .5, leaf: 3 }),
    leafFar: patch(S({ roughness: 1, side: THREE.FrontSide }), { snow: .3, leaf: 1, solid: 1, key: 'lf' }), cedarFar: patch(S({ roughness: 1, side: THREE.FrontSide }), { snow: .22, leaf: 2, solid: 1, key: 'cf' }),
    trunk: patch(S({ color: 0x5a4736, roughness: 1 }), { snow: .8 }),
  };
  return MAT;
}
export { NOISE, UNI };
