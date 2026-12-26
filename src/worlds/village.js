// 村落場景共用骨架：地形、建築、樹、人物、互動物件、站點
import * as THREE from 'three';
import { Builder } from '../core/builder.js';
import { MAT, makeMaterials, G } from '../core/materials.js';
import { gassho, house, kura, itakura, shrineHall } from '../core/gassho.js';
import { loadGeo, terrain } from '../core/terrain.js';
import { forest, plants, maskReader } from '../core/nature.js';
import { person, animate, Walker } from '../core/people.js';
import { Weather, Smoke } from '../core/fx.js';
import { Driver, bird, label } from '../core/props.js';
import { V, M4, rng, clamp, lerp } from '../core/util.js';

export class Village {
  constructor(cfg, app) {
    Object.assign(this, { cfg, app, id: cfg.id, scene: new THREE.Scene(), picks: [], people: [], ups: [], walkers: [], things: {}, houses: [], markers: [] });
    this.fog = cfg.fog ?? .00062; this.minD = 2.6; this.maxD = 620; this.shadow = 95;
  }
  async load(progress = () => {}) {
    makeMaterials(); const c = this.cfg, j = this.geo = await loadGeo(c.geo); progress(.25); this.ground = j.h; this.byId = {}; for (const b of j.b) this.byId[b.i] = b;
    const t = this.terrain = await terrain(j); this.scene.add(t); progress(.45); this.mask = await maskReader(j); await this.idle();
    this.buildings(); progress(.62); await this.idle();
    const clr = c.clear || [], N = j.nt; let k = 0; for (let i = 0; i < N; i++) { const x = j.T[i * 4] / 10, z = j.T[i * 4 + 1] / 10; if (clr.some(q => Math.hypot(x - q[0], z - q[1]) < q[2])) continue; if (k !== i) j.T.copyWithin(k * 4, i * 4, i * 4 + 4); k++; } j.nt = k;
    this.scene.add(this.forest = forest(j, { near: c.nearTrees ?? 250, cx: c.focus[0], cz: c.focus[1], extra: this.garden(), keep: this.sightKeeper() })); progress(.78); await this.idle();
    this.scene.add(plants(j, this.mask, { cx: c.focus[0], cz: c.focus[1], R: c.plantR ?? 190, n: c.plantN ?? 6500 }));
    this.weather = new Weather(); this.scene.add(this.weather.m); for (let i = 0; i < 3; i++) { const b = bird(); this.scene.add(b); this.ups.push((dt) => b.userData.update(dt, { x: c.focus[0], y: j.h(...c.focus), z: c.focus[1] })); }
    await c.decorate(this); progress(.92); await this.idle();
    this.smoke = new Smoke(this.houses.filter((h, i) => h.g && i % (c.smokeEvery ?? 5) === 0).map(h => ({ x: h.x, y: h.y + h.top - .4, z: h.z, s: .85 })), 14); this.scene.add(this.smoke.m);
    this.makeMarkers(); this.scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !this.dynamic(o)) { o.updateMatrixWorld(true); } }); return this;
  }
  idle() { return new Promise(r => setTimeout(r, 0)); }
  dynamic() { return false; }
  loc(b, u, v) { const c = Math.cos(b.ry), s = Math.sin(b.ry); return [b.x + u * c + v * s, b.z - u * s + v * c]; }
  roadNear(x, z) { let best = [1e9, 0, 0]; for (const r of this.geo.roads) for (let i = 1; i < r.p.length; i++) { const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z); if (d < best[0]) best = [d, px, pz]; } return best; }
  buildings() {
    const c = this.cfg, j = this.geo, B = new Builder(), goka = c.style === 'goka', S = c.special || {}, F = new Builder(); let gi = 0;
    for (const b of j.b) {
      const sp = S[b.i], area = b.w * b.d, dist = Math.hypot(b.x - c.focus[0], b.z - c.focus[1]); if (sp?.skip) continue; const [, rx, rz] = this.roadNear(b.x, b.z), dx = rx - b.x, dz = rz - b.z; b.ry = b.r;
      const cs = Math.cos(b.r), sn = Math.sin(b.r); if (goka && b.g) { if (dx * cs - dz * sn < 0) b.ry += Math.PI; } else if (dx * sn + dz * cs < 0) b.ry += Math.PI; if (sp?.flip) b.ry += Math.PI;
      let r, type; const T = dist < (c.detailR ?? 420) ? B : F; T.push(M4(b.x, b.y, b.z, b.ry)); const o = { w: b.w, d: b.d, seed: b.i + 1 };
      if (sp?.build) { r = sp.build(T, b, this) || { top: 6 }; type = sp.type || '建築'; }
      else if (sp?.own) { r = { top: 12 }; type = 'own'; }
      else if (b.g) { gi++; r = gassho(T, { ...o, style: c.style, noren: sp?.noren || (b.n && !goka ? [0x24406b, 0x7b2f28, 0x3f5b3a][b.i % 3] : 0) }); type = '合掌屋'; b.no = gi; }
      else if (sp?.kind === 'kura') { r = kura(T, o); type = '土藏'; } else if (sp?.kind === 'itakura') { r = itakura(T, o); type = '板倉'; } else if (sp?.kind === 'shrine') { r = shrineHall(T, o); type = '神社'; }
      else if (area < 62) { const m = b.i % 4; if (m === 0) { r = kura(T, o); type = '土藏'; } else if (m < 3) { r = itakura(T, { ...o, roof: dist < 330 ? 'thatch' : 'metal' }); type = '板倉／小屋'; } else { r = house(T, { ...o, floors: 1 }); type = '附屬屋'; } }
      else { r = house(T, { ...o, roof: b.i % 3 ? 'metal' : 'tile', floors: area > 600 ? 2 : b.d > 7.5 ? 2 : 1, pitch: area > 500 ? .35 : .6 }); type = '一般民家'; }
      T.pop(); b.top = r.top; b.type = type; b.info = r; this.houses.push(b);
      if (dist < 420) { const m = new THREE.Mesh(new THREE.BoxGeometry(b.w * .96, r.top * .9, b.d * .9)); m.visible = false; m.position.set(b.x, b.y + r.top * .45, b.z); m.rotation.y = b.ry; m.updateMatrixWorld(); m.userData.pick = { type: 'house', b, name: b.n || sp?.name || type }; this.picks.push(m); }
    }
    const a = B.build(MAT), f = F.build(MAT, { cast: false }); a.name = 'buildings'; this.scene.add(a, f);
  }
  /** 站點鏡頭附近與視線上的樹不種，避免枝葉擋住畫面 */
  sightKeeper() { const L = this.cfg.stations.map(s => { const { p, t } = this.stationView(s), n = 14, q = []; for (let i = 0; i <= n; i++) { const k = i / n * .9, x = lerp(p.x, t.x, k), z = lerp(p.z, t.z, k), y = lerp(p.y, t.y, k); if (y - this.ground(x, z) < 17) q.push([x, z, i ? lerp(7.5, s.gap ?? 5, k) : 13]); } return q; }).flat(); return (x, z) => !L.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2]); }
  garden() { // 屋旁庭樹
    const e = [...(this.cfg.trees || [])], r = rng(21); for (const b of this.houses) { if (!b.g && r() < .72) continue; for (let i = 0; i < 2; i++) { const a = r() * 6.28, d = Math.max(b.w, b.d) / 2 + 3 + r() * 3, x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d, m = this.mask(x, z); if (m.r > 40 || m.b > 90 || m.g > 80) continue; if (this.houses.some(h => Math.hypot(h.x - x, h.z - z) < Math.max(h.w, h.d) / 2 + 1.2)) continue; e.push([x, z, r() < .3 ? 's' : 'b', .3 + r() * .24]); } } return e;
  }
  /** 折線接續成長路徑 */
  chain(filter) { const L = this.geo.roads.filter(filter).map(r => r.p.slice()); if (!L.length) return []; const eq = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5; let best = []; while (L.length) { let c = L.shift(), go = true; while (go) { go = false; for (let i = 0; i < L.length; i++) { const s = L[i]; if (eq(c.at(-1), s[0])) c = c.concat(s.slice(1)); else if (eq(c.at(-1), s.at(-1))) c = c.concat(s.slice(0, -1).reverse()); else if (eq(c[0], s.at(-1))) c = s.concat(c.slice(1)); else if (eq(c[0], s[0])) c = s.slice().reverse().concat(c.slice(1)); else continue; L.splice(i, 1); go = true; break; } } const len = (p) => p.reduce((a, q, i) => i ? a + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0); if (len(c) > len(best)) best = c; } return best; }
  clip(p) { const { hx, hz } = this.geo; const out = []; for (const q of p) { if (Math.abs(q[0]) < hx - 6 && Math.abs(q[1]) < hz - 6) out.push(q); else if (out.length > 2) break; else out.length = 0; } return out; }
  /** 人物：spec{ at:[x,z]|path, face:[x,z]|rad, y, look:{person 參數}, name, say:[[問,答]] } */
  addPerson(s) {
    const P = person({ ...s.look, act: s.act, seed: s.seed || this.people.length + 3 }); P.spec = s; if (s.path) { const h = s.h || ((x, z) => this.ground(x, z) + .02); const w = new Walker(P, s.path, h, s.speed || .95 + (this.people.length % 4) * .1); this.walkers.push(w); P.g.position.set(s.path[0][0], h(...s.path[0]), s.path[0][1]); }
    else { const y = s.y ?? this.ground(...s.at) + .02; P.g.position.set(s.at[0], y, s.at[1]); if (s.face !== undefined) P.g.rotation.y = Array.isArray(s.face) ? Math.atan2(s.face[0] - s.at[0], s.face[1] - s.at[1]) : s.face; }
    if (s.act === 'sit') P.g.position.y -= .32; P.baseRot = P.g.rotation.y;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 1.9, 8)); m.visible = false; m.position.y = .95; m.userData.pick = { type: 'person', P, name: s.name || '村民' }; P.g.add(m); this.picks.push(m); this.scene.add(P.g); this.people.push(P); return P;
  }
  /** 互動物件：o{ obj, name, info, act(), drag, size } */
  addThing(id, o) { const { obj } = o; if (!obj.parent) this.scene.add(obj); const sz = o.size || [1.4, 1.6, 1.4], m = new THREE.Mesh(new THREE.BoxGeometry(...sz)); m.visible = false; m.position.y = o.py ?? sz[1] / 2; m.userData.pick = { type: 'thing', id, ...o }; obj.add(m); this.picks.push(m); this.things[id] = o; if (o.update) this.ups.push(o.update); return o; }
  place(obj, x, z, ry = 0, dy = 0) { obj.position.set(x, this.ground(x, z) + dy, z); obj.rotation.y = ry; this.scene.add(obj); return obj; }
  addDriver(id, g, path, speed, side, meta) { const d = new Driver(g, path, this.ground, speed, side); d.s = d.path.L * (meta.start ?? .3); this.scene.add(g); this.ups.push((dt) => d.update(dt)); this.addThing(id, { obj: g, size: meta.size || [4, 2, 2], name: meta.name, info: meta.info, act: () => { d.on = !d.on; return d.on ? `${meta.name}繼續行駛` : `${meta.name}停下來了`; }, driver: d, ride: true }); return d; }
  addScreen(s, x, z, ry) { this.place(s.g, x, z, ry); this.ups.push((dt) => s.update(dt, this.app.stage.camera)); const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3, .4)); m.visible = false; m.position.y = 1.6; m.userData.pick = { type: 'screen', s, name: '資訊顯示器' }; s.g.add(m); this.picks.push(m); return s; }
  stationView(s) { const b = s.b !== undefined ? this.byId[s.b] : null, x = b ? b.x : s.at[0], z = b ? b.z : s.at[1], y = this.ground(x, z) + (s.ty ?? 3), a = (s.a ?? 0) * Math.PI / 180, d = s.d ?? 26, t = V(x + (s.ox || 0), y, z + (s.oz || 0)); let p = V(t.x + Math.sin(a) * d, y + (s.h ?? 6), t.z + Math.cos(a) * d); if (s.loc) { const [x1, z1] = this.loc(b, ...s.loc); if (s.look) { const [x2, z2] = this.loc(b, ...s.look); t.x = x2; t.z = z2; } p = V(x1, this.ground(x1, z1) + (s.h ?? 6), z1); } if (s.eye) p = V(s.eye[0], (s.eyeAbs ?? this.ground(s.eye[0], s.eye[1])) + (s.eh ?? 1.8), s.eye[1]); p.y = Math.max(p.y, this.ground(p.x, p.z) + 1.5); return { p, t }; }
  makeMarkers() { this.cfg.stations.forEach((s, i) => { const b = s.b !== undefined ? this.byId[s.b] : null, x = s.mark ? s.mark[0] : b ? b.x : s.at[0], z = s.mark ? s.mark[1] : b ? b.z : s.at[1], y = this.ground(x, z) + (b && !s.mark ? (b.top || 6) + 3 : s.my ?? 5); const L = label(s.short || s.name); L.position.set(x, y, z); L.userData.base = [L.scale.x, L.scale.y]; L.userData.pick = { type: 'station', i, name: s.name }; this.scene.add(L); this.markers.push(L); this.picks.push(L); }); }
  update(dt, cam) {
    const st = this.app.stage, C = cam.position; for (const w of this.walkers) if (w.P.g.position.distanceToSquared(C) < 32000) { w.P.g.visible = true; w.update(dt); } else w.P.g.visible = false;
    for (const P of this.people) { if (P.walker) continue; const n = P.g.position.distanceToSquared(C) < 32000; P.g.visible = n && !P.hidden; if (n) animate(P, dt); }
    if ((this.lt = (this.lt || 0) - dt) < 0) { this.lt = .25; this.forest.userData.lod(C, { low: 62, std: 92, high: 170 }[st.quality]); }
    for (const u of this.ups) u(dt, cam); this.weather.update(dt, cam, st.pr, st.night); this.smoke.update(dt, st.pr, st.night);
    this.markers.forEach((m, i) => { const d = m.position.distanceTo(C), k = clamp(d * .0175, .35, 9) * (innerWidth < 700 ? 1.35 : 1); m.scale.set(m.userData.base[0] * k, m.userData.base[1] * k, 1); m.material.opacity = clamp((d - 26) / 18, 0, 1) * (this.app.showMarkers ? 1 : 0) * (this.app.touring && this.app.cur === i ? 0 : 1); m.visible = m.material.opacity > .02; });
  }
}
export { MAT, G };
