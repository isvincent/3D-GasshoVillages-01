// 舞台：渲染器、鏡頭、天空、日夜與四季、畫質
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { gsap } from 'gsap';
import { G, setAniso, NOISE } from './materials.js';
import { clamp, lerp, smooth, V, reduceMotion } from './util.js';

export const SEASONS = {
  spring: { zh: '春', uSpr: 1, uSum: 0, uAut: 0, uBare: 0, uSnow: 0, temp: 9 },
  summer: { zh: '夏', uSpr: 0, uSum: 1, uAut: 0, uBare: 0, uSnow: 0, temp: 23 },
  autumn: { zh: '秋', uSpr: 0, uSum: 0, uAut: 1, uBare: 0, uSnow: 0, temp: 13 },
  winter: { zh: '冬', uSpr: 0, uSum: 0, uAut: 0, uBare: 1, uSnow: 1, temp: -1 },
};
export class Stage {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; setAniso(Math.min(8, r.capabilities.getMaxAnisotropy()));
    this.camera = new THREE.PerspectiveCamera(42, 1, .3, 14000);
    const c = this.controls = new OrbitControls(this.camera, canvas); c.enableDamping = true; c.dampingFactor = .07; c.rotateSpeed = .55; c.zoomSpeed = .9; c.panSpeed = .7; c.minDistance = 2.5; c.maxDistance = 900; c.maxPolarAngle = Math.PI * .497; c.screenSpacePanning = false;
    c.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    c.addEventListener('start', () => { this.userTouched = performance.now(); this.tw?.kill(); this.auto = false; this.onUser?.(); });
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .25;
    this.hemi = new THREE.HemisphereLight(0xbcd4f0, 0x6a5f48, 1); this.rig = new THREE.Group(); this.rig.add(this.sun, this.sun.target, this.hemi);
    this.hour = 15.5; this.season = 'autumn'; this.cloud = .35; this.world = null; this.shadowRange = 90; this.frame = 0; this.rain = 0;
    this.makeSky(); this.pm = new THREE.PMREMGenerator(r); this.skyScene = new THREE.Scene(); this.fog = new THREE.FogExp2(0xffffff, .0006);
    this.setQuality('std'); addEventListener('resize', () => this.resize()); this.resize(); this.applyTime();
  }
  makeSky() {
    const u = this.su = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sun: { value: V(0, 1, 0) }, sunC: { value: new THREE.Color() }, night: { value: 0 }, cloud: { value: .3 }, t: { value: 0 } };
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=normalize(position);vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `uniform vec3 top,mid,bot,sun,sunC;uniform float night,cloud,t;varying vec3 d;${NOISE}
      float fb(vec2 p){return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3)*.15+vn(p*8.7)*.08;}
      void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(bot,mid,smoothstep(0.,.16,h));c=mix(c,top,smoothstep(.1,.75,h));
      float s=max(dot(v,sun),0.);c+=sunC*(pow(s,900.)*14.+pow(s,60.)*.35+pow(s,7.)*.16)*(1.-night);
      vec3 mo=normalize(vec3(-.4,.55,-.6));float m=dot(v,mo);c+=night*vec3(.9,.93,1.)*(smoothstep(.99965,.9998,m)*1.6+pow(max(m,0.),220.)*.12);
      if(night>.05){vec2 q=v.xz/(v.y+.35)*70.;vec2 i=floor(q);float r=h21(i);vec2 f=fract(q)-.5-(vec2(h21(i+7.),h21(i+3.))-.5)*.6;c+=night*smoothstep(.06,.0,length(f))*step(.86,r)*(.4+.6*sin(t*2.+r*90.)*.4+.4)*smoothstep(.02,.3,v.y);}
      if(v.y>.0){vec2 p=v.xz/(v.y+.12)*1.15+t*.004;float k=fb(p);float a=smoothstep(.78-cloud*.55,1.05-cloud*.5,k+.12)*smoothstep(.0,.2,v.y);float li=fb(p+sun.xz*.12);vec3 cc=mix(mid*1.12+.1,vec3(1.)*(1.-night*.93)+sunC*.12*(1.-night),clamp(.55+(k-li)*2.6,0.,1.));c=mix(c,cc*(1.-night*.6),a*.9);}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(100, 40, 20), this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.sky.name = 'sky';
  }
  setWorld(w) { // w: {scene, focusY, fog, ...}
    this.world = w; w.scene.add(this.rig, this.sky); w.scene.fog = this.fog; this.fogBase = w.fog ?? .00055; this.shadowRange = w.shadow ?? 90;
    this.controls.minDistance = w.minD ?? 3; this.controls.maxDistance = w.maxD ?? 900; this.camera.near = w.near ?? .3; this.camera.updateProjectionMatrix();
    if (this.comp) this.makeComposer(); this.applyTime(true);
  }
  setQuality(q) {
    this.quality = q; const r = this.renderer, s = q === 'high' ? 3072 : q === 'std' ? 2048 : 1024; const dpr = devicePixelRatio || 1;
    this.pr = q === 'high' ? Math.min(dpr, 2) : q === 'std' ? Math.min(dpr, 1.5) : Math.min(dpr, .85); r.setPixelRatio(this.pr);
    this.sun.shadow.mapSize.set(s, s); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; r.shadowMap.needsUpdate = true; this.shadowEvery = q === 'high' ? 2 : q === 'std' ? 3 : 8;
    this.comp = null; if (q === 'high' && this.world) this.makeComposer(); this.wantComp = q === 'high'; this.resize();
  }
  makeComposer() {
    const w = innerWidth, h = innerHeight, rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
    const c = this.comp = new EffectComposer(this.renderer, rt); c.setPixelRatio(this.pr); c.setSize(w, h); c.addPass(new RenderPass(this.world.scene, this.camera));
    const g = this.gtao = new GTAOPass(this.world.scene, this.camera, w, h); g.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.4, thickness: 1.4, scale: 1.1, samples: 10 }); g.blendIntensity = .85; c.addPass(g);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .16, .5, .92); c.addPass(this.bloom); c.addPass(new OutputPass());
  }
  resize() { const w = innerWidth, h = innerHeight; this.camera.aspect = w / h; this.camera.fov = w < h ? 58 : 42; this.camera.updateProjectionMatrix(); this.renderer.setSize(w, h, false); this.comp?.setSize(w, h); this.offset(); }
  /** 讓主體避開右側資訊面板 */
  offset(panelW = this._pw || 0, panelB = this._pb || 0) { this._pw = panelW; this._pb = panelB; const w = innerWidth, h = innerHeight; if (panelW || panelB) this.camera.setViewOffset(w, h, panelW / 2, panelB / 2, w, h); else this.camera.clearViewOffset(); }
  setSeason(s, dur = 2.2) {
    this.season = s; const S = SEASONS[s], o = {}; for (const k of ['uSpr', 'uSum', 'uAut', 'uBare', 'uSnow']) { o[k] = G[k].value; }
    this.st?.kill(); this.st = gsap.to(o, { ...{ uSpr: S.uSpr, uSum: S.uSum, uAut: S.uAut, uBare: S.uBare, uSnow: S.uSnow * (this.snowK ?? 1) }, duration: reduceMotion() ? .01 : dur, ease: 'power1.inOut', onUpdate: () => { for (const k in o) if (G[k]) G[k].value = o[k]; this.applyTime(); }, onComplete: () => this.applyTime(true) });
  }
  setHour(h, env = true) { this.hour = h; this.applyTime(env); }
  applyTime(env = false) {
    const h = this.hour, a = (h - 6) / 12 * Math.PI, win = this.season === 'winter', el = Math.sin(a) * (win ? .62 : .95), day = smooth(-.06, .22, el), dusk = smooth(-.12, .03, el) * (1 - smooth(.05, .42, el)), night = 1 - smooth(-.12, .1, el);
    const dir = V(-Math.cos(a) * .82, Math.max(el, .09), .52).normalize(); const u = this.su, cl = this.cloud, c = (x) => new THREE.Color(x);
    u.sun.value.copy(V(-Math.cos(a) * .82, el, .52).normalize()); u.night.value = night; u.cloud.value = cl;
    const g = c(0x9fb0bd); u.top.value.copy(c(0x060b1c)).lerp(c(0x2d66ad), day).lerp(c(0x33427a), dusk * .6).lerp(g, clamp(cl - .5) * 1.4 * day);
    u.mid.value.copy(c(0x0c1530)).lerp(c(0x86b3dc), day).lerp(c(0xd98f78), dusk * .75).lerp(c(0xbfc8cf), clamp(cl - .45) * 1.6 * day);
    u.bot.value.copy(c(0x141d36)).lerp(c(0xd3e1ea), day).lerp(c(0xf2a765), dusk * .85).lerp(c(0xcdd3d7), clamp(cl - .45) * 1.6 * day);
    const sc = c(0xfff1dc).lerp(c(0xff9a4e), dusk * .9); u.sunC.value.copy(sc);
    const over = 1 - clamp(cl - .45) * 1.45;
    this.sun.color.copy(night > .5 ? c(0x9db8ff) : sc); this.sun.intensity = night > .5 ? .55 : Math.max(.18, 3.7 * day * over) * (1 - dusk * .3); this.dir = night > .5 ? V(-.4, .62, -.6).normalize() : dir;
    this.hemi.intensity = lerp(.36, 1.75, day) * (win ? 1.12 : 1); this.hemi.color.copy(c(0x3e5284)).lerp(c(0xc3d8f2), day); this.hemi.groundColor.copy(c(0x1c1f2c)).lerp(win ? c(0xaab4c2) : c(0x6f6648), day);
    this.fog.color.copy(u.bot.value).lerp(u.mid.value, .35).multiplyScalar(night > .5 ? .8 : .96); this.fog.density = (this.fogBase || .0005) * (1 + clamp(cl - .4) * 3 + this.rain * 1.2);
    G.uNight.value = clamp(night + dusk * .55); this.night = night; this.renderer.shadowMap.needsUpdate = true; if (env) this.envDirty = performance.now() + 60;
    this.onTime?.();
  }
  bakeEnv() {
    if (!this.world) return; const p = this.sky.parent; this.skyScene.add(this.sky); const t = this.pm.fromScene(this.skyScene, 0, .1, 200); p?.add(this.sky);
    this.envRT?.dispose(); this.envRT = t; this.world.scene.environment = t.texture; this.world.scene.environmentIntensity = lerp(.5, .55, 1 - (this.night || 0));
  }
  fly(pos, tgt, dur = 2.6, arc = null) {
    this.tw?.kill(); const c = this.camera.position, t = this.controls.target; if (reduceMotion() || dur <= 0) { c.copy(pos); t.copy(tgt); this.controls.update(); return Promise.resolve(); }
    const p0 = c.clone(), t0 = t.clone(), D = p0.distanceTo(pos), up = arc ?? Math.min(60, D * .14), o = { k: 0 }; dur = clamp(dur * (.6 + D / 260), 1.4, 5.5);
    return new Promise((res) => { this.tw = gsap.to(o, { k: 1, duration: dur, ease: 'power2.inOut', onUpdate: () => { const k = o.k; c.lerpVectors(p0, pos, k); c.y += Math.sin(k * Math.PI) * up; t.lerpVectors(t0, tgt, k); this.keepAbove(1.4); }, onComplete: res }); this.tw.eventCallback('onInterrupt', res); });
  }
  keepAbove(m = 1) { const g = this.world?.ground; if (!g) return; const c = this.camera.position, y = g(c.x, c.z) + m; if (c.y < y) c.y = y; }
  tick(dt) {
    this.frame++; G.uTime.value += dt; this.su.t.value = G.uTime.value; if (!this.world) return;
    if (this.auto && !this.tw?.isActive()) { const c = this.camera.position, t = this.controls.target, a = dt * this.auto, x = c.x - t.x, z = c.z - t.z; c.x = t.x + x * Math.cos(a) - z * Math.sin(a); c.z = t.z + x * Math.sin(a) + z * Math.cos(a); }
    if (!this.tw?.isActive()) { this.controls.update(dt); this.keepAbove(); } else this.camera.lookAt(this.controls.target);
    const t = this.controls.target, D = this.camera.position.distanceTo(t), R = clamp(D * .85, this.world.shadowMin ?? 26, this.shadowRange * 2.6), s = this.sun.shadow.camera;
    if (Math.abs(s.right - R) > R * .08) { s.left = s.bottom = -R; s.right = s.top = R; s.near = 1; s.far = R * 7 + 200; s.updateProjectionMatrix(); this.sun.shadow.normalBias = R * .0011; }
    const q = R / 512, sx = Math.round(t.x / q) * q, sz = Math.round(t.z / q) * q; this.sun.target.position.set(sx, t.y, sz); this.sun.position.copy(this.dir).multiplyScalar(R * 3.2 + 60).add(this.sun.target.position);
    if (this.frame % this.shadowEvery === 0) this.renderer.shadowMap.needsUpdate = true;
    if (this.envDirty && performance.now() > this.envDirty) { this.envDirty = 0; this.bakeEnv(); }
    if (this.wantComp && !this.comp) this.makeComposer();
    if (this.comp) { this.bloom.strength = lerp(.1, .42, G.uNight.value); this.comp.render(dt); } else this.renderer.render(this.world.scene, this.camera);
  }
}
