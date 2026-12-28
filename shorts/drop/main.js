// «Путь капли», версия 2: водохранилище, водовод, турбина, генератор, трансформатор, ЛЭП, розетка.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {captions} from '../captions.js';
import {V,cl,lerp,io,ss,fbm,ridge,std,textures,terrainMat,forest,heightMesh,rocks,sky,lakeWater,dropMat,Post} from '../fx.js';
const W=1080,H=1920,TAU=6.28318,UP=V(0,1,0);
const rnd=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)},out=k=>1-Math.pow(1-cl(k),4);
const mesh=(g,m,p,par,sh=true)=>{const x=new THREE.Mesh(g,m);if(p)x.position.copy(p);x.castShadow=x.receiveShadow=sh;par&&par.add(x);return x};
function box(w,h,d,m,p,par){const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,n=g.attributes.normal,q=g.attributes.position;for(let i=0;i<u.count;i++){const X=Math.abs(n.getX(i))>.5,Y=Math.abs(n.getY(i))>.5;u.setXY(i,(X?q.getZ(i):q.getX(i))*.25,(Y?q.getZ(i):q.getY(i))*.25)}return mesh(g,m,p,par)}
const cyl=(r1,r2,h,m,p,par,s=32)=>mesh(new THREE.CylinderGeometry(r1,r2,h,s),m,p,par);
const rod=(a,b,r,m,par)=>{const d=b.clone().sub(a),x=mesh(new THREE.CylinderGeometry(r,r,d.length(),7),m,a.clone().lerp(b,.5),par);x.quaternion.setFromUnitVectors(UP,d.normalize());return x};
const M4=new THREE.Matrix4(),Q0=new THREE.Quaternion();
const inst=(g,m,n,par,sh=false)=>{const x=new THREE.InstancedMesh(g,m,n);x.frustumCulled=false;x.castShadow=sh;x.receiveShadow=sh;x.userData.dyn=1;par.add(x);return x};
const put=(im,i,p,s,q)=>{M4.compose(p,q||Q0,typeof s==='number'?V(s,s,s):s);im.setMatrixAt(i,M4)};
const glowM=(c,k)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k)});
const dyn=x=>{x.traverse(o=>o.userData.dyn=1);return x};
// слияние статичной геометрии по материалам: меньше вызовов отрисовки
function bake(g){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),by=new Map(),rm=[];g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.userData.dyn||o.material.transparent||o.material.isShaderMaterial)return;const k=o.material.uuid+o.castShadow+o.receiveShadow;if(!by.has(k))by.set(k,{m:o.material,s:o.castShadow,r:o.receiveShadow,g:[]});let e=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const a of Object.keys(e.attributes))if(!['position','normal','uv'].includes(a))e.deleteAttribute(a);if(!e.attributes.uv)e.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(e.attributes.position.count*2),2));e.applyMatrix4(inv.clone().multiply(o.matrixWorld));by.get(k).g.push(e);rm.push(o)});
  rm.forEach(o=>o.removeFromParent());for(const v of by.values()){const x=mesh(mergeGeometries(v.g),v.m,null,g);x.castShadow=v.s;x.receiveShadow=v.r;x.userData.dyn=1}}
let R,scene,cam,post,out2,T,K,hero,gold,trail=[],bits,sparkL,sun,hemi,roomEnv,sc=[],curI=-1;
const pmrem=o=>{const p=new THREE.PMREMGenerator(R),s=new THREE.Scene();s.add(sky({...o,disk:0}));return p.fromScene(s,0,1,1000).texture};
const newScene=(o={})=>{const g=new THREE.Group();g.visible=false;scene.add(g);return Object.assign({g,cfg:{}},o)};

// ================= 1. Водохранилище
const FALL=[1.0,2.0],SUN1=V(-.42,.36,-1).normalize(),SK1={top:'#1f55a0',hor:'#b9cbd6',sunC:'#ffc07a',sunI:1.1,cloud:'#fff1df',cloudDark:'#5d6f8a',sun:SUN1,cov:.46};
const lakeH=(x,z)=>{const hw=7.6+3*(fbm(z*.09+9,x>0?3.1:7.7,3)-.5)+Math.max(0,z-2)*.25,d=Math.abs(x)-hw,b=Math.max(0,-d);let h=-Math.min(4,b*.9);if(d>0)h=ss(0,3,d)*1.1+Math.pow(d,1.12)*.95*(.35+1.0*ridge(x*.028+5,z*.028+5,5,0,4))+2.2*(fbm(x*.25,z*.25,4,0,8)-.4)*ss(0,5,d);
  const far=ss(-55,-120,z);h=lerp(h,(12+58*Math.pow(ridge(x*.013+2,z*.013+1,6,0,14),1.6))*(.45+.55*ss(0,55,Math.abs(x+14))),far);if(z<-17&&z>-60)h=Math.min(h,lerp(h,h-6,ss(-17,-24,z)*ss(20,7,Math.abs(x))));return h};
