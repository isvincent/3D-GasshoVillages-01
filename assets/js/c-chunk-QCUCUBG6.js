import{B as w,Ha as g,d as y,ea as C,f as h,ra as b,u as R}from"./c-chunk-PUNAM25L.js";var M={uSnow:{value:0},uSpr:{value:0},uSum:{value:0},uAut:{value:1},uBare:{value:0},uNight:{value:0},uLU:{value:0},uWet:{value:0},uTime:{value:0}},T=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`,E=`uniform float uSnow,uSpr,uSum,uAut,uBare,uNight,uLU,uWet,uTime;
`;function u(n,e={}){let{snow:o=.55,leaf:t=0,puff:l=0,light:r=0,frag:a="",vert:i="",uniforms:f={},sway:s=0}=e;return n.onBeforeCompile=c=>{Object.assign(c.uniforms,M,f),c.vertexShader=c.vertexShader.replace("#include <common>",`#include <common>
      ${E} varying vec3 vWP; varying vec3 vWN; varying float vH; ${T} ${e.vpars||""}`).replace("#include <begin_vertex>",`#include <begin_vertex>
      vH=0.;
      #ifdef USE_INSTANCING
        vH=h21(instanceMatrix[3].xz*.37+.5);
        ${s?`transformed.x+=sin(uTime*1.3+instanceMatrix[3].x*.3+instanceMatrix[3].z*.2)*${s.toFixed(3)}*max(0.,position.y);`:""}
      #endif
      ${l?`transformed+=vec3(0.,1.,0.)*step(.2,objectNormal.y)*uSnow*${l.toFixed(2)};`:""}
      ${i}`).replace("#include <project_vertex>",`#include <project_vertex>
      vec4 wp_=vec4(transformed,1.); vec3 wn_=objectNormal;
      #ifdef USE_INSTANCING
        wp_=instanceMatrix*wp_; wn_=mat3(instanceMatrix)*wn_;
      #endif
      vWP=(modelMatrix*wp_).xyz; vWN=normalize(mat3(modelMatrix)*wn_);`),c.fragmentShader=c.fragmentShader.replace("#include <common>",`#include <common>
      ${E} varying vec3 vWP; varying vec3 vWN; varying float vH; ${T} ${e.fpars||""}`).replace("#include <color_fragment>",`#include <color_fragment>
      float snowAmt=0.; float rough_=-1.;
      ${t===1?`{ // \u95CA\u8449\u6A39
        ${e.solid?"float n=vn3(vWP*2.6), n2=n;":"float n=vn3(vWP*1.15), n2=vn3(vWP*3.1); if(uBare>.01 && n2<uBare*.6) discard;"}
        vec3 spr=mix(vec3(.30,.44,.10),vec3(.42,.52,.16),vH), sum=mix(vec3(.10,.22,.045),vec3(.17,.31,.07),vH);
        vec3 aut=vH<.3?vec3(.52,.13,.045):vH<.62?vec3(.62,.30,.05):vH<.85?vec3(.55,.42,.09):vec3(.24,.28,.07);
        vec3 bare=vec3(.17,.135,.11);
        float t=max(.001,uSpr+uSum+uAut+uBare);
        vec3 c=(spr*uSpr+sum*uSum+aut*uAut+bare*uBare)/t;
        diffuseColor.rgb*=c*${e.solid?"(.12+1.05*smoothstep(.2,.85,n))":"(.45+.75*n+.35*n2)"};
      }`:""}
      ${t===2?`{ // \u6749
        float n2=vn3(vWP*${e.solid?"1.4":"2.3"}); vec3 c=mix(vec3(.045,.105,.05),vec3(.085,.16,.065),vH);
        c=mix(c,vec3(.10,.13,.06),uAut*.35); diffuseColor.rgb*=c*(.45+1.0*n2)${e.solid?"*.8":""};
      }`:""}
      ${t===3?`{ // \u6AFB
        float n=vn3(vWP*2.6); if(uBare>.01 && n<uBare*.62) discard;
        vec3 c=vec3(.86,.62,.68)*uSpr+vec3(.13,.25,.06)*uSum+vec3(.55,.19,.06)*uAut+vec3(.17,.13,.11)*uBare;
        diffuseColor.rgb*=c/max(.001,uSpr+uSum+uAut+uBare)*(.6+.6*n);
      }`:""}
      ${a}
      ${o===null?"":`{
        float nz=vn(vWP.xz*.9)*.6+vn(vWP.xz*4.3)*.4;
        snowAmt=smoothstep(${o.toFixed(3)},${(o+.16).toFixed(3)},normalize(vWN).y+(nz-.5)*.22)*smoothstep(0.,.55,uSnow+(nz-.5)*.45*step(.02,uSnow)*(1.-uSnow));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.96)*(.93+.09*nz),snowAmt);
      }`}`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      if(rough_>=0.) roughnessFactor=rough_;
      roughnessFactor=mix(roughnessFactor,.82,snowAmt); roughnessFactor=mix(roughnessFactor,roughnessFactor*.55,uWet*(1.-snowAmt));`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      ${r?`totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.32)*uLU*${r.toFixed(2)}*(.35+.65*smoothstep(.15,.75,vWN.y+.2));`:""}
      ${e.emis||""}`)},n.customProgramCacheKey=()=>JSON.stringify([o,t,l,r,s,a.length,i.length,(e.emis||"").length,e.key||""]),n}function d(n,e,o){let t=document.createElement("canvas");return t.width=n,t.height=e,o(t.getContext("2d"),n,e),t}var H=4,j=n=>{H=n};function m(n,e=!0,o=!0){let t=new C(n);return e&&(t.colorSpace=w),o&&(t.wrapS=t.wrapT=R),t.anisotropy=H,t}var v=(n,e,o,t=1)=>`rgba(${n|0},${e|0},${o|0},${t})`;function $(n){return d(256,256,(e,o,t)=>{let l=g(n==="cedar"?91:37);if(e.clearRect(0,0,o,t),n==="cedar")for(let r=0;r<150;r++){let a=l()*o,i=26+l()*150,f=34+l()*46,s=120+l()*135;e.strokeStyle=v(s,s,s),e.lineWidth=3+l()*5,e.lineCap="round",e.beginPath(),e.moveTo(a,i),e.quadraticCurveTo(a+(l()-.5)*12,i+f*.6,a+(l()-.5)*26,i+f),e.stroke(),a<20&&(e.beginPath(),e.moveTo(a+o,i),e.lineTo(a+o+4,i+f),e.stroke())}else for(let r=0;r<190;r++){let a=l()*6.283,i=Math.pow(l(),.62)*100,f=128+Math.cos(a)*i,s=142+Math.sin(a)*i*.96,c=135+l()*120,p=9+l()*9;e.save(),e.translate(f,s),e.rotate(l()*6.28),e.fillStyle=v(c,c,c),e.beginPath(),e.ellipse(0,0,p,p*.5,0,0,7),e.fill(),e.fillStyle=v(c*.8,c*.8,c*.8),e.fillRect(-p,-.6,p*2,1.2),e.restore()}e.fillStyle="#e4e4e4",e.fillRect(0,0,o,16)})}function k(n){return d(512,512,(e,o,t)=>{let l=g(n?5:3);if(e.fillStyle=n?"#8d7a5c":"#75695a",e.fillRect(0,0,o,t),n){for(let r=0;r<15e3;r++){let a=l();e.fillStyle=a<.35?v(52,40,28,.75):v(150+l()*70,126+l()*55,84+l()*45,.8);let i=1+l()*2.2;e.beginPath(),e.ellipse(l()*o,l()*t,i,i*.7,0,0,7),e.fill()}for(let r=0;r<9;r++)e.fillStyle=v(40,30,22,.18),e.fillRect(0,r*t/9+l()*8,o,5);return}for(let r=0;r<17e3;r++){let a=l(),i=l()*o,f=l()*t,s=14+l()*46,c=62+a*100;e.strokeStyle=v(c*1.06,c*.96,c*.8,.42),e.lineWidth=.7+l()*1.3;for(let p of[0,-t])e.beginPath(),e.moveTo(i,f+p),e.lineTo(i+(l()-.5)*5,f+s+p),e.stroke()}for(let r=0;r<12;r++){let a=r*t/12,i=e.createLinearGradient(0,a,0,a+t/12);i.addColorStop(0,v(30,24,18,0)),i.addColorStop(.86,v(30,24,18,.04)),i.addColorStop(1,v(24,18,12,.3)),e.fillStyle=i,e.fillRect(0,a,o,t/12)}for(let r=0;r<26;r++){let a=l()*o,i=l()*t,f=20+l()*60,s=e.createRadialGradient(a,i,0,a,i,f);s.addColorStop(0,v(70,84,44,.2)),s.addColorStop(1,v(70,84,44,0)),e.fillStyle=s,e.fillRect(0,0,o,t)}})}function N(){return d(512,512,(n,e,o)=>{let t=g(9),l=14;for(let r=0;r<l;r++){let a=r*e/l,i=92+t()*44;n.fillStyle=v(i*1,i*.8,i*.62),n.fillRect(a,0,e/l,o);for(let f=0;f<90;f++){let s=a+t()*e/l,c=t()<.5?-1:1;n.strokeStyle=c<0?v(30,20,14,.16):v(200,170,130,.12),n.lineWidth=.6+t(),n.beginPath(),n.moveTo(s,0),n.bezierCurveTo(s+3*(t()-.5),o*.3,s+3*(t()-.5),o*.6,s,o),n.stroke()}n.fillStyle=v(14,9,6,.8),n.fillRect(a,0,2.2,o)}})}function _(n){return d(256,256,(e,o,t)=>{if(e.fillStyle=n?"#f3c887":"#e9e4d6",e.fillRect(0,0,o,t),n){let l=e.createRadialGradient(o/2,t*.6,10,o/2,t*.6,o*.7);l.addColorStop(0,"#ffe1a8"),l.addColorStop(1,"#c98440"),e.fillStyle=l,e.fillRect(0,0,o,t)}e.fillStyle=n?"#1c0f06":"#4b3626";for(let l=0;l<=4;l++)e.fillRect(l*o/4-4,0,8,t);for(let l=0;l<=4;l++)e.fillRect(0,l*t/4-3.5,o,7)})}function W(n,e,o,t=1.6,l=4){return d(256,256,(r,a,i)=>{let f=g(l);r.fillStyle=v(...n),r.fillRect(0,0,a,i);for(let s=0;s<o;s++){let c=(f()-.5)*e;r.fillStyle=v(n[0]+c,n[1]+c,n[2]+c,.6);let p=t*(.5+f());r.fillRect(f()*a,f()*i,p,p)}})}function P(){return d(512,512,(n,e,o)=>{let t=g(12);n.fillStyle="#3c3a34",n.fillRect(0,0,e,o);let l=7;for(let r=0;r<l;r++){let a=-30*t(),i=o/l;for(;a<e;){let f=46+t()*62,s=104+t()*62;for(let c of[0,e,-e])n.fillStyle=v(s,s*.985,s*.93),n.beginPath(),n.roundRect(a+3+c,r*i+3+t()*3,f-6,i-7,15),n.fill();for(let c=0;c<30;c++)n.fillStyle=v(s-40*t(),s-30*t(),s-40*t(),.25),n.fillRect(a+t()*f,r*i+t()*i,5*t(),4*t());a+=f}}})}function A(){return d(256,256,(n,e,o)=>{for(let t=0;t<8;t++)for(let l=0;l<8;l++){let r=n.createLinearGradient(l*32,0,l*32+32,0);r.addColorStop(0,"#23272b"),r.addColorStop(.4,"#596067"),r.addColorStop(1,"#2a2f34"),n.fillStyle=r,n.fillRect(l*32,t*32,32,32),n.fillStyle="rgba(0,0,0,.45)",n.fillRect(l*32,t*32+28,32,4)}})}function z(){return d(128,128,(n,e,o)=>{n.fillStyle="#8b8b8b",n.fillRect(0,0,e,o);for(let t=0;t<4;t++)n.fillStyle="rgba(0,0,0,.35)",n.fillRect(t*32,0,3,o),n.fillStyle="rgba(255,255,255,.25)",n.fillRect(t*32+3,0,2,o)})}var S=null;function I(){let n=m($("leaf")),e=m($("cedar"));if(S)return S;let o=c=>new b({roughness:.9,metalness:0,vertexColors:!0,side:h,shadowSide:h,...c}),t=k(!1),l=k(!0),r=N(),a=P(),i=m(t,!1),f=m(r,!1),s=m(a,!1);return S={thatch:u(o({map:m(t),bumpMap:i,bumpScale:2.4,roughness:1}),{snow:.3,puff:.42,light:1,key:"t"}),cut:u(o({map:m(l),bumpMap:m(l,!1),bumpScale:1.6,roughness:1}),{snow:.8,light:.9,key:"c"}),wood:u(o({map:m(r),bumpMap:f,bumpScale:.8,roughness:.85}),{snow:.8,light:.5,key:"w"}),plaster:u(o({map:m(W([228,222,208],22,5e3)),roughness:.95}),{snow:.8,light:.45}),shoji:u(o({map:m(_(!1)),emissiveMap:m(_(!0)),emissive:16777215,emissiveIntensity:1,roughness:.8}),{snow:null,emis:"totalEmissiveRadiance*=uNight*1.35;",key:"sj"}),stone:u(o({map:m(a),bumpMap:s,bumpScale:2,roughness:.95}),{snow:.7}),concrete:u(o({map:m(W([150,150,146],34,6e3)),roughness:.95}),{snow:.7}),tile:u(o({map:m(A()),roughness:.5,metalness:.1}),{snow:.5,puff:.25}),metal:u(o({map:m(z()),roughness:.55,metalness:.25}),{snow:.5,puff:.25}),paint:u(o({roughness:.45}),{snow:.85}),cloth:u(o({roughness:.95,side:h}),{snow:null}),skin:u(o({roughness:.75}),{snow:null,key:"sk"}),straw:u(o({map:m(t),color:16769700,roughness:1}),{snow:.55}),glow:u(o({emissive:16753226,emissiveIntensity:1,roughness:.6}),{snow:null,emis:"totalEmissiveRadiance*=.12+uNight*2.4;",key:"gl"}),glass:new b({color:1779504,roughness:.12,metalness:.4,vertexColors:!0}),leaf:u(o({map:n,alphaTest:.42,roughness:1}),{snow:.42,leaf:1}),cedar:u(o({map:e,alphaTest:.42,roughness:1}),{snow:.22,leaf:2}),sakura:u(o({map:n,alphaTest:.42,roughness:1}),{snow:.5,leaf:3}),leafFar:u(o({roughness:1,side:y}),{snow:.3,leaf:1,solid:1,key:"lf"}),cedarFar:u(o({roughness:1,side:y}),{snow:.22,leaf:2,solid:1,key:"cf"}),trunk:u(o({color:5916470,roughness:1}),{snow:.8})},S}export{M as a,T as b,u as c,j as d,m as e,S as f,I as g};
