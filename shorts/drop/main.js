// «Путь капли»: водохранилище, водовод, турбина, генератор, трансформатор, ЛЭП, розетка. Всё 3D и кодом.
import * as THREE from 'three';
import opentype from 'opentype.js';
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {captions} from '../captions.js';
import fontData from '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf';

const W=1080,H=1920,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,io=k=>{k=cl(k);return k*k*(3-2*k)},out=k=>1-Math.pow(1-cl(k),4);
const back=k=>{k=cl(k);const s=1.7;return 1+(s+1)*Math.pow(k-1,3)+s*Math.pow(k-1,2)};
const rnd=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.45,metalness:0,...o});
const mesh=(g,m,p,parent,sh=true)=>{const x=new THREE.Mesh(g,m);if(p)x.position.copy(p);x.castShadow=x.receiveShadow=sh;parent&&parent.add(x);return x};
const box=(w,h,d,m,p,par)=>mesh(new THREE.BoxGeometry(w,h,d),m,p,par);
const rod=(a,b,r,m,par)=>{const d=b.clone().sub(a),x=mesh(new THREE.CylinderGeometry(r,r,d.length(),6),m,a.clone().lerp(b,.5),par);x.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return x};


let R,scene,cam,hero,cube,font,sun,hemi,gold,trail=[],T,K,L1,P,M,U,B,D,H2,out2;
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=V(0,1,0);
// ---------- 3D-текст: группа букв, начало координат внизу по центру
function word(s,size,mat,depth=.35){
  const g=new THREE.Group(),k=size/font.unitsPerEm;let x=0;g.letters=[];
  for(const ch of s){const gl=font.charToGlyph(ch);if(ch!==' '){
    const sp=new THREE.ShapePath();
    for(const c of gl.getPath(0,0,size).commands){if(c.type==='M')sp.moveTo(c.x,-c.y);else if(c.type==='L')sp.lineTo(c.x,-c.y);else if(c.type==='C')sp.bezierCurveTo(c.x1,-c.y1,c.x2,-c.y2,c.x,-c.y);else if(c.type==='Q')sp.quadraticCurveTo(c.x1,-c.y1,c.x,-c.y)}
    sp.userData={style:{fillRule:'nonzero',fill:'#fff'}};
    const geo=new THREE.ExtrudeGeometry(SVGLoader.createShapes(sp),{depth:size*depth,bevelEnabled:true,bevelSize:size*.018,bevelThickness:size*.03,bevelSegments:3,curveSegments:8});
    const w=gl.advanceWidth*k;geo.translate(-w/2,0,-size*depth/2);const m=mesh(geo,mat,V(x+w/2,0,0),g);m.w=w;g.letters.push(m)}
    x+=gl.advanceWidth*k*(ch===' '?.8:.985)}
  g.letters.forEach(l=>{l.position.x-=x/2;l.x0=l.position.x});g.width=x;return g}
function gradTex(stops){const c=document.createElement('canvas');c.width=4;c.height=512;const q=c.getContext('2d'),g=q.createLinearGradient(0,0,0,512);stops.forEach(([o,k])=>g.addColorStop(o,k));q.fillStyle=g;q.fillRect(0,0,4,512);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function glow(){const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d'),g=q.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,240,200,1)');g.addColorStop(.25,'rgba(255,200,100,.45)');g.addColorStop(1,'rgba(255,160,40,0)');q.fillStyle=g;q.fillRect(0,0,256,256);return new THREE.CanvasTexture(c)}

const inst=(g,m,n,par)=>{const x=new THREE.InstancedMesh(g,m,n);x.frustumCulled=false;par.add(x);return x};
const put=(im,i,p,s,q)=>{M4.compose(p,q||Q.identity(),typeof s==='number'?V(s,s,s):s);im.setMatrixAt(i,M4)};
const waterMat=()=>std('#7fd0ff',{metalness:.55,roughness:.08,emissive:'#0a5a96',emissiveIntensity:.35});
const pop=(w,u,d=.05,sp=4)=>w.letters.forEach((l,i)=>{const k=back((u-i*d)*sp);l.scale.setScalar(Math.max(.001,k));l.rotation.y=(1-k)*1.3});