function spots(f,n,X,Z,{ok=()=>true,near,h0=1.3,h1=2.5,max=22,min=.55}={}){const r=[];for(let i=0;r.length<n&&i<n*14;i++){const x=lerp(...X,rnd(i*3.1)),z=lerp(...Z,rnd(i*5.7+1)),y=f(x,z);if(y<min||y>max||!ok(x,z))continue;const sl=Math.hypot(f(x+.6,z)-y,f(x,z+.6)-y)/.6;if(sl>2.6||fbm(x*.09+3,z*.09,3,0,5)<.33)continue;r.push([x,y,z,lerp(h0,h1,rnd(i*7.3))*(1-.35*ss(max*.5,max,y)),near(x,z)])}return r}
function railing(g,pts,m,h=.42){for(let i=0;i<pts.length;i++){const a=pts[i];rod(a,a.clone().add(V(0,h,0)),.022,m,g);if(i)for(const k of[.5,1])rod(pts[i-1].clone().add(V(0,h*k,0)),a.clone().add(V(0,h*k,0)),.018,m,g)}}
function buildLake(){const s=newScene({cfg:{bg:'#aebfca',fog:.0062,sun:3.4,sunC:'#ffd9a6',so:SUN1,hemi:.3,envI:.85,sh:34,shStatic:1,light:()=>cam.position.clone().addScaledVector(SUN1,200),skyRays:1,rays:.34,rayC:'#ffcf96',ex:.95,aoR:.8,bloom:.14,grade:1.15}}),g=s.g;
  s.env=pmrem(SK1);s.sky=sky(SK1);g.add(s.sky);
  const tm=terrainMat({snow:30,rockTint:'#c9c2b8',grass:'#4a5e28'});heightMesh(lakeH,-95,95,-150,40,330,330,tm,g);
  forest(g,[...spots(lakeH,3000,[-30,30],[-34,14],{near:()=>true,max:34,h0:1.5,h1:3}),...spots(lakeH,9000,[-75,75],[-105,16],{near:()=>false,max:34,h0:1.8,h1:3.4,ok:(x,z)=>!(Math.abs(x)<30&&z>-34&&z<14)})]);
  const rk=[];for(let i=0;rk.length<170&&i<9000;i++){const x=lerp(-30,30,rnd(i+.3)),z=lerp(-19,14,rnd(i*2.3)),y=lakeH(x,z);if(y>-.5&&y<.7)rk.push([x,y,z,.18+rnd(i*4.1)**3*1.5])}rocks(g,rk,tm);
  s.w=lakeWater(120,80,{sun:SUN1,sunC:'#ffca8a',color:'#0a3b40',dist:2.6,size:4});s.w.position.set(0,0,22);g.add(s.w);
  // плотина
  const con=std({},'concrete',1),dk=std({color:'#5b6068'},'concrete',1),st=std({color:'#7b858c',metalness:.8},'steel',1),lamp=glowM('#ffc070',9),red=glowM('#ff2a1a',9);
  const N=24,pt=(i,r=21.5)=>{const a=lerp(-.48,.48,i/N);return V(Math.sin(a)*(r+2.5),0,-34+Math.cos(a)*r)};
  for(let i=0;i<N;i++){const a=pt(i),b=pt(i+1),m=a.clone().lerp(b,.5),ry=-Math.atan2(b.z-a.z,b.x-a.x),w=a.distanceTo(b)+.06,c=(h,y,d,mm,dz)=>{const x=box(w,h,d,mm,V(m.x+Math.sin(ry)*dz,y,m.z+Math.cos(ry)*dz),g);x.rotation.y=ry};c(14,-5.2,1.9,con,0);c(.16,1.9,2.5,dk,0);c(.12,2.02,.14,con,1.15);c(.35,1.55,.12,con,1.02)}
  const rl=[];for(let i=0;i<=N*3;i++)rl.push(pt(i/3,22.65).setY(2.05));railing(g,rl,st,.36);
  for(let i=2;i<N;i+=3){const p=pt(i,20.8).setY(2);rod(p,p.clone().add(V(0,1.35,0)),.035,st,g);rod(p.clone().add(V(0,1.35,0)),p.clone().add(V(0,1.42,.5)),.028,st,g);mesh(new THREE.SphereGeometry(.075,10,8),lamp,p.clone().add(V(0,1.36,.5)),g,false)}
  for(const i of[5,12,19]){const p=pt(i,22.8),t=new THREE.Group();t.position.copy(p);t.rotation.y=lerp(-.48,.48,i/N);g.add(t);
    for(const x of[-1,1])box(.42,8.4,1.9,con,V(x*.95,-.9,.2),t);box(2.32,1.5,1.9,con,V(0,2.55,.2),t);box(2.6,.16,2.2,dk,V(0,3.36,.2),t);box(1.6,8,.3,std({color:'#14181a',roughness:.9}),V(0,-2.6,-.2),t);
    for(let k=0;k<9;k++)rod(V(-.7+k*.175,-3,.95),V(-.7+k*.175,1.75,.95),.028,st,t);for(const y of[.35,.95,1.55])box(1.5,.07,.08,st,V(0,y,.93),t);
    box(1.5,.9,1.3,std({color:'#b9b4a6'},'plaster',1),V(0,3.85,.1),t);box(1.75,.1,1.55,dk,V(0,4.35,.1),t);for(const x of[-.42,0,.42])box(.28,.42,.02,glowM('#ffb35c',2.6),V(x,3.88,.76),t).castShadow=false;
    rod(V(.6,4.4,-.3),V(.6,5.5,-.3),.02,st,t);mesh(new THREE.SphereGeometry(.07,10,8),red,V(.6,5.53,-.3),t,false)}
  s.beads=inst(new THREE.SphereGeometry(1,14,10),dropMat({sun:SUN1,sunC:'#ffd9a6'}),150,g);
  const cg=new THREE.PlaneGeometry(1,1,96,10);s.crown=mesh(cg,dropMat({sun:SUN1,sunC:'#ffd9a6',tint:'#d5f2ff'}),null,g,false);s.crown.material.side=THREE.DoubleSide;s.crown.frustumCulled=false;
  // туман над водой
  const ft=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const q=c.getContext('2d');for(let i=0;i<60;i++){const x=40+rnd(i)*176,y=44+rnd(i+70)*40,r=18+rnd(i+30)*26,gr=q.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.07)');gr.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=gr;q.fillRect(0,0,256,128)}return new THREE.CanvasTexture(c)})();s.ft=ft;
  s.mist=[];for(let i=0;i<16;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:ft,color:'#dfe6ea',transparent:true,opacity:.09,depthWrite:false,fog:false}));m.scale.set(16+rnd(i)*14,3+rnd(i+9)*2.5,1);m.userData.b=V((rnd(i+3)-.5)*46,1+rnd(i+5)*2.2,lerp(-22,-60,rnd(i+7)));m.userData.dyn=1;g.add(m);s.mist.push(m)}
  bake(g);s.cubeAt=V(0,3.2,2);return s}
const intake=V(0,.1,-9.1);
function pLake(t){const[a,b]=FALL;if(t<a)return V(0,7.6+Math.sin(t*5)*.04,0);if(t<b){const k=(t-a)/(b-a);return V(0,lerp(7.6,.1,k*k),0)}
  const k=io((t-b-.55)/(K.pipe-b-.75)),h=t-b;return V(0,.12+Math.max(0,1.5*h*(1-h/.55))*1.6*(h<.55),0).lerp(intake,k)}
function lake(s,t,p){const u=t-FALL[1],w=s.w.material.uniforms;w.time.value=t*.55;w.rip.value=u;s.sky.material.uniforms.t.value=t*3;
  for(let i=0;i<150;i++){const a=rnd(i)*TAU,q=rnd(i+40),v=.5+rnd(i+20)*2.6,h=2.2+q*5,y=h*u-6.2*u*u,sz=.02+rnd(i+60)**2.5*.11;put(s.beads,i,V(Math.cos(a)*(v*u+.12),y,Math.sin(a)*(v*u+.12)),u>0&&y>-.15?V(sz,sz*(1+.5*Math.abs(h-12.4*u)*.15),sz):0)}s.beads.instanceMatrix.needsUpdate=true;
  const c=s.crown,on=u>0&&u<.62;c.visible=on;if(on){const a=c.geometry.attributes.position,k=u/.62,R0=.25+1.15*Math.sqrt(k),hh=1.35*Math.sin(Math.PI*Math.min(1,k*.95+.05));for(let i=0;i<a.count;i++){const ix=i%97,iy=Math.floor(i/97)/10,an=ix/96*TAU,sp=.62+.38*Math.pow(Math.abs(Math.sin(an*8+Math.sin(an*3)*.7)),1.5),y=(1-iy)*hh*sp,r=R0*(1+.38*(1-iy)*(1-iy));a.setXYZ(i,Math.cos(an)*r,y-.03,Math.sin(an)*r)}a.needsUpdate=true;c.geometry.computeVertexNormals()}
  s.mist.forEach((m,i)=>m.position.copy(m.userData.b).add(V(Math.sin(t*.12+i)*2+t*.25,0,0)));
  const z=io(t/1.05),f=io((t-FALL[1]-.3)/(K.pipe-FALL[1]-.6));
  return[V(lerp(.4,.9,z),lerp(7.35,3.2,z),lerp(2.1,11.5,z)).lerp(V(.5,1.25,p.z+4.1),f),V(0,lerp(7.75,3.5,z),0).lerp(V(0,.95,p.z-3),f),lerp(50,62,z)-f*8]}

