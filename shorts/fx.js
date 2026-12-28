// Графический движок роликов: PBR-текстуры, инстансинг сосен, планарные отражения, bloom, объёмный свет, цветокоррекция.
import * as THREE from 'three';
import {Water} from 'three/examples/jsm/objects/Water.js';
export const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,io=k=>{k=cl(k);return k*k*(3-2*k)},ss=(a,b,x)=>io((x-a)/(b-a));
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// ---------- шум
const hsh=(x,y,s)=>{let h=(x*374761393+y*668265263+s*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
const vn=(x,y,p,s)=>{const xi=Math.floor(x),yi=Math.floor(y),f=x-xi,g=y-yi,u=f*f*(3-2*f),v=g*g*(3-2*g),w=a=>p?((a%p)+p)%p:a,a=w(xi),b=w(xi+1),c=w(yi),d=w(yi+1);return lerp(lerp(hsh(a,c,s),hsh(b,c,s),u),lerp(hsh(a,d,s),hsh(b,d,s),u),v)};
export const fbm=(x,y,o=5,p=0,s=1)=>{let a=.5,r=0,n=0;for(let i=0;i<o;i++){r+=a*vn(x,y,p,s+i);n+=a;a*=.5;x*=2;y*=2;p*=2}return r/n};
export const ridge=(x,y,o=5,p=0,s=1)=>{let a=.5,r=0,n=0;for(let i=0;i<o;i++){r+=a*(1-Math.abs(vn(x,y,p,s+i)*2-1));n+=a;a*=.5;x*=2;y*=2;p*=2}return r/n};
// ---------- процедурные PBR-материалы: h(u,v) высота, c(u,v,h) цвет, r(u,v,h) шероховатость
function tex(N,f,srgb,rep){const d=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=f(x,y),i=(y*N+x)*4;d[i]=q[0]*255;d[i+1]=q[1]*255;d[i+2]=q[2]*255;d[i+3]=255}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.repeat.set(...rep);t.needsUpdate=true;return t}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mix3=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
export function pbr(N,{h,c,r,bump=2}){const H=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++)H[y*N+x]=h(x/N,y/N);const at=(x,y)=>H[((y+N)%N)*N+(x+N)%N];
  return{map:tex(N,(x,y)=>c(x/N,y/N,at(x,y)).map(v=>cl(v)),true),
    normalMap:tex(N,(x,y)=>{const a=(at(x-1,y)-at(x+1,y))*bump*N/64,b=(at(x,y-1)-at(x,y+1))*bump*N/64,l=1/Math.hypot(a,b,1);return[a*l*.5+.5,b*l*.5+.5,l*.5+.5]}),
    roughnessMap:tex(N,(x,y)=>{const q=cl(r(x/N,y/N,at(x,y)));return[q,q,q]})}}
