/* Platform 12: The Abandoned Station. An add-on for The Ride (metro.js), loaded by index.html: P12Station.attach(live, {audio, reduce}).
   Once in a while the train stops at Platform 0, which is on no map. Riders may get off. Three jobs bring the train back to life:
   both breakers held at the same time, a door code read off four stopped clocks, and the signal at the end of the drain. Then run.
   Something is down there: the Echo. She has no path of her own. She walks exactly where a rider walked, does exactly what they did,
   a number of seconds later. So standing still lets her catch up, and going back means meeting her. She holds what you held, which is
   how one rider alone can hold two breakers.
   Times come from the clock (when), the same for everybody. In the station a rider's "p" text starts with ~ (see code and read below),
   which older pages skip. Riders share how far the jobs are, the levers, and whom she follows. Each page judges only its own rider.
   Files: station/, made by the scripts kept with the project. station.bin is the shape of the place, lm_*.webp four sets of baked
   light, tiles.webp the surfaces, echo.bin and skin*.webp her, k*.webp the attack, s.mp3 and x.mp3 the sound, cannon.js the physics. */
(function(){
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'')+'station/',VER='?v=1',PI=Math.PI;
const SLOT=2400,WARN=26,CHOICE=16,LIMIT=480,WALK=2.6,RUN=4.5,REACH=.82,BADGE='ride-zero';     /* seconds and metres */
const GAP=[24,24,19,17,15,6];                                                 /* how many seconds behind she is, by stage: 1 breakers, 2 code, 3 key, 4 signal, 5 run */
const SHOTS=46,SHOT=i=>i/20,FILM=2.3;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},rnd=(a,b)=>a+Math.random()*(b-a),turn0=a=>Math.atan2(Math.sin(a),Math.cos(a));
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const hash=n=>{let x=(n^0x51ab37d1)>>>0;x=Math.imul(x^x>>>16,0x45d9f3b)>>>0;x=Math.imul(x^x>>>16,0x45d9f3b)>>>0;return((x^x>>>16)>>>0)/4294967296};
/* the stop that belongs to the forty minutes ms falls in, kept clear of the moment a Ghost Hour begins. t: seconds since the train stops, negative before */
function when(ms){const s=ms/1000,id=Math.floor(s/SLOT);let at=0;for(let k=0;k<12;k++){at=id*SLOT+90+Math.floor(hash(id*16+k)*(SLOT-700));const g=window.P12Ghost&&window.P12Ghost.when;if(!g)break;let ok=true;for(let q=-60;q<=60;q+=20){const w=g((at+q)*1000);if(w.t>-75&&w.t<320)ok=false}if(ok)break}
  return{id,at:at*1000,t:s-at}}