// ================= 2. Водовод
let pc;function buildPipe(){const s=newScene({cfg:{bg:'#04141a',fog:.052,fogC:'#0a2c36',sun:0,hemi:.12,envI:.1,light:()=>pc.getPointAt(Math.min(1,s.k+.16)),rays:.9,rayTh:1.0,rayC:'#bfefff',ex:1.15,bloom:.2,sh:0,ao:.6,sat:1.05}}),g=s.g;s.env=roomEnv;
  pc=new THREE.CatmullRomCurve3([[0,0,6],[0,0,-6],[0,-1,-18],[2,-9,-30],[3,-22,-42],[-1,-36,-54],[-3,-46,-68],[0,-50,-84],[0,-50,-104]].map(q=>V(...q)));
  const pm=std({side:THREE.BackSide,metalness:.55},'pipe',[34,3]);mesh(new THREE.TubeGeometry(pc,420,1.95,56),pm,null,g,false);
  const st=std({metalness:.8,color:'#8b9ba3'},'steel',[8,1]),fl=[],lm=glowM('#c4f1ff',7);const place=(o,k)=>{const p=pc.getPointAt(k),d=pc.getTangentAt(k);o.position.copy(p);o.quaternion.setFromUnitVectors(V(0,0,1),d);return o};
  s.lamps=[];for(let i=1;i<44;i++){const k=i/44,a=new THREE.Group();g.add(place(a,k));mesh(new THREE.TorusGeometry(1.9,.075,10,56),st,null,a,false);for(let b=0;b<28;b++){const an=b/28*TAU;const q=mesh(new THREE.CylinderGeometry(.035,.035,.07,6).rotateX(1.5708),st,V(Math.cos(an)*1.84,Math.sin(an)*1.84,.09),a,false)}
    if(i%4===2){for(const x of[-1,1]){const an=1.5708+x*.62,q=mesh(new THREE.BoxGeometry(.34,.07,.1),lm,V(Math.cos(an)*1.8,Math.sin(an)*1.8,.3),a,false);q.rotation.z=an-1.5708}s.lamps.push(k)}}
  s.pl=[0,1,2,3].map(()=>{const l=new THREE.PointLight('#a9e6ff',0,20,1.6);g.add(l);return l});
  s.flow=mesh(new THREE.TubeGeometry(pc,420,1.86,48),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,uniforms:{n:{value:textures().noise},t:{value:0},fc:{value:new THREE.Color('#0a2c36')}},vertexShader:'varying vec2 u;varying float z;varying vec3 w,nn;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;nn=normal;vec4 m=viewMatrix*vec4(w,1.);z=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader:'varying vec2 u;varying float z;varying vec3 w,nn;uniform sampler2D n;uniform float t;uniform vec3 fc;void main(){float a=texture2D(n,vec2(u.x*9.-t*.95,u.y*2.)).b,b=texture2D(n,vec2(u.x*21.-t*2.1,u.y*4.+.3)).r;float f=smoothstep(.52,.86,a*.6+b*.55);float low=smoothstep(.55,-.65,normalize(nn).y);float d=exp(-z*.052);vec3 c=mix(vec3(.03,.16,.2),vec3(.75,.95,1.),f);gl_FragColor=vec4(mix(fc,c,d),(f*.6+.08)*(.10+.9*low)*smoothstep(.3,1.5,z));}'}),null,g,false);
  mesh(new THREE.CircleGeometry(1.95,40),glowM('#d7f7ff',6),null,place(new THREE.Group(),.995),false);const e=place(new THREE.Group(),.995);g.add(e);const ed=mesh(new THREE.CircleGeometry(1.9,40),glowM('#d7f7ff',5),null,e,false);ed.material.side=THREE.DoubleSide;
  s.st=inst(new THREE.SphereGeometry(1,8,6),dropMat({gain:1.6}),420,g);bake(g);s.cubeAt=pc.getPointAt(.33);s.k=.1;return s}
const kPipe=u=>{const k=cl(u/(K.turbine-K.pipe));return .07+.84*(k*.5+k*k*.5)};
function pPipe(t){const k=kPipe(t-K.pipe);return pc.getPointAt(k).add(V(Math.sin(t*3)*.2,-.3+Math.sin(t*4.3)*.12,0))}
function pipe(s,t,p){const u=t-K.pipe,k=kPipe(u);s.k=k;s.flow.material.uniforms.t.value=u*(1+k);
  for(let i=0;i<420;i++){const q=((rnd(i)*.42-k*.25-u*.05)%.42+.42)%.42-.03,x=cl(k+q,0,1),c=pc.getPointAt(x),d=pc.getTangentAt(x),a=rnd(i+300)*TAU,r=.55+Math.sqrt(rnd(i+600))*1.2,b=d.clone().cross(V(1,0,0)).normalize();c.x+=Math.cos(a)*r;c.addScaledVector(b,Math.sin(a)*r);const z=.012+rnd(i+90)**2*.035;put(s.st,i,c,V(z,z*(2+k*13),z),new THREE.Quaternion().setFromUnitVectors(UP,d))}s.st.instanceMatrix.needsUpdate=true;
  const L=s.lamps.filter(q=>q>k-.03).slice(0,4);s.pl.forEach((l,i)=>{const q=L[i];l.intensity=q?16:0;if(q)l.position.copy(pc.getPointAt(q)).add(V(0,1.1,0))});
  return[pc.getPointAt(Math.max(0,k-.03)).add(V(0,.3,0)),pc.getPointAt(Math.min(1,k+.05)),74+k*16]}

// ================= 3-4. Турбина, вал, генератор
const GY=10,HIT=.55,spin=u=>.5*u+(u>HIT?7*((u-HIT)-(1-Math.exp(-1.3*(u-HIT)))/1.3):0);
const flowMat=(o={})=>new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,uniforms:{n:{value:textures().noise},t:{value:0},rep:{value:new THREE.Vector2(...(o.rep||[7,.7]))}},vertexShader:'varying vec2 u;varying vec3 w,nn;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;nn=normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:'varying vec2 u;varying vec3 w,nn;uniform sampler2D n;uniform float t;uniform vec2 rep;void main(){vec2 q=u*rep;float a=texture2D(n,q-vec2(t*.9,0.)).b,b=texture2D(n,q*2.3-vec2(t*1.7,.3)).r;float f=smoothstep(.5,.85,a*.62+b*.5);vec3 v=normalize(cameraPosition-w);float fr=pow(1.-abs(dot(v,normalize(nn))),3.);vec3 c=mix(vec3(.02,.17,.22),vec3(.85,1.,1.05),f)+fr*vec3(.25,.4,.45);gl_FragColor=vec4(c,.86+.14*f);}'});
function hall(g,{r=15,y0=-3,h=36,c='#9aa0a2',lampC='#ffc88a',k=5,cool='#9fd8ff'}={}){const wl=std({side:THREE.BackSide,color:c},'concrete',[14,5]);mesh(new THREE.CylinderGeometry(r,r,h,64,1,true),wl,V(0,y0+h/2,0),g);const st=std({color:'#46525a',metalness:.3},'paint',1);
  for(let i=0;i<16;i++){const a=i/16*TAU+.1,x=box(.7,h,.7,st,V(Math.cos(a)*(r-.3),y0+h/2,Math.sin(a)*(r-.3)),g);x.rotation.y=-a;for(let y=y0+3.4;y<y0+h;y+=6){const l=mesh(new THREE.BoxGeometry(.1,1.5,.16),glowM(i%2?lampC:cool,k),V(Math.cos(a)*(r-.78),y,Math.sin(a)*(r-.78)),g,false);l.rotation.y=-a}}
  for(let y=y0+6;y<y0+h;y+=6)mesh(new THREE.TorusGeometry(r-.35,.22,8,64).rotateX(1.5708),st,V(0,y,0),g)}
function halfTube(curve,n,r,m,a0,a1){const v=[],uv=[],id=[],F=[];for(let i=0;i<=n;i++){const k=i/n,p=curve.getPointAt(k),d=curve.getTangentAt(k),sd=d.clone().cross(UP).normalize();for(let j=0;j<=m;j++){const a=lerp(a0,a1,j/m);const q=p.clone().addScaledVector(sd,Math.cos(a)*r).add(V(0,Math.sin(a)*r,0));v.push(q.x,q.y,q.z);uv.push(k*8,j/m*1.2);if(i<n&&j<m){const o=i*(m+1)+j;id.push(o,o+1,o+m+1,o+1,o+m+2,o+m+1)}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(id);g.computeVertexNormals();return g}
function buildMachine(){const s=newScene({cfg:{bg:'#0a1216',fog:.02,fogC:'#152228',sun:2.1,sunC:'#fff0d8',so:V(-.55,.95,.75),hemi:.18,envI:.42,sh:8,light:()=>V(-9,s.ly||8,-9),rays:.28,rayTh:3.2,rayC:'#ffd9a8',ex:1.12,bloom:.17,aoR:.6}}),g=s.g;s.env=roomEnv;hall(g);
  const steel=std({metalness:.92},'steel',[3,1]),dark=std({color:'#39444c',metalness:.6},'steel',1),bronze=std({color:'#e0a860',metalness:.95,side:THREE.DoubleSide},'steel',[2,1]),blue=std({color:'#2f6f8f',metalness:.25,side:THREE.DoubleSide},'paint',1),yel=std({color:'#e8a51c',metalness:.2},'paint',1),cop=o=>std({color:'#e07a45',metalness:.95,...o},'steel',1);
  const fl=mesh(new THREE.RingGeometry(4.6,15,64),std({},'floor',5),V(0,-1.6,0),g);fl.rotation.x=-1.5708;
  // площадка генератора: только сзади, чтобы не мешать камере
  const dk=mesh(new THREE.RingGeometry(4.3,15,64,1,.12,2.9),std({},'floor',5),V(0,GY-2.6,0),g);dk.rotation.x=-1.5708;dk.material.side=THREE.DoubleSide;const rp=[];for(let i=0;i<=36;i++){const a=-(.12+2.9*i/36);rp.push(V(Math.cos(a)*4.4,GY-2.6,Math.sin(a)*4.4))}railing(g,rp,yel,1.0);
  s.r=dyn(new THREE.Group());g.add(s.r);const r=s.r;
  cyl(2.05,2.05,.18,steel,V(0,.95,0),r,64);cyl(1.2,1.5,.3,steel,V(0,1.15,0),r,48);mesh(new THREE.LatheGeometry([[.95,.9],[.8,.2],[.45,-.7],[0,-1.25]].map(q=>new THREE.Vector2(...q)),40),bronze,null,r);mesh(new THREE.TorusGeometry(1.88,.1,12,64).rotateX(1.5708),steel,V(0,-.85,0),r);
  for(let i=0;i<24;i++)cyl(.055,.055,.1,dark,V(Math.cos(i/24*TAU)*1.75,1.08,Math.sin(i/24*TAU)*1.75),r,6);for(let i=0;i<10;i++)cyl(.06,.06,.12,dark,V(Math.cos(i/10*TAU)*.95,1.34,Math.sin(i/10*TAU)*.95),r,6);
  for(let b=0;b<13;b++){const n=16,v=[],uv=[],id=[];for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const q=i/n,h=j/n,rr=lerp(2.02,lerp(.9,.55,h),q)*lerp(1,.93,h),a=b/13*TAU+q*.75+h*.55+.16*Math.sin(h*3.14)*q;v.push(Math.cos(a)*rr,lerp(.9,-.85,h),Math.sin(a)*rr);uv.push(q,h);if(i<n&&j<n){const o=i*(n+1)+j;id.push(o,o+1,o+n+1,o+1,o+n+2,o+n+1)}}const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(v,3));e.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));e.setIndex(id);e.computeVertexNormals();mesh(e,bronze,null,r)}
  // спиральная камера: нижняя половина стальной трубы, внутри поток
  const cas=[];for(let i=0;i<=60;i++){const a=i/60*6.0+2.6;cas.push(V(Math.cos(a)*3.35,.05,Math.sin(a)*3.35))}cas.unshift(V(-13,.05,cas[0].z+2),V(-7,.05,cas[0].z+.9));const cc=s.cc=new THREE.CatmullRomCurve3(cas);
  mesh(halfTube(cc,240,.98,20,Math.PI,TAU),blue,null,g);mesh(halfTube(cc,240,.9,20,Math.PI,TAU),blue,null,g);
  for(const x of[-1,1]){const q=[];for(let i=0;i<=200;i++){const p=cc.getPointAt(i/200),d=cc.getTangentAt(i/200).cross(UP).normalize();q.push(p.addScaledVector(d,x*.94))}mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q),240,.075,8),steel,null,g)}
  for(let i=4;i<=26;i++){const k=i/27,p=cc.getPointAt(k),x=mesh(new THREE.TorusGeometry(1.02,.05,8,24,Math.PI),steel,p,g);x.lookAt(p.clone().add(cc.getTangentAt(k)));x.rotateZ(Math.PI)}
  s.fm=flowMat();mesh(halfTube(cc,240,.9,6,Math.PI*1.06,Math.PI*1.94),s.fm,null,g,false).scale.y=.25;
  for(let i=0;i<20;i++){const a=i/20*TAU,x=box(.42,1.5,.07,steel,V(Math.cos(a)*2.36,.1,Math.sin(a)*2.36),g);x.rotation.y=-a+.7}mesh(new THREE.TorusGeometry(2.36,.07,8,64).rotateX(1.5708),steel,V(0,-.7,0),g);
  s.wt=inst(new THREE.SphereGeometry(1,10,8),dropMat({gain:1.35,tint:'#e4f8ff'}),620,g);
  cyl(.34,.34,GY,steel,V(0,GY/2+.9,0),r);for(let i=0;i<3;i++)box(.1,GY-1.2,.05,yel,V(Math.sin(i*2.094)*.335,GY/2+.9,Math.cos(i*2.094)*.335),r).rotation.y=i*2.094;for(const y of[3.4,6.6])for(const d of[-.12,.12])cyl(.62,.62,.16,dark,V(0,y+d,0),r);for(const y of[3.4,6.6])for(let i=0;i<10;i++)cyl(.045,.045,.5,steel,V(Math.cos(i/10*TAU)*.5,y,Math.sin(i/10*TAU)*.5),r,6);
  // ротор
  cyl(1.32,1.32,1.9,dark,V(0,GY,0),r,48);cyl(.62,1.0,.55,steel,V(0,GY+1.2,0),r,40);cyl(1.36,1.36,.1,yel,V(0,GY+.98,0),r,48);const cr=cop();for(let i=0;i<12;i++){const a=i/12*TAU,q=new THREE.Group();q.position.set(Math.cos(a)*1.52,GY,Math.sin(a)*1.52);q.rotation.y=-a;r.add(q);box(.34,1.5,.34,dark,V(0,0,0),q);for(let k=0;k<7;k++)mesh(new THREE.TorusGeometry(.33,.028,6,4).rotateY(1.5708).rotateX(.785).scale(1,2.35,.9),cr,V(-.1+k*.035,0,0),q);box(.1,1.72,.5,std({color:i%2?'#c8202f':'#1f55c8',metalness:.35},'paint',1),V(.2,0,0),q)}
  // статор
  s.coils=[];const yoke=std({color:'#4d6a78',metalness:.4},'paint',1);for(let i=0;i<36;i++){const a=i/36*TAU+.087;if(Math.sin(a)>.42)continue;const q=new THREE.Group();q.position.set(Math.cos(a)*2.42,GY,Math.sin(a)*2.42);q.rotation.y=-a;g.add(q);box(.62,2.0,.41,yoke,V(.5,0,0),q);box(.42,2.0,.13,dark,V(.04,0,.17),q);const m=cop({emissive:'#ff9a2a',emissiveIntensity:0});for(const x of[-.04,.13])dyn(cyl(.075,.075,2.5,m,V(x,0,-.04),q,10));for(const y of[-1,1]){const e=dyn(mesh(new THREE.TorusGeometry(.21,.07,8,14,Math.PI),m,V(.05,y*1.24,.16),q));e.rotation.set(0,1.5708,y>0?0:Math.PI)}s.coils.push({m,a})}
  for(const y of[-1.06,1.06])for(const[rr,tt]of[[3.1,.1]]){const e=mesh(new THREE.TorusGeometry(rr,tt,10,72,4.0).rotateX(1.5708),steel,V(0,GY+y,0),g);e.rotation.y=-2.71}
  s.ring=[0,1,2].map(()=>dyn(mesh(new THREE.TorusGeometry(.5,.035,10,48).rotateX(1.5708),glowM('#ffb63d',7),null,g,false)));
  s.pl=new THREE.PointLight('#ffb84a',0,16,1.4);s.pl.position.set(0,GY+.2,2.6);g.add(s.pl);s.p2=new THREE.PointLight('#8fd6ff',40,22,1.5);g.add(s.p2);s.p3=new THREE.PointLight('#ffb878',55,24,1.5);g.add(s.p3);
  bake(g);s.cubeAt=V(3,2.5,7);return s}
