import{c as B}from"./c-chunk-QCUCUBG6.js";import{B as I,E as F,Ea as W,P as M,Q as C,R as P,S as A,X as $,ra as R,ta as N}from"./c-chunk-PUNAM25L.js";async function X(t){let[o,i]=await Promise.all([fetch(`assets/geo/${t}.json`).then(s=>s.json()),fetch(`assets/geo/${t}.bin`).then(s=>s.arrayBuffer())]),u=o.nx*o.nz,H=(s,a,f)=>{let h=new Uint16Array(i.slice(s,s+a*2)),w=new Float32Array(a);for(let m=0;m<a;m++)w[m]=h[m]*(f?1:.05)-(f||60);return w};o.H=H(0,u),o.W=H(u*2,u),o.B=H(u*4,o.nb*o.nb,400),o.T=new Int16Array(i.slice(u*4+o.nb*o.nb*2));for(let s of o.b)s.y-=o.base;let{nx:l,nz:c,g:v,hx:p,hz:T,H:x}=o;return o.h=(s,a)=>{let f=W((s+p)/v,0,l-1.001),h=W((a+T)/v,0,c-1.001),w=f|0,m=h|0,d=f-w,z=h-m,g=m*l+w;return(x[g]*(1-d)+x[g+1]*d)*(1-z)+(x[g+l]*(1-d)+x[g+l+1]*d)*z},o.wh=(s,a)=>{let f=Math.round((s+p)/v),h=Math.round((a+T)/v);return o.W[W(h,0,c-1)*l+W(f,0,l-1)]},o}var V=(t,o)=>new Promise(i=>new N().load(t,u=>{u.anisotropy=4,o&&(u.colorSpace=I),i(u)}));async function Z(t){let o=new $,[i,u]=await Promise.all([V(`assets/geo/${t.k}_mask.png`),V(`assets/geo/${t.k}_forest.png`)]),H={tMask:{value:i},tFor:{value:u},uHalf:{value:new F(t.hx,t.hz)}},l=e=>B(new R({color:16777215,roughness:1}),{snow:.42,key:e?"gf":"gn",uniforms:H,fpars:"uniform sampler2D tMask,tFor;uniform vec2 uHalf;",frag:`{
      vec2 uv=vec2((vWP.x+uHalf.x)/(2.*uHalf.x),1.-(vWP.z+uHalf.y)/(2.*uHalf.y));
      vec3 m=vec3(0.); float fr=1.;
      ${e?"":"m=texture2D(tMask,uv).rgb; fr=texture2D(tFor,uv).r;"}
      float n1=vn(vWP.xz*.055),n2=vn(vWP.xz*.42),n3=vn(vWP.xz*2.7),n4=vn(vWP.xz*11.);
      float t=max(.001,uSpr+uSum+uAut+uBare);
      vec3 gr=(vec3(.17,.25,.055)*uSpr+vec3(.09,.19,.03)*uSum+vec3(.25,.215,.075)*uAut+vec3(.23,.19,.11)*uBare)/t;
      gr*=.62+.42*n2+.26*n3+.22*n4; gr=mix(gr,gr*vec3(1.28,1.12,.75),smoothstep(.4,.8,n1)*.6);
      float sl=1.-normalize(vWN).y;
      vec3 fl=mix(vec3(.10,.085,.045),vec3(.17,.10,.04),uAut)*(.6+.8*n2*n3+.2*n4);
      ${e?`vec3 fa=(vec3(.10,.17,.05)*uSpr+vec3(.055,.12,.03)*uSum+mix(vec3(.30,.13,.035),vec3(.30,.23,.06),n1)*uAut+vec3(.13,.11,.095)*uBare)/t;
        fl=mix(fa,vec3(.03,.065,.03),smoothstep(.45,.62,vn(vWP.xz*.0042+9.)))*(.55+.75*n2);`:""}
      vec3 c=mix(gr,fl,smoothstep(.15,.7,fr));
      c=mix(c,vec3(.25,.23,.20)*(.55+.6*n2+.2*n4),smoothstep(.36,.55,sl)*.75);
      // \u788E\u77F3\u3001\u6CE5\u8DEF
      vec3 gv=mix(vec3(.30,.275,.225),vec3(.42,.40,.36),n3)*(.75+.4*n4); c=mix(c,gv,smoothstep(.22,.55,m.b+(n3-.5)*.25));
      // \u7530
      float pd=smoothstep(.22,.34,m.g); float id=floor(m.g*16.)/16.;
      float row=.5+.5*sin((vWP.x*.87+vWP.z*.5)*5.2);
      vec3 psp=vec3(.075,.085,.07)+.02*n2, psu=mix(vec3(.10,.24,.03),vec3(.17,.31,.045),row)*(.8+.3*n4), pau=mix(vec3(.33,.245,.09),vec3(.24,.18,.09),smoothstep(.4,.6,vn(vec2(id*37.,2.))))*mix(.65,1.1,row)*(.8+.35*n4), pw=vec3(.17,.14,.10)*(.7+.5*n3);
      vec3 pc=(psp*uSpr+psu*uSum+pau*uAut+pw*uBare)/t; c=mix(c,pc,pd);
      float wet=pd*uSpr/t*(1.-uSnow); 
      // \u67CF\u6CB9\u8DEF
      float rd=smoothstep(.35,.6,m.r+(n4-.5)*.08); c=mix(c,vec3(.135,.137,.14)*(.86+.2*n4+.12*n2),rd);
      diffuseColor.rgb=c; rough_=mix(1.,.06,wet*step(.5,pd)); if(rd>.5) rough_=.85;
    }`}),{nx:c,nz:v}=t,p=new Float32Array(c*v*3),T=[];for(let e=0;e<v;e++)for(let r=0;r<c;r++){let n=e*c+r;p[n*3]=-t.hx+r*t.g,p[n*3+1]=t.H[n],p[n*3+2]=-t.hz+e*t.g,r<c-1&&e<v-1&&T.push(n,n+c,n+1,n+1,n+c,n+c+1)}let x=new P;x.setAttribute("position",new M(p,3)),x.setIndex(T),x.computeVertexNormals();let s=new A(x,l(!1));s.receiveShadow=!0,s.name="ground",o.add(s),o.ground=s;let a=t.nb,f=new Float32Array(a*a*3),h=[],w=(a-1)/2;for(let e=0;e<a;e++)for(let r=0;r<a;r++){let n=e*a+r,S=(r-w)*t.bs,E=(e-w)*t.bs;f[n*3]=S,f[n*3+2]=E;let b=Math.max(Math.abs(S)-t.hx,Math.abs(E)-t.hz);f[n*3+1]=t.B[n]-(b<0?60:b<150?7:0),r<a-1&&e<a-1&&h.push(n,n+a,n+1,n+1,n+a,n+a+1)}let m=new P;m.setAttribute("position",new M(f,3)),m.setIndex(h),m.computeVertexNormals();let d=new A(m,l(!0));d.name="far",o.add(d);let z=[],g=[],y=new Int32Array(c*v).fill(-1),G=0;for(let e=0;e<c*v;e++)t.W[e]>-20&&(y[e]=G++,z.push(p[e*3],t.W[e],p[e*3+2]));for(let e=0;e<v-1;e++)for(let r=0;r<c-1;r++){let n=e*c+r,S=y[n],E=y[n+1],b=y[n+c],_=y[n+c+1];S>=0&&E>=0&&b>=0&&_>=0&&g.push(S,b,E,E,b,_)}if(G){let e=new P;e.setAttribute("position",new C(z,3)),e.setIndex(g),e.computeVertexNormals();let r=new A(e,D());r.receiveShadow=!0,r.name="water",o.add(r),o.water=r}return o}var k;function D(){if(k)return k;let t=new R({color:3107427,roughness:.08,metalness:.02,transparent:!0,opacity:.9});B(t,{snow:null,key:"wa",frag:"{ float f=vn(vWP.xz*.5+vec2(uTime*.35,uTime*.9)); float r=vn(vWP.xz*2.3-vec2(uTime*.6,-uTime*1.7)); diffuseColor.rgb*=.75+.5*f; diffuseColor.rgb+=vec3(.5,.55,.55)*smoothstep(.80,.93,f*.45+r*.62); }"});let o=t.onBeforeCompile;return t.onBeforeCompile=(i,u)=>{o(i,u),i.fragmentShader=i.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
    { vec2 p=vWP.xz*1.6+vec2(uTime*.5,uTime*1.3); float e=.15; float a=vn(p)+.5*vn(p*2.7), b=vn(p+vec2(e,0.))+.5*vn((p+vec2(e,0.))*2.7), c=vn(p+vec2(0.,e))+.5*vn((p+vec2(0.,e))*2.7); normal=normalize(normal+(viewMatrix*vec4((a-b)*.5,0.,(a-c)*.5,0.)).xyz); }`)},k=t}export{X as a,Z as b};