const crack=(u,v,p,s)=>{const w=fbm(u*p,v*p,4,p,s+9)*.9,q=Math.abs(vn(u*p+w,v*p+w,p,s)-.5);return cl(q*22)};
let TX;export const textures=()=>TX||(TX={
  rock:pbr(512,{bump:3.2,h:(u,v)=>.6*ridge(u*5,v*5,6,5,3)+.28*fbm(u*14,v*14,4,14,8)+.16*crack(u,v,6,2),c:(u,v,h)=>mix3(mix3(hex('#4d4a47'),hex('#a39c92'),cl(h*1.7-.6)),hex('#6b5a45'),fbm(u*4,v*4,3,4,30)*.5),r:(u,v,h)=>.95-h*.2}),
  concrete:pbr(512,{bump:1.1,h:(u,v)=>{const g=Math.min(Math.abs((u*2)%1-.5),Math.abs((v*4)%1-.5));return .5*fbm(u*24,v*24,4,24,4)+.35*fbm(u*5,v*5,4,5,5)+(g>.488?-.0:.0)-((Math.min((u*2)%1,1-(u*2)%1)<.008||Math.min((v*4)%1,1-(v*4)%1)<.014)?.35:0)},c:(u,v,h)=>{const st=fbm(u*22,v*2,4,2,12);return mix3(mix3(hex('#8b867c'),hex('#c9c3b6'),cl(h*1.4+.1)),hex('#4c463c'),cl(st*1.9-.95)*.75)},r:()=>.88}),
  steel:pbr(512,{bump:.10,h:(u,v)=>.3*vn(u*3,v*170,0,6)+.5*fbm(u*8,v*8,4,8,7),c:(u,v,h)=>mix3(hex('#bcc3c9'),hex('#d9dee2'),h),r:(u,v,h)=>.26+.22*fbm(u*6,v*6,4,6,11)}),
  paint:pbr(512,{bump:.1,h:(u,v)=>.5*fbm(u*40,v*40,2,40,6)+.4*fbm(u*6,v*6,4,6,7),c:(u,v,h)=>{const w=cl(fbm(u*9,v*9,5,9,21)*4-2.55);return mix3([1,1,1].map(x=>x*(.82+.18*h)),hex('#5a4334'),w)},r:(u,v,h)=>.38+.4*cl(fbm(u*9,v*9,5,9,21)*4-2.4)}),
  pipe:pbr(512,{bump:.45,h:(u,v)=>.5*fbm(u*10,v*10,5,10,3)+.25*fbm(u*40,v*40,2,40,4),c:(u,v,h)=>mix3(mix3(hex('#2d3a42'),hex('#68777e'),h),hex('#7a4526'),cl(fbm(u*6,v*6,5,6,17)*3.4-1.75)),r:(u,v,h)=>.32+.45*cl(fbm(u*6,v*6,5,6,17)*3-1.4)}),
  wood:pbr(512,{bump:.45,h:(u,v)=>{const p=Math.floor(v*4),e=Math.min((v*4)%1,1-(v*4)%1);return .55*fbm(u*3+p*7.3,v*20+p*3,5,0,p+2)+.12*fbm(u*2,v*90,2,0,9)+(e<.02?-.6:0)},c:(u,v,h)=>mix3(hex('#5f3a1f'),hex('#a87040'),cl(h*1.3+.25*hsh(Math.floor(v*4),3,1))),r:(u,v,h)=>.62-.15*h}),
  plaster:pbr(512,{bump:.8,h:(u,v)=>.6*fbm(u*16,v*16,5,16,5)+.4*fbm(u*3,v*3,3,3,6),c:(u,v,h)=>mix3([.8,.8,.8],[1,1,1],h),r:()=>.92}),
  floor:pbr(512,{bump:.7,h:(u,v)=>.6*fbm(u*8,v*8,5,8,5)+.2*fbm(u*50,v*50,2,50,6),c:(u,v,h)=>mix3(hex('#3c4044'),hex('#7d8286'),h),r:(u,v,h)=>.16+.6*cl(fbm(u*4,v*4,4,4,31)*2.4-.7)}),
  water:pbr(512,{bump:1.5,h:(u,v)=>.6*fbm(u*6,v*6,5,6,41)+.3*ridge(u*9,v*9,4,9,45),c:()=>[1,1,1],r:()=>1}).normalMap,
  noise:tex(512,(x,y)=>{const u=x/512,v=y/512;return[fbm(u*5,v*5,7,5,51),fbm(u*4,v*4,5,4,61),ridge(u*6,v*6,6,6,71)]})});