function flow(cc,u){if(u<HIT)return cc.getPointAt(cl(.05+.6*(u/HIT)));const e=cc.getPointAt(.65),a0=Math.atan2(e.z,e.x),v=u-HIT,k=cl(v),a=a0+v*4.2,r=lerp(3.35,.95,out(k*1.1));return V(Math.cos(a)*r,lerp(.05,-1.1,k*k)-(v>1?(v-1)*7:0),Math.sin(a)*r)}
const birthAt=()=>K.birth-K.turbine+2.1;
function pMach(t){const u=t-K.turbine,b=birthAt();if(u<b)return flow(sc[2].cc,u*.9);const e=K.up-K.turbine-b,k=cl((u-b)/e),a=.6+k*k*(3-2*k)*9.2,r=2.1+.3*Math.sin(k*3);return V(Math.cos(a)*r,GY+.3+Math.sin(k*9)*.5,Math.sin(a)*r).lerp(V(4.2,GY+3.4,5),io((k-.72)/.28))}
function machine(s,t,p){const u=t-K.turbine,an=-spin(u),uR=K.rotor-K.turbine,uB=K.birth-K.turbine;s.r.rotation.y=an;s.fm.uniforms.t.value=u*1.5;
  for(let i=0;i<620;i++){const c=(u+rnd(i)*2.2)%2.2,q=flow(s.cc,c*.9),j=c<HIT?.95:.5;q.add(V((rnd(i+400)-.5)*j,(rnd(i+800)-.35)*j*.8,(rnd(i+1200)-.5)*j));put(s.wt,i,q,.018+rnd(i+90)**2.2*.075)}s.wt.instanceMatrix.needsUpdate=true;
  s.ring.forEach((r,i)=>{const k=(u-uR-.1-i*.28)/(uB-uR-.2);r.visible=k>0&&k<1;r.position.y=lerp(1.6,GY-1.2,io(k))});
  const on=cl((u-uB-1)/1);s.coils.forEach(c=>c.m.emissiveIntensity=on*(.12+2.2*Math.max(0,Math.sin(c.a*3+an*3))**3));s.pl.intensity=on*6;
  const f=io((u-uR+.15)/1.5),o=(u-1.5)*.1,sh=u>HIT*1.1?Math.exp(-(u-HIT*1.1)*6)*.13*Math.sin(u*70):0;
  const e=V(lerp(-2.4,1.3,f)+o*1.2,lerp(4.3,GY+3.4,f)+sh,lerp(9.6,10.4,f)),l=V(sh,lerp(.35,GY+.15,f),0),z=io((u-uB)/1.6);e.lerp(V(1.7,GY+2.3,8.2),z*.85);
  s.ly=l.y+7;s.p2.position.set(6,l.y+3,5);s.p3.position.set(-6,l.y+4,3);
  const x=io((u-(K.up-K.turbine)+.42)/.42);if(x>0){l.lerp(p,x);e.lerp(p.clone().add(V(0,.3,4)),x)}return[e,l,46]}