// ================= 1. Водохранилище
const FALL=[1.0,2.0]; // начало падения и удар о воду
function buildLake(){L1=new THREE.Group();scene.add(L1);L1.bg=gradTex([[0,'#2f7fd6'],[.45,'#8fd0f5'],[.62,'#ffe3b8'],[1,'#ffe3b8']]);
  const g=new THREE.PlaneGeometry(90,70,170,130);g.rotateX(-Math.PI/2);g.translate(0,0,22);L1.w=mesh(g,std('#0b6fb8',{metalness:.35,roughness:.12}),null,L1);L1.w.castShadow=false;L1.base=g.attributes.position.array.slice();
  const con=std('#d9d4c8',{roughness:.9}),dk=std('#59606b',{roughness:.8});
  const N=26,pt=i=>{const a=lerp(-.62,.62,i/N);return V(Math.sin(a)*24,0,-34+Math.cos(a)*21.5)};
  for(let i=0;i<N;i++){const a=pt(i),b=pt(i+1),m=a.clone().lerp(b,.5),x=box(a.distanceTo(b)+.05,16,2,con,V(m.x,-5.8,m.z),L1);x.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);const r=box(a.distanceTo(b)+.05,.35,.18,dk,V(m.x,2.4,m.z+.9),L1);r.rotation.y=x.rotation.y}
  for(const i of[8,13,18]){const p=pt(i);box(1.9,5.6,2.2,con,V(p.x,1.1,p.z+1.1),L1);box(2.3,.4,2.7,dk,V(p.x,4,p.z+1.1),L1);box(1.0,1.3,.1,std('#0a1a2c'),V(p.x,.55,p.z+2.22),L1)}
  const mt=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1});
  for(let i=0;i<30;i++){const s=i%2?1:-1,far=i>=20,x=far?(i-24.5)*9:s*(17+rnd(i)*13),z=far?-58-rnd(i)*14:-26+Math.floor(i/2)*4.6,h=far?20+rnd(i+4)*12:9+rnd(i+4)*10,ge=new THREE.ConeGeometry(h*.85,h,9,6),q=ge.attributes.position,cs=[];
    for(let j=0;j<q.count;j++){const y=q.getY(j),n=.86+.28*rnd(Math.round(q.getX(j)*9)+Math.round(q.getZ(j)*7)+i);if(y<h*.49){q.setX(j,q.getX(j)*n);q.setZ(j,q.getZ(j)*n)}const c=new THREE.Color(y>h*.2?'#f4f8ff':y>-h*.12?'#8a7d74':'#5f8a4a');if(far)c.lerp(new THREE.Color('#a9cdea'),.45);cs.push(c.r,c.g,c.b)}
    ge.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));ge.computeVertexNormals();mesh(ge,mt,V(x,h/2-1.5,z),L1)}
  L1.sp=inst(new THREE.SphereGeometry(1,10,8),waterMat(),70,L1);
  L1.word=word('КАПЛЯ',1.25,std('#ffc21f',{roughness:.3}));L1.word.position.set(0,5.4,-1.5);L1.add(L1.word)}
const intake=V(0,.1,-9.6);
function pLake(t){const[a,b]=FALL;if(t<a)return V(0,7.6+Math.sin(t*5)*.05,0);if(t<b){const k=(t-a)/(b-a);return V(0,lerp(7.6,.1,k*k),0)}
  const k=io((t-b-.55)/(K.pipe-b-.75)),h=t-b;return V(0,.12+Math.max(0,1.5*h*(1-h/.55))*1.6*(h<.55),0).lerp(intake,k)}
function wave(x,z,t){let y=.07*Math.sin(x*.9+t*1.7)+.06*Math.sin(z*1.3-t*1.4+x*.4)+.03*Math.sin(x*2.7-z*2+t*2.6);const u=t-FALL[1];if(u>0){const r=Math.hypot(x,z),f=u*4.2;y+=.55*Math.exp(-u*1.1)*Math.exp(-(((r-f)/1.1)**2))*Math.cos((r-f)*3)}return y}
function lake(t,p){const q=L1.w.geometry.attributes.position,b=L1.base;for(let i=0;i<q.count;i++)q.array[i*3+1]=wave(b[i*3],b[i*3+2],t);q.needsUpdate=true;L1.w.geometry.computeVertexNormals();
  const u=t-FALL[1];for(let i=0;i<70;i++){const a=rnd(i)*6.283,v=.7+rnd(i+20)*2.4,h=3+rnd(i+40)*4.5,y=h*u-6*u*u;put(L1.sp,i,V(Math.cos(a)*v*u,y,Math.sin(a)*v*u),u>0&&y>-.2?.05+rnd(i+60)*.1:0)}L1.sp.instanceMatrix.needsUpdate=true;
  pop(L1.word,t-.62);L1.word.visible=t<FALL[1]+1.2;const wk=io((t-FALL[1]-.5)/.6);L1.word.position.y=5.4+wk*7;
  const z=io(t/1.0),f=io((t-FALL[1]-.3)/(K.pipe-FALL[1]-.6));
  const e=V(lerp(.5,0,z),lerp(7.3,6.2,z),lerp(2.4,13.5,z)).lerp(V(.6,1.5,p.z+4.4),f),l=V(0,lerp(7.6,3.6,z),0).lerp(V(0,.8,p.z-3),f);return[e,l,50]}

// ================= 2. Водовод
let pc;function buildPipe(){P=new THREE.Group();scene.add(P);P.bg=new THREE.Color('#04172c');
  pc=new THREE.CatmullRomCurve3([[0,0,6],[0,0,-6],[0,-1,-18],[2,-9,-30],[3,-22,-42],[-1,-36,-54],[-3,-46,-68],[0,-50,-84],[0,-50,-104]].map(q=>V(...q)));
  const c=document.createElement('canvas');c.width=512;c.height=256;const q=c.getContext('2d');q.fillStyle='#2c5f8c';q.fillRect(0,0,512,256);for(let i=0;i<8;i++){q.fillStyle=i%2?'#1f5480':'#2f6a9c';q.fillRect(0,i*32,512,31)}q.fillStyle='#6fb0dc';q.fillRect(0,0,34,256);q.fillStyle='#23384c';q.fillRect(34,0,8,256);for(let i=0;i<16;i++){q.fillStyle='#e6f3ff';q.beginPath();q.arc(17,i*16+8,4,0,7);q.fill()}
  const tx=new THREE.CanvasTexture(c);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(36,2);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  mesh(new THREE.TubeGeometry(pc,360,1.9,28),std('#fff',{map:tx,side:THREE.BackSide,metalness:.35,roughness:.4}),null,P,false);
  P.st=inst(new THREE.SphereGeometry(1,8,6),std('#aee6ff',{metalness:.3,roughness:.1,emissive:'#2f9fe0',emissiveIntensity:.5}),260,P);
  P.word=word('ВОДОВОД',.4,std('#ffffff',{roughness:.3,emissive:'#ffffff',emissiveIntensity:.3}));P.add(P.word);P.l=new THREE.PointLight('#bfe8ff',9,22,1.6);P.add(P.l)}