const get=(f,k)=>{const one=o=>fetch(BASE+f+VER,o).then(r=>{if(!r.ok)throw new Error(f);return r[k]()});return one().catch(()=>one({cache:'reload'}))};
const unzip=async b=>{const h=new Uint8Array(b,0,2);if(h[0]!==31||h[1]!==139)return b;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
const bmp=(f,o)=>get(f,'blob').then(b=>createImageBitmap(b,{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none',...o}));
const css=`
.zs{position:absolute;inset:0;pointer-events:none;z-index:3;font:500 15px/1.4 var(--F);color:#f1ece2}
.zs [hidden]{display:none}
.zs-b{position:absolute;inset:0;background:#000;opacity:0}
.zs-v{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,transparent 40%,rgba(0,0,0,.93) 100%)}
.zs-o{position:absolute;left:max(22px,env(safe-area-inset-left,0px));top:calc(env(safe-area-inset-top,0px) + 20px);max-width:min(330px,calc(100vw - 200px));padding:11px 15px 12px;border-radius:8px;background:rgba(7,8,8,.78)}
.zs-o b{display:block;font-weight:600;font-size:15px}.zs-o span{display:block;margin-top:3px;color:#bdb8ad;font-size:14px;font-variant-numeric:tabular-nums}
.zs-m{position:absolute;left:50%;bottom:calc(30px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:max-content;max-width:min(560px,calc(100vw - 32px));padding:11px 18px;border-radius:8px;background:rgba(7,8,8,.84);text-align:center;font-size:16px}
.zs-m:empty{display:none}
.zs-p{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px;transform:rotate(-90deg)}.zs-p circle{fill:none;stroke:#e9dfc6;stroke-width:4;stroke-dasharray:170;stroke-dashoffset:calc(170*(1 - var(--p,0)))}
.zs-d{position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:rgba(255,255,255,.55)}
.zs-k,.zs-n{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:auto;border-radius:10px;box-shadow:0 20px 60px #000}
.zs-k{width:264px;padding:18px;background:#23292a;border:1px solid #475152}
.zs-k ol{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 0 14px;padding:0}.zs-k li{background:#0b0e0d;border-radius:6px;text-align:center;padding:6px 0 5px;font:600 25px/1.2 var(--N);color:#ffb95e;font-variant-numeric:tabular-nums}.zs-k li i{display:block;font:400 18px/1.2 var(--F);color:#aeb7b2}
.zs-k div{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.zs-k button,.zs-n button{min-height:46px;border:0;border-radius:6px;background:#3a4443;color:#f3f0e8;font:600 18px/1 var(--F);cursor:pointer}
.zs-k button:hover{background:#4c5857}.zs-k button:focus-visible,.zs-n button:focus-visible{outline:3px solid #ffb627;outline-offset:2px}.zs-k .w{grid-column:span 3;font-size:15px}
.zs-k.no li{color:#ff6a55}
.zs-n{width:min(400px,calc(100vw - 40px));padding:26px 26px 20px;background:#d8ceb2;color:#2b2519;font:500 18px/1.55 Georgia,"Times New Roman",serif}.zs-n p{margin:0 0 16px;white-space:pre-line}.zs-n button{padding:0 18px;font-size:15px;background:#5a4f38}
.zs-f{position:absolute;inset:0;width:100%;height:100%;background:#000}
.mt.zs-on .mt-top{justify-content:flex-end}.mt.zs-on .mt-line,.mt.zs-on .mt-tag,.mt.zs-on .mt-hint,.mt.zs-on .mt-b.zs-x,.mt.zs-on .rl-s,.mt.zs-on .rl-l{display:none}
@media(max-width:640px){.zs-o{top:calc(env(safe-area-inset-top,0px) + 76px);padding:8px 12px}.zs-m{bottom:calc(150px + env(safe-area-inset-bottom,0px));font-size:15px}}
@media(max-height:480px){.zs-k{transform:translate(-50%,-50%) scale(.8)}}`;

/* ================= LIGHT, shared by everything down there =================
   uA: how strong the four sets of baked light are (emergency, mains, train, red). uT: up to three torches, [x y z power] and [direction, 1].
   uE: where she is, and how much the lamps die around her */
const LIT=`
uniform vec4 uA;uniform vec4 uT[6];uniform vec4 uE;uniform vec4 uDk;uniform float uFog;
const vec3 CA=vec3(.80,.95,1.),CB=vec3(1.,.90,.70),CC=vec3(1.,.66,.33),CR=vec3(1.,.10,.055),CF=vec3(1.,.93,.80);
float gloom(vec3 P){vec3 d=P-uE.xyz;d.y*=.6;float k=mix(1.,.06+.94*smoothstep(1.2,8.5,length(d)),uE.w);return k*mix(1.,.03+.97*smoothstep(uDk.x-5.,uDk.x+1.,P.z*uDk.y),uDk.w);}
vec3 base(vec4 l,vec3 P){l*=l;return (CA*(l.r*uA.x)+CB*(l.g*uA.y)+CR*(l.a*uA.w))*gloom(P)+CC*(l.b*uA.z);}
void torch(vec3 P,vec3 N,vec3 V,float ro,out vec3 di,out vec3 sp){di=vec3(0.);sp=vec3(0.);float a=ro*ro,a2=a*a;
  for(int i=0;i<3;i++){vec4 p=uT[i*2],q=uT[i*2+1];if(p.w<.01)continue;vec3 L=p.xyz-P;float r2=dot(L,L),r=sqrt(r2);L/=r;float c=-dot(L,q.xyz),co=smoothstep(.80,.93,c)*.30+smoothstep(.90,.985,c)*.85+smoothstep(.30,.88,c)*.10+.012;
    vec3 e=CF*(p.w*co/(r2*.10+.55));float nl=max(dot(N,L),0.);di+=e*nl;vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),d=nh*nh*(a2-1.)+1.;sp+=e*nl*min(a2/(d*d*(a+.35))*.09,9.);}}
vec3 fog(vec3 c,vec3 P){float d=distance(P,cameraPosition);return mix(vec3(.0035,.0045,.0048)*(uA.x+uA.y),c,exp(-d*uFog));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const END=`gl_FragColor.rgb=max(gl_FragColor.rgb,vec3(0.));
#include <tonemapping_fragment>
#include <encodings_fragment>
gl_FragColor.rgb+=(ign(gl_FragCoord.xy)-.5)/200.;`;
/* the surfaces: colour, roughness, which tile (0 glazed, 1 floor, 2 terrazzo, 3 plaster, 4 concrete, 5 painted steel, 6 brick), how deep its relief is, metal, dirt */
const MAT={floor:['#77766e',.42,1,1,0,1],terra:['#8a8378',.36,2,.5,0,1],tact:['#a8861f',.6,4,.7,0,1],tile:['#c9cbb8',.22,0,1,0,1],tileg:['#2f5a4c',.24,5,.35,0,.7],plaster:['#8f8a7a',.9,3,1.2,0,1],conc:['#6f6c66',.85,4,1.2,0,1],ceil:['#7d7a70',.95,3,1.2,0,1],steel:['#33433f',.45,5,1,.3,1],rust:['#5a3a28',.8,5,1.5,.3,1],pipe:['#59605c',.5,5,1,.4,1],wood:['#5b3820',.5,4,.4,0,.7],dark:['#1b1d1f',.5,5,.4,.2,.5],brass:['#93733a',.32,5,.3,1,.7],red:['#7d1c18',.32,5,.4,.1,.8],cream:['#c8b88e',.35,5,.4,.1,.8],green:['#23453a',.45,5,.8,.2,1],brick:['#5e3a2e',.85,6,1.5,0,1],rail:['#77706a',.3,5,.6,1,.8],ballast:['#3b3835',1,4,2.4,0,1],rubble:['#6a6660',1,4,1.6,0,.8],white:['#b9b8ae',.5,5,.5,0,.8],seat:['#2a5a45',.95,4,.5,0,.6],chrome:['#8d9194',.2,5,.2,1,.6],paper:['#b0a688',.9,4,.3,0,1],glassd:['#0b1012',.08,5,.1,0,.3],black:['#08090a',.6,5,.3,0,.4],la:['#dff2ff',1,-1,0,0,0],lb:['#fff0d0',1,-2,0,0,0],lc:['#ffc070',1,-3,0,0,0],lr:['#ff2a16',1,-4,0,0,0]};

/* ================= THE PLACE ================= */
let files=null;
const fetchAll=low=>files||(files=Promise.all([get('station.bin','arrayBuffer').then(unzip),bmp('tiles.webp'),...'abcr'.split('').map(k=>bmp('lm_'+k+'.webp',low?{resizeWidth:1536,resizeHeight:1536,resizeQuality:'medium'}:{})),get('echo.bin','arrayBuffer').then(unzip),bmp('skin.webp'),bmp('skin_n.webp'),window.CANNON||new Promise((ok,no)=>{const s=document.createElement('script');s.src=BASE+'cannon.js'+VER;s.onload=()=>ok(window.CANNON);s.onerror=no;document.head.appendChild(s)})]).catch(e=>{files=null;throw e}));
const T_=-2.4;
/* the floor under a point */
const ground=(x,z)=>z>-30.15||x<3.5?0:Math.max(T_,(z+30.15)*.5);

function place(T,R,data,o){const [buf,tl,la,lb,lc,lr]=data,dv=new DataView(buf),hl=dv.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));let p=4+hl;const n=h.n,ni=h.cnt.reduce((a,b)=>a+b,0),bin=[],keep=x=>(bin.push(x),x);
  const take=(A,k)=>{const a=new A(buf.slice(p,p+k*A.BYTES_PER_ELEMENT));p+=k*A.BYTES_PER_ELEMENT;return a},P=take(Uint16Array,n*4),N=take(Int8Array,n*4),U=take(Uint16Array,n*2),I=take(Uint32Array,ni),[gx,gz,cell,nx,nz]=h.grid,G=take(Uint8Array,nx*nz*4);
  /* the tiles: eight pictures in one stack */
  const S=tl.width,c=document.createElement('canvas');c.width=S;c.height=S*8;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(tl,0,0,S,S*8);const tiles=keep(new T.DataArrayTexture(new Uint8Array(x.getImageData(0,0,S,S*8).data.buffer),S,S,8));tiles.format=T.RGBAFormat;tiles.wrapS=tiles.wrapT=T.RepeatWrapping;tiles.generateMipmaps=true;tiles.minFilter=T.LinearMipmapLinearFilter;tiles.magFilter=T.LinearFilter;tiles.anisotropy=o.low?1:4;tiles.needsUpdate=true;c.width=c.height=1;
  /* the four sets of light go into the four channels of one picture. It is made on the graphics card, one set at a time */
  const W=la.width,lm=keep(new T.WebGLRenderTarget(W,W,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false}));
  const qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),qm=keep(new T.ShaderMaterial({uniforms:{t:{value:null}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,vec2(u.x,1.-u.y)).g);}'})),qq=new T.Mesh(keep(new T.PlaneGeometry(2,2)),qm);qq.frustumCulled=false;qs.add(qq);
  const light=async()=>{const g=R.getContext(),ac=R.autoClear;for(const [i,b] of [la,lb,lc,lr].entries()){const t=new T.Texture(b);t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.needsUpdate=true;qm.uniforms.t.value=t;R.autoClear=false;R.setRenderTarget(lm);lm.texture.generateMipmaps=i===3;g.colorMask(i===0,i===1,i===2,i===3);qm.colorWrite=true;
      /* three.js sets the colour mask itself, so it is told what is there already */
      const cb=R.state.buffers.color,sm=cb.setMask;cb.setMask=()=>{};R.render(qs,qc);cb.setMask=sm;g.colorMask(true,true,true,true);cb.setMask(true);t.dispose();R.setRenderTarget(null);await new Promise(f=>setTimeout(f,12))}
    R.autoClear=ac;[la,lb,lc,lr].forEach(b=>b.close&&b.close())};
  const grid=keep(new T.DataTexture(G,nx,nz,T.RGBAFormat));grid.minFilter=grid.magFilter=T.LinearFilter;grid.needsUpdate=true;
  const V4=()=>new T.Vector4(),u={uA:{value:V4()},uT:{value:Array.from({length:6},V4)},uE:{value:V4()},uDk:{value:V4()},uFog:{value:.022},uLM:{value:lm.texture},uTl:{value:tiles},uGrid:{value:grid},uG:{value:new T.Vector4(gx,gz,cell*nx,cell*nz)},uRf:{value:null},uRM:{value:new T.Matrix4()},uRk:{value:0},uClip:{value:0},uTm:{value:0}};
  const c3=new T.Color(),m0=[],m1=[];h.mats.forEach(k=>{const m=MAT[k]||MAT.conc;c3.set(m[0]).convertSRGBToLinear();m0.push(new T.Vector4(c3.r,c3.g,c3.b,m[1]));m1.push(new T.Vector4(m[2],m[3],m[4],m[5]))});const NM=h.mats.length,v3=a=>new T.Vector3(...a);
  const mat=keep(new T.ShaderMaterial({defines:{NM},uniforms:{...u,uLo:{value:v3(h.lo)},uSz:{value:v3(h.sz)},uM0:{value:m0},uM1:{value:m1}},
    vertexShader:`attribute vec4 aP;attribute vec3 aN;attribute vec2 aU;uniform vec3 uLo,uSz;uniform vec4 uM0[NM];uniform vec4 uM1[NM];varying vec3 vP,vN;varying vec2 vU;flat varying vec4 vA,vB;
void main(){vP=uLo+aP.xyz*uSz;vN=aN;vU=aU;int m=int(aP.w*65535.+.5);vA=uM0[m];vB=uM1[m];gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader:`precision highp sampler2DArray;uniform sampler2D uLM,uRf;uniform sampler2DArray uTl;uniform mat4 uRM;uniform float uRk,uClip,uTm;varying vec3 vP,vN;varying vec2 vU;flat varying vec4 vA,vB;${LIT}
void main(){if(uClip>.5&&vP.y<-.015)discard;
if(vB.x<-.5){vec3 g=vB.x>-1.5?CA*uA.x*4.:vB.x>-2.5?CB*uA.y*4.5:vB.x>-3.5?CC*uA.z*3.5:CR*uA.w*5.;gl_FragColor=vec4(g*(vB.x>-3.5&&vB.x<-2.5?1.:gloom(vP))+vec3(.012,.012,.011),1.);}
else{vec3 N=normalize(vN),a=abs(N),Tx,Ty;vec2 q;if(a.y>.65){q=vP.xz;Tx=vec3(1.,0.,0.);Ty=vec3(0.,0.,1.);}else if(a.x>a.z){q=vP.zy;Tx=vec3(0.,0.,1.);Ty=vec3(0.,1.,0.);}else{q=vP.xy;Tx=vec3(1.,0.,0.);Ty=vec3(0.,1.,0.);}
vec3 V=normalize(cameraPosition-vP);float d=distance(cameraPosition,vP);
vec3 t=texture(uTl,vec3(q*.8333,vB.x)).rgb,n=texture(uTl,vec3(q*.093+.31,7.)).rgb,s=texture(uTl,vec3(q*vec2(.55,.21),7.)).rgb;
vec2 b=(t.rg-.5)*vB.y*mix(1.6,.5,smoothstep(2.,14.,d));
float ro=vA.w,wall=1.-step(.65,a.y),fl=step(.8,N.y)*step(abs(vP.y),.03);
/* dirt gathers low on walls, runs down them in streaks and lies in clouds on everything */
float dirt=smoothstep(.42,.72,n.r*.55+n.g*.45)*.65+wall*(smoothstep(.55,.8,s.b)*smoothstep(.40,.62,n.g)*.8+(1.-smoothstep(.0,.55,vP.y+n.g*.4))*.5);dirt=clamp(dirt*vB.w,0.,1.);
vec3 c=vA.rgb*(.35+1.3*t.b);c=mix(c,c*vec3(.30,.26,.20)+vec3(.006,.005,.003),dirt*.8);ro=mix(ro,.92,dirt*.55);
float rust=step(4.5,vB.x)*step(vB.x,5.5)*smoothstep(.46,.36,t.b)*vB.w;c=mix(c,vec3(.13,.045,.016)*(.5+t.b),rust*.85);ro=mix(ro,.95,rust);
float wet=max(fl*smoothstep(.47,.60,n.g*.65+n.r*.35),step(a.y,.65)*step(vP.y,-.8)*.5*smoothstep(.4,.6,s.b));if(vP.y<-1.2&&N.y>.6)wet=1.;
c*=mix(1.,.50,wet);ro=mix(ro,.07,wet*.95);b*=1.-.85*wet*fl;
N=normalize(N+Tx*b.x+Ty*b.y);
vec4 l=texture2D(uLM,vU);vec3 e=base(l,vP);e*=1.+dot(b,vec2(.0,.9))*wall;
vec3 di,sp;torch(vP,N,V,max(ro,.10),di,sp);float nv=max(dot(N,V),0.),F=pow(1.-nv,5.);
vec3 f0=mix(vec3(.045),vA.rgb*1.4,vB.z);
vec3 o=c*(e+di)*(1.-vB.z*.6)+sp*f0*14.*(1.-dirt*.6);
/* what a shiny surface picks up from the room around it. The wet floor gets a real mirror picture instead */
vec3 am=e*(.35+.65*(1.-ro));o+=am*(f0+(1.-ro)*F*.8)*.8*(1.-fl*uRk);
if(fl*uRk>.01){vec4 w=uRM*vec4(vP,1.);vec2 ru=w.xy/w.w*.5+.5+b*.05;vec3 r=texture2D(uRf,clamp(ru,.002,.998)).rgb;o+=r*(.035+.95*pow(1.-nv,4.))*mix(.16+.5*(1.-ro),1.25,wet)*uRk;}
gl_FragColor=vec4(fog(o,vP),1.);}
${END}}`}));
  const aP=new T.BufferAttribute(P,4,true),aN=new T.BufferAttribute(N,4,true),aU=new T.BufferAttribute(U,2,true),ix=new T.BufferAttribute(I,1),grp=new T.Group(),zones=[];let at=0;
  h.cnt.forEach((k,i)=>{const g=keep(new T.BufferGeometry()),[a,b]=h.box[i];g.setAttribute('aP',aP);g.setAttribute('aN',aN);g.setAttribute('aU',aU);g.setIndex(ix);g.setDrawRange(at,k);at+=k;const q=new T.Box3(v3(a),v3(b));g.boundingBox=q;g.boundingSphere=q.getBoundingSphere(new T.Sphere());const m=new T.Mesh(g,mat);m.matrixAutoUpdate=false;grp.add(m);zones.push(m)});
  const lum=(X,Z,out)=>{const i=clamp(Math.floor((X-gx)/cell),0,nx-1),j=clamp(Math.floor((Z-gz)/cell),0,nz-1),k=(j*nx+i)*4;out.set(...[0,1,2,3].map(q=>(G[k+q]/255)**2));return out};
  return{h,u,grp,zones,light,lum,keep,free(){bin.forEach(b=>b.dispose());bin.length=0}}}

/* ================= LOOSE THINGS: levers, doors, tins, the key. Lit by a small map of what falls on the floor ================= */
const THING_V=`attribute vec4 aC;varying vec3 vP,vN;varying vec4 vC,vL;uniform sampler2D uGrid;uniform vec4 uG;
#ifdef PIC
varying vec2 vT;
#endif
void main(){vec4 w=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
w=instanceMatrix*w;n=mat3(instanceMatrix)*n;
#endif
w=modelMatrix*w;vP=w.xyz;vN=normalize(mat3(modelMatrix)*n);vC=aC;
#ifdef USE_INSTANCING_COLOR
vC.rgb*=instanceColor;
#endif
#ifdef PIC
vT=uv;
#endif
vL=texture2D(uGrid,(w.xz-uG.xy)/uG.zw);gl_Position=projectionMatrix*viewMatrix*w;}`;
const THING_F=`varying vec3 vP,vN;varying vec4 vC,vL;uniform float uClip;${LIT}
#ifdef PIC
varying vec2 vT;uniform sampler2D uPic;
#endif
void main(){if(uClip>.5&&vP.y<-.015)discard;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(cameraPosition-vP),c=vC.rgb;float ro=max(vC.a,.12);
#ifdef PIC
vec4 pc=texture2D(uPic,vT);c*=pc.rgb*pc.rgb;if(pc.a<.35)discard;
#endif
vec3 di,sp;torch(vP,N,V,ro,di,sp);vec3 e=base(vL,vP)*(.62+.38*N.y);gl_FragColor=vec4(fog(c*(e+di)+sp*(.6+.6*(1.-ro))+e*pow(1.-max(dot(N,V),0.),4.)*.12*(1.-ro),vP),1.);
${END}}`;

/* ================= HER =================
   One skull, two faces, each on a bone of its own, so they can slide apart. Drawn three times: where she is, and twice a moment behind,
   thinner, so that she smears while she moves and gathers herself when she stops. */
function echoBody(T,[buf,im,im2],u,keep){const hl=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));let p=4+hl;
  const take=(A,n)=>{const a=new A(buf.slice(p,p+n*A.BYTES_PER_ELEMENT));p+=n*A.BYTES_PER_ELEMENT;return a},{n,ni,nd}=h,NB=h.bones.length,NA=NB+2;
  const q=take(Uint16Array,n*3),uv=take(Uint16Array,n*2),ix=take(Uint16Array,ni),dv=take(Uint16Array,nd),dd=take(Int16Array,nd*3),frames=Object.values(h.clips).reduce((a,b)=>a+b),mx=take(Int16Array,frames*NB*12),nm=take(Int8Array,n*3),bi=take(Uint8Array,n*4),bw=take(Uint8Array,n*4),co=take(Uint8Array,n*3),sd=take(Uint8Array,n);
  const rest=new Float32Array(n*3),kind=new Uint8Array(n*4);for(let i=0;i<n*3;i++)rest[i]=h.lo[i%3]+q[i]/65535*h.sz[i%3];
  for(let i=0;i<n;i++)for(let a=0;a<3;a++)kind[i*4+a]=co[i*3+a];h.groups.forEach(([k,s,l],g)=>{for(let i=s;i<s+l;i++)kind[ix[i]*4+3]=g*60});
  const g=keep(new T.BufferGeometry()),pos=new T.BufferAttribute(rest.slice(),3);g.setIndex(new T.BufferAttribute(ix,1));g.setAttribute('position',pos);g.setAttribute('uv',new T.BufferAttribute(uv,2,true));g.setAttribute('normal',new T.BufferAttribute(nm,3,true));g.setAttribute('aC',new T.BufferAttribute(kind,4,true));
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(bi),4));g.setAttribute('skinWeight',new T.BufferAttribute(bw,4,true));
  const tex=i=>{const t=keep(new T.Texture(i));t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;return t},map=tex(im),nor=tex(im2);
  const mk=()=>keep(new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...u,uMap:{value:map},uNor:{value:nor},uFade:{value:1},uDrip:{value:0}},
    vertexShader:`attribute vec4 aC;varying vec3 vP,vN,vQ;varying vec4 vC,vL;varying vec2 vU;uniform sampler2D uGrid;uniform vec4 uG;
#include <common>
#include <skinning_pars_vertex>
void main(){vU=uv;vC=aC;vQ=position;
#include <skinbase_vertex>
vec4 w=bindMatrix*vec4(position,1.);w=boneMatX*w*skinWeight.x+boneMatY*w*skinWeight.y+boneMatZ*w*skinWeight.z+boneMatW*w*skinWeight.w;
mat4 sk=boneMatX*skinWeight.x+boneMatY*skinWeight.y+boneMatZ*skinWeight.z+boneMatW*skinWeight.w;vN=normalize(mat3(modelMatrix)*(mat3(sk)*normal));w=modelMatrix*vec4(w.xyz,1.);vP=w.xyz;vL=texture2D(uGrid,(w.xz-uG.xy)/uG.zw);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec3 vP,vN,vQ;varying vec4 vC,vL;varying vec2 vU;uniform sampler2D uMap,uNor;uniform float uFade,uClip;${LIT}
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+3.7)*.29+vn(p*4.3+9.1)*.16;}
void main(){if(uClip>.5&&vP.y<-.015)discard;if(uFade<.99&&ign(gl_FragCoord.xy)>uFade)discard;
vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(!gl_FrontFacing)N=-N;float k=vC.a*4.25;vec3 c=vC.rgb*vC.rgb;float ro=.3,sk=1.;
if(k<.5){c=texture2D(uMap,vU).rgb;c*=c;c*=vec3(.74,.84,.85);vec3 x=dFdx(vP),y=dFdy(vP);vec2 a=dFdx(vU),b=dFdy(vU);vec3 Tn=x*b.y-y*a.y,Bn=y*a.x-x*b.x;float m=inversesqrt(max(max(dot(Tn,Tn),dot(Bn,Bn)),1e-20));vec3 t=texture2D(uNor,vU).xyz*2.-1.;N=normalize(N*t.z+(Tn*t.x+Bn*t.y)*m*1.2);ro=.46;sk=.6;}
else if(k<1.5){ro=.13;}
else if(k<2.5){/* the dress: grey cotton, black with water from the hem up */
  float f=sin(vQ.x*2.6+sin(vQ.y*1.3+vQ.z)*2.)*sin(vQ.y*1.9+vQ.x*1.4+sin(vQ.x*5.)*.6)*.5+.5,h=smoothstep(-7.5,2.5,vQ.y+f*1.4);float w=.5+.5*sin(vQ.x*310.)*sin(vQ.y*290.)*(1.-smoothstep(.3,1.2,(fwidth(vQ.x)+fwidth(vQ.y))*300.));c=mix(vec3(.010,.012,.012),vec3(.060,.066,.064),h);c*=(.62+.55*f)*(.88+.12*w);ro=mix(.34,.75,h);sk=mix(.8,.12,h);if(vQ.y<-6.6+f*1.1&&f>.62)discard;
  /* folds, and the grain of wet cloth */
  float z0=step(0.,vN.z)*7.,n1=fb(vec2(vQ.x*1.1+z0,vQ.y*.55)),n2=fb(vQ.xy*vec2(5.,3.)+z0),nx=fb(vec2(vQ.x*1.1+z0+.12,vQ.y*.55)),ny=fb(vec2(vQ.x*1.1+z0,vQ.y*.55+.12));vec3 g1=vec3((n1-nx)*7.,(n1-ny)*5.,0.),g2=vec3(n2-.5,n2-.5,0.);float fd=smoothstep(4.5,-5.,vQ.y);N=normalize(N+vec3(cos(vQ.x*5.2+sin(vQ.y*.55+vQ.z)*1.7)*(.10+.42*fd)+g1.x*.45+g2.x*.3,g1.y*.35+g2.y*.3,0.));c*=.45+1.0*n1*(.6+.8*n2)+.25*sin(vQ.x*5.2+sin(vQ.y*.55+vQ.z)*1.7)*fd;c=mix(c,c*vec3(.55,.36,.26),smoothstep(.45,.7,n1*.6+n2*.4)*.8);}
else{ro=.34;sk=.34;}
vec3 di,sp;torch(vP,N,V,ro,di,sp);vec3 e=base(vL,vP+(cameraPosition-vP)*.35)*(.55+.45*N.y)*.9;float r=pow(1.-max(dot(N,V),0.),3.);
vec3 o=c*(e+di)+sp*.34*sk+e*r*.35;
gl_FragColor=vec4(fog(o,vP),1.);
${END}}`}));
  const at={};let off=0;for(const k in h.clips){at[k]=[off,h.clips[k]];off+=h.clips[k]}
  const [ra,ta]=h.ms,M=new Float32Array(NB*12),HB=h.bones.indexOf('head'),NK=['neck01','neck02','neck03','head'].map(k=>h.bones.indexOf(k)),jaw=[-1,-1],m4=new T.Matrix4(),m5=new T.Matrix4(),rot=new T.Matrix4(),eu=new T.Euler();
  const one=()=>{const m=mk(),bones=Array.from({length:NA},()=>new T.Bone()),sk=new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),mesh=new T.SkinnedMesh(g,m);mesh.bindMode='detached';mesh.bind(sk,new T.Matrix4());sk.update=()=>{if(sk.boneTexture)sk.boneTexture.needsUpdate=true};mesh.frustumCulled=false;mesh.scale.setScalar(h.scale);return{mesh,sk,m}};
  const L=[one(),one(),one()],lift=-Math.min(...[0]);
  /* mix: [[clip, 0..1 through it, weight]…]. yaw, pitch: how far the head has turned towards you. split: how far the two faces have slid apart */
  function pose(i,mix,yaw,pitch,split,tilt){const {sk}=L[i],E=sk.boneMatrices;M.fill(0);for(const [k,v,w] of mix){if(w<.002)continue;const [s,l]=at[k],f=((v%1)+1)%1*l,a=Math.floor(f),A=(s+a)*NB*12,B=(s+(a+1)%l)*NB*12,e=f-a;for(let j=0;j<NB*12;j++)M[j]+=(mx[A+j]*(1-e)+mx[B+j]*e)/32767*(j%4===3?ta:ra)*w}
    const put=(b,s)=>{const e=b*16;for(let r=0;r<3;r++)for(let k=0;k<4;k++)E[e+k*4+r]=M[s+r*4+k];E[e+3]=E[e+7]=E[e+11]=0;E[e+15]=1};for(let b=0;b<NB;b++)put(b,b*12);
    const s=HB*12,j=h.head,x=M[s]*j[0]+M[s+1]*j[1]+M[s+2]*j[2]+M[s+3],y=M[s+4]*j[0]+M[s+5]*j[1]+M[s+6]*j[2]+M[s+7],z=M[s+8]*j[0]+M[s+9]*j[1]+M[s+10]*j[2]+M[s+11];
    NK.forEach((b,n)=>{const f=[.18,.42,.70,1][n];rot.makeRotationFromEuler(eu.set(pitch*f,yaw*f,tilt*f,'YXZ'));m4.makeTranslation(x,y,z).multiply(rot).multiply(m5.makeTranslation(-x,-y,-z)).multiply(m5.fromArray(E,b*16));m4.toArray(E,b*16)});
    const t=h.turn;[1,-1].forEach((g,n)=>{rot.makeRotationFromEuler(eu.set(-.05*split,g*split,g*split*.22,'YXZ'));m4.fromArray(E,HB*16).multiply(m5.makeTranslation(t[0],t[1],t[2])).multiply(rot).multiply(m5.makeTranslation(-t[0],-t[1],-t[2])).toArray(E,(NB+n)*16)})}
  function mouths(a,b){const o=[0,Math.round(a*30)/30,Math.round(b*30)/30];if(o[1]===jaw[0]&&o[2]===jaw[1])return;jaw[0]=o[1];jaw[1]=o[2];const P=pos.array;for(let i=0;i<nd;i++){const v=dv[i],k=o[sd[v]]/32767*h.ds;for(let a=0;a<3;a++)P[v*3+a]=rest[v*3+a]+dd[i*3+a]*k}pos.needsUpdate=true}
  const w3=new T.Vector3(),head=(i,o)=>{const e=L[i].sk.boneMatrices,s=HB*16,j=h.eyes;return o.set(e[s]*j[0]+e[s+4]*j[1]+e[s+8]*j[2]+e[s+12],e[s+1]*j[0]+e[s+5]*j[1]+e[s+9]*j[2]+e[s+13],e[s+2]*j[0]+e[s+6]*j[1]+e[s+10]*j[2]+e[s+14]).applyMatrix4(L[i].mesh.matrixWorld)};
  L.forEach((l,i)=>pose(i,[['stand',0,1]],0,0,0,0));
  return{L,pose,mouths,head,free(){L.forEach(l=>l.sk.dispose())}}}