// ================= 5, 7. Трансформаторы
const cy=k=>lerp(4.7,1.3,k);
function trafo(nA,nB,o){const s=newScene({cfg:{bg:'#0a0e12',fog:.022,fogC:o.fog,sun:1.7,sunC:o.sunC,so:V(-.6,.9,.8),hemi:.15,envI:.4,sh:9,light:()=>V(o.lx,11,-9),rays:.3,rayTh:3.2,rayC:'#ffe2bd',ex:1.15,bloom:.17,aoR:.6,sh2:1}}),g=s.g;s.env=roomEnv;hall(g,{r:16,y0:0,h:26,c:o.wall,lampC:o.lamp,cool:o.cool,k:4.5});
  s.w=lakeWater(34,34,{sun:V(-.5,.6,-.6),sunC:'#000000',color:o.floor,dist:.35,size:2});s.w.material.uniforms.time.value=2;g.add(s.w);
  const lam=std({color:'#aeb9c2',metalness:.85},'steel',[1,3]),dark=std({color:'#3a434b',metalness:.6},'steel',1),yel=std({color:o.accent,metalness:.2},'paint',1),paper=std({color:'#b98a55',roughness:.7},'plaster',2),cop=std({color:'#e8824a',metalness:.96},'steel',[24,1]),por=std({color:'#6b2d18',roughness:.12,metalness:.1});
  for(const x of[-1.35,1.35]){for(let i=0;i<9;i++)box(.95-Math.abs(i-4)*.05,5.4,.1,lam,V(x,3.05,(i-4)*.105),g);cyl(.72,.72,3.9,paper,V(x,3,0),g,40)}for(const y of[.72,5.5])for(let i=0;i<9;i++)box(3.65,.92,.1,lam,V(0,y,(i-4)*.105),g);
  for(const y of[.55,5.65])for(const z of[-.6,.6])box(4.1,.36,.16,yel,V(0,y,z),g);for(const y of[.55,5.65])for(const x of[-1.7,-.6,.6,1.7])cyl(.07,.07,1.5,dark,V(x,y,0),g,8).rotation.x=1.5708;for(const x of[-1.6,1.6])box(.4,.32,2.6,dark,V(x,.16,0),g);
  const coil=(n,x)=>{const th=n>6?.095:.18,q=[];for(let i=0;i<=n*28;i++){const a=i/28*TAU;q.push(V(x+Math.cos(a)*.95,cy(i/(n*28)),Math.sin(a)*.95))}mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q),n*60,th,12),cop,null,g)};coil(nA,-1.35);coil(nB,1.35);
  for(const[x,n,sc2]of[[-1.35,nA>6?9:4,nA>6?1:.6],[1.35,nB>6?9:4,nB>6?1:.6]]){const pr=[[0,0],[.17,0]];for(let i=0;i<n;i++){const y=.12+i*.2;pr.push([.15,y],[.34,y+.05],[.33,y+.09],[.15,y+.14])}pr.push([.13,n*.2+.2],[0,n*.2+.2]);mesh(new THREE.LatheGeometry(pr.map(q=>new THREE.Vector2(...q)),32),por,V(x,5.95,0),g);cyl(.09,.09,.3,cop,V(x,6.2+n*.2,0),g,12);mesh(new THREE.SphereGeometry(.15,16,12),lam,V(x,6.38+n*.2,0),g)}
  s.pk=new THREE.PointLight(o.lamp,60,26,1.5);s.pk.position.set(5,7,5);g.add(s.pk);s.p2=new THREE.PointLight(o.cool,60,26,1.5);s.p2.position.set(-6,4,4);g.add(s.p2);bake(g);return s}
const tk=d=>[.3,d*.46,d*.56,d*.9];
function pTr(u,d){const[c1,c2,c3,c4]=tk(d),r=1.27,P=(x,n,k)=>{const a=k*n*TAU+1.571;return V(x+Math.cos(a)*r,cy(k)+.1,Math.sin(a)*r)};
  if(u<c1){const k=u/c1;return P(-1.35,3,0).add(V(-1.5*(1-k),6*(1-k*k),0))}if(u<c2)return P(-1.35,3,(u-c1)/(c2-c1));
  if(u<c3){const k=(u-c2)/(c3-c2),q=P(-1.35,3,1).lerp(P(1.35,3,1),k);q.z+=1.6*k*(1-k);return q}if(u<c4)return P(1.35,3,1-(u-c3)/(c4-c3));const w=(u-c4)/(d-c4);return P(1.35,3,0).add(V(w*1.5,w*w*5,w*2.5))}
function trRun(s,u,d,p){const c4=tk(d)[3],a=lerp(-.5,.42,io(u/d)),e=V(Math.sin(a)*12.6,3.9,Math.cos(a)*12.6),l=V(0,3.9,0),f=io((u-c4)/(d-c4)),g=1-io(u/.5);l.lerp(p,Math.max(f,g*.6));e.lerp(p.clone().add(V(0,.3,4.2)),f);return[e,l,44]}

