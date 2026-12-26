// 장면 5·6: 하늘을 지나 푸른 들판의 지프 한 대
import * as T from '../vendor/three.min.js';
import {shader,rng,ss,lerp,calm,path,NOISE} from './util.js';
import {skyDome} from './glass.js';
export const SUN=new T.Vector3(.797,.60,-.056).normalize();
const J=new T.Vector3(-1.9,0,-7.4),JR=.62;
const hgt=(x,z)=>{const r=Math.hypot(x-J.x,z-J.z),near=ss(4,16,r),far=Math.max(0,-z-30);
  return near*(Math.sin(x*.11+1)*.45+Math.sin(z*.13+x*.05)*.40)+ss(25,190,Math.hypot(x,z))*(Math.sin(x*.021+.6)*6+Math.sin(z*.017+x*.009)*5+6)+ss(110,300,far)*(16+Math.sin(x*.016+2)*14+Math.sin(x*.041)*5)};
const SHADE=`float cloud(vec2 p,float t){return mix(.42,1.,smoothstep(.36,.58,fbm(vec3(p*.022+vec2(t*.018,t*.006),1.))));}
 float jeepS(vec2 p){vec2 o=p-vec2(${J.x.toFixed(2)},${J.z.toFixed(2)})+vec2(${(SUN.x*.75).toFixed(2)},${(SUN.z*.75).toFixed(2)});float c=${Math.cos(JR).toFixed(4)},s=${Math.sin(JR).toFixed(4)};vec2 q=vec2(c*o.x-s*o.y,s*o.x+c*o.y);vec2 d=abs(q)-vec2(.85,1.8);float r=length(max(d,0.))+min(max(d.x,d.y),0.);return mix(.26,1.,smoothstep(-.35,.30,r));}
 vec3 mead(vec2 p){float a=fbm(vec3(p*.055,3.)),b=fbm(vec3(p*.35,7.));return mix(mix(vec3(.055,.17,.022),vec3(.17,.33,.045),smoothstep(.3,.65,a)),vec3(.33,.40,.085),smoothstep(.48,.78,b)*.55);}`;