const kPipe=u=>{const k=cl(u/(K.turbine-K.pipe));return .07+.84*(k*.5+k*k*.5)};
function pPipe(t){const k=kPipe(t-K.pipe),q=pc.getPointAt(k);return q.add(V(Math.sin(t*3)*.18,-.35+Math.sin(t*4.3)*.12,0))}
function pipe(t,p){const u=t-K.pipe,k=kPipe(u);for(let i=0;i<260;i++){const s=(rnd(i)+u*.1+k*.55)%1,c=pc.getPointAt(s),d=pc.getTangentAt(s),a=rnd(i+300)*6.283,r=.75+rnd(i+600)*.95,n=V(1,0,0),b=d.clone().cross(n).normalize();c.addScaledVector(n,Math.cos(a)*r).addScaledVector(b,Math.sin(a)*r);
    put(P.st,i,c,V(.022,.22+k*.75,.022),new THREE.Quaternion().setFromUnitVectors(UP,d))}P.st.instanceMatrix.needsUpdate=true;
  P.wk=Math.min(.97,kPipe(Math.min(u,2.0))+.02);pop(P.word,u-.3,.04);
  const e=pc.getPointAt(Math.max(0,k-.034)).add(V(0,.35,0)),l=pc.getPointAt(Math.min(1,k+.05));P.l.position.copy(pc.getPointAt(Math.min(1,k+.02)));{const o=new THREE.PerspectiveCamera();o.position.copy(e);o.lookAt(l);P.word.quaternion.copy(o.quaternion);P.word.position.copy(pc.getPointAt(P.wk)).add(V(0,.42,0).applyQuaternion(o.quaternion))}return[e,l,72+k*14]}

