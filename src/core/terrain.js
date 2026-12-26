// 地形：國土地理院高程 + OSM 遮罩；四季地表著色、河面、遠山
import * as THREE from 'three';
import { patch } from './materials.js';
import { clamp } from './util.js';

export async function loadGeo(k) {
  const [j, b] = await Promise.all([fetch(`assets/geo/${k}.json`).then(r => r.json()), fetch(`assets/geo/${k}.bin`).then(r => r.arrayBuffer())]);
  const n = j.nx * j.nz, f = (o, c, off) => { const u = new Uint16Array(b.slice(o, o + c * 2)), a = new Float32Array(c); for (let i = 0; i < c; i++) a[i] = u[i] * (off ? 1 : .05) - (off || 60); return a; };
  j.H = f(0, n); j.W = f(n * 2, n); j.B = f(n * 4, j.nb * j.nb, 400); j.T = new Int16Array(b.slice(n * 4 + j.nb * j.nb * 2));
  for (const o of j.b) o.y -= j.base;
  const { nx, nz, g, hx, hz, H } = j;
  j.h = (x, z) => { const u = clamp((x + hx) / g, 0, nx - 1.001), v = clamp((z + hz) / g, 0, nz - 1.001), i = u | 0, k2 = v | 0, a = u - i, c = v - k2, o = k2 * nx + i; return (H[o] * (1 - a) + H[o + 1] * a) * (1 - c) + (H[o + nx] * (1 - a) + H[o + nx + 1] * a) * c; };
  j.wh = (x, z) => { const u = Math.round((x + hx) / g), v = Math.round((z + hz) / g); return j.W[clamp(v, 0, nz - 1) * nx + clamp(u, 0, nx - 1)]; };
  return j;
}
const loadT = (u, s) => new Promise((r) => new THREE.TextureLoader().load(u, (t) => { t.anisotropy = 4; if (s) t.colorSpace = THREE.SRGBColorSpace; r(t); }));