// ================= 6. ЛЭП в вечерней долине
const SP=16,NP=8,wy=z=>{const k=((-z%SP)+SP)%SP/SP;return 7.05-2.08*4*k*(1-k)},SUN6=V(.25,.05,-1).normalize(),SK6={top:'#0b1838',hor:'#80788f',sunC:'#ff9a5c',sunI:.75,cloud:'#a9809a',cloudDark:'#1d2947',sun:SUN6,cov:.5,stars:1.2,disk:0};
const lineH=(x,z)=>{const rc=10.5+2.5*Math.sin(z*.045),d=Math.abs(x-rc)-4.6,L=ss(-9,-22,x),Rr=ss(rc+5,rc+16,x);let h=d<0?-2:ss(0,1.6,d)*.7+.25*(fbm(x*.3,z*.3,3,0,3)-.3);h+=(L*Math.pow(Math.max(0,-9-x),1.1)*.9+Rr*Math.pow(Math.max(0,x-rc-5),1.12)*.9)*(.35+ridge(x*.03+4,z*.03,5,0,6));return lerp(h,8+44*Math.pow(ridge(x*.014+7,z*.014+3,6,0,8),1.5)*(.35+.65*ss(4,40,Math.abs(x-8))),ss(-105,-160,z))};
function buildLine(){const s=newScene({cfg:{bg:'#2a2c44',fog:.0115,fogC:'#454a66',sun:.7,sunC:'#ff9a62',so:V(.3,.35,-1),hemi:.3,envI:.8,sh:0,light:()=>cam.position.clone().addScaledVector(SUN6,200),skyRays:1,rays:.25,rayC:'#ffb27a',ex:1.35,bloom:.2,grade:.7,aoR:.7,sh2:0}}),g=s.g;s.env=pmrem(SK6);s.sky=sky(SK6);g.add(s.sky);
  const tm=terrainMat({snow:24,grass:'#3c4a24'});heightMesh(lineH,-85,95,-190,16,300,330,tm,g);
  const ok=(x,z)=>x<-7.5||x>3.4;forest(g,[...spots(lineH,2300,[-24,28],[-66,8],{near:()=>true,ok,min:.3,h0:1.5,h1:3.2}),...spots(lineH,5200,[-75,85],[-150,10],{near:()=>false,min:.3,h0:1.6,h1:3.2,ok:(x,z)=>ok(x,z)&&!(x>-24&&x<28&&z>-66)})],{shadow:false});
  const rk=[];for(let i=0;rk.length<140&&i<9000;i++){const x=lerp(3,22,rnd(i+.3)),z=lerp(-80,6,rnd(i*2.3)),y=lineH(x,z);if(y>-.4&&y<.45)rk.push([x,y,z,0.12+rnd(i*4.1)**3*.55])}rocks(g,rk,tm);
  s.w=lakeWater(60,220,{sun:SUN6,sunC:'#ff8a4a',color:'#0b2230',dist:2.4,size:4});s.w.position.set(12,0,-85);g.add(s.w);
  const st=std({color:'#a8b2bd',metalness:.85},'steel',1),gl=std({color:'#8fd8c8',roughness:.08,metalness:.1}),red=glowM('#ff2a1a',10);
  for(let i=0;i<NP;i++){const z=-i*SP,q=new THREE.Group();q.position.z=z;g.add(q);const c=[[-1,-1],[1,-1],[1,1],[-1,1]],at=(e,h)=>{const k=lerp(1.25,.28,Math.min(1,h/8));return V(-2.6+e[0]*k,h,e[1]*k)};
    for(let j=0;j<4;j++){const a=c[j],b=c[(j+1)%4];rod(at(a,0),at(a,8),.06,st,q);rod(at(a,8),at(a,10.4),.05,st,q);let h=0;for(let n=0;n<8;n++){const h2=h+1.7-n*.12;rod(at(a,h),at(b,Math.min(h2,10.4)),.026,st,q);rod(at(b,h),at(a,Math.min(h2,10.4)),.026,st,q);rod(at(a,Math.min(h2,10.4)),at(b,Math.min(h2,10.4)),.022,st,q);h=h2;if(h>10.3)break}}
    for(const x of[0,-5.2])for(const w of[-.28,.28]){rod(V(-2.6,8.0,w),V(x,8.35,0),.045,st,q);rod(V(-2.6,9.3,w),V(x,8.35,0),.035,st,q);for(let n=1;n<5;n++){const k=n/5;rod(V(lerp(-2.6,x,k),lerp(8,8.35,k),w*(1-k)),V(lerp(-2.6,x,k),lerp(9.3,8.35,k),w*(1-k)),.02,st,q)}}
    for(const x of[0,-5.2]){rod(V(x,8.35,0),V(x,7.05,0),.025,st,q);for(let k=0;k<8;k++)cyl(.07,.15,.07,gl,V(x,8.15-k*.125,0),q,18)}mesh(new THREE.SphereGeometry(.09,10,8),red,V(-2.6,10.55,0),q,false);for(const e of c)box(.5,.6,.5,std({},'concrete',1),at(e,.05),q)}
  for(const[x,off]of[[0,0],[-5.2,0]]){const p=[];for(let z=14;z>=-(NP-1)*SP;z-=.5)p.push(V(x,wy(z),z));for(const o of[-.07,.07])mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>q.clone().add(V(o,0,0)))),620,.022,6),st,null,g,false)}
  const wl=std({color:'#6b5444'},'wood',.6),rf=std({color:'#2b2f36',roughness:.8});for(let i=0,n=0;n<26&&i<400;i++){const x=lerp(4.6,24,rnd(i+.11)),z=lerp(-14,-95,rnd(i*3.3)),y=lineH(x,z);if(y<.45||y>3.2)continue;n++;const q=new THREE.Group();q.position.set(x,y-.15,z);q.rotation.y=(rnd(i)-.5)*.9;g.add(q);box(1.5,1.0,1.2,wl,V(0,.5,0),q);for(const sd of[-1,1]){const e=box(1.75,.06,.95,rf,V(0,1.28,sd*.36),q);e.rotation.x=sd*.72}for(const wx of[-.45,.1,.5])box(.24,.32,.02,glowM('#ffae55',4.5),V(wx,.55,.615),q)}
  bake(g);return s}
function pLine(t){const d=K.down-K.line,k=(t-K.line)/d,z=5-(k*.7+k*k*.3)*66;return V(0,wy(z),z)}
function lineRun(s,t,p){const u=t-K.line,k=io(u/(K.down-K.line));s.w.material.uniforms.time.value=t*.4;s.sky.material.uniforms.t.value=t*3;const e=V(lerp(2.3,1.6,k),p.y+lerp(1.1,1.9,k),p.z+lerp(4.2,6,k)),l=V(1.1,p.y+.5,p.z-7);if(u<.3)l.lerp(p,1-io(u/.3));return[e,l,lerp(58,70,k)]}