// ================= 3-4. Турбина, вал и генератор
const GY=10,spin=u=>{const h=HIT;return .5*u+(u>h?7*((u-h)-(1-Math.exp(-1.3*(u-h)))/1.3):0)},HIT=.55;
function buildMachine(){M=new THREE.Group();scene.add(M);M.bg=gradTex([[0,'#0a2036'],[.5,'#114a63'],[1,'#06141f']]);
  const steel=std('#c3d2df',{metalness:.9,roughness:.25}),dark=std('#26313d',{metalness:.5,roughness:.5});
  M.r=new THREE.Group();M.add(M.r);
  const crown=mesh(new THREE.CylinderGeometry(2.05,2.05,.16,48),steel,V(0,.95,0),M.r),bl=std('#ffb020',{metalness:.45,roughness:.3,side:THREE.DoubleSide});
  mesh(new THREE.LatheGeometry([[.95,.9],[.8,.2],[.45,-.7],[0,-1.25]].map(q=>new THREE.Vector2(...q)),32),steel,null,M.r);mesh(new THREE.TorusGeometry(1.85,.1,10,48).rotateX(Math.PI/2),steel,V(0,-.85,0),M.r);
  for(let b=0;b<13;b++){const n=10,v=[],id=[];for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const s=i/n,h=j/n,r=lerp(2.02,lerp(.9,.55,h),s),a=b/13*6.283+s*.75+h*.55;v.push(Math.cos(a)*r*lerp(1,.93,h),lerp(.9,-.85,h),Math.sin(a)*r*lerp(1,.93,h));if(i<n&&j<n){const q=i*(n+1)+j;id.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(id);g.computeVertexNormals();mesh(g,bl,null,M.r)}
  // спиральная камера из прозрачной стенки и стальных рёбер
  const cas=[];for(let i=0;i<=60;i++){const a=i/60*6.0+2.6;cas.push(V(Math.cos(a)*3.15,.05,Math.sin(a)*3.15))}cas.unshift(V(-9,.05,cas[0].z+1.2),V(-5.5,.05,cas[0].z+.7));
  const cc=new THREE.CatmullRomCurve3(cas);mesh(new THREE.TubeGeometry(cc,160,.85,20),new THREE.MeshStandardMaterial({color:'#7fd6ff',transparent:true,opacity:.16,roughness:.05,metalness:.2,depthWrite:false,side:THREE.DoubleSide}),null,M,false);
  for(let i=0;i<=22;i++){const s=i/22,x=mesh(new THREE.TorusGeometry(.88,.045,8,28),steel,cc.getPointAt(s),M);x.lookAt(cc.getPointAt(s).add(cc.getTangentAt(s)))}M.cc=cc;
  M.wt=inst(new THREE.SphereGeometry(1,8,6),waterMat(),340,M);
  mesh(new THREE.CylinderGeometry(.34,.34,GY,28),steel,V(0,GY/2+.9,0),M.r);for(let i=0;i<4;i++)box(.09,GY-.4,.09,std('#ffb020'),V(Math.cos(i*1.571)*.34,GY/2+.9,Math.sin(i*1.571)*.34),M.r);
  const mk=c=>std(c,{metalness:.35,roughness:.3});mesh(new THREE.CylinderGeometry(1.35,1.35,1.9,40),dark,V(0,GY,0),M.r);mesh(new THREE.CylinderGeometry(.75,.95,.5,32),steel,V(0,GY+1.2,0),M.r);
  for(let i=0;i<12;i++){const a=i/12*6.283,x=box(.42,1.7,.62,mk(i%2?'#e3223a':'#2563eb'),V(Math.cos(a)*1.5,GY,Math.sin(a)*1.5),M.r);x.rotation.y=-a}
  M.coils=[];for(let i=0;i<24;i++){const a=i/24*6.283+.13;const fr=Math.sin(a)>.42;if(fr)continue;const g=new THREE.Group();g.position.set(Math.cos(a)*2.7,GY,Math.sin(a)*2.7);g.rotation.y=-a;M.add(g);box(.7,2.3,.32,dark,V(.15,0,0),g);const m=std('#d9692e',{metalness:.85,roughness:.25,emissive:'#ffb000',emissiveIntensity:0});for(let k=0;k<6;k++)box(.95,.17,.52,m,V(-.02,-.8+k*.32,0),g);M.coils.push({m,a})}
  for(const y of[-1.3,1.3]){const r=mesh(new THREE.TorusGeometry(2.95,.2,10,60,3.95).rotateX(Math.PI/2),steel,V(0,GY+y,0),M);r.rotation.y=-2.71}
  M.ring=[0,1,2].map(()=>{const x=mesh(new THREE.TorusGeometry(.62,.08,10,40).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffd34d',transparent:true}),null,M,false);return x});
  M.w1=word('ТУРБИНА',.76,std('#ffffff',{roughness:.3}));M.w1.position.set(-.45,2.75,2.2);M.w2=word('ГЕНЕРАТОР',.66,std('#ffffff',{roughness:.3}));M.w2.position.set(.1,GY+2.2,.6);M.add(M.w1,M.w2);
  M.pl=new THREE.PointLight('#ffc23d',0,14,1.4);M.pl.position.set(0,GY,2.4);M.add(M.pl)}
function flow(u,j=0){ // путь воды: камера, лопасти, отсос
  if(u<HIT)return M.cc.getPointAt(cl(.05+.6*(u/HIT)));
  const e=M.cc.getPointAt(.65),a0=Math.atan2(e.z,e.x),v=u-HIT,k=cl(v/1.0),a=a0+v*4.2,r=lerp(3.15,.95,out(k*1.1));return V(Math.cos(a)*r,lerp(.05,-1.1,k*k)-(v>1?(v-1)*7:0),Math.sin(a)*r)}
const birthAt=()=>K.birth-K.turbine+2.1; // рождение искры
const pBorn=()=>V(1.95,GY,1.35);
function pMach(t){const u=t-K.turbine,b=birthAt();if(u<b)return flow(u*.9);const e=K.up-K.turbine-b,k=cl((u-b)/e),s=pBorn();
  const a=.6+k*k*(3-2*k)*9.2,r=2.15+.35*Math.sin(k*3);const lv=io((k-.72)/.28);return V(Math.cos(a)*r,GY+.2+Math.sin(k*9)*.5,Math.sin(a)*r).lerp(V(4.5,GY+3.5,5),lv)}
function machine(t,p){const u=t-K.turbine,an=-spin(u),uR=K.rotor-K.turbine,uB=K.birth-K.turbine,b=birthAt();M.r.rotation.y=an;
  for(let i=0;i<340;i++){const c=(u+rnd(i)*2.2)%2.2,q=flow(c*.9),j=.75*(c<HIT?1:.45);q.add(V((rnd(i+400)-.5)*j,(rnd(i+800)-.5)*j,(rnd(i+1200)-.5)*j));put(M.wt,i,q,.045+rnd(i+90)*.075)}M.wt.instanceMatrix.needsUpdate=true;
  M.ring.forEach((r,i)=>{const k=(u-uR-.1-i*.28)/(uB-uR-.2),v=k>0&&k<1.0;r.visible=v;r.position.y=lerp(1.6,GY-1.2,io(k));r.scale.setScalar(1+.15*Math.sin(t*20))});
  const on=cl((u-uB-1.0)/1.0);M.coils.forEach((c,i)=>{c.m.emissiveIntensity=on*(.25+.9*Math.max(0,Math.sin(c.a*3+an*3))**3)});M.pl.intensity=on*8;
  pop(M.w1,u-.5);M.w1.visible=u<uR+.35;pop(M.w2,u-uR-.75);
  const f=io((u-uR+.15)/1.5),o=(u-1.5)*.1,sh=u>HIT*1.1?Math.exp(-(u-HIT*1.1)*6)*.16*Math.sin(u*70):0;
  const e=V(lerp(-2.6,1.4,f)+o*1.2,lerp(5.2,GY+4.4,f)+sh,lerp(12.2,12.6,f)),l=V(sh,lerp(.7,GY+.35,f),0);
  const z=io((u-uB)/1.6);e.lerp(V(1.6,GY+2.6,9.6),z*.8);
  const x=io((u-(K.up-K.turbine)+.42)/.42);if(x>0){l.lerp(p,x);e.lerp(p.clone().add(V(0,.3,4)),x)}
  return[e,l,46]}

// ================= 5, 7. Трансформаторы
const cy=k=>lerp(4.7,1.3,k);
function trafo(nA,nB,s1,s2,bg,fl,c2){const C=new THREE.Group();scene.add(C);C.bg=gradTex(bg);const f=mesh(new THREE.PlaneGeometry(90,90),std(fl,{roughness:.35,metalness:.3}),V(0,0,0),C);f.rotation.x=-Math.PI/2;
  const st=std('#8995a8',{metalness:.7,roughness:.35});for(const x of[-1.35,1.35])box(.95,5.4,.95,st,V(x,3,0),C);for(const y of[.62,5.55])box(3.65,.95,.95,st,V(0,y,0),C);
  const coil=(n,x)=>{const th=n>6?.085:.17,q=[];for(let i=0;i<=n*28;i++){const a=i/28*6.283;q.push(V(x+Math.cos(a)*.95,cy(i/(n*28)),Math.sin(a)*.95))}mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q),n*60,th,10),std('#e0702f',{metalness:.9,roughness:.22}),null,C)};coil(nA,-1.35);coil(nB,1.35);
  C.n=[s1,s2].map((s,i)=>{const w=word(s,s.length>6?1.12:s.length>4?1.3:2.0,std(i?c2:'#ffffff',{roughness:.3}));w.position.set(0,6.6,0);C.add(w);return w});
  C.pl=new THREE.PointLight('#ffc23d',16,9,1.5);C.add(C.pl);return C}
const tk=d=>[.3,d*.46,d*.56,d*.9];
function pTr(u,d){const[c1,c2,c3,c4]=tk(d),r=1.3,Pq=(x,n,k)=>{const a=k*n*6.283+1.571;return V(x+Math.cos(a)*r,cy(k)+.1,Math.sin(a)*r)};
  if(u<c1){const k=u/c1,e=Pq(-1.35,3,0);return e.add(V(-1.5*(1-k),6*(1-k*k),0))}if(u<c2)return Pq(-1.35,3,(u-c1)/(c2-c1));
  if(u<c3){const k=(u-c2)/(c3-c2),q=Pq(-1.35,3,1).lerp(Pq(1.35,3,1),k);q.z+=1.6*k*(1-k);return q}
  if(u<c4)return Pq(1.35,3,1-(u-c3)/(c4-c3));const w=(u-c4)/(d-c4),e=Pq(1.35,3,0);return e.add(V(w*1.5,w*w*5,w*2.5))}
function trRun(C,u,d,p){const[,,c3,c4]=tk(d),i=u<c3+.08?0:1;C.pl.position.copy(p).add(V(0,0,.6));C.n.forEach((w,j)=>{w.visible=i===j;if(i===j)w.letters.forEach((l,q)=>{const k=back((u-[.1,c3+.08][i]-q*.03)*5);l.scale.set(1,Math.max(.01,k),1);l.rotation.x=(1-k)*1.2})});
  const a=lerp(-.45,.45,io(u/d)),e=V(Math.sin(a)*15.2,5.2,Math.cos(a)*15.2),l=V(0,4.3,0),f=io((u-c4)/(d-c4)),g=1-io(u/.5);l.lerp(p,Math.max(f,g*.7));e.lerp(p.clone().add(V(0,.3,4.2)),f);return[e,l,42]}

// ================= 6. ЛЭП
const SP=16,NP=7,wy=z=>{const k=((-z%SP)+SP)%SP/SP;return 7-2.6*4*k*(1-k)*.8};
function buildB(){B=new THREE.Group();scene.add(B);B.bg=gradTex([[0,'#070b26'],[.4,'#1b2a6b'],[.6,'#7a3f8f'],[.72,'#ff8a5c'],[1,'#ff8a5c']]);
  const gm=mesh(new THREE.PlaneGeometry(300,300),std('#0b1330',{roughness:1}),V(0,0,-60),B);gm.rotation.x=-Math.PI/2;
  const st=std('#8d9cc4',{metalness:.7,roughness:.35});
  for(let i=0;i<NP;i++){const z=-i*SP,g=new THREE.Group();g.position.z=z;B.add(g);
    const c=[[-1,-1],[1,-1],[1,1],[-1,1]],at=(q,h)=>V(-2.6+q[0]*lerp(1.15,.3,h/9.5),h,q[1]*lerp(1.15,.3,h/9.5));
    for(let j=0;j<4;j++){rod(at(c[j],0),at(c[j],9.5),.07,st,g);for(let h=0;h<5;h++){const a=c[j],b=c[(j+1)%4];rod(at(a,h*1.9),at(b,(h+1)*1.9),.035,st,g);rod(at(b,h*1.9),at(a,(h+1)*1.9),.035,st,g)}}
    for(const y of[8.2]){rod(V(-5.6,y,0),V(.4,y,0),.08,st,g);rod(V(-2.6,y+1.2,0),V(.4,y,0),.05,st,g);rod(V(-2.6,y+1.2,0),V(-5.6,y,0),.05,st,g)}
    for(const x of[0,-5.2])for(let k=0;k<5;k++)mesh(new THREE.CylinderGeometry(.16,.2,.1,14),std('#7fe0d0',{roughness:.15}),V(x,8.05-k*.19,0),g)}
  for(const x of[0,-5.2]){const p=[];for(let z=8;z>=-NP*SP;z-=.5)p.push(V(x,wy(z),z));mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),500,.05,6),std('#c9d3ee',{metalness:.9,roughness:.25}),null,B)}
  const hm=['#1a2350','#222d63','#151c42'].map(c=>std(c,{roughness:1})),wm=new THREE.MeshBasicMaterial({color:'#ffd27a'});
  for(let i=0;i<70;i++){const s=rnd(i)>.5?1:-1,x=s*(s<0?9:4.5+0)+s*rnd(i+3)*16,z=4-rnd(i+9)*110,h=1+rnd(i+5)*2.4;box(1.7,h,1.7,hm[i%3],V(x,h/2,z),B);for(let k=0;k<3;k++)mesh(new THREE.PlaneGeometry(.28,.34),wm,V(x-.5+k*.5,h*.62,z+.86),B,false)}
  const sg=new THREE.BufferGeometry(),q=[];for(let i=0;i<500;i++)q.push((rnd(i)-.5)*200,14+rnd(i+50)*90,-120);sg.setAttribute('position',new THREE.Float32BufferAttribute(q,3));B.add(new THREE.Points(sg,new THREE.PointsMaterial({color:'#fff',size:.45})));
  B.word=word('ЛЭП',2.6,std('#ffffff',{roughness:.3,emissive:'#8899ff',emissiveIntensity:.35}));B.word.position.set(1.0,9.4,-SP*3.1);B.add(B.word)}

