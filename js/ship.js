// 장면 2: 우주선 의자에 앉아 몸을 숙이고 쉬는 사람. 헬멧 안 보랏빛, 절정에서 여러 빛깔
import * as T from '../vendor/three.min.js';
import {shader,dots,rng,ss,clamp,lerp,calm,waver,path,add} from './util.js';
// 숙인 뒤의 머리 자리와 각도: blender/astronaut.py 가 찍는 HEAD, PITCH 와 같아야 한다
const HEAD=new T.Vector3(0,1.151,.327),PITCH=17*Math.PI/180,HIP=new T.Vector3(0,.50,0),X1=new T.Vector3(1,0,0);
const at=(x,y,z,v=new T.Vector3())=>v.set(x,y,z).applyAxisAngle(X1,PITCH).add(HEAD);   // 머리 기준 좌표 → 장면 좌표
export default function ship(U,env){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.02,60),R=rng(5);scene.environment=env;scene.environmentIntensity=.055;scene.fog=new T.FogExp2(0x1a0408,.16);
  const man=new T.Group();scene.add(man);
  const skins=[],dark=(m,k)=>{m.color.multiplyScalar(k);skins.push([m,m.color.clone()])};const hi={value:0},pulse={value:0};
  const L=(c,i,x,y,z,d=9,p=scene)=>{const l=new T.PointLight(c,i,d,2);l.position.set(x,y,z);p.add(l);return l};
  const red=L(0xff1428,9,1.5,1.9,.5),amber=L(0xffa63a,3,-1.35,1.05,.75),back=L(0x3a6bff,5,-.3,2.35,-1.3),deep=L(0xff2030,10,.6,2,-5),head=L(0x9a3cff,.32,...at(.045,.035,.165),1.6,man),fill=L(0xffb09a,1.1,.55,1.15,1.75,3.2),chest=L(0xa050ff,.25,0,.86,.72,1.4,man);
  const v0=new T.Vector3(),vio=new T.Color(),tmp=new T.Color();
  // 헬멧 유리: 안에서 번지는 빛
  const visor=shader(`varying vec3 n,v,p;void main(){p=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}`,
  `varying vec3 n,v,p;uniform float uTime,uHi;void main(){vec3 N=normalize(n),V=normalize(v);float f=pow(1.-abs(dot(N,V)),2.2);vec3 q=p*9.;float t=uTime*.16;
   float a=fbm(q+vec3(t,-t*1.4,t)),b=fbm(q*1.7+a*2.6+vec3(-t*1.2,t,0.));
   vec3 violet=mix(vec3(.30,.05,1.),vec3(1.,.16,.85),smoothstep(.3,.7,b));vec3 spec=hue(b*1.9+p.x*2.6+p.y*1.6-uTime*.09);spec=mix(spec,vec3(dot(spec,vec3(.33))),.12);
   vec3 c=mix(violet,spec*1.15,uHi*.92);float band=pow(1.-abs(fract(b*4.+t)-.5)*2.,5.);
   float sw=smoothstep(.36,.66,a);float I=(.012+.30*f+mix(.10,.13,uHi)*sw)*(1.+uHi*.9)+uHi*(sw*.20+band*.42*(.35+f));
   vec3 r=reflect(-V,N);float gl=smoothstep(.965,.995,dot(r,normalize(vec3(.75,.35,.6))))*.5+smoothstep(.98,.998,dot(r,normalize(vec3(-.7,.5,.5))))*.6;
   gl_FragColor=vec4(c*I+vec3(1.,.4,.45)*gl*.6,1.);}`,{uTime:U.time,uHi:hi},{...add,side:T.DoubleSide});
  const led=new T.MeshBasicMaterial({color:0xffffff}),strip=new T.MeshBasicMaterial();
  const screens=shader(`varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  `varying vec2 u;varying vec3 w;uniform float uTime,uP;void main(){float id=floor(u.x)+floor(w.z*1.7)*3.+step(0.,w.x)*5.;vec2 q=vec2(fract(u.x),u.y);float t=uTime*(.55+uP);
   vec3 c=mix(hue(fract(id*.137+uTime*.021+.62)),vec3(1.),.10),e=vec3(0);float k=mod(id,4.);
   if(k<1.){for(int i=0;i<3;i++){float f=float(i);float y=.5+.26*sin(q.x*(7.+f*4.)+t*(2.+f)+id)*sin(q.x*3.14)*(.35+.65*ns(vec3(t*1.6,f,id)));e+=c*.013/(abs(q.y-y)+.008)*(1.-f*.25);}}
   else if(k<2.){float b=floor(q.x*14.);float h=.12+.8*ns(vec3(b*.8,t*1.3,id));e=c*step(q.y,h)*step(.2,fract(q.x*14.))*step(.25,fract(q.y*26.))*(.35+q.y);}
   else if(k<3.){vec2 p=(q-.5)*vec2(1.,1.3);float r=length(p),a=atan(p.y,p.x);e=c*(.010/(abs(r-.40)+.006)+.006/(abs(r-.26)+.006)+.5*smoothstep(.42,.40,r)*pow(fract(a/6.2832-t*.12),6.)+smoothstep(.02,.0,length(p-.24*vec2(cos(id+t*.1),sin(id*2.)))));}
   else{vec2 g=vec2(floor(q.x*22.),floor(q.y*30.+floor(t*3.)));e=c*step(.42,h31(vec3(g,id)))*step(g.x,20.*h31(vec3(g.y,id,1.)))*step(.35,fract(q.y*30.+fract(floor(t*3.))))*.8;}
   vec2 m=smoothstep(0.,.03,q)*smoothstep(0.,.03,1.-q);e+=c*.05;gl_FragColor=vec4(e*m.x*m.y*(.62+uP*.7)*exp(-max(0.,-w.z-1.)*.12),1.);}`,{uTime:U.time,uP:pulse});
  // 붉은 연기
  const fogs=[];for(let i=0;i<9;i++){const m=new T.Mesh(new T.PlaneGeometry(3.4,2.6),shader(`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`varying vec2 u;uniform float uTime,s;uniform vec3 uC;void main(){vec2 q=u*2.-1.;float m=smoothstep(1.,.1,length(q));float f=fbm(vec3(u*2.6+s*7.,uTime*.10+s));gl_FragColor=vec4(uC*m*m*smoothstep(.32,.85,f)*.55,1.);}`,{uTime:U.time,s:{value:i},uC:{value:new T.Color()}},add));
   m.position.set(lerp(-.4,1.5,R()),lerp(1,2.2,R()),-.5-i*.42);fogs.push(m);scene.add(m)}
  scene.add(dots(420,()=>({p:[(R()-.5)*3.2,R()*2.6,1.4-R()*5],s:[.004+Math.pow(R(),5)*.016,R(),.25+R()*.8],k:R()<.25?[1,.35,.3]:[.9,.92,1]}),U.time,U.px,`p.x+=sin(uTime*.21+S.y*30.)*.10;p.y=mod(p.y+uTime*.018*(.4+S.y),2.6);p.z=1.4-mod(1.4-p.z-uTime*.05*(.4+S.y),5.);`,{max:.025}));
  const stars=dots(500,()=>({p:[(R()-.5)*16,(R()-.5)*16+1.4,-20-R()*8],s:[.05+R()*.08,R(),.5+R()]}),U.time,U.px,'',{max:.02});scene.add(stars);
  const near=d=>[...at(0,0,d),...HEAD];
  const pos=path([[6,.30,1.05,3.55,0,.70,.2],[7.3,1.30,.98,2.95,.08,.60,.2],[8.7,1.25,1.0,2.50,.08,.71,.25],[9.6,.55,.95,1.75,.01,1.0,.3],[10.3,...near(1.0)],[11,...near(.74)],[12.3,...near(.24)]]);
  return{scene,cam,add(g){const s=g.ship,a=g.astronaut;s.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;if(n==='screen')o.material=screens;else if(n==='strip')o.material=strip;else o.material.envMapIntensity=1});scene.add(s);
     a.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;if(n==='visor'){o.material=visor;o.renderOrder=5}else if(n==='led')o.material=led;else if(n==='neckskin'||n==='face'||n==='capcloth'){o.material=new T.MeshLambertMaterial({color:o.material.color,vertexColors:n==='face'});dark(o.material,n==='capcloth'?.4:.05)}   // 반짝임 없이 윤곽만 보이는 얼굴
       else if(n==='suit')o.material.color.multiplyScalar(.75);});man.add(a);scene.add(a.getObjectByName('chair'))},
   update(t,time,ptr,vel){
    const h=hi.value=ss(9.5,10.7,t),w=waver;pulse.value+=(clamp(Math.abs(vel)*.5,0,1.2)-pulse.value)*.06;const p=pulse.value;
    const sp=x=>tmp.setHSL(((time*.045+x)%1+1)%1,.95,.55);
    vio.set(0x8e34ff).lerp(sp(.75),h*.8);head.color.copy(vio).lerp(tmp.set(0xffd9c8),.42*(1-h));head.intensity=(.028+.018*w(time,1)+p*.015)*(1-h*.25);chest.color.copy(vio);chest.intensity=(.045+.03*w(time,2))*(1+h*1.6);
    led.color.copy(vio).lerp(tmp.set(0xffffff),.35).multiplyScalar(.95+.45*w(time*.8,3)-h*.55);strip.color.set(0xff5a4a).lerp(tmp.set(0xb48aff),.5+.4*Math.sin(calm?1:time*.4)).multiplyScalar(.22+.30*w(time*.7,4)+p*.25);
    red.color.set(0xff1428).lerp(sp(.0),h*.55);red.intensity=2.0+1.9*w(time,5)+p*2.5;amber.color.set(0xffa63a).lerp(sp(.4),h*.55);amber.intensity=.55+.6*w(time*.8,6)+p*.8;back.color.setHSL(.62+.12*Math.sin(calm?0:time*.33),.9,.6);back.intensity=1.5+1.4*w(time*.6,7);deep.intensity=4+4*w(time*.5,8);
    fill.intensity=1.1*(1-h);skins.forEach(([m,c])=>m.color.copy(c).multiplyScalar(1-h*.9));   // 절정에서는 얼굴이 어둠에 잠기고 빛깔만 남는다
    fogs.forEach((m,i)=>{const c=m.material.uniforms.uC.value;c.set(i%3===1?0x5a18c0:0xd0101c).multiplyScalar(.20+.22*w(time*.5,i))});
    // 숨 쉬듯 아주 조금만 움직인다
    man.rotation.x=calm?0:Math.sin(time*.9)*.0045;man.position.copy(HIP).sub(v0.copy(HIP).applyAxisAngle(X1,man.rotation.x));
    const q=pos(t),z=1-ss(11,12,t);cam.position.set(q[0]+ptr.x*.07*z,q[1]+ptr.y*.04*z,q[2]/U.fit**.8);cam.lookAt(q[3],q[4],q[5]);cam.rotateZ((-.025+(calm?0:Math.sin(time*.27)*.008))*z)},
   head(v){return at(0,0,.05,v).applyMatrix4(man.matrixWorld)}}}