/* ---- a rider's trail: where they were and what they did, 20 times a second ---- */
function Trail(){const D=[];let hint=0;const N=8;
  return{get n(){return D.length/N},get t0(){return D.length?D[0]:Infinity},get t1(){return D.length?D[D.length-N]:-Infinity},
    push(t,x,y,z,yaw,mode,hold,em){D.push(t,x,y,z,yaw,mode,hold,em)},
    at(t,o){const n=D.length/N;if(!n)return null;let i=Math.min(hint,n-1);while(i>0&&D[i*N]>t)i--;while(i<n-1&&D[(i+1)*N]<=t)i++;hint=i;const a=i*N,b=Math.min(i+1,n-1)*N,k=b>a?clamp((t-D[a])/(D[b]-D[a]||1),0,1):0;
      o.x=lerp(D[a+1],D[b+1],k);o.y=lerp(D[a+2],D[b+2],k);o.z=lerp(D[a+3],D[b+3],k);o.yaw=D[a+4]+turn0(D[b+4]-D[a+4])*k;o.mode=D[a+5];o.hold=D[a+6];o.em=D[a+7];return o},
    /* the freshest moment this rider was within r of a point */
    near(x,z,y,r,from,to){let best=-1;for(let i=D.length-N;i>=0&&D[i]>from;i-=N*2)if(D[i]<to&&Math.abs(D[i+2]-y)<1&&(D[i+1]-x)**2+(D[i+3]-z)**2<r*r){best=D[i];break}return best}}}

/* a rider's place in 19 characters: x and z to the centimetre or so, where they look, what they hold, the job, and whom she follows */
const B36=(n,l)=>Math.max(0,Math.min(36**l-1,Math.round(n))).toString(36).padStart(l,'0');
const pack=o=>'~'+B36(o.id%36,1)+B36((o.x+5)*40,2)+B36((o.z+70)*200,3)+B36((turn0(o.yaw)+PI)*200,2)+B36(o.mode+4*o.hold,1)+B36(o.em%36,1)+B36(o.stage,1)+B36(o.st,1)+B36(o.who,2)+B36(o.gap*10,2)+B36(o.y*10,1);
const unpack=s=>{if(typeof s!=='string'||!/^~[0-9a-z]{17}$/.test(s))return null;const n=(a,l)=>parseInt(s.substr(a,l),36),h=n(9,1);return{id:n(1,1),x:n(2,2)/40-5,z:n(4,3)/200-70,yaw:n(7,2)/200-PI,mode:h%4,hold:Math.floor(h/4),em:n(10,1),stage:n(11,1),st:n(12,1),who:n(13,2),gap:n(15,2)/10,y:n(17,1)/10}};
const tag2=id=>{let h=7;for(const c of String(id))h=(h*31+c.charCodeAt(0))%1295;return h+1};

const SYM=['▲','●','■','✚'];
const NOTES=[`They say a woman walks around down here, and that she is always a little way behind you.

She doesn't chase. She copies.

Keep walking.`,`NIGHT STAFF

There are two breakers, one in each machine room. Hold both down at the same time or nothing comes on.

If you are alone, use her. She does everything you did.`,`I stopped to read this.

Don't.`];