function pLine(t){const d=K.down-K.line,k=(t-K.line)/d,z=6-(k*.7+k*k*.3)*62;return V(0,wy(z),z)}
function lineRun(t,p){const u=t-K.line,s=io(u/(K.down-K.line));B.word.rotation.y=-.12;pop(B.word,u-.15,.08);
  const e=V(lerp(2.4,1.7,s),p.y+lerp(1.4,2.3,s),p.z+lerp(4.8,6.6,s)),l=V(-.3,p.y+1.2,p.z-7);if(u<.3)l.lerp(p,1-io(u/.3));return[e,l,lerp(56,68,s)]}

// ================= 8. Розетка и лампа
let wire;const SK=V(-1.05,2.7,-1.2);
function buildRoom(){D=new THREE.Group();scene.add(D);D.b0=new THREE.Color('#0c1330');D.b1=new THREE.Color('#e8922e');
  D.f=mesh(new THREE.PlaneGeometry(80,80),std('#fff',{roughness:.7}),V(0,0,0),D);D.f.rotation.x=-Math.PI/2;D.wall=mesh(new THREE.PlaneGeometry(80,60),std('#fff',{roughness:1}),V(0,20,-1.6),D);
  const wh=std('#f2f2ee',{roughness:.25}),bk=std('#1b1e26',{roughness:.4}),g=new THREE.Group();g.position.set(SK.x,SK.y,-1.58);D.add(g);
  const s=new THREE.Shape(),w=.95,r=.2;s.moveTo(-w+r,-w);s.lineTo(w-r,-w);s.quadraticCurveTo(w,-w,w,-w+r);s.lineTo(w,w-r);s.quadraticCurveTo(w,w,w-r,w);s.lineTo(-w+r,w);s.quadraticCurveTo(-w,w,-w,w-r);s.lineTo(-w,-w+r);s.quadraticCurveTo(-w,-w,-w+r,-w);const h=new THREE.Path();h.absarc(0,0,.66,0,6.283,true);s.holes.push(h);
  mesh(new THREE.ExtrudeGeometry(s,{depth:.26,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:4,curveSegments:32}),wh,null,g);mesh(new THREE.CircleGeometry(.68,40),std('#d8d8d2'),V(0,0,.05),g);
  for(const x of[-.25,.25]){const o=mesh(new THREE.CylinderGeometry(.085,.085,.03,20).rotateX(1.571),new THREE.MeshBasicMaterial({color:'#07080c'}),V(x,0,.07),g,false)}
  D.plug=new THREE.Group();D.add(D.plug);mesh(new THREE.CylinderGeometry(.6,.6,.42,36).rotateX(1.571),bk,V(0,0,.1),D.plug);mesh(new THREE.CylinderGeometry(.2,.42,.45,28).rotateX(1.571),bk,V(0,0,.5),D.plug);for(const x of[-.25,.25])mesh(new THREE.CylinderGeometry(.06,.06,.4,14).rotateX(1.571),std('#ddd',{metalness:1,roughness:.2}),V(x,0,-.28),D.plug);
  wire=new THREE.CatmullRomCurve3([[SK.x,SK.y,-.45],[SK.x+.1,SK.y-.15,.25],[-.2,1.5,.6],[1.6,1.7,.3],[2.35,4.2,0],[2.1,7.4,0],[1.35,8.7,0],[.75,8.2,0],[.65,7.35,0]].map(q=>V(...q)));mesh(new THREE.TubeGeometry(wire,240,.06,10),bk,null,D);
  const L=new THREE.Group();L.position.set(.65,6.7,0);D.add(L);D.L=L;const br=std('#d79a45',{metalness:.95,roughness:.25,side:THREE.DoubleSide});mesh(new THREE.LatheGeometry([[.62,-.35],[.62,.3],[.45,.55],[.12,.68],[.0,.68]].map(q=>new THREE.Vector2(...q)),40),br,null,L);
  const pts=[];for(let i=0;i<=30;i++){const a=i/30,y=-.35-a*2.55,q=a<.3?lerp(.5,1.06,io(a/.3)):Math.sqrt(Math.max(0,1-((a-.5)/.5)**2))*1.155;pts.push(new THREE.Vector2(q,y))}
  D.gl=mesh(new THREE.LatheGeometry(pts,48),new THREE.MeshPhysicalMaterial({color:'#fff',roughness:.05,transparent:true,opacity:.2,depthWrite:false,emissive:'#ffc04d',emissiveIntensity:0,envMapIntensity:1.6}),null,L,false);
  D.fm=new THREE.MeshBasicMaterial({color:'#6b4420'});const fp=[];for(let i=0;i<=60;i++){const a=i/60;fp.push(V((a-.5)*1.05,-1.6+Math.sin(a*31.4)*.2,0))}mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fp),160,.04,6),D.fm,null,L,false);for(const x of[-1,1])rod(V(x*.2,-.3,0),V(x*.52,-1.6,0),.025,br,L);
  D.pl=new THREE.PointLight('#ffcf80',0,40,1.3);D.pl.position.set(0,-1.6,1.4);L.add(D.pl);D.halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glow(),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));D.halo.position.set(0,-1.6,.1);L.add(D.halo);
  D.w=word('СВЕТ!',1.4,std('#ffffff',{roughness:.3}));D.w.position.set(.1,.02,2.3);D.add(D.w)}
