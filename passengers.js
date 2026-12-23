/* Platform 12: the people on both trains. Real body shapes, faces, hair and clothes, one skinned mesh each.
   P12Passengers(T, keep) gives {person(id, tint), preload(ids), dispose()}. The files are real/<id>.bin (mesh and joints) and real/<id>.webp (one picture).
   They are built from CC0 MakeHuman assets; see real/README.md. Until a file has arrived the person is simply not drawn.
   A person stands at root with their feet at y = 0 and faces +z. act() poses them: hands and feet are given places to be, and the
   arms and legs are worked out from that, so everybody's feet stay on the floor whatever their height. */
(function(){
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'')+'real/',VER='?v=1';
const NAMES=['hips','spine','chest','neck','head','eyeL','eyeR','clavL','armL','foreL','twistL','handL','thAL','thBL','thighL','shinL','footL','toeL','clavR','armR','foreR','twistR','handR','thAR','thBR','thighR','shinR','footR','toeR','fAL','fBL','fAR','fBR'],
  PARENT=[-1,0,1,2,3,4,4,2,7,8,9,10,11,12,0,14,15,16,2,18,19,20,21,22,23,0,25,26,27,11,29,22,31],B=Object.fromEntries(NAMES.map((n,i)=>[n,i]));
const unzip=async b=>{const h=new Uint8Array(b,0,2);return h[0]!==31||h[1]!==139?b:new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
window.P12Passengers=function(T,o){
o=o||{};const files=new Map(),all=new Set(),V=(x,y,z)=>new T.Vector3(x,y,z);let over=false;
/* ---- files ---- */
function read(buf){const h=new DataView(buf).getUint32(0,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,h)));let at=4+h;const take=(A,n)=>{const a=new A(buf,at,n);at+=a.byteLength;return a},n=j.n;
  const P=take(Uint16Array,n*4),N=take(Int8Array,n*4),U=take(Uint16Array,n*2),W=take(Uint8Array,n*4),X=take(Uint8Array,n*4),mi=take(Uint16Array,j.m+(j.m&1)),md=take(Int16Array,j.m*9+(j.m&1)),I=take(Uint16Array,j.cnt.reduce((a,b)=>a+b));
  const p=new Float32Array(n*3),nr=new Int8Array(n*3),k=new Uint8Array(n*4),f=[0,1,2].map(()=>new Float32Array(n*3));
  for(let i=0;i<n;i++){for(let c=0;c<3;c++){p[i*3+c]=j.lo[c]+P[i*4+c]/65535*j.sz;nr[i*3+c]=N[i*4+c]}k[i*4]=P[i*4+3]&255;k[i*4+1]=P[i*4+3]>>8;k[i*4+2]=N[i*4+3]*2}
  for(let i=0;i<j.m;i++)for(let c=0;c<9;c++)f[c/3|0][mi[i]*3+c%3]=md[i*9+c]/32767*.04;
  const at0=(a,s,q)=>new T.BufferAttribute(a,s,q),geo=[0,1].map(l=>{const g=new T.BufferGeometry();return g});
  const shared={position:at0(p,3),normal:at0(nr,3,true),uv:at0(U,2,true),skinIndex:at0(X,4),skinWeight:at0(W,4,true),aK:at0(k,4),aBl:at0(f[0],3),aOp:at0(f[1],3),aSm:at0(f[2],3)};let s=0;
  const cut=j.cnt.map(c=>{const a=I.subarray(s,s+c);s+=c;return a});
  geo.forEach((g,l)=>{for(const a in shared)g.setAttribute(a,shared[a]);const a=cut[l*2],b=cut[l*2+1],ix=new Uint16Array(a.length+b.length);ix.set(a);ix.set(b,a.length);g.setIndex(at0(ix,1));g.addGroup(0,a.length,0);g.addGroup(a.length,b.length,1);g.boundingSphere=new T.Sphere(V(0,.9,0),1.5)});
  return{geo,J:j.j.map(a=>V(...a)),E:j.e.map(a=>V(...a))}}
function file(id){if(files.has(id))return files.get(id);const e={data:null,map:null};files.set(id,e);
  const pic=fetch(BASE+id+'.webp'+VER).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{const f={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'};if(o.half){f.resizeWidth=1024;f.resizeHeight=512;f.resizeQuality='high'}return createImageBitmap(b,f)});
  e.ready=Promise.all([fetch(BASE+id+'.bin'+VER).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(unzip),pic]).then(([b,im])=>{if(over){im.close();return}const t=new T.Texture(im);t.flipY=false;t.encoding=T.sRGBEncoding;t.anisotropy=4;t.needsUpdate=true;e.map=t;e.data=read(b)});
  e.ready.catch(()=>{files.delete(id)});return e}
/* ---- skin, cloth, hair and eyes in one shader ---- */
function material(map,hair,u){const m=new T.MeshStandardMaterial({map,roughness:1,metalness:0,side:hair?T.DoubleSide:T.FrontSide});if(hair){m.alphaTest=.42;m.alphaToCoverage=true}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,o.light&&o.light.u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aK;attribute vec3 aBl,aOp,aSm;uniform vec3 uFace;varying vec3 vK,vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;')
      .replace('#include <begin_vertex>','vec3 transformed=position+aBl*uFace.x+aOp*uFace.y+aSm*uFace.z;vK=vec3(aK.x,aK.y/255.,aK.z/255.);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vK,vWP;uniform vec3 uTop,uLeg;uniform float uGhost;\n'+(o.light?o.light.glsl:''))
      .replace('#include <map_fragment>',`#include <map_fragment>
int kd=int(vK.x+.5);if(uTop.x>=0.&&kd==1)diffuseColor.rgb*=uTop;if(uLeg.x>=0.&&kd==2)diffuseColor.rgb*=uLeg;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=max(vK.y,.06);'+(hair?'':'if(kd==0)roughnessFactor=mix(.42,.60,smoothstep(.10,.45,diffuseColor.r));'))
      .replace('#include <aomap_fragment>',`float ao=vK.z*vK.z;ao=mix(ao,1.,.12);reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse*=mix(ao,1.,.45);reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directSpecular*=ao;
/* light that has travelled through skin comes out red where it fades into shade */
if(kd==0){float l=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33)),.02);reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.13,.030,.012)*smoothstep(.75,.12,l);reflectedLight.indirectSpecular*=.55;}
if(kd==1||kd==2){float f=1.-saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse+=diffuseColor.rgb*.18*f*f*f;reflectedLight.indirectSpecular*=.35;}
if(kd==4)reflectedLight.indirectSpecular*=.5;`+(o.light?`reflectedLight.directDiffuse*=uGain;reflectedLight.indirectDiffuse*=uGain;reflectedLight.directSpecular*=uGain;reflectedLight.indirectSpecular*=uGain;reflectedLight.directDiffuse+=diffuseColor.rgb*(sweep(vWP,inverseTransformDirection(normal,viewMatrix))+vec3(.0025,.0035,.005))*ao;`:'')+`if(uGhost>0.){float gf=1.-saturate(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=vec3(.10,.42,.34)*(.10+.9*gf*gf)*uGhost;diffuseColor.a=min(1.,.30+.55*gf);}`)};
  m.defines={...m.defines,...(o.light&&o.light.defines)};m.customProgramCacheKey=()=>'p12ppl'+(hair?1:0);return m}
/* ---- small helpers for posing ---- */
const a0=V(0,0,0),a1=V(0,0,0),a2=V(0,0,0),a3=V(0,0,0),m0=new T.Matrix4(),m1=new T.Matrix4(),q0=new T.Quaternion(),q1=new T.Quaternion(),e0=new T.Euler();
/* the turn that takes direction d with side n to direction D with side N */
const frame=(m,d,n)=>{a0.copy(d).normalize();a1.copy(n).addScaledVector(a0,-n.dot(a0)).normalize();a2.crossVectors(a0,a1);return m.makeBasis(a0,a1,a2)};
const aim=(q,d,n,D,N)=>{frame(m0,d,n);frame(m1,D,N);return q.setFromRotationMatrix(m1.multiply(m0.transpose()))};
const euler=(q,x,y,z)=>q.setFromEuler(e0.set(x,y,z,'YXZ'));
function person(id,look){look=look||{};
  const root=new T.Group(),st={blink:1+Math.random()*3,yaw:0,pitch:0,sleep:0,mouth:0,ph:Math.random(),t:Math.random()*50,w:0},u={uFace:{value:V(0,0,0)},uTop:{value:look.top?new T.Color(look.top).convertSRGBToLinear():new T.Color(-1,-1,-1)},uLeg:{value:look.leg?new T.Color(look.leg).convertSRGBToLinear():new T.Color(-1,-1,-1)},uGhost:{value:0}};
  const P={root,st,u,ready:false,J:null,mesh:null,mats:null,bones:null,H:look.h||1.65,head:new T.Group(),onReady:null,holders:{}};all.add(P);
  const f=file(id);f.ready.then(()=>{if(over||P.dead||!f.data)return;const D=f.data;P.J=D.J;P.E=D.E;P.H=D.E[0].y;
    const bones=D.J.map((j,i)=>{const b=new T.Bone();b.position.copy(j);if(PARENT[i]>=0)b.position.sub(D.J[PARENT[i]]);return b});bones.forEach((b,i)=>{if(PARENT[i]>=0)bones[PARENT[i]].add(b)});
    P.mats=[material(f.map,false,u),material(f.map,true,u)];if(look.tune)look.tune(P.mats);const inv=D.J.map(j=>new T.Matrix4().makeTranslation(-j.x,-j.y,-j.z));P.skel=new T.Skeleton(bones,inv);
    P.lod=D.geo.map((g,i)=>{const m=new T.SkinnedMesh(g,P.mats);m.bind(P.skel,new T.Matrix4());m.visible=!i;m.userData.person=1;return m});P.lod.forEach(m=>root.add(m));root.add(bones[0]);
    P.bones=bones;setup(P);bones[B.head].add(P.head);P.head.position.set(0,0,0);P.ready=true;if(P.onReady)P.onReady(P);P.last&&P.act(0,...P.last)}).catch(()=>{});
  /* near: every detail. far: a light version */
  P.detail=n=>{if(P.lod&&P.near!==n){P.near=n;P.lod[0].visible=n;P.lod[1].visible=!n}};
  P.act=(...a)=>act(P,...a);P.dispose=()=>{P.dead=true;all.delete(P);if(P.mats)P.mats.forEach(m=>m.dispose());if(P.skel)P.skel.dispose()};
  /* thing: a mesh in the person's own standing measurements, fixed to a joint */
  P.wear=(joint,obj)=>{const b=P.bones[B[joint]];obj.position.sub(P.J[B[joint]]);b.add(obj);return obj};
  return P}
/* lengths and resting directions, once per person */
function setup(P){const J=P.J,E=P.E,z=V(0,0,1);P.L={};for(const s of 'LR'){const g=(a,b)=>J[B[b+s]].clone().sub(J[B[a+s]]),S=s==='L'?1:-1,up=g('arm','fore'),lo=g('fore','hand'),th=g('thigh','shin'),sh=g('shin','foot'),fi=E[s==='L'?1:2].clone().sub(J[B['hand'+s]]),tb=g('hand','thB');
    P.L[s]={S,up,lo,th,sh,fi,ul:up.length(),ll:lo.length(),tl:th.length(),sl:sh.length(),an:V().crossVectors(up,z).normalize(),ln:V().crossVectors(th,V(0,0,-1)).normalize(),palm:V().crossVectors(fi,tb).multiplyScalar(S).normalize(),ft:g('foot','toe')}}
  P.wq=NAMES.map(()=>new T.Quaternion());P.wp=NAMES.map((_,i)=>J[i].clone());P.ank=J[B.footL].y;P.hip=J[B.thighL].y;P.hx=J[B.thighL].x;P.sh=J[B.armL].y;P.sx=J[B.armL].x;P.leg=P.L.L.tl+P.L.L.sl;P.arm=P.L.L.ul+P.L.L.ll}
/* world turn for joint i; children follow */
function put(P,i,q){const p=PARENT[i];P.wq[i].copy(q);if(p>=0){P.bones[i].quaternion.copy(P.wq[p]).invert().multiply(q)}else P.bones[i].quaternion.copy(q)}
function place(P,i){const p=PARENT[i];P.wp[i].copy(P.J[i]).sub(P.J[p]).applyQuaternion(P.wq[p]).add(P.wp[p])}
const dU=V(0,0,0),dL=V(0,0,0),el=V(0,0,0),pl=V(0,0,0),nn=V(0,0,0),tq=new T.Quaternion(),fq=new T.Quaternion(),hq=new T.Quaternion();
function limb(P,iu,il,to,pole,l1,l2,r1,r2,rn){const S=P.wp[iu];dU.copy(to).sub(S);let d=dU.length();const m=(l1+l2)*.9985;if(d>m){d=m;to.copy(S).addScaledVector(dU.normalize(),m)}else dU.normalize();
  const x=clamp((l1*l1-l2*l2+d*d)/(2*d),-l1,l1),h=Math.sqrt(Math.max(l1*l1-x*x,0));pl.copy(pole).addScaledVector(dU,-pole.dot(dU)).normalize();el.copy(S).addScaledVector(dU,x).addScaledVector(pl,h);
  nn.crossVectors(dU,a3.copy(pl).negate()).normalize();dL.copy(to).sub(el);dU.copy(el).sub(S);
  put(P,iu,aim(tq,r1,rn,dU,nn));place(P,il);put(P,il,aim(tq,r2,rn,dL,nn))}
const T1=V(0,0,0),T2=V(0,0,0),T3=V(0,0,0),pole=V(0,0,0),F1=V(0,0,0),N1=V(0,0,0),hpos=V(0,0,0);
/* o = {sit 0..1, seat: height of the seat, speed m/s, hold: 'lap'|'read'|'write'|'phone'|'side', talk 0..1, look: [yaw, pitch] relative to the body, or null, jump 0..1, back: how far the hips sit behind the root, desk: height of a table} */
function act(P,dt,t,o){const st=P.st;P.last=[t,o];if(!P.ready)return;const J=P.J,k=clamp(o.sit||0,0,1),ks=smooth(k),sp=o.speed||0,q=tq;st.t+=dt;
  st.w+=((sp>.06?1:0)-st.w)*Math.min(1,dt*9);const w=st.w*(1-ks),stride=(.62+.52*Math.min(sp,3.8)*(sp>1.6?.86:1))*P.leg/.84;st.ph=(st.ph+dt*sp/Math.max(stride,.3))%1;
  const br=Math.sin(st.t*1.45),run=clamp((sp-2.4)/1.2,0,1),walkA=Math.min(1,sp/1.2);
  /* hips */
  const seat=o.seat==null?.47:o.seat,bob=Math.cos(st.ph*4*Math.PI)*-.012*w*(1+run),idle=Math.sin(st.t*.41)*.014*(1-w)*(1-ks);
  const hipUp=P.hip+bob-.006-.022*w-.02*run*w,hipSit=seat+.085*P.leg/.84;
  const lean=o.hold==='write'?.20:o.hold==='read'||o.hold==='phone'?-.02:-.10;
  hpos.set(idle,lerp(hipUp,hipSit,ks)+(J[0].y-P.hip)+(o.up||0),lerp(0,-(o.back==null?.06:o.back),ks));P.wp[0].copy(hpos);P.bones[0].position.copy(hpos);
  const hy=Math.sin(st.ph*2*Math.PI)*.10*w*walkA;euler(q,lerp(.02+.05*run,lean*.8-.06,ks),hy,Math.cos(st.ph*2*Math.PI)*.022*w-idle*.8);put(P,0,q);
  place(P,1);euler(q,lerp(.015+.06*run,lean*.8+.03,ks)+br*.004,hy*.3,idle*.5);put(P,1,q);
  place(P,2);euler(q,lerp(.0+.07*run,lean*.55+(o.hold==='write'?.16:.07),ks)+br*.010+(st.sleep*.08),-hy*.8,idle*.4);put(P,2,q);const chestQ=P.wq[2].clone();
  /* head: looks at o.look, or gently around */
  let ty=0,tp=0;if(o.look){ty=o.look[0];tp=o.look[1]}else if(o.hold==='read'||o.hold==='phone')tp=.44*ks+.05;else if(o.hold==='write')tp=.50*ks;else ty=Math.sin(st.t*.23+st.w)*.28*(1-w)*(1-st.sleep);
  if(st.sleep>.5){tp=.50+Math.sin(st.t*1.1)*.02;ty=.22}
  const kk=1-Math.exp(-dt*5.5);st.yaw+=(clamp(ty,-1.25,1.25)-st.yaw)*kk;st.pitch+=(clamp(tp,-.6,.65)-st.pitch)*kk;const nod=o.talk?Math.sin(st.t*4.3)*.03*o.talk+Math.sin(st.t*2.1)*.02*o.talk:0;
  place(P,3);euler(q,st.pitch*.40+.05*(1-ks),st.yaw*.40,st.sleep*.10);put(P,3,q);place(P,4);euler(q,st.pitch*.95+nod+br*.004,st.yaw*.92,st.sleep*.20+(o.talk?Math.sin(st.t*1.7)*.035*o.talk:0));put(P,4,q);
  /* eyes run ahead of the head, and dart a little */
  if((st.dart=(st.dart||0)-dt)<0){st.dart=.5+Math.random()*2.2;st.dx=(Math.random()-.5)*(o.look?.05:.22);st.dy=(Math.random()-.5)*.08}
  euler(q0,clamp((tp-st.pitch)*.8+(st.dy||0),-.3,.3),clamp((ty-st.yaw)*.8+(st.dx||0),-.45,.45),0);[5,6].forEach(i=>P.bones[i].quaternion.copy(q0));
  /* legs */
  for(const s of 'LR'){const L=P.L[s],S=L.S,it=B['thigh'+s],is=B['shin'+s],fo=B['foot'+s];place(P,it);const ph=(st.ph+(S>0?0:.5))%1,sw=.60-.12*run,half=stride*sw*.5*Math.min(1,sp/.5);
    let fz,fy,fp;if(ph<sw){const u=ph/sw;fz=lerp(half,-half,u)*.92;fy=u>.7?(u-.7)/.3*.075:0;fp=u<.14?-.30*(1-u/.14):u>.62?(u-.62)/.38*.62:0}else{const u=(ph-sw)/(1-sw);fz=lerp(-half,half,smooth(u))*.92;fy=.075*(1-u)+Math.sin(u*Math.PI)*(.075+.16*run);fp=lerp(.62,-.30,smooth(u))}
    const tuck=o.tuck==null?(S>0?.02:-.05):o.tuck,kneeZ=P.wp[it].z+L.tl*.985,floorY=P.ank,hang=hipSit-L.sl*.985,sy=Math.max(floorY,hang),swing=hang>floorY+.02?Math.sin(st.t*2.1+S)*.05:0;
    T1.set(lerp(S*P.hx*.86,S*(P.hx*1.02+(o.wide||0)),1-w)*1,P.ank+fy*w,fz*w+.0);T1.x=lerp(T1.x,S*P.hx*.62,w*.6);T1.y+=(o.up||0)*1.1;T1.z-=(o.up||0)*.25;
    T2.set(S*(P.hx*1.12+(o.wide||.012)),sy,kneeZ+tuck+swing);T1.lerp(T2,ks);if(k>0&&k<1)T1.y=Math.max(T1.y,P.ank);
    pole.set(S*lerp(.10,.10+(o.wide||0),ks),ks*.55,1);limb(P,it,is,T1,pole,L.tl,L.sl,L.th,L.sh,L.ln);place(P,fo);euler(q,lerp(fp*w,sy>floorY+.02?.35:0,ks),S*lerp(.13,.10,ks),0);put(P,fo,q);place(P,fo+1);euler(q,fp>0?-fp*w*.1:0,S*.13,0);put(P,fo+1,q)}
  /* arms */
  for(const s of 'LR'){const L=P.L[s],S=L.S,ic=B['clav'+s],ia=B['arm'+s],ie=B['fore'+s],iw=B['twist'+s],ih=B['hand'+s];place(P,ic);put(P,ic,q.copy(chestQ));place(P,ia);const A=P.wp[ia],ar=P.arm,c=Math.sin((st.ph+(S>0?.5:0))*2*Math.PI-.3);
    /* standing or walking: beside the body, swinging */
    const an=c*.42*w*walkA*(1+.5*run)+.06,be=.24+.18*w+1.15*run*w;T1.set(A.x+S*(.075+.02*(1-w))*ar/.5,A.y-Math.cos(an)*L.ul-Math.cos(an+be)*L.ll,A.z+Math.sin(an)*L.ul+Math.sin(an+be)*L.ll);pole.set(S*.35,-.1,-1);F1.set(-S*.10,-1,.18+Math.sin(an+be)*.9);N1.set(-S,-.12,-.15);let cu=.42+.5*run,cv=.45+.6*run;
    const h=o.hold||'lap',hipY=hpos.y,z0=P.wp[B['thigh'+s]].z,kn=L.tl;let g=0;
    const hold=h==='read'||h==='phone',m=h==='side'?0:hold?Math.max(ks,o.carry===0?0:.0+ks):ks;
    if(m>0){T2.set(S*P.hx*1.05,hipY+.055*ar/.5+.012,z0+kn*.60);T3.copy(T2);F1.lerp(a3.set(-S*.42,-.22,1),m);N1.lerp(a3.set(-S*.10,-1,-.12),m);cu=lerp(cu,.28,m);cv=lerp(cv,.34,m);let px=S*.55,py=-.35,pz=-.75;
      if(h==='lap'&&o.clasp){T2.set(S*.045,hipY+.075+(S>0?.018:0),z0+kn*.42);a3.set(-S*1,-.25,.55);F1.lerp(a3,m);N1.set(-S*.25,-1,-.1)}
      if(h==='read'){T2.set(S*.135,hipY+.20*ar/.5,z0+kn*.58);F1.set(-S*.35,.35,1);N1.set(-S*.55,.75,-.55);cu=.55;cv=.75;px=S*.8;py=-1;pz=-.2}
      if(h==='phone'){if(S<0||o.two){T2.set(S*.035,hipY+.235*ar/.5,z0+kn*.50);F1.set(-S*.25,.75,.75);N1.set(-S*.35,.55,-.80);cu=.55;cv=.85;px=S*.8;py=-1;pz=-.2}}
      if(h==='write'){const d=(o.desk||.735)+.035;T2.set(S*(S<0?.13:.17),d+(S<0?.012:0),P.wp[2].z+ar*.70+(S<0?Math.sin(st.t*3.1)*.012:0));if(S<0)T2.x+=Math.sin(st.t*7.3)*.004+((st.t*.055)%1)*.10-.05;F1.set(-S*.55,-.10,1);N1.set(S<0?.55:-.05,-1,-.05);cu=S<0?.75:.22;cv=S<0?.8:.28;px=S*1;py=-.25;pz=-.25}
      T1.lerp(T2,m);pole.lerp(a3.set(px,py,pz),m)}
    if(o.talk&&(S<0||o.both)){/* a hand that moves while they talk */const v=o.talk*(.5+.5*Math.sin(st.t*.9+1)),x=Math.sin(st.t*2.7)*.5+Math.sin(st.t*4.1)*.3;T2.set(S*(.20+.05*x),A.y-.30*ar/.5+.05*x,A.z+.27*ar/.5+.03*Math.sin(st.t*3.3));T1.lerp(T2,v*.85);F1.lerp(a3.set(-S*.35,.35+.3*x,1),v);N1.lerp(a3.set(-S*.8,-.15,-.55),v);cu=lerp(cu,.3,v);cv=lerp(cv,.3,v)}
    if(o.reach&&S===(o.reach.s||-1)){T1.lerp(T2.set(o.reach.x,o.reach.y,o.reach.z),o.reach.k==null?1:o.reach.k);if(o.reach.fist){cu=1.0;cv=1.25;F1.set(-S*.9,.2,.4);N1.set(0,-.15,1)}pole.set(S*.7,-1,-.2)}
    /* ease towards the new place, so changes never snap */
    const e=P['e'+s]||(P['e'+s]={t:T1.clone(),f:F1.clone(),n:N1.clone(),c:cu,v:cv}),kq=dt?1-Math.exp(-dt*(w>.3?30:11)):1;e.t.lerp(T1,kq);e.f.lerp(F1.normalize(),kq);e.n.lerp(N1.normalize(),kq);e.c+=(cu-e.c)*kq;e.v+=(cv-e.v)*kq;T1.copy(e.t);
    limb(P,ia,ie,T1,pole,L.ul,L.ll,L.up,L.lo,L.an);
    aim(hq,L.fi,L.palm,e.f,e.n);/* half of the wrist's twist happens along the forearm */
    fq.copy(P.wq[ie]).invert().multiply(hq);a3.copy(L.lo).normalize();const dt2=a3.x*fq.x+a3.y*fq.y+a3.z*fq.z;fq.set(a3.x*dt2,a3.y*dt2,a3.z*dt2,fq.w).normalize();if(fq.w<0)fq.set(-fq.x,-fq.y,-fq.z,-fq.w);q1.identity().slerp(fq,.55);
    place(P,iw);put(P,iw,q.copy(P.wq[ie]).multiply(q1));place(P,ih);put(P,ih,hq);
    /* fingers curl towards the palm */
    a3.crossVectors(L.fi,L.palm).normalize();q0.setFromAxisAngle(a3,e.c);P.bones[B['fA'+s]].quaternion.copy(q0);q0.setFromAxisAngle(a3,e.v*1.15);P.bones[B['fB'+s]].quaternion.copy(q0);q0.setFromAxisAngle(a3,e.c*.35);P.bones[B['thA'+s]].quaternion.copy(q0);P.bones[B['thB'+s]].quaternion.copy(q0)}
  /* face */
  st.blink-=dt;const bl=st.blink<0?smooth(1-Math.abs(st.blink+.09)/.09):0;if(st.blink<-.18)st.blink=1.6+Math.random()*3.8;const mt=o.talk&&o.voice!==false?(.22+.78*Math.abs(Math.sin(st.t*11+Math.sin(st.t*6.3)*2)))*o.talk*(.6+.4*Math.sin(st.t*3.7)):0;st.mouth+=(mt-st.mouth)*Math.min(1,dt*20);
  P.u.uFace.value.set(Math.max(bl,st.sleep>.5?1:0,clamp(st.pitch*.75-.08,0,.36)),st.mouth*.85,o.look?.75:.15)}
return{person,file,preload:ids=>ids.forEach(file),B,dispose(){over=true;all.forEach(P=>P.dispose());files.forEach(e=>{if(e.data)e.data.geo.forEach(g=>g.dispose());if(e.map){e.map.dispose();if(e.map.image&&e.map.image.close)e.map.image.close()}});files.clear()}}};
})();