export default function field(U,sky,env){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,900),R=rng(77);scene.environment=env;scene.environmentIntensity=.85;
  const dome=skyDome(sky,U);dome.renderOrder=-10;scene.add(dome);
  const sun=new T.DirectionalLight(0xffecca,5);sun.position.copy(J).addScaledVector(SUN,14);sun.target.position.copy(J);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:4,far:26});sun.shadow.normalBias=.03;sun.shadow.bias=-.0006;scene.add(sun,sun.target);
  // 땅
  const g=new T.PlaneGeometry(760,760,240,240);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const s=v=>Math.sign(v)*Math.pow(Math.abs(v)/380,1.7)*380,x=s(p.getX(i)),z=s(p.getZ(i));p.setXYZ(i,x,hgt(x,z),z)}g.computeVertexNormals();
  scene.add(new T.Mesh(g,shader(`varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,SHADE+`varying vec3 w,n;uniform float uTime;uniform vec3 uS;
   void main(){vec3 c=mead(w.xz);float d=length(w-cameraPosition);c*=.72+.56*mix(fbm(vec3(w.xz*vec2(3.,1.2),2.)),.5,smoothstep(20.,120.,d));float l=max(dot(normalize(n),uS),0.);c*=(.34+1.35*l*cloud(w.xz,uTime))*jeepS(w.xz)*1.35;c*=mix(.62,1.,smoothstep(8.,40.,d));
   c=mix(c,vec3(.50,.66,.80),(1.-exp(-d*.0042))*.92);gl_FragColor=vec4(c,1.);}`,{uTime:U.time,uS:{value:SUN}})));
  // 풀
  const Z0=2.6+(1/U.fit-1)*3.2,N=U.lite?45000:85000,bg=new T.InstancedBufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-.78,.38,0,.78,.38,0,-.45,.74,0,.45,.74,0,0,1,0],3));bg.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6]);
  const A=new Float32Array(N*4),B=new Float32Array(N*4);for(let i=0;i<N;i++){const d=1.0+Math.pow(R(),1.75)*52,a=(R()-.5)*1.9,x=Math.sin(a)*d+.4,z=Z0-Math.cos(a)*d;A.set([x,hgt(x,z)-.02,z,R()*6.283],i*4);
    const o=[x-J.x,z-J.z],c=Math.cos(JR),s=Math.sin(JR),q=[Math.abs(c*o[0]-s*o[1]),Math.abs(s*o[0]+c*o[1])],under=q[0]<.95&&q[1]<2.0;B.set([(under?.13:lerp(.16,.40,R()*R()+.25*Math.sin(x*.8)*Math.sin(z*.7)))*(1+d*.010),R(),0,.0055+R()*.006+d*.00045],i*4)}
  bg.setAttribute('A',new T.InstancedBufferAttribute(A,4));bg.setAttribute('B',new T.InstancedBufferAttribute(B,4));bg.instanceCount=N;
  const grass=new T.Mesh(bg,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uTime:U.time,uS:{value:SUN}},vertexShader:NOISE+SHADE+`attribute vec4 A,B;uniform float uTime;varying vec3 c;varying float d;uniform vec3 uS;
   void main(){float y=position.y,h=B.x;float g=fbm(vec3(A.xz*.16-vec2(uTime*.55,uTime*.18),uTime*.07));float bend=(.10+.75*smoothstep(.28,.72,g))*h+sin(uTime*2.4+A.w*3.+A.x)*.022;bend+=(B.y-.5)*.22;
    float w=B.w;vec3 p=vec3(cos(A.w)*position.x*w,y*h,sin(A.w)*position.x*w);p.x+=bend*y*y*.85;p.z+=(fract(B.y*7.)-.5)*h*.7*y*y;p.y-=bend*y*y*.25;p+=A.xyz;
    vec3 m=mead(A.xz);c=mix(m*.30,mix(m*1.25,vec3(.42,.58,.11),.38+.3*g),pow(y,1.15));c*=.80+.4*B.y;
    vec3 v=normalize(cameraPosition-p);float tr=pow(max(dot(-v,uS)*.5+.5,0.),2.)*.5;c*=(.42+(1.05+tr)*cloud(A.xz,uTime))*jeepS(A.xz)*1.12;d=length(cameraPosition-p);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying vec3 c;varying float d;void main(){gl_FragColor=vec4(mix(c,vec3(.50,.66,.80),(1.-exp(-d*.0042))*.92),1.);}`}));grass.frustumCulled=false;scene.add(grass);
  // 들꽃: 무리 지어 핀다
  const FN=2600,fp=new Float32Array(FN*3),fk=new Float32Array(FN);for(let i=0,k=0;i<FN&&k<2e5;k++){const d=2+Math.pow(R(),1.3)*30,a=(R()-.5)*1.7,x=Math.sin(a)*d,z=Z0-Math.cos(a)*d;if(Math.sin(x*.55+z*.3)+Math.sin(x*.23-z*.71+2)<.55&&R()>.05)continue;if(Math.hypot(x-J.x,z-J.z)<2.2)continue;fp.set([x,hgt(x,z)+.20+R()*.10,z],i*3);fk[i++]=R()}
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(fp,3));fg.setAttribute('k',new T.BufferAttribute(fk,1));const fl=new T.Points(fg,new T.ShaderMaterial({uniforms:{uTime:U.time,uPx:U.px},vertexShader:NOISE+SHADE+`attribute float k;uniform float uTime,uPx;varying vec3 c;varying float s;void main(){vec3 p=position;float g=fbm(vec3(p.xz*.16-vec2(uTime*.55,uTime*.18),uTime*.07));p.x+=.05+.16*smoothstep(.28,.72,g);c=(k<.72?vec3(.98,.97,.92):k<.9?vec3(1.,.78,.16):vec3(.80,.66,.95))*(.45+.65*cloud(p.xz,uTime));s=k;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=(.026+.018*fract(k*31.))*uPx*projectionMatrix[1][1]/-v.z;}`,
   fragmentShader:`varying vec3 c;varying float s;void main(){vec2 p=(gl_PointCoord-.5)*vec2(2.,2.6);float r=length(p),a=atan(p.y,p.x);if(r>.62+.36*cos(a*6.+s*20.))discard;gl_FragColor=vec4(r<.26&&s<.72?vec3(.95,.62,.08):c*(.75+.35*r),1.);}`}));fl.frustumCulled=false;scene.add(fl);
  // 먼 숲
  const parts=[];for(let i=0;i<8;i++){const q=new T.IcosahedronGeometry(1,6),S=lerp(.42,.78,R()),a=R()*6.28,r=i?R()*.75:0;const pp=q.attributes.position;for(let k=0;k<pp.count;k++){const x=pp.getX(k),y=pp.getY(k),z=pp.getZ(k),n=S*(1+.16*Math.sin(x*5+i)*Math.sin(y*6+i)*Math.sin(z*5+i*2)+.10*Math.sin(x*17+i)*Math.sin(y*19)*Math.sin(z*16+i*2)+.05*Math.sin(x*43)*Math.sin(y*41+i)*Math.sin(z*47));pp.setXYZ(k,x*n,y*n*.86,z*n);q.attributes.normal.setXYZ(k,x,y,z)}q.translate(Math.cos(a)*r,.95+R()*.85,Math.sin(a)*r);parts.push(q)}
  const tree=T.mergeGeometries(parts);const TN=230,trees=new T.InstancedMesh(tree,shader(`varying vec3 n,w,o;void main(){o=position;vec4 q=instanceMatrix*vec4(position,1.);w=q.xyz;n=mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*q;}`,
   SHADE+`varying vec3 n,w,o;uniform vec3 uS;uniform float uTime;void main(){vec3 N=normalize(normalize(n)+(vec3(ns(w*2.3),ns(w*2.3+9.),ns(w*2.3+19.))-.5)*1.7+(vec3(ns(w*6.),ns(w*6.+9.),ns(w*6.+19.))-.5)*1.1);float l=clamp(dot(N,uS)*.65+.35,0.,1.);vec3 c=mix(vec3(.018,.055,.018),vec3(.16,.29,.05),l*l*(.55+.9*fbm(o*5.+w*.3)));c*=mix(.45,1.,smoothstep(.2,1.9,o.y))*(.4+.8*cloud(w.xz,uTime));float d=length(w-cameraPosition);gl_FragColor=vec4(mix(c,vec3(.50,.66,.80),(1.-exp(-d*.0042))*.92),1.);}`,{uS:{value:SUN},uTime:U.time}),TN);
  const m4=new T.Matrix4(),q4=new T.Quaternion(),up=new T.Vector3(0,1,0);let tn=0;while(tn<TN){const x=(R()-.5)*430,z=-125-R()*R()*150,k=Math.sin(x*.05+z*.03)+Math.sin(x*.021-z*.05);if(k<.35&&R()>.05)continue;const s=lerp(2.4,5,R());trees.setMatrixAt(tn++,m4.compose(new T.Vector3(x,hgt(x,z)-.9,z),q4.setFromAxisAngle(up,R()*6.28),new T.Vector3(s,s*lerp(.85,1.25,R()),s)))}trees.frustumCulled=false;scene.add(trees);
  const pos=path([[20.0,0,64,20,0,79,-60],[21.1,0,56,17,0,72,-60],[22.1,.2,20,12,-.2,17,-40],[22.9,.35,3.4,5.6,-.3,3.9,-10],[24.2,.05,1.32,2.5,-.35,2.30,-10]]);
  return{scene,cam,add(gl){const j=gl.jeep;j.position.copy(J);j.position.y=-.02;j.rotation.y=JR;j.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;const m=o.material;if(m.name==='glass'){o.castShadow=false;m.opacity=.22;m.depthWrite=false}if(m.name==='paint'){m.color.setRGB(.70,.36,.035);m.roughness=.34}});scene.add(j)},
   update(t,time,ptr){const q=pos(t),k=U.fit;cam.position.set(q[0]+ptr.x*.25,q[1]+ptr.y*.12+(calm?0:Math.sin(time*.4)*.012),q[2]+(k<1?(1/k-1)*3.2*ss(22,24,t):0));cam.lookAt(lerp(q[3],J.x+.2,(1-k)*1.2*ss(22,24,t)),q[4],q[5]);dome.position.copy(cam.position)}}}