const plugT=()=>K.click,litT=()=>K.light;
function pRoom(t){const a=plugT();if(t<a)return SK.clone().add(V(0,0,-.2));return wire.getPointAt(io((t-a)/(litT()-a))*.999)}
function room(t,p){const u=t-K.socket,on=t-litT(),lit=on>0?(on<.07?1:on<.13?.2:on<.2?1:on<.26?.4:cl(.4+(on-.26)*4)):0;
  const pk=io((t-plugT()+.28)/.28);D.plug.position.set(SK.x,SK.y,lerp(1.6,-1.15,pk));D.plug.visible=true;
  const bg=D.b0.clone().lerp(D.b1,lit);D.bgc=bg;D.wall.material.color.copy(bg);D.f.material.color.copy(bg);D.lit=lit;D.pl.intensity=lit*22;D.gl.material.emissiveIntensity=lit*.9;D.gl.material.opacity=lerp(.2,.55,lit);D.fm.color.set(lit>.3?'#fffbe6':'#6b4420');D.halo.material.opacity=lit*.75;D.halo.scale.setScalar(6+(on>0?6*Math.exp(-on*5):0));
  pop(D.w,on-.25,.07,3.4);
  const f=io((t-plugT()-.05)/(litT()-plugT()+.2)),e=V(-.4,3.2,5.6).lerp(V(lerp(-1,1,cl(on/2.4)),5.0,14.5),f),l=V(SK.x*.7,SK.y+.1,-1).lerp(V(.1,2.45,0),f);return[e,l,46]}