// ================= 8. Розетка и лампа
let wire;const SK=V(-1.05,2.7,-1.2);
function buildRoom(){const s=newScene({cfg:{bg:'#05070c',fog:0,sun:.5,sunC:'#7fa4e0',so:V(-.7,.7,.8),hemi:.1,envI:.2,sh:9,light:()=>V(.65,5.1,.4),rays:0,rayTh:2.2,rayC:'#ffc070',ex:1.1,bloom:.18,aoR:.5}}),g=s.g;s.env=roomEnv;
  const wall=std({color:'#c9bda8'},'plaster',5);mesh(new THREE.PlaneGeometry(30,30),wall,V(0,13,-1.6),g);const wd=std({},'wood',[2.4,1.6]);mesh(new THREE.PlaneGeometry(30,3.2),std({},'wood',[7,.8]),V(0,-.0,-1.56),g);
  box(30,.3,7,std({},'wood',.8),V(0,-.15,1.8),g);box(30,.16,.12,wd,V(0,1.62,-1.5),g);
  const wh=std({color:'#f0eee6',roughness:.22}),bk=std({color:'#ece8dd',roughness:.3}),q=new THREE.Group();q.position.set(SK.x,SK.y,-1.58);g.add(q);
  const sh=new THREE.Shape(),w=.95,r=.2;sh.moveTo(-w+r,-w);sh.lineTo(w-r,-w);sh.quadraticCurveTo(w,-w,w,-w+r);sh.lineTo(w,w-r);sh.quadraticCurveTo(w,w,w-r,w);sh.lineTo(-w+r,w);sh.quadraticCurveTo(-w,w,-w,w-r);sh.lineTo(-w,-w+r);sh.quadraticCurveTo(-w,-w,-w+r,-w);const h=new THREE.Path();h.absarc(0,0,.66,0,TAU,true);sh.holes.push(h);
  mesh(new THREE.ExtrudeGeometry(sh,{depth:.24,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:6,curveSegments:48}),wh,null,q);mesh(new THREE.CylinderGeometry(.66,.62,.24,48,1,true).rotateX(1.5708),std({color:'#e2dfd6',roughness:.3,side:THREE.DoubleSide}),V(0,0,.14),q);mesh(new THREE.CircleGeometry(.66,48),std({color:'#dcd9d0',roughness:.35}),V(0,0,.04),q);
  for(const x of[-.25,.25])mesh(new THREE.CylinderGeometry(.085,.085,.03,24).rotateX(1.5708),std({color:'#050608',roughness:.9}),V(x,0,.05),q);for(const y of[-.6,.6])box(.14,.16,.14,std({color:'#c8a050',metalness:1},'steel',1),V(0,y,.12),q);
  s.plug=dyn(new THREE.Group());g.add(s.plug);mesh(new THREE.LatheGeometry([[0,-.1],[.58,-.1],[.6,-.06],[.6,.22],[.55,.3],[.36,.36],[.27,.62],[.2,.8],[.09,.84],[.0,.84]].map(e=>new THREE.Vector2(...e)),48).rotateX(1.5708),bk,null,s.plug);for(let i=0;i<5;i++)mesh(new THREE.TorusGeometry(.245-i*.012,.018,8,32),bk,V(0,0,.62+i*.045),s.plug);for(const x of[-.25,.25])mesh(new THREE.CapsuleGeometry(.06,.34,6,14).rotateX(1.5708),std({color:'#dfe2e6',metalness:1},'steel',1),V(x,0,-.28),s.plug);s.plug.traverse(o=>o.userData.dyn=1);
  wire=new THREE.CatmullRomCurve3([[SK.x,SK.y,-.33],[SK.x+.1,SK.y-.15,.3],[-.2,1.0,.8],[1.6,1.2,.5],[2.35,4.0,0],[2.1,7.4,0],[1.35,8.7,0],[.75,8.2,0],[.65,7.35,0]].map(e=>V(...e)));mesh(new THREE.TubeGeometry(wire,300,.055,12),std({color:'#8a2f1c',roughness:.75}),null,g);
  const L=new THREE.Group();L.position.set(.65,6.7,0);g.add(L);const br=std({color:'#d9a55a',metalness:1,side:THREE.DoubleSide},'steel',1);mesh(new THREE.LatheGeometry([[.6,-.38],[.63,-.34],[.63,.0],[.6,.03],[.6,.28],[.45,.52],[.16,.62],[.12,.7],[0,.7]].map(e=>new THREE.Vector2(...e)),56),br,null,L);
  const pts=[];for(let i=0;i<=40;i++){const a=i/40,y=-.35-a*2.55,e=a<.3?lerp(.5,1.06,io(a/.3)):Math.sqrt(Math.max(0,1-((a-.5)/.5)**2))*1.155;pts.push(new THREE.Vector2(e,y))}
  s.gl=dyn(mesh(new THREE.LatheGeometry(pts,64),new THREE.MeshPhysicalMaterial({color:'#ffdca8',emissive:'#ffb45a',emissiveIntensity:0,roughness:.03,metalness:0,transparent:true,opacity:.16,depthWrite:false,envMapIntensity:4,specularIntensity:1}),null,L,false));
  s.fm=new THREE.MeshBasicMaterial({color:'#3a2413'});for(let k=0;k<6;k++){const a=k/6*TAU,p=[];for(let i=0;i<=20;i++){const e=i/20;p.push(V(Math.cos(a+e*.5)*lerp(.18,.42,Math.sin(e*3.14)),-.75-e*1.35,Math.sin(a+e*.5)*lerp(.18,.42,Math.sin(e*3.14))))}mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),40,.022,6),s.fm,null,L,false)}cyl(.045,.07,1.1,std({color:'#cfd8dc',roughness:.1}),V(0,-.75,0),L,12);
  {const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d'),e=q.createRadialGradient(128,128,0,128,128,128);e.addColorStop(0,'rgba(255,255,255,1)');e.addColorStop(.35,'rgba(255,230,190,.4)');e.addColorStop(1,'rgba(255,200,120,0)');q.fillStyle=e;q.fillRect(0,0,256,256);s.gs=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),color:new THREE.Color('#ffb45a').multiplyScalar(1.6),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.gs.scale.setScalar(3.4);s.gs.position.set(0,-1.5,0);L.add(s.gs)}
  s.pl=new THREE.PointLight('#ffb765',0,40,1.35);s.pl.position.set(0,-1.45,.35);s.pl.castShadow=true;s.pl.shadow.mapSize.set(1024,1024);s.pl.shadow.bias=-.002;s.pl.shadow.normalBias=.04;s.pl.shadow.radius=4;s.pl.shadow.camera.near=1.3;L.add(s.pl);
  for(const[x,y,wd2,hh,c]of[[-2.55,.2,1.7,.4,'#7a2a22'],[-2.45,.56,1.5,.32,'#23495a'],[-2.6,.86,1.6,.28,'#b98a3c']]){const b=box(wd2,hh,1.2,std({color:c,roughness:.7},'plaster',3),V(x,y,1.3),g);b.rotation.y=(rnd(y)-.5)*.35;const pg=box(wd2*.97,hh*.76,1.17,std({color:'#e9dfc8',roughness:.9}),V(x+.04,y,1.33),g);pg.rotation.y=b.rotation.y}
  mesh(new THREE.LatheGeometry([[0,0],[.42,0],[.5,.06],[.52,.95],[.47,.95],[.45,.12],[0,.1]].map(e=>new THREE.Vector2(...e)),40),std({color:'#3f6f78',roughness:.25}),V(2.25,0,1.7),g);const hd=mesh(new THREE.TorusGeometry(.27,.06,10,24,Math.PI),std({color:'#3f6f78',roughness:.25}),V(2.72,.48,1.7),g);hd.rotation.z=-1.5708;
  bake(g);return s}
const plugT=()=>K.click,litT=()=>K.light;
function pRoom(t){const a=plugT();if(t<a)return SK.clone().add(V(0,0,-.2));return wire.getPointAt(io((t-a)/(litT()-a))*.999)}
function room(s,t,p){const on=t-litT(),lit=on>0?(on<.07?1:on<.13?.2:on<.2?1:on<.26?.4:cl(.4+(on-.26)*4)):0,pk=io((t-plugT()+.28)/.28);s.plug.position.set(SK.x+lerp(.5,0,pk),SK.y-lerp(.35,0,pk),lerp(1.3,-1.25,pk));
  s.gs.material.opacity=lit*.85;s.gl.material.emissiveIntensity=lit*2.6;s.gl.material.opacity=lerp(.16,.6,lit);s.pl.intensity=lit*19;s.fm.color.set(lit>0?'#ffb45a':'#3a2413').multiplyScalar(lit>0?1+lit*22:1);s.cfg.rays=lit*.35;s.cfg.envI=lerp(.32,.22,lit);s.cfg.sun=lerp(1.0,.2,lit);s.cfg.hemi=lerp(.35,.12,lit);
  const f=io((t-plugT()-.05)/(litT()-plugT()+.2));return[V(-.4,3.2,5.2).lerp(V(lerp(-1.4,.9,cl(on/2.6)),4.6,12.6),f),V(SK.x*.7,SK.y+.1,-1).lerp(V(.1,4.25,0),f),46]}

// ================= сборка
const HUD=[['Водохранилище','капля падает у плотины'],['Водовод','вода набирает скорость'],['Турбина','поток крутит лопасти'],['Генератор','магнит рождает ток'],['Трансформатор','повышает напряжение'],['ЛЭП','энергия летит в город'],['Розетка','щелчок, и свет есть']];
function hud(x,t,i){let n,s0,sub,val;const d=K.socket-K.down;if(i===2)n=t<K.rotor?2:3;else n=[0,1,2,4,5,6,6][i];s0=[1.25,K.pipe,K.turbine,K.rotor,K.up,K.line,K.down][n];[,sub]=HUD[n];let title=HUD[n][0];
  if(i===5){title='Рядом с домом';sub='напряжение снижают'}if(i===6){title='Розетка';sub=HUD[6][1];s0=K.socket}
  const fmt=v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'\u00a0');if(i===3){const u=t-K.up,D=K.line-K.up;val=fmt(lerp(15000,500000,io((u-D*.42)/(D*.3)))/(1))}if(i===4)val='500\u00a0000';if(i===5){const u=t-K.down;const k=io((u-d*.4)/(d*.32));val=fmt(Math.exp(lerp(Math.log(500000),Math.log(220),k)))}if(i===6)val='220';
  const a=cl((t-s0)*6)*cl((T.duration-t)*4),o=(1-out((t-s0)*3))*-40;x.save();x.globalAlpha=a;x.shadowColor='rgba(0,0,0,.65)';x.shadowBlur=18;x.shadowOffsetY=3;x.textBaseline='alphabetic';x.textAlign='left';const X=80;
  x.fillStyle='#fff';x.font='800 34px "Inter Display"';x.fillText(`${n+1}/7`,X,292);for(let j=0;j<7;j++){x.fillStyle=j<=n?'#ffc93c':'rgba(255,255,255,.85)';x.beginPath();x.roundRect(X+72+j*58,276,46,9,4);x.fill()}
  x.fillStyle='#fff';x.font='800 78px "Inter Display"';x.fillText(title,X+o,374);x.font='700 42px "Inter Display"';x.fillText(sub,X+o,430);if(val){x.fillStyle='#ffc93c';x.font='900 104px "Inter Display"';x.fillText(val,X,548);const w=x.measureText(val).width;x.fillStyle='#fff';x.font='800 50px "Inter Display"';x.fillText('В',X+w+16,548)}x.restore()}