export function std(o={},t,rep=1){const m=new THREE.MeshStandardMaterial({roughness:.5,...o});if(t){const s=textures()[t],rp=Array.isArray(rep)?rep:[rep,rep];for(const k of['map','normalMap','roughnessMap']){const x=s[k].clone();x.repeat.set(...rp);x.needsUpdate=true;m[k]=x}if(o.roughness===undefined)m.roughness=1}return m}
// трипланарный рельеф: скала, трава, снег
export function terrainMat({grass='#4c5d27',snow=16,far=1,rockTint='#ffffff'}={}){const t=textures(),m=new THREE.MeshStandardMaterial({color:'#fff',roughness:.95});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tC:{value:t.rock.map},tN:{value:t.rock.normalMap},tZ:{value:t.noise},uG:{value:new THREE.Color(grass)},uR:{value:new THREE.Color(rockTint)},uS:{value:snow}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vN2;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 wq=vec4(position,1.);vec3 wn=normal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;\n#endif\nvP=(modelMatrix*wq).xyz;vN2=normalize(mat3(modelMatrix)*wn);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vN2;uniform sampler2D tC,tN,tZ;uniform vec3 uG,uR;uniform float uS;')
     .replace('#include <map_fragment>',`vec3 n0=normalize(vN2),tw=pow(abs(n0),vec3(4.));tw/=tw.x+tw.y+tw.z;vec3 q=vP*.11,q2=vP*.031;
      vec3 rc=(texture2D(tC,q.zy).rgb*tw.x+texture2D(tC,q.xz).rgb*tw.y+texture2D(tC,q.xy).rgb*tw.z)*(.55+.9*(texture2D(tC,q2.zy).r*tw.x+texture2D(tC,q2.xz).r*tw.y+texture2D(tC,q2.xy).r*tw.z));
      vec3 tx=texture2D(tN,q.zy).xyz*2.-1.,ty=texture2D(tN,q.xz).xyz*2.-1.,tz=texture2D(tN,q.xy).xyz*2.-1.;
      vec3 bx=texture2D(tN,q2.zy).xyz*2.-1.,by=texture2D(tN,q2.xz).xyz*2.-1.,bz=texture2D(tN,q2.xy).xyz*2.-1.;tx.xy+=bx.xy;ty.xy+=by.xy;tz.xy+=bz.xy;
      vec3 wN=normalize(vec3(tx.xy+n0.zy,abs(tx.z)*n0.x).zyx*tw.x+vec3(ty.xy+n0.xz,abs(ty.z)*n0.y).xzy*tw.y+vec3(tz.xy+n0.xy,abs(tz.z)*n0.z)*tw.z);
      float nz=texture2D(tZ,vP.xz*.02).r,ns=texture2D(tZ,vP.xz*.13).r;
      float g=smoothstep(.42,.70,n0.y+(nz-.5)*.5)*smoothstep(uS+2.,uS-8.,vP.y+(nz-.5)*8.);
      vec3 gc=uG*(.5+1.1*ns)*mix(vec3(1.),vec3(1.25,1.05,.6),nz);
      float sn=smoothstep(uS-2.,uS+5.,vP.y+(ns-.5)*9.)*smoothstep(.35,.62,wN.y+(ns-.5)*.3);
      float wet=smoothstep(.9,.1,vP.y);vec3 col=mix(rc*uR,gc,g);col=mix(col,vec3(.86,.9,.97),sn);col*=mix(1.,.38,wet);diffuseColor.rgb*=col;`)
     .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(mix(wN,n0,g*.55)),0.)).xyz);')
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.95,.6,sn),.35,wet);')};return m}
// ---------- сосны
function branchTex(){const c=document.createElement('canvas');c.width=256;c.height=128;const q=c.getContext('2d');q.lineCap='round';
  const needles=(x0,y0,x1,y1,n,len,sd)=>{for(let i=0;i<n;i++){const k=i/n,x=lerp(x0,x1,k),y=lerp(y0,y1,k),a=Math.atan2(y1-y0,x1-x0);for(const s of[-1,1]){const l=len*(1-k*.55)*(.7+.6*hsh(i,s+2,sd)),b=a+s*(.75+.35*hsh(i,s+5,sd)),g=95+70*hsh(i,s+7,sd);q.strokeStyle=`rgb(${g*.62|0},${g|0},${g*.5|0})`;q.lineWidth=2.6;q.beginPath();q.moveTo(x,y);q.lineTo(x+Math.cos(b)*l,y+Math.sin(b)*l);q.stroke()}}};
  for(let i=0;i<13;i++){const k=.06+i/13*.86,x=k*246,l=(1-k)*92+12;for(const s of[-1,1]){const xe=x+l*.72,ye=64+s*l*.6;q.strokeStyle='#3d2c1c';q.lineWidth=2;q.beginPath();q.moveTo(x,64);q.lineTo(xe,ye);q.stroke();needles(x,64,xe,ye,18,13,i*3+s)}}
  q.strokeStyle='#3d2c1c';q.lineWidth=5;q.beginPath();q.moveTo(0,64);q.lineTo(236,64);q.stroke();needles(20,64,252,64,40,16,77);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function pineGeo(tiers,per,seg,seed){const p=[],n=[],uv=[],co=[],id=[];const H=1;
  for(let t=0;t<tiers;t++){const k=t/(tiers-1),y=lerp(.13,.96,k),R=lerp(.27,.035,Math.pow(k,.85))*(.88+.24*hsh(t,1,seed)),pr=Math.max(3,Math.round(per*(1-k*.45)));
    for(let b=0;b<pr;b++){const a=(b+hsh(t,b,seed))*6.283/pr+t*1.7,ca=Math.cos(a),sa=Math.sin(a),L=R*(.8+.4*hsh(b,t,seed+3)),w=L*.42,dr=lerp(.42,.05,k),o=p.length/3;
      for(let s=0;s<=seg;s++){const q=s/seg,r=L*q,yy=y-L*dr*q*q*1.5+L*.18*q;for(const e of[-1,1]){const dy=-Math.abs(e)*w*.22*q;p.push(ca*r-sa*w*e,yy+dy,sa*r+ca*w*e);const N=V(ca*.55,.8,sa*.55).normalize();n.push(N.x,N.y,N.z);uv.push(q,e*.5+.5);const d=lerp(.28,1.12,q)*lerp(.72,1.12,k);co.push(d,d,d)}
        if(s<seg){const i=o+s*2;id.push(i,i+1,i+2,i+1,i+3,i+2)}}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(co,3));g.setIndex(id);return g}
export function forest(parent,spots,{tint='#ffffff',shadow=true}={}){ // spots:[x,y,z,h,near]
  const bt=branchTex(),m=new THREE.MeshStandardMaterial({map:bt,alphaTest:.32,side:THREE.DoubleSide,vertexColors:true,roughness:.8,color:tint});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),C=new THREE.Color(),tr=new THREE.CylinderGeometry(.006,.02,.9,5);tr.translate(0,.42,0);const tm=new THREE.MeshStandardMaterial({color:'#3a2a1c',roughness:1});
  for(const[near,gs]of[[true,[pineGeo(15,9,2,1),pineGeo(13,8,2,5)]],[false,[pineGeo(8,6,1,2)]]])gs.forEach((g,gi)=>{const L=spots.filter((s,i)=>!!s[4]===near&&i%gs.length===gi);if(!L.length)return;const im=new THREE.InstancedMesh(g,m,L.length);im.castShadow=shadow;im.receiveShadow=near;im.frustumCulled=false;
    const tk=near?new THREE.InstancedMesh(tr,tm,L.length):null;L.forEach((s,i)=>{const a=hsh(i,gi,5),h=s[3];Q.setFromEuler(new THREE.Euler((a-.5)*.08,a*6.28,(hsh(i,3,9)-.5)*.08));M.compose(V(s[0],s[1]-.1,s[2]),Q,V(h*(.9+.3*a),h,h*(.9+.3*a)));im.setMatrixAt(i,M);const v=hsh(i,8,2);C.setRGB(lerp(.62,1.35,v),lerp(.72,1.22,hsh(i,9,2)),lerp(.6,1.15,1-v));im.setColorAt(i,C);if(tk)tk.setMatrixAt(i,M)});parent.add(im);if(tk){tk.castShadow=shadow;tk.frustumCulled=false;parent.add(tk)}})}
export function heightMesh(f,x0,x1,z0,z1,nx,nz,mat,parent){const g=new THREE.PlaneGeometry(1,1,nx,nz),a=g.attributes.position;for(let i=0;i<a.count;i++){const x=lerp(x0,x1,a.getX(i)+.5),z=lerp(z0,z1,.5-a.getY(i));a.setXYZ(i,x,f(x,z),z)}
  g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=true;parent.add(m);return m}
export function rocks(parent,spots,mat){const g=new THREE.IcosahedronGeometry(1,4),a=g.attributes.position;for(let i=0;i<a.count;i++){const v=V(a.getX(i),a.getY(i),a.getZ(i)),k=.72+.5*fbm(v.x*1.6+5,v.y*1.6+v.z*1.6+7,4,0,3);a.setXYZ(i,v.x*k,v.y*k*.72,v.z*k)}g.computeVertexNormals();
  const im=new THREE.InstancedMesh(g,mat,spots.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion();spots.forEach((s,i)=>{Q.setFromEuler(new THREE.Euler(0,hsh(i,1,1)*6.28,0));M.compose(V(s[0],s[1],s[2]),Q,V(s[3]*(1+.6*hsh(i,2,1)),s[3],s[3]*(1+.6*hsh(i,3,1))));im.setMatrixAt(i,M)});im.castShadow=im.receiveShadow=true;im.frustumCulled=false;parent.add(im);return im}
// ---------- небо с облаками
export function sky(o){const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{tN:{value:textures().noise},top:{value:new THREE.Color(o.top)},hor:{value:new THREE.Color(o.hor)},sunC:{value:new THREE.Color(o.sunC).multiplyScalar(o.sunI??1)},cl1:{value:new THREE.Color(o.cloud)},cl2:{value:new THREE.Color(o.cloudDark)},sd:{value:o.sun.clone().normalize()},t:{value:0},cov:{value:o.cov??.5},stars:{value:o.stars||0},disk:{value:o.disk??1}},
  vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform sampler2D tN;uniform vec3 top,hor,sunC,cl1,cl2,sd;uniform float t,cov,stars,disk;
   float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
   void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.55));float s=max(dot(v,sd),0.);
    c+=sunC*(.22*pow(s,6.)+.55*pow(s,40.));
    if(stars>0.){vec2 g=v.xz/(abs(v.y)+.25)*70.;vec2 f=fract(g)-.5;float r=h(floor(g));c+=stars*step(.965,r)*smoothstep(.16,.0,length(f))*(.4+r);}
    if(v.y>.0){vec2 p=v.xz/(v.y+.22)*.22;vec2 w=vec2(t*.004,t*.0015);float n=texture2D(tN,p+w).r*.65+texture2D(tN,p*2.7-w).r*.35;float a=smoothstep(cov,cov+.2,n)*smoothstep(.0,.12,v.y);
      float n2=texture2D(tN,p+w+sd.xz*.035).r;vec3 k=mix(cl2,cl1,clamp((n-n2)*5.+.5,0.,1.));k+=sunC*.45*pow(s,8.);c=mix(c,k,a*.92);}
    c+=sunC*disk*18.*smoothstep(.9992,.9997,s);gl_FragColor=vec4(c,1.);}`});
  const x=new THREE.Mesh(new THREE.SphereGeometry(300,32,20),m);x.frustumCulled=false;x.renderOrder=-10;return x}
// ---------- вода с планарным отражением и кругами от удара капли
export function lakeWater(w,h,o){const x=new Water(new THREE.PlaneGeometry(w,h),{textureWidth:648,textureHeight:1152,waterNormals:textures().water,sunDirection:o.sun.clone().normalize(),sunColor:o.sunC,waterColor:o.color,distortionScale:o.dist??3,fog:true,clipBias:.003});
  const m=x.material;m.uniforms.size.value=o.size??3;m.uniforms.rip={value:-1};m.uniforms.deep={value:new THREE.Color(o.color)};m.uniforms.flow={value:o.flow||0};
  m.fragmentShader=m.fragmentShader.replace('uniform vec3 waterColor;','uniform vec3 waterColor;uniform float rip,flow;uniform vec3 deep;')
   .replace('vec3 surfaceNormal = normalize( noise.xzy * vec3( 1.5, 1.0, 1.5 ) );',`vec3 nn=noise.xzy;nn.y=max(nn.y,.6);float ds=length(eye-worldPosition.xyz);nn.xz*=1.0/(1.+ds*.02);
     if(rip>0.){vec2 rp=worldPosition.xz;float r=length(rp)+.001,f=rip*3.6;float e=exp(-rip*.75)*exp(-pow((r-f*.75)/(.9+f*.32),2.));nn.xz+=rp/r*sin((r-f)*5.2)*e*1.7;}
     vec3 surfaceNormal=normalize(nn*vec3(.75,1.,.75));`)
   .replace('sunLight( surfaceNormal, eyeDirection, 100.0, 2.0, 0.5, diffuseLight, specularLight );','sunLight(normalize(surfaceNormal*vec3(1.6,1.,1.6)),eyeDirection,260.0,5.0,0.3,diffuseLight,specularLight);')
   .replace('float reflectance = 0.02 +','float reflectance = 0.16 + 0.84 *').replace('vec3 scatter = theta * waterColor;','vec3 scatter = (.35+.65*theta) * waterColor;').replace('0.98 * ( oneMinusTheta2 * oneMinusTheta2 * oneMinusTheta )','pow(oneMinusTheta,2.6)')
   .replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','');
  x.rotation.x=-Math.PI/2;return x}
// ---------- материал капли: преломление, дисперсия, отражение
export function dropMat(o={}){return new THREE.ShaderMaterial({uniforms:{env:{value:null},sd:{value:(o.sun||V(0,1,0)).clone().normalize()},sc:{value:new THREE.Color(o.sunC||'#fff')},tint:{value:new THREE.Color(o.tint||'#cfefff')},gain:{value:o.gain||1},lod:{value:0}},
  vertexShader:`varying vec3 vn,vp;void main(){vec4 p=vec4(position,1.);vec3 n=normal;
   #ifdef USE_INSTANCING
   p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
   #endif
   vec4 w=modelMatrix*p;vp=w.xyz;vn=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 vn,vp;uniform samplerCube env;uniform vec3 sd,sc,tint;uniform float gain,lod;vec3 E(vec3 d){return textureCube(env,vec3(-d.x,d.yz),lod).rgb;}
   void main(){vec3 n=normalize(vn),v=normalize(vp-cameraPosition);if(dot(n,v)>0.)n=-n;float c=max(dot(n,-v),0.),f=.03+.97*pow(1.-c,4.5);
    vec3 a=refract(v,n,1./1.30),b=refract(v,n,1./1.33),g=refract(v,n,1./1.37);
    vec3 r=vec3(E(normalize(a-n*.55)).r,E(normalize(b-n*.55)).g,E(normalize(g-n*.55)).b)*tint*mix(.75,1.,c);
    vec3 h=normalize(sd-v);float s=pow(max(dot(n,h),0.),500.)*26.+pow(max(dot(-n,normalize(sd*vec3(1.,.6,1.)+v*.2)),0.),40.)*.7;
    gl_FragColor=vec4((mix(r,E(reflect(v,n)),f)+sc*s)*gain,1.);}`})}
// ---------- постобработка
export class Post{
  constructor(R,W,H){this.R=R;const T=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,...o});
    this.main=T(W,H,{samples:4,depthBuffer:true});this.main.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);
    this.ao=T(W/2,H/2);this.ray=[T(W/4,H/4),T(W/4,H/4)];this.b=[];for(let i=1;i<=6;i++)this.b.push(T(Math.ceil(W/2**i),Math.ceil(H/2**i)));
    this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.s=new THREE.Scene();this.s.add(this.q);this.q.frustumCulled=false;
    const S=(u,f,o={})=>new THREE.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(u).map(([k,v])=>[k,{value:v}])),depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+f,...o});
    this.mA=S({d:null,ip:new THREE.Matrix4(),p:new THREE.Matrix4(),rad:.6},`uniform sampler2D d;uniform mat4 ip,p;uniform float rad;vec3 P(vec2 q){vec4 c=ip*vec4(vec3(q,texture2D(d,q).r)*2.-1.,1.);return c.xyz/c.w;}
      void main(){float z=texture2D(d,u).r;if(z>.99999){gl_FragColor=vec4(1.);return;}vec3 o=P(u),n=normalize(cross(dFdx(o),dFdy(o)));float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,occ=0.;float sr=rad*p[1][1]/-o.z*.5;sr=min(sr,.12);
      for(int i=0;i<12;i++){float k=(float(i)+.5)/12.;float t=a+float(i)*2.4;vec2 q=u+vec2(cos(t)*1.78,sin(t))*sr*k;vec3 v=P(q)-o;float l=length(v);occ+=max(dot(n,v/(l+1e-4))-.12,0.)*smoothstep(rad*1.6,rad*.3,l);}
      gl_FragColor=vec4(vec3(clamp(1.-occ/12.*2.6,0.,1.)),1.);}`);
    this.mM=S({c:null,d:null,sky:1,th:1.2},'uniform sampler2D c,d;uniform float sky,th;void main(){vec3 x=min(texture2D(c,u).rgb,vec3(sky>.5?9.:6.));float z=texture2D(d,u).r;vec3 e=max(x-th,0.);gl_FragColor=vec4(mix(e,x*step(.99999,z)*.5,sky),1.);}');
    this.mR=S({c:null,l:new THREE.Vector2(),len:.9,dec:.96},`uniform sampler2D c;uniform vec2 l;uniform float len,dec;void main(){vec2 s=(l-u)*len/24.;vec2 q=u;vec3 a=vec3(0.);float w=1.,k=0.;for(int i=0;i<24;i++){a+=texture2D(c,clamp(q,0.,1.)).rgb*w;k+=w;w*=dec;q+=s;}gl_FragColor=vec4(a/k,1.);}`);
    this.mP=S({c:null,th:1,px:new THREE.Vector2()},'uniform sampler2D c;uniform float th;uniform vec2 px;void main(){vec3 a=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec3 x=min(texture2D(c,u+o*px).rgb,vec3(24.));float l=max(x.r,max(x.g,x.b));x*=max(l-th,0.)/max(l,1e-4);a+=x/(1.+l*.12);}gl_FragColor=vec4(a*.25,1.);}');
    this.mD=S({c:null,px:new THREE.Vector2()},'uniform sampler2D c;uniform vec2 px;void main(){vec3 a=texture2D(c,u).rgb*4.;a+=texture2D(c,u+px).rgb+texture2D(c,u-px).rgb+texture2D(c,u+vec2(px.x,-px.y)).rgb+texture2D(c,u-vec2(px.x,-px.y)).rgb;gl_FragColor=vec4(a/8.,1.);}');
    this.mU=S({c:null,px:new THREE.Vector2(),k:1},'uniform sampler2D c;uniform vec2 px;uniform float k;void main(){vec3 a=vec3(0.);a+=texture2D(c,u+vec2(-2.*px.x,0.)).rgb+texture2D(c,u+vec2(2.*px.x,0.)).rgb+texture2D(c,u+vec2(0.,2.*px.y)).rgb+texture2D(c,u-vec2(0.,2.*px.y)).rgb;a+=2.*(texture2D(c,u+px).rgb+texture2D(c,u-px).rgb+texture2D(c,u+vec2(px.x,-px.y)).rgb+texture2D(c,u-vec2(px.x,-px.y)).rgb);gl_FragColor=vec4(a/12.*k,1.);}',{blending:THREE.AdditiveBlending,transparent:true});
    this.mF=S({c:null,b:null,r:null,a:null,bi:.1,ri:1,ai:1,ex:1,t:0,rc:new THREE.Color('#fff'),sh:new THREE.Color('#0e2a3a'),hi:new THREE.Color('#ffd9a0'),gr:1,sat:1.1,px:new THREE.Vector2(1/W,1/H)},`uniform sampler2D c,b,r,a;uniform float bi,ri,ai,ex,t,gr,sat;uniform vec3 rc,sh,hi;uniform vec2 px;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 q=u-.5;float e=dot(q,q);vec2 ca=q*e*.006;vec3 x=vec3(texture2D(c,u+ca).r,texture2D(c,u).g,texture2D(c,u-ca).b);
       float o=0.;for(int i=0;i<9;i++)o+=texture2D(a,u+(vec2(float(i%3),float(i/3))-1.)*px*2.2).r;o/=9.;x*=mix(1.,o,ai);
       x+=texture2D(b,u).rgb*bi+texture2D(r,u).rgb*rc*ri;x*=ex;x=aces(x);float l=dot(x,vec3(.2126,.7152,.0722));
       x=mix(vec3(l),x,sat);vec3 g=x+sh*(1.-smoothstep(0.,.55,l))*.22*gr;g*=mix(vec3(1.),hi*1.12,smoothstep(.35,.95,l)*.55*gr);g=mix(g,g*g*(3.-2.*g),.28*gr);x=g;
       x*=1.-e*.75;x=pow(clamp(x,0.,1.),vec3(1./2.2));x+=(fract(sin(dot(gl_FragCoord.xy+mod(t*61.,97.),vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(x,1.);}`)}
  run(m,t){this.q.material=m;this.R.setRenderTarget(t);this.R.render(this.s,this.cam)}
  render(scene,cam,o,t){const R=this.R;R.setRenderTarget(this.main);R.clear();R.render(scene,cam);const u=m=>m.uniforms,c=this.main.texture,d=this.main.depthTexture;
    u(this.mA).d.value=d;u(this.mA).ip.value.copy(cam.projectionMatrixInverse);u(this.mA).p.value.copy(cam.projectionMatrix);u(this.mA).rad.value=o.aoR||.7;this.run(this.mA,this.ao);
    u(this.mM).c.value=c;u(this.mM).d.value=d;u(this.mM).sky.value=o.skyRays?1:0;u(this.mM).th.value=o.rayTh||1.4;this.run(this.mM,this.ray[0]);
    const L=o.light.clone().project(cam),on=L.z<1?1:0;u(this.mR).l.value.set(L.x*.5+.5,L.y*.5+.5);for(const[a,b,l]of[[0,1,o.rayLen||.8],[1,0,(o.rayLen||.8)/20]]){u(this.mR).c.value=this.ray[a].texture;u(this.mR).len.value=l;u(this.mR).dec.value=a?1:.955;this.run(this.mR,this.ray[b])}
    u(this.mP).c.value=c;u(this.mP).th.value=o.th||1.1;u(this.mP).px.value.set(1/this.main.width,1/this.main.height);this.run(this.mP,this.b[0]);
    for(let i=1;i<6;i++){const s=this.b[i-1];u(this.mD).c.value=s.texture;u(this.mD).px.value.set(1/s.width,1/s.height);this.run(this.mD,this.b[i])}
    R.autoClear=false;for(let i=5;i>0;i--){const s=this.b[i];u(this.mU).c.value=s.texture;u(this.mU).px.value.set(.5/s.width,.5/s.height);this.run(this.mU,this.b[i-1])}R.autoClear=true;
    const f=u(this.mF);f.c.value=c;f.b.value=this.b[0].texture;f.r.value=this.ray[0].texture;f.a.value=this.ao.texture;f.bi.value=o.bloom??.16;f.ri.value=(o.rays??.6)*on;f.ai.value=o.ao??.9;f.ex.value=o.ex??1;f.t.value=t;f.rc.value.set(o.rayC||'#fff');f.gr.value=o.grade??1;f.sat.value=o.sat??1.12;if(o.sh)f.sh.value.set(o.sh);if(o.hi)f.hi.value.set(o.hi);this.run(this.mF,null)}}