// ================= сборка
function scenes(t){return t<K.pipe?[0,L1,0]:t<K.turbine?[1,P,K.pipe]:t<K.up?[2,M,K.turbine]:t<K.line?[3,U,K.up]:t<K.down?[4,B,K.line]:t<K.socket?[5,H2,K.down]:[6,D,K.socket]}
const posAt=(i,t)=>[pLake,pPipe,pMach,t=>pTr(t-K.up,K.line-K.up),pLine,t=>pTr(t-K.down,K.socket-K.down),pRoom][i](t);
function heroShape(v){const g=hero.geometry,a=g.attributes.position,b=hero.base,s=cl(v/9)*.9;for(let i=0;i<a.count;i++){const y=b[i*3+1]/.27,q=y>0?1-s*.62*y:1;a.array[i*3]=b[i*3]*q;a.array[i*3+1]=y>0?b[i*3+1]*(1+s*1.5):b[i*3+1];a.array[i*3+2]=b[i*3+2]*q}a.needsUpdate=true;g.computeVertexNormals()}
function setup(){
  font=opentype.parse(fontData.buffer.slice(fontData.byteOffset,fontData.byteOffset+fontData.byteLength));
  R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H);R.shadowMap.enabled=true;R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1;
  out2=document.createElement('canvas');out2.width=W;out2.height=H;document.body.append(out2);
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(42,W/H,.05,400);cam.setViewOffset(W,H,0,130,W,H);
  scene.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.03).texture;
  hemi=new THREE.HemisphereLight('#dfeaff','#554',.5);scene.add(hemi);
  sun=new THREE.DirectionalLight('#fff',1.6);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-12,right:12,top:13,bottom:-11,far:60});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
  cube=new THREE.CubeCamera(.4,200,new THREE.WebGLCubeRenderTarget(96,{type:THREE.HalfFloatType}));scene.add(cube);
  hero=mesh(new THREE.SphereGeometry(.27,40,28),new THREE.MeshStandardMaterial({color:'#a9e0ff',metalness:.92,roughness:.04,envMap:cube.renderTarget.texture,envMapIntensity:1.5,emissive:'#1277c4',emissiveIntensity:.35}),null,scene);hero.base=hero.geometry.attributes.position.array.slice();
  gold=mesh(new THREE.SphereGeometry(.2,24,16),new THREE.MeshBasicMaterial({color:'#fff6d8'}),null,scene,false);const gt=glow();
  for(let i=0;i<20;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:'#ffcb45',blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));scene.add(s);trail.push(s)}
  buildLake();buildPipe();buildMachine();buildRoom();B=null;buildB();
  U=trafo(4,10,'15 000','500 000',[[0,'#2a0209'],[.5,'#c01528'],[.62,'#5a0713'],[1,'#22030a']],'#5a0a16','#ffc629');
  H2=trafo(10,4,'500 000','220',[[0,'#03201f'],[.5,'#0f8a78'],[.62,'#08463f'],[1,'#031b1a']],'#0a4a42','#ffc629')}
