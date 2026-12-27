// 장면 3·4: 금빛 물속의 사람 → 샴페인 잔 → 검은 창틀 너머 흑백 도시 → 도시가 띠마다 뒤집히며 푸른 하늘
import * as T from '../vendor/three.min.js';
import {shader,dots,rng,ss,clamp,lerp,calm,waver,path,add,NOISE} from './util.js';
const Y=2.6;                          // 떠 있는 사람의 높이
const prof=[[0,-.75],[.10,-.72],[.30,-.55],[.62,-.10],[.95,.70],[1.22,1.8],[1.36,3.0],[1.36,4.3],[1.28,5.6],[1.17,6.9]];
const rad=y=>{for(let i=1;i<prof.length;i++)if(y<=prof[i][1]){const a=prof[i-1],b=prof[i];return lerp(a[0],b[0],(y-a[1])/(b[1]-a[1]))}return 1.17};
const TOP=5.55;
export function skyDome(tex,U){return new T.Mesh(new T.SphereGeometry(400,48,32),shader(`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  `varying vec3 d;uniform sampler2D m;uniform float uTime;void main(){vec3 n=normalize(d);float az=atan(n.x,-n.z)/6.2831853+.620+uTime*.00035,el=degrees(asin(n.y));vec3 c=texture2D(m,vec2(fract(az),clamp((el+4.)/94.,.003,.997))).rgb;c=max(mix(vec3(dot(c,vec3(.2,.7,.1))),c,1.38),0.)*1.22;gl_FragColor=vec4(c,1.);}`,
  {m:{value:tex},uTime:U.time},{side:T.BackSide,depthWrite:false}))}
export default function glass(U,sky){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.02,900),R=rng(23),out={value:0},lift={value:0},tiny={value:1};
  const dome=skyDome(sky,U);dome.renderOrder=-10;scene.add(dome);
  // ── 술. 화면을 뚫고 지나는 시선이 가운데 평면과 만나는 자리로 무늬를 정해서, 안에서 밖으로 나와도 끊기지 않는다
  const lp=prof.filter(p=>p[1]<TOP).map(p=>new T.Vector2(Math.max(0,p[0]-.035),p[1]+.03));lp.push(new T.Vector2(rad(TOP)-.035,TOP),new T.Vector2(0,TOP));
  const water=new T.Mesh(new T.LatheGeometry(new T.SplineCurve(lp.slice(0,-1)).getPoints(60).concat(lp.at(-1)),96),shader(`varying vec3 w,n;void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  `varying vec3 w,n;uniform float uTime,uOut,uS;uniform vec3 uF;
  float ca(vec2 p,float t){float s=0.;for(int i=0;i<3;i++){float f=float(i);vec2 q=p*(1.+f*.7)+vec2(t*.3,-t*.2)*(1.+f*.3);float n=ns(vec3(q+ns(vec3(q*1.3,t*.4+f))*1.4,t*.35+f*3.));s+=pow(1.-abs(n*2.-1.),9.);}return s;}
  void main(){vec3 d=normalize(w-cameraPosition);vec3 q3=cameraPosition+d*(dot(${`vec3(0.,${Y.toFixed(1)},0.)`}-cameraPosition,uF)/max(dot(d,uF),.05));vec2 q=(q3.xy-vec2(0.,${Y.toFixed(1)}))/uS;float t=uTime;
   // 가까이: 검붉은 물, 오른쪽 아래에서 올라오는 노란 빛
   vec2 g=q-vec2(.20,-.40);float fl=.93+.07*sin(t*1.3)+.04*sin(t*3.1);float r=length(g*vec2(1.25,.85));
   float gl=exp(-r*r*13.)*fl,wide=exp(-r*r*4.4);float an=atan(g.x,g.y+.22);float ray=.6+.8*fbm(vec3(an*4.5,t*.16,r*.5));
   vec3 c=vec3(.020,.0022,.0010)+vec3(.30,.022,.004)*wide*ray+vec3(.62,.25,.012)*pow(wide,2.2)*ray*.8+vec3(1.25,.80,.10)*gl*ray*1.0;
   float cz=ca(q*vec2(7.,13.),t);float zone=smoothstep(.10,-.34,q.y+.12*sin(q.x*5.))*wide;c+=vec3(2.0,1.15,.20)*cz*zone*.42*(.25+wide);
   // 멀리: 샴페인
   vec3 V=-d,N=normalize(n);float f=1.-abs(dot(N,V)),h=clamp((w.y+.75)/6.3,0.,1.);
   vec3 ch=mix(vec3(.80,.36,.022),vec3(.92,.52,.075),h);ch*=.50+.42*pow(1.-f,1.4)+.35*smoothstep(.55,.95,f);ch+=vec3(.9,.50,.07)*exp(-pow(length((q3.xy-vec2(.25,.6))*vec2(1.1,.55)),2.)*1.1)*.55*fl;ch*=.86+.3*fbm(vec3(q3.xy*1.1,t*.12));
   ch+=vec3(1.,.72,.3)*ca(q3.xy*1.6,t*.7)*.05;ch*=1.-.55*smoothstep(.82,1.,f);
   vec3 col=mix(c,ch,uOut);if(w.y>${(TOP-.02).toFixed(2)})col=mix(col,vec3(1.05,.70,.24),uOut*.8);gl_FragColor=vec4(col,1.);}`,{uTime:U.time,uOut:out,uS:tiny,uF:{value:new T.Vector3()}},{side:T.DoubleSide,transparent:true,depthWrite:false}));
  water.renderOrder=1;water.frustumCulled=false;scene.add(water);
  // ── 사람
  const who=new T.Group();who.position.set(-.05,Y+.03,0);who.scale.setScalar(.40);scene.add(who);
  const key=new T.PointLight(0xffc040,.35,3,2);key.position.set(.22,Y-.42,.10);scene.add(key);const rim=new T.PointLight(0xff5a18,.05,2,2);rim.position.set(-.3,Y+.45,-.35);scene.add(rim);
  let bones=null;const rest={},pw={};const X=new T.Vector3(1,0,0),Zx=new T.Vector3(0,0,1),Yx=new T.Vector3(0,1,0),dq=new T.Quaternion(),e=new T.Euler();
  const turn=(n,x,y=0,z=0)=>{const b=bones[n];dq.setFromEuler(e.set(x,y,z));b.quaternion.copy(pw[n]).invert().multiply(dq).multiply(pw[n]).multiply(rest[n])};
  // ── 거품
  const bub=(n,s0,s1,near)=>dots(n,()=>{const a=R()*6.283,y=R();return{p:[Math.cos(a)*Math.sqrt(R()),y,Math.sin(a)*Math.sqrt(R())],s:[lerp(s0,s1,Math.pow(R(),4)),R(),.35+R()*.65],k:[1,.78,.36]}},U.time,U.px,
   near?`p=vec3(p.x*.75,mod(p.y*1.2+uTime*(.018+S.y*.03),1.2)-.6+${Y.toFixed(1)},p.z*.42);p.x+=sin(uTime*(.7+S.y)+S.y*50.)*.012;a*=.9;`
   :`float y=mod(p.y*6.2+uTime*(.16+S.y*.22),6.2)-.7;float rr=y<.7?(y+.75)*.62:(y<1.8?mix(.92,1.2,(y-.7)/1.1):1.24);float st=floor(S.y*26.);if(fract(S.y*13.)<.6){p.x=sin(st*2.4)*.75*fract(st*.37);p.z=cos(st*2.4)*.75*fract(st*.37);}p=vec3(p.x*rr+sin(uTime*1.3+y*2.+S.y*40.)*.02,y,p.z*rr);a*=uOut*.9;`,
   {max:near?.030:.012,decl:'uniform float uOut;',uniforms:{uOut:out},tw:.25,frag:`varying vec4 vK;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);float a=smoothstep(1.,.86,d)*(smoothstep(.45,.92,d)*.75+.10)+smoothstep(.34,.0,length(p-vec2(-.35,-.4)))*1.1+smoothstep(.42,.0,length(p-vec2(.4,.5)))*.4;gl_FragColor=vec4(vK.rgb*vK.a*a,1.);}`});
  const b1=bub(230,.0022,.016,true),b2=bub(900,.022,.075,false);b1.renderOrder=3;b2.renderOrder=3;scene.add(b1,b2);
  // 물속에 떠도는 작은 금빛 조각
  const motes=dots(500,()=>({p:[(R()-.5)*1.7,Y+(R()-.5)*1.1,(R()-.5)*1.2],s:[.003+R()*.004,R(),.2+R()*.9],k:[1,.72,.25]}),U.time,U.px,`p.x+=sin(uTime*.3+S.y*40.)*.03;p.y+=sin(uTime*.23+S.y*70.)*.03;a*=smoothstep(.6,-.35,p.y-${Y.toFixed(1)}-p.x*.3)*(1.-uOut);`,{max:.006,decl:'uniform float uOut;',uniforms:{uOut:out}});motes.renderOrder=3;scene.add(motes);
  // 표면의 거품 띠
  const foam=dots(520,()=>{const a=R()*6.283,k=R()<.75?1-R()*R()*.16:Math.sqrt(R()),r=rad(TOP)-.05;return{p:[Math.cos(a)*r*k,TOP+R()*.035,Math.sin(a)*r*k],s:[.03+R()*.05,R(),.3+R()*.5],k:[1,.86,.55]}},U.time,U.px,'a*=uOut;',{max:.01,decl:'uniform float uOut;',uniforms:{uOut:out},tw:.5});foam.renderOrder=3;scene.add(foam);
  // ── 유리
  const curve=new T.SplineCurve([[0,-3.0],[1.18,-3.0],[1.20,-2.96],[.75,-2.90],[.22,-2.80],[.085,-2.55],[.07,-2.0],[.07,-1.35],[.10,-1.0],[.22,-.78],...prof.slice(2)].map(p=>new T.Vector2(...p))).getPoints(170);
  const gm=(side)=>shader(`varying vec3 n,v,w;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-q.xyz;w=position;gl_Position=projectionMatrix*q;}`,
   `varying vec3 n,v,w;uniform float uOut;void main(){vec3 N=normalize(n),V=normalize(v);float f=1.-abs(dot(N,V));float a=atan(w.x,w.z);float far=smoothstep(2.5,11.,length(v));
    float hl=smoothstep(.10,.0,abs(a+.62))*.55+smoothstep(.035,.0,abs(a+.36))*.35+smoothstep(.05,.0,abs(a-.82))*.40;hl*=smoothstep(-.4,.9,w.y)*smoothstep(6.95,6.1,w.y);
    float e=(pow(f,3.2)*.62+smoothstep(6.80,6.9,w.y)*.35+hl*.55)*mix(.25,1.,far)+smoothstep(-.9,-1.1,w.y)*pow(f,1.4)*.35;e+=smoothstep(-2.7,-2.95,w.y)*.10;vec3 c=mix(vec3(.92,.95,1.),vec3(1.,.80,.42),smoothstep(-3.,-1.,w.y)*smoothstep(${TOP},2.,w.y)*.6);gl_FragColor=vec4(c*e*uOut,1.);}`,{uOut:out},{...add,side});
  const cup=new T.Mesh(new T.LatheGeometry(curve,128),gm(T.DoubleSide));cup.renderOrder=4;scene.add(cup);
  // ── 창틀: 거의 검은 실루엣
  const fr=new T.MeshBasicMaterial({color:0x010101}),fr2=new T.MeshBasicMaterial({color:0x050505}),bar=(x0,x1,y0,y1,z=-4,d=.5,m=fr)=>{const b=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,d),m);b.position.set((x0+x1)/2,(y0+y1)/2,z);scene.add(b)};
  const a=5.0,b=6.3,c=14.2,d=15.2;bar(-60,60,12.2,60);bar(-60,60,-40,-3.02,-1,9);for(const s of[-1,1]){const h=(x0,x1,...r)=>s>0?bar(x0,x1,...r):bar(-x1,-x0,...r);
    h(a,b,-4,13);h(c,d,-4,13);h(b,60,-4,-.2);h(b,60,3.05,3.22);h(b,60,1.55,1.68);for(let x=b;x<30;x+=1.32)h(x,x+.13,-.3,3.1);
    for(let i=0;i<5;i++){h(b+1.0+i*2.64,b+2.6+i*2.64,2.30,2.42);h(b+1.0+i*2.64,b+1.12+i*2.64,1.6,2.4);h(b+2.5+i*2.64,b+2.62+i*2.64,1.6,2.4)}
    h(23.5,25,-4,13);h(a-.05,a,-4,13,-3.8,.5,fr2);h(b,b+.05,-.2,13,-3.8,.5,fr2);}
  // 창턱에 고인 금빛
  const pool=new T.Mesh(new T.PlaneGeometry(9,5),shader(`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`varying vec2 u;uniform float uTime,uOut;void main(){vec2 q=(u*2.-1.)*vec2(1.7,1.);float r=length(q-vec2(.25,.0));float n=0.;for(int i=0;i<2;i++){vec3 p=vec3(q*(3.+float(i)*2.),uTime*.2+float(i)*4.);n+=pow(1.-abs(ns(p+ns(p*1.4))*2.-1.),7.);}gl_FragColor=vec4(vec3(1.,.62,.16)*(exp(-r*r*7.)*.30+n*exp(-r*r*5.)*.42)*uOut,1.);}`,{uTime:U.time,uOut:out},add));pool.rotation.x=-Math.PI/2;pool.position.set(.2,-3.0,.7);pool.renderOrder=2;scene.add(pool);
  // ── 도시
  const city=new T.ShaderMaterial({uniforms:{uTime:U.time,uFade:lift},vertexShader:`attribute float seed;varying vec3 p,n,wn;varying float s,z;void main(){p=position;n=normal;wn=normalize(mat3(modelMatrix)*normal);s=seed;vec4 w=modelMatrix*vec4(position,1.);z=-w.z;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:NOISE+`varying vec3 p,n,wn;varying float s,z;uniform float uTime;void main(){vec3 N=normalize(n);
    float L=N.x<-.5?.80:N.x>.5?.045:N.y>.5?.62:N.z>.5?.21:.1;L*=.82+.36*fract(s*7.3);float g=L;
    if(abs(N.y)<.5){float u=abs(N.x)>.5?p.z:p.x;float k=fract(s*3.7);vec2 cell=k<.33?vec2(.40,.66):k<.66?vec2(.86,.52):vec2(.32,1.7);vec2 q=vec2(u,p.y)/cell+s*9.;vec2 f=fract(q),i=floor(q);vec2 aa=fwidth(q)*.8+.001;
     vec2 m=smoothstep(.16-aa,.16+aa,f)*smoothstep(.84+aa,.84-aa,f);float wi=m.x*m.y;wi*=1.-smoothstep(.5,1.1,max(aa.x,aa.y));float r=h31(vec3(i,s*50.));
     float glass=L*mix(.10,.55,r)+step(.93,r)*.75*(.8+.2*sin(uTime*.8+r*60.));g=mix(L,glass,wi);g*=.80+.34*fbm(vec3(p.x*.4,p.y*.12,s*9.));g*=smoothstep(-36.,6.,p.y)*.75+.35;}
    else g*=.7+.5*fbm(p*.6);
    g=mix(g,.50,smoothstep(40.,125.,z)*.50);gl_FragColor=vec4(vec3(g*g*.62+g*.05),1.);}`});
  const geo=[],box=(list,w,h,d,x,y,z,s)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y+h/2,z);g.setAttribute('seed',new T.BufferAttribute(new Float32Array(24).fill(s),1));list.push(g)};
  const tower=(l,x,z,w,top,base=-46)=>{const s=R(),d=lerp(3,6,R()),k=R();if(k<.35){const m=lerp(base,top,.72);box(l,w,m-base,d,x,base,z,s);box(l,w*.72,(top-m)*.65,d*.72,x,m,z,s);box(l,w*.42,(top-m)*.35,d*.42,x,m+(top-m)*.65,z,s);box(l,.14,4.5,.14,x,top,z,s)}
    else{box(l,w,top-base,d,x,base,z,s);if(k<.6)for(let i=0;i<3;i++)box(l,w*.18,.7+R(),d*.2,x+(R()-.5)*w*.6,top,z+(R()-.5)*d*.4,s);else{box(l,w*1.03,.35,d*1.03,x,top,z,s);box(l,w*.35,1.6,d*.35,x+w*.1,top+.35,z,s);if(k>.85)box(l,.1,3,.1,x+w*.1,top+1.9,z,s)}}};
  // 뒤쪽 도시: 깊이마다 한 겹씩, 화면을 보는 축(z)을 중심으로 돈다. 축(PY)이 지붕보다 한참 높아서 거꾸로 선 모습은 화면 위로 벗어난다
  const PX=2,PY=68,layers=[[4,3.4,5.4,-10,8,5],[-1,3,5,-4,14,6],[-6,2.4,3.8,4,19,5]].map(([z,w0,w1,h0,h1,hill],k)=>{const l=[];for(let i=0;i<19;i++){if(k===2&&R()>.75)continue;const c=1-Math.abs(i-9)/9;tower(l,(i-9)*7+(R()-.5)*2.6-PX,z,lerp(w0,w1,R()),lerp(h0,h1,R())+c*hill-PY,-57-PY)}
    const m=new T.Mesh(T.mergeGeometries(l),city);m.position.set(PX,PY,-70);m.frustumCulled=false;scene.add(m);return m});
  // 잿빛 하늘: 도시와 함께 돌아 나가고, 떠난 자리부터 푸르게 열린다
  const open={value:0},gray=new T.Mesh(new T.PlaneGeometry(320,360),shader(`varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`varying vec3 w;uniform float uTime,uA;void main(){vec2 p=w.xy;float n=fbm(vec3(p*vec2(.045,.09)+vec2(uTime*.012,0.),2.));float m=fbm(vec3(p*.16+n*3.,5.));float g=.34+.42*smoothstep(-20.,36.,-p.y-${(PY-5).toFixed(1)})+.40*(smoothstep(.32,.72,n*.7+m*.35)-.45);
    float a=atan(p.x,-p.y),e=mix(1.05,-2.6,uA)-a+(fbm(vec3(p*.07,uTime*.05+8.))-.5)*.55*smoothstep(0.,.08,uA);float k=uA<=0.?1.:smoothstep(-.10,.10,e);gl_FragColor=vec4(vec3(clamp(g,.05,.95)*.46),k);}`,{uTime:U.time,uA:open},{transparent:true,depthWrite:false}));gray.position.set(PX,PY,-86);gray.renderOrder=0;scene.add(gray);
  // 앞쪽 낮은 지붕들은 뒤집히지 않고 남는다
  {const l=[];for(let i=0;i<30;i++)tower(l,(i-15)*4.1+R()*1.4,-30-R()*9,lerp(3.4,5,R()),lerp(-9.5,-3.2,R()));for(let i=0;i<9;i++){const x=(i-4)*9+R()*4,y=-3.4-R()*2;box(l,1.6,1.7,1.6,x,y,-27,R());box(l,.12,1.6,.12,x-.6,y-1.6,-27,.2);box(l,.12,1.6,.12,x+.6,y-1.6,-27,.2)}const near=new T.Mesh(T.mergeGeometries(l),city);near.userData.near=1;scene.add(near)}
  const move=path([[15.3,.2,3.0,19,.1,2.85],[16.3,1.7,3.6,14.6,1.3,3.7],[17.4,2.9,4.1,11,2.6,4.8],[18.35,3.2,5.2,5.4,2.6,6.6],[18.8,2.0,5.9,-1.5,1.4,8],[19.2,1.0,6.8,-10,.8,9.5],[20.6,0,15,-66,0,27]]);
  const F=new T.Vector3();
  return{scene,cam,add(g){const s=g.swimmer;s.traverse(o=>{if(o.isBone)rest[o.name]=o.quaternion.clone();if(o.isMesh){o.frustumCulled=false;o.renderOrder=2;const n=o.material.name;o.material=new T.MeshStandardMaterial({color:n==='skin'?0x2a1006:0x0c0403,roughness:.75,transparent:true,emissive:0x140200,emissiveIntensity:.35})}});
     bones={};s.updateMatrixWorld(true);const inv=new T.Quaternion();s.getWorldQuaternion(inv).invert();s.traverse(o=>{if(o.isBone){bones[o.name]=o;pw[o.name]=o.parent.getWorldQuaternion(new T.Quaternion()).premultiply(inv)}});
     const holder=new T.Group();holder.add(s);s.position.y=-1.0;const M=new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,-1,0));holder.quaternion.setFromRotationMatrix(M);who.add(holder)},
   update(t,time,ptr){
    const z=ss(13.35,15.4,t),w=calm?0:time;out.value=ss(13.7,14.7,t);
    if(t<15.3){const d=Math.exp(lerp(Math.log(.98-.10*ss(11.5,13.3,t)),Math.log(19),z))/lerp(1,U.fit,z);cam.position.set(lerp(.02,.2,z)+ptr.x*.03*(1+z*8),lerp(Y-.03,3.0,z)+ptr.y*.02*(1+z*8),d);cam.lookAt(lerp(.02,.1,z),lerp(Y-.05,2.85,z),0)}
    else{const q=move(t),k=1-ss(16,18,t);cam.position.set(q[0]+ptr.x*.27,q[1]+ptr.y*.18,q[2]*lerp(1,1/U.fit,k));cam.lookAt(q[0]*.0+q[3]+ptr.x*.1,q[4],Math.min(0,q[2]-14))}
    const fv=lerp(lerp(40,64,clamp((1-U.fit)*1.5)),40,z);if(cam.fov!==fv){cam.fov=fv;cam.updateProjectionMatrix()}   // 세로 화면에서는 물속을 넓게 본다
    cam.getWorldDirection(F);water.material.uniforms.uF.value.copy(F);dome.position.copy(cam.position);dome.rotation.x=-.36*(1-ss(19.4,20.35,t));
    const sm=tiny.value=Math.exp(Math.log(.010)*Math.min(1,z/.72)),fl=waver(time*.6,1);who.visible=z<.72;who.scale.setScalar(.40*sm);key.intensity=(.10+.05*fl)*sm*sm;key.position.set(.22*sm,Y-.42*sm,.10*sm);rim.intensity=.05*sm*sm;rim.position.set(-.3*sm,Y+.45*sm,-.35*sm);
    if(bones){const s=(f,p,a)=>Math.sin(w*f+p)*a;who.rotation.set(.60+s(.33,0,.09),-.30+s(.21,1,.12),.13+s(.27,2,.07)-(1-U.fit)*1.35*(1-ss(13.4,14.6,t)));who.position.y=Y+(.05+s(.4,0,.012))*sm;who.position.x=(-.05+s(.23,1,.016))*sm+(1-U.fit)*.17*(1-ss(13.4,14.6,t));
      turn('spine',.12+s(.5,0,.05));turn('chest',.08+s(.5,.5,.05));turn('neck',.24+s(.4,1,.06));turn('head',.22+s(.4,1.4,.08));
      turn('upperArmL',-1.05+s(.55,0,.14),0,-.45);turn('upperArmR',-1.32+s(.5,1.2,.14),0,.45);turn('foreArmL',-.55+s(.6,.6,.16));turn('foreArmR',-.28+s(.55,2,.16));turn('handL',.25+s(.7,1,.2));turn('handR',.3+s(.7,2,.2));
      turn('thighL',-.70+s(.6,0,.16),0,.10);turn('thighR',-.16+s(.6,3.1,.16),0,-.10);turn('shinL',1.0+s(.6,.8,.18));turn('shinR',.55+s(.6,3.9,.18));turn('footL',.6);turn('footR',.7)}
    const f=clamp((t-16.2)/2.3),up=ss(18.7,19.9,t),ease=k=>{k=clamp(k);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};open.value=ease((f-.06)/.88);gray.visible=open.value<1;
    layers.forEach((m,i)=>{m.rotation.z=-Math.PI*.75*ease((f-i*.07)/.86);m.position.y=PY+up*(58+i*10);m.visible=t>13.2&&t<20.05});
   }}}
