import * as T from '../vendor/three.min.js';
import {shader,ss,clamp,lerp,calm} from './util.js';
import space,{GLOBE_R} from './space.js';
import ship from './ship.js';
import glass from './glass.js';
import field from './field.js';
// 한 단위 = 화면 한 장만큼의 스크롤. [문장이 뜨는 때, 사라지는 때]. 스크롤은 어느 문장인지만 정하고, 뜨고 지는 것은 시간이 끝까지 마친다(스크롤을 멈춰도 글이 나오다 말지 않게)
const END=24.2,LINES=[[-1,1.5],[1.5,3.1],[3.1,4.7],[4.7,6.2],[7.2,8.8],[8.8,10.7],[12.3,13.6],[14.3,16],[16,17.8],[17.8,19.6],[20.8,22.3],[23,99]];
const $=document.querySelector.bind(document),canvas=$('#film'),ps=[...document.querySelectorAll('#lines p')];
let gl;try{gl=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false})}catch{}
if(gl)start();else document.documentElement.classList.remove('film');   // 그림을 그릴 수 없으면 글만 남는다
function start(){
  document.body.style.height=`${(END+1)*100}vh`;
  // 글자마다 따로 떠오르게 나누되, 낭독기에는 온전한 문장을 준다
  ps.forEach((p,k)=>{const full=p.innerText.replace(/\n/g,' ');let i=0;const v=document.createElement('span');v.ariaHidden='true';
    p.childNodes.forEach(n=>{if(n.nodeName==='BR'){v.append(document.createElement('br'));return}n.textContent.trim().split(' ').forEach((w,j)=>{if(j)v.append(' ');const s=document.createElement('span');s.className='w';for(const c of w){const e=document.createElement('span');e.className='c';e.textContent=c;e.style.setProperty('--i',i++);s.append(e)}v.append(s)})});
    const s=document.createElement('span');s.className='sr';s.textContent=full;p.replaceChildren(s,v);p.style.setProperty('--n',i);if(k>9)p.classList.add('sky')});
  const lite=matchMedia('(pointer:coarse)').matches,U={time:{value:0},px:{value:1},res:{value:new T.Vector2()},fit:1,lite};
  gl.toneMapping=T.NoToneMapping;gl.outputColorSpace=T.LinearSRGBColorSpace;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.autoClear=true;gl.setClearColor(0,1);
  const rt=(s)=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:s,depthBuffer:s>0}),A=rt(4),B=rt(4),C=rt(0);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad);
  const QV='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',q0={depthTest:false,depthWrite:false};
  // 둥근 것 속으로 들어가면 다음 세계가 보인다
  const mix=shader(QV,`varying vec2 u;uniform sampler2D a,b;uniform vec2 c;uniform float r,k,as,on,mist,uTime;uniform vec3 rimC;void main(){vec3 o=texture2D(a,u).rgb;if(on>.5){vec2 d=(u-c)*vec2(as,1.);float l=length(d),n=l/max(r,1e-4);
    float m=smoothstep(1.,.80,n)*k;float z=min(1.,r/.62);vec2 q=.5+(u-c)/mix(z,1.,.18)*(1.-.22*(1.-z)*(1.-n*n));q=mix(q,u,smoothstep(.6,1.4,r));vec3 w=texture2D(b,clamp(q,.002,.998)).rgb;
    o=mix(o*(1.-m*.25),w,m)+rimC*k*exp(-pow((n-.93)*9.,2.))*.10*smoothstep(1.6,.5,r);}
    if(mist>.001){vec2 p=(u-.5)*vec2(as,1.);float f=fbm(vec3(p*(2.4-mist)+vec2(0.,uTime*.10),uTime*.08));o=mix(o,vec3(.86,.91,.97)*(.82+.3*f),clamp(mist*1.9-1.+f*1.15*step(.001,mist),0.,1.)*smoothstep(0.,.25,mist));}
    gl_FragColor=vec4(o,1.);}`,{a:{value:A.texture},b:{value:B.texture},c:{value:new T.Vector2(.5,.5)},r:{value:0},k:{value:0},as:{value:1},on:{value:0},mist:{value:0},uTime:U.time,rimC:{value:new T.Color()}},q0);
  const film=shader(QV,`varying vec2 u;uniform sampler2D a;uniform float uTime,nat,as,fade,gr,bar,cap;
   vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   void main(){vec2 d=u-.5;float r=dot(d,d);vec2 ab=d*r*.0075*(1.-nat*.7);vec3 c=vec3(texture2D(a,u+ab).r,texture2D(a,u).g,texture2D(a,u-ab).b);
   vec3 n=c/(1.+max(c-.72,0.)*.55);c=mix(aces(c*1.05),clamp(n,0.,1.),nat);c*=1.-smoothstep(.16,.62,r)*mix(.62,.12,nat);c*=1.-.55*smoothstep(.36,.10,u.y)*cap;c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
   c+=(h31(vec3(gl_FragCoord.xy,fract(uTime)*91.))-.5)*gr*(1.-nat*.5);c*=step(bar,u.y)*step(u.y,1.-bar);gl_FragColor=vec4(c*fade,1.);}`,{a:{value:C.texture},uTime:U.time,nat:{value:0},as:{value:1},fade:{value:0},gr:{value:calm?0:.045},bar:{value:0},cap:{value:1}},q0);
  const bloom=new T.UnrealBloomPass(new T.Vector2(256,256),.6,.55,.62);bloom.renderToScreen=false;
  const draw=(m,t)=>{quad.material=m;gl.setRenderTarget(t);gl.render(qs,qc)};
  // 금속에 비칠 빛 상자와 하늘
  const pm=new T.PMREMGenerator(gl),room=new T.Scene();[[0x8a5cff,3,0,3,0,3,.2,6],[0xff3040,4,3,1,0,.2,1.5,5],[0xffb050,3,-3,1,1,.2,1.2,3],[0x4070ff,2,0,1,-4,4,1,.2]].forEach(([c,i,x,y,z,w,h,d])=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);room.add(m)});
  const envShip=pm.fromScene(room,.04).texture;
  const S=[space(U),null,null,null];let ready=false,hold=5.3;
  const G=new T.GLTFLoader(),load=n=>G.loadAsync(`models/${n}.glb`).then(g=>g.scene);
  const loadAll=Promise.all([load('ship'),load('astronaut'),load('swimmer'),load('jeep'),new T.TextureLoader().loadAsync('models/sky.webp')]).then(async([sh,astronaut,swimmer,jeep,sky])=>{
    sky.colorSpace=T.SRGBColorSpace;sky.generateMipmaps=false;sky.minFilter=T.LinearFilter;sky.wrapS=T.RepeatWrapping;
    const m={ship:sh,astronaut,swimmer,jeep};S[1]=ship(U,envShip);S[2]=glass(U,sky);
    const es=new T.Scene();es.add((await import('./glass.js')).skyDome(sky,U));const gnd=new T.Mesh(new T.CircleGeometry(300,32),new T.MeshBasicMaterial({color:0x35521c}));gnd.rotation.x=-Math.PI/2;gnd.position.y=-20;es.add(gnd);
    S[3]=field(U,sky,pm.fromScene(es,0,.1,500).texture);S.slice(1).forEach(s=>s.add(m));resize();
    for(const s of S.slice(1)){await gl.compileAsync(s.scene,s.cam)}   // 장면이 바뀔 때 멈칫하지 않게 미리 준비
    ready=true;hold=99}).catch(e=>{console.error('장면을 불러오지 못했습니다',e)});
  let W,H,q=1;function resize(){W=innerWidth;H=innerHeight;const as=W/H,d=Math.min(devicePixelRatio,1.6)*q,w=Math.round(W*d),h=Math.round(H*d);gl.setPixelRatio(1);gl.setSize(w,h,false);for(const t of[A,B,C])t.setSize(w,h);bloom.setSize(w,h);
    U.px.value=h*.5;U.res.value.set(w,h);U.fit=Math.min(1,as/1.45);mix.uniforms.as.value=film.uniforms.as.value=as;film.uniforms.bar.value=as>1.25?.062:0;for(const s of S)if(s){s.cam.aspect=as;s.cam.updateProjectionMatrix()}}
  addEventListener('resize',resize);addEventListener('visibilitychange',()=>{q=1;resize()});resize();
  const ptr={x:0,y:0},aim={x:0,y:0};if(!calm)addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){aim.x=e.clientX/W*2-1;aim.y=1-e.clientY/H*2}});
  const want=()=>clamp(scrollY/H,0,END);let t=want(),last=performance.now(),slow=0,n=0;const v=new T.Vector3();
  const iris=(cam,p,rad)=>{v.copy(p).project(cam);mix.uniforms.c.value.set(v.x*.5+.5,v.y*.5+.5);const d=v.copy(p).distanceTo(cam.position);return d<=rad*1.02?9:rad/Math.sqrt(d*d-rad*rad)*cam.projectionMatrix.elements[5]*.5};
  const say=LINES.map(()=>({x:0,o:0}));   // x 떠오른 만큼, o 짙기
  function frame(now){
    const raw=(now-last)/1000,dt=Math.min(.1,raw);last=now;U.time.value+=dt*(calm?.25:1);const time=U.time.value,g=Math.min(want(),hold),old=t;t=calm?g:lerp(t,g,1-Math.exp(-dt*4.2));if(Math.abs(t-g)<1e-4)t=g;const vel=(t-old)/Math.max(dt,.001);
    ptr.x+=(aim.x-ptr.x)*Math.min(1,dt*2.2);ptr.y+=(aim.y-ptr.y)*Math.min(1,dt*2.2);
    const du=Math.min(.4,raw);   // 느린 기기에서도 글은 제때 끝난다
    LINES.forEach(([a,b],i)=>{const p=ps[i],s=say[i],on=t>=a&&t<b&&time>.8&&(s.x>0||say.every(q=>!q.x));   // 앞 문장이 다 사라진 뒤에 뜬다
      if(!on&&!s.x)return;s.o=clamp(s.o+(on?du:-du)/.45);s.x=on?Math.min(1,s.x+du/(i?1.5:2.4)):s.o&&s.x;p.style.opacity=s.o;p.style.setProperty('--t',s.x)});
    $('#cue').classList.toggle('on',time>2.5&&t<.25);
    // 어느 장면을 그릴지
    let a=0,b=-1,r=0,k=0,mist=0;const m=mix.uniforms;
    if(t<7.35){a=0;if(ready&&t>5)b=1}else if(t<12.35){a=1;if(t>11.05)b=2}else if(t<20.35)a=2;else a=3;
    if(!S[a])a=0;
    S[a].update(t,time,ptr,vel);S[a].scene.updateMatrixWorld();S[a].cam.updateMatrixWorld();if(b>0){S[b].update(t,time,ptr,vel);
      if(a===0){r=iris(S[0].cam,S[0].globe(),GLOBE_R)*lerp(.96,1.25,ss(6.6,7.2,t));k=ss(5.0,6.1,t);m.rimC.value.set(0x7fe6ff)}
      else{r=iris(S[1].cam,S[1].head(new T.Vector3()),.135)*lerp(.25,1.5,ss(11.05,12.2,t));k=ss(11.05,11.6,t);m.rimC.value.set(0xff9a3a)}}
    mist=Math.max(ss(19.75,20.32,t)*(1-ss(20.4,20.95,t)),.62*ss(22.0,22.4,t)*(1-ss(22.45,22.95,t)));
    m.r.value=r;m.k.value=k;m.on.value=b>0?1:0;m.mist.value=mist;
    const full=b>0&&r>8;if(!full){gl.setRenderTarget(A);gl.render(S[a].scene,S[a].cam)}if(b>0){gl.setRenderTarget(B);gl.render(S[b].scene,S[b].cam)}
    draw(mix,C);const nat=ss(17.3,19.6,t);film.uniforms.nat.value=nat;film.uniforms.cap.value=1-ss(19.4,20,t);
    bloom.strength=t<7?.55:t<12?.38:t<19?.16:.05;bloom.threshold=lerp(.62,1.0,nat);bloom.render(gl,null,C,dt,false);
    film.uniforms.fade.value=ss(0,1.6,time);draw(film,null);
    // 느린 기기에서는 화소를 줄인다
    if(ready&&raw<.5){slow+=raw;if(++n===40){const ms=slow/n;if(ms>.026&&q>.5){q=Math.max(.5,q*.82);resize()}n=slow=0}}
    requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
}