function render(t){const[i,g,s0]=scenes(t);for(const x of[L1,P,M,U,B,H2,D])x.visible=x===g;const p=posAt(i,t);
  let cfg={bg:g.bg,env:.5,hemi:.45,sun:1.7,so:V(-5,9,8),fog:null},r;
  if(i===0){r=lake(t,p);cfg={...cfg,env:.45,hemi:.8,sun:2.4,so:V(8,9,6),fog:new THREE.Fog('#bfe0f2',45,120)}}
  if(i===1){r=pipe(t,p);cfg={...cfg,env:.3,hemi:.35,sun:.3,fog:new THREE.Fog('#04172c',6,40)}}
  if(i===2){r=machine(t,p);cfg={...cfg,env:.6,hemi:.4,sun:1.8}}
  if(i===3)r=trRun(U,t-K.up,K.line-K.up,p);if(i===5)r=trRun(H2,t-K.down,K.socket-K.down,p);
  if(i===4){r=lineRun(t,p);cfg={...cfg,env:.35,hemi:.7,sun:1.4,so:V(5,9,6),fog:new THREE.Fog('#5a3a80',35,120)}}
  if(i===6){r=room(t,p);const q=D.lit;cfg={...cfg,bg:D.bgc,env:lerp(.3,.55,q),hemi:lerp(.5,.6,q),sun:lerp(.7,1.0,q),so:V(-5,8,9)}}
  scene.background=cfg.bg;scene.environmentIntensity=cfg.env;hemi.intensity=cfg.hemi;sun.intensity=cfg.sun;scene.fog=cfg.fog;
  const[e,l,f]=r,isGold=i>2||(i===2&&t-K.turbine>=birthAt());
  const v=posAt(i,t+.012).sub(posAt(i,Math.max(s0,t-.012))).divideScalar(.024);hero.position.copy(p);gold.position.copy(p);
  const hidden=(i===2&&!isGold&&t-K.turbine>1.9)||(i===6&&(t<plugT()||t>litT()));
  hero.visible=!isGold&&!hidden;gold.visible=isGold&&!hidden;
  if(hero.visible){heroShape(v.length()*(i===1?.35:1));if(v.length()>.3)hero.quaternion.setFromUnitVectors(UP,v.clone().normalize().negate())}
  const bs=i===2&&isGold?1+2.2*Math.exp(-(t-K.turbine-birthAt())*5):1;
  trail.forEach((s,j)=>{const q=t-j*.017,ok=gold.visible&&q>=s0&&!(i===2&&q-K.turbine<birthAt())&&!(i===6&&q<plugT());s.visible=ok;if(ok){s.position.copy(posAt(i,q));s.scale.setScalar(j?1.0*(1-j/21):2.3*bs*(1+.1*Math.sin(t*47)));s.material.opacity=j?.5*(1-j/20):.95}});
  cam.fov=f;cam.position.copy(e);cam.lookAt(l);cam.updateProjectionMatrix();
  const c=i===2?V(0,l.y,0):i===4?V(-1,p.y-2,p.z-3):i===0?V(0,2,lerp(0,p.z,.8)):V(0,4,0);sun.target.position.copy(c);sun.position.copy(c).add(cfg.so.multiplyScalar(1.7));
  if(hero.visible){hero.visible=false;cube.position.copy(p);cube.update(R,scene);hero.visible=true}
  R.render(scene,cam);
  const x=out2.getContext('2d');x.drawImage(R.domElement,0,0);
  const cuts=[[K.pipe,'5,40,80'],[K.turbine,'200,240,255'],[K.up,'255,225,140'],[K.line,'255,225,140'],[K.down,'255,225,140'],[K.socket,'12,19,48']];
  for(const[q,col]of cuts){const d=t-q,a=d<0?cl(1+d/.13):cl(1-d/.2);if(a>0){x.fillStyle=`rgba(${col},${a})`;x.fillRect(0,0,W,H)}}
  const o=t-litT();if(o>0&&o<.12){x.fillStyle=`rgba(255,240,200,${.8*(1-o/.12)})`;x.fillRect(0,0,W,H)}
  captions(x,T,t)}
window.init=async tm=>{T=tm;K={};tm.lines.forEach(l=>K[l.id]=l.start-.14);const s=tm.lines.find(l=>l.id==='socket');K.click=s.end-.42;K.light=s.end+.32;await document.fonts.load('900 80px "Inter Display"');setup()};
window.frame=t=>{render(t);return out2.toDataURL('image/jpeg',.95).slice(23)};
