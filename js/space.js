// 장면 1: 별들이 시계, 키보드, 카메라, 지구로 모인다
import * as T from '../vendor/three.min.js';
import {lines,dots,rng,ss,clamp,lerp,calm,shader,path} from './util.js';
const TAU=Math.PI*2;
class Graph{constructor(){this.n=[];this.e=[]}
  p(x,y,z=0){return this.n.push([x,y,z])-1}
  l(...i){for(let k=0;k<i.length-1;k++)this.e.push([i[k],i[k+1]])}
  loop(i){this.l(...i,i[0])}
  ring(n,r,z,cx=0,cy=0,a0=0){const i=[];for(let k=0;k<n;k++){const a=a0+k/n*TAU;i.push(this.p(cx+Math.sin(a)*r,cy+Math.cos(a)*r,z))}this.loop(i);return i}}
function clock(){const g=new Graph(),a=g.ring(36,1,0),b=g.ring(18,1.0,-.24);b.forEach((v,k)=>k%3==0&&g.l(v,a[k*2]));g.ring(24,.9,.03);
  for(let k=0;k<12;k++){const t=k/12*TAU,r=k%3?.77:.68;g.l(g.p(Math.sin(t)*r,Math.cos(t)*r,.03),g.p(Math.sin(t)*.84,Math.cos(t)*.84,.03))}
  const c=g.p(0,0,.05);g.hands=[[g.p(0,.44,.05),.44],[g.p(0,.70,.05),.70],[g.p(0,.78,.06),.78]];g.hands.forEach(h=>g.l(c,h[0]));
  const s=[[-.07,1.02],[-.07,1.14],[-.12,1.16],[-.12,1.27],[.12,1.27],[.12,1.16],[.07,1.14],[.07,1.02]].map(q=>g.p(q[0],q[1],-.08));g.l(...s);g.ring(10,.17,-.08,0,1.43);return g}
function keyboard(){const g=new Graph(),U=.196,rows=[[13,0,.0],[12,.3,.28],[11,.5,.55],[10,.8,.85]];g.keys=[];
  const key=(x,y,w,h=.15)=>{const i=[[0,0],[w,0],[w,h],[0,h]].map(q=>g.p(x+q[0],y+q[1],.06));g.loop(i);g.keys.push(i)};
  const X=-14*U/2,Y=.42;rows.forEach(([n,off],r)=>{let x=X+off*U;if(r){key(X,Y-r*.2,off*U-.045+U*.0+.045*.0+.0,.15);}
    for(let k=0;k<n;k++){key(x,Y-r*.2,U-.045);x+=U}key(x,Y-r*.2,X+14*U-x-.045)});
  let x=X;[1.3,1.1,1.3,5.6,1.3,1.1,2.3].forEach(w=>{key(x,Y-.8,w*U-.045);x+=w*U});
  const f=[[-1,-1],[1,-1],[1,1],[-1,1]],o=f.map(q=>g.p(q[0]*1.47-.02,q[1]*.60+.10,0)),b=f.map(q=>g.p(q[0]*1.47-.02,q[1]*.60+.10,-.16));g.loop(o);g.loop(b);o.forEach((v,k)=>g.l(v,b[k]));
  const c=[[0,.70,-.1],[.03,.92,-.12],[.2,1.05,-.2],[.5,1.08,-.35],[.7,1.25,-.5]].map(q=>g.p(...q));g.l(...c);return g}
function cameraShape(){const g=new Graph(),pts=[[-1.12,-.62],[1.12,-.62],[1.2,-.54],[1.2,.42],[1.1,.52],[.46,.52],[.34,.80],[-.34,.80],[-.46,.52],[-1.1,.52],[-1.2,.42],[-1.2,-.54]],f=pts.map(q=>g.p(q[0],q[1],.16)),b=pts.map(q=>g.p(q[0],q[1],-.20));g.loop(f);g.loop(b);f.forEach((v,k)=>g.l(v,b[k]));
  g.l(g.p(-1.2,.28,.17),g.p(-.62,.28,.17));g.l(g.p(.62,.28,.17),g.p(1.2,.28,.17));
  const r=[[28,.62,.18],[28,.60,.44],[24,.52,.50],[20,.40,.46]].map(q=>g.ring(q[0],q[1],q[2],0,-.06));r[0].forEach((v,k)=>k%2==0&&g.l(v,r[1][k]));
  g.iris=[];for(let k=0;k<7;k++){const a=k/7*TAU;g.iris.push([g.p(0,0,.40),g.p(0,0,.40),a]);g.l(g.iris[k][0],g.iris[k][1])}
  g.loop([[-.2,.60],[.2,.60],[.2,.74],[-.2,.74]].map(q=>g.p(q[0],q[1],.17)));g.ring(10,.11,0,.82,.62);g.ring(10,.13,0,-.80,.60);g.l(g.p(.82,.52,0),g.p(.82,.62,0));
  g.l(...[[-1.2,.30,0],[-1.5,.62,-.1],[-1.62,1.05,-.3],[-1.45,1.45,-.5]].map(q=>g.p(...q)));return g}
