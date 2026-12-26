// 幾何收集器：依材質合併成少量 mesh，數百棟建築只需十來次 draw call
import * as THREE from 'three';
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), _nm = new THREE.Matrix3();
class Bucket { constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; } }
export class Builder {
  constructor() { this.b = {}; this.m = new THREE.Matrix4(); this.stack = []; }
  push(m) { this.stack.push(this.m.clone()); this.m.multiply(m); return this; }
  pop() { this.m = this.stack.pop(); return this; }
  bucket(k) { return this.b[k] || (this.b[k] = new Bucket()); }
  /** 四邊形：a,b,c,d 逆時針；uv 以公尺計 */
  quad(k, a, b, c, d, col = 0xffffff, us = .4, uvs = null) {
    const B = this.bucket(k), o = B.p.length / 3; _c.set(col);
    const e1 = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e2 = new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const n = e1.clone().cross(e2).normalize().transformDirection(this.m), w = e1.length() * us, h = e2.length() * us;
    const uv = uvs || [[0, 0], [w, 0], [w, h], [0, h]];
    [a, b, c, d].forEach((q, i) => { _v.set(...q).applyMatrix4(this.m); B.p.push(_v.x, _v.y, _v.z); B.n.push(n.x, n.y, n.z); B.u.push(uv[i][0], uv[i][1]); B.c.push(_c.r, _c.g, _c.b); });
    B.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this;
  }
  tri(k, a, b, c, col = 0xffffff, us = .4) {
    const B = this.bucket(k), o = B.p.length / 3; _c.set(col);
    const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize().transformDirection(this.m);
    const h = Math.abs(a[0] - b[0]) > Math.abs(a[2] - b[2]) ? 0 : 2;
    for (const q of [a, b, c]) { _v.set(...q).applyMatrix4(this.m); B.p.push(_v.x, _v.y, _v.z); B.n.push(n.x, n.y, n.z); B.u.push(q[h] * us, q[1] * us); B.c.push(_c.r, _c.g, _c.b); }
    B.i.push(o, o + 1, o + 2); return this;
  }
  /** 方塊，中心 x,z，底部 y；rx/ry/rz 旋轉 */
  box(k, w, h, d, x = 0, y = 0, z = 0, col = 0xffffff, rot = null, us = .4) {
    const m = new THREE.Matrix4().makeTranslation(x, y + h / 2, z); if (rot) m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
    this.push(m); const a = w / 2, b = h / 2, c = d / 2, q = (...p) => this.quad(k, ...p, col, us);
    q([-a, -b, c], [a, -b, c], [a, b, c], [-a, b, c]); q([a, -b, -c], [-a, -b, -c], [-a, b, -c], [a, b, -c]);
    q([a, -b, c], [a, -b, -c], [a, b, -c], [a, b, c]); q([-a, -b, -c], [-a, -b, c], [-a, b, c], [-a, b, -c]);
    q([-a, b, c], [a, b, c], [a, b, -c], [-a, b, -c]); q([-a, -b, -c], [a, -b, -c], [a, -b, c], [-a, -b, c]);
    return this.pop();
  }
  /** 兩點間的圓柱（柱、梁、繩） */
  rod(k, a, b, r = .1, col = 0xffffff, seg = 6, r2 = r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
    const g = new THREE.CylinderGeometry(r2, r, l, seg, 1); g.translate(0, l / 2, 0);
    return this.geo(k, g, new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), col);
  }
  geo(k, g, m = null, col = 0xffffff, uvS = 1) {
    const B = this.bucket(k), o = B.p.length / 3; _c.set(col); const M = m ? this.m.clone().multiply(m) : this.m; _nm.getNormalMatrix(M);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(M); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize();
      B.p.push(_v.x, _v.y, _v.z); B.n.push(_n.x, _n.y, _n.z); B.u.push(U ? U.getX(i) * uvS : 0, U ? U.getY(i) * uvS : 0);
      if (C) B.c.push(C.getX(i) * _c.r, C.getY(i) * _c.g, C.getZ(i) * _c.b); else B.c.push(_c.r, _c.g, _c.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) B.i.push(o + g.index.getX(i)); else for (let i = 0; i < P.count; i++) B.i.push(o + i);
    return this;
  }
  cyl(k, r1, r2, h, x, y, z, col, seg = 10, rot = null) { const m = new THREE.Matrix4().makeTranslation(x, y + h / 2, z); if (rot) m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))); return this.geo(k, new THREE.CylinderGeometry(r1, r2, h, seg), m, col); }
  ball(k, r, x, y, z, col, sx = 1, sy = 1, sz = 1, seg = 10) { return this.geo(k, new THREE.SphereGeometry(r, seg, Math.max(5, seg * .7 | 0)), new THREE.Matrix4().makeTranslation(x, y, z).scale(new THREE.Vector3(sx, sy, sz)), col); }
  build(MAT, { cast = true, receive = true, noCast = ['shoji', 'glow'] } = {}) {
    const g = new THREE.Group();
    for (const [k, B] of Object.entries(this.b)) {
      if (!B.i.length) continue; const G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
      G.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); G.setIndex(B.i);
      const m = new THREE.Mesh(G, MAT[k]); m.castShadow = cast && !noCast.includes(k); m.receiveShadow = receive; m.name = k; g.add(m);
    }
    return g;
  }
}