export async function terrain(j) {
  const g = new THREE.Group(), [mask, fo] = await Promise.all([loadT(`assets/geo/${j.k}_mask.png`), loadT(`assets/geo/${j.k}_forest.png`)]);
  const uni = { tMask: { value: mask }, tFor: { value: fo }, uHalf: { value: new THREE.Vector2(j.hx, j.hz) } };
  const mk = (far) => patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), {
    snow: .42, key: far ? 'gf' : 'gn', uniforms: uni, fpars: 'uniform sampler2D tMask,tFor;uniform vec2 uHalf;', frag: `{
      vec2 uv=vec2((vWP.x+uHalf.x)/(2.*uHalf.x),1.-(vWP.z+uHalf.y)/(2.*uHalf.y));
      vec3 m=vec3(0.); float fr=1.;
      ${far ? '' : 'm=texture2D(tMask,uv).rgb; fr=texture2D(tFor,uv).r;'}
      float n1=vn(vWP.xz*.055),n2=vn(vWP.xz*.42),n3=vn(vWP.xz*2.7),n4=vn(vWP.xz*11.);
      float t=max(.001,uSpr+uSum+uAut+uBare);
      vec3 gr=(vec3(.17,.25,.055)*uSpr+vec3(.09,.19,.03)*uSum+vec3(.25,.215,.075)*uAut+vec3(.23,.19,.11)*uBare)/t;
      gr*=.62+.42*n2+.26*n3+.22*n4; gr=mix(gr,gr*vec3(1.28,1.12,.75),smoothstep(.4,.8,n1)*.6);
      float sl=1.-normalize(vWN).y;
      vec3 fl=mix(vec3(.10,.085,.045),vec3(.17,.10,.04),uAut)*(.6+.8*n2*n3+.2*n4);
      ${far ? `vec3 fa=(vec3(.10,.17,.05)*uSpr+vec3(.055,.12,.03)*uSum+mix(vec3(.30,.13,.035),vec3(.30,.23,.06),n1)*uAut+vec3(.13,.11,.095)*uBare)/t;
        fl=mix(fa,vec3(.03,.065,.03),smoothstep(.45,.62,vn(vWP.xz*.0042+9.)))*(.55+.75*n2);` : ''}
      vec3 c=mix(gr,fl,smoothstep(.15,.7,fr));
      c=mix(c,vec3(.25,.23,.20)*(.55+.6*n2+.2*n4),smoothstep(.36,.55,sl)*.75);
      // 碎石、泥路
      vec3 gv=mix(vec3(.30,.275,.225),vec3(.42,.40,.36),n3)*(.75+.4*n4); c=mix(c,gv,smoothstep(.22,.55,m.b+(n3-.5)*.25));
      // 田
      float pd=smoothstep(.22,.34,m.g); float id=floor(m.g*16.)/16.;
      float row=.5+.5*sin((vWP.x*.87+vWP.z*.5)*5.2);
      vec3 psp=vec3(.075,.085,.07)+.02*n2, psu=mix(vec3(.10,.24,.03),vec3(.17,.31,.045),row)*(.8+.3*n4), pau=mix(vec3(.33,.245,.09),vec3(.24,.18,.09),smoothstep(.4,.6,vn(vec2(id*37.,2.))))*mix(.65,1.1,row)*(.8+.35*n4), pw=vec3(.17,.14,.10)*(.7+.5*n3);
      vec3 pc=(psp*uSpr+psu*uSum+pau*uAut+pw*uBare)/t; c=mix(c,pc,pd);
      float wet=pd*uSpr/t*(1.-uSnow); 
      // 柏油路
      float rd=smoothstep(.35,.6,m.r+(n4-.5)*.08); c=mix(c,vec3(.135,.137,.14)*(.86+.2*n4+.12*n2),rd);
      diffuseColor.rgb=c; rough_=mix(1.,.06,wet*step(.5,pd)); if(rd>.5) rough_=.85;
    }` });
  const { nx, nz } = j, P = new Float32Array(nx * nz * 3), I = [];
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const o = z * nx + x; P[o * 3] = -j.hx + x * j.g; P[o * 3 + 1] = j.H[o]; P[o * 3 + 2] = -j.hz + z * j.g; if (x < nx - 1 && z < nz - 1) I.push(o, o + nx, o + 1, o + 1, o + nx, o + nx + 1); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals();
  const me = new THREE.Mesh(G, mk(false)); me.receiveShadow = true; me.name = 'ground'; g.add(me); g.ground = me;
  // 遠山
  const N = j.nb, P2 = new Float32Array(N * N * 3), I2 = [], c = (N - 1) / 2;
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const o = z * N + x, X = (x - c) * j.bs, Z = (z - c) * j.bs; P2[o * 3] = X; P2[o * 3 + 2] = Z; const e = Math.max(Math.abs(X) - j.hx, Math.abs(Z) - j.hz); P2[o * 3 + 1] = j.B[o] - (e < 0 ? 60 : e < 150 ? 7 : 0); if (x < N - 1 && z < N - 1) I2.push(o, o + N, o + 1, o + 1, o + N, o + N + 1); }
  const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.BufferAttribute(P2, 3)); G2.setIndex(I2); G2.computeVertexNormals(); const f = new THREE.Mesh(G2, mk(true)); f.name = 'far'; g.add(f);
  // 河面
  const WP = [], WI = [], id = new Int32Array(nx * nz).fill(-1); let q = 0; for (let i = 0; i < nx * nz; i++) if (j.W[i] > -20) { id[i] = q++; WP.push(P[i * 3], j.W[i], P[i * 3 + 2]); }
  for (let z = 0; z < nz - 1; z++) for (let x = 0; x < nx - 1; x++) { const o = z * nx + x, a = id[o], b = id[o + 1], e = id[o + nx], d = id[o + nx + 1]; if (a >= 0 && b >= 0 && e >= 0 && d >= 0) WI.push(a, e, b, b, e, d); }
  if (q) { const G3 = new THREE.BufferGeometry(); G3.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); G3.setIndex(WI); G3.computeVertexNormals(); const w = new THREE.Mesh(G3, waterMat()); w.receiveShadow = true; w.name = 'water'; g.add(w); g.water = w; }
  return g;
}
let _wm; export function waterMat() {
  if (_wm) return _wm; const m = new THREE.MeshStandardMaterial({ color: 0x2f6a63, roughness: .08, metalness: .02, transparent: true, opacity: .9 });
  patch(m, { snow: null, key: 'wa', frag: `{ float f=vn(vWP.xz*.5+vec2(uTime*.35,uTime*.9)); float r=vn(vWP.xz*2.3-vec2(uTime*.6,-uTime*1.7)); diffuseColor.rgb*=.75+.5*f; diffuseColor.rgb+=vec3(.5,.55,.55)*smoothstep(.80,.93,f*.45+r*.62); }` });
  const o = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { o(s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { vec2 p=vWP.xz*1.6+vec2(uTime*.5,uTime*1.3); float e=.15; float a=vn(p)+.5*vn(p*2.7), b=vn(p+vec2(e,0.))+.5*vn((p+vec2(e,0.))*2.7), c=vn(p+vec2(0.,e))+.5*vn((p+vec2(0.,e))*2.7); normal=normalize(normal+(viewMatrix*vec4((a-b)*.5,0.,(a-c)*.5,0.)).xyz); }`); };
  return _wm = m;
}
