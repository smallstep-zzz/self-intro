import * as T from '../vendor/three.min.js';
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// 부드럽게 흔들리는 0..1 값. 크게 번쩍이지 않게 느린 물결만 더한다
export const waver=(t,s=0)=>calm?.5:.5+.5*(Math.sin(t*1.7+s*5.1)*.5+Math.sin(t*3.9+s*2.3)*.3+Math.sin(t*7.3+s)*.2);
// 열쇠 장면 사이를 멈추지 않고 지나는 곡선. keys: [시각, ...값]
export function path(keys){return t=>{const n=keys.length;if(t<=keys[0][0])return keys[0].slice(1);if(t>=keys[n-1][0])return keys[n-1].slice(1);
  let i=0;while(t>keys[i+1][0])i++;const a=keys[i],b=keys[i+1],p=keys[i-1],q=keys[i+2],d=b[0]-a[0],u=(t-a[0])/d,u2=u*u,u3=u2*u;
  return a.slice(1).map((_,j)=>{const k=j+1,m0=p?(b[k]-p[k])/(b[0]-p[0])*d:0,m1=q?(q[k]-a[k])/(q[0]-a[0])*d:0;return(2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*b[k]+(u3-u2)*m1})}}
export const NOISE=`
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+vec3(7.1,3.7,1.9);a*=.5;}return s;}
vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
`;
export const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending};
export const shader=(vertexShader,fragmentShader,uniforms={},o={})=>new T.ShaderMaterial({vertexShader,fragmentShader:NOISE+fragmentShader,uniforms,...o});
// 화면 굵기가 일정한 선 묶음. A,B(끝점)와 C(색·밝기)를 매 순간 고쳐 쓸 수 있다
export function lines(max,uRes,width=1.5){
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const mk=n=>{const a=new T.InstancedBufferAttribute(new Float32Array(max*n),n);a.setUsage(T.DynamicDrawUsage);return a};
  const A=mk(3),B=mk(3),C=mk(4);g.setAttribute('A',A);g.setAttribute('B',B);g.setAttribute('C',C);g.instanceCount=max;
  const m=new T.Mesh(g,shader(`attribute vec3 A,B;attribute vec4 C;uniform vec2 uRes;uniform float uW;varying vec4 vC;varying vec2 vP;
  void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(A,1.),b=projectionMatrix*modelViewMatrix*vec4(B,1.);vC=C;vP=position.xy;
  if(a.w<.05||b.w<.05||C.a<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 d=(b.xy/b.w-a.xy/a.w)*uRes;float l=length(d);d=l>1e-4?d/l:vec2(1,0);vec4 p=mix(a,b,position.x);p.xy+=vec2(-d.y,d.x)*position.y*uW/uRes*p.w;gl_Position=p;}`,
  `varying vec4 vC;varying vec2 vP;void main(){float a=1.-vP.y*vP.y;gl_FragColor=vec4(vC.rgb*vC.a*a,1.);}`,{uRes,uW:{value:width}},add));
  m.frustumCulled=false;m.A=A;m.B=B;m.C=C;return m}
// 둥글고 부드러운 점. P 위치, S (크기, 위상, 밝기), K 색
export function dots(n,fill,uTime,uPx,vert='',o={}){
  const P=new Float32Array(n*3),S=new Float32Array(n*3),K=new Float32Array(n*3);for(let i=0;i<n;i++){const r=fill(i);P.set(r.p,i*3);S.set(r.s,i*3);K.set(r.k||[1,1,1],i*3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('S',new T.BufferAttribute(S,3));g.setAttribute('K',new T.BufferAttribute(K,3));
  const m=new T.Points(g,shader(`${NOISE}attribute vec3 S,K;uniform float uTime,uPx,uMax,uTw;varying vec4 vK;${o.decl||''}
  void main(){vec3 p=position;float a=S.z*mix(1.,.55+.45*sin(uTime*(.6+fract(S.y*7.)*1.8)+S.y*40.),uTw);${vert}
  vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(S.x*uPx*projectionMatrix[1][1]/max(-v.z,.02),uMax*uPx);vK=vec4(K,a);}`,
  o.frag||`varying vec4 vK;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*7.)+.9*smoothstep(.3,.0,d);gl_FragColor=vec4(vK.rgb*vK.a*a*step(d,1.),1.);}`,
  {uTime,uPx,uMax:{value:o.max||.06},uTw:{value:calm?0:(o.tw??1)},...(o.uniforms||{})},add));m.frustumCulled=false;return m}