/* ================= THE EVENT ================= */
function attach(live,o){if(live.station||!live.wait||!live.real||!live.hold||typeof DecompressionStream==='undefined')return;live.station=true;
  const T=live.T,X=live.real,me=live.me,ride=live.ride,ctx=live.ctx,root=live.root,reduce=!!(o&&o.reduce),own=!!ctx.stationNow,touch=matchMedia('(pointer:coarse)').matches,low=!ctx.high;
  if(!document.getElementById('zsCss')){const s=$('style');s.id='zsCss';s.textContent=css;document.head.appendChild(s)}
  const S={st:'idle',t:0,id:-1,over:-1,T:0,stage:1,dead:false,k:1,ready:0,alive:true};
  const P={x:.6,y:0,z:0,vx:0,vz:0,vy:0,up:0,yaw:-PI/2,pitch:0,sp:0,bob:0,mode:0,hold:0,em:0,eye:1.55};
  const E={on:false,who:0,p:-1,gap:34,x:0,y:0,z:0,yaw:0,mode:0,hold:0,em:0,sp:0,u:0,mix:[0,0,1,0,0],split:0,look:0,pit:0,open:0,vis:0,hide:0,steps:0,wave:0,fade:0,ox:0,oz:0};
  const now=()=>live.now?live.now():Date.now(),clock=()=>(o&&o.when||when)(now()),here=()=>!document.hidden&&document.hasFocus()&&!!live.renderer;
  const busyElse=()=>!!live.hunt||!!live.scare||!!(live.yoruState&&!/^(idle|after)$/.test(live.yoruState.st))||!!(live.ghostState&&/warn|hunt|film|won/.test(live.ghostState.st));

  /* ---- the writing on the screen ---- */
  const hud=$('div','zs','<div class="zs-v"></div><div class="zs-d" hidden></div><div class="zs-o" hidden><b></b><span></span></div><svg class="zs-p" viewBox="0 0 64 64" hidden><circle cx="32" cy="32" r="27"/></svg><div class="zs-m" role="status" aria-live="polite"></div><div class="zs-b"></div>');root.insertBefore(hud,root.querySelector('.mt-top'));
  const q=c=>hud.querySelector(c),black=q('.zs-b'),vig=q('.zs-v'),dotE=q('.zs-d'),obj=q('.zs-o'),objT=obj.firstChild,objS=obj.lastChild,ring=q('.zs-p'),msg=q('.zs-m'),nextB=[...root.querySelectorAll('.mt-btns .mt-b')].find(b=>b.textContent==='Next stop');if(nextB)nextB.classList.add('st-x','zs-x');
  let msgT=0,panel=null;const say=(t,s)=>{msg.textContent=t;msgT=s||4},set=(e,t)=>{if(e.textContent!==t)e.textContent=t};
  const shut=()=>{if(!panel)return;panel.remove();panel=null;root.focus({preventScroll:true});if(!touch&&!ride.paused)live.grab()};
  function open(e){shut();if(document.pointerLockElement)document.exitPointerLock();panel=e;hud.appendChild(e);const b=e.querySelector('button');if(b)b.focus({preventScroll:true})}

  /* ---- sound. s.mp3: one-off sounds, played from where they happen. x.mp3: beds and the attack, in stereo ---- */
  let ac=null,out=null,bank=null,nodes=[],beds={};const audio=()=>{const a=o&&o.audio?o.audio():null;return a&&a.state!=='closed'?a:null};
  const decode=(a,b)=>new Promise((ok,no)=>{const p=a.decodeAudioData(b,ok,no);if(p&&p.catch)p.catch(no)});
  function sounds(){const a=audio();if(!a||bank)return;ac=a;bank={};out=a.createGain();out.connect(a.destination);[['s','s.mp3'],['x','x.mp3']].forEach(([k,f])=>get(f,'arrayBuffer').then(b=>decode(a,b)).then(b=>{if(bank)bank[k]=b}).catch(()=>{}))}
  const hear=(p,x,y,z)=>{const a=cam.rotation.y,dx=x-cam.position.x,dz=z-cam.position.z,c=Math.cos(a),s=Math.sin(a),X_=c*dx-s*dz,Z_=s*dx+c*dz,Y_=y-cam.position.y;if(p.positionX){p.positionX.value=X_;p.positionY.value=Y_;p.positionZ.value=Z_}else p.setPosition(X_,Y_,Z_);return Math.hypot(dx,dz,Y_)};
  /* at: null = in your head, 'her' = from her, or [x, y, z]. reach: metres at which it is half as loud */
  function play(name,vol,at,opt){const M=MARKS[name];if(!M||!ac||!bank||!bank[M[0]]||!audio()||S.dead||nodes.length>26)return null;opt=opt||{};const s=ac.createBufferSource(),g=ac.createGain();s.buffer=bank[M[0]];s.playbackRate.value=opt.rate||1;let p=null,lp=null;
    if(at){lp=ac.createBiquadFilter();lp.type='lowpass';p=ac.createPanner();p.panningModel='HRTF';p.distanceModel='linear';p.rolloffFactor=0;s.connect(lp).connect(p).connect(g)}else s.connect(g);
    g.connect(opt.raw?ac.destination:out);const n={s,g,p,lp,at,vol,reach:opt.reach||6,end:ac.currentTime+(opt.loop?1e9:(opt.wait||0)+M[2]/(opt.rate||1))+.1};put(n,1);if(opt.loop){s.loop=true;s.loopStart=M[1];s.loopEnd=M[1]+M[2];s.start(ac.currentTime,M[1])}else s.start(ac.currentTime+(opt.wait||0),M[1],M[2]);nodes.push(n);s.onended=()=>g.disconnect();return n}
  function put(n,first){if(!n.at){if(first)n.g.gain.value=n.vol;return}const a=n.at==='her'?[E.x,E.y+(n.y||1.3),E.z]:n.at,d=hear(n.p,a[0],a[1],a[2]),far=Math.abs(a[1]-cam.position.y)>2.2?.45:1,k=n.vol*far/(1+(d/n.reach)*(d/n.reach));if(first)n.g.gain.value=k;else n.g.gain.setTargetAtTime(k,ac.currentTime,.05);n.lp.frequency.value=clamp(15000*far/(1+d*.12),500,15000)}
  const fadeOut=(n,s)=>{if(n&&ac){n.g.gain.cancelScheduledValues(ac.currentTime);n.g.gain.setTargetAtTime(0,ac.currentTime,s/3);try{n.s.stop(ac.currentTime+s*2)}catch(e){}}};
  function hush(s){nodes.forEach(n=>fadeOut(n,s));nodes=[];beds={}}
  const bed=(k,v,rate)=>{if(!ac||!bank||!bank.x)return;let n=beds[k];if(!n){if(v<.01)return;n=beds[k]=play(k,0,null,{loop:1});if(!n)return}n.g.gain.setTargetAtTime(v,ac.currentTime,.25);if(rate)n.s.playbackRate.setTargetAtTime(rate,ac.currentTime,.4)};
  /* the train goes quiet with S.k. Other add-ons wrap these two as well, so they are never put back while the ride is open */
  const r0=ctx.rumble,p0=ctx.play;ctx.rumble=k=>r0(S.dead?k:k*S.k);ctx.play=(...a)=>{if(S.dead||S.k>.5)p0(...a)};

  /* ---- the scene ---- */
  const scene=new T.Scene();scene.background=new T.Color(0x000000);const cam=new T.PerspectiveCamera(72,1,.05,140);cam.rotation.order='YXZ';cam.layers.enable(1);
  /* the riders' materials are the train's. With the same number of lights in the scene they need no second version of their shaders */
  const key=new T.DirectionalLight(0xffffff,.0001);scene.add(key,key.target);
  let W=null,B=null,fix=null,rt=null,phys=null,loading=null;
  const v=new T.Vector3(),w3=new T.Vector3(),m4=new T.Matrix4(),q4=new T.Quaternion(),eu=new T.Euler(),one=new T.Vector3(1,1,1),lum=new T.Vector4();
  function prep(){if(loading)return loading;const R=live.renderer;if(!R)return Promise.reject(new Error('no graphics'));sounds();
    return loading=fetchAll(low).then(async d=>{if(S.dead||live.renderer!==R)throw new Error('gone');files=null;/* the pictures are handed over to the graphics card, a second visit fetches them from the browser's own store */
      const w=place(T,R,d,{low});await pause(20);if(S.dead||live.renderer!==R)throw new Error('gone');const b=echoBody(T,d.slice(6,9),w.u,w.keep);[d[7],d[8]].forEach(i=>w.keep({dispose(){i.close&&i.close()}}));await pause(20);
      const f=furnish(w,d[9]);scene.add(w.grp,f.grp);b.L.forEach(l=>{l.mesh.visible=false;scene.add(l.mesh)});W=w;B=b;fix=f;phys=f.phys;rt=w.keep(new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType}));W.R=R;
      /* the shaders are asked for now, and the browser makes them while the train is still moving */
      scene.environment=live.scene.environment;try{R.compile(scene,cam);R.setRenderTarget(rt);R.compile(scene,cam);R.setRenderTarget(null)}catch(e){console.warn(e)}
      S.ready=1}).catch(e=>{loading=null;throw e})}
  const pause=ms=>new Promise(f=>setTimeout(f,ms));
  function drop(){if(!W)return;live.others&&0;const lost=!live.renderer||live.renderer!==W.R;[W.grp,fix.grp,...B.L.map(l=>l.mesh)].forEach(e=>scene.remove(e));B.free();fix.free();if(!lost)W.free();W=B=fix=phys=rt=null;loading=null;S.ready=0}

  /* ---- what is not nailed down, and what is written on the walls ---- */
  let SOLID=[];
  function furnish(W,CN){/* the one open door of the train is a gap in its side */SOLID=W.h.sol.flatMap(b=>b[0]===-1&&b[1]<-30&&b[3]>30?[[-1.2,b[1],.12,-.74,9],[-1.2,.74,.12,b[3],9]]:[b]);const {u,keep}=W,g=new T.Group(),c=new T.Color(),dots=[];
    const mk=(pic,extra)=>keep(new T.ShaderMaterial({side:T.DoubleSide,defines:pic?{PIC:1}:{},uniforms:{...u,uPic:{value:pic||null}},vertexShader:THING_V,fragmentShader:THING_F,...extra}));const thing=mk(null);
    /* parts: [shape, colour, roughness, x, y, z, rx, ry, rz] */
    const join=parts=>{const P=[],N=[],C=[],I=[];parts.forEach(([s,col,ro,x=0,y=0,z=0,rx=0,ry=0,rz=0])=>{const b=P.length/3;m4.compose(v.set(x,y,z),q4.setFromEuler(eu.set(rx,ry,rz)),one);s.applyMatrix4(m4);const p=s.attributes.position,n=s.attributes.normal,q=s.index;c.set(col).convertSRGBToLinear();for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(c.r,c.g,c.b,ro)}for(let i=0;i<(q?q.count:p.count);i++)I.push(b+(q?q.getX(i):i));s.dispose()});
      const e=keep(new T.BufferGeometry());e.setAttribute('position',new T.Float32BufferAttribute(P,3));e.setAttribute('normal',new T.Float32BufferAttribute(N,3));e.setAttribute('aC',new T.Float32BufferAttribute(C,4));e.setIndex(I);return e};
    const bx=(a,b,d)=>new T.BoxGeometry(a,b,d),cy=(a,b,h,n)=>new T.CylinderGeometry(a,b,h,n||14),to=(r,t,n)=>new T.TorusGeometry(r,t,8,n||26);
    const put=(geo,x,y,z,ry)=>{const m=new T.Mesh(geo,thing);m.position.set(x,y,z);m.rotation.y=ry||0;g.add(m);return m};
    /* the two breakers */
    const lg=join([[cy(.016,.016,.30),'#8d9194',.25,0,.15,0],[cy(.027,.030,.13),'#8f1d16',.35,0,.34,0],[bx(.09,.06,.07),'#1b1d1f',.4]]);const levers=[1,-1].map(s=>put(lg,11.6,1.36,s*17.70,s>0?PI:0)),lights=[1,-1].map(s=>{const m=new T.Mesh(keep(new T.SphereGeometry(.032,12,8)),keep(new T.MeshBasicMaterial({color:0x3a0500})));m.position.set(11.86,1.5,s*17.74);g.add(m);return m});
    /* the doors of the ticket office, their locks, and the key in its box */
    const dg=join([[bx(.98,2.06,.045),'#4b2d19',.45,.49,1.03,0],[bx(.70,.62,.052),'#3a2213',.5,.49,.52,0],[bx(.72,.70,.052),'#0d1112',.1,.49,1.5,0],[cy(.022,.022,.13,10),'#93733a',.25,.90,1.02,0,PI/2]]),office=[-1,1].map(s=>put(dg,17.41,0,s*3.5));
    const kg=join([[bx(.17,.25,.05),'#2b3233',.5],...Array.from({length:12},(_,i)=>[bx(.036,.030,.016),'#b9b8ae',.5,-.048+i%3*.048,.012-Math.floor(i/3)*.036,-.03]),[bx(.12,.045,.014),'#1a0d06',.15,0,.085,-.026]]);put(kg,18.68,1.36,-3.62);put(kg,18.68,1.36,3.62,PI);
    const keyG=join([[to(.030,.007,18),'#c9a04a',.2,0,.05,0],[cy(.007,.007,.12,8),'#c9a04a',.2,0,-.03,0],[bx(.030,.012,.006),'#c9a04a',.2,.014,-.075,0],[bx(.022,.012,.006),'#c9a04a',.2,.010,-.052,0],[bx(.05,.075,.006),'#a1261c',.6,0,-.14,.012]]),keyM=put(keyG,20.17,1.52,0,PI/2);
    /* the signal wheel */
    const wg=join([[to(.25,.022,30),'#8f1d16',.35],[cy(.045,.05,.09),'#8d9194',.25,0,0,0,PI/2],...[0,1,2,3].map(i=>[bx(.48,.026,.02),'#7a1a14',.4,0,0,0,0,0,i*PI/4])]),wheel=put(wg,5.5,-1.15,-66.33);
    const lampM=keep(new T.MeshBasicMaterial({color:0xff1a08})),sig=new T.Mesh(keep(new T.CircleGeometry(.09,24)),lampM);sig.position.set(6.7,.22,-66.63);g.add(sig);
    /* the train's doors */
    const tg=join([[bx(.045,.92,.80),'#7d1c18',.3,0,.44,0],[bx(.045,1.12,.09),'#7d1c18',.3,0,1.45,.355],[bx(.045,1.12,.09),'#7d1c18',.3,0,1.45,-.355],[bx(.045,.16,.80),'#c8b88e',.3,0,2.05,0],[bx(.05,.02,.80),'#93733a',.3,0,.89,0]]),leaf=[-1,1].map(s=>put(tg,-.17,0,s*1.24));

    /* ---- pictures: posters, name boards, clocks, notes. All on one sheet ---- */
    const cv=document.createElement('canvas');cv.width=cv.height=2048;const x=cv.getContext('2d'),quads=[],pic=keep(new T.CanvasTexture(cv));window.P12GL.keep(pic);pic.anisotropy=low?2:8;pic.generateMipmaps=true;pic.minFilter=T.LinearMipmapLinearFilter;
    x.fillStyle='#14110c';x.fillRect(0,0,2048,2048);
    const old=(X_,Y_,w,h,k)=>{x.save();x.beginPath();x.rect(X_,Y_,w,h);x.clip();for(let i=0;i<k;i++){const a=X_+hash(i*7+w)*w,b=Y_+hash(i*13+h)*h,r=10+hash(i*3)*90,s=x.createRadialGradient(a,b,0,a,b,r);s.addColorStop(0,`rgba(${34+20*hash(i)},${24},${12},${.10+.30*hash(i*5)})`);s.addColorStop(1,'rgba(30,20,10,0)');x.fillStyle=s;x.fillRect(a-r,b-r,r*2,r*2)}
      x.fillStyle='#3a342a';for(let i=0;i<k/5;i++){const a=X_+hash(i*31+w)*w,b=Y_+(hash(i*17)>.5?h:0);x.beginPath();x.moveTo(a,b);for(let j=0;j<7;j++)x.lineTo(a+(hash(i*9+j)-.5)*90,b+(hash(i*11+j)-.5)*80);x.fill()}x.restore()};
    const SR='Georgia,"Times New Roman",serif',SA='"Helvetica Neue",Arial,sans-serif';
    const poster=(X_,Y_,i)=>{const w=320,h=416,D=[['#1d4a52','#e2b356','SEE THE COAST','by the last train'],['#6b2620','#e8d3a0','MIND','who is behind you'],['#27402c','#e7c98c','GARDEN ROAD','flowers all year'],['#1a1f3a','#e8dcc0','HAVE YOU SEEN HER?','last seen on this platform']][i],[a,b,t,s]=D;x.fillStyle=a;x.fillRect(X_,Y_,w,h);x.fillStyle=b;x.textAlign='center';
      if(i===0){x.beginPath();x.arc(X_+225,Y_+110,46,0,7);x.fill();x.fillStyle='#0f2d33';x.beginPath();x.moveTo(X_,Y_+300);for(let k=0;k<=w;k+=8)x.lineTo(X_+k,Y_+210+Math.sin(k*.03)*30+Math.sin(k*.09)*8);x.lineTo(X_+w,Y_+300);x.fill()}
      else if(i===1){/* two people walking, one after the other, in step */[[205,1,b],[110,.95,'#d9b98a']].forEach(([k,z,f])=>{x.fillStyle=f;x.save();x.translate(X_+k,Y_+95);x.scale(z,z);x.beginPath();x.arc(0,0,20,0,7);x.fill();x.fillRect(-16,24,32,78);x.lineWidth=14;x.strokeStyle=f;x.lineCap='round';x.beginPath();x.moveTo(-4,100);x.lineTo(-30,180);x.moveTo(4,100);x.lineTo(32,176);x.moveTo(-10,34);x.lineTo(22,82);x.moveTo(10,34);x.lineTo(-24,80);x.stroke();x.restore()})}
      else if(i===2){for(let k=0;k<26;k++){x.fillStyle=k%3?'#c9583d':b;x.beginPath();x.arc(X_+40+hash(k)*240,Y_+70+hash(k+50)*200,12+hash(k+9)*14,0,7);x.fill()}}
      else{x.fillStyle='#cfc4a6';x.fillRect(X_+70,Y_+50,180,220);const G=x.createRadialGradient(X_+160,Y_+150,10,X_+160,Y_+160,110);G.addColorStop(0,'#8b8270');G.addColorStop(1,'#1d1a16');x.fillStyle=G;x.fillRect(X_+78,Y_+58,164,204);/* a photograph that moved: two faces, not quite one over the other */[-15,15].forEach(d=>{x.fillStyle='rgba(205,196,174,.55)';x.beginPath();x.ellipse(X_+160+d,Y_+150,37,50,0,0,7);x.fill();x.fillStyle='rgba(20,15,12,.75)';[-15,15].forEach(e=>{x.beginPath();x.ellipse(X_+160+d+e,Y_+143,6,5,0,0,7);x.fill()});x.beginPath();x.ellipse(X_+160+d,Y_+176,9,4,0,0,7);x.fill()});x.fillStyle='rgba(18,14,11,.9)';x.beginPath();x.ellipse(X_+160,Y_+103,60,26,0,PI,0);x.fill();x.fillRect(X_+100,Y_+103,16,120);x.fillRect(X_+204,Y_+103,16,120)}
      x.fillStyle=b;x.font=`700 ${t.length>14?27:t.length>6?33:54}px ${SR}`;x.fillText(t,X_+w/2,Y_+335);x.font='italic 400 24px '+SR;x.fillText(s,X_+w/2,Y_+375);old(X_,Y_,w,h,26)};
    [0,1,2,3].forEach(i=>poster(i*328,0,i));
    const board=(X_,Y_,w,h,f)=>{x.save();x.translate(X_,Y_);x.beginPath();x.rect(0,0,w,h);x.clip();f(w,h);x.restore()};
    /* the name board. Somebody scratched the name away */
    board(0,430,1024,256,(w,h)=>{x.fillStyle='#d9d6c8';x.fillRect(0,0,w,h);x.fillStyle='#1c4035';x.fillRect(0,0,w,34);x.fillRect(0,h-34,w,34);x.fillStyle='#17181a';x.textAlign='center';x.font='700 104px '+SA;x.fillText('PLATFORM 0',w/2,166);x.strokeStyle='#8d897b';x.lineWidth=3;for(let i=0;i<34;i++){const a=300+hash(i+3)*420,b=70+hash(i+90)*110;x.beginPath();x.moveTo(a,b);x.lineTo(a+(hash(i)-.3)*190,b+(hash(i+7)-.5)*50);x.stroke()}});old(0,430,1024,256,40);
    board(0,694,1400,236,(w,h)=>{x.fillStyle='#08090a';x.fillRect(0,0,w,h);x.fillStyle='#c98d2c';x.textAlign='left';x.font='600 46px '+SA;[['01:10','Nowhere','Platform 0','On time'],['01:10','Nowhere','Platform 0','On time'],['01:10','','Platform 0','Behind you']].forEach((r,i)=>r.forEach((t,j)=>{x.globalAlpha=i===2&&j===3?1:.55;x.fillText(t,[40,240,640,1040][j],70+i*66)}));x.globalAlpha=1});
    board(1040,430,560,256,(w,h)=>{x.fillStyle='#23312c';x.fillRect(0,0,w,h);x.fillStyle='#e4dfcd';x.textAlign='center';x.font='600 66px '+SA;x.fillText('↓  SIGNAL',w/2,112);x.font='400 38px '+SA;x.fillText('Staff only below here',w/2,186)});old(1040,430,560,256,20);
    board(1610,430,430,256,(w,h)=>{x.fillStyle='#23312c';x.fillRect(0,0,w,h);x.fillStyle='#e4dfcd';x.textAlign='center';x.font='600 58px '+SA;x.fillText('BREAKERS',w/2,112);x.font='400 34px '+SA;x.fillText('Machine rooms A, B',w/2,180)});old(1610,430,430,256,20);
    NOTES.forEach((t,i)=>board(1410+i*210,694,200,260,(w,h)=>{x.fillStyle='#e6dcbe';x.fillRect(0,0,w,h);x.fillStyle='#33291a';x.font='italic 400 15px '+SR;x.textAlign='left';let y=30;t.split('\n').forEach(l=>{let a='';l.split(' ').forEach(k=>{if(x.measureText(a+k).width>w-34){x.fillText(a,16,y);y+=19;a=''}a+=k+' '});x.fillText(a,16,y);y+=19})}));
    /* the four clocks, each with its own sign and its own hour */
    const clocks=set=>{set.forEach((hr,i)=>board(i*330,970,320,420,()=>{x.fillStyle='#0f1112';x.fillRect(0,0,320,420);x.fillStyle='#e9e4d2';x.beginPath();x.arc(160,160,150,0,7);x.fill();x.strokeStyle='#17181a';for(let k=0;k<60;k++){const a=k*PI/30,l=k%5?8:22;x.lineWidth=k%5?2:7;x.beginPath();x.moveTo(160+Math.sin(a)*142,160-Math.cos(a)*142);x.lineTo(160+Math.sin(a)*(142-l),160-Math.cos(a)*(142-l));x.stroke()}
        x.fillStyle='#17181a';x.textAlign='center';x.textBaseline='middle';x.font='600 30px '+SR;for(let k=1;k<=12;k++)x.fillText(k,160+Math.sin(k*PI/6)*102,162-Math.cos(k*PI/6)*102);x.textBaseline='alphabetic';
        const hand=(a,l,wd)=>{x.strokeStyle='#0b0c0d';x.lineWidth=wd;x.lineCap='round';x.beginPath();x.moveTo(160-Math.sin(a)*22,160+Math.cos(a)*22);x.lineTo(160+Math.sin(a)*l,160-Math.cos(a)*l);x.stroke()};hand(hr*PI/6,72,14);hand(0,118,8);x.beginPath();x.arc(160,160,12,0,7);x.fillStyle='#0b0c0d';x.fill();old(10,10,300,300,8);
        x.fillStyle='#d8402e';x.font='400 86px '+SA;x.textAlign='center';x.fillText(SYM[i],160,398)}));pic.needsUpdate=true};
    /* x y z of the middle, which way it faces, size, and where on the sheet */
    const Q=(X_,Y_,Z,f,w,h,a,b,aw,ah)=>quads.push([X_,Y_,Z,f,w,h,a/2048,b/2048,aw/2048,ah/2048]);
    [-21,-11.9,-17,11.9,17,21,-7.6,7.6].forEach((z,i)=>Q(8.93,1.62,z,'-x',i%3?.98:.68,i%3?1.28:.90,((i*3+1)%4)*328,0,320,416));
    [-1,1].forEach(s=>{Q(15,1.7,s*8.93,s>0?'-z':'+z',.78,1.06,(s>0?3:1)*328,0,320,416);Q(12.2,1.7,s*8.93,s>0?'-z':'+z',1.5,1.06*.92,0,430,1024,256);[11.5,14.5,19.5].forEach((z,i)=>Q(19.93,1.5,s*z,'-x',.78,1.08,((i+(s>0?1:2))%4)*328,0,320,416));Q(12.8,1.5,s*23.06,s>0?'+z':'-z',1.7,1.08*.8,1610,430,430,256);
      Q(8.94,2.42,s*24.5,'-x',.9,.42,1610,430,430,256)});
    [-15,0,15].forEach(z=>{Q(6.845,2.62,z,'-x',2.16,.52,0,430,1024,256);Q(6.955,2.62,z,'+x',2.16,.52,0,430,1024,256)});Q(5.5,2.42,-29.82,'+z',1.0,.44,1040,430,560,256);Q(15.35,2.72,0,'-x',5.4,.92,0,694,1400,236);
    const CL=[[5.2,2.52,-1,'-x',.40,.525],[20.20,3.46,6.3,'-x',.62,.81],[17.12,2.14,20.6,'+x',.46,.60],[17.12,2.14,-20.6,'+x',.46,.60]];CL.forEach(([a,b,z,f,w,h],i)=>{Q(f==='-x'&&i===0?a-.112:a,b,z,f,w,h,i*330,970,320,420);if(!i)Q(a+.112,b,z,'+x',w,h,0,970,320,420)});
    const PAPER=[[8.42,1.056,1.62],[10.9,1.062,-1.84],[9,-1.445,-58]];PAPER.forEach(([a,b,z],i)=>Q(a,b,z,'+y',.21,.29,1410+i*210,694,200,260));
    {const P=[],N=[],U=[],C=[],I=[];quads.forEach(([a,b,z,f,w,h,ux,uy,uw,uh])=>{const n={'+x':[1,0,0],'-x':[-1,0,0],'+z':[0,0,1],'-z':[0,0,-1],'+y':[0,1,0]}[f],r={'+x':[0,0,-1],'-x':[0,0,1],'+z':[1,0,0],'-z':[-1,0,0],'+y':[0,0,1]}[f],t=f==='+y'?[1,0,0]:[0,1,0],k=P.length/3;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>{P.push(a+r[0]*i*w/2+t[0]*j*h/2,b+t[1]*j*h/2,z+r[2]*i*w/2);N.push(...n);U.push(ux+(i+1)/2*uw,1-(uy+(1-j)/2*uh));C.push(1,1,1,f==='+y'?.9:.45)});I.push(k,k+1,k+2,k,k+2,k+3)});
      const e=keep(new T.BufferGeometry());e.setAttribute('position',new T.Float32BufferAttribute(P,3));e.setAttribute('normal',new T.Float32BufferAttribute(N,3));e.setAttribute('uv',new T.Float32BufferAttribute(U,2));e.setAttribute('aC',new T.Float32BufferAttribute(C,4));e.setIndex(I);const m=new T.Mesh(e,mk(pic,{side:T.FrontSide}));m.frustumCulled=false;g.add(m)}

    /* ---- halos round the lamps, dust in the torchlight, footprints, and the water in the drain ---- */
    const hc=document.createElement('canvas');hc.width=hc.height=64;{const y=hc.getContext('2d'),s=y.createRadialGradient(32,32,0,32,32,32);s.addColorStop(0,'rgba(255,255,255,.8)');s.addColorStop(.18,'rgba(255,255,255,.25)');s.addColorStop(.5,'rgba(255,255,255,.06)');s.addColorStop(1,'rgba(255,255,255,0)');y.fillStyle=s;y.fillRect(0,0,64,64)}
    const L=W.h.lamps.filter(l=>l[0]!=='c'),ht=keep(new T.CanvasTexture(hc)),pl=keep(new T.PlaneGeometry(1,1)),halo=keep(new T.InstancedMesh(pl,keep(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...u,uPic:{value:ht}},vertexShader:`varying vec2 vT;varying vec4 vC;varying vec3 vP;void main(){vT=uv;vC=vec4(instanceColor,instanceMatrix[0][0]);vP=instanceMatrix[3].xyz;vec4 q=viewMatrix*vec4(vP,1.);float d=-q.z;q.z+=min(.3,d*.4);q.xy+=position.xy*vC.a*min(1.,.4+d*.12);gl_Position=projectionMatrix*q;}`,
      fragmentShader:`varying vec2 vT;varying vec4 vC;varying vec3 vP;uniform sampler2D uPic;${LIT}
void main(){vec3 c=vC.r>.5?CA*uA.x:vC.g>.5?CB*uA.y:CR*uA.w*1.3;gl_FragColor=vec4(c*texture2D(uPic,vT).a*.55*gloom(vP),1.);}`})),L.length));halo.frustumCulled=false;halo.renderOrder=6;L.forEach((l,i)=>{m4.makeScale(l[4]==='p'?.9:1.5,1,1);m4.setPosition(l[1],l[2]-(l[4]==='p'?.06:.02),l[3]);halo.setMatrixAt(i,m4);halo.setColorAt(i,c.setRGB(l[0]==='a'?1:0,l[0]==='b'?1:0,0))});halo.layers.set(1);g.add(halo);
    const ND=low?120:260,dp=new Float32Array(ND*3);for(let i=0;i<ND*3;i++)dp[i]=Math.random();const dG=keep(new T.BufferGeometry());dG.setAttribute('position',new T.BufferAttribute(dp,3));
    const dust=new T.Points(dG,keep(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:u,vertexShader:`uniform float uTm;varying float vK;uniform vec4 uT[6];void main(){vec3 b=vec3(7.,4.,7.),o=position*b+vec3(sin(uTm*.13+position.y*40.)*.4,uTm*.045*(.4+position.x),cos(uTm*.11+position.x*30.)*.4);vec3 p=cameraPosition+mod(o-cameraPosition,b)-b*.5;vec3 d=p-uT[0].xyz;float r=length(d);vK=uT[0].w*smoothstep(.86,.98,dot(d/r,uT[1].xyz))/(1.+r*r*.35)*smoothstep(.3,.8,r);vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(9./max(-q.z,.4),1.,5.);}`,fragmentShader:'varying float vK;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.95,.85)*vK*.10*smoothstep(.5,.1,r),1.);}'})));dust.frustumCulled=false;dust.layers.set(1);dust.renderOrder=7;g.add(dust);
    /* prints: x z of the foot, its heading, when it was made. minus: a bare one */
    const NP=low?90:200,pa=new Float32Array(NP*4).fill(-999),pb=new Float32Array(NP),pG=keep(new T.InstancedBufferGeometry());pG.setIndex(pl.index);pG.setAttribute('position',pl.attributes.position);pG.setAttribute('uv',pl.attributes.uv);const pA=new T.InstancedBufferAttribute(pa,4),pB=new T.InstancedBufferAttribute(pb,1);pG.setAttribute('aI',pA);pG.setAttribute('aB',pB);pG.instanceCount=NP;
    const prints=new T.Mesh(pG,keep(new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:u,vertexShader:`attribute vec4 aI;attribute float aB;uniform float uTm;varying vec2 vT;varying float vK,vB;varying vec3 vP;void main(){vT=uv*2.-1.;vB=aB;float a=uTm-aI.w;vK=aI.x<-90.?0.:smoothstep(0.,.12,a)*(1.-smoothstep(26.,44.,a));float s=sin(aI.z),c=cos(aI.z);vec2 q=position.xy*vec2(.13,.33);vP=vec3(aI.x+q.x*c-q.y*s,.004,aI.y-q.x*s-q.y*c);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader:`varying vec2 vT;varying float vK,vB;varying vec3 vP;${LIT}
void main(){vec2 p=vT;p.x*=sign(vB+.5)*1.;float s=1.-smoothstep(.72,1.,length((p-vec2(.05,.42))/vec2(.78,.52))),h=1.-smoothstep(.72,1.,length((p-vec2(0.,-.62))/vec2(.55,.34))),m;
if(abs(vB)>1.5){m=max(max(s*.95,h),(1.-smoothstep(.25,.42,abs(p.x+.32)))*(1.-smoothstep(.55,.7,abs(p.y+.12))));for(int i=0;i<5;i++){float f=float(i);m=max(m,1.-smoothstep(.10,.16,length((p-vec2(.52-f*.27,.93-f*f*.016))*vec2(.9,1.6))));}}else{m=max(s,h);m*=.55+.45*step(.35,fract(p.y*5.));}
m*=vK;if(m<.01)discard;vec3 V=normalize(cameraPosition-vP),di,sp;torch(vP,vec3(0.,1.,0.),V,.14,di,sp);float F=pow(1.-V.y,4.);gl_FragColor=vec4((sp*1.6+vec3(.012,.014,.014)*(uA.x+uA.y)*F)*m,m*.55);
${END}
gl_FragColor.rgb*=m;}`})));prints.frustumCulled=false;prints.renderOrder=2;g.add(prints);let pi=0;
    const print=(X_,Z,yaw,side,bare)=>{pa.set([X_,Z,yaw,u.uTm.value],pi*4);pb[pi]=(side>0?1:-1)*(bare?2:1);pi=(pi+1)%NP;pA.needsUpdate=pB.needsUpdate=true};
    const rip=Array.from({length:10},()=>new T.Vector3(0,0,-99));let ri=0;const wg2=keep(new T.PlaneGeometry(1,1));wg2.rotateX(-PI/2);
    const wm=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{...u,uRip:{value:rip},uLp:{value:W.h.lamps.filter(l=>l[2]<2&&l[3]<-36).map(l=>new T.Vector4(l[1],l[2],l[3],l[0]==='b'?1:2))}},defines:{NL:W.h.lamps.filter(l=>l[2]<2&&l[3]<-36).length},vertexShader:'varying vec3 vP;varying vec4 vL;uniform sampler2D uGrid;uniform vec4 uG;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vL=vec4(0.);gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`varying vec3 vP;varying vec4 vL;uniform float uTm;uniform vec3 uRip[10];uniform vec4 uLp[NL];uniform sampler2D uGrid;uniform vec4 uG;${LIT}
void main(){vec2 p=vP.xz,g=vec2(0.);for(int i=0;i<4;i++){float f=float(i),a=f*2.4+.7;vec2 d=vec2(cos(a),sin(a));g+=d*cos(dot(p,d)*(5.+f*4.3)+uTm*(1.1+f*.5)+f)*.014;}
for(int i=0;i<10;i++){float t=uTm-uRip[i].z;if(t<0.||t>4.)continue;vec2 d=p-uRip[i].xy;float r=length(d)+.001,w=r-t*.75;g+=d/r*sin(w*24.)*exp(-w*w*30.)*.30*exp(-t*1.1);}
vec3 N=normalize(vec3(g.x,1.,g.y)),V=normalize(cameraPosition-vP),R=reflect(-V,N),di,sp;torch(vP,N,V,.10,di,sp);float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 c=vec3(0.);
for(int i=0;i<NL;i++){vec3 L=normalize(uLp[i].xyz-vP);float s=max(dot(R,L),0.);c+=(uLp[i].w<1.5?CB*uA.y:CR*uA.w)*(pow(s,420.)*5.+pow(s,40.)*.22)*gloom(uLp[i].xyz);}
vec4 l=texture2D(uGrid,(p-uG.xy)/uG.zw);vec3 o=vec3(.010,.016,.013)*(base(l,vP)+di)+c*(F+.05)*2.+sp*1.4+base(l,vP)*F*.35;gl_FragColor=vec4(fog(o,vP),mix(.55,.95,F));
${END}}`}));
    [[5.5,-45.9,3.7,22.2],[5.5,-62,10,10]].forEach(([a,z,w,d])=>{const m=new T.Mesh(wg2,wm);m.scale.set(w,1,d);m.position.set(a,-2.23,z);m.renderOrder=3;g.add(m)});
    const ripple=(X_,Z)=>{rip[ri].set(X_,Z,u.uTm.value);ri=(ri+1)%10};

    /* ---- loose things that can be kicked. cannon.js moves them, and they sleep until touched ---- */
    const K=[[join([[cy(.033,.033,.115,16),'#ffffff',.25],[cy(.029,.033,.008,16),'#9a9d9f',.2,0,.06,0]]),[.033,.115],.03,[['#b5382a',10],['#2f6f8f',0],['#c9a83c',0]],9],[join([[cy(.036,.036,.17,14),'#ffffff',.08],[cy(.014,.034,.06,14),'#ffffff',.08,0,.115,0],[cy(.014,.014,.05,12),'#ffffff',.08,0,.165,0]]),[.036,.22],.3,[['#24432f',0],['#4a2f18',0]],6],
      [join([[bx(.46,.34,.17),'#ffffff',.7],[bx(.47,.03,.18),'#2a1c10',.5,0,.10,0],[bx(.47,.03,.18),'#2a1c10',.5,0,-.10,0],[bx(.12,.03,.03),'#1a120a',.5,0,.19,0]]),[.46,.34,.17],4,[['#6a4124',0],['#3a3f45',0]],5],[join([[bx(.36,.26,.36),'#8a6a42',.9],[bx(.365,.02,.06),'#c9b48a',.6,0,.13,0]]),[.36,.26,.36],1.2,[['#ffffff',0]],5],[join([[new T.SphereGeometry(.11,20,14),'#a8301f',.5],[new T.TorusGeometry(.1105,.004,6,30),'#e8dcc0',.6]]),[.11],.35,[['#ffffff',0]],1]];
    const w=new CN.World({gravity:new CN.Vec3(0,-9.8,0)});w.allowSleep=true;w.broadphase=new CN.SAPBroadphase(w);w.solver.iterations=6;w.defaultContactMaterial.friction=.35;w.defaultContactMaterial.restitution=.22;
    const fixed=(s,x_,y_,z_)=>{const b=new CN.Body({mass:0,shape:s});b.position.set(x_,y_,z_);w.addBody(b)},BX=(a,b,c_)=>new CN.Box(new CN.Vec3(a/2,b/2,c_/2));fixed(BX(26,1,62),12,-.5,0);fixed(BX(4,1,62),-2.1,-1.62,0);
    SOLID.forEach(([a,b,c_,d,hh])=>{if(hh<0||b<-30.5)return;const H_=Math.min(hh,3);fixed(BX(c_-a,H_,d-b),(a+c_)/2,H_/2,(b+d)/2)});W.h.cir.forEach(([a,b,r])=>{if(b>-30.5)fixed(new CN.Cylinder(r,r,2.4,10),a,1.2,b)});
    const feet=[0,1].map(()=>{const b=new CN.Body({mass:0,type:CN.Body.KINEMATIC,shape:new CN.Cylinder(.27,.27,1.2,10)});b.position.set(0,-20,0);w.addBody(b);return b});
    const SPOT=[[6.4,-3.4],[2.2,4.8],[7.6,7.9],[5.6,-12.5],[7.3,13.6],[3.1,-21.5],[13.4,-4.4],[12.2,2.8],[18.9,11.4],[18.2,-17.6],[14.6,24.9],[12.4,-25.2],[6.1,17.4],[17.6,-7.2],[13.9,7.2],[7.9,-23.4],[2.6,-8.1],[18.7,21.8],[11.2,13.9],[12.9,-13.6],[7.7,22.6],[16.4,-24.6],[5.2,9.1],[19.3,-12.2],[10.4,-7.8],[14.1,-.7]],bodies=[];let si=0,thud=0;
    K.forEach(([geo,dim,mass,cols,n],k)=>{const m=keep(new T.InstancedMesh(geo,thing,n));m.frustumCulled=false;g.add(m);for(let i=0;i<n;i++){const [a,b]=SPOT[si++%SPOT.length],s=dim.length===3?BX(...dim):dim.length===2?new CN.Cylinder(dim[0],dim[0],dim[1],10):new CN.Sphere(dim[0]),d=new CN.Body({mass,shape:s,linearDamping:.12,angularDamping:.18,sleepSpeedLimit:.12,sleepTimeLimit:.6});const lie=dim.length===2&&hash(si)>.35;d.position.set(a+hash(si*3)*.5-.25,(dim.length===3?dim[1]/2:dim.length===2?(lie?dim[0]:dim[1]/2):dim[0])+.004,b+hash(si*5)*.5-.25);d.quaternion.setFromEuler(lie?PI/2:0,hash(si*7)*6.28,0,'YXZ');d.sleep();
        d.addEventListener('collide',e=>{const sp=Math.abs(e.contact.getImpactVelocityAlongNormal());if(sp>.7&&u.uTm.value-thud>.07){thud=u.uTm.value;knock(k,d.position,Math.min(1,sp/3.5))}});w.addBody(d);bodies.push([d,m,i]);m.setColorAt(i,c.set(cols[i%cols.length][0]).convertSRGBToLinear())}});
    const settle=()=>{bodies.forEach(([d,m,i])=>{if(d.shown&&d.sleepState===2)return;d.shown=true;m4.compose(v.copy(d.position),q4.copy(d.quaternion),one);m.setMatrixAt(i,m4);m.instanceMatrix.needsUpdate=true})};settle();
    function step(dt){w.step(1/60,dt,3);settle()}
    const walker=(i,x_,y_,z_,vx,vz)=>{const b=feet[i];b.position.set(x_,y_+.62,z_);b.velocity.set(vx,0,vz);/* something asleep wakes up when a foot comes near */if(vx*vx+vz*vz>.04)bodies.forEach(([d])=>{if(d.sleepState===2&&(d.position.x-x_)**2+(d.position.z-z_)**2<.55)d.wakeUp()})};
    print.mesh=prints;return{grp:g,levers,lights,office,key:keyM,wheel,lampM,leaf,clocks,CL,PAPER,print,ripple,dust,halo,phys:{step,walker,bodies},free(){}}}
  function knock(k,p,v_){play(k===0?'can'+Math.floor(rnd(0,3)):k===1?'glass':k===4?'ball':'thump',v_*(k===0?.7:.6),[p.x,p.y,p.z],{reach:5,rate:rnd(.9,1.12)})}

  /* ================= MOVING ABOUT ================= */
  const R0=.28;
  function push(o){for(let k=0;k<2;k++){for(const [a,b,c,d] of SOLID)if(o.x>a-R0&&o.x<c+R0&&o.z>b-R0&&o.z<d+R0)box(o,a,b,c,d);if(S.stage<3)[-3.5,3.5].forEach(z=>box(o,17.4,z-.08,18.4,z+.08));
      for(const [a,b,r] of W.h.cir){const dx=o.x-a,dz=o.z-b,l=Math.hypot(dx,dz)||.001,m=r+R0;if(l<m){o.x=a+dx/l*m;o.z=b+dz/l*m}}}
    o.x=clamp(o.x,S.stage>=5||S.st==='won'?-1.3:.06,20.2);if(o.x<.2&&o.z<-30)o.x=.2;o.z=clamp(o.z,-66.7,29.6)}
  function box(o,a,b,c,d){const nx=clamp(o.x,a,c),nz=clamp(o.z,b,d),dx=o.x-nx,dz=o.z-nz,l=Math.hypot(dx,dz);if(l>=R0)return;if(l>1e-5){o.x=nx+dx/l*R0;o.z=nz+dz/l*R0;return}
    const e=[o.x-a,c-o.x,o.z-b,d-o.z],i=e.indexOf(Math.min(...e));if(i===0)o.x=a-R0;else if(i===1)o.x=c+R0;else if(i===2)o.z=b-R0;else o.z=d+R0}
  let stride=0,foot=1;
  function walk(dt){const i=live.axes(),can=S.alive&&!panel&&!ride.paused&&S.st==='in'&&!P.hold,l=Math.min(1,Math.hypot(i.a,i.b)),w=can&&l>.05?(i.run?RUN:WALK)*(P.y<-2.1?.9:1)*l:0,n=Math.hypot(i.a,i.b)||1,sn=Math.sin(P.yaw),cs=Math.cos(P.yaw),a=i.a/n,b=i.b/n,k=1-Math.exp(-dt*(w?11:14));
    P.vx+=((-sn*a+cs*b)*w-P.vx)*k;P.vz+=((-cs*a-sn*b)*w-P.vz)*k;const ox=P.x,oz=P.z;P.x+=P.vx*dt;P.z+=P.vz*dt;push(P);const sp=Math.hypot(P.x-ox,P.z-oz)/Math.max(dt,1e-4);if(sp<Math.hypot(P.vx,P.vz)*.8){P.vx=lerp(P.vx,(P.x-ox)/dt,.5);P.vz=lerp(P.vz,(P.z-oz)/dt,.5)}
    P.sp+=(sp-P.sp)*Math.min(1,dt*14);const gy=ground(P.x,P.z);if(P.up>0||P.vy>0){P.vy-=11*dt;P.up+=P.vy*dt;if(P.up<=0){P.up=0;P.vy=0;P.land=.5;tread(P.x,P.z,1.2,true)}}P.y=gy;P.land=Math.max(0,(P.land||0)-dt*2.4);
    P.mode=P.sp>3.3?2:P.sp>.35?1:0;P.bob+=dt*P.sp*(P.sp>3.3?2.55:3.05);stride+=sp*dt;const len=P.sp>3.3?1.55:1.02;if(stride>len&&!P.up){stride=0;foot=-foot;tread(P.x,P.z,P.sp>3.3?1:.6);if(P.y>-.05)fix.print(P.x+Math.cos(P.yaw)*foot*.10,P.z-Math.sin(P.yaw)*foot*.10,Math.atan2(-P.vx,-P.vz),foot,false)}}
  const wetAt=y=>y<-2.0;
  function tread(x,z,k,both){const w=wetAt(ground(x,z));if(w){fix.ripple(x,z);play('splash'+Math.floor(rnd(0,3)),.55*k,null,{rate:rnd(.92,1.1)})}else play('step'+Math.floor(rnd(0,4)),.42*k,null,{rate:rnd(.94,1.07)});if(!w&&ground(x,z)>-1&&k>.5&&S.T-(S.echoAt||0)>.3){S.echoAt=S.T;play('step'+Math.floor(rnd(0,4)),.07*k,null,{rate:.9,wait:.21})}}
  const jump=()=>{if(S.st==='in'&&S.alive&&!panel&&!P.up&&!P.hold&&!ride.paused){P.vy=3.3;P.up=.001}};

  /* ================= THE JOBS ================= */
  /* what the hour of this stop decides: the four digits, and the order the signs stand in on the lock */
  const luck=id=>{const d=[0,1,2,3].map(i=>1+Math.floor(hash(id*31+i*7+5)*9)),o=[0,1,2,3];for(let i=3;i>0;i--){const j=Math.floor(hash(id*17+i*3+2)*(i+1));[o[i],o[j]]=[o[j],o[i]]}return{hours:d,order:o,code:o.map(i=>d[i]).join('')}};
  const LV=[[11.6,17.5],[11.6,-17.5]],down=[0,0],held=[0,0];let both=0,turnT=0,hints={};
  const JOB={1:['Hold both breakers down at the same time','Machine rooms A and B, one on each side of the hall'],2:['Open the ticket office','The lock shows four signs. Each stopped clock has one.'],3:['Take the signal key','It hangs inside the ticket office'],4:['Set the signal to green','Down the stairs at the end of the platform'],5:['RUN','Back to the train. The doors are open.']};
  function stage(n,quiet){if(n<=S.stage)return;const was=S.stage;S.stage=n;S.stageT=S.T;if(quiet)return;
    if(n>=2&&was<2){play('mains',1,null);say('The lamps are coming back on.',4);later(2.2,()=>play('hum',.4,null))}
    if(n===3&&was<3){play('unlock',.9,[18.4,1.1,-3.5],{reach:7});later(.5,()=>play('door',.8,[17.9,1.2,-3.5],{reach:7}))}
    if(n===4&&was<4){play('key',.8,[20.2,1.5,0],{reach:5});fix.key.visible=false}
    if(n===5){play('signal',1,null);S.dark=S.T;S.leave=S.T+48;E.hide=1.7;E.vis=0;shut();hush(.25);later(.15,()=>play('dead',1,null));later(1.7,()=>{/* she starts from the wheel, never from the way out */E.p=Math.max(S.T-GAP[5],P.x<9&&P.z<-60&&S.turnAt||0);E.gap=S.T-E.p;E.want=GAP[5];play('scream0',.9,'her',{reach:14});say('She stopped copying the past. RUN.',4)})}
    else if(was<5)play('stage',.5,null)}
  let todo=[];const later=(s,f)=>todo.push([S.T+s,f]);
  const face=(x,y,z,max,min)=>{const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d>max||Math.abs(y-P.y-1.2)>1.6)return 0;const k=d<.4?1:(-Math.sin(P.yaw)*dx-Math.cos(P.yaw)*dz)/d;return k>(min||.6)?2+k-d*.3:0};
  /* what E would do right now */
  const A_LEV=[0,1].map(i=>({t:touch?'Hold the breaker down':'Hold E: breaker down',go(){grab_(1+i)}})),A_WHEEL={t:touch?'Turn the signal wheel':'Hold E: turn the signal wheel',go(){grab_(3)}},A_PAD={t:'Use the lock',go(){keypad()}},A_KEY={t:'Take the signal key',go(){stage(4);S.mine=true}},A_NOTE=NOTES.map((n,i)=>({t:'Read the note',go(){note(i)}})),A_BACK={t:'Get back on the train',go(){leave()}},A_LET={t:touch?'Let go':'Keep holding…',go(){if(touch)P.hold=0}},A_WAIT={t:'The wheel is locked. It needs a key.',go(){}},A_BOARD={t:'Get on the train',go(){win()}};
  function act(){if(S.st!=='in'||!S.alive||panel||ride.paused)return null;if(P.hold)return A_LET;let b=null,bs=0;const c=(k,a)=>{if(k>bs){bs=k;b=a}};
    if(S.stage===1)LV.forEach(([x,z],i)=>c(face(x,1.3,z,1.5,.45),A_LEV[i]));if(S.stage===2){c(face(18.62,1.35,-3.62,1.5,.4)*(P.z<-3.5?1:0),A_PAD);c(face(18.62,1.35,3.62,1.5,.4)*(P.z>3.5?1:0),A_PAD)}if(S.stage===3)c(face(20.2,1.5,0,1.7,.4),A_KEY);
    if(S.stage<5&&P.y<-2)c(face(5.5,-1.15,-66.4,1.7,.4),S.stage===4?A_WHEEL:A_WAIT);fix.PAPER.forEach(([x,y,z],i)=>c(face(x,y,z,1.5,.7)*.8,A_NOTE[i]));if(P.x<1.2&&Math.abs(P.z)<1.1&&(S.stage>=5||S.T>3))c(face(-.2,1.2,0,1.6,.55),S.stage>=5?A_BOARD:A_BACK);return b}
  function grab_(h){P.hold=h;P.vx=P.vz=0;turnT=0;if(h===3)S.turnAt=S.T;play(h<3?'lever':'wheel',.7,null)}
  function up(k){if(k==='KeyE'&&P.hold&&!touch)P.hold=0}
  function note(i){play('paper',.5,null);const e=$('div','zs-n','<p></p><button type="button">Put it down</button>');e.firstChild.textContent=NOTES[i];e.lastChild.onclick=shut;open(e)}
  function keypad(){const L=luck(S.id),e=$('div','zs-k','<ol>'+L.order.map(i=>`<li><i>${SYM[i]}</i><b>–</b></li>`).join('')+'</ol><div>'+[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button">${n}</button>`).join('')+'<button type="button" class="w">Step away</button></div>');e.setAttribute('role','group');e.setAttribute('aria-label','Door lock. Four signs: '+L.order.map(i=>['triangle','circle','square','cross'][i]).join(', '));let t='';const li=[...e.querySelectorAll('li b')];
    e.type=n=>{if(t.length>3)return;t+=n;play('beep',.35,null,{rate:.9+n*.025});li.forEach((b,i)=>b.textContent=t[i]||'–');if(t.length===4)setTimeout(()=>{if(panel!==e||S.dead)return;if(t===L.code){shut();stage(3)}else{e.classList.add('no');play('buzz',.6,null);E.skip=3;say('Wrong. She just took three seconds off you.',3);t='';setTimeout(()=>{e.classList.remove('no');li.forEach(b=>b.textContent='–')},500)}},180)};
    [...e.querySelectorAll('button')].forEach(b=>b.onclick=()=>b.className?shut():e.type(+b.textContent));open(e)}
  function key_(ev){if(S.st!=='in')return false;if(ev.key==='Escape'&&panel){shut();return true}if(panel){if(panel.type&&/^[1-9]$/.test(ev.key)){panel.type(+ev.key);return true}if(/^Key[WASD]$/.test(ev.code)||ev.code==='KeyE'&&!ev.repeat){shut();return ev.code==='KeyE'}}return false}

  /* ================= HER MIND, which is yours, a little later ================= */
  const trails=new Map(),mine=()=>{let t=trails.get(0);if(!t)trails.set(0,t=Trail());return t};let recT=0;
  const far=new Map();                                                         /* riders down here with us: id -> {r, q, tr, t2, x, y, z, yaw…} */
  const myTag=()=>tag2(live.riders&&live.riders.uid||'me'),lead=()=>{const id=String(live.riders&&live.riders.uid||'');for(const [k,f] of far)if(f.q.st===0&&S.T-f.at<4&&k<id)return f;return null};
  const trailOf=w=>{if(w===0||w===myTag())return S.alive||S.st!=='in'?mine():null;for(const f of far.values())if(f.t2===w&&f.q.st===0)return f.tr;return null};
  const smp={},s2={};
  function mind(dt){const L=lead();if(L){/* somebody else keeps her clock */if(L.q.who!==E.who&&L.q.who){E.who=L.q.who;blend()}E.gap+=clamp(L.q.gap-E.gap,-dt*1.2,dt*1.2);if(Math.abs(L.q.gap-E.gap)>5)E.gap=L.q.gap;E.p=S.T-E.gap}
    else{if(!E.who)E.who=myTag();E.want=GAP[S.stage];if(S.stage===5)E.want=lerp(GAP[5],1.35,smooth((S.T-S.stageT-6)/26));if(E.skip>0){const k=Math.min(E.skip,dt*1.5);E.skip-=k;E.p+=k}
      const g=S.T-E.p,rate=g>E.want+.06?1.25:g<E.want-.06?.8:1;E.p+=dt*rate;E.gap=S.T-E.p;
      /* fresher prints win: where her way crosses one that somebody else left later, she takes that one */
      E.cool=(E.cool||0)-dt;if(E.cool<=0&&far.size&&E.on){const all=[[myTag(),S.alive?mine():null],...[...far.values()].filter(f=>f.q.st===0).map(f=>[f.t2,f.tr])];for(const [w,t] of all){if(!t||w===E.who)continue;const at=t.near(E.x,E.z,E.y,.9,E.p+4,S.T-3.5);if(at>0){E.who=w;E.p=Math.max(at,S.T-E.want-4);E.cool=9;blend();say(w===myTag()?'She found your footprints. She is behind you now.':'She has turned to follow somebody else.',4);break}}}
      if(!trailOf(E.who)){const n=S.alive?myTag():[...far.values()].filter(f=>f.q.st===0).map(f=>f.t2)[0];if(n){E.who=n;E.p=S.T-E.want;E.hide=1.2}}}
    const tr=trailOf(E.who);E.hide=Math.max(0,E.hide-dt);if(!tr||E.p<tr.t0||S.st!=='in'){E.on=false;return}
    const was=E.on;E.on=E.hide<=0;const o=tr.at(E.p,smp),px=E.x,pz=E.z;E.ox*=Math.exp(-dt*3);E.oz*=Math.exp(-dt*3);E.x=o.x+E.ox;E.z=o.z+E.oz;E.y=o.y;E.mode=o.mode;if(o.hold!==E.hold){E.hold=o.hold;if(E.on&&o.hold){play(o.hold<3?'lever':'wheel',1,'her',{reach:14});if(o.hold<3&&!hints.pull&&S.stage===1){hints.pull=1;say('She pulled it, exactly as you did.',5)}}}
    if(o.em!==E.em){E.em=o.em;if(E.on&&was)E.wave=2.8}E.wave=Math.max(0,E.wave-dt);
    const sp=was?Math.hypot(E.x-px,E.z-pz)/Math.max(dt,1e-4):0;E.sp+=(Math.min(sp,7)-E.sp)*Math.min(1,dt*8);E.yaw+=turn0((sp>.4?Math.atan2(E.x-px,E.z-pz):o.yaw+PI)-E.yaw)*Math.min(1,dt*9);
    if(E.on&&!was&&!S.met){S.met=1;say(far.size?'She walks where you walked. Keep moving, and never turn back into her.':'She got off the train behind you. She walks where you walked. Keep moving.',7);play('arrive',1,null)}
    if(E.on){E.st=(E.st||0)+sp*dt;const run=E.sp>3.3;if(E.st>(run?1.5:.98)){E.st=0;E.steps++;const s=E.steps%2?1:-1;if(E.y>-.05)fix.print(E.x-Math.cos(E.yaw)*s*.09,E.z+Math.sin(E.yaw)*s*.09,E.yaw+PI,s,true);if(wetAt(E.y)){fix.ripple(E.x,E.z);play('splash'+Math.floor(rnd(0,3)),1,'her',{reach:9,rate:.86})}else play('bare'+Math.floor(rnd(0,4)),run?1.15:.95,'her',{reach:run?12:7.5,rate:run?1.08:rnd(.93,1.02)})}}}
  const blend=()=>{const t=trailOf(E.who);if(!t)return;const o=t.at(E.p,s2);if(o){E.ox=clamp(E.x-o.x,-1.2,1.2);E.oz=clamp(E.z-o.z,-1.2,1.2)}};

  const CL_=['walk','run','stand','hold','wave'];
  function dress(dt,t){const d=Math.hypot(E.x-P.x,E.z-P.z),L=B.L;E.vis+=((E.on?1:0)-E.vis)*Math.min(1,dt*(E.on?1.6:9));const see=E.vis>.02&&E.p>-90;
    const want=[E.mode===1&&E.sp>.3,E.sp>3.3,E.sp<=.3&&!E.hold,!!E.hold&&E.sp<.5,false];if(want[1])want[0]=false;if(E.wave>0&&E.sp<.5){want[4]=true;want[2]=want[3]=false}if(!want.some(Boolean))want[E.sp>.3?0:2]=true;let sum=0;E.mix=E.mix.map((m,i)=>{m+=((want[i]?1:0)-m)*Math.min(1,dt*7);sum+=m;return m});
    E.u+=E.sp*dt/(E.sp>3.3?3.0:1.95);E.lu=(E.lu||0)+dt*.16;const mix=(u,l)=>E.mix.map((m,i)=>[CL_[i],i<2?u:i===4?l*4.5:l,m/sum]);
    /* her feet obey you. Her head doesn't: it is always turned to you, even when that is behind her */
    const ax=P.x-E.x,az=P.z-E.z;let a=turn0(Math.atan2(ax,az)-E.yaw);if(Math.abs(a)>2.75)a=2.75*Math.sign(E.look||a);if(Math.abs(a)>2.2&&E.look*a<0)a=2.75*Math.sign(E.look);const k=smooth((26-d)/8);E.look+=(a*k-E.look)*Math.min(1,dt*(d<6?3.4:1.8));E.pit+=(clamp((P.y+P.eye-E.y-1.72)/Math.max(d,.8),-.5,.5)*-k+.10*smooth((3-d)/2)-E.pit)*Math.min(1,dt*2.5);
    const sw=S.stage===5?.52:.44;E.split+=(smooth((13-d)/9)*sw*(.86+.14*Math.sin(t*1.7))-E.split)*Math.min(1,dt*1.8);E.open+=((S.stage===5?.85:.12+.55*smooth((4.5-d)/3.4))-E.open)*Math.min(1,dt*1.6);B.mouths(clamp(E.open+.10*Math.sin(t*2.3),0,1),clamp(E.open*.55+.16*Math.sin(t*6.1)*smooth((8-d)/4),0,1));
    const smear=reduce?0:clamp((E.sp-.3)/1.6,0,1)*smooth((d-1.6)/2.4);L.forEach((l,i)=>{const m=l.mesh,back=i*(S.stage===5?.13:.2);m.visible=see&&(i===0||smear>.05);if(!m.visible)return;let x=E.x,y=E.y,z=E.z;if(i){const tr=trailOf(E.who),o=tr&&tr.at(E.p-back,s2);if(o){x=o.x+E.ox;y=o.y;z=o.z+E.oz}}m.position.set(x,y,z);m.rotation.y=E.yaw;m.updateMatrixWorld();l.m.uniforms.uFade.value=i===0?(E.vis>.97?1:E.vis):smear*(i===1?.42:.20)*E.vis;B.pose(i,mix(E.u-back*E.sp/(E.sp>3.3?3.0:1.95),E.lu-back*.1),E.look*(1-i*.18),E.pit,E.split*(1+i*.35),.10*Math.sin(t*.9)-.12*i)});
    W.u.uE.value.set(E.x,E.y+1.4,E.z,E.vis*(S.stage===5?.97:.9))}

  /* ================= CAUGHT. First nothing at all, for as long as it takes. Then this ================= */
  let film=null;const shots=()=>{if(!S.shots)S.shots=Array.from({length:SHOTS},(_,i)=>get('k'+String(i).padStart(2,'0')+'.webp','blob').catch(()=>null))};
  function caught(){if(!S.alive||S.st!=='in')return;S.alive=false;S.t0=S.T;S.hit=Math.random()<.35?rnd(.1,.5):rnd(.9,6.5);P.hold=0;P.vx=P.vz=0;shut();E.hide=99;E.vis=0;E.on=false;ring.hidden=true;msg.textContent='';hush(.1);if(film)return;shots();const f=film={im:[],ok:0};const n=reduce?[2,14,30]:[...Array(SHOTS).keys()];(async()=>{for(const i of n){if(film!==f)return;const b=await S.shots[i];if(b)try{f.im[i]=await createImageBitmap(b)}catch(e){}f.ok++}})()}
  function strike(){S.st='film';S.t=0;live.lock(true);obj.hidden=dotE.hidden=true;const c=film.cv=$('canvas','zs-f');c.width=Math.min(1600,innerWidth*Math.min(1.5,devicePixelRatio||1));c.height=c.width*innerHeight/innerWidth;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);hud.appendChild(c);root.querySelector('.mt-top').inert=true;film.lag=ac?clamp(ac.outputLatency||ac.baseLatency||0,0,.08):0;film.snd=play('attack',1,null,{raw:1});film.at=ac?ac.currentTime:0}
  function show(dt){const f=film,g=f.cv.getContext('2d'),w=f.cv.width,h=f.cv.height;if(!here()){if(f.snd){fadeOut(f.snd,.03);f.snd=null}S.t=Math.max(S.t,FILM+.4);g.fillStyle='#000';g.fillRect(0,0,w,h);return}
    S.t+=dt;if(f.snd&&S.t<FILM&&ac.state==='running')S.t+=clamp(ac.currentTime-f.at-f.lag-S.t,-.2,.2)*.1;let i=0;while(i<SHOTS-1&&SHOT(i+1)<=S.t)i++;if(reduce)i=S.t<.5?2:S.t<1.2?14:30;
    if(S.t<FILM){while(i>0&&!f.im[i])i--;const m=f.im[i];if(m){const z=1.05+(reduce?0:.16*smooth(S.t/FILM)),k=Math.max(w/m.width,h/m.height)*z;g.drawImage(m,(w-m.width*k)/2,(h-m.height*k)/2,m.width*k,m.height*k)}}
    else if(!f.black){f.black=true;g.fillStyle='#000';g.fillRect(0,0,w,h);f.im.forEach(m=>m&&m.close());f.im=[]}
    if(S.t>5.2){const c=f.cv;film=null;black.style.opacity=1;c.remove();root.querySelector('.mt-top').inert=false;live.lock(false);home('caught')}}

  /* ================= COMING AND GOING ================= */
  const E0=live.exposure,uH=X.u.uHunt,uHL=X.u.uHL.value;let sweep0=1,lastRest=0;
  function warn(){S.st='warn';S.t=0;S.held=0;sounds();prep().catch(()=>{});live.busy=true;play('speaker',.85,null);say('“The next stop is… Platform zero.”',7)}
  function back(k){S.st='back';S.t=0;S.back=k||2;S.k0=S.k;live.hold(false);live.busy=false;msg.textContent=''}
  function ask(){S.st='ask';S.t=0;say('',1);play('doors',.8,null);live.card('<h2>Platform 0</h2><p class="lead">This station isn\'t on the map, and it has been shut for a very long time. The doors are open. Nobody else on the train looks up.</p><p class="sm">You get off, find out how to get the train moving again, and get back alive. It is dark and frightening, and it takes about five minutes. Stay on, and the ride simply goes on.</p>',[['Get off',()=>{S.go=true;live.resume();enter()},1],['Stay on the train',()=>{live.resume();S.over=S.id;back(2)}]],()=>{live.resume();S.over=S.id;back(2)})}
  /* the picture goes black, and the station is put on the graphics card behind it */
  function enter(){S.st='down';S.t=0;shots();const R=live.renderer;prep().then(()=>new Promise(f=>setTimeout(f,Math.max(0,750-S.t*1000)))).then(async()=>{if(S.dead||S.st!=='down'||live.renderer!==R||!W)throw new Error('gone');await W.light();const l=luck(S.id);fix.clocks(l.hours);
      S.T=0;S.stage=1;S.stageT=0;S.alive=true;S.met=0;S.moved=0;S.away=0;S.mine=false;S.leave=0;S.dark=0;S.gone=0;hints={};todo=[];both=0;down[0]=down[1]=held[0]=held[1]=0;trails.clear();far.clear();Object.assign(P,{x:.62,z:0,y:0,vx:0,vz:0,vy:0,up:0,hold:0,sp:0,mode:0});Object.assign(E,{on:false,who:0,p:own?-26:-30,gap:26,vis:0,hide:0,hold:0,em:0,wave:0,skip:0,cool:0,ox:0,oz:0,x:0,z:0,steps:0});live.me.yaw=-PI/2;live.me.pitch=0;
      const u=W.u;u.uA.value.set(0,0,0,0);u.uDk.value.set(0,1,0,0);sweep0=X.u.uSweep.value;live.away=away;live.hunt={act,code:()=>0,up,own,away:true};if(live.emotes&&live.emotes.stop)live.emotes.stop();live.cover(true);root.classList.add('zs-on');obj.hidden=false;dotE.hidden=touch;scene.environment=live.scene.environment;
      /* two frames nobody sees, so the first one they do see is ready */
      light(1,0);u.uA.value.set(.1,.1,.1,.1);B.L.forEach(m=>m.mesh.visible=true);scene.traverse(e=>{e.fc=e.frustumCulled;e.frustumCulled=false});draw(.016,0);scene.traverse(e=>{e.frustumCulled=e.fc});B.L.forEach(m=>m.mesh.visible=false);const g=R.getContext();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));await pause(60);u.uA.value.set(0,0,0,0);
      S.st='in';S.t=0;play('horn',.0,null);say(touch?'Your torch is on. Drag on the left to walk, all the way to run.':'Your torch is on. W A S D to walk, Shift to run, E to use things.',7)}).catch(e=>{console.warn('Platform 12: the station could not open',e);if(S.dead)return;S.over=S.id;ready0();back(1);live.tell&&live.tell('The doors closed again.',4)})}
  function ready0(){/* the train again, exactly as it was */if(live.away){live.away=null;live.hunt=null}live.cover(false);root.classList.remove('zs-on');obj.hidden=dotE.hidden=ring.hidden=true;vig.style.opacity=0;uH.value=0;X.u.uSweep.value=sweep0;live.light(0,0);live.exposure=E0;const g=live.ghostState;if(g&&window.P12Ghost){const w=window.P12Ghost.when(now());if(w.t>-60&&!own)g.over=w.id}}
  function home(how){if(S.st==='home')return;S.st='home';S.t=0;S.how=how;S.over=S.id;S.gone=how==='won'?2:1;shut();P.hold=0;ring.hidden=true;hush(how==='caught'?.1:1.2)}
  function leave(){say('');play('doors',.8,null);home('left')}
  function win(){if(S.st!=='in')return;if(!own&&ctx.did)ctx.did('zero');S.st='won';S.t=0;S.gone=2;P.hold=0;msg.textContent='';obj.hidden=dotE.hidden=true;hush(.5);play('doors',1,null);E.on=false}
  function finish(){const h=S.how;ready0();live.city(0);back(3);S.k0=0;S.after=h;setTimeout(()=>{if(!S.dead&&!live.away)drop()},400)}
  function gift(h){if(!live.card||ride.paused||ride.ended)return;
    if(h==='caught')return live.card('<h2>She caught up with you</h2><p class="lead">You woke up in your seat with wet shoes. The train is moving again, and that station is not on any map.</p>',[['Back to the ride',live.resume,1]],live.resume);
    const b=ctx.badgeInfo&&ctx.badgeInfo(BADGE);if(h!=='won'||!b)return;const had=!!(ctx.badges&&ctx.badges()[BADGE]);if(!own&&!had&&ctx.badge)ctx.badge(BADGE);
    live.card(`<div class="mt-gift"><span style="--c:${b.color}">${b.icon}</span><div><h2>${own?'You made it out':b.name}</h2><p class="lead" style="margin:4px 0 0">You got off at a station that isn't there, and you got back on.</p></div></div><p class="lead">${own?'This was a preview. Make it out on a real ride to keep the badge and its train style.':had?'You have been there before. It remembers you.':'You unlocked the <b>Platform Zero</b> train style. Pick it when you start a ride.'}</p>`,[['Back to the ride',live.resume,1]],live.resume)}

  /* ================= LIGHT AND PICTURE ================= */
  const vc=new T.PerspectiveCamera();vc.rotation.order='YXZ';const K=[2.6,1.4,1.5,2.4],aim=[0,0,0,0],lag={y:0,p:0},sz=new T.Vector2(),ty={v:0};
  function light(dt,t){const u=W.u,A=u.uA.value,s=S.stage,run=s===5,sc=W.h.lm,on=S.st==='won'?1-smooth((S.t-2.6)/1.2):S.T<.1?0:1;aim[0]=run?.05:1;aim[1]=s>=2&&!run?1:0;aim[2]=run?1.1:.9;aim[3]=run?1.25:.75;
    /* nothing here may flash: lamps come up over seconds. They go out once */
    ['a','b','c','r'].forEach((k,i)=>{const w=aim[i]*on*K[i]*sc[k],c=A.getComponent(i),up=i===1?.55:1.1;A.setComponent(i,c+(w-c)*Math.min(1,dt*(w<c?(run||S.st==='won'?7:2):up)))});u.uDk.value.w+=((run&&E.on?1:0)-u.uDk.value.w)*Math.min(1,dt*1.5);u.uDk.value.x+=((E.z+1.5)-u.uDk.value.x)*Math.min(1,dt*3);
    u.uTm.value=t%4096;X.u.uHunt.value=1;X.u.uSweep.value=0;live.light(0,.03)}
  function draw(dt,t){const R=live.renderer;if(!R||!W||R!==W.R)return;const u=W.u,a=innerWidth/innerHeight,fov=innerWidth<innerHeight?84:72;if(cam.aspect!==a||cam.fov!==fov){cam.aspect=a;cam.fov=fov;cam.updateProjectionMatrix()}
    const mv=reduce?0:Math.min(1,P.sp/2.6),b=P.bob;ty.v+=(P.y-ty.v)*Math.min(1,dt*(Math.abs(P.y-ty.v)>1?60:13));const br=Math.sin(t*1.4)*.004;
    cam.position.set(P.x+Math.cos(P.yaw)*Math.sin(b*.5)*.018*mv,ty.v+P.up+P.eye+br+Math.abs(Math.sin(b*.5))*.034*mv-(reduce?0:P.land*.10),P.z-Math.sin(P.yaw)*Math.sin(b*.5)*.018*mv);cam.rotation.set(P.pitch,P.yaw,Math.sin(b*.5)*.003*mv);cam.updateMatrixWorld();
    /* the torch: carried low on the right, always a little late */
    lag.y+=turn0(P.yaw-lag.y)*Math.min(1,dt*9);lag.p+=(P.pitch-lag.p)*Math.min(1,dt*9);const T0=u.uT.value,ly=lag.y+Math.sin(b*.5)*.012*mv,lp=lag.p-.02+Math.sin(b)*.010*mv,near=E.vis*smooth((4.5-Math.hypot(E.x-P.x,E.z-P.z))/3.5);w3.set(.19,-.24,-.05).applyQuaternion(cam.quaternion).add(cam.position);T0[0].set(w3.x,w3.y,w3.z,(S.st==='won'?.25:1.9)*(1-.55*near)*(.96+.04*Math.sin(t*3.1)));T0[1].set(-Math.sin(ly)*Math.cos(lp),Math.sin(lp),-Math.cos(ly)*Math.cos(lp),1);
    let i=1;const l=[...far.values()].filter(f=>f.q.st===0).sort((p,q_)=>p.d-q_.d);for(;i<3;i++){const f=l[i-1];if(!f){T0[i*2].w=0;continue}T0[i*2].set(f.x-Math.sin(f.yaw)*.35,f.y+1.25,f.z-Math.cos(f.yaw)*.35,1.5);T0[i*2+1].set(-Math.sin(f.yaw)*.99,-.1,-Math.cos(f.yaw)*.99,1)}
    for(let j=0;j<7;j++)uHL[j].set(0,-50,0,0);uHL[0].set(w3.x,w3.y+.2,w3.z,.8);if(l.length){W.lum(l[0].x,l[0].z,lum);const A=u.uA.value;uHL[1].set(l[0].x+.6,l[0].y+2.6,l[0].z+.4,.25+(lum.x*A.x+lum.y*A.y+lum.z*A.z)*1.2)}
    /* the wet floor: the room once more, upside down and small */
    const at=window.P12Pace?window.P12Pace():2,mir=P.y>-1&&at<5&&!low;u.uRk.value=0;if(mir){R.getDrawingBufferSize(sz);const q_=at<2?2:at<4?2.6:3.4,w=Math.max(64,Math.round(sz.x/q_)),h=Math.max(64,Math.round(sz.y/q_));if(rt.width!==w||rt.height!==h)rt.setSize(w,h);vc.position.set(cam.position.x,-cam.position.y,cam.position.z);vc.rotation.set(-cam.rotation.x,cam.rotation.y,-cam.rotation.z);vc.projectionMatrix.copy(cam.projectionMatrix);vc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);vc.updateMatrixWorld();vc.matrixWorldInverse.copy(vc.matrixWorld).invert();u.uRM.value.multiplyMatrices(vc.projectionMatrix,vc.matrixWorldInverse);
      u.uRf.value=null;u.uClip.value=1;fix.print.mesh.visible=false;const g1=B.L[1].mesh,g2=B.L[2].mesh,v1=g1.visible,v2=g2.visible;g1.visible=g2.visible=false;R.setRenderTarget(rt);R.render(scene,vc);R.setRenderTarget(null);g1.visible=v1;g2.visible=v2;fix.print.mesh.visible=true;u.uClip.value=0;u.uRf.value=rt.texture;u.uRk.value=1}
    fix.dust.visible=!reduce&&at<6;R.render(scene,cam)}

  /* ================= FRIENDS ================= */
  const code=()=>pack({id:Math.max(0,S.id),x:P.x,y:Math.max(0,P.y+2.4),z:P.z,yaw:P.yaw,mode:P.mode,hold:P.hold,em:P.em,stage:S.stage,st:S.gone?S.gone:S.alive?0:1,who:E.who||myTag(),gap:clamp(E.gap,0,120)});
  function rider(id,r,dt,t){let f=far.get(id);if(!W||own){r.b.root.visible=false;return null}
    if(!f||f.raw!==r.far){const n=unpack(r.far);if(!n)return null;n.y-=2.4;if(!f){if(n.st)return null;f={r,t2:tag2(id),tr:Trail(),q:n,x:n.x,y:n.y,z:n.z,yaw:n.yaw,k:1,from:[n.x,n.z],d:9,sp:0};far.set(id,f);if(S.T>2)say(r.name+' got off too.',3)}
      if(n.st&&!f.q.st){if(n.st===1){say(r.name+' was taken.',4);play('far',.9,[f.x,f.y+1.5,f.z],{reach:16})}else say(r.name+' made it onto the train.',3)}
      f.raw=r.far;f.at=S.T;f.from=[f.x,f.z];f.k=0;if(Math.hypot(n.x-f.x,n.z-f.z)>4){f.from=[n.x,n.z];f.k=1}f.q=n;if(!n.st)f.tr.push(S.T,n.x,ground(n.x,n.z),n.z,n.yaw,n.mode,n.hold,n.em);if(n.stage>S.stage&&n.stage<=5&&S.st==='in')stage(n.stage)}
    f.k=Math.min(1,f.k+dt/.24);const ox=f.x,oz=f.z;f.x=lerp(f.from[0],f.q.x,f.k);f.z=lerp(f.from[1],f.q.z,f.k);f.y=ground(f.x,f.z);f.yaw+=turn0(f.q.yaw-f.yaw)*Math.min(1,dt*10);const sp=Math.hypot(f.x-ox,f.z-oz)/Math.max(dt,1e-4);f.sp+=(Math.min(sp,6)-f.sp)*Math.min(1,dt*8);f.d=Math.hypot(f.x-P.x,f.z-P.z);
    r.to=[f.x+500,f.z,f.yaw,0,0];if(r.b.root.parent!==scene)scene.add(r.b.root);const on=!f.q.st&&S.T-f.at<12;r.b.root.visible=on;if(!on)return null;r.b.root.position.set(f.x,f.y,f.z);r.b.pose(dt,t,{sit:false,speed:f.sp,bodyYaw:f.yaw,headYaw:f.yaw});r.b.detail(f.d<4.5);f.st=(f.st||0)+sp*dt;if(f.st>1.1){f.st=0;if(f.y>-.05)fix.print(f.x,f.z,f.yaw,(f.ft=-(f.ft||1)),false);if(f.d<14)play(wetAt(f.y)?'splash0':'step'+Math.floor(rnd(0,4)),.6,[f.x,f.y,f.z],{reach:5})}
    return{x:f.x,y:f.y+r.b.top()+.12,z:f.z,cam,d:f.d}}
  const away={axes:1,act,up,key:key_,jump,code,rider,/* half a kilometre from the train, so voices don't carry between the two */get me(){return{x:P.x+500,z:P.z,yaw:P.yaw}}};

  /* ================= EACH FRAME DOWN THERE ================= */
  let tDrip=2,tFar=9,tBr=3,tWh=14;
  function sound(dt){if(!ac||!bank)return;const n0=ac.currentTime;nodes=nodes.filter(n=>n.end>n0);nodes.forEach(n=>n.at&&put(n));if(ctx.hush)ctx.hush(0);if(!S.alive||S.st!=='in')return;const d=E.on?Math.hypot(E.x-P.x,E.z-P.z):99,run=S.stage===5;
    bed('bed',run?.25:.55);bed('tension',run?0:.75*smooth((15-d)/11));bed('chase',run&&S.T-S.stageT>1.8?.9:0);bed('heart',.9*smooth((9-d)/6),1+.45*smooth((7-d)/5));bed('water',P.y<-1.2?.5:0);
    vig.style.opacity=(.30+.5*smooth((8-d)/6.5)).toFixed(2);
    if((tDrip-=dt)<0){tDrip=rnd(1.2,4.5);play('drip'+Math.floor(rnd(0,3)),.6,[P.x+rnd(-8,8),P.y+.1,P.z+rnd(-9,9)],{reach:5,rate:rnd(.85,1.2)})}
    if((tFar-=dt)<0){tFar=rnd(14,27);if(!run&&d>5)play('far'+Math.floor(rnd(0,3)),.8,[P.x+rnd(-12,12),2,P.z+(Math.random()<.5?-1:1)*rnd(8,16)],{reach:12,rate:rnd(.8,1.1)})}
    if(E.on&&(tBr-=dt)<0){tBr=rnd(2.6,3.8);if(d<11)play('breath'+Math.floor(rnd(0,3)),.95,'her',{reach:3.4,y:1.6,rate:rnd(.94,1.04)})}
    if(E.on&&(tWh-=dt)<0){tWh=rnd(12,22);if(d<16)play('whisper'+Math.floor(rnd(0,2)),.8,'her',{reach:6})}}
  function jobs(dt){for(let i=todo.length;i--;)if(todo[i][0]<=S.T){const f=todo.splice(i,1)[0][1];f()}
    const pull=i=>P.hold===i+1||E.on&&E.hold===i+1||[...far.values()].some(f=>!f.q.st&&f.q.hold===i+1&&S.T-f.at<4);[0,1].forEach(i=>{const p=S.stage===1&&pull(i);held[i]=p?1.5:Math.max(0,held[i]-dt);const on=S.stage>1||held[i]>0;down[i]+=((on?1:0)-down[i])*Math.min(1,dt*(on?9:4));const l=fix.levers[i];l.rotation.order='YXZ';l.rotation.x=lerp(.25,2.1,down[i]);const c=fix.lights[i].material.color;c.setRGB(on&&S.stage<2?1.2:S.stage>1&&S.stage<5?.05:.10,S.stage>1&&S.stage<5?1.1:on?.6:0,0)});
    if(S.stage===1){both=held[0]>0&&held[1]>0?both+dt:Math.max(0,both-dt*.5);if(both>1.3)stage(2);if(P.hold===1||P.hold===2){turnT+=dt;if(turnT>3&&!hints.solo&&!far.size&&held[2-P.hold]<=0&&S.T>10){hints.solo=1;say('You are alone, but she does everything you do. Hold it for a few seconds, then go to the other one and wait for her.',9)}}}
    if(P.hold&&(S.stage===1?P.hold===3:P.hold<3&&S.stage<4||S.stage===5))P.hold=0;
    if(S.stage===4&&P.hold===3){turnT+=dt;if(turnT>=3){P.hold=0;stage(5)}}const turned=P.hold===3?turnT:0;if(turned)fix.wheel.rotation.z-=dt*2.1;else if(E.on&&E.hold===3)fix.wheel.rotation.z-=dt*2.1;
    ring.hidden=!(P.hold===3||S.stage===1&&both>0&&P.hold);if(!ring.hidden)ring.style.setProperty('--p',(P.hold===3?turnT/3:both/1.3).toFixed(3));
    fix.lampM.color.setRGB(S.stage===5?.02:1,S.stage===5?1:.04,S.stage===5?.25:.02);const op=S.stage>=3?1:0;fix.office.forEach((o_,i)=>{const w=(i?1:-1)*1.75*op;o_.rotation.y+=(w-o_.rotation.y)*Math.min(1,dt*1.8)});fix.key.visible=S.stage<=3;
    const j=JOB[S.stage],left=own?LIMIT-S.T:Math.min(LIMIT-S.T,LIMIT+60-clock().t),lv=S.stage===5?Math.max(0,S.leave-S.T):left;set(objT,S.stage===4&&!S.mine&&far.size?'Set the signal to green (a friend has the key)':j[0]);set(objS,S.stage===5||left<120?'The train leaves in '+Math.floor(lv/60)+':'+String(Math.floor(lv%60)).padStart(2,'0'):j[1]);if(lv<=0)caught()}
  function down_(dt,t){const on=here(),solo=own||!far.size;
    if(!on||ride.paused&&solo){/* nobody is caught while they are looking at something else */if(out)out.gain.value=on?.35:0;P.hold=0;if(!on)S.away+=dt;S.idle=true;if(on)draw(dt,t);return}if(S.idle){S.idle=false;S.grace=S.T+1.5;if(out)out.gain.value=1}
    S.T+=dt;S.t+=dt;P.yaw=live.me.yaw;P.pitch=live.me.pitch;
    if(!live.renderer||live.renderer!==W.R){home('left');return}
    if(!S.alive){light(dt,t);draw(dt,t);if(S.T-S.t0>S.hit&&film.ok>=(reduce?3:9)||S.T-S.t0>12){if(film.ok<3){film=null;home('caught')}else strike()}return}
    const em=live.emotes&&live.emotes.current;if(em&&!S.emo)P.em=(P.em+1)%36;S.emo=!!em;
    walk(dt);/* she can't follow somebody who hasn't gone anywhere yet */if(!S.moved&&(Math.hypot(P.x-.62,P.z)>1.3||S.T>75))S.moved=1;if(!S.moved&&S.T>22&&!hints.go){hints.go=1;say('Go. Something is moving inside the train behind you.',6)}if(S.moved&&(recT-=dt)<=0){recT=.05;mine().push(S.T,P.x,P.y+P.up,P.z,P.yaw,P.mode,P.hold,P.em)}
    mind(dt);jobs(dt);if(S.st!=='in'||!S.alive)return draw(dt,t);dress(dt,t);phys.walker(0,P.x,P.y,P.z,P.vx,P.vz);const ex=E.on?E.x:0;phys.walker(1,ex,E.on?E.y:-20,E.z,E.on?Math.sin(E.yaw)*E.sp:0,E.on?Math.cos(E.yaw)*E.sp:0);phys.step(dt);light(dt,t);sound(dt);
    if(S.stage>=5&&P.x<-.28&&Math.abs(P.z)<.8)return win();
    if(E.on&&S.T>8&&S.T>(S.grace||0)&&!ride.paused&&Math.abs(E.y-P.y)<1.2&&Math.hypot(E.x-P.x,E.z-P.z)<REACH){caught();return}
    draw(dt,t)}
  /* on board. The doors close, and she stands exactly where you stood */
  function won(dt,t){S.T+=dt;S.t+=dt;if(!here()&&S.t<4){draw(dt,t);return}const k=smooth(S.t/.9);P.x+=(-1.25-P.x)*Math.min(1,dt*3);P.z+=(0-P.z)*Math.min(1,dt*3);P.sp*=.9;live.me.yaw+=turn0(-PI/2-live.me.yaw)*Math.min(1,dt*4.5);live.me.pitch+=(0-live.me.pitch)*Math.min(1,dt*4);P.yaw=live.me.yaw;P.pitch=live.me.pitch;P.y=0;
    fix.leaf.forEach((l,i)=>l.position.z=(i?1:-1)*lerp(1.24,.41,smooth((S.t-.35)/.9)));if(S.t>1.5&&!S.saw){S.saw=1;play('thud',.9,[-.1,1.2,0],{reach:6})}
    E.on=S.t>1.45;if(E.on){E.x=.34;E.z=.02;E.y=0;E.yaw=-PI/2;E.sp=0;E.mode=0;E.hold=0;E.vis=Math.max(E.vis,.6);E.split=Math.min(E.split,.44*(1-smooth((S.t-1.6)/1.5)))}else E.vis=0;dress(dt,t);if(E.on)E.split=.44*(1-smooth((S.t-1.6)/1.5));light(dt,t);draw(dt,t);if(S.t>4.1){S.saw=0;home('won')}}

  /* Scary surprises was turned off during the ride (o.on): nothing new begins, and a rider who got off is brought back */
  const calm=()=>!!(o&&o.on&&!o.on());
  function update(dt,t){if(S.dead)return;if(calm()){if(S.st==='in'&&S.alive)leave();else if(S.st==='warn'){S.over=S.id;back(1)}else if(S.st==='idle')return}if(msgT>0){msgT-=dt;if(msgT<=0)msg.textContent=''}
    if(S.st==='film')return show(dt);if(S.st==='in'){black.style.opacity=(1-smooth(S.t/1.6)).toFixed(3);return down_(dt,t)}if(S.st==='won'){black.style.opacity=smooth((S.t-3.2)/.8).toFixed(3);return won(dt,t)}
    if(S.st==='home'){S.t+=dt;const k=smooth(S.t/.9);if(+black.style.opacity<k)black.style.opacity=k.toFixed(3);if(W&&live.renderer===W.R&&S.t<.9){light(dt,t);draw(dt,t)}if(S.t>1.1)finish();return}
    if(S.st==='down'){S.t+=dt;S.k=1-smooth(S.t/.7);black.style.opacity=smooth(S.t/.7).toFixed(3);return}
    if(S.st==='back'){S.t+=dt;const k=smooth(S.t/S.back);S.k=lerp(S.k0,1,k);black.style.opacity=(S.after?1-smooth((S.t-.4)/1.6):0).toFixed(3);live.light(k,k);live.city(k);if(ctx.hush)ctx.hush(1);if(S.t>=S.back){S.st='idle';S.k=1;live.light(1,1);live.city(1);if(S.after){const h=S.after;S.after=null;gift(h)}else drop()}return}
    if(ride.ended)return;
    if(S.st==='ask'){S.t+=dt;live.light(.35,.28);if(S.t>CHOICE&&ride.paused){live.resume();S.over=S.id;back(2)}else if(!ride.paused&&!S.go&&S.t>.5){S.over=S.id;back(2)}return}
    const ms=now();let w;if(own){if(S.over===0)return;if(ride.phase==='cruise'&&!S.own0)S.own0=ms+9000+WARN*1000;w={id:0,t:S.own0?(ms-S.own0)/1000:-999}}else w=clock();if(w.id===S.over)return;S.id=w.id;
    if(S.st==='idle'){if(w.t<-100||w.t>70)return;if(!loading&&ride.seconds>6&&w.t>-90)prep().catch(()=>{});if(w.t>=-WARN&&ride.phase==='cruise'&&!busyElse()&&!ride.talking&&!ride.paused&&here()&&ride.seconds>8){S.go=false;warn()}return}
    if(S.st==='warn'){S.t+=dt;const u=clamp(S.t/WARN,0,1);if(busyElse()&&!S.held){S.over=w.id;back(1);return}live.city(1-smooth((u-.25)/.4));S.k=1-.35*u;/* one long dip, slow enough not to flash */const b=1-.62*smooth((u-.15)/.5);live.light(b,b*.95);
      if(!S.held&&S.t>WARN-11&&ride.phase==='cruise'&&!ride.talking&&!ride.paused){S.held=1;live.hold(true);play('brake',.8,null)}
      if(S.held&&live.holding&&S.ready&&!ride.paused&&!ride.talking&&here())return ask();if(S.t>WARN+30){S.over=w.id;back(2)}}}
  live.hooks.push(update);
  live.ends.push(()=>{S.dead=true;S.st='idle';live.away=null;live.hunt=null;hush(.2);uH.value=0;film&&film.im.forEach(m=>m&&m.close());film=null;if(ctx.hush)ctx.hush(1);try{drop()}catch(e){}});
  live.stationState=S;S.P=P;S.E=E;S.far=far;S.luck=luck;S.dbg={stage,caught,win,get W(){return W},get fix(){return fix},scene,cam,draw,light,prep,K,push,ground}}

