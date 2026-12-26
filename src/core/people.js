// 人物：可行走、工作、舞蹈與對話的關節式角色
import * as THREE from 'three';
import { Builder } from './builder.js';
import { MAT } from './materials.js';
import { V, rng } from './util.js';
const SKIN = [0xe7b894, 0xdca57f, 0xf0c6a4, 0xcf9670];
/** o: { kind, top, bottom, hat, hair, sex, robe, happi, seed, scale } */
export function person(o = {}) {
  const r = rng((o.seed || 1) * 131), sk = SKIN[r() * 4 | 0], top = o.top ?? 0x3b5273, bot = o.bottom ?? 0x2f3440, hair = o.hair ?? (r() < .2 ? 0x8a8683 : 0x1d1815), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const B = new Builder(), k = 'cloth', robe = o.robe;
  // 軀幹（橢圓車削）
  const lathe = (pts, c, sz = .66) => { const q = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 14); q.scale(1, 1, sz); B.geo(k, q, null, c); };
  if (robe) lathe([[.27, .06], [.25, .5], [.2, .86], [.185, .98], [.225, 1.2], [.225, 1.34], [.15, 1.44], [.06, 1.47]], top);
  else { lathe([[.0, .8], [.155, .8], [.185, .9], [.17, 1.02]], bot, .74); lathe([[.2, .82], [.19, .95], [.185, 1.05], [.225, 1.24], [.222, 1.35], [.15, 1.44], [.06, 1.47]], top); }
  if (o.happi || robe) { for (const s of [1, -1]) B.box(k, .035, .5, .012, s * .06, .96, .145, o.trim ?? 0xf2efe6, [0, 0, s * .16]); B.cyl(k, .197, .197, .075, 0, .97, 0, o.obi ?? 0x1c2438, 14); }
  if (o.apron) B.box(k, .3, .5, .02, 0, .55, .145, o.apron);
  B.cyl(k, .052, .06, .1, 0, 1.43, 0, sk, 8);
  // 頭
  B.ball(k, .105, 0, 1.615, .005, sk, .93, 1.14, 1, 14); B.ball(k, .017, 0, 1.6, .112, sk, .9, 1.1, 1, 6); for (const s of [1, -1]) { B.ball(k, .012, s * .038, 1.628, .098, 0x17120f, 1, .8, .5, 6); B.ball(k, .022, s * .098, 1.61, 0, sk, .5, 1, .9, 6); B.box(k, .032, .006, .01, s * .038, 1.652, .1, hair); } B.box(k, .036, .008, .01, 0, 1.562, .1, 0xa8574a);
  if (o.hair !== null) { B.ball(k, .112, 0, 1.645, -.014, hair, .98, 1.02, 1.0, 12); if (o.sex === 'f') { B.ball(k, .06, 0, 1.68, -.115, hair); } }
  // 帽飾
  if (o.hat === 'kasa') B.cyl('straw', .015, .33, .17, 0, 1.68, 0, 0xffffff, 18); else if (o.hat === 'ayai') { B.cyl('straw', .1, .26, .06, 0, 1.69, 0, 0xffffff, 16); B.cyl('straw', .07, .1, .13, 0, 1.75, 0, 0xffffff, 10); } else if (o.hat === 'towel') { B.cyl(k, .119, .119, .05, 0, 1.665, 0, 0xf5f2ea, 14); B.box(k, .12, .03, .04, 0, 1.67, .118, 0xf5f2ea, [0, 0, .3]); } else if (o.hat === 'cap') { B.ball(k, .122, 0, 1.655, 0, o.hatC ?? 0xb23b32, 1, .92, 1); B.box(k, .16, .012, .12, 0, 1.665, .14, o.hatC ?? 0xb23b32); } else if (o.hat === 'eboshi') B.cyl(k, .05, .1, .19, 0, 1.7, -.01, 0x101014, 10); else if (o.hat === 'knit') { B.ball(k, .124, 0, 1.66, 0, o.hatC ?? 0x2d6a78, 1, 1, 1); B.ball(k, .035, 0, 1.79, 0, 0xffffff); } else if (o.hat === 'tenugui') { B.ball(k, .123, 0, 1.655, -.01, 0xf3efe5, 1, 1, 1); }
  if (o.pack) { B.box(k, .27, .36, .15, 0, 1.0, -.2, o.pack); B.box(k, .2, .15, .05, 0, 1.03, -.29, o.pack); } if (o.camera) { B.box(k, .13, .085, .07, 0, 1.13, .19, 0x17181b); B.cyl(k, .032, .032, .06, 0, 1.14, .25, 0x222222, 10, [Math.PI / 2, 0, 0]); }
  body.add(B.build(MAT));
  const limb = (fn) => { const b = new Builder(); fn(b); return b.build(MAT); };
  const mkArm = (s) => { const up = new THREE.Group(), lo = new THREE.Group(); up.position.set(s * .235, 1.36, 0); up.add(limb(b => { b.ball(k, .068, 0, 0, 0, top); b.cyl(k, .064, .052, .28, 0, -.28, 0, top, 9); if (robe || o.happi) b.box(k, .1, .2, .22, 0, -.36, -.02, top); })); lo.position.y = -.28; lo.add(limb(b => { b.cyl(k, .05, .036, .24, 0, -.24, 0, o.sleeve === 0 ? sk : top, 8); b.ball(k, .042, 0, -.28, .005, sk, .8, 1.25, .6, 8); })); up.add(lo); body.add(up); up.rotation.z = s * .09; return { up, lo }; };
  const mkLeg = (s) => { const up = new THREE.Group(), lo = new THREE.Group(); up.position.set(s * .088, .84, 0); up.add(limb(b => { b.cyl(k, .086, .064, .42, 0, -.42, 0, bot, 9); })); lo.position.y = -.42; lo.add(limb(b => { b.ball(k, .062, 0, 0, 0, bot); b.cyl(k, .06, .042, .36, 0, -.36, 0, o.leg ?? bot, 8); b.box(k, .09, .07, .235, 0, -.42, .045, o.shoe ?? 0x2a211b); })); up.add(lo); if (!robe) g.add(up); else { up.position.y = .5; up.scale.y = .58; g.add(up); } return { up, lo }; };
  const P = { g, body, aL: mkArm(1), aR: mkArm(-1), lL: mkLeg(1), lR: mkLeg(-1), o, t: r() * 9, act: o.act || 'idle', hold: null };
  g.scale.setScalar((o.scale || 1) * (o.sex === 'f' ? .95 : 1.02) * (.97 + r() * .06)); g.userData.person = P; return P;
}
export function holdItem(P, side, fn) { const b = new Builder(); fn(b); const m = b.build(MAT); m.position.y = -.29; (side === 'L' ? P.aL : P.aR).lo.add(m); return m; }
const S = Math.sin;
export function animate(P, dt, moving = false) {
  const t = P.t += dt, { aL, aR, lL, lR, body } = P; const rest = () => { aL.up.rotation.x = S(t * 1.4) * .03; aR.up.rotation.x = -S(t * 1.4) * .03; aL.lo.rotation.x = aR.lo.rotation.x = -.12; lL.up.rotation.x = lR.up.rotation.x = lL.lo.rotation.x = lR.lo.rotation.x = 0; body.rotation.set(0, S(t * .5) * .05, 0); body.position.y = S(t * 1.7) * .004; };
  if (P.wave > 0) { P.wave -= dt; rest(); aR.up.rotation.x = -.2; aR.up.rotation.z = -2.55; aR.lo.rotation.z = S(t * 9) * .4; aR.lo.rotation.x = 0; return; } aR.up.rotation.z = -.09; aR.lo.rotation.z = 0; aL.up.rotation.z = .09;
  if (moving || P.act === 'walk') { const w = t * 5.6 * (P.sp || 1), a = .52; lL.up.rotation.x = S(w) * a; lR.up.rotation.x = -S(w) * a; lL.lo.rotation.x = Math.max(0, -S(w - .9)) * .85; lR.lo.rotation.x = Math.max(0, S(w - .9)) * .85; aL.up.rotation.x = -S(w) * .42; aR.up.rotation.x = S(w) * .42; aL.lo.rotation.x = aR.lo.rotation.x = -.35; body.position.y = Math.abs(S(w)) * .022; body.rotation.set(.04, S(w) * .06, 0); return; }
  rest();
  switch (P.act) {
    case 'photo': aL.up.rotation.x = aR.up.rotation.x = -1.35; aL.lo.rotation.x = aR.lo.rotation.x = -1.15; aL.up.rotation.z = -.25; aR.up.rotation.z = .25; body.rotation.y = S(t * .35) * .35; break;
    case 'thatch': body.rotation.x = .55 + S(t * 2.4) * .08; aL.up.rotation.x = -1.5 + S(t * 4.8) * .3; aR.up.rotation.x = -1.7 - S(t * 4.8) * .5; aR.lo.rotation.x = -.5; lL.up.rotation.x = -.7; lL.lo.rotation.x = .9; break;
    case 'pull': body.rotation.x = .2 + S(t * 1.8) * .22; aL.up.rotation.x = -1.6 + S(t * 1.8) * .5; aR.up.rotation.x = -1.6 - S(t * 1.8) * .5; aL.lo.rotation.x = aR.lo.rotation.x = -.6; break;
    case 'paper': body.rotation.x = .28 + S(t * 1.5) * .07; aL.up.rotation.x = aR.up.rotation.x = -1.0 + S(t * 1.5) * .28; aL.lo.rotation.x = aR.lo.rotation.x = -.45 + S(t * 1.5 + 1) * .18; break;
    case 'hoe': { const k = (S(t * 2.1) + 1) / 2; body.rotation.x = .16 + (1 - k) * .45; aL.up.rotation.x = aR.up.rotation.x = -.8 - k * 1.5; aL.lo.rotation.x = aR.lo.rotation.x = -.4; break; }
    case 'sweep': body.rotation.set(.18, S(t * 1.9) * .32, 0); aL.up.rotation.x = -.85; aR.up.rotation.x = -.6; aL.lo.rotation.x = -.7; aR.lo.rotation.x = -.5; break;
    case 'sit': lL.up.rotation.x = lR.up.rotation.x = -1.5; lL.lo.rotation.x = lR.lo.rotation.x = 1.45; aL.up.rotation.x = aR.up.rotation.x = -.5; aL.lo.rotation.x = aR.lo.rotation.x = -.75; break;
    case 'drum': aL.up.rotation.x = -1.2 + Math.max(0, S(t * 6)) * -.7; aR.up.rotation.x = -1.2 + Math.max(0, -S(t * 6)) * -.7; aL.lo.rotation.x = aR.lo.rotation.x = -.5; break;
    case 'flute': aL.up.rotation.x = aR.up.rotation.x = -1.15; aL.lo.rotation.x = -1.6; aR.lo.rotation.x = -1.5; aL.up.rotation.z = -.3; aR.up.rotation.z = -.5; body.rotation.z = S(t * 1.2) * .06; break;
    case 'sasara': { const w = t * 2.6; aL.up.rotation.x = aR.up.rotation.x = -1.15 + S(w) * .55; aL.up.rotation.z = -.15 + S(w * .5) * .4; aR.up.rotation.z = .15 - S(w * .5) * .4; aL.lo.rotation.x = aR.lo.rotation.x = -.55; body.rotation.set(.1 + S(w) * .12, S(w * .5) * .5, 0); body.position.y = -.05 + Math.abs(S(w)) * .05; lL.up.rotation.x = -.35 - S(w * .5) * .35; lL.lo.rotation.x = .5; lR.up.rotation.x = -.2; lR.lo.rotation.x = .35; break; }
    case 'bow': { const k = Math.max(0, S(t * .8)); body.rotation.x = k * .75; aL.up.rotation.x = aR.up.rotation.x = -.95 - k * .2; aL.up.rotation.z = -.42; aR.up.rotation.z = .42; aL.lo.rotation.x = aR.lo.rotation.x = -1.35; break; }
    case 'point': aR.up.rotation.x = -1.5 + S(t) * .06; aR.lo.rotation.x = -.05; aR.up.rotation.z = .15; aL.lo.rotation.x = -.4; break;
    case 'hold': aL.up.rotation.x = aR.up.rotation.x = -.95; aL.lo.rotation.x = aR.lo.rotation.x = -.6; break;
    case 'pour': aR.up.rotation.x = -1.1 + S(t * 1.1) * .2; aR.lo.rotation.x = -.6 + S(t * 1.1) * .2; aL.up.rotation.x = -.8; aL.lo.rotation.x = -.9; break;
    case 'talk': aR.up.rotation.x = -.6 + S(t * 2.2) * .3; aR.lo.rotation.x = -.9 + S(t * 3.1) * .3; body.rotation.y = S(t * .9) * .15; break;
  }
}
/** 沿折線來回走動 */
export class Walker {
  constructor(P, pts, h, speed = 1.05) { this.P = P; this.p = pts; this.h = h; this.v = speed; this.i = 0; this.d = 1; this.t = Math.random(); P.sp = speed; this.pause = 0; P.walker = this; }
  update(dt) {
    const P = this.P; if (P.talking) { animate(P, dt); return; } if (this.pause > 0) { this.pause -= dt; animate(P, dt); return; }
    const a = this.p[this.i], b = this.p[this.i + this.d]; if (!b) { this.d *= -1; this.pause = 1 + Math.random() * 4; return; }
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || .01; this.t += this.v * dt / L; if (this.t >= 1) { this.i += this.d; this.t = 0; if (Math.random() < .15) this.pause = 2 + Math.random() * 3; return; }
    const x = a[0] + (b[0] - a[0]) * this.t, z = a[1] + (b[1] - a[1]) * this.t; P.g.position.set(x, this.h(x, z), z); const y = Math.atan2(b[0] - a[0], b[1] - a[1]); let e = y - P.g.rotation.y; e = Math.atan2(S(e), Math.cos(e)); P.g.rotation.y += e * Math.min(1, dt * 6); animate(P, dt, true);
  }
}
