// 合掌屋產生器：依輪廓長寬、坡度與地域形式（白川鄉平入／五箇山妻入）產生實體幾何
import * as THREE from 'three';
import { rng, clamp, lerp } from './util.js';
const mul = (c, f) => { const k = new THREE.Color(c); k.multiplyScalar(f); return k.getHex(); };

/**
 * B: Builder（已 push 到房屋座標；屋脊沿 x，y=0 為地面）
 * o: { w 屋脊向長, d 跨距, style:'shira'|'goka', seed, partial:0..1 茅葺覆蓋率, open: 是否剖開 }
 */
export function gassho(B, o) {
  const { w, d, style = 'shira', seed = 1, noren = 0, entry = 1 } = o; const r = rng(seed * 97 + 3), goka = style === 'goka';
  const ang = (goka ? 58.5 : 54) * Math.PI / 180, hz = d / 2, T = clamp(d * .062, .55, .95);
  const h1 = clamp(d * .235, 2.6, 3.5), eave = h1 - .55, rise = hz * Math.tan(ang), top = eave + rise;
  const wallD = hz - 1.15, wallW = w / 2 - .95, tint = .82 + r() * .34, warm = r();
  const thC = new THREE.Color(tint * (1 + warm * .1), tint * (.98 + warm * .03), tint * .95).getHex(), cutC = new THREE.Color(.92 + r() * .16, .9 + r() * .12, .82 + r() * .1).getHex();
  const wood = mul(0xffffff, .62 + r() * .3), dark = 0x5b4a3c, beam = mul(0xc9b39a, .75 + r() * .3);
  // ---- 屋頂外皮 ----
  const nu = Math.max(8, Math.round(w / 1.5)), nv = 9, inner = (s) => [s * hz, eave + rise * (1 - Math.abs(s))];
  const nx = Math.sin(ang), ny = Math.cos(ang); // 坡面法線 (z,y)
  const endF = goka ? 1.15 : .35;
  const offs = []; const xs = [];
  if (goka) xs.push(-w / 2, -w / 2 + .28, -w / 2 + .75); else xs.push(-w / 2, -w / 2 + .3);
  for (let i = 1; i < nu; i++) xs.push(-w / 2 + endF + (w - 2 * endF) * i / nu);
  if (goka) xs.push(w / 2 - .75, w / 2 - .28, w / 2); else xs.push(w / 2 - .3, w / 2);
  const fEnd = (x) => { const e = w / 2 - Math.abs(x); return goka ? (e >= endF ? 1 : .34 + .66 * Math.sqrt(1 - (1 - e / endF) ** 2)) : (e >= endF ? 1 : .86 + .14 * (e / endF)); };
  const J = (i, j) => (((Math.sin(i * 12.9 + j * 78.2 + seed) * 43758.5) % 1) - .0) * .05;
  const outer = (side, xi, v) => { // v:0 脊 → 1 簷
    const x = xs[xi], f = T * fEnd(x), bulge = Math.sin(v * Math.PI) * .10, y0 = eave + rise * (1 - v), z0 = hz * v;
    const o2 = f + bulge + J(xi, v * nv | 0); let z = z0 + nx * o2 * (v < .04 ? .25 : 1), y = y0 + ny * o2 + (v < .04 ? T * .75 : 0); return [x, y, side * z];
  };
  const geo = new THREE.BufferGeometry(), P = [], U = [], I = [], C = [];
  const L = rise / Math.sin(ang), cc = new THREE.Color(thC);
  for (const side of [1, -1]) {
    const o0 = P.length / 3;
    for (let i = 0; i < xs.length; i++) for (let j = 0; j <= nv; j++) { const q = outer(side, i, j / nv); P.push(...q); U.push(xs[i] / 3.4 + seed * .37, -(j / nv) * L / 3.4); const k = .9 + .16 * Math.sin(i * 1.7 + seed) * Math.sin(j * 1.1) + (side < 0 ? -.05 : .04); C.push(cc.r * k, cc.g * k * (side < 0 ? 1.03 : 1), cc.b * k); }
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < nv; j++) { const a = o0 + i * (nv + 1) + j, b = a + 1, c = a + nv + 1, e = c + 1; if (side > 0) I.push(a, b, c, b, e, c); else I.push(a, c, b, b, c, e); }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals();
  B.geo('thatch', geo);
  // 簷口切面、山牆切面、內側
  for (const side of [1, -1]) {
    for (let i = 0; i < xs.length - 1; i++) { const a = outer(side, i, 1), b = outer(side, i + 1, 1), ia = [xs[i], eave - .02, side * (hz - .1)], ib = [xs[i + 1], eave - .02, side * (hz - .1)]; side > 0 ? B.quad('cut', ia, ib, b, a, cutC, .5) : B.quad('cut', ib, ia, a, b, cutC, .5); }
    side > 0 ? B.quad('wood', [-w / 2, eave, hz], [-w / 2, top, 0], [w / 2, top, 0], [w / 2, eave, hz], 0x6b5846) : B.quad('wood', [w / 2, eave, -hz], [w / 2, top, 0], [-w / 2, top, 0], [-w / 2, eave, -hz], 0x6b5846);
    for (const e of [0, xs.length - 1]) for (let j = 0; j < nv; j++) {
      const x = xs[e], a = outer(side, e, j / nv), b = outer(side, e, (j + 1) / nv), ia = [x, eave + rise * (1 - j / nv), side * hz * j / nv], ib = [x, eave + rise * (1 - (j + 1) / nv), side * hz * (j + 1) / nv];
      const flip = (side > 0) !== (e === 0); flip ? B.quad('cut', ib, b, a, ia, cutC, .45) : B.quad('cut', ia, a, b, ib, cutC, .45);
    }
  }
  // 屋脊束茅與水針
  const ry = top + T * 1.28;
  B.cyl('thatch', .42, .5, w * .985, 0, ry - w * .985 / 2 - .12, 0, mul(thC, .82), 9, [0, 0, Math.PI / 2]);
  const nr = Math.max(5, Math.round(w / 1.9));
  for (let i = 0; i < nr; i++) { const x = lerp(-w / 2 + .8, w / 2 - .8, i / (nr - 1)); B.box('straw', .16, .1, 1.35, x, ry + .28, 0, 0xb59a6a); if (!goka) { B.rod('wood', [x + .25, ry - .28, -1.15], [x + .25, ry - .28, 1.15], .055, 0xb7a58c, 5); } for (const s of [1, -1]) B.rod('straw', [x, ry + .3, s * .3], [x, ry - .75, s * .98], .035, 0x9c8256, 4); }
  if (goka) for (const s of [1, -1]) B.rod('wood', [-w / 2 + .3, ry - .35, s * .78], [w / 2 - .3, ry - .35, s * .78], .06, 0xb7a58c, 5);
  // ---- 山牆（養蠶層的大窗） ----
  const fl = []; let y = h1; const step = clamp(rise / (rise > 11.5 ? 5 : rise > 7.5 ? 4 : 3), 1.9, 2.7); while (y < top - 1.5) { fl.push(y); y += step; }
  const hw = (yy) => hz * (1 - (yy - eave) / rise) - .1;
  for (const s of [1, -1]) {
    const x = s * wallW, Z = (z) => s > 0 ? -z : z;
    const n = 6; for (let i = 0; i < n; i++) { const y0 = lerp(h1, top - .15, i / n), y1 = lerp(h1, top - .15, (i + 1) / n), a = hw(y0), b = Math.max(.02, hw(y1)); B.quad('wood', [x, y0, Z(-a)], [x, y0, Z(a)], [x, y1, Z(b)], [x, y1, Z(-b)], wood, .32); }
    fl.forEach((fy, k) => {
      const a = hw(fy); B.box('wood', .2, .26, a * 2, x + s * .05, fy - .1, 0, beam);
      const wh = Math.min(1.25, step * .55), wy = fy + step * .24, half = Math.max(.5, (hw(wy + wh)) - .35);
      const cnt = Math.max(1, Math.round(half * 2 / 1.15)), pw = half * 2 / cnt;
      for (let i = 0; i < cnt; i++) { const zc = -half + pw * (i + .5), open = r() < .14; const zz = pw * .46; if (open) B.quad('wood', [x + s * .05, wy, Z(zc - zz)], [x + s * .05, wy, Z(zc + zz)], [x + s * .05, wy + wh, Z(zc + zz)], [x + s * .05, wy + wh, Z(zc - zz)], 0x15100c); else B.quad('shoji', [x + s * .06, wy, Z(zc - zz)], [x + s * .06, wy, Z(zc + zz)], [x + s * .06, wy + wh, Z(zc + zz)], [x + s * .06, wy + wh, Z(zc - zz)], 0xffffff, 1, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
      B.box('wood', .14, .1, half * 2 + .3, x + s * .1, wy - .12, 0, beam); B.box('wood', .14, .1, half * 2 + .3, x + s * .1, wy + wh, 0, beam);
      for (let i = 0; i <= cnt; i++) B.box('wood', .1, wh, .09, x + s * .08, wy, -half + pw * i, beam);
    });
    // 五箇山：山牆下的茅葺小庇
    if (goka) { const e = hz * .98, x0 = s * (wallW - .1), x1 = s * (w / 2 + .75), yT = h1 + .42, yB = h1 - .72; const f = (q) => s > 0 ? q : [q[1], q[0], q[3], q[2]]; const p = f([[x1, yB + .34, e], [x1, yB + .34, -e], [x0, yT + .34, -e], [x0, yT + .34, e]]); B.quad('thatch', ...p, thC, .3); const c = f([[x1, yB, e], [x1, yB, -e], [x1, yB + .34, -e], [x1, yB + .34, e]]); B.quad('cut', ...c, cutC); const u = f([[x0, yT, e], [x0, yT, -e], [x1, yB, -e], [x1, yB, e]]); B.quad('wood', ...u, 0x6b5846); for (const z of [-e, e]) { const t = [[x0, yT, z], [x1, yB, z], [x1, yB + .34, z], [x0, yT + .34, z]]; (z > 0) === (s > 0) ? B.quad('cut', ...t, cutC) : B.quad('cut', ...t.reverse(), cutC); } for (let i = 0; i < 4; i++) B.box('wood', .14, h1 - .6, .14, s * (w / 2 + .45), 0, lerp(-e + .6, e - .6, i / 3), beam); }
  }
  // ---- 一樓 ----
  B.box('stone', wallW * 2 + .5, .42, wallD * 2 + .5, 0, -.12, 0, 0xd8d6cc, null, .5);
  const wallSide = (len, place, isEntry) => {
    const n = Math.max(3, Math.round(len / 1.85)), pw = len / n, mid = isEntry ? (n >> 1) + (n > 6 ? 1 : 0) : -1;
    for (let i = 0; i <= n; i++) place((q) => B.box('wood', .17, h1 - .3, .17, -len / 2 + pw * i, .3, .03, beam));
    for (let i = 0; i < n; i++) {
      const xc = -len / 2 + pw * (i + .5), hw2 = pw / 2 - .06, v = r();
      place(() => {
        const p = (k, y0, y1, col, uv) => B.quad(k, [xc - hw2, y0, 0], [xc + hw2, y0, 0], [xc + hw2, y1, 0], [xc - hw2, y1, 0], col, .4, uv);
        if (i === mid) { p('wood', .3, h1 - .75, 0x3b2c22); B.box('wood', pw * .95, .12, .3, xc, h1 - .78, .08, beam); if (noren) for (let k = 0; k < 4; k++) B.quad('cloth', [xc - hw2 + k * pw / 4 + .03, h1 - 1.75, .16 + k % 2 * .03], [xc - hw2 + (k + 1) * pw / 4 - .06, h1 - 1.75, .14], [xc - hw2 + (k + 1) * pw / 4 - .06, h1 - .8, .1], [xc - hw2 + k * pw / 4 + .03, h1 - .8, .1], noren); p('plaster', h1 - .72, h1, 0xffffff); }
        else if (v < .5) { p('wood', .3, .95, wood); p('shoji', .97, 2.25, 0xffffff, [[0, 0], [2, 0], [2, 1], [0, 1]]); p('plaster', 2.27, h1, 0xffffff); }
        else if (v < .8) { p('wood', .3, h1 - .8, wood); p('plaster', h1 - .78, h1, 0xffffff); }
        else { p('wood', .3, 1.1, wood); p('plaster', 1.12, h1, 0xf4efe2); }
        B.box('wood', pw, .12, .1, xc, 2.26, .02, beam);
      });
    }
  };
  const at = (m) => (fn) => { B.push(m); fn(); B.pop(); };
  const R = (x, z, a) => new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z);
  wallSide(wallW * 2, at(R(0, wallD, 0)), !goka && entry); wallSide(wallW * 2, at(R(0, -wallD, Math.PI)), false);
  wallSide(wallD * 2, at(R(wallW, 0, Math.PI / 2)), goka && entry); wallSide(wallD * 2, at(R(-wallW, 0, -Math.PI / 2)), false);
  // 緣側
  if (r() < .8) { const ew = wallW * .9; B.box('wood', ew, .1, .95, -wallW * .45, .42, wallD + .5, 0xcdb798); for (let i = 0; i < 4; i++) B.box('stone', .28, .5, .28, -wallW * .9 + ew * i / 3 + .1, -.08, wallD + .8, 0xffffff); }
  return { h1, top: ry + .4, rise, eave, ang, wallD, wallW, T, floors: fl.length };
}

/** 一般民家、倉庫：石牆／金屬或瓦屋頂 */
export function house(B, o) {
  const { w, d, seed = 1, roof = 'metal', floors = d > 8 ? 2 : 1, pitch = .62, body = null } = o, r = rng(seed * 31 + 7);
  const h = floors * 2.75 + .2, hz = d / 2, hx = w / 2, ov = roof === 'thatch' ? .5 : .75, rise = (hz + ov) * pitch, wx = hx - ov * .6, wz = hz - ov * .4;
  const cols = { metal: [0x5b4a40, 0x474b50, 0x6a4b3c, 0x54504a], tile: [0xffffff, 0xd6dde2], thatch: [0xffffff, 0xe6ddcc] }[roof], rc = cols[r() * cols.length | 0];
  const wd = mul(0xffffff, .55 + r() * .4), lower = body || (r() < .7 ? 'wood' : 'plaster');
  B.box('concrete', wx * 2 + .2, .5, wz * 2 + .2, 0, -.15, 0, 0xd0d0c8);
  B.box(lower, wx * 2, floors > 1 ? 2.7 : h - .3, wz * 2, 0, .3, 0, lower === 'wood' ? wd : 0xffffff); if (floors > 1) B.box('plaster', wx * 2 - .1, h - 2.9, wz * 2 - .1, 0, 2.95, 0, 0xf5f0e4);
  for (let f = 0; f < floors; f++) for (const s of [1, -1]) {
    const n = Math.max(2, w / 2.6 | 0); for (let i = 0; i < n; i++) { if (r() < .25) continue; const x = lerp(-wx + 1.1, wx - 1.1, n > 1 ? i / (n - 1) : .5), y = .95 + f * 2.75, z = s * (wz + .03), a = .72; const q = [[x - a * s, y, z], [x + a * s, y, z], [x + a * s, y + 1.25, z], [x - a * s, y + 1.25, z]]; B.quad('shoji', ...q, 0xdfe6ea, 1, [[0, 0], [1, 0], [1, 1], [0, 1]]); B.box('wood', a * 2 + .16, .09, .09, x, y - .09, z, wd); B.box('wood', a * 2 + .16, .09, .09, x, y + 1.25, z, wd); }
    if (f === 0) B.quad('wood', ...(s > 0 ? [[wx * .3, .35, wz + .05], [wx * .3 + 1.7, .35, wz + .05], [wx * .3 + 1.7, 2.35, wz + .05], [wx * .3, 2.35, wz + .05]] : [[wx * .3 + 1.2, .35, -wz - .05], [wx * .3, .35, -wz - .05], [wx * .3, 2.35, -wz - .05], [wx * .3 + 1.2, 2.35, -wz - .05]]), 0x4a392c);
  }
  gable(B, roof, w, d, h, rise, ov, rc, lower === 'wood' && floors === 1 ? 'wood' : 'plaster', wd, wx);
  if (floors > 1) for (const s of [1, -1]) { const q = [[-wx - .4, 2.75, s * (wz + 1.05)], [wx + .4, 2.75, s * (wz + 1.05)], [wx + .4, 3.2, s * (wz - .05)], [-wx - .4, 3.2, s * (wz - .05)]]; B.quad(roof === 'thatch' ? 'wood' : roof, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), rc, .5); B.quad('wood', ...(s > 0 ? [q[1], q[0], q[3], q[2]] : q), 0x6b5846); }
  return { h1: h, top: h + rise };
}
export function gable(B, mat, w, d, h, rise, ov, col, wallMat = 'wood', wcol = 0xffffff, wx = w / 2 - .5) {
  const e = d / 2 + ov * .5, x = w / 2, t = mat === 'thatch' ? .42 : .16, y0 = h - .15;
  for (const s of [1, -1]) {
    const f = (a) => s > 0 ? a : [a[1], a[0], a[3], a[2]];
    B.quad(mat, ...f([[-x, y0 + t, s * e], [x, y0 + t, s * e], [x, y0 + rise + t, 0], [-x, y0 + rise + t, 0]]), col, .5);
    B.quad('wood', ...f([[x, y0, s * e], [-x, y0, s * e], [-x, y0 + rise, 0], [x, y0 + rise, 0]]), 0x6b5846);
    B.quad(mat === 'thatch' ? 'cut' : 'wood', ...f([[-x, y0, s * e], [x, y0, s * e], [x, y0 + t, s * e], [-x, y0 + t, s * e]]), mat === 'thatch' ? 0xffffff : 0x57483b);
    for (const g of [1, -1]) { const q = [[g * x, y0, s * e], [g * x, y0 + t, s * e], [g * x, y0 + rise + t, 0], [g * x, y0 + rise, 0]]; (g * s > 0) ? B.quad(mat === 'thatch' ? 'cut' : 'wood', q[0], q[3], q[2], q[1], mat === 'thatch' ? 0xffffff : 0x57483b) : B.quad(mat === 'thatch' ? 'cut' : 'wood', ...q, mat === 'thatch' ? 0xffffff : 0x57483b); }
  }
  B.box(mat === 'thatch' ? 'straw' : 'metal', w, .2, .4, 0, y0 + rise + t - .05, 0, mat === 'thatch' ? 0xa08a60 : 0x4a4a4a);
  const a = d / 2 - .25, yr = h + rise * (1 - .0) - .35;
  B.tri(wallMat, [wx, h - .05, a], [wx, h - .05, -a], [wx, yr, 0], wcol); B.tri(wallMat, [-wx, h - .05, -a], [-wx, h - .05, a], [-wx, yr, 0], wcol);
}
/** 土藏：白灰泥厚牆、深色腰板 */
export function kura(B, { w, d, seed = 1, roof = 'tile' }) {
  const h = 5.2; B.box('stone', w - .6, .5, d - .6, 0, -.1, 0, 0xdddddd); B.box('plaster', w - .9, h - .4, d - .9, 0, .4, 0, 0xffffff); B.box('wood', w - .76, 1.5, d - .76, 0, .4, 0, 0x6a5a4c);
  B.quad('wood', [w * .1 - 1, .5, d / 2 - .35], [w * .1 + .4, .5, d / 2 - .35], [w * .1 + .4, 2.7, d / 2 - .35], [w * .1 - 1, 2.7, d / 2 - .35], 0x2c211a); B.box('plaster', 1.9, .22, .5, w * .1 - .3, 2.7, d / 2 - .25, 0xeeeeee);
  for (const s of [1, -1]) B.box('wood', .1, .8, .8, s * (w / 2 - .43), 3.9, 0, 0x2c211a);
  gable(B, roof, w, d, h, d * .36, .6, 0xffffff, 'plaster', 0xffffff, w / 2 - .46); return { top: h + d * .36 };
}
/** 板倉：橫板厚牆的穀倉 */
export function itakura(B, { w, d, seed = 1, roof = 'thatch' }) {
  const h = 3.7; for (const x of [-1, 0, 1]) for (const z of [-1, 1]) B.box('stone', .45, .5, .45, x * (w / 2 - .7), 0, z * (d / 2 - .7), 0xffffff);
  for (let i = 0; i < 9; i++) B.box('wood', w - 1 + (i % 2) * .08, .34, d - 1 + (i % 2) * .08, 0, .5 + i * .355, 0, i % 2 ? 0x8a7562 : 0x7b6655);
  for (const x of [-1, 1]) for (const z of [-1, 1]) B.box('wood', .22, h - .4, .22, x * (w / 2 - .45), .45, z * (d / 2 - .45), 0xb09a80);
  B.box('wood', 1.2, 1.7, .1, 0, .8, d / 2 - .44, 0x3a2c22); gable(B, roof, w, d, h, (d / 2 + .3) * (roof === 'thatch' ? 1.15 : .6), .7, 0xffffff, 'wood', 0x8a7562, w / 2 - .5); return { top: h + d * .6 };
}
/** 神社社殿 */
export function shrineHall(B, { w, d, thatch = false }) {
  const h = 4.1; B.box('stone', w + .6, 1, d + .6, 0, -.2, 0, 0xffffff); for (let i = 0; i < 5; i++) B.box('stone', 3, .2, .4, 0, .62 - i * .2, d / 2 + .5 + i * .4, 0xeeeeee);
  B.box('wood', w - 1.6, h - .8, d - 1.6, 0, .8, 0, 0xb49a7c); B.box('wood', w - .2, .16, d - .2, 0, .82, 0, 0xc7ae90);
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) B.box('wood', .26, h - .8, .26, lerp(-w / 2 + .7, w / 2 - .7, i / 3), .8, s * (d / 2 - .7), 0xd0b492);
  B.quad('shoji', [-1.6, 1.2, d / 2 - .77], [1.6, 1.2, d / 2 - .77], [1.6, 3.1, d / 2 - .77], [-1.6, 3.1, d / 2 - .77], 0xffffff, 1, [[0, 0], [3, 0], [3, 1.5], [0, 1.5]]);
  curvedRoof(B, thatch ? 'thatch' : 'metal', w + 2, d + 2.4, h, d * .52, thatch ? 0xffffff : 0x5f7a6c);
  for (const s of [1, -1]) for (const k of [1, -1]) B.box('wood', .16, 2.6, .22, s * (w / 2 + .5), h + d * .5, k * .45, 0xc7ae90, [k * .72, 0, 0]);
  for (let i = 0; i < 5; i++) B.cyl('wood', .17, .17, 1.6, lerp(-w / 2 + .8, w / 2 - .8, i / 4), h + d * .52 + .1, 0, 0xc7ae90, 8, [Math.PI / 2, 0, 0]);
  B.box('cloth', 3.6, .7, .04, 0, 3.05, d / 2 - .4, 0x4b2a68); return { top: h + d * .52 + 1.5 };
}
export function curvedRoof(B, mat, w, d, h, rise, col, hip = 0) {
  const n = 7, g = new THREE.BufferGeometry(), P = [], U = [], I = [], C = []; const c = new THREE.Color(col), nx = 8;
  for (const s of [1, -1]) { const o = P.length / 3; for (let i = 0; i <= nx; i++) for (let j = 0; j <= n; j++) { const v = j / n, u = i / nx * 2 - 1, W = w / 2 * (1 - hip * (1 - v)); const lift = Math.pow(Math.abs(u), 4) * v * .5; P.push(u * W, h + rise * Math.pow(1 - v, 1.45) + lift + .3, s * d / 2 * v); U.push(u * W * .5, v * d * .4); C.push(c.r, c.g, c.b); } for (let i = 0; i < nx; i++) for (let j = 0; j < n; j++) { const a = o + i * (n + 1) + j; s > 0 ? I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1) : I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
  if (hip) for (const s of [1, -1]) { const o = P.length / 3; for (let i = 0; i <= nx; i++) for (let j = 0; j <= n; j++) { const v = j / n, u = i / nx * 2 - 1; P.push(s * w / 2 * (1 - hip * (1 - v)), h + rise * Math.pow(1 - v, 1.45) + Math.pow(Math.abs(u), 4) * v * .5 + .3, u * d / 2 * v); U.push(u * d * .2, v * w * .2); C.push(c.r, c.g, c.b); } for (let i = 0; i < nx; i++) for (let j = 0; j < n; j++) { const a = o + i * (n + 1) + j; s > 0 ? I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2) : I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); B.geo(mat, g);
  B.box('wood', w - .1, .28, d - .1, 0, h - .02, 0, 0x7d6853); if (!hip) for (const s of [1, -1]) { B.tri('wood', ...(s > 0 ? [[w / 2 - .6, h, d * .42], [w / 2 - .6, h, -d * .42], [w / 2 - .6, h + rise * .8, 0]] : [[-w / 2 + .6, h, -d * .42], [-w / 2 + .6, h, d * .42], [-w / 2 + .6, h + rise * .8, 0]]), 0xa38a6d); }
  B.box(mat === 'thatch' ? 'straw' : 'metal', w * (1 - hip) + .3, .42, .5, 0, h + rise + .12, 0, mat === 'thatch' ? 0x9b855c : 0x3e4c45);
}
export function torii(B, { h = 5, w = 4.4, mat = 'stone', col = 0xd9d9d2 }) {
  for (const s of [1, -1]) B.rod(mat, [s * w / 2, -.2, 0], [s * w * .45, h, 0], .24, col, 10, .2);
  B.box(mat, w * 1.02, .3, .3, 0, h * .76, 0, col); for (const s of [1, -1]) { B.box(mat, w * .74, .34, .42, s * w * .33, h + .12, 0, col, [0, 0, s * .07]); B.box(mat, w * .78, .2, .54, s * w * .35, h + .42, 0, col, [0, 0, s * .075]); } B.box(mat, .4, h * .17, .1, 0, h * .8, .14, 0x4a4a46);
}
/** 明善寺鐘樓門：茅葺、下層附板庇 */
export function bellGate(B) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) { B.box('stone', .7, .4, .7, x * 2.2, -.1, z * 1.7, 0xffffff); B.box('wood', .36, 7.2, .36, x * 2.2, .3, z * 1.7, 0xa58c70); }
  B.box('wood', 6, .24, 5, 0, 3.6, 0, 0xb59c80); for (const s of [1, -1]) { B.box('wood', 6, .7, .08, 0, 3.9, s * 2.4, 0x9a8268); B.box('wood', .08, .7, 5, s * 2.95, 3.9, 0, 0x9a8268); }
  const sk = [[-3.7, 3.0, 3.3], [3.7, 3.0, 3.3], [2.6, 3.75, 2.1], [-2.6, 3.75, 2.1]]; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, k = i % 2 ? .86 : 1; B.push(new THREE.Matrix4().makeRotationY(a)); B.quad('wood', ...sk.map(q => [q[0] * k, q[1], q[2]]), 0x8b7760); B.pop(); }
  B.box('wood', 5, .3, 4, 0, 7.3, 0, 0x9a8268); curvedRoof(B, 'thatch', 8.2, 7.2, 7.4, 4.2, 0xf0e8da, .62);
}
export function lantern(B, x, y, z, s = 1) { B.push(new THREE.Matrix4().makeTranslation(x, y, z).scale(new THREE.Vector3(s, s, s))); B.cyl('stone', .38, .45, .25, 0, 0, 0, 0xffffff, 6); B.cyl('stone', .15, .18, 1, 0, .25, 0, 0xffffff, 8); B.cyl('stone', .36, .2, .2, 0, 1.25, 0, 0xffffff, 6); B.box('glow', .34, .34, .34, 0, 1.45, 0, 0xffd9a0); for (const a of [0, 1, 2, 3]) B.box('stone', .08, .34, .08, (a & 1 ? .2 : -.2), 1.45, (a & 2 ? .2 : -.2), 0xffffff); B.cyl('stone', .08, .52, .3, 0, 1.79, 0, 0xffffff, 6); B.ball('stone', .1, 0, 2.15, 0, 0xffffff); B.pop(); }
/** 放水銃小屋：三角形茅頂護罩 */
export function gunHut(B) { for (const s of [1, -1]) { const q = [[-1.1, 0, s * .95], [1.1, 0, s * .95], [1.1, 2, 0], [-1.1, 2, 0]]; B.quad('thatch', ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), 0xffffff); B.quad('wood', ...(s > 0 ? [q[1], q[0], q[3], q[2]] : q), 0x6b5846); } B.box('straw', 2.3, .18, .34, 0, 1.92, 0, 0xa08a60); }