/* where each sound is: [file, start, length]. Written by sound.py */
const MARKS={step0:['s',0.2,1.32],step1:['s',1.72,1.32],step2:['s',3.24,1.32],step3:['s',4.76,1.32],bare0:['s',6.28,1.9],bare1:['s',8.38,1.9],bare2:['s',10.48,1.9],bare3:['s',12.58,1.9],splash0:['s',14.68,2.4],splash1:['s',17.28,2.4],splash2:['s',19.88,2.4],lever:['s',22.48,2.7],beep:['s',25.38,0.12],buzz:['s',25.7,0.6],unlock:['s',26.5,1.6],door:['s',28.3,3.9],key:['s',32.4,1.4],wheel:['s',34.0,4.9],paper:['s',39.1,0.5],can0:['s',39.8,2.5],can1:['s',42.5,2.5],can2:['s',45.2,2.5],glass:['s',47.9,2.7],thump:['s',50.8,1.5],ball:['s',52.5,1.6],thud:['s',54.3,1.5],drip0:['s',56.0,2.8],drip1:['s',59.0,2.8],drip2:['s',62.0,2.8],far0:['s',65.0,4.6],far1:['s',69.8,5.6],far2:['s',75.6,5.9],far:['s',81.7,3.5],breath0:['s',85.4,3.0991],breath1:['s',88.6991,3.4173],breath2:['s',92.3163,3.55],whisper0:['s',96.0663,3.5663],whisper1:['s',99.8326,3.3411],scream0:['s',103.3737,3.5],attack:['x',0.2,5.4],speaker:['x',5.8,6.8064],brake:['x',12.8064,8.0],doors:['x',21.0064,3.5],mains:['x',24.7064,6.2],hum:['x',31.1064,3.0],signal:['x',34.3064,3.6],dead:['x',38.1064,4.2],stage:['x',42.5064,5.4],arrive:['x',48.1064,7.4],horn:['x',55.7064,6.0],bed:['x',62.0064,11.0],tension:['x',73.4064,7.0],chase:['x',80.8064,6.4],water:['x',87.6064,5.0],heart:['x',93.0064,1.0]};
window.P12Station={attach,when,LIMIT,WARN,pack,unpack};
})();
