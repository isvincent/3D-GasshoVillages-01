// 庄川流域立體地圖：真實高程（1 單位 = 100 公尺，高度放大 1.7 倍）
import * as THREE from 'three';
import { Builder } from '../core/builder.js';
import { MAT, makeMaterials, patch } from '../core/materials.js';
import { gassho } from '../core/gassho.js';
import { label } from '../core/props.js';
import { waterMat } from '../core/terrain.js';
import { Weather } from '../core/fx.js';
import { V, M4, clamp, rng } from '../core/util.js';
import { VALLEY, GEO } from '../data/content.js';
export class Valley {
  constructor(app) { Object.assign(this, { app, id: 'valley', cfg: { stations: VALLEY, focus: [0, 0] }, scene: new THREE.Scene(), picks: [], ups: [], people: [], things: {}, markers: [], acts: {}, houses: [] }); this.fog = .0009; this.minD = 25; this.maxD = 420; this.shadow = 120; this.shadowMin = 60; }
  async load(progress = () => {}) {
    makeMaterials(); const [j, b] = await Promise.all([fetch('assets/geo/valley.json').then(r => r.json()), fetch('assets/geo/valley.bin').then(r => r.arrayBuffer())]), H = new Uint16Array(b), { nx, nz } = j, KX = 111.32 * Math.cos(36.34 * Math.PI / 180) * 10, KZ = 1109.6, EX = 1.7, w = (j.lo1 - j.lo0) * KX, d = (j.la1 - j.la0) * KZ, X = (lo) => (lo - (j.lo0 + j.lo1) / 2) * KX, Z = (la) => ((j.la0 + j.la1) / 2 - la) * KZ, h0 = 180;
    const hh = (x, z) => { const u = clamp((x / w + .5) * (nx - 1), 0, nx - 1.001), v = clamp((z / d + .5) * (nz - 1), 0, nz - 1.001), i = u | 0, k = v | 0, a = u - i, c = v - k, q = (m, n) => H[n * nx + m] / 10; return ((q(i, k) * (1 - a) + q(i + 1, k) * a) * (1 - c) + (q(i, k + 1) * (1 - a) + q(i + 1, k + 1) * a) * c - h0) / 100 * EX; };
    const g = new THREE.PlaneGeometry(w, d, nx - 1, nz - 1).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (H[i] / 10 - h0) / 100 * EX); g.computeVertexNormals(); const slope = `
      float a=vn(vWP.xz*.35),b2=vn(vWP.xz*1.7),c2=vn(vWP.xz*6.);float t=max(.001,uSpr+uSum+uAut+uBare);float e=vWP.y/1.7*100.+180.;
      vec3 f=(vec3(.10,.19,.05)*uSpr+vec3(.05,.12,.03)*uSum+mix(vec3(.36,.13,.03),vec3(.34,.26,.06),a)*uAut+vec3(.17,.14,.12)*uBare)/t;f=mix(f,vec3(.035,.075,.035),smoothstep(.5,.66,vn(vWP.xz*.16+4.)));f*=.55+.55*b2+.35*c2;
      float fl=smoothstep(.955,.99,normalize(vWN).y)*(1.-smoothstep(560.,760.,e));vec3 v=(vec3(.24,.32,.10)*uSpr+vec3(.17,.30,.06)*uSum+vec3(.44,.35,.13)*uAut+vec3(.32,.27,.18)*uBare)/t*(.75+.35*b2);
      diffuseColor.rgb=mix(f,v,fl*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.96),smoothstep(1250.,1600.,e+a*160.)*uAut*.55*smoothstep(.55,.85,vWN.y));`;
    const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ roughness: 1 }), { snow: .36, key: 'va', frag: `{${slope}}` })); m.receiveShadow = m.castShadow = true; this.scene.add(m); progress(.4);
    // 側面地層與底座
    const B = new Builder(), side = (n, f) => { for (let i = 0; i < n; i++) { const [x0, z0] = f(i / n), [x1, z1] = f((i + 1) / n), a = hh(x0, z0), b3 = hh(x1, z1); let u = 0; for (const [q, c] of [[.45, 0x7a624a], [.75, 0x5f4d3d], [1, 0x453a31]]) { const A = -4 + (a + 4) * (1 - u), C = -4 + (b3 + 4) * (1 - u), A2 = -4 + (a + 4) * (1 - q), C2 = -4 + (b3 + 4) * (1 - q); B.quad('concrete', [x0, A2, z0], [x1, C2, z1], [x1, C, z1], [x0, A, z0], c, .2); u = q; } } }; side(60, t => [-w / 2 + t * w, d / 2]); side(60, t => [w / 2 - t * w, -d / 2]); side(90, t => [w / 2, d / 2 - t * d]); side(90, t => [-w / 2, -d / 2 + t * d]); B.box('wood', w + 9, 3, d + 9, 0, -7, 0, 0x5a4636, null, .06); B.box('wood', w + 5, 1, d + 5, 0, -4.6, 0, 0x7a604a, null, .06);
    // 河
    for (const r of j.river) { const P = [], N = [], I = []; const q = r.map(([lo, la]) => [X(lo), Z(la)]).filter(([x, z]) => Math.abs(x) < w / 2 && Math.abs(z) < d / 2); q.forEach(([x, z], i) => { const a = q[Math.max(0, i - 1)], b3 = q[Math.min(q.length - 1, i + 1)]; let dx = b3[0] - a[0], dz = b3[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const y = Math.max(hh(x, z), hh(x + dz * .5, z - dx * .5), hh(x - dz * .5, z + dx * .5)) + .16; for (const s of [1, -1]) { P.push(x + dz * .62 * s, y, z - dx * .62 * s); N.push(0, 1, 0); } if (i) { const o = i * 2; I.push(o - 2, o, o - 1, o - 1, o, o + 1); } }); if (q.length < 2) continue; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setIndex(I); const mt = this.wm || (this.wm = new THREE.MeshStandardMaterial({ color: 0x4fb3b5, roughness: .25, emissive: 0x0d3a40, side: THREE.DoubleSide })); this.scene.add(new THREE.Mesh(G, mt)); }
    // 三村模型
    const V3 = [['ogi', '荻町', '白川鄉・60 棟', 'shira', [[0, 0], [2.3, .6], [-2.1, 1.1], [.6, 2.6], [-1.4, -1.9], [1.6, -2.2], [3.6, -1.2]]], ['ain', '相倉', '五箇山・20 棟', 'goka', [[0, 0], [2.2, -.6], [-1.8, 1.2], [.6, 2.1]]], ['sug', '菅沼', '五箇山・9 棟', 'goka', [[0, 0], [2, .9], [-1.6, 1]]]]; const wpos = this.wpos = {};
    V3.forEach(([id, n, sub, st, pts], k) => { const cx = X(GEO[id][1]), cz = Z(GEO[id][0]), y = hh(cx, cz); pts.forEach(([a, c], i) => { const x = cx + a * 1.15, z = cz + c * 1.15; B.push(M4(x, Math.max(hh(x, z), y) - .1, z, 1.35, .105)); B.box('stone', 21, 6, 15, 0, -6, 0, 0x9a8f78); gassho(B, { w: 17, d: 11, style: st, seed: i + k * 9 }); B.pop(); }); B.rod('metal', [cx, y + 1.2, cz], [cx, y + 9.6, cz], .05, 0xf4f1ea, 5); const l = label(n, { sub, size: 4.2 }); l.position.set(cx, y + 12.4, cz); l.userData.pick = { type: 'world', id, name: `進入${n}` }; l.userData.b = l.scale.clone(); this.scene.add(l); this.markers.push(l); this.picks.push(l); const pr = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 5, 12)); pr.visible = false; pr.position.set(cx, y + 2, cz); pr.updateMatrixWorld(); pr.userData.pick = { type: 'world', id, name: `進入${n}` }; this.picks.push(pr); wpos[id] = [cx, y, cz]; });
    this.scene.add(B.build(MAT)); this.ground = (x, z) => Math.abs(x) < w / 2 && Math.abs(z) < d / 2 ? hh(x, z) + 1.5 : -3; this.weather = new Weather(10); this.weather.set('none'); this.scene.add(this.weather.m); const mid = [0, 1, 2].map(k => (wpos.ogi[k] + wpos.ain[k] + wpos.sug[k]) / 3); this.view = { p: V(-72, 104, 206), t: V(-16, 0, 6) }; progress(.9); return this;
  }
  stationView() { return { p: this.view.p.clone(), t: this.view.t.clone() }; }
  update(dt, cam) { this.markers.forEach((m) => { const k = clamp(m.position.distanceTo(cam.position) / 150, .5, 1.9) * (innerWidth < 700 ? 1.5 : 1); m.scale.set(m.userData.b.x * k, m.userData.b.y * k, 1); }); }
}
