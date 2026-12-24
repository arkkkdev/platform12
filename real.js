/* Platform 12: what both trains are drawn with. The carriages, their light, the glass with rain on it, and the city outside.
   P12Real(T, {low, style}) gives the pieces; metro.js and train.js put them together. How it stays quick:
   - A carriage is one mesh. Its light was worked out in advance (real/<name>_lm.webp), so there are no shadow maps and no light sources.
   - Reflections come from one small picture of the inside, taken when the ride starts (probe) and bent to fit the box of the carriage.
   - The city is real geometry, drawn live every frame into a smaller picture (outside.draw), which the window glass then looks at.
     All of it is instanced, so the whole city is about 15 draw calls. It scrolls in the vertex shaders: nothing is moved from here.
   Files: real/, built with Blender from the scripts kept with the project. Anything that lives only on the graphics card is made again in probe(). */
(function(){
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'')+'real/',VER='?v=2';
const LOOP=2880;/* metres after which everything outside repeats. Every spacing below divides it. */
const G='-6.2';/* the street, seen from a train floor at 0 */
const unzip=async b=>{const h=new Uint8Array(b,0,2);if(h[0]!==31||h[1]!==139)return b;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
/* a second try goes past the browser's own copy, in case that one is broken */
const get=(f,k)=>{const one=o=>fetch(BASE+f+VER,o).then(r=>{if(!r.ok)throw new Error(f);return r[k]()});return one().catch(()=>one({cache:'reload'}))};
window.P12Real=function(T,o){
const low=!!o.low,trash=[],bin=x=>(trash.push(x),x),C=h=>new T.Color(h).convertSRGBToLinear(),V=(x,y,z)=>new T.Vector3(x,y,z);
let seed=o.seed||7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},pick=a=>a[Math.floor(rnd()*a.length)];
const st=o.style||{},sky=(st.space?['#010207','#03060f','#050a18']:st.sky||['#060a1e','#14204a','#3f3260']).map(C);
/* one set of values for every shader */
const u={uLight:{value:V(1,1,1)},uGain:{value:V(1,1,1)},uLamp:{value:1},uProbe:{value:0},uTile:{value:low?256:512},uT:{value:0},uDist:{value:0},uSpeed:{value:0},uLane:{value:new T.Vector4()},uCube:{value:null},uTiles:{value:null},uOut:{value:null},uSoft:{value:null},uVP:{value:new T.Matrix4()},uRes:{value:new T.Vector2(1,1)},uDoor:{value:0},uGo:{value:new T.Vector2(...(o.doors||[1,0]))},uPf:{value:-999},
  uLen:{value:o.step},uHalf:{value:V(o.hw,o.ch,o.hl)},uWin:{value:o.win.map(w=>new T.Vector2(...w))},uWinY:{value:new T.Vector2(...o.winY)},uSweep:{value:st.space?0:1},uFull:{value:1},uHunt:{value:0},uHL:{value:Array.from({length:7},()=>new T.Vector4())},
  uSkyA:{value:sky[0]},uSkyB:{value:sky[1]},uSkyC:{value:sky[2]},uDusk:{value:st.id==='you'?1:0},uMoon:{value:st.moon?1:0}};
/* ---- light from the lamps along the track, coming in through the windows and wandering over everything inside ---- */
const SWEEP=`
uniform vec3 uHalf;uniform vec2 uWin[NWIN];uniform vec2 uWinY;uniform float uDist,uLen,uSweep,uHunt;uniform vec4 uHL[7];
/* Ghost Hour (ghosthour.js): six lanterns, and the one he carries. Outside a hunt this costs one comparison */
vec3 hunt(vec3 P,vec3 N){vec3 e=vec3(0.);if(uHunt<.01)return e;for(int i=0;i<7;i++){vec4 l=uHL[i];vec3 d=l.xyz-P;float r2=dot(d,d),f=max(1.-r2/72.,0.);e+=(i==6?vec3(1.,.13,.06):vec3(1.,.60,.27))*(l.w*f*f*(.12+.88*max(dot(N,d)/sqrt(r2+.0001),0.))/(r2+.22));}return e;}
float slot(float v,float c,float h,float s){return 1.-smoothstep(h-s,h+s,abs(v-c));}
vec3 sweep(vec3 P,vec3 N){vec3 e=vec3(0.),h=hunt(P,N);if(uSweep<.01)return h;for(int i=0;i<2;i++){float s=i==0?1.:-1.,off=i==0?12.:0.;
  float zl=P.z-(mod(P.z-uDist-off+12.,24.)-12.);vec3 d=vec3(s*3.75,3.25,zl)-P;float t=(s*uHalf.x-P.x)/d.x;float r2=dot(d,d);vec3 l=d/sqrt(r2);float nl=dot(N,l);if(nl<=0.||t<=0.||t>=1.)continue;float id=mod(floor((P.z-uDist-off+12.)/24.),120.),hu=fract(sin(id*12.9898+s)*437.585);vec3 lc=hu<.60?vec3(1.,.80,.56):hu<.74?vec3(1.25,.22,.62):hu<.88?vec3(.22,.86,1.2):vec3(.70,.34,1.3);
  float y=P.y+d.y*t,z=P.z+d.z*t,sf=.015+.05*t;z=abs(z-floor(z/uLen+.5)*uLen);float w=0.;for(int k=0;k<NWIN;k++)w=max(w,slot(z,uWin[k].x,uWin[k].y,sf));
  e+=lc*(nl*w*slot(y,uWinY.x,uWinY.y,sf)*5.5/(r2+.8));}return h+e*uSweep;}`;
const DEF={NWIN:o.win.length};
/* ================= SURFACES INSIDE ================= */
/* [colour, roughness, metal, tile, repeats a metre, depth of the relief, strength of the tile's colour] tiles: 0 paint 1 vinyl 2 cloth 3 wood 4 boards 5 steel 6 carpet */
function surface(mesh,look,extra){const A=mesh.mats.map(n=>{const m=look[n]||['#808080',.6,0,0,2,.2,1],c=C(m[0]);return new T.Vector4(c.r,c.g,c.b,m[1])}),B=mesh.mats.map(n=>{const m=look[n]||[];return new T.Vector4(m[2]||0,m[3]||0,m[4]||2,m[5]==null?.2:m[5])}),K=mesh.mats.map(n=>/^seat/.test(n)?1:/^(floor|plank|runner)$/.test(n)?2:/^light$|^shade$/.test(n)?3:0);
  const m=new T.ShaderMaterial({defines:{...DEF,NMAT:A.length},uniforms:{...u,uLM:{value:mesh.lm},uScale:{value:mesh.scale},uLo:{value:V(...mesh.lo)},uSz:{value:V(...mesh.sz)},uA:{value:A},uB:{value:B},uK:{value:K},uSeat:{value:extra.seat},uSeatS:{value:extra.seatS||2.5},uShift:{value:extra.slide?1:0},uGlow:{value:V(...(extra.glow||[1,1,1]))},uZ:{value:0}},
    vertexShader:`invariant gl_Position;attribute vec4 aM;attribute vec2 aL;uniform vec3 uLo,uSz;uniform vec4 uA[NMAT],uB[NMAT];uniform float uK[NMAT];uniform vec2 uGo;uniform float uDoor,uShift;varying vec3 vP,vN;varying vec2 vL;flat varying vec4 vA,vB;flat varying float vK;
void main(){vec3 p=uLo+aM.xyz*uSz;int i=int(aM.w*65535.+.5);vA=uA[i];vB=uB[i];vK=uK[i];vL=vec2(aL.x,1.-aL.y);vN=normalize(normal);
if(uShift>.5){float d=p.z-floor(p.z/uGo.x+.5)*uGo.x;p.z+=sign(d)*uDoor*uGo.y;p.x+=min(1.,uDoor*8.)*.045;}
vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`precision highp sampler2DArray;varying vec3 vP,vN;varying vec2 vL;flat varying vec4 vA,vB;flat varying float vK;uniform sampler2D uLM,uSeat;uniform sampler2DArray uTiles;uniform samplerCube uCube;uniform vec3 uLight,uGlow;uniform float uScale,uSeatS,uLamp,uProbe,uTile,uFull;uniform sampler2D uSoft;uniform mat4 uVP;`+SWEEP+`
void main(){vec3 N=normalize(vN);if(vK>2.5){gl_FragColor=vec4(uGlow*vA.rgb*uLamp,1.);}else{
  vec3 a=abs(N),dx=dFdx(vP),dy=dFdy(vP),ax,ay;vec2 q,gx,gy;
  if(a.y>max(a.x,a.z)){q=vP.zx;gx=dx.zx;gy=dy.zx;ax=vec3(0,0,1);ay=vec3(1,0,0);}else if(a.x>a.z){q=vP.zy;gx=dx.zy;gy=dy.zy;ax=vec3(0,0,1);ay=vec3(0,1,0);}else{q=vP.xy;gx=dx.xy;gy=dy.xy;ax=vec3(1,0,0);ay=vec3(0,1,0);}
  /* the level of detail is worked out here: plain lookups cost a fraction of textureGrad and of sharpened (anisotropic) ones */
  float l1=length(gx),l2=length(gy),ld=log2(max(mix(min(l1,l2),max(l1,l2),.4),1e-6)*uTile);
  vec3 t=textureLod(uTiles,vec3(q*vB.z,vB.y),ld+log2(vB.z)).rgb,g=textureLod(uTiles,vec3(q*.23,7.),ld-2.12).rgb;
  vec3 alb=vA.rgb*clamp(t.b*2.,0.,2.);float ro=vA.a,me=vB.x;
  if(vK>.5&&vK<1.5)alb=texture2D(uSeat,q*uSeatS).rgb*(.35+1.3*t.b);
  N=normalize(N+(ax*(t.r-.5)+ay*(t.g-.5))*-2.*vB.w);
  alb*=vK>1.5?.90+.2*g.g:.965+.07*g.g;vec3 n1=dFdx(vN),n2=dFdy(vN);float nd=sqrt(dot(n1,n1)+dot(n2,n2));/* how much it curves within a pixel */ro=clamp(ro+(g.g-.5)*.22+(g.b-.5)*.06+min(nd*.32,.45),.05,1.);
  if(vK>1.5&&vB.y>.5&&vB.y<1.5){/* a floor people have walked rain into */float wet=smoothstep(.50,.72,g.r*.65+g.g*.35)*smoothstep(1.25,.5,abs(vP.x));ro=mix(ro,.07,wet*.85);alb*=1.-.28*wet;N=normalize(mix(N,vec3(0,1,0),wet));}
  /* rails and edges narrower than a pixel or two would sparkle, so their reflections blur as they get small on screen. Not the floor */
  float fine=vK>1.5?0.:3.5*smoothstep(.0008,.0045,max(length(dx),length(dy)));
  vec3 lm=texture2D(uLM,vL).rgb;vec3 E=lm*lm*uScale;float Lu=dot(E,vec3(.33));E=E*uLight+vec3(.0025,.0035,.005);
  vec3 S=sweep(vP+N*.004,N);E+=S*(uHunt>.01?clamp(Lu*1.6,.14,.34)*1.3*(1.-.8*smoothstep(.5,1.4,Lu)):clamp(Lu*1.6,.15,1.));
  vec3 I=normalize(vP-cameraPosition),R=reflect(I,N);float nv=clamp(-dot(I,N),0.,1.);
  /* the reflection picture was taken from one point: find where this ray meets the walls, and look there */
  float zc=vP.z-floor(vP.z/uLen+.5)*uLen;vec3 p=vec3(vP.x,vP.y,zc),t1=(vec3(uHalf.x,uHalf.y,uHalf.z)-p)/R,t2=(vec3(-uHalf.x,0.,-uHalf.z)-p)/R,tm=max(t1,t2);float d=max(min(min(tm.x,tm.y),tm.z),0.);vec3 h=p+R*d-vec3(0.,1.3,0.);
  vec3 sp=textureLod(uCube,vec3(h.x,h.y,h.z),ro*ro*2.+ro*4.6+max(min(nd*4.,3.),fine)).rgb*uLight;
  /* where the ray meets a window it finds the city as it is right now, so signs and lamps slide across the floor and the tables */
  if(uFull>.5&&uProbe<.5&&me<.5&&ro<.62&&tm.x<tm.y&&tm.x<tm.z){float ws=0.,az=abs(p.z+R.z*d),wf=.03+ro*.35;for(int k=0;k<NWIN;k++)ws=max(ws,slot(az,uWin[k].x,uWin[k].y,wf));ws*=slot(p.y+R.y*d,uWinY.x,uWinY.y,wf);
    vec4 q4=uVP*vec4(vP+R*d,1.);if(ws>.01&&q4.w>.05){vec2 su=q4.xy/q4.w*.5+.5,ed=smoothstep(vec2(-.25),vec2(.05),su)*smoothstep(vec2(1.25),vec2(.95),su);sp=mix(sp,texture2D(uSoft,clamp(su,.01,.99)).rgb*2.6*(1.-.988*uHunt),ws*ed.x*ed.y);}}
  sp=mix(sp,textureLod(uCube,vec3(N.x,N.y,N.z),6.).rgb*uLight,fine*.22);
  vec3 F0=mix(vec3(.04),alb,me),F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);float so=clamp(Lu*1.8,0.,1.);
  vec3 c=alb*(1.-me)*E+(sp+S*.25*me)*F*so;
  if(uProbe>.5)c=alb*E;/* while the reflection picture is taken there is nothing to reflect yet: bare metal counts as light grey paint */
  gl_FragColor=vec4(c,1.);}
#include <tonemapping_fragment>
#include <encodings_fragment>
}`});m.side=extra.two?T.DoubleSide:T.FrontSide;return bin(m)}
/* ---- a carriage from its file ---- */
async function carriage(name,scale){const [b,im]=await Promise.all([get(name+'.bin','arrayBuffer').then(unzip),get(name+'_lm.webp','blob').then(b=>createImageBitmap(b,{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none',...(low?{resizeWidth:1024,resizeHeight:1024,resizeQuality:'high'}:{})}))]);
  const hl=new DataView(b).getUint32(0,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl)));let at=4+hl;const take=(A,n)=>{const a=new A(b,at,n);at+=a.byteLength;return a},n=j.n,P=new T.BufferAttribute(take(Uint16Array,n*4),4,true),N=new T.BufferAttribute(take(Int8Array,n*4),4,true),U=new T.BufferAttribute(take(Uint16Array,n*2),2,true),I=new T.BufferAttribute(take(Uint32Array,j.cnt.reduce((a,b)=>a+b)),1),far=new T.BufferAttribute(take(Uint32Array,j.far),1);
  const lm=new T.Texture(im);lm.flipY=false;lm.generateMipmaps=true;lm.minFilter=T.LinearMipmapLinearFilter;lm.anisotropy=2;lm.needsUpdate=true;bin(lm);let s=0;const parts={};
  j.groups.forEach((g,i)=>{const q=new T.BufferGeometry();q.setAttribute('position',P);q.setAttribute('aM',P);q.setAttribute('normal',N);q.setAttribute('aL',U);q.setIndex(I);q.setDrawRange(s,j.cnt[i]);s+=j.cnt[i];q.boundingSphere=new T.Sphere(V(j.lo[0]+j.sz[0]/2,j.lo[1]+j.sz[1]/2,j.lo[2]+j.sz[2]/2),Math.hypot(...j.sz)/2);parts[g]=bin(q)});
  const q=parts.solid.clone();q.setIndex(far);q.setDrawRange(0,j.far);q.boundingSphere=parts.solid.boundingSphere.clone();parts.far=bin(q);
  return{parts,mats:j.mats,lo:j.lo,sz:j.sz,lm,scale,close(){im.close&&im.close()}}}
/* the fine relief of paint, cloth, wood and steel: eight pictures in one */
/* puts a carriage in the scene at z. The ones you are not in are drawn with far fewer triangles: see(z) says where the eye is */
const cars=[];function stand(scene,c,z,of){const m={};for(const k in c.parts){const e=m[k]=new T.Mesh(c.parts[k],of(k));e.position.z=z;scene.add(e)}m.far.visible=false;cars.push([z,m]);
  /* the carriage you are in: depth first, so what is hidden behind a seat is never lit */
  const d=m.pre=new T.Mesh(c.parts.solid,wall(c));d.material.colorWrite=false;d.renderOrder=-50;d.position.z=z;scene.add(d);
  const w=new T.Mesh(c.parts.far,wall(c));w.position.z=z;w.frustumCulled=true;walls.push(w)}
/* the train itself, as a dark shape in front of the city, so nothing behind its walls has to be worked out */
const walls=[],wall=c=>bin(new T.ShaderMaterial({uniforms:{uLo:{value:V(...c.lo)},uSz:{value:V(...c.sz)}},vertexShader:'invariant gl_Position;attribute vec4 aM;uniform vec3 uLo,uSz;void main(){vec4 w=modelMatrix*vec4(uLo+aM.xyz*uSz,1.);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'void main(){gl_FragColor=vec4(.012,.016,.022,1.);}'}));
function see(z){cars.forEach(([c,m])=>{const n=Math.abs(z-c)<o.hl+2.5;m.solid.visible=m.pre.visible=n;m.far.visible=!n})}
async function tiles(){const im=await createImageBitmap(await get('tiles.webp','blob'),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),S=low?256:512,c=document.createElement('canvas');c.width=S;c.height=S*8;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,S,S*8);im.close&&im.close();const t=new T.DataArrayTexture(new Uint8Array(x.getImageData(0,0,S,S*8).data.buffer),S,S,8);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=1;t.needsUpdate=true;u.uTiles.value=bin(t)}
/* ================= GLASS ================= */
/* q: [x, y, z, length, height, side, slides]. Panes show the picture of the city, bent by the drops, with the lit carriage mirrored in front of it. */
function glass(q){const p=[],uv=[],n=[],k=[],ix=[];q.forEach(([x,y,z,l,h,s,sl,end],i)=>{const b=p.length/3;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,e])=>{end?p.push(x+a*l/2,y+e*h/2,z):p.push(x,y+e*h/2,z+a*l/2);uv.push(a*l/2+i*3.7,y+e*h/2);end?n.push(0,0,-s):n.push(-s,0,0);k.push(sl||0)});ix.push(b,b+1,b+2,b,b+2,b+3)});
  const g=bin(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('aS',new T.Float32BufferAttribute(k,1));g.setIndex(ix);
  const m=bin(new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...u,uWet:{value:st.space?0:1}},vertexShader:'attribute float aS;uniform vec2 uGo;uniform float uDoor;varying vec3 vP,vN;varying vec2 vU;void main(){vec3 p=position;p.z+=aS*uDoor*uGo.y;p.x+=abs(aS)*min(1.,uDoor*8.)*.045;vU=uv;vN=normal;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:`varying vec3 vP,vN;varying vec2 vU;uniform sampler2D uOut,uSoft;uniform samplerCube uCube;uniform vec2 uRes;uniform vec3 uLight,uHalf;uniform float uT,uSpeed,uLen,uWet,uFull,uHunt;
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
/* xy: which way a drop bends the view. z: how much of a drop is here */
vec3 beads(vec2 p,float s,float t,float dens,float px){vec2 c=p/s,id=floor(c);vec3 h=h3(id);vec2 d=fract(c)-.5-(h.xy-.5)*.6;float life=fract(h.z*7.+t*(.015+.04*h.x)),r=(.07+.12*h.z*h.z)*smoothstep(0.,.08,life)*smoothstep(1.,.75,life)*step(h.x,dens);d.y*=.84;d.x*=1.+.25*sin(h.y*40.);float l=length(d);float m=(1.-smoothstep(r*.68,r+.001,l))*smoothstep(1.2,3.,r*s/px);return vec3(d/max(r,.02)*m,m);}
vec3 runs(vec2 p,float s,float t,float lean){/* drops that run down, pushed back by the wind of the ride */p.x-=p.y*-lean;vec2 c=vec2(p.x/s,p.y/(s*7.));float col=floor(c.x);vec3 hc=h3(vec2(col,3.));c.y+=hc.x*9.+t*(.16+.30*hc.y);float id=floor(c.y);vec3 h=h3(vec2(col,id));if(h.z>.30)return vec3(0.);
  float f=fract(c.y),x=fract(c.x)-.5-(h.x-.5)*.5-sin(p.y*38.+h.y*40.)*.07*(1.-0.);float hy=.18+.10*sin(t*.9+h.x*6.),dy=(f-hy)*7.;vec2 d=vec2(x,dy);float r=.13+.09*h.y;float l=length(d*vec2(1.,dy>0.?.62:1.));float m=1.-smoothstep(r*.7,r,l);
  float tr=(1.-smoothstep(.02,.06,abs(x)))*smoothstep(hy,hy+.02,f)*(1.-smoothstep(.35,1.,f));float bd=(1.-smoothstep(.2,.5,abs(fract(p.y/s*2.3+h.y)-.5)*1.6));tr*=.45+.55*bd;return vec3(d/r*m+vec2(x*14.*tr,0.),max(m,tr*.7));}
void main(){vec2 uv=gl_FragCoord.xy/uRes;vec3 I=vP-cameraPosition;float dist=length(I);I/=dist;vec3 N=normalize(vN);if(dot(N,I)>0.)N=-N;
  vec3 w=vec3(0.);float fd=(1.-smoothstep(1.6,7.,dist))*uWet;float lean=uSpeed*1.25;
  if(fd>0.){float px=dist*1.4/uRes.y;w=beads(vU,.026,uT,.55,px)*.8;vec3 b=vec3(0.);if(uFull>.5)b=beads(vU+7.3,.055,uT*.7,.40,px);w=b.z>w.z?b:w;b=runs(vU,.052,uT*(1.+uSpeed),lean);w=b.z>.2?b:w;w*=fd;}
  vec2 bend=w.xy*vec2(uRes.y/uRes.x,1.)*(-.045/max(dist,.6));
  vec3 c=texture2D(uOut,clamp(uv+bend,.002,.998)).rgb*(1.-.20*w.z*smoothstep(.3,1.,length(w.xy)));
  /* light spreads in wet glass */vec3 sf=texture2D(uSoft,uv+bend*.5).rgb;c+=max(sf-.03,0.)*(.24+.20*uWet);
  float nv=clamp(-dot(I,N),0.,1.),F=.045+.80*pow(1.-nv,5.);vec3 R=reflect(I,normalize(N+vec3(0.,-w.y,w.x)*.25));float zc=vP.z-floor(vP.z/uLen+.5)*uLen;vec3 p=vec3(vP.x,vP.y,zc),t1=(uHalf-p)/R,t2=(vec3(-uHalf.x,0.,-uHalf.z)-p)/R,tm=max(t1,t2);float d=max(min(min(tm.x,tm.y),tm.z),0.);vec3 h=p+R*d-vec3(0.,1.3,0.);
  vec3 r=textureLod(uCube,h,.6).rgb*uLight;
#ifdef TONE_MAPPING
r=toneMapping(r);
#endif
c=c*(1.-F)*(1.-.988*uHunt)+r*F*1.25*(1.-.5*w.z)+uLight*.0035;
  gl_FragColor=vec4(c,1.);
#include <encodings_fragment>
}`}));const e=new T.Mesh(g,m);e.frustumCulled=false;e.renderOrder=1;return e}
/* the open doorways: the same picture, wherever nothing else was drawn */
function backdrop(){const g=bin(new T.PlaneGeometry(2,2)),m=bin(new T.ShaderMaterial({uniforms:u,depthWrite:false,vertexShader:'void main(){gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:'uniform sampler2D uOut,uSoft;uniform vec2 uRes;uniform float uHunt;void main(){vec2 q=gl_FragCoord.xy/uRes;gl_FragColor=vec4((texture2D(uOut,q).rgb+max(texture2D(uSoft,q).rgb-.03,0.)*.5)*(1.-.988*uHunt),1.);\n#include <encodings_fragment>\n}'}));const e=new T.Mesh(g,m);e.frustumCulled=false;e.renderOrder=2;return e}
/* ================= THE CITY ================= */
const CITY=`precision highp sampler2DArray;
uniform float uT,uDist,uDusk,uPf,uMoon;uniform vec4 uLane;uniform vec3 uSkyA,uSkyB,uSkyC;uniform sampler2DArray uTiles;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 nz(vec2 p){return texture(uTiles,vec3(p,7.)).rgb;}
vec3 shop(float z,float s){float c=mod(z,480.)/8.,a=floor(c),f=smoothstep(.2,.8,fract(c));float h0=h11(a+s*77.+100.),h1=h11(mod(a+1.,60.)+s*77.+100.);
  #define PAL(h) (h<.45?vec3(1.,.66,.36):h<.70?vec3(.72,.90,1.):h<.80?vec3(1.,.28,.30):h<.88?vec3(.25,.72,1.):vec3(.06))
  return mix(PAL(h0),PAL(h1),f);}
vec3 neon(float h){return h<.28?vec3(1.,.10,.42):h<.55?vec3(.08,.72,1.):h<.72?vec3(1.,.46,.08):h<.88?vec3(.50,.18,1.):vec3(.12,1.,.52);}
vec3 amb(vec3 N){return mix(uSkyC*.55+vec3(.030,.022,.016),mix(uSkyB,uSkyC,.5)*1.1,N.y*.5+.5)*(1.+uDusk*1.6);}
/* light in the street: lamps every 24 m on both sides, and the glow of the shops */
vec3 city(vec3 P,vec3 N){vec3 e=amb(N);float s=P.x>0.?1.:-1.,off=s>0.?0.:12.;float zl=P.z-(mod(P.z-uDist-off+12.,24.)-12.);
  vec3 d=vec3(s*11.4,${G}+7.1,zl)-P;float r2=dot(d,d);vec3 l=d/sqrt(r2);e+=vec3(1.,.74,.46)*(44.*max(dot(N,l),0.)*smoothstep(.10,.62,l.y)/(r2+2.));
  float dx=max(15.6-abs(P.x),0.),up=max(P.y-(${G})-3.,0.);vec3 q=normalize(vec3(s*(dx+.4),${G}+2.2-P.y,0.));float w=.5+.5*dot(N,q);e+=shop(P.z-uDist,s)*(1.0*w*w/(1.+.10*dx*dx+.05*up*up));
  /* lamps on the viaduct */
  float o2=s>0.?12.:0.;zl=P.z-(mod(P.z-uDist-o2+12.,24.)-12.);d=vec3(s*3.4,3.25,zl)-P;r2=dot(d,d);l=d/sqrt(r2);e+=vec3(1.,.80,.56)*(6.*max(dot(N,l),0.)*smoothstep(.0,.5,l.y)/(r2+.6));
  return e;}
vec3 hazeC(float y){return mix(uSkyC,uSkyB,smoothstep(-4.,46.,y));}
vec3 haze(vec3 c,vec3 P){float d=length(P-cameraPosition);float f=1.-exp(-d*.0022-d*d*0.9e-5);return mix(c,hazeC(P.y),f);}
float wz(float z,float L){return mod(z+uDist+L*.5,L)-L*.5;}
bool pfHide(vec3 p){return p.x>1.&&p.x<9.&&abs(p.z-uPf)<40.;}
`,END=`
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;
const shader=(v,f,x)=>bin(new T.ShaderMaterial({uniforms:u,vertexShader:CITY+v,fragmentShader:CITY+f+END,...x}));
const inst=(g,n,at)=>{const q=bin(new T.InstancedBufferGeometry());q.index=g.index;for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);for(const k in at)q.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(at[k]),at[k].length/n));q.instanceCount=n;return q};
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
/* joins [geometry, colour, glow] */
function join(l){const n=l.reduce((a,[g])=>a+(g.index?g.index.count:g.attributes.position.count),0),p=new Float32Array(n*3),q=new Float32Array(n*3),c=new Float32Array(n*4);let i=0;l.forEach(([g,col,gl])=>{const h=g.index?g.toNonIndexed():g,k=h.attributes.position.count,cc=C(col);p.set(h.attributes.position.array,i*3);q.set(h.attributes.normal.array,i*3);for(let j=0;j<k;j++)c.set([cc.r,cc.g,cc.b,gl||0],(i+j)*4);i+=k});const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('normal',new T.BufferAttribute(q,3));b.setAttribute('aC',new T.BufferAttribute(c,4));return b}
const bx=(w,h,d,x,y,z)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);return g},cy=(r,h,x,y,z,r2)=>{const g=new T.CylinderGeometry(r2||r,r,h,8);g.translate(x,y,z);return g};
function outside(){const S=new T.Scene();let drops=null;const put=(g,m,ro)=>{const e=new T.Mesh(g,m);e.frustumCulled=false;e.renderOrder=ro||0;S.add(e);return e};
  /* sky, or the view from orbit */
  put(bin(new T.PlaneGeometry(2,2)),shader('varying vec2 vQ;varying vec3 vD;uniform mat4 uInv;void main(){vQ=position.xy;vec4 a=inverse(projectionMatrix)*vec4(position.xy,1.,1.);vD=transpose(mat3(viewMatrix))*(a.xyz/a.w);gl_Position=vec4(position.xy,1.,1.);}',
    st.space?`varying vec3 vD;void main(){vec3 d=normalize(vD),c=vec3(.0006,.0008,.002);vec3 q=d*170.,id=floor(q);float h=h21(id.xy+id.z*17.3);if(h>.988){float k=length(fract(q)-.5);c+=vec3(1.,.95,.88)*smoothstep(.35,.0,k)*(h-.988)*110.;}c+=vec3(.05,.045,.07)*pow(nz(d.zy*.4+.3).r,5.);
      /* the Earth, below and to the side */vec3 o=vec3(0.,-1.32,0.);float b=dot(d,o),k=b*b-dot(o,o)+1.;float lim=length(cross(d,o));if(k>0.&&b>0.){float t=b-sqrt(k);vec3 n=normalize(d*t-o);vec2 uv=vec2(atan(n.x,n.y),n.z+uDist*.00035);vec3 a=nz(uv*.9),a2=nz(uv*3.1+.2),a3=nz(uv*8.);float land=smoothstep(.52,.58,a.r*.7+a2.g*.3),day=smoothstep(-.25,.5,dot(n,normalize(vec3(.75,.55,-.3))));vec3 g=mix(vec3(.010,.045,.13),mix(vec3(.05,.09,.03),vec3(.20,.15,.08),a2.r),land);float cl=smoothstep(.48,.78,nz(uv*2.+vec2(.4,uT*.0004)).g*.6+a3.g*.4);g=mix(g,vec3(.75),cl);g*=.02+1.5*day;g+=vec3(1.,.62,.25)*land*(1.-day)*(1.-cl)*pow(a3.b,6.)*3.;float fr=pow(1.-max(-dot(d,n),0.),3.);c=g+vec3(.18,.45,1.)*fr*(.08+1.1*day);}
      else c+=vec3(.16,.42,1.)*exp(-(lim-1.)*38.)*.5;gl_FragColor=vec4(c,1.);`
    :`varying vec3 vD;void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec2 p=d.zx/(y+.16)*.022;p.x-=uDist*.00012;float a=nz(p+uT*.0002).g,b=nz(p*3.1-uT*.0005).g;float cl=smoothstep(.36,.72,a*.68+b*.32);
      vec3 c=mix(uSkyB,uSkyA,smoothstep(.02,.55,y));c=mix(uSkyC,c,smoothstep(0.,.20,y));c+=uSkyC*(cl*.55*exp(-y*2.2))*(1.-uMoon*.5);c*=.86+.3*cl;
      if(uMoon>.5){vec3 m=normalize(vec3(-1.,.21,-.12));float k=acos(clamp(dot(d,m),-1.,1.));float mk=smoothstep(.0965,.0925,k);vec3 t=nz(d.zy*2.4+.3);c=mix(c,vec3(1.35,.17,.10)*(.45+.75*smoothstep(.3,.7,t.g*.6+t.r*.4)),mk*(.82+.18*(1.-cl)));c+=vec3(.75,.07,.05)*exp(-max(k-.09,0.)*9.)*.42;}
      gl_FragColor=vec4(c,1.);`,{depthWrite:false,depthTest:false}),-5);
  if(!st.space){
  /* ---- buildings: boxes whose fronts are worked out per pixel, with real depth behind the glass ---- */
  const A=[],B=[],dA=[],dS=[],dC=[],sg=[],su=[],sr=[],ha=[],hb=[],hc=[];
  const box=(x,y,z,w,h,d,c,gl)=>{dA.push(x,y,z);dS.push(w,h,d,gl||0);const q=C(c);dC.push(q.r,q.g,q.b)};
  const halo=(x,y,z,size,L,col,k)=>{ha.push(x,y,z);hb.push(size,L,0);const q=C(col);hc.push(q.r*k,q.g*k,q.b*k)};
  const g0=+G;
  const row=(L,f0,fr,hm,hr,wm,wr,near,gap)=>[-1,1].forEach(s=>{let z=0;while(z<L-wm*.6){let w=Math.min(wm+rnd()*wr,L-z);if(L-z-w<wm*.6)w=L-z;if(rnd()<gap){z+=6+rnd()*8;continue}
    const x=f0+rnd()*fr,h=hm+hr*rnd()*rnd()+(rnd()<.12?hr*.6:0),d=9+rnd()*8+(near<2?0:10),ty=near===0?pick([0,0,1,2,3,3]):pick([0,1,1,2,2,3]),sd=rnd();A.push(s*(x+d/2),z+w/2,w-.12,d);B.push(h,sd,ty,near);
    if(near===0){const X=t=>s*(x-t),zc=z+w/2,fl=Math.floor((h-3.6)/3.2);box(s*(x+d/2),g0+h+.35,zc,d,.7,w-.1,'#4a4844');
      for(let k=0,n=1+rnd()*3;k<n;k++)box(s*(x+1.5+rnd()*(d-3)),g0+h+1.2,z+1.5+rnd()*(w-3),1+rnd()*2,1.4+rnd()*1.4,1+rnd()*2,pick(['#6d6f6e','#8a8780','#55524c']));
      if(rnd()<.35){const a=s*(x+2+rnd()*3),b=z+2+rnd()*(w-4);box(a,g0+h+2.8,b,2.4,2.6,2.4,'#7f7a70');for(const[i,j]of[[1,1],[-1,1],[1,-1],[-1,-1]])box(a+i,g0+h+1.1,b+j,.14,2.2,.14,'#3c3c3c')}
      if(ty===0)for(let f=0;f<fl;f++){const y=g0+3.6+f*3.2;box(X(.55),y+.05,zc,1.1,.16,w-.6,'#8d8a82');if(f%2||rnd()<.5){box(X(1.06),y+1.12,zc,.05,.05,w-.6,'#9a9d9e');for(let k=0,n=Math.floor(w/1.1);k<=n;k++)box(X(1.06),y+.6,z+.32+k*(w-.64)/n,.03,1.0,.03,'#888b8c')}else box(X(1.06),y+.62,zc,.05,1.05,w-.6,pick(['#6b7478','#8c8576','#5a6266']));if(rnd()<.4)box(X(.9),y+1.5,z+1+rnd()*(w-3),.04,.7,1.2,pick(['#b9b2a4','#7a8fa8','#a86a5a','#d8d4ca']))}
      else for(let k=0,n=2+rnd()*5;k<n;k++){const y=g0+4.2+Math.floor(rnd()*Math.max(1,fl))*3.2;box(X(.22),y,z+.9+rnd()*(w-1.8),.36,.66,.9,'#b4b3ab')}
      box(X(.10),g0+h/2+1.5,z+.25,.13,h-3,.13,'#5f5d58');if(rnd()<.6)box(X(.65),g0+3.05,zc,1.3,.09,w*.9,pick(['#6a1a1e','#1b4066','#24532f','#474749','#75521f']));
      /* signs: one along the front, some standing out over the pavement */
      const n=rnd()<.8?1+Math.floor(rnd()*3):0;let y=4.6+rnd()*1.5;const sz=z+1+rnd()*(w-2);for(let k=0;k<n;k++){const sw=.95+rnd()*.5,sh=sw*3.4;if(y+sh>h-.5)break;const ce=Math.floor(rnd()*8);[1,-1].forEach(f=>{sg.push(X(.35+sw/2),g0+y+sh/2,sz+f*.13);sr.push(sw,sh,f,0);su.push(ce,0,1.2+rnd()*.7)});box(X(.35+sw/2),g0+y+sh/2,sz,sw+.1,sh+.1,.22,'#1b1c1f');halo(X(.35+sw/2),g0+y+sh/2,sz,sh*1.5,480,SIGN[ce][1],.055);y+=sh+.4}
      if(rnd()<.8){const sw=Math.min(w*.8,5),ce=Math.floor(rnd()*8);sg.push(X(.22),g0+3.7,zc);sr.push(sw,sw*.22,0,s);su.push(ce,1,1.1+rnd()*.6);box(X(.10),g0+3.7,zc,.2,sw*.22+.12,sw+.12,'#1b1c1f')}
      if(rnd()<.16&&h>14){const ce=Math.floor(rnd()*8);sg.push(X(.3),g0+h+2.2,zc);sr.push(Math.min(w,10),Math.min(w,10)*.22,0,s);su.push(ce,1,1.5);halo(X(.5),g0+h+2.2,zc,9,480,SIGN[ce][1],.06);box(X(-.1),g0+h+1.2,zc,.1,2.4,Math.min(w,10)*.8,'#2a2b2e')}}
    if(near===2&&h>62)halo(s*(x+d/2),g0+h+1.5,z+w/2,3.2,L,'#ff2a18',1.1);z+=w}});
  row(480,15.4,1.8,9,24,8,12,0,.10);row(480,35,9,18,34,11,14,1,.16);row(720,74,34,30,66,18,22,2,.18);row(960,165,90,44,130,24,30,2,.12);
  const L=n=>n===0||n===1?480:0;const Ls=[];{/* wrap length per building: rows were pushed in order */let i=0;const cnt=B.length/4;let seen=0;for(;i<cnt;i++){const nr=B[i*4+3];if(nr<2)Ls.push(480);else Ls.push(Math.abs(A[i*4])>150?960:720)}}
  const unit=new T.BoxGeometry(1,1,1);unit.translate(0,.5,0);
  put(inst(unit,A.length/4,{iA:A,iB:B,iL:Ls}),shader(`attribute vec4 iA,iB;attribute float iL;varying vec3 vP,vN;varying vec2 vF;flat varying vec4 vB;flat varying float vW;
void main(){vec3 p=position*vec3(iA.w,iB.x,iA.z);p.x+=iA.x;p.y+=${G};float z=wz(iA.y,iL);p.z+=z;vN=normal;vP=p;vB=iB;bool sd=abs(normal.z)>.5;vW=sd?iA.w:iA.z;vF=vec2((sd?position.x*sign(normal.z):position.z*-sign(normal.x))*vW+vW*.5,position.y*iB.x);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
`varying vec3 vP,vN;varying vec2 vF;flat varying vec4 vB;flat varying float vW;
float bxx(float v,float a,float b,float w){return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v));}
float rc(vec2 p,vec4 r,vec2 w){return bxx(p.x,r.x,r.z,w.x)*bxx(p.y,r.y,r.w,w.y);}
/* a box-shaped room behind the glass: follow the line of sight to its walls */
vec3 room(vec2 p,vec3 rd,vec3 sz,float h,vec3 tint,float sp){vec2 r=vec2(abs(rd.x)<.001?.001:rd.x,abs(rd.y)<.001?.001:rd.y);float tx=(r.x>0.?sz.x-p.x:-p.x)/r.x,ty=(r.y>0.?sz.y-p.y:-p.y)/r.y,t=min(min(tx,ty),sz.z);vec3 q=vec3(p,0.)+rd*t,l=vec3(sz.x*.5,sz.y-.35,sz.z*.45)-q;float li=1.9/(1.+dot(l,l)*.42)+.16;vec3 wl=mix(vec3(.62,.56,.48),vec3(.55,.60,.62),h),c;
  if(t==sz.z||t==tx){float k0=t==tx?q.z:q.x;c=wl;if(sp>.5){float sy=q.y/.42;vec2 id=vec2(floor(k0/.16),floor(sy));float k1=h21(id+1.+h*9.);vec3 pr=k1<.35?vec3(.70,.66,.58):k1<.55?vec3(.55,.10,.07):k1<.70?vec3(.62,.42,.10):k1<.85?vec3(.10,.22,.42):vec3(.12,.30,.16);c=q.y<2.2?mix(vec3(.10),pr*(.4+.6*h21(id+2.7)),step(.12,fract(sy))*step(.08,fract(k0/.16))):wl*1.1;li+=.35;}
    else{float k=floor(k0/.9),g=h21(vec2(k,h*77.)),f=fract(k0/.9);if(g>.35&&f>.08&&f<.92&&q.y<.5+1.6*g)c=mix(vec3(.12,.08,.05),vec3(.36,.26,.17),h21(vec2(k+floor(q.y/.38)*7.,h)));else if(q.y>1.3&&q.y<1.95&&f>.25&&f<.75)c*=.45+.6*h21(vec2(k,h+4.));}}
  else if(r.y>0.){c=vec3(.7);vec2 f=abs(q.xz/sz.xz-.5);c+=smoothstep(.13,.08,length(f*vec2(1.,1.3)))*5.5;}else if(sp>.5){vec2 k=q.xz/vec2(1.5,1.15),i=floor(k),f=fract(k);float g=h21(i+h*31.);c=vec3(.46,.44,.41)*(.86+.14*step(.03,min(fract(q.x/.6),fract(q.z/.6))));if(g>.45&&q.z>.9&&f.x>.12&&f.x<.88&&f.y>.25&&f.y<.8)c=mix(vec3(.5,.42,.3),vec3(h11(floor(f.x*9.)+i.x*3.+h*7.),h11(floor(f.x*9.)+i.y*5.+h*17.)*.7,h11(floor(f.x*9.)+h*29.)*.6),.45)*.55;li+=.25;}else c=vec3(.30,.22,.15)*(.85+.15*step(.06,fract(q.x/.18)));return c*tint*li;}
void main(){vec2 q=vF,fw=fwidth(q)*.75+1e-4;float sd=vB.y,Ht=vB.x,px=max(fw.x,fw.y);int ty=int(vB.z+.5);vec3 N=normalize(vN),V=normalize(vP-cameraPosition),c;
  if(N.y>.5){c=vec3(.10,.10,.105)*(.6+.8*nz(vP.xz*.1).g)*amb(N)*2.;gl_FragColor=vec4(haze(c,vP),1.);}else{
  vec3 tan=abs(N.z)>.5?vec3(sign(N.z),0.,0.):vec3(0.,0.,-sign(N.x));float into=max(-dot(V,N),.04);vec3 rd=vec3(dot(V,tan),V.y,into)/into;rd.xy=clamp(rd.xy,-12.,12.);
  vec3 a=nz(q*.047+sd*3.),b=nz(q*.31+sd);float run=nz(vec2(q.x*.15+sd,q.y*.013)).g;float ph=h11(sd*91.);vec3 wall=ph<.24?vec3(.27,.255,.235):ph<.44?vec3(.16,.165,.175):ph<.60?vec3(.22,.125,.09):ph<.80?vec3(.34,.32,.29):vec3(.12,.14,.15);
  if(ty==1||ty==3){vec2 ts=ty==1?vec2(.30,.30):vec2(.40,.14);vec2 t=q/ts;t.x+=ty==3?.5*mod(floor(t.y),2.):0.;vec2 f=abs(fract(t)-.5),w=fw/ts;float fd=clamp(1.4-max(w.x,w.y)*2.6,0.,1.);wall*=1.-.30*max(smoothstep(.44-w.x,.48+w.x,f.x),smoothstep(.42-w.y,.48+w.y,f.y))*fd;}
  wall*=(.55+.7*a.r)*(.7+.6*b.g)*(.55+.75*run);vec3 em=vec3(0.),alb=wall;float gl=0.;bool front=abs(N.x)>.5;
  if(q.y>3.6||!front){float ch=3.2,y0=q.y-3.6,fl=floor(y0/ch),nn=max(1.,floor(vW/(ty==0?2.7:ty==1?1.8:ty==2?1.45:2.05))),cw=vW/nn;vec2 id=vec2(floor(q.x/cw),fl),p=vec2(q.x-id.x*cw,y0-fl*ch);
    vec4 r=ty==0?vec4(.32,.5,cw-.32,2.5):ty==1?vec4(.05,.9,cw-.05,2.55):ty==2?vec4(.04,.05,cw-.04,3.13):vec4(.34,.72,cw-.34,2.5);float dep=ty==2?.03:ty==1?.10:.20;
    float in0=rc(p,r,fw);if(fl>=floor((Ht-3.6)/ch)||fl<0.)in0=0.;if(!front)in0*=step(.45,h21(vec2(id.x,sd*9.)));vec2 p1=p+rd.xy*dep;float in1=rc(p1,r,fw);float h=h21(id+sd*57.),h2=h21(id*1.7+sd*31.+4.),h3=h21(id.yx+sd*13.+8.);
    float lit=(ty==1||ty==2)?step(.56,h21(vec2(floor(id.x/4.),fl)+sd*21.))*step(.14,h):step(.56,h);
    alb*=1.-.35*smoothstep(.9,0.,r.y-p.y)*step(p.y,r.y-.05)*step(r.x,p.x)*step(p.x,r.z)*(.4+b.r)*step(.5,1.-float(ty==2));
    float fr=1.-rc(p1,r+vec4(.05,.05,-.05,-.05),fw);fr=max(fr,bxx(p1.x,cw*.5-.025,cw*.5+.025,fw.x)*step(1.6,cw+float(ty==0)*.5));
    vec3 tint=h2<.52?vec3(1.,.70,.40):h2<.72?vec3(1.,.86,.66):h2<.94?vec3(.80,.93,1.):vec3(.42,.58,1.);if(ty==1||ty==2)tint=mix(vec3(.86,.96,1.),vec3(1.,.90,.74),step(.6,h11(fl+sd*5.)));
    vec3 rm=vec3(0.);if(lit*in0*in1>0.)rm=px>.16?tint*.48:room(p1,rd,vec3(cw,ch,3.2+2.*h3),h3,tint,0.);
    float cov=(ty==1||ty==2)?0.:h3*1.2,cx=abs(p1.x/cw-.5)*2.,cur=step(1.-cov,cx),fold=.72+.28*sin(p1.x*46.+h*9.)*clamp(1.-px*22.,0.,1.);rm=mix(rm,tint*mix(vec3(.95,.80,.62),vec3(.60,.66,.62),step(.5,h))*fold*(.20+.22*smoothstep(r.y,r.w,p1.y)),cur);
    if(ty==1&&h2>.45)rm=mix(rm,tint*.34,step(r.w-(r.w-r.y)*h3,p1.y)*.92);
    vec3 wc=rm*lit*(.75+1.5*h*h)*(ty==2||ty==1?.62:1.15);float g=in0*in1*(1.-fr);gl=g;em=wc*g;alb=mix(alb,mix(wall*.5,mix(ty==0?vec3(.22):vec3(.04),vec3(.006),g),in1),in0);if(in0>.5&&in1<.5)em+=wall*tint*.3*lit;
  }else{float nn=max(1.,floor(vW/2.8)),cw=vW/nn,id=floor(q.x/cw);vec2 p=vec2(q.x-id*cw,q.y-.12);vec4 r=vec4(.12,.02,cw-.12,2.75);float in0=rc(p,r,fw);vec2 p1=p+rd.xy*.12;float in1=rc(p1,r,fw);float s=h11(sd*37.),hb=h21(vec2(id,sd*71.));vec3 tint=s<.52?vec3(1.,.76,.48):s<.80?vec3(.90,.97,1.):vec3(1.,.60,.42);
    if(s>.42&&s<.52){alb=mix(alb,vec3(.23)*(.6+.5*a.r)*(.7+.3*sin(q.y*62.)*clamp(1.-px*26.,0.,1.)),in0);}
    else{vec3 rm=px>.14?tint*.6:room(vec2(p1.x+id*cw,p1.y),rd,vec3(vW,3.05,5.5),s,tint,s>.3?1.:0.);if(s<.30)rm=mix(rm,(hb<.5?vec3(.42,.035,.03):vec3(.035,.06,.20))*tint*.8,bxx(p1.y,1.85,2.45,fw.y)*bxx(p1.x,.25,cw-.25,fw.x));
      float fr=1.-rc(p1,r+vec4(.045,.09,-.045,-.05),fw);fr=max(fr,bxx(p1.x,cw*.5-.02,cw*.5+.02,fw.x)*step(hb,.5));float g=in0*in1*(1.-fr);gl=g*.8;em=rm*.95*g;alb=mix(alb,mix(wall*.5,vec3(.02),in1),in0);}}
  /* tubes of light along the edges of some houses, and a moving screen on a few of the wide ones */
  if(front&&vB.w<1.5){float k=h11(sd*53.),ew=max(fw.x,.05);vec3 nc=neon(h11(sd*17.));
    if(k>.60){float e=bxx(min(q.x,vW-q.x),.20,.34,ew)*step(3.6,q.y)+bxx(Ht-q.y,.20,.36,max(fw.y,.05));em+=nc*e*3.2;c=vec3(0.);}
    vec2 ss=vec2(vW-2.2,min(vB.w<.5?8.5:16.,Ht-6.5)),sc=(q-vec2(1.1,5.2))/max(ss,vec2(.1));
    if(k<.24&&vW>7.5&&ss.y>4.&&sc.x>0.&&sc.x<1.&&sc.y>0.&&sc.y<1.){float tt=uT*.16+sd*40.,ph=floor(tt),pk=h11(ph*.7+sd*7.);vec3 a1=neon(h11(ph*.37+sd)),b1=neon(h11(ph*.91+sd+.3)),pc;vec2 z=(sc-.5)*vec2(ss.x/ss.y,1.);
      if(pk<.34)pc=mix(a1,b1,smoothstep(-.12,.12,sin(length(z)*17.-uT*1.6)))+vec3(.9)*smoothstep(.17,.15,length(z));
      else if(pk<.67)pc=mix(a1*.25,mix(b1,vec3(1.),.35),step(sc.y,.18+.66*abs(sin(uT*.9+floor(sc.x*11.)*1.7)))*step(.16,fract(sc.x*11.)));
      else pc=mix(a1,b1,smoothstep(.0,1.,sc.y+.18*sin(sc.x*6.+uT*.7)))*(.55+.75*smoothstep(.62,.70,nz(sc*vec2(.9,.6)+uT*.012).r));
      vec2 dt=abs(fract(q*7.)-.5);pc*=1.-.45*step(.36,max(dt.x,dt.y))*clamp(1.4-px*18.,0.,1.);em=pc*.62;alb=vec3(.01);gl=0.;}}
  c=alb*city(vP,N)*(1.-gl)+em;
  /* what the panes mirror: the sky, a little */
  vec3 R=reflect(V,N);c+=gl*mix(uSkyC,uSkyB,clamp(R.y*2.,0.,1.))*(.05+.6*pow(1.-into,4.))*(1.+uDusk);
  c+=wall*uDusk*vec3(1.,.42,.16)*max(dot(N,normalize(vec3(sign(-vP.x)*.35,.25,-.9))),0.)*.7;
  gl_FragColor=vec4(haze(c,vP),1.);}`));
  /* railings, air conditioners, tanks: small boxes with one light calculation each */
  put(inst(new T.BoxGeometry(1,1,1),dA.length/3,{iP:dA,iS:dS,iC:dC}),shader(`attribute vec3 iP,iC;attribute vec4 iS;varying vec3 vP,vN,vC;void main(){vec3 p=position*iS.xyz+iP;p.z+=wz(iP.z,480.)-iP.z;vP=p;vN=normal;vC=iC;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`varying vec3 vP,vN,vC;void main(){gl_FragColor=vec4(haze(vC*.7*city(vP,normalize(vN)),vP),1.);`));
  /* ---- signs ---- */
  const at=signs();put(inst(new T.PlaneGeometry(1,1),sg.length/3,{iP:sg,iR:sr,iU:su}),shader(`attribute vec3 iP,iU;attribute vec4 iR;varying vec3 vP,vQ;void main(){vec2 q=position.xy*iR.xy;vec3 p=iP;p.z=wz(iP.z,480.);if(abs(iR.w)>.5){p.y+=q.y;p.z+=q.x*iR.w;}else{p.y+=q.y;p.x+=q.x*iR.z;}vP=p;vec2 t=uv;vQ=iU.y<.5?vec3((iU.x+t.x)/8.,.5+t.y*.5,iU.z):vec3((mod(iU.x,2.)+t.x)*.5,(floor(iU.x/2.)+t.y)*.125,iU.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`uniform sampler2D uSign;varying vec3 vP,vQ;void main(){vec3 c=texture2D(uSign,vQ.xy).rgb;gl_FragColor=vec4(haze(c*vQ.z*1.5,vP),1.);`,{side:T.DoubleSide,uniforms:{...u,uSign:{value:at}}}));
  /* ---- the street: wet, and mirroring the lights above it ---- */
  {const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);put(bin(g),shader(`varying vec3 vP;void main(){vP=vec3(position.x*560.,${G},position.z*900.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,`varying vec3 vP;
void main(){vec3 V=normalize(vP-cameraPosition);float ax=abs(vP.x),s=sign(vP.x),zc=vP.z-uDist;vec2 q=vec2(vP.x,mod(zc,480.));vec3 n=nz(q*.05),n2=nz(q*.4);float fw=fwidth(vP.x)+fwidth(vP.z);
  vec3 alb=vec3(.055,.056,.060)*(.7+.6*n2.b);float walk=smoothstep(13.2-.02,13.2+.02,ax);vec2 tl=abs(fract(q/.6)-.5);alb=mix(alb,vec3(.16,.155,.145)*(.75+.4*n2.g)*(1.-.35*smoothstep(.45,.49,max(tl.x,tl.y))*clamp(1.-fw*3.,0.,1.)),walk);
  float dash=step(mod(q.y,8.),4.)*smoothstep(.09,.07,abs(ax-8.6));float edge=smoothstep(.08,.06,abs(ax-12.7))+smoothstep(.08,.06,abs(ax-4.9));float cw=step(mod(q.y,96.),4.)*step(ax,12.4)*step(5.2,ax)*step(fract(ax/.9),.5);alb=mix(alb,vec3(.46,.45,.42)*(.55+.6*n2.g),clamp(dash+edge+cw,0.,1.)*(1.-walk));
  vec3 e=city(vP,vec3(0,1,0));vec3 c=alb*e;float wet=mix(.35,1.,smoothstep(.40,.62,n.g))*(1.-.35*walk);
  /* mirrored: windows, shops and signs on the fronts across the way, smeared downwards by the wet */
  vec3 R=vec3(V.x,-V.y,V.z);R.xz+=(n2.rg-.5)*.10;float t=(sign(R.x)*15.6-vP.x)/(abs(R.x)<.02?.02*sign(R.x):R.x);vec3 h=vP+R*t;float hy=h.y-(${G}),hz=mod(h.z-uDist,480.);vec3 m=mix(uSkyC,uSkyB,clamp(R.y*3.,0.,1.));
  if(sign(R.x)==s){vec3 sc=shop(hz,s);float l=h21(vec2(floor(hz/2.6),floor(hy/3.2)));m=vec3(.02)+sc*(1.3*exp(-hy*hy*.10)+.35*step(.8,h21(vec2(floor(hz/7.),3.)))*exp(-hy*.13));m+=vec3(1.,.74,.46)*step(.62,l)*.32*smoothstep(26.,8.,hy)*smoothstep(.5,.1,abs(fract(hz/2.6)-.5));}
  if(sign(R.x)==s){float nb=floor(hz/9.6),nh=h21(vec2(nb,s*3.+7.));m+=neon(h11(nh*91.))*step(.42,nh)*smoothstep(.5,.12,abs(fract(hz/9.6)-.5))*1.15*exp(-hy*.055);}
  /* the lamps themselves, as long bright streaks */
  float off=s>0.?0.:12.,zl=vP.z-(mod(vP.z-uDist-off+12.,24.)-12.);for(int i=-1;i<=1;i++){vec3 L=vec3(s*11.4,${G}+7.1,zl+float(i)*24.)-vP;vec3 l=normalize(L);float k=max(dot(normalize(R*vec3(1.,.55,1.)),normalize(l*vec3(1.,.55,1.))),0.);m+=vec3(1.,.74,.46)*(pow(k,260.)*7.+pow(k,40.)*.35);}
  float F=.03+.85*pow(1.-max(-V.y,0.),4.);c+=m*F*wet;if(ax>16.)c=vec3(.01)*e;gl_FragColor=vec4(haze(c,vP),1.);`))}
  /* ---- everything beside the track and along the kerb. Each kind repeats at its own spacing, worked out from its number ---- */
  const every=(geo,L,sp,xs,extra)=>{const n=Math.floor(L/sp),a=[],b=[];xs.forEach(([x,off,ry])=>{for(let i=0;i<n;i++){a.push(x,extra&&extra.y||0,off+i*sp,ry||0);b.push(L,rnd(),extra&&extra.pf?1:0)}});put(inst(geo,a.length/4,{iP:a,iQ:b}),thing)};
  const thing=shader(`attribute vec4 iP,aC;attribute vec3 iQ;varying vec3 vP,vN;varying vec4 vC;void main(){float c=cos(iP.w),s=sin(iP.w);mat3 m=mat3(c,0,-s,0,1,0,s,0,c);vec3 p=m*position+vec3(iP.xy,wz(iP.z,iQ.x));vN=m*normal;vP=p;vC=aC;if(iQ.z>.5&&pfHide(vec3(iP.x,0,p.z)))p.y=-999.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`varying vec3 vP,vN;varying vec4 vC;void main(){vec3 c=vC.rgb*(vC.a>0.?vec3(vC.a):city(vP,normalize(vN)));gl_FragColor=vec4(haze(c,vP),1.);`);
  const PI=Math.PI;
  /* street lamps */
  every(join([[cy(.09,7.2,0,3.6,0,.05),'#4b5054'],[bx(1.7,.07,.07,-.8,7.15,0),'#4b5054'],[bx(.75,.10,.26,-1.5,7.14,0),'#6a6e70'],[bx(.62,.03,.20,-1.5,7.075,0),'#ffd9a4',7],[cy(.16,.5,0,.25,0),'#3a3d40']]),480,24,[[13,0,0],[-13,12,PI]],{y:g0});for(let i=0;i<20;i++){halo(11.5,g0+7.0,i*24,3.4,480,'#ffc78a',.42);halo(-11.5,g0+7.0,12+i*24,3.4,480,'#ffc78a',.42)}
  /* lamps and masts on the viaduct */
  every(join([[bx(.12,4.4,.12,0,1.1,0),'#5b6064'],[bx(.75,.06,.06,-.30,3.3,0),'#5b6064'],[bx(.34,.05,.14,-.50,3.27,0),'#ffdcae',6]]),480,24,[[3.85,12,0],[-3.85,0,PI]],{pf:1});for(let i=0;i<20;i++){halo(3.35,3.22,12+i*24,1.1,480,'#ffd09a',.5);halo(-3.35,3.22,i*24,1.1,480,'#ffd09a',.5)}
  every(join([[bx(.26,7.6,.05,0,2.7,.13),'#565c60'],[bx(.26,7.6,.05,0,2.7,-.13),'#565c60'],[bx(.05,7.6,.24,0,2.7,0),'#474c50'],[bx(3.6,.09,.09,-1.7,4.9,0),'#565c60'],[bx(2.6,.05,.05,-1.4,4.3,0),'#565c60'],[bx(.10,.5,.10,-2.4,4.6,0),'#8a6a4c'],[bx(.4,.6,.3,.0,.9,.28),'#7d8283']]),480,48,[[4.05,30,0],[-4.05,18,PI]],{pf:1});
  /* the parapet, in lengths, with a cable duct and a railing on top */
  every(join([[bx(.16,1.05,11.96,0,-.62,0),'#77756e'],[bx(.26,.10,11.98,0,-.06,0),'#8b8981'],[bx(.22,1.0,.22,-.02,-.62,5.9),'#6b6962'],[bx(.28,.22,11.9,-.32,-1.0,0),'#5f6163'],[bx(.03,.03,12,.0,.42,0),'#9ea2a4'],[bx(.03,.03,12,.0,.22,0),'#9ea2a4'],...[-4.5,-1.5,1.5,4.5].map(z=>[bx(.035,.46,.035,0,.2,z),'#9ea2a4'])]),480,12,[[3.75,0,0],[-3.75,0,PI]],{pf:1});
  /* the deck and the rails, for looking out of the back */
  every(join([[bx(7.4,.2,12,0,-1.35,0),'#4a4845'],[bx(.07,.12,12,.72,-1.18,0),'#a09a92'],[bx(.07,.12,12,-.72,-1.18,0),'#a09a92'],...[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19].map(i=>[bx(2.4,.10,.24,0,-1.24,-5.7+i*.6),'#6d6a64'])]),480,12,[[0,0,0]]);
  /* trees between the street lamps */
  {const l=[[cy(.13,3.4,0,1.7,0,.09),'#3b2f26']];const le=[];for(let i=0;i<(low?70:130);i++){const a=rnd()*6.28,h=rnd(),r=Math.sqrt(rnd())*(1.5-.9*Math.abs(h-.4)),g=new T.PlaneGeometry(.62,.5);g.rotateX(rnd()*3);g.rotateY(rnd()*6);g.translate(Math.cos(a)*r,3.1+h*2.7,Math.sin(a)*r);le.push([g,pick(['#3c5a2c','#2f4a27','#4d6a33','#3a5430'])])}every(join(l),480,24,[[13.9,12,0],[-13.9,0,1]],{y:g0});
    const g=join(le);const leaf=shader(`attribute vec4 iP,aC;attribute vec3 iQ;varying vec3 vP,vN;varying vec4 vC;varying vec2 vU;void main(){float r=iQ.y*6.;float c=cos(r),s=sin(r);vec3 p=mat3(c,0,-s,0,1,0,s,0,c)*position;p.xz*=.8+.5*iQ.y;p.x+=sin(uT*1.3+p.y*2.+r)*.03;vN=normalize(p-vec3(0.,4.2,0.));p+=vec3(iP.xy,wz(iP.z,iQ.x));vP=p;vC=aC;int i=gl_VertexID%6;vU=i==0?vec2(0,1):i==1||i==3?vec2(0,0):i==2||i==5?vec2(1,1):vec2(1,0);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`varying vec3 vP,vN;varying vec4 vC;varying vec2 vU;void main(){vec2 q=vU-.5;float a=atan(q.y,q.x),r=length(q);if(r>.30+.16*sin(a*5.+vC.g*90.)+.04*sin(a*13.))discard;vec3 e=city(vP,normalize(vN))+city(vP,-normalize(vN))*.35;gl_FragColor=vec4(haze(vC.rgb*e*.9,vP),1.);`,{side:T.DoubleSide});
    const a=[],b=[];for(let i=0;i<20;i++)[[13.9,12],[-13.9,0]].forEach(([x,o])=>{a.push(x,g0,o+i*24,0);b.push(480,rnd(),0)});put(inst(g,a.length/4,{iP:a,iQ:b}),leaf)}
  /* ---- traffic ---- */
  {const prof=new T.Shape([[-2.1,.32],[-2.16,.62],[-2.02,.86],[-1.15,.95],[-.55,1.38],[.75,1.42],[1.45,1.0],[2.05,.90],[2.14,.62],[2.08,.32]].map(p=>new T.Vector2(...p))),body=new T.ExtrudeGeometry(prof,{depth:1.56,bevelEnabled:true,bevelSize:.07,bevelThickness:.09,bevelSegments:2});body.translate(0,0,-.78);body.rotateY(PI/2);/* nose towards +z becomes -z below */
    const wh=(x,z)=>{const g=new T.CylinderGeometry(.33,.33,.22,14);g.rotateZ(PI/2);g.translate(x,.33,z);return g};const win=(w,h,d,x,y,z,rx)=>{const g=new T.BoxGeometry(w,h,d);g.rotateX(rx||0);g.translate(x,y,z);return g};
    const car=join([[body,'#ffffff'],[win(1.78,.30,1.2,0,1.17,.02),'#05070a'],[win(1.5,.05,.72,0,1.20,.90,.60),'#05070a'],[win(1.5,.05,.80,0,1.20,-1.10,-.55),'#05070a'],...[[-.84,1.3],[.84,1.3],[-.84,-1.3],[.84,-1.3]].map(([x,z])=>[wh(x,z),'#0b0c0d']),...[-.62,.62].flatMap(x=>[[bx(.34,.13,.06,x,.70,-2.22),'#ff2010',4],[bx(.36,.15,.06,x,.70,2.20),'#fff0d8',9]])]);
    const a=[],b=[],cc=[];const lanes=[[6.7,0,0],[10.6,1,PI],[-6.7,2,PI],[-10.6,3,0]];lanes.forEach(([x,ln,ry])=>{for(let i=0;i<11;i++){const z=i*43.6+rnd()*24;a.push(x,g0,z,ry);b.push(ln,rnd(),0);const q=C(pick(['#e4e6e8','#1a1c20','#8b9096','#6b1518','#17304f','#d8d4c8','#c79a1a']));cc.push(q.r,q.g,q.b)}});
    const LN=`float ln(float z,float l){float d=l<.5?uLane.x:l<1.5?uLane.y:l<2.5?uLane.z:uLane.w;return mod(z+d+240.,480.)-240.;}`;
    put(inst(car,a.length/4,{iP:a,iQ:b,iC:cc}),shader(LN+`attribute vec4 iP,aC;attribute vec3 iQ,iC;varying vec3 vP,vN;varying vec4 vC;void main(){float c=cos(iP.w),s=sin(iP.w);mat3 m=mat3(c,0,-s,0,1,0,s,0,c);vec3 p=m*position+vec3(iP.xy,ln(iP.z,iQ.x));vN=m*normal;vP=p;vC=aC;if(aC.r>.99&&aC.g>.99&&aC.b>.99)vC.rgb=iC;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`varying vec3 vP,vN;varying vec4 vC;void main(){vec3 N=normalize(vN),V=normalize(vP-cameraPosition),c;if(vC.a>0.)c=vC.rgb*vC.a;else{c=vC.rgb*city(vP,N)*.8;vec3 R=reflect(V,N);float F=.04+.6*pow(1.-max(-dot(V,N),0.),4.);vec3 m=mix(uSkyC,uSkyB,clamp(R.y,0.,1.))+shop(vP.z-uDist,sign(R.x))*exp(-pow((R.y-.05)*3.5,2.))*.8;float off=vP.x>0.?0.:12.,zl=vP.z-(mod(vP.z-uDist-off+12.,24.)-12.);m+=vec3(1.,.74,.46)*pow(max(dot(R,normalize(vec3(sign(vP.x)*11.4,${G}+7.1,zl)-vP)),0.),90.)*9.;c+=m*F;}gl_FragColor=vec4(haze(c,vP),1.);`));
    /* their light on the wet road */
    const g=new T.PlaneGeometry(1,1);g.rotateX(-PI/2);put(inst(g,a.length/4,{iP:a,iQ:b}),shader(LN+`attribute vec4 iP;attribute vec3 iQ;varying vec2 vU;varying vec3 vP;void main(){float d=cos(iP.w);vec3 p=vec3(position.x*3.4,.03,position.z*17.);vU=vec2(position.x*2.,position.z*17.);p=vec3(p.x+iP.x,p.y+iP.y,p.z*d+ln(iP.z,iQ.x));vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`varying vec2 vU;varying vec3 vP;void main(){float w=max(0.,1.-vU.x*vU.x);float f=smoothstep(2.,3.6,vU.y)*exp(-(vU.y-2.)*.38);float r=smoothstep(-2.,-2.8,vU.y)*exp((vU.y+2.)*.75);vec3 c=(vec3(1.,.90,.70)*f*.34+vec3(1.,.05,.02)*r*.30)*w*w;gl_FragColor=vec4(c*exp(-length(vP-cameraPosition)*.012),1.);`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false}),3);
    const hp=[],hq=[],hk=[];for(let i=0;i<a.length/4;i++){const d=Math.cos(a[i*4+3]);[-.6,.6].forEach(x=>{hp.push(a[i*4]+x,g0+.7,a[i*4+2]);hq.push(1.5,b[i*3],2.3*d);hk.push(.8,.70,.52);hp.push(a[i*4]+x,g0+.7,a[i*4+2]);hq.push(.8,b[i*3],-2.3*d);hk.push(.6,.03,.015)})}
    put(inst(new T.PlaneGeometry(1,1),hp.length/3,{iP:hp,iQ:hq,iC:hk}),shader(LN+`attribute vec3 iP,iQ,iC;varying vec2 vU;varying vec3 vC;void main(){vec3 p=vec3(iP.xy,ln(iP.z,iQ.y)+iQ.z);vec3 v=cameraPosition-p;float fc=clamp(v.z*sign(iQ.z)/length(v)*1.6+.15,0.,1.);vU=position.xy*2.;vC=iC*fc*exp(-length(v)*.012);vec4 e=viewMatrix*vec4(p,1.);e.xy+=position.xy*iQ.x;gl_Position=projectionMatrix*e;}`,`varying vec2 vU;varying vec3 vC;void main(){float r=length(vU);float k=max(0.,1.-r);gl_FragColor=vec4(vC*(k*k*k*.9+exp(-r*r*90.)*2.),1.);`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false}),4)}
  /* ---- glow in the wet air around every light ---- */
  put(inst(new T.PlaneGeometry(1,1),ha.length/3,{iP:ha,iQ:hb,iC:hc}),shader(`attribute vec3 iP,iQ,iC;varying vec2 vU;varying vec3 vC;void main(){vec3 p=vec3(iP.xy,wz(iP.z,iQ.y));vec3 v=cameraPosition-p;vU=position.xy*2.;vC=iC*exp(-length(v)*.006);vec4 e=viewMatrix*vec4(p,1.);e.xy+=position.xy*iQ.x*2.;e.z+=.12;gl_Position=projectionMatrix*e;if(iP.x>1.&&iP.x<9.&&pfHide(p))gl_Position=vec4(0,0,-9,1);}`,`varying vec2 vU;varying vec3 vC;void main(){float r=length(vU),k=max(0.,1.-r);gl_FragColor=vec4(vC*(k*k*k*.55+exp(-r*r*60.)*.8),1.);`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false}),4);
  /* ---- rain ---- */
  {const n=low?500:1100,a=[];for(let i=0;i<n;i++)a.push(rnd(),rnd(),rnd(),rnd());const g=new T.PlaneGeometry(1,1);drops=put(inst(g,n,{iP:a}),shader(`attribute vec4 iP;uniform float uSpeed;varying float vA;varying vec2 vU;void main(){vec3 b=vec3(13.,9.,26.);vec3 p=iP.xyz;p.y=fract(p.y-uT*(1.05+.3*iP.w));p.z=fract(p.z+uDist/26.);p=(p-.5)*b;p.y+=1.;p.x+=p.x>0.?2.2:-2.2;vec3 d=normalize(vec3(0.,-9.,uSpeed*15.));float l=.34+uSpeed*.35;vec3 v=normalize(p-cameraPosition),s=normalize(cross(d,v));p+=d*position.y*l+s*position.x*.007;vU=uv;
      float sd=p.x>0.?1.:-1.,off=sd>0.?12.:0.,zl=p.z-(mod(p.z-uDist-off+12.,24.)-12.);vec3 q=vec3(sd*3.4,3.2,zl)-p;vA=.055+1.1/(1.+dot(q,q));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`varying float vA;varying vec2 vU;void main(){gl_FragColor=vec4(vec3(.85,.88,.95)*vA*.55*sin(vU.y*3.14),1.);`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false,uniforms:u}),5)}
  }
  let rt=null;const lane=[0,0,0,0],size=new T.Vector2();
  /* a small soft copy of the picture: the glow around lights, and what floors and tables mirror */
  const FS=new T.Scene(),FC=new T.Camera(),soft=[],fu={uMap:{value:null},uD:{value:new T.Vector2()}},fm=bin(new T.ShaderMaterial({uniforms:fu,depthTest:false,depthWrite:false,vertexShader:'varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 vU;uniform sampler2D uMap;uniform vec2 uD;void main(){vec3 c=texture2D(uMap,vU).rgb*.227;c+=(texture2D(uMap,vU+uD*1.385).rgb+texture2D(uMap,vU-uD*1.385).rgb)*.316;c+=(texture2D(uMap,vU+uD*3.231).rgb+texture2D(uMap,vU-uD*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'}));
  {const q=new T.Mesh(bin(new T.PlaneGeometry(2,2)),fm);q.frustumCulled=false;FS.add(q)}
  const pass=(R,from,to,x,y)=>{fu.uMap.value=from.texture;fu.uD.value.set(x/from.width,y/from.height);R.setRenderTarget(to);R.render(FS,FC)};
  function soften(R,w,h){const W=[Math.max(2,w>>2),Math.max(2,w>>3)],H=[Math.max(2,h>>2),Math.max(2,h>>3)];
    if(!soft.length||soft[0].width!==W[0]||soft[0].height!==H[0]){soft.splice(0).forEach(t=>t.dispose());[0,0,1,1].forEach(i=>soft.push(new T.WebGLRenderTarget(W[i],H[i],{minFilter:T.LinearFilter,magFilter:T.LinearFilter,encoding:T.sRGBEncoding,generateMipmaps:false,depthBuffer:false})));u.uSoft.value=soft[3].texture}
    pass(R,rt,soft[0],2,0);pass(R,soft[0],soft[1],0,1);pass(R,soft[1],soft[2],1.6,0);pass(R,soft[2],soft[3],0,1.3)}
  /* a black veil over the city, for an add-on that wants it dark. An ordinary material, so none of our shaders change */
  const VS=new T.Scene(),veil=bin(new T.MeshBasicMaterial({color:0,transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));{const q=new T.Mesh(bin(new T.PlaneGeometry(2,2)),veil);q.frustumCulled=false;VS.add(q)}
  return{/* how much of the city is seen: 1, or down to 0 */seen:1,scene:S,soft:FS,behind(){if(walls.length&&!walls[0].parent)walls.forEach(w=>{w.renderOrder=-99;S.add(w)})},scale:.72,samples:low?0:2,rain(k){if(drops)drops.geometry.instanceCount=Math.round((low?500:1100)*k)},
    move(dist,dt,t,speed){u.uT.value=t%10000;u.uDist.value=((dist%LOOP)+LOOP)%LOOP;u.uSpeed.value=speed;const v=[-11,9.5,-9,12.5];v.forEach((q,i)=>lane[i]=(lane[i]+q*dt)%480);/* cars also slide back with the city */u.uLane.value.set(...lane.map(q=>(((q+dist)%480)+480)%480))},
    /* extra: the ride's own scene. Whatever it has on layer 2 (the platform, people outside) is seen through the glass as well */
    draw(R,cam,extra){R.getDrawingBufferSize(size);u.uRes.value.copy(size);const w=Math.max(2,Math.round(size.x*this.scale)),h=Math.max(2,Math.round(size.y*this.scale));
      if(!rt||rt.width!==w||rt.height!==h||rt.samples!==this.samples){if(rt)rt.dispose();rt=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,encoding:T.sRGBEncoding,generateMipmaps:false,samples:this.samples});u.uOut.value=rt.texture}
      const ac=R.autoClear;R.autoClear=true;R.setRenderTarget(rt);this.behind();R.render(S,cam);if(extra){R.autoClear=false;const m=cam.layers.mask,bg=extra.background;cam.layers.set(2);extra.background=null;R.render(extra,cam);cam.layers.mask=m;extra.background=bg}u.uVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);if(this.seen<1){veil.opacity=1-this.seen;R.autoClear=false;R.render(VS,FC)}R.autoClear=true;soften(R,w,h);R.setRenderTarget(null);R.autoClear=ac},
    lost(){rt=null;soft.length=0},dispose(){if(rt)rt.dispose();soft.forEach(t=>t.dispose())}}}
/* ---- sign pictures ---- */
const SIGN=[['夜食','#ff4d5e'],['ホテル','#4de1ff'],['薬局','#5dff9a'],['カラオケ','#ff5ad1'],['珈琲','#ffb238'],['本屋','#ffe9c4'],['ラーメン','#ff6a3a'],['居酒屋','#ffd23f']];
function signs(){const[c,x]=cvs(1024,1024),F='"IBM Plex Sans JP","Noto Sans JP",sans-serif';x.fillStyle='#000';x.fillRect(0,0,1024,1024);x.textAlign='center';x.textBaseline='middle';
  const face=(X,Y,W,H,txt,col,k,vert)=>{x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();const neon=k%3===2,bg=k%3===0?'#efe9da':k%3===1?col:'#07080a';x.fillStyle=bg;x.fillRect(X,Y,W,H);if(!neon){const g=vert?x.createLinearGradient(X,0,X+W,0):x.createLinearGradient(0,Y,0,Y+H);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(.3,'rgba(0,0,0,0)');g.addColorStop(.7,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.5)');x.fillStyle=g;x.fillRect(X,Y,W,H)}
    const L=[...txt],s=vert?Math.min(W*.74,(H-24)/L.length*.92):Math.min(H*.7,(W-30)/L.length*.95);x.font='700 '+(s|0)+'px '+F;x.fillStyle=k%3===0?'#a5161f':k%3===1?(/^#ff[cde]/.test(col)?'#7a1016':'#fffaf0'):col;const w=(ch,a,b)=>{if(neon){x.shadowColor=col;x.shadowBlur=20;x.fillText(ch,a,b);x.shadowBlur=0;x.strokeStyle='#fff';x.lineWidth=1.5;x.strokeText(ch,a,b)}else x.fillText(ch,a,b)};
    if(vert)L.forEach((ch,i)=>w(ch,X+W/2,Y+H*(i+.5)/L.length));else w(txt,X+W/2,Y+H*.53);x.strokeStyle=neon?col:'rgba(0,0,0,.6)';x.lineWidth=5;x.strokeRect(X+4,Y+4,W-8,H-8);x.restore()};
  SIGN.forEach(([t,col],i)=>{face(i*128+1,1,126,510,t,col,i,true);face((i%2)*512+1,1024-128*((i>>1)+1)+1,510,126,t,col,i+1,false)});
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;bin(t);return window.P12GL?window.P12GL.keep(t):t}
/* ================= REFLECTIONS ================= */
/* a picture of the inside in every direction, from the middle of the carriage. Only layer 0 is in it, so no people.
   Gives an environment for ordinary three.js materials too, so bags, straps and faces sit in the same light. */
function probe(R,scene,z){const tm=R.toneMapping,l=u.uLight.value.clone(),lamp=u.uLamp.value;u.uLamp.value=1;u.uCube.value=null;u.uProbe.value=1;u.uLight.value.set(1,1,1);R.toneMapping=T.NoToneMapping;
  const rt=new T.WebGLCubeRenderTarget(low?128:256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),c=new T.CubeCamera(.05,60,rt);c.position.set(0,1.3,z||0);scene.add(c);const env=scene.environment,sw=u.uSweep.value;scene.environment=null;u.uSweep.value=0;c.update(R,scene);scene.remove(c);
  const pm=new T.PMREMGenerator(R);scene.environment=pm.fromCubemap(rt.texture).texture;pm.dispose();u.uCube.value=rt.texture;u.uProbe.value=0;u.uLamp.value=lamp;u.uLight.value.copy(l);u.uSweep.value=sw;R.toneMapping=tm;return()=>{/* after the browser took the graphics away there is nothing left to give back */if(R.getContext().isContextLost())return;rt.dispose();if(env)env.dispose()}}
/* ordinary three.js materials, for bags, straps and other small things: dims with the lamps and catches the lights outside */
function std(h,r,m,x){const e=new T.MeshStandardMaterial({color:C(h),roughness:r==null?.7:r,metalness:m||0,...x});return dim(e)}
function dim(e){e.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>',`#include <project_vertex>
vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vWP=(modelMatrix*wq).xyz;`);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform vec3 uGain;'+SWEEP).replace('#include <output_fragment>','outgoingLight=outgoingLight*uGain+diffuseColor.rgb*(sweep(vWP,inverseTransformDirection(normal,viewMatrix))+vec3(.0025,.0035,.005));\n#include <output_fragment>')};e.defines={...e.defines,...DEF};e.customProgramCacheKey=()=>'p12std';return bin(e)}
/* a soft dark patch where something meets the floor or a seat */
let blobT=null;function shade(w,d,k){if(!blobT){const[c,x]=cvs(64,64),g=x.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.45,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);blobT=bin(new T.CanvasTexture(c));if(window.P12GL)window.P12GL.keep(blobT)}
  const e=new T.Mesh(bin(new T.PlaneGeometry(w,d)),bin(new T.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false,opacity:k==null?.6:k,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})));e.rotation.x=-Math.PI/2;return e}
/* a lit picture (advert, sign) that dims with the lamps: paper, not a screen */
const paper=t=>{const m=bin(new T.MeshBasicMaterial({map:t}));m.onBeforeCompile=s=>{s.uniforms.uGain=u.uGain;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uGain;').replace('#include <output_fragment>','outgoingLight*=uGain*.62;\n#include <output_fragment>')};m.customProgramCacheKey=()=>'p12paper';return m};
/* how bright the lamps are: a for the tubes themselves, b for what they light */
const tint=st.light?V(...st.light).multiplyScalar(1/Math.max(...st.light)).divide(V(...(o.lamp||[1,.9375,.8125]))):V(1,1,1);
function light(a,b){u.uLamp.value=a;u.uLight.value.copy(tint).multiplyScalar(b);u.uGain.value.copy(u.uLight.value)}light(1,1);
/* ---- the platform at a stop: tiles, tubes along the ceiling, and a wet edge. parts: [w, h, d, colour, x, y, z, tile, glow] ---- */
function platform(parts){const l=[];const til=[];parts.forEach(([w,h,d,c,x,y,z,t,g])=>{const b=bx(w,h,d,x,y,z);l.push([b,c,g]);for(let i=0;i<36;i++)til.push(t||0)});const g=bin(join(l));g.setAttribute('aT',new T.Float32BufferAttribute(til,1));
  const m=bin(new T.ShaderMaterial({uniforms:u,vertexShader:'attribute vec4 aC;attribute float aT;varying vec3 vP,vN,vQ;varying vec4 vC;flat varying float vT;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vQ=position;vN=normal;vC=aC;vT=aT;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`precision highp sampler2DArray;uniform sampler2DArray uTiles;varying vec3 vP,vN,vQ;varying vec4 vC;flat varying float vT;
vec3 lit(vec3 P,vec3 N){vec3 e=vec3(.05,.052,.058);for(int i=0;i<2;i++){vec2 d=vec2(i==0?3.2:5.7,3.2)-P.xy;float r2=dot(d,d)+.05;e+=vec3(1.,.96,.88)*(1.15*max(dot(N.xy,d)/sqrt(r2),0.)+.20)/(sqrt(r2)+.35);}return e;}
void main(){vec3 N=normalize(vN),c=vC.rgb;if(vC.a>0.)c*=vC.a;else{vec3 a=abs(N);vec2 q=a.y>.5?vQ.xz:a.x>.5?vQ.zy:vQ.xy;vec3 g=texture(uTiles,vec3(q*.21,7.)).rgb,g2=texture(uTiles,vec3(q*1.1,vT>1.5?1.:0.)).rgb;c*=(.82+.36*g.g)*g2.b*2.;float ro=.5;
  if(vT>.5){vec2 s=vT<1.5?vec2(.20,.10):vec2(.6),t=q/s;t.x+=vT<1.5?.5*mod(floor(t.y),2.):0.;vec2 f=abs(fract(t)-.5),w=fwidth(t);float j=max(smoothstep(.47-w.x,.485+w.x,f.x),smoothstep(vT<1.5?.44-w.y:.47-w.y,vT<1.5?.47+w.y:.485+w.y,f.y))*clamp(1.5-max(w.x,w.y)*2.5,0.,1.);c*=1.-.45*j;ro=vT<1.5?.16+.5*j:mix(.42,.10,smoothstep(.45,.62,g.r));}
  if(vT>2.5){vec2 f=fract(q/.06)-.5;c*=.8+.35*(1.-smoothstep(.22,.32,length(f)))*clamp(1.4-fwidth(q.x)*40.,0.,1.);}
  vec3 V=normalize(vP-cameraPosition),R=reflect(V,N);float F=.04+.75*pow(1.-max(-dot(V,N),0.),5.);vec3 m=vec3(.10,.10,.105);for(int i=0;i<2;i++){float X=i==0?3.2:5.7,t=(3.2-vP.y)/max(R.y,.001);if(R.y>0.){vec3 h=vec3(vQ.x,vP.yz)+R*t;float w=.10+ro*1.6;float dz=abs(mod(h.z-vP.z+vQ.z+2.,4.)-2.);m+=vec3(3.6,3.45,3.1)*(1.-smoothstep(.0,w,abs(h.x-X)-.08))*(1.-smoothstep(1.3-w,1.3+w,dz))*(1.-ro);}}
  c=c*lit(vec3(vQ.x,vP.y,0.),N)+m*F*(1.-ro*.6);}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`}));const e=new T.Mesh(g,m);e.frustumCulled=false;e.layers.enable(2);return e}
/* ---- how much to draw, so that a frame is ready 60 times a second on this device ----
   Each step: [pixels per screen point at most, size of the picture of the city, its edge smoothing, rain, the extra reflections].
   It steps down within a second when frames come late, and tries one step up after a steady while. A step that failed is not
   tried again, and what was found is kept for the next ride. Screens that are simply slower than 60 Hz are noticed: if drawing
   far less changes nothing, the picture goes back to how it was. */
const STEPS=[[1.5,.85,2,1,1],[1.25,.74,2,1,1],[1,.70,2,1,1],[1,.58,0,.7,1],[.9,.50,0,.6,0],[.78,.44,0,.5,0],[.66,.38,0,.4,0],[.55,.34,0,.3,0]];
function pace(city,set){const top=low?3:0,KEY='p12pace'+(low?'l':'');let at=low?3:2,roof=top,buf=[],good=0,tried=0,from=0,start=0,capped=false,sum=0;
  try{const k=JSON.parse(localStorage.getItem(KEY));if(k&&k.at>=top&&k.at<STEPS.length&&k.roof>=top){at=k.at;/* now and then the best step is allowed another go */roof=Math.random()<.2?top:Math.min(k.roof,at)}}catch(e){}
  window.P12Pace=()=>at;
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({at,roof}))}catch(e){}},
    use=()=>{const [p,s,m,r,f]=STEPS[at];city.scale=s;city.samples=m;city.rain(r);u.uFull.value=f;set(Math.min(window.devicePixelRatio||1,p))},
    go=n=>{at=Math.max(top,Math.min(STEPS.length-1,n));good=0;buf=[];sum=0;use()};
  /* ms: since the last frame */
  return{use,get at(){return at},get pixels(){return Math.min(window.devicePixelRatio||1,STEPS[at][0])},rest(){buf=[];sum=0},
    frame(ms){if(capped||!(ms>0)||ms>400)return;buf.push(ms);sum+=ms;if(sum<650||buf.length<12)return;
      const a=buf.sort((x,y)=>x-y),n=a.length,c=a.slice(Math.floor(n*.1),Math.ceil(n*.9)),av=c.reduce((x,y)=>x+y,0)/c.length;buf=[];sum=0;
      if(av>18.4){good=0;if(!start){start=av;from=at}
        if(tried){tried=0;roof=at+1;start=0;go(at+1);save();return}
        if(at<STEPS.length-1){go(at+(av>40?3:av>25?2:1));save();return}
        if(av>start*.86&&from<at){capped=true;go(Math.max(from,2));try{localStorage.removeItem(KEY)}catch(e){}}return}
      start=0;good++;if(tried&&good>5){tried=0;save()}
      if(good>12&&at>roof){tried=1;go(at-1)}}}}
/* ---- everything the graphics card has to prepare, done before anyone may board ----
   A browser makes a shader when it is first drawn, and on Windows that takes a tenth of a second or more each: the first look around
   used to freeze. Here all of them are asked for at once, the page keeps running while they are made, and then one frame with
   everything in it is drawn behind the card, so pictures and shapes are on the card too. Returns what probe() returns, or null if the
   graphics went away meanwhile.
   Whatever goes wrong here, the ride starts. This only makes a ride smoother, so it may never keep anyone off the train */
async function ready(R,scene,cam,city,extra){const on={go:true},tm=R.toneMapping;let drop=null;try{drop=await Promise.race([warm(R,scene,cam,city,extra,on),pause(12000)])}catch(e){console.warn('Platform 12: preparing the graphics failed',e)}
  on.go=false;R.toneMapping=tm;R.setRenderTarget(null);return drop||null}
const pause=ms=>new Promise(f=>setTimeout(f,ms));
async function made(R,on){const g=R.getContext(),x=g.getExtension('KHR_parallel_shader_compile');if(!x)return;for(let i=0;i<600&&on.go&&!g.isContextLost();i++){if(R.info.programs.every(p=>g.getProgramParameter(p.program,x.COMPLETION_STATUS_KHR)!==false))return;await pause(25)}}
async function warm(R,scene,cam,city,extra,on){const g=R.getContext(),gone=()=>!on.go||g.isContextLost(),tm=R.toneMapping,small=o=>new T.WebGLRenderTarget(4,4,o);
  R.debug.checkShaderErrors=false;/* asking for errors makes the page wait for each one */
  const lin=small({type:T.HalfFloatType}),rgb=small({encoding:T.sRGBEncoding});city.behind();
  R.toneMapping=T.NoToneMapping;R.setRenderTarget(lin);R.compile(scene,cam);R.toneMapping=tm;R.setRenderTarget(null);await made(R,on);if(gone())return null;
  const drop=probe(R,scene,0);
  R.compile(scene,cam);R.setRenderTarget(rgb);R.compile(city.scene,cam);R.compile(city.soft,cam);if(extra)R.compile(scene,cam);R.setRenderTarget(null);await made(R,on);if(gone())return null;
  const was=[];[scene,city.scene].forEach(s=>s.traverse(e=>{was.push([e,e.visible,e.frustumCulled]);e.visible=true;e.frustumCulled=false}));
  try{city.draw(R,cam,extra?scene:null);R.render(scene,cam)}finally{was.forEach(([e,v,f])=>{e.visible=v;e.frustumCulled=f})}await pause(30);if(gone())return null;
  city.draw(R,cam,extra?scene:null);R.render(scene,cam);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));lin.dispose();rgb.dispose();await pause(30);return drop}
return{ready,pace,std,dim,shade,paper,light,platform,lit:{u,glsl:'uniform vec3 uGain;'+SWEEP,defines:DEF},u,SWEEP,DEF,surface,carriage,stand,see,tiles,glass,backdrop,outside,probe,dispose(){trash.forEach(t=>t.dispose&&t.dispose());trash.length=0}}};
window.P12Real.v=50;/* see metro.js */
})();
