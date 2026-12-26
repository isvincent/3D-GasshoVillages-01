// 粒子：雪、雨、花瓣、落葉、炊煙、放水銃水柱（全在頂點著色器運算）
import * as THREE from 'three';
import { NOISE } from './materials.js';
import { rng } from './util.js';
const dot = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return t = new THREE.CanvasTexture(c); }; })();
export class Weather {
  constructor(n = 5200) {
    const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), R = new Float32Array(n), r = rng(3); for (let i = 0; i < n; i++) { P.set([r(), r(), r()], i * 3); R[i] = r(); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(R, 1)); this.n = n;
    this.u = { t: { value: 0 }, cam: { value: new THREE.Vector3() }, amt: { value: 0 }, mode: { value: 0 }, px: { value: 1 }, map: { value: dot() }, dim: { value: 1 } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `uniform float t,amt,mode,px;uniform vec3 cam;attribute float rnd;varying float a;varying float k;
      void main(){k=rnd;float B=46.;float sp=mode<.5?1.5+rnd*1.3:mode<1.5?19.+rnd*6.:.7+rnd*.7;vec3 p=position*B;p.y-=t*sp;p.x+=t*(mode<.5?.7:mode<1.5?1.5:.9)+(mode<1.5&&mode>.5?0.:sin(t*(.6+rnd)+rnd*40.)*.9);p.z+=mode<1.5&&mode>.5?0.:cos(t*(.5+rnd)+rnd*30.)*.8;
      p=mod(p-cam+B*.5,B)-B*.5+cam;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=-v.z;a=step(rnd,amt)*smoothstep(.6,3.,d)*(1.-smoothstep(17.,23.,d));gl_PointSize=px*(mode<.5?95.*(.5+rnd):mode<1.5?170.:120.*(.6+rnd*.6))/max(d,.5);}`,
      fragmentShader: `uniform sampler2D map;uniform float mode,dim,t;varying float a;varying float k;void main(){vec2 q=gl_PointCoord-.5;if(mode<.5){gl_FragColor=vec4(vec3(1.)*dim,texture2D(map,gl_PointCoord).a*a*.95);}else if(mode<1.5){float l=smoothstep(.028,.0,abs(q.x+q.y*.07))*smoothstep(.5,.1,abs(q.y));gl_FragColor=vec4(vec3(.75,.82,.9)*dim,l*a*.5);}else{float w=t*(1.+k*2.)+k*20.;q=mat2(cos(w),-sin(w),sin(w),cos(w))*q;q.y*=1.6+abs(sin(w*1.7))*2.;float l=step(length(q),.36);vec3 c=mode<2.5?vec3(.97,.78,.83):mix(vec3(.72,.22,.05),vec3(.82,.55,.10),k);gl_FragColor=vec4(c*dim,l*a);}
      #include <colorspace_fragment>
      }` })); this.m.frustumCulled = false; this.m.renderOrder = 20; this.kind = 'none';
  }
  set(kind, amt = 1) { this.kind = kind; this.u.mode.value = { snow: 0, rain: 1, petal: 2, leaf: 3 }[kind] ?? 0; this.u.amt.value = kind === 'none' ? 0 : amt; this.m.visible = kind !== 'none'; }
  update(dt, cam, pr, night) { this.u.t.value += dt; this.u.cam.value.copy(cam.position); this.u.px.value = pr; this.u.dim.value = 1 - night * .55; }
}
/** 煙／蒸氣：src=[{x,y,z,s}] */
export class Smoke {
  constructor(src, per = 16, color = 0xdfe3e6) {
    const n = src.length * per, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), R = new Float32Array(n * 2), r = rng(6); src.forEach((s, i) => { for (let k = 0; k < per; k++) { const o = i * per + k; P.set([s.x, s.y, s.z], o * 3); R.set([(k + r() * .5) / per, s.s || 1], o * 2); } }); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('q', new THREE.BufferAttribute(R, 2));
    this.u = { t: { value: 0 }, px: { value: 1 }, map: { value: dot() }, c: { value: new THREE.Color(color) }, a: { value: .3 }, h: { value: innerHeight } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `uniform float t,px,h;attribute vec2 q;varying float l;void main(){l=fract(q.x+t*.075);vec3 p=position;float s=q.y;p.y+=l*7.5*s;p.x+=(l*l*3.4+sin(t*.5+q.x*30.)*.35*l)*s;p.z+=cos(t*.4+q.x*22.)*.4*l*s;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(260.*px,(.5+l*2.9)*s*h*px/-v.z);}`, fragmentShader: `uniform sampler2D map;uniform vec3 c;uniform float a;varying float l;void main(){gl_FragColor=vec4(c,texture2D(map,gl_PointCoord).a*a*smoothstep(0.,.12,l)*(1.-l));
    #include <colorspace_fragment>
    }` })); this.m.frustumCulled = false; this.m.renderOrder = 15;
  }
  update(dt, pr, night) { this.u.t.value += dt; this.u.px.value = pr; this.u.h.value = innerHeight; this.u.c.value.setScalar(.88 - night * .62); }
}
/** 放水銃：guns=[{x,y,z,dir}] */
export class Jets {
  constructor(guns, per = 340) {
    const n = guns.length * per, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), R = new Float32Array(n * 4), r = rng(5); guns.forEach((s, i) => { for (let k = 0; k < per; k++) { const o = i * per + k; P.set([s.x, s.y, s.z], o * 3); R.set([k / per, s.dir + (r() - .5) * .11, 1.23 + (r() - .5) * .09, r()], o * 4); } }); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('q', new THREE.BufferAttribute(R, 4));
    this.u = { t: { value: 0 }, on: { value: 0 }, px: { value: 1 }, h: { value: 800 }, map: { value: dot() }, dim: { value: 1 }, v: { value: 23 } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `uniform float t,on,px,h,v;attribute vec4 q;varying float l;varying float k;void main(){k=q.w;float T=2.*v*sin(q.z)/9.8*1.03;float s=fract(q.x+t/T);l=s;float tt=s*T;float V=v*(.94+q.w*.09)*sqrt(on);vec3 p=position;float hv=V*cos(q.z)*tt;p.x+=cos(q.y)*hv+s*s*1.6;p.z+=sin(q.y)*hv;p.y+=V*sin(q.z)*tt-4.9*tt*tt;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=on<.02?0.:min(90.*px,(.62+s*2.5)*h*px/-mv.z);}`, fragmentShader: `uniform sampler2D map;uniform float on,dim;varying float l;varying float k;void main(){gl_FragColor=vec4(vec3(.93,.97,1.)*dim,texture2D(map,gl_PointCoord).a*mix(.95,.2,l)*on);
    #include <colorspace_fragment>
    }` })); this.m.frustumCulled = false; this.m.renderOrder = 16; this.m.visible = false;
  }
  update(dt, pr, night) { this.u.t.value += dt; this.u.px.value = pr; this.u.h.value = innerHeight; this.u.dim.value = 1 - night * .5; this.m.visible = this.u.on.value > .02; }
}