const pos=(i,t)=>[pLake,pPipe,pMach,t=>pTr(t-K.up,K.line-K.up),pLine,t=>pTr(t-K.down,K.socket-K.down),pRoom][i](t);
const at=t=>t<K.pipe?0:t<K.turbine?1:t<K.up?2:t<K.line?3:t<K.down?4:t<K.socket?5:6,start=i=>[0,K.pipe,K.turbine,K.up,K.line,K.down,K.socket][i];
const build=[buildLake,buildPipe,buildMachine,()=>trafo(4,10,{fog:'#2a1a14',sunC:'#ffe2bd',wall:'#a08c7c',lamp:'#ffae62',cool:'#ffd9a8',floor:'#0d0a08',accent:'#c8341f',lx:-8}),buildLine,()=>trafo(10,4,{fog:'#0f2226',sunC:'#dff4ff',wall:'#7d9094',lamp:'#8fe6e0',cool:'#ffbf7a',floor:'#060c0e',accent:'#1f8a7c',lx:8}),buildRoom];
function heroShape(v){const a=hero.geometry.attributes.position,b=hero.base,s=cl(v/9)*.9;for(let i=0;i<a.count;i++){const y=b[i*3+1]/.27,q=y>0?1-s*.62*y:1;a.array[i*3]=b[i*3]*q;a.array[i*3+1]=y>0?b[i*3+1]*(1+s*1.5):b[i*3+1];a.array[i*3+2]=b[i*3+2]*q}a.needsUpdate=true;hero.geometry.computeVertexNormals()}
function setup(){R=new THREE.WebGLRenderer({preserveDrawingBuffer:true,powerPreference:'high-performance'});R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.toneMapping=THREE.NoToneMapping;out2=document.createElement('canvas');out2.width=W;out2.height=H;document.body.append(out2);post=new Post(R,W,H);
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(42,W/H,.08,700);cam.setViewOffset(W,H,0,60,W,H);roomEnv=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.02).texture;
  hemi=new THREE.HemisphereLight('#dfeaff','#6b5a45',1);sun=new THREE.DirectionalLight('#fff',1);sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;scene.add(hemi,sun,sun.target);
  hero=mesh(new THREE.SphereGeometry(.27,64,44),dropMat({sun:SUN1,sunC:'#ffd9a6'}),null,scene,false);hero.base=hero.geometry.attributes.position.array.slice();gold=mesh(new THREE.SphereGeometry(.13,24,16),glowM('#ffc45a',26),null,scene,false);
  const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d'),g=q.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,255,255,.5)');g.addColorStop(.35,'rgba(255,255,255,.12)');g.addColorStop(.65,'rgba(255,255,255,.025)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,128,128);const gt=new THREE.CanvasTexture(c);
  for(let i=0;i<34;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:new THREE.Color('#ff9f2e').multiplyScalar(1.7),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));scene.add(s);trail.push(s)}
  bits=inst(new THREE.SphereGeometry(1,6,5),glowM('#ffb24a',12),70,scene);sparkL=new THREE.PointLight('#ffae48',0,18,1.4);scene.add(sparkL)}
function render(t){const i=at(t);if(!sc[i])sc[i]=build[i]();const s=sc[i],s0=start(i);if(i!==curI)sc.forEach((x,j)=>x&&(x.g.visible=j===i));
  const p=pos(i,t),r=[lake,pipe,machine,(s,t,p)=>trRun(s,t-K.up,K.line-K.up,p),lineRun,(s,t,p)=>trRun(s,t-K.down,K.socket-K.down,p),room][i](s,t,p),c=s.cfg,[e,l,f]=r;
  scene.background=new THREE.Color(c.bg);scene.environment=s.env;scene.environmentIntensity=c.envI;scene.fog=c.fog?new THREE.FogExp2(c.fogC||c.bg,c.fog):null;hemi.intensity=c.hemi;sun.color.set(c.sunC||'#fff');sun.intensity=c.sun;
  const isGold=i>2||(i===2&&t-K.turbine>=birthAt()),v=pos(i,t+.012).sub(pos(i,Math.max(s0,t-.012))).divideScalar(.024),hidden=(i===2&&!isGold&&t-K.turbine>1.9)||(i===6&&(t<plugT()||t>litT()));
  hero.position.copy(p);gold.position.copy(p);hero.visible=!isGold&&!hidden;gold.visible=isGold&&!hidden;if(hero.visible){heroShape(v.length()*(i===1?.35:1));if(v.length()>.3)hero.quaternion.setFromUnitVectors(UP,v.clone().normalize().negate())}
  const okT=q=>q>=s0&&!(i===2&&q-K.turbine<birthAt())&&!(i===6&&q<plugT()),bs=i===2&&isGold?1+2*Math.exp(-(t-K.turbine-birthAt())*5):1;
  trail.forEach((x,j)=>{const q=t-j*.011,ok=gold.visible&&okT(q);x.visible=ok;if(ok){x.position.copy(pos(i,q));x.scale.setScalar(j?.62*(1-j/36):1.5*bs);x.material.opacity=j?.34*(1-j/34):.5}});
  for(let j=0;j<70;j++){const A=.55,n=Math.floor((t+j*A/70)/A),b=(n*A)-j*A/70,g=t-b,id=j+n*71,ok=gold.visible&&okT(b);if(!ok){put(bits,j,p,0);continue}const o=pos(i,b).add(V((rnd(id)-.5)*2.4*g,(rnd(id+.5)-.3)*2.6*g-3*g*g,(rnd(id+.7)-.5)*2.4*g));put(bits,j,o,.016*(1-g/A))}bits.instanceMatrix.needsUpdate=true;bits.visible=gold.visible;
  sparkL.position.copy(p).add(V(0,.1,.35));sparkL.intensity=gold.visible?(i===4?9:12)*bs:0;
  cam.fov=f;cam.position.copy(e);cam.lookAt(l);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  sun.castShadow=!!c.sh;if(c.sh){const C=c.shStatic?V(0,2,-6):V(0,l.y,0),z=c.sh;sun.target.position.copy(C);sun.position.copy(C).addScaledVector(c.so.clone().normalize(),z*2);Object.assign(sun.shadow.camera,{left:-z,right:z,top:z,bottom:-z,near:.5,far:z*4});sun.shadow.camera.updateProjectionMatrix();R.shadowMap.needsUpdate=!c.shStatic||i!==curI}else{sun.target.position.set(0,0,0);sun.position.copy(c.so||V(0,1,0))}
  if(s.cubeAt&&!s.cube){const q=[hero.visible,gold.visible];hero.visible=gold.visible=false;for(const k of['beads','crown','wt','st'])if(s[k])s[k].visible=false;const cc=new THREE.CubeCamera(.3,600,new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}));cc.position.copy(s.cubeAt);cc.update(R,scene);s.cube=cc.renderTarget.texture;for(const k of['beads','crown','wt','st'])if(s[k]){s[k].material.uniforms.env.value=s.cube;s[k].visible=k!=='crown'||(t>FALL[1]&&t<FALL[1]+.62)}[hero.visible,gold.visible]=q;R.shadowMap.needsUpdate=false}
  curI=i;if(s.cube){hero.material.uniforms.env.value=s.cube;hero.material.uniforms.gain.value=i===1?2.1:1.1;hero.material.uniforms.lod.value=i===1?4:0}
  post.render(scene,cam,{...c,light:c.light()},t);
  const x=out2.getContext('2d');x.drawImage(R.domElement,0,0);
  for(const[q,col]of[[K.pipe,'5,40,50'],[K.turbine,'205,240,250'],[K.up,'255,205,120'],[K.line,'255,205,120'],[K.down,'255,205,120'],[K.socket,'5,7,12']]){const d=t-q,a=d<0?cl(1+d/.13):cl(1-d/.2);if(a>0){x.fillStyle=`rgba(${col},${a})`;x.fillRect(0,0,W,H)}}
  {const g=x.createLinearGradient(0,0,0,720),A=cl((t-1.25)*4);g.addColorStop(0,`rgba(4,8,14,${.38*A})`);g.addColorStop(.6,`rgba(4,8,14,${.24*A})`);g.addColorStop(1,'rgba(4,8,14,0)');x.fillStyle=g;x.fillRect(0,0,W,720)}hud(x,t,i);captions(x,T,t)}
window.init=async tm=>{T=tm;K={};tm.lines.forEach(l=>K[l.id]=l.start-.14);const s=tm.lines.find(l=>l.id==='socket');K.click=s.end-.42;K.light=s.end+.32;await Promise.all([700,800,900].map(w=>document.fonts.load(`${w} 80px "Inter Display"`)));setup()};
window.frame=t=>{const a=performance.now();render(t);const d=out2.toDataURL('image/jpeg',.95).slice(23);window.ms=performance.now()-a;return d};