function globe(){const g=new Graph(),s=new T.IcosahedronGeometry(1,3).getAttribute('position'),m=new Map(),id=[];const E=new Set();
  for(let i=0;i<s.count;i++){const v=[s.getX(i),s.getY(i),s.getZ(i)],k=v.map(x=>Math.round(x*500)).join();if(!m.has(k))m.set(k,g.p(...v));id.push(m.get(k))}
  for(let i=0;i<id.length;i+=3)for(const[a,b]of[[0,1],[1,2],[2,0]]){const p=Math.min(id[i+a],id[i+b]),q=Math.max(id[i+a],id[i+b]);if(p!==q&&!E.has(p+'_'+q)){E.add(p+'_'+q);g.e.push([p,q])}}return g}
export const GLOBE_R=1.12;
export default function space(U){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.05,200),R=rng(11);
  scene.add(new T.Mesh(new T.SphereGeometry(90,24,16),shader(`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   `varying vec3 d;uniform float uTime;void main(){vec3 n=normalize(d);float a=fbm(n*2.2+3.),b=fbm(n*5.+a*2.);float k=pow(smoothstep(.42,.85,a*.7+b*.4),2.);gl_FragColor=vec4(vec3(.0012,.0016,.0032)+k*mix(vec3(.006,.012,.03),vec3(.03,.008,.035),b),1.);}`,{uTime:U.time},{side:T.BackSide,depthWrite:false})));
  const sph=(r0,r1)=>{const u=R()*2-1,a=R()*TAU,r=lerp(r0,r1,R()),s=Math.sqrt(1-u*u);return[s*Math.cos(a)*r,u*r,s*Math.sin(a)*r]};
  const sky=dots(3600,()=>{const b=Math.pow(R(),9),c=R();return{p:sph(18,60),s:[.09+b*.55,R(),.16+b*1.5],k:c<.2?[.6,.8,1]:c>.86?[1,.82,.62]:[.92,.96,1]}},U.time,U.px,'',{max:.05});scene.add(sky);
  // 뒤에 흩어진 이름 없는 별자리들
  const far=lines(240,U.res,1.5);let k=0;for(let c=0;c<62;c++){let p=[(R()-.5)*30,(R()-.5)*17,-6-R()*12];const n=1+R()*4|0;for(let j=0;j<n&&k<240;j++){const q=[p[0]+(R()-.5)*3,p[1]+(R()-.5)*2.6,p[2]+(R()-.5)];far.A.setXYZ(k,...p);far.B.setXYZ(k,...q);far.C.setXYZW(k++,.35,.75,.95,.04+R()*.08);p=q}}far.geometry.instanceCount=k;scene.add(far);
  // 모양들. 모든 모양이 같은 별을 나눠 쓴다
  const G=[clock(),keyboard(),cameraShape(),globe()],N=Math.max(...G.map(g=>g.n.length)),home=[];for(let i=0;i<N;i++)home.push([(R()-.5)*7,(R()-.5)*4.2,(R()-.7)*4]);
  const scale=[1.02,.98,.92,GLOBE_R];G.forEach((g,s)=>{g.n.forEach(q=>{for(let j=0;j<3;j++)q[j]*=scale[s]});g.map=[...Array(N).keys()];for(let i=N-1;i>0;i--){const j=R()*(i+1)|0;[g.map[i],g.map[j]]=[g.map[j],g.map[i]]}
    g.slot=new Int32Array(N).fill(-1);g.n.forEach((_,i)=>g.slot[g.map[i]]=i);g.delay=g.e.map(()=>R())});
  const M=G.reduce((a,g)=>a+g.e.length,0),net=lines(M,U.res,2.0),group=new T.Group();group.add(net);scene.add(group);
  const nodes=dots(N,()=>({p:[0,0,0],s:[.05+Math.pow(R(),3)*.06,R(),.9],k:[.75,.93,1]}),U.time,U.px,'',{max:.05});nodes.geometry.attributes.position.setUsage(T.DynamicDrawUsage);group.add(nodes);
  const cur=new Float32Array(N*3),q=[0,0,0],rnd=home.map(()=>R());
  const at=(g,i,t)=>{const s=g.slot[i];if(s<0){const h=home[i];q[0]=h[0];q[1]=h[1];q[2]=h[2];return}q[0]=g.n[s][0];q[1]=g.n[s][1];q[2]=g.n[s][2]};
  const rot=path([[0,-.42,.10],[1.1,-.12,.05],[1.7,.25,-.62],[2.7,-.2,-.72],[3.3,-.62,.12],[4.4,-.2,.08],[5,.1,.1],[7,.9,.12]]);
  // 모양 k는 k*1.6 근처에서 뭉쳐 있다
  return{scene,cam,update(t,time,ptr){
    const s=clamp(t/1.6,0,3),i0=Math.min(2,Math.floor(s)),u=ss(.60,1.0,s-i0),open=t<.02?0:1;
    // 시계: 바늘은 뒤로 간다. 카메라: 조리개가 숨 쉰다. 키보드: 글쇠가 눌린다
    const g0=G[0],w=calm?0:time;[-.9-w*.035,.6-w*.42,-w*1.3].forEach((a,j)=>{const[h,r]=g0.hands[j];g0.n[h][0]=Math.sin(a)*r;g0.n[h][1]=Math.cos(a)*r});
    const ap=.20+.09*Math.sin(w*.7);G[2].iris.forEach(([a,b,an])=>{const r=.40*scale[2],c=[0,-.055];G[2].n[a][0]=c[0]+Math.sin(an)*r;G[2].n[a][1]=c[1]+Math.cos(an)*r;const bn=an+2.0;G[2].n[b][0]=c[0]+Math.sin(bn)*ap;G[2].n[b][1]=c[1]+Math.cos(bn)*ap});
    G[1].keys.forEach((ks,j)=>{const p=calm?0:Math.pow(Math.max(0,Math.sin(w*1.4+j*2.399)),26);G[1].press??=[];G[1].press[j]=p;ks.forEach(v=>G[1].n[v][2]=.06-p*.07)});
    for(let i=0;i<N;i++){const d=clamp(u*1.5-rnd[i]*.5),e=d*d*(3-2*d);at(G[i0],i);const x=q[0],y=q[1],z=q[2];at(G[i0+1],i);const sw=Math.sin(e*Math.PI)*.55,h=home[i];
      cur[i*3]=lerp(x,q[0],e)+h[1]*sw*.35;cur[i*3+1]=lerp(y,q[1],e)-h[0]*sw*.2;cur[i*3+2]=lerp(z,q[2],e)+h[2]*sw*.5}
    const S=nodes.geometry.attributes.S,intro=ss(0,2.6,time);
    for(let i=0;i<N;i++){const a0=G[i0].slot[i]>=0?1:.28,a1=G[i0+1].slot[i]>=0?1:.28;S.setZ(i,lerp(a0,a1,u)*(.35+.65*intro))}S.needsUpdate=true;
    nodes.geometry.attributes.position.array.set(cur);nodes.geometry.attributes.position.needsUpdate=true;
    let m=0;G.forEach((g,gi)=>{const near=gi===i0?1-ss(.0,.42,u):gi===i0+1?ss(.55,1,u):0,vis=gi===0?near*ss(1,4,time):near;
      g.e.forEach(([a,b],j)=>{const r=clamp(vis*1.7-g.delay[j]*.7),ia=g.map[a]*3,ib=g.map[b]*3;if(r<=0){net.C.setW(m++,0);return}
        net.A.setXYZ(m,cur[ia],cur[ia+1],cur[ia+2]);net.B.setXYZ(m,lerp(cur[ia],cur[ib],r),lerp(cur[ia+1],cur[ib+1],r),lerp(cur[ia+2],cur[ib+2],r));
        let br=.40;if(gi===1){const kk=j>>2;br=.30+(G[1].press[kk]||0)*2.4}if(gi===3)br=.20;net.C.setXYZW(m++,.42,.86,1,r*br)})});
    net.A.needsUpdate=net.B.needsUpdate=net.C.needsUpdate=true;
    const[ry,rx]=rot(t);group.rotation.set(rx+ptr.y*.08+(calm?0:Math.sin(time*.31)*.03),ry+ptr.x*.14+(calm?0:Math.sin(time*.23)*.06),0);group.position.y=.26*(1-ss(5.6,6.6,t));
    const dist=lerp(5.1,.35,Math.pow(ss(5.5,7.35,t),1.5))/U.fit;cam.position.set(ptr.x*.10,ptr.y*.07,dist);cam.rotation.set(0,0,0);sky.rotation.y=t*.035+(calm?0:time*.002);far.rotation.y=t*.012;
  },globe(){return group.position}}}
