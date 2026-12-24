/* Platform 12: a rider's own apartment. index.html loads it, with furniture.js, passengers.js, real.js and wardrobe.js, the first time somebody opens it.
   P12Home.open({uid, name, look, host: null or {uid, name} of the friend being visited, decorate, reduce, high, store, shop, earned(what, need) -> [have, need],
     friends() -> [{uid, name, face, here}], hidden(uid), toast(text, big), blip(on), audio(), code: layout kept from last time, onClose(), visit(uid or null)})

   homes/{uid} in Firestore is one apartment: {d: layout, open: may friends come in, t}. Only the rider and their friends can read it (firestore.homes.rules).
   homes/{uid}/here/{who} is who is inside: {n, a: avatar, x, z, s: seat or -1, e: waves so far, t}. It is written when somebody comes in, stops somewhere new or
     waves, and while others are in the room once every two minutes. A rider alone at home writes it once. Never put it on a faster timer: the free plan counts saves.
   homes/{uid}/notes/{who} is the guestbook: {k: which ready-made note, n, t}, one for each visitor. There is no free text, because riders are likely students.

   A layout is text: version 1, wallpaper, floor and light (one character each), then 8 characters for each thing: its place in P12Furniture.LIST (2), x (2),
   z (2, the height for a thing on a wall), turned (0-3, or the wall: 0 back, 1 left) and colour. Numbers are base 36, x and z in steps of 0.125 m.
   NEVER change what a number means; only add to the end of WALLS, FLOORS and P12Furniture.LIST. */
(function(){
const PI=Math.PI,W=8,D=7,H=2.9,U=.125,NX=W/U,NZ=D/U,MAX=60;
const WIN=[-1.5,2.5,.85,2.35],DOOR=[2.0,3.0,2.1];/* the window in the back wall: x from, to, y from, to. The door in the left wall: z from, to, height */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,turn=(a,b)=>{let d=(b-a)%(PI*2);return d>PI?d-PI*2:d<-PI?d+PI*2:d};
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* name, colour, second colour, how it is painted */
const WALLS=[['Cream','#e9ddc6','#c9b48c','plain'],['Sage','#a9b89a','#7f9272','panel'],['Midnight','#33426a','#24304f','panel'],['Rose','#d9a7a4','#b97f80','plain'],['Stripes','#e8dcc4','#b9c6b4','stripe'],['Sky','#a9c3d3','#7f9fb4','panel'],['Station tiles','#dfe4e0','#2f7f6a','tile'],['Terracotta','#c07a55','#8f5438','plain'],['Plum','#5f4468','#45304e','stripe'],['Wood','#a5744a','#7f5636','wood'],['Charcoal','#4a4d55','#33363c','panel'],['Lemon','#ecd58a','#cfae55','plain']];
const FLOORS=[['Oak','#b98a5a','boards'],['Walnut','#75492f','boards'],['Pale pine','#d9bd92','boards'],['Tatami','#b9b578','tatami'],['Checkered','#d9d4c6','check','#3b4a52'],['Grey carpet','#7d828a','carpet'],['Wine carpet','#7a3440','carpet'],['Black wood','#3a3431','boards']];
const LIGHTS=['Lights on','Cosy','Lamps only'];
const NOTES=['Love it here!','So cosy','What a view','Let\'s study here','Great taste','I was here'];
const PAGES=[['seat','Seats'],['bed','Beds'],['table','Tables'],['store','Storage'],['light','Lights'],['plant','Plants'],['rug','Rugs'],['wall','Walls'],['fun','Fun'],['earn','Earned'],['room','Room']];
const EARN={mins:n=>`Study ${n/60} hour${n===60?'':'s'}`,streak:n=>`${n}-day study streak`,login:n=>`Log in ${n} days in a row`,badge:n=>({'ride-hunt':'Survive a Ghost Hour','ride-zero':'Get back from Platform 0'}[n]||'Meet somebody rare on The Ride')};
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,''),PIC=BASE+'apartment/things.webp?v=1',PCOL=10;
const css=`
.hm{position:fixed;inset:0;z-index:16;display:grid;grid-template-columns:minmax(0,1fr) 0;background:#0e1118;color:var(--ink);opacity:0;transition:opacity .3s;outline:none}
.hm.in{opacity:1}.hm.ed{grid-template-columns:minmax(0,1fr) min(400px,42vw)}
.hm-s{position:relative;overflow:hidden;min-width:0;min-height:0;background:radial-gradient(70% 60% at 50% 45%,#39405e,#1c2133 55%,#0e1118)}
.hm-s canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;outline:none}
.hm-n{position:absolute;left:max(16px,env(safe-area-inset-left,0px));top:calc(16px + env(safe-area-inset-top,0px));max-width:calc(100% - 130px);padding:10px 16px;border-radius:10px;background:rgba(10,12,16,.84);pointer-events:none}
.hm-n b{display:block;font:600 17px/1.25 var(--F);overflow-wrap:anywhere}.hm-n span{display:block;margin-top:2px;font-size:13px;line-height:1.4;color:#c9ccd1}
.hm-x{position:absolute;right:max(16px,env(safe-area-inset-right,0px));top:calc(16px + env(safe-area-inset-top,0px))}
.hm-t{position:absolute;left:0;right:0;bottom:calc(18px + env(safe-area-inset-bottom,0px));display:flex;justify-content:center;gap:8px;flex-wrap:wrap;padding:0 12px;pointer-events:none}.hm-t>*{pointer-events:auto}
.hm-b{font:600 15px/1 var(--F);min-height:44px;padding:0 16px;border-radius:8px;border:1px solid rgba(255,255,255,.24);background:rgba(10,12,16,.86);color:var(--ink);cursor:pointer;white-space:nowrap}
.hm-b:hover{background:rgba(40,46,55,.96)}.hm-b:disabled{opacity:.45;cursor:default}.hm-b.go{background:var(--am);border-color:var(--am);color:#0b0d10}.hm-b.go:not(:disabled):hover{filter:brightness(1.1)}
.hm-b .c{display:inline-block;min-width:20px;margin-left:8px;padding:3px 5px;border-radius:10px;background:var(--am);color:#0b0d10;font-size:12px;text-align:center;box-sizing:border-box}
.hm-l{position:absolute;left:0;top:0;padding:3px 9px;border-radius:6px;background:rgba(10,12,16,.72);font:600 13px/1.3 var(--F);white-space:nowrap;pointer-events:none;will-change:transform}
.hm-i{position:absolute;left:50%;bottom:calc(76px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 10px;width:max-content;max-width:calc(100% - 24px);box-sizing:border-box;padding:10px 12px 10px 16px;border-radius:12px;background:rgba(10,12,16,.92);border:1px solid rgba(255,255,255,.16)}
.hm-i[hidden],.hm-p[hidden],.hm-w[hidden]{display:none}.hm-i b{font:600 15px/1.3 var(--F)}.hm-i em{font-style:normal;font-size:14px;color:#ffb3a8}
.hm-c{display:flex;gap:4px}.hm-c button{width:32px;height:32px;padding:0;border-radius:50%;border:3px solid #14171c;box-shadow:0 0 0 1px rgba(255,255,255,.25);cursor:pointer}.hm-c button:hover{box-shadow:0 0 0 2px rgba(255,255,255,.6)}.hm-c button[aria-checked=true]{box-shadow:0 0 0 3px var(--am)}
.hm-p{display:flex;flex-direction:column;min-height:0;min-width:0;background:#14171c;border-left:1px solid rgba(255,255,255,.1)}
.hm-h{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(18px + env(safe-area-inset-top,0px)) 20px 12px}.hm-h h2{margin:0;font-size:22px;font-weight:600;line-height:1.2}
.hm-h .tk{width:18px;height:18px;vertical-align:-3px}.hm-h span{font:600 15px/1.2 var(--F);white-space:nowrap}
.hm-g{display:flex;flex-wrap:wrap;gap:6px;padding:0 20px 14px;border-bottom:1px solid rgba(255,255,255,.1)}
.hm-g button{font:500 14px/1 var(--F);min-height:38px;padding:0 12px;border-radius:8px;border:0;background:rgba(255,255,255,.06);color:#d5d7da;cursor:pointer;white-space:nowrap}.hm-g button:hover{background:rgba(255,255,255,.12)}.hm-g button[aria-selected=true]{background:var(--ink);color:#0b0d10;font-weight:600}
.hm-d{flex:1;min-height:0;overflow:auto;padding:16px 20px}.hm-d h3{margin:0 0 10px;font-size:15px;font-weight:600}.hm-d h3+div{margin-bottom:22px}
.hm-m{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
.hm-m button{display:flex;flex-direction:column;align-items:stretch;padding:0 0 9px;border-radius:10px;border:2px solid transparent;background:#232934;color:var(--ink);cursor:pointer;overflow:hidden;text-align:center;font:500 13.5px/1.3 var(--F)}
.hm-m button:not([aria-disabled=true]):hover{background:#2e3643}.hm-m button[aria-pressed=true]{border-color:var(--am)}
.hm-m i{display:block;aspect-ratio:1;background-repeat:no-repeat;background-size:${PCOL*100}% auto}.hm-m span{padding:0 6px}.hm-m small{display:block;padding:2px 6px 0;font-size:12.5px;line-height:1.3;color:#b4b8bd}.hm-m small.y{color:var(--am)}.hm-m [aria-disabled=true]{cursor:default}.hm-m [aria-disabled=true] i{filter:grayscale(1) brightness(.55)}
.hm-m.q button{padding:0}.hm-m.q i{aspect-ratio:auto;height:44px}.hm-m.q span{padding:8px 6px 9px}
.hm-f{padding:12px 20px calc(14px + env(safe-area-inset-bottom,0px));border-top:1px solid rgba(255,255,255,.1);display:flex;gap:10px}.hm-f .go{flex:1}
.hm-w{position:absolute;inset:0;z-index:3;display:grid;grid-template-rows:minmax(0,1fr);place-items:center;padding:16px;background:rgba(5,7,10,.6)}.hm-w>div{display:flex;flex-direction:column;width:min(460px,100%);max-height:100%;box-sizing:border-box;border-radius:12px;background:#171a20;border:1px solid rgba(255,255,255,.14)}
.hm-w h2{margin:0;padding:22px 22px 6px;font-size:21px;font-weight:600}.hm-w p{margin:0;padding:0 22px 14px;font-size:14.5px;line-height:1.5;color:#c9ccd1}.hm-w ul{list-style:none;margin:0;padding:0 22px;overflow:auto;flex:0 1 auto;min-height:0}
.hm-w li{display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid rgba(255,255,255,.1);font-size:15px;line-height:1.35}.hm-w li>div{flex:1;min-width:0;overflow-wrap:anywhere}.hm-w li small{display:block;font-size:13px;color:#b4b8bd}.hm-w li small.on{color:#7fe3a8}.hm-w li svg{flex:none;width:42px;height:42px;border-radius:50%}
.hm-w .k{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 22px}.hm-w .f{display:flex;gap:10px;padding:16px 22px 20px}.hm-w .f .hm-b{flex:1}.hm-w label{display:flex;align-items:center;gap:10px;padding:14px 22px 0;font-size:14.5px;min-height:44px;box-sizing:border-box;cursor:pointer}.hm-w input{width:20px;height:20px;accent-color:var(--am);margin:0}
.hm-o{position:absolute;inset:0;display:grid;place-items:center;font:600 16px/1.4 var(--F);text-align:center;padding:24px;background:#12151f;transition:opacity .4s}.hm-o.off{opacity:0;pointer-events:none}
.hm :focus-visible{outline:2px solid #8fd3ff;outline-offset:2px}
@media(max-aspect-ratio:1/1){.hm.ed{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) 52%}.hm-p{border-left:0;border-top:1px solid rgba(255,255,255,.1)}.hm-h{padding:10px 14px 8px}.hm-h h2{font-size:17px}.hm-g{flex-wrap:nowrap;overflow-x:auto;padding:0 14px 10px;scrollbar-width:none}.hm-g button{flex:none;min-height:42px}.hm-d{padding:12px 14px}.hm-f{padding:8px 14px calc(8px + env(safe-area-inset-bottom,0px))}.hm.ed .hm-i{bottom:10px}.hm.ed .hm-n span{display:none}.hm-m{grid-template-columns:repeat(auto-fill,minmax(94px,1fr))}.hm-b{padding:0 11px;font-size:14px}.hm-t{gap:6px;padding:0 8px}}
@media(max-height:500px) and (min-aspect-ratio:1/1){.hm.ed{grid-template-columns:minmax(0,1fr) min(340px,46vw)}.hm-h{padding:10px 14px 6px}.hm-h h2{font-size:17px}.hm-g{flex-wrap:nowrap;overflow-x:auto;padding:0 14px 8px;scrollbar-width:none}.hm-g button{flex:none;min-height:40px}.hm-d{padding:10px 14px}.hm-f{padding:7px 14px}.hm.ed .hm-i{bottom:8px;padding:8px}.hm.ed .hm-n span{display:none}.hm-c button{width:28px;height:28px}}
.hm.ed .hm-t{display:none}.hm.ed .hm-i{bottom:calc(18px + env(safe-area-inset-bottom,0px))}
`;

/* ================= LAYOUTS ================= */
const LIST=()=>window.P12Furniture.LIST,b36=(n,k)=>Math.max(0,Math.round(n)).toString(36).padStart(k,'0');
const encode=L=>'1'+b36(L.wall,1)+b36(L.floor,1)+b36(L.light,1)+L.items.map(i=>b36(i.i,2)+b36(i.x,2)+b36(i.z,2)+b36(i.r,1)+b36(i.c,1)).join('');
/* from a friend's page as well, so everything is checked */
function decode(s){if(typeof s!=='string'||!/^1[0-9a-z]{3}([0-9a-z]{8})*$/.test(s))return null;const n=(a,b)=>parseInt(s.slice(a,b),36),l=LIST(),L={wall:n(1,2)%WALLS.length,floor:n(2,3)%FLOORS.length,light:n(3,4)%3,items:[]};
  for(let p=4;p<s.length&&L.items.length<MAX;p+=8){const i={i:n(p,p+2),x:n(p+2,p+4),z:n(p+4,p+6),r:n(p+6,p+7),c:n(p+7,p+8)},t=l[i.i];if(!t)continue;i.r%=t.k==='wall'?2:4;if(!t.c||!t.c[i.c])i.c=0;if(inside(i))L.items.push(i)}return L}
/* half its size in steps, after turning */
function half(i){const t=LIST()[i.i];return i.r%2&&t.k!=='wall'?[t.d*4,t.w*4]:[t.w*4,t.d*4]}
function inside(i){const t=LIST()[i.i],[a,b]=half(i);if(t.k!=='wall')return i.x>=a&&i.x<=NX-a&&i.z>=b&&i.z<=NZ-b;
  if(i.z<b||i.z>H/U-b)return false;const lo=(i.x-a)*U,hi=(i.x+a)*U,y0=(i.z-b)*U,y1=(i.z+b)*U;
  if(!i.r)return i.x>=a&&i.x<=NX-a&&(hi-W/2<=WIN[0]||lo-W/2>=WIN[1]||y0>=WIN[3]-.01||y1<=WIN[2]);
  return i.x>=a&&i.x<=NZ-a&&(hi-D/2<=DOOR[0]||lo-D/2>=DOOR[1]||y0>=DOOR[2])}
/* does it fit there, next to everything else? */
function fits(i,items){if(!inside(i))return false;const l=LIST(),t=l[i.i],[a,b]=half(i);
  if(t.k==='floor'&&i.x-a<8&&i.z+b>(DOOR[0]+D/2)/U&&i.z-b<(DOOR[1]+D/2)/U)return false;/* the way in stays free */
  return!items.some(j=>{if(j===i)return false;const u=l[j.i];if(u.k!==t.k||(t.k==='wall'&&j.r!==i.r))return false;const[c,d]=half(j);return Math.abs(i.x-j.x)<a+c-.01&&Math.abs(i.z-j.z)<b+d-.01})}
const snap=(v,h)=>Math.round((v-h)/2)*2+h;/* edges sit on the 0.25 m grid */
function starter(){const id=n=>LIST().findIndex(t=>t.id===n),p=(n,x,z,r,c)=>({i:id(n),x:Math.round((x+W/2)/U),z:Math.round((z+D/2)/U),r:r||0,c:c||0}),w=(n,wall,u,y)=>({i:id(n),x:Math.round((u+(wall?D:W)/2)/U),z:Math.round(y/U),r:wall,c:0});
  return{wall:0,floor:0,light:0,items:[p('round',.5,.5,0,1),p('futon',-3.25,-2.25,0,1),p('desk',.625,-3,2,0),p('chair',.75,-2.25,2,0),p('shelf',-1.75,-3.25),p('lamp',-2.25,-3.25),p('cushion',.0,.5,1,0),p('cushion',1.25,.75,3,2),p('plant',3.5,-3.25),p('crate',2.75,-3.25),w('mapposter',1,-.5,1.625)].filter(i=>inside(i))}}

/* ================= THE ROOM ================= */
const api=window.P12Home={running:false,open,decode,encode,starter,fits};
function open(o){if(api.running)return false;
  if(!document.getElementById('hmCss')){const s=$('style');s.id='hmCss';s.textContent=css;document.head.appendChild(s)}
  const T=window.THREE,F=window.P12Furniture,LI=F.LIST,mine=!o.host,home=mine?o.uid:o.host.uid,reduce=o.reduce,back=document.activeElement,now=()=>Date.now();
  const root=$('div','hm'),stage=$('div','hm-s'),name=$('div','hm-n','<b></b><span></span>'),bar=$('div','hm-t'),tool=$('div','hm-i'),panel=$('section','hm-p'),win=$('div','hm-w'),wait=$('div','hm-o','<div role="status">Opening the door…</div>');
  root.tabIndex=-1;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');const title=mine?'Your apartment':(o.host.name||'A friend')+"'s apartment";root.setAttribute('aria-label',title);name.firstChild.textContent=title;tool.hidden=panel.hidden=win.hidden=true;
  let cv=$('canvas');cv.tabIndex=0;cv.setAttribute('aria-label','The room. Use the arrow keys to walk.');
  const btn=(p,t,f,c)=>{const b=$('button','hm-b'+(c?' '+c:''));b.type='button';b.textContent=t;b.onclick=f;p.appendChild(b);return b};
  stage.append(cv,name);const bX=btn(stage,mine?'Leave':'Leave',leave,'hm-x');bX.classList.add('hm-x');stage.append(bar,tool,wait);root.append(stage,panel,win);
  let L=null,over=false,R=null,ready=false,edit=false,sel=null,trial=null,past=[],dirty=false,savedAt=0,isOpen=true,loaded=false,page=PAGES[0][0],full='';
  const off=[],own=[],bin=x=>{own.push(x);return x},C=h=>new T.Color(h).convertSRGBToLinear();

  /* ---- light and materials ---- */
  const sc=new T.Scene(),out=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,60);let env=null,X=null,PPL=null,FN=null;
  const key=new T.SpotLight('#ffe2b8',1,14,.85,.7,1.2),hemi=new T.HemisphereLight('#b9c6e8','#6a5440',.3),moon=new T.DirectionalLight('#8fa8ff',.25),bulbs=[0,1,2].map(()=>new T.PointLight('#ffcf94',0,4.6,1.6));
  key.position.set(1.5,6.6,2.2);key.target.position.set(-.2,0,-.2);key.castShadow=true;key.shadow.mapSize.set(o.high?1536:1024,o.high?1536:1024);key.shadow.camera.near=2;key.shadow.camera.far=12;key.shadow.bias=-.0006;key.shadow.normalBias=.02;key.shadow.radius=3;moon.position.set(1,2.4,-5);moon.target.position.set(0,0,1);sc.add(key,key.target,hemi,moon,moon.target,...bulbs);
  const uTiles={value:null},uTile={value:256},uOn={value:1};
  /* one shader for the room and all furniture: real/tiles.webp gives wood its grain and cloth its weave, and the brightest parts of a lamp glow by themselves */
  const stuff=(glow,x)=>{const m=bin(new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,...x}));m.onBeforeCompile=s=>{s.uniforms.uTiles=uTiles;s.uniforms.uTile=uTile;s.uniforms.uGlow={value:glow};
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aS;attribute vec2 aU;varying vec4 vS;varying vec2 vU;varying float vH;').replace('#include <begin_vertex>','#include <begin_vertex>\nvS=aS;vU=aU;vH=(modelMatrix*vec4(position,1.)).y;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uTiles;uniform float uTile,uGlow;varying vec4 vS;varying vec2 vU;varying float vH;vec3 tileC;')
      .replace('#include <map_fragment>',`#include <map_fragment>
{float k=floor(vS.x+.5),rp=k<.5?.8:k<1.5?2.2:k<2.5?5.:k<3.5?1.1:k<4.5?.55:k<5.5?2.:3.,st=k<.5?.35:k<1.5?.5:k<2.5?.85:k<3.5?1.:k<4.5?1.05:k<5.5?.4:1.1;
vec2 gx=dFdx(vU),gy=dFdy(vU);float ld=log2(max(mix(length(gx),length(gy),.5),1e-5)*uTile*rp);tileC=textureLod(uTiles,vec3(vU*rp,k),ld).rgb;diffuseColor.rgb*=mix(1.,tileC.b*2.,st);}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vS.y+(tileC.b-.5)*-.25,.06,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vS.z;')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 a=dFdx(vU),b=dFdy(vU);float dt=a.x*b.y-b.x*a.y,sg=dt<0.?-1.:1.;vec3 tx=(px*b.y-py*a.y)*sg,ty=(py*a.x-px*b.x)*sg;float m=max(max(length(tx),length(ty)),1e-12);normal=normalize(normal-(tx*(tileC.r-.5)+ty*(tileC.g-.5))/m*(vS.x>2.5&&vS.x<4.5?.8:mix(.25,1.,smoothstep(.25,.6,vS.y))));}`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vS.w*uGlow;')
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
{float up=inverseTransformDirection(normal,viewMatrix).y,sh=mix(.55,1.,smoothstep(-.9,.4,up))*mix(.62,1.,smoothstep(0.,.55,vH+max(up,0.)*.5));reflectedLight.indirectDiffuse*=sh;reflectedLight.indirectSpecular*=sh;}`)};m.customProgramCacheKey=()=>'p12home';return m};
  const mat=stuff(1),dark=stuff(.04),bad=stuff(1,{color:'#ff6a5a'});
  const picMat=(t,g)=>new T.MeshStandardMaterial({map:t,roughness:.6,metalness:0,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:g*.9});
  const glass=bin(new T.MeshStandardMaterial({color:'#dff2ff',roughness:.05,metalness:0,transparent:true,opacity:.13,depthWrite:false}));
  FN=F(T,{mat,picMat,glass});

  /* ---- walls, floor, door and window frame ---- */
  let shell=null;
  function build(){if(shell){sc.remove(shell);shell.geometry.dispose()}const b=FN.maker('#fff'),w=WALLS[L.wall],f=FLOORS[L.floor],A=C(w[1]),B=C(w[2]),mixc=(a,c,k)=>[lerp(a.r,c.r,k),lerp(a.g,c.g,k),lerp(a.b,c.b,k)];
    const corner=(d,s)=>1-.42*Math.exp(-d/s);
    /* one stretch of wall, from u0 to u1 and y0 to y1. The left wall is the same, turned */
    const wood=w[3]==='wood',ink=(u,y,k)=>{let c=w[3]==='stripe'?(Math.floor(u/.25+40)%2?A:B):A;if(w[3]==='panel'&&y<1.0)c=B;const s=corner(y,.16)*corner(H-y,.25)*corner(k?u+D/2:u+W/2,.22)*(k?1:corner(W/2-u,.0001));return[c.r*s,c.g*s,c.b*s]};
    const part=(u0,u1,y0,y1,k)=>{const step=w[3]==='stripe'?.25:.5,nx=Math.max(1,Math.round((u1-u0)/step)),ny=Math.max(2,Math.round((y1-y0)/.12)),cu=(u0+u1)/2,cy=(y0+y1)/2,go=q=>{for(let i=0;i<nx;i++){const a=u0+(u1-u0)*i/nx,e=u0+(u1-u0)*(i+1)/nx,m=(a+e)/2;q.sheet(e-a,y1-y0,1,ny,(x,y)=>ink(w[3]==='stripe'?m:m+x,cy+y,k),m,cy,0,wood?'wood':'matt')}};k?b.at(-W/2,0,0,PI/2,q=>go({sheet:(a,h,n,m,p,u,y,z,s)=>q.sheet(a,h,n,m,(x,yy)=>p(-x,yy),-u,y,z,s)})):b.at(0,0,-D/2,0,go)};
    part(-W/2,WIN[0],0,H,0);part(WIN[1],W/2,0,H,0);part(WIN[0],WIN[1],0,WIN[2],0);part(WIN[0],WIN[1],WIN[3],H,0);part(-D/2,DOOR[0],0,H,1);part(DOOR[1],D/2,0,H,1);part(DOOR[0],DOOR[1],DOOR[2],H,1);
    const trim=w[2],T1='#efe7d8',N='#1b1e27',t=.14;
    if(w[3]==='tile'){for(let y=.12;y<1.35;y+=.15)for(let i=0;i<Math.round(W/.3);i++){const x=-W/2+.15+i*.3+((y*20|0)%2?0:.15);if(x>W/2-.1||(x+.15>WIN[0]&&x-.15<WIN[1]&&y+.14>WIN[2]))continue;b.box(.29,.14,.012,.004,w[1],x,y,-D/2+.006,'gloss')}for(let y=.12;y<1.35;y+=.15)for(let i=0;i<Math.round((D/2+DOOR[0])/.3);i++)b.box(.012,.14,.29,.004,w[1],-W/2+.006,y,-D/2+.15+i*.3,'gloss');b.box(-W/2*-1+WIN[0],.05,.02,.004,w[2],(-W/2+WIN[0])/2,1.36,-D/2+.01,'gloss');b.box(W/2-WIN[1],.05,.02,.004,w[2],(W/2+WIN[1])/2,1.36,-D/2+.01,'gloss');b.box(.02,.05,D/2+DOOR[0],.004,w[2],-W/2+.01,1.36,(DOOR[0]-D/2)/2,'gloss')}
    if(w[3]==='panel'){const rail=(x0,x1,k)=>{const l=x1-x0,m=(x0+x1)/2;k?b.box(.03,.05,l,.008,w[2],-W/2+.015,1.0,m,'wood'):b.box(l,.05,.03,.008,w[2],m,1.0,-D/2+.015,'wood')};rail(-W/2,WIN[0]-.08);rail(WIN[1]+.08,W/2);rail(-D/2,DOOR[0]-.08,1);rail(DOOR[1]+.08,D/2,1);for(let x=-W/2+.5;x<W/2;x+=.5)if(x<WIN[0]-.1||x>WIN[1]+.1)b.box(.03,.9,.014,.004,w[2],x,.1,-D/2+.007,'wood');else b.box(.03,.66,.014,.004,w[2],x,.1,-D/2+.007,'wood');for(let z=-D/2+.5;z<D/2;z+=.5)if(z<DOOR[0]-.1||z>DOOR[1]+.1)b.box(.014,.9,.03,.004,w[2],-W/2+.007,.1,z,'wood')}
    /* skirting, the cut top of the walls and their outside */
    b.box(W,.10,.025,.006,T1,0,0,-D/2+.0125,'wood');[[-D/2,DOOR[0]-.06],[DOOR[1]+.06,D/2]].forEach(([a,c])=>b.box(.025,.10,c-a,.006,T1,-W/2+.0125,0,(a+c)/2,'wood'));
    b.box(W+t*2,.04,t,0,N,0,H,-D/2-t/2,'matt');b.box(t,.04,D,0,N,-W/2-t/2,H,0,'matt');b.box(.01,H,t,0,N,W/2-.005+.01,0,-D/2-t/2,'matt');b.box(t,H,.01,0,N,-W/2-t/2,0,D/2+.005,'matt');
    /* floor */
    const FC=C(f[1]),dk=(x,z)=>corner(x+W/2,.25)*corner(z+D/2,.25);
    if(f[2]==='tatami'){for(let i=0;i<4;i++)for(let j=0;j<4;j++){const odd=(i+j)%2;b.box(1.98,.03,1.73,.004,f[1],-3+i*2,-.03,-2.625+j*1.75,'cloth',{});[-1,1].forEach(s=>odd?b.box(.07,.004,1.73,0,'#3f5a48',-3+i*2+s*.95,-.001,-2.625+j*1.75,'cloth'):b.box(1.98,.004,.07,0,'#3f5a48',-3+i*2,-.001,-2.625+j*1.75+s*.83,'cloth'))}}
    else if(f[2]==='check'){const c2=C(f[3]);b.at(0,0,0,0,q=>{for(let i=0;i<16;i++)for(let j=0;j<14;j++){const c=(i+j)%2?FC:c2,x=-W/2+.25+i*.5,z=-D/2+.25+j*.5;q.sheet(.494,.494,1,1,(a,e)=>{const s=dk(x+a,z-e);return[c.r*s,c.g*s,c.b*s]},x,0,z,'gloss',{rx:-PI/2})}q.box(W,.01,D,0,'#2a2c30',0,-.012,0,'matt')})}
    else b.sheet(W,D,32,28,(x,y)=>{const s=dk(x,-y);return[FC.r*s,FC.g*s,FC.b*s]},0,0,0,f[2]==='carpet'?'rug':'boards',{rx:-PI/2});
    b.box(W+t,.26,.02,0,N,-t/2,-.27,D/2+.01,'matt');b.box(.02,.26,D+t,0,N,W/2+.01,-.27,-t/2,'matt');
    /* window */
    const[a,c,y0,y1]=WIN,wd='#4a3427';b.box(c-a+.24,.07,.30,.012,wd,(a+c)/2,y0-.06,-D/2+.03,'wood');b.box(c-a+.20,.09,.16,.012,wd,(a+c)/2,y1,-D/2,'wood');[a-.04,c+.04].forEach(x=>b.box(.09,y1-y0,.16,.012,wd,x,y0,-D/2,'wood'));[1,2].forEach(i=>b.box(.05,y1-y0,.07,.008,wd,lerp(a,c,i/3),y0,-D/2-.03,'wood'));b.box(c-a,.035,.05,.006,wd,(a+c)/2,y1-.38,-D/2-.03,'wood');
    /* door */
    b.at(-W/2,0,2.5,PI/2,q=>{q.box(1.0,2.08,.05,.012,'#6d4630',0,0,-.05,'wood');[[-.23,.16],[.23,.16],[-.23,1.12],[.23,1.12]].forEach(([x,y])=>q.box(.36,.80,.02,.01,'#7d5338',x,y,-.022,'wood'));q.ball(.03,'#c9a24a',.40,1.0,.03,'gold');q.box(1.16,.09,.14,.01,T1,0,2.08,-.01,'wood');[-1,1].forEach(s=>q.box(.08,2.1,.14,.01,T1,s*.54,0,-.01,'wood'));q.box(.78,.012,.5,.004,'#5a6b4a',0,0,.36,'rug')});
    shell=new T.Mesh(b.done(),mat);shell.receiveShadow=true;sc.add(shell);redo()}

  /* ---- outside: the rainy city, seen only through the window ---- */
  const track=new T.Group();let rainT=null,train=null;
  (function(){const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]},tex=c=>{const t=bin(new T.CanvasTexture(c));t.encoding=T.sRGBEncoding;return window.P12GL.keep(t)};let s=11;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};
    const see=(t,x)=>bin(new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,depthTest:false,stencilWrite:true,stencilRef:1,stencilFunc:T.EqualStencilFunc,toneMapped:false,...x})),put=(w,h,m,x,y,z,k)=>{const e=new T.Mesh(bin(new T.PlaneGeometry(w,h)),m);e.position.set(x,y,z);e.renderOrder=k;out.add(e);return e};
    const hole=new T.Mesh(bin(new T.PlaneGeometry(WIN[1]-WIN[0],WIN[3]-WIN[2])),bin(new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false,stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp})));hole.position.set((WIN[0]+WIN[1])/2,(WIN[2]+WIN[3])/2,-D/2);hole.renderOrder=0;out.add(hole);
    const skyline=(w,h,base,cols,n,lit,signs)=>{const[c,x]=cvs(w,h);for(let i=0;i<n;i++){const bw=w/n*(.8+r()*.9),bh=h*(base+r()*.35),X=i*w/n-10,Y=h*.62-bh*.62;x.fillStyle=cols[i%cols.length];x.fillRect(X,Y,bw,h);const q=Math.max(5,bw/9);for(let a=X+q*.7;a<X+bw-q;a+=q*1.5)for(let e=Y+q;e<h;e+=q*1.7)if(r()<lit){x.fillStyle=['#ffd890','#ffe9bd','#ffc070','#a8d4ff'][Math.floor(r()*r()*4)];x.globalAlpha=.45+r()*.55;x.fillRect(a,e,q*.8,q*.9);x.globalAlpha=1}
        if(signs&&i%3===1){const cl=['#ff4f8e','#4fd0ff','#ffb03a','#7be08a'][i%4],t=['薬局','本屋','食堂','銭湯','喫茶'][i%5];x.save();x.shadowColor=cl;x.shadowBlur=22;x.fillStyle='rgba(10,10,20,.8)';x.fillRect(X+bw*.62,Y+36,34,78);x.fillStyle=cl;x.font='700 28px "Noto Sans JP",sans-serif';x.textAlign='center';[...t].forEach((k,j)=>x.fillText(k,X+bw*.62+17,Y+66+j*36));x.restore()}}
      const g=x.createLinearGradient(0,h*.45,0,h);g.addColorStop(0,'rgba(60,44,92,0)');g.addColorStop(1,'rgba(150,84,96,.85)');x.fillStyle=g;x.globalCompositeOperation='source-atop';x.fillRect(0,0,w,h);return c};
    const[g,x]=cvs(64,512),q=x.createLinearGradient(0,0,0,512);[[0,'#0a1030'],[.35,'#232a5c'],[.55,'#5a3f78'],[.72,'#9a5a72'],[1,'#5a3a50']].forEach(([a,c])=>q.addColorStop(a,c));x.fillStyle=q;x.fillRect(0,0,64,512);put(60,30,see(tex(g),{transparent:false}),0,-1,-20,1);
    put(40,20,see(tex(skyline(1024,512,.35,['#2b2f5c','#343668','#262a52'],26,.30))),2,-2.4,-16,2);put(26,13,see(tex(skyline(1024,512,.45,['#1a1d3a','#20223f','#171a33'],13,.42,1))),0,-2.9,-10,3);
    /* the elevated line, with a train every so often */
    const[k,z]=cvs(1024,128);z.fillStyle='#14162a';z.fillRect(0,0,1024,26);z.fillStyle='#2a2d4a';z.fillRect(0,0,1024,5);for(let i=0;i<9;i++)z.fillRect(i*120+20,26,26,102);put(24,3,see(tex(k)),0,-2.6,-8,4);
    const[u,v]=cvs(1024,96);v.fillStyle='#c9ced6';v.beginPath();v.roundRect?v.roundRect(4,8,1016,80,16):v.rect(4,8,1016,80);v.fill();v.fillStyle='#e0563f';v.fillRect(4,58,1016,12);for(let i=0;i<16;i++){v.fillStyle='#ffe6a8';v.fillRect(20+i*62,22,46,28);v.fillStyle='rgba(40,30,40,.75)';for(let j=0;j<3;j++)if(r()<.55){v.beginPath();v.arc(29+i*62+j*14,42,6,0,7);v.fill();v.fillRect(23+i*62+j*14,45,12,5)}}train=put(9,.85,see(tex(u)),-30,-.72,-7.9,5);
    const[m,y]=cvs(256,512);for(let i=0;i<170;i++){const X=r()*256,Y=r()*512,l=8+r()*46,a=.10+r()*.30;const gg=y.createLinearGradient(0,Y,0,Y+l);gg.addColorStop(0,'rgba(200,215,255,0)');gg.addColorStop(1,`rgba(215,228,255,${a})`);y.fillStyle=gg;y.fillRect(X,Y,1.4+r()*1.4,l);if(Y+l>512){y.save();y.translate(0,-512);y.fillStyle=`rgba(215,228,255,${a})`;y.fillRect(X,Y,2,l);y.restore()}y.fillStyle=`rgba(225,236,255,${a*.8})`;y.beginPath();y.arc(r()*256,r()*512,.8+r()*1.6,0,7);y.fill()}
    rainT=tex(m);rainT.wrapS=rainT.wrapT=T.RepeatWrapping;rainT.repeat.set(2.4,1);put(WIN[1]-WIN[0],WIN[3]-WIN[2],see(rainT),(WIN[0]+WIN[1])/2,(WIN[2]+WIN[3])/2,-D/2,6)})();

  /* ---- soft shadows where things touch the floor ---- */
  const blobT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),i=x.createImageData(64,64);for(let a=0;a<64;a++)for(let b=0;b<64;b++){const q=v=>{const d=Math.abs(v-31.5)/32;return d<.72?1:Math.max(0,1-(d-.72)/.28)},e=q(a)*q(b);i.data[(a*64+b)*4+3]=e*e*(3-2*e)*150}x.putImageData(i,0,0);return bin(new T.CanvasTexture(c))})();window.P12GL.keep(blobT);
  const blobs=new T.InstancedMesh(bin(new T.PlaneGeometry(1,1).rotateX(-PI/2)),bin(new T.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})),MAX+1);blobs.frustumCulled=false;blobs.count=0;blobs.renderOrder=1;sc.add(blobs);
  const ring=new T.Mesh(bin(new T.PlaneGeometry(1,1)),bin(new T.MeshBasicMaterial({color:'#ffb627',transparent:true,opacity:.30,depthWrite:false,toneMapped:false,side:T.DoubleSide})));ring.visible=false;ring.renderOrder=2;sc.add(ring);

  /* ---- the things in it ---- */
  let meshes=[],used=new Set(),picsAt=0;const offL=new Set();let playing=null;
  const all=()=>trial?L.items.concat(trial):L.items;
  function place(m,i){const t=LI[i.i];if(t.k==='wall')i.r?(m.position.set(-W/2+.002,i.z*U,i.x*U-D/2),m.rotation.y=PI/2):(m.position.set(i.x*U-W/2,i.z*U,-D/2+.002),m.rotation.y=0);else{m.position.set(i.x*U-W/2,t.k==='rug'?.002:0,i.z*U-D/2);m.rotation.y=i.r*PI/2}}
  /* makes what is drawn match the layout. Only what changed is made again */
  function sync(){const l=all(),old=new Map(meshes.map(m=>[m.userData.it,m]));meshes=l.map(i=>{let m=old.get(i);if(m&&(m.userData.i!==i.i||m.userData.c!==i.c)){sc.remove(m);old.delete(i);m=null}if(!m){m=FN.make(i.i,i.c);m.userData={it:i,i:i.i,c:i.c};sc.add(m);
      if(LI[i.i].who&&PPL){const p=PPL.person(LI[i.i].who,null,true);p.root.position.y=.075-.485;m.add(p.root);m.userData.pet=p}}old.delete(i);place(m,i);return m});old.forEach(m=>{sc.remove(m);offL.delete(m.userData.it)});used=new Set(meshes.map(m=>m.shape));redo()}
  function redo(){if(!L)return;let n=0;const M=new T.Matrix4();L.items.forEach(i=>{const t=LI[i.i];if(t.k!=='floor')return;M.makeScale(t.w*1.16,1,t.d*1.16);const q=new T.Matrix4().makeRotationY(i.r*PI/2).setPosition(i.x*U-W/2,.006,i.z*U-D/2).multiply(M);blobs.setMatrixAt(n++,q)});blobs.count=n;blobs.instanceMatrix.needsUpdate=true;
    /* only three real lamps, however many there are: more would slow every pixel down. The strongest win */
    const l=[];meshes.forEach(m=>{const i=m.userData.it,t=LI[i.i],a=offL.has(i);m.children.forEach(e=>{if(e.material===mat||e.material===dark||e.material===bad)e.material=m.userData.bad?bad:a?dark:mat});if(!t.lamp||a)return;const v=new T.Vector3(t.lamp[0],t.lamp[1],t.lamp[2]).applyAxisAngle(new T.Vector3(0,1,0),m.rotation.y).add(m.position);l.push([v,t.lamp[3]===1?t.c[i.c][1]:t.lamp[3],t.lamp[4]])});l.sort((a,b)=>b[2]-a[2]);
    bulbs.forEach((b,k)=>{if(l[k]){b.position.copy(l[k][0]);b.color.set(l[k][1]);b.intensity=l[k][2]*[.9,1.25,1.6][L.light]}else b.intensity=0});
    [key.intensity,hemi.intensity,moon.intensity,uOn.value]=[[1.65,.42,.25,1],[.80,.24,.28,1],[.10,.13,.34,1]][L.light];const e=[.62,.36,.18][L.light];[mat,dark,bad,glass].forEach(m=>m.envMapIntensity=e);if(R)R.shadowMap.needsUpdate=true}

  /* ---- people ---- */
  const folk=new Map();
  function person(id,n,look){let p=folk.get(id);if(p&&p.look===look){p.n=n;return p}const was=p;p={id,n,look,b:PPL.person(null,window.P12Avatar.look(id,look),true),x:was?was.x:-3.4,z:was?was.z:2.5,yaw:was?was.yaw:PI/2,path:[],seat:was?was.seat:-1,want:-1,sit:0,v:0,wave:0,e:was?was.e:0,el:was?was.el:$('div','hm-l')};
    if(was)gone(was);p.sh=new T.Mesh(blobs.geometry,blobs.material);p.sh.scale.set(.62,1,.62);p.sh.position.y=.012;sc.add(p.b.root,p.sh);p.el.textContent=n;if(id!==o.uid&&!p.el.isConnected)stage.insertBefore(p.el,name);folk.set(id,p);return p}
  function gone(p){sc.remove(p.b.root,p.sh);p.b.root.traverse(e=>{if(e.isMesh){e.geometry.dispose();if(e.material.map)e.material.map.dispose();if(!e.material.vertexColors&&!e.material.isMeshBasicMaterial)e.material.dispose()}})}
  function leaves(id){const p=folk.get(id);if(!p)return;gone(p);p.el.remove();folk.delete(id);who()}
  const me=()=>folk.get(o.uid);
  /* seats are numbered by the thing's place in the layout, times 4 */
  function spot(k){const i=L.items[k>>2],t=i&&LI[i.i],s=t&&t.sit&&t.sit[k&3];if(!s)return null;const a=i.r*PI/2,c=Math.cos(a),n=Math.sin(a);return{x:i.x*U-W/2+s[0]*c+s[1]*n,z:i.z*U-D/2-s[0]*n+s[1]*c,h:s[2],yaw:a+s[3]}}
  const taken=k=>[...folk.values()].some(p=>p.id!==o.uid&&(p.seat===k||p.want===k));
  /* ways round the furniture, on a 0.25 m grid */
  const GX=32,GZ=28,cell=(x,z)=>[clamp(Math.floor((x+W/2)*4),0,GX-1),clamp(Math.floor((z+D/2)*4),0,GZ-1)],mid=(a,b)=>[a/4-W/2+.125,b/4-D/2+.125];
  function wallsAt(){const g=new Uint8Array(GX*GZ);L.items.forEach(i=>{if(LI[i.i].k!=='floor')return;const[a,b]=half(i),x0=i.x*U-a*U-.13,x1=i.x*U+a*U+.13,z0=i.z*U-b*U-.13,z1=i.z*U+b*U+.13;for(let c=0;c<GX;c++)for(let d=0;d<GZ;d++){const x=c/4+.125,z=d/4+.125;if(x>x0&&x<x1&&z>z0&&z<z1)g[d*GX+c]=1}});return g}
  function way(x0,z0,x1,z1){const g=wallsAt(),[sa,sb]=cell(x0,z0),[ea,eb]=cell(x1,z1),s=sb*GX+sa,from=new Int32Array(GX*GZ).fill(-1),q=[s];from[s]=s;let best=s,bd=1e9;
    for(let h=0;h<q.length;h++){const c=q[h],a=c%GX,b=(c/GX)|0,d=Math.hypot(a-ea,b-eb);if(d<bd){bd=d;best=c;if(!d)break}for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const u=a+i,v=b+j,n=v*GX+u;if(u<0||v<0||u>=GX||v>=GZ||from[n]>=0)continue;if(g[n]&&!g[c])continue;if(i&&j&&(g[b*GX+u]||g[v*GX+a])&&!g[c])continue;from[n]=c;q.push(n)}}
    const p=[];for(let c=best;c!==s;c=from[c])p.push(mid(c%GX,(c/GX)|0));p.reverse();
    /* straight lines where nothing is in between */
    const clear=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.08);for(let i=0;i<=n;i++){const[c,d]=cell(lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n));if(g[d*GX+c])return false}return true},r=[];let at=[x0,z0];for(let i=0;i<p.length;){let j=p.length-1;while(j>i&&!clear(at,p[j]))j--;r.push(p[j]);at=p[j];i=j+1}
    if(bd===0&&!g[eb*GX+ea]&&r.length)r[r.length-1]=[clamp(x1,-W/2+.25,W/2-.2),clamp(z1,-D/2+.25,D/2-.2)];return{path:r,near:bd/4}}
  function go(p,x,z,seat,tell){if(p.seat>=0){p.seat=-1}const w=way(p.x,p.z,x,z);p.path=w.path;p.want=seat;p.reach=w.near;if(tell)say()}
  function sitOn(k,tell){const s=spot(k),p=me();if(!s||!p)return;if(taken(k)){o.toast('Somebody is sitting there');return}go(p,s.x,s.z,k,tell)}
  const ease=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-dt*r));
  function move(p,dt,t){let v=0;const s=p.seat>=0?spot(p.seat):null;if(p.seat>=0&&!s)p.seat=-1;
    if(p.path.length&&p.sit<.35){const[x,z]=p.path[0],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),st=dt*1.55;if(d<=st){p.x=x;p.z=z;p.path.shift()}else{p.x+=dx/d*st;p.z+=dz/d*st;p.yaw+=turn(p.yaw,Math.atan2(dx,dz))*(1-Math.exp(-dt*11));v=1}
      if(!p.path.length&&p.want>=0){p.seat=p.reach<1.6?p.want:-1;p.want=-1}}
    else if(!p.path.length&&p.want>=0){p.seat=p.reach==null||p.reach<1.6?p.want:-1;p.want=-1}
    if(s){p.x=ease(p.x,s.x,7,dt);p.z=ease(p.z,s.z,7,dt);p.yaw+=turn(p.yaw,s.yaw)*(1-Math.exp(-dt*8));p.h=s.h}
    p.sit=reduce?+!!s:ease(p.sit,s?1:0,7,dt);if(p.sit<.01)p.sit=0;p.v=ease(p.v,v,12,dt);const y=p.sit*((p.h||.485)-.485);
    p.b.root.position.set(p.x,y,p.z);p.b.root.rotation.y=p.yaw;p.b.pose(dt,t,p.sit,p.v>.05?p.v:0,0,null);
    /* on something low, legs go out in front */
    if(p.sit>.02&&p.h<.42){const k=(.42-p.h)/.42;p.b.bones.legs.forEach((l,i)=>{l.knee.rotation.x=lerp(l.knee.rotation.x,.12+k*.1,p.sit*Math.min(1,k*1.6));l.hip.rotation.x=lerp(l.hip.rotation.x,-1.52,p.sit)})}
    if(p.wave>0){p.wave-=dt;const k=Math.min(1,p.wave*3,(2.4-p.wave)*4),a=p.b.bones.arms[1];a.sh.rotation.z=lerp(a.sh.rotation.z,a.s*2.55,k);a.sh.rotation.x=lerp(a.sh.rotation.x,0,k);a.el.rotation.z=lerp(a.el.rotation.z,a.s*(.35+Math.sin(t*13)*.35),k);a.el.rotation.x=lerp(a.el.rotation.x,0,k)}
    p.sh.position.set(p.x,.012,p.z);p.sh.visible=p.sit<.5}
  function wave(){const p=me();if(!p||p.wave>0)return;p.wave=2.4;p.e=(p.e+1)%1000;o.blip(true);say()}

  /* ---- who else is here ---- */
  let sayT=0,sent='',beatAt=0,online=false,tries=0;
  const others=()=>[...folk.values()].filter(p=>p.id!==o.uid);
  function who(){const l=others().map(p=>p.n);name.lastChild.textContent=l.length?(l.length>3?l.slice(0,3).join(', ')+' and '+(l.length-3)+' more are here':l.join(', ').replace(/, ([^,]*)$/,' and $1')+(l.length>1?' are here':' is here')):mine?(isOpen?'Friends can visit you here':'Closed to visitors'):'Nobody else is here right now'}
  /* tells the others where I am, at most once a second and only when it changed */
  function say(force){const p=me();if(!online||!p||over)return;clearTimeout(sayT);sayT=setTimeout(()=>{if(over||!me())return;const q=me(),e=q.path.length?q.path[q.path.length-1]:[q.x,q.z],k=q.want>=0?q.want:q.seat,b={n:String(o.name||'Rider').slice(0,24),a:o.look||'',x:clamp(Math.round((e[0]+W/2)/U),0,NX),z:clamp(Math.round((e[1]+D/2)/U),0,NZ),s:k,e:q.e},j=JSON.stringify(b);
      if(j===sent&&!force&&now()-beatAt<118e3)return;if(!others().length&&sent&&!force)return;sent=j;beatAt=now();o.store.homeHere(home,b).catch(()=>{sent=''})},sent?1000:0)}
  let hereDocs=[],greeted=false;
  function crowd(l){hereDocs=l;if(!ready||!L)return;const t=now(),live=l.filter(d=>d.uid!==o.uid&&!o.hidden(d.uid)&&t-(d.t&&d.t.toMillis?d.t.toMillis():t)<27e4&&typeof d.n==='string').slice(0,12),ids=new Set(live.map(d=>d.uid));let fresh=false;
    [...folk.keys()].forEach(id=>{if(id!==o.uid&&!ids.has(id))leaves(id)});
    live.forEach(d=>{const nw=!folk.has(d.uid),p=person(d.uid,d.n.slice(0,24)||'A rider',window.P12Avatar.parse(d.a)?d.a:''),x=clamp(+d.x||0,1,NX-1)*U-W/2,z=clamp(+d.z||0,1,NZ-1)*U-D/2,s=Number.isInteger(d.s)&&d.s>=0&&spot(d.s)?d.s:-1;if(nw){fresh=true;p.e=d.e;if(greeted)go(p,x,z,s);else{p.x=x;p.z=z;p.seat=s}if(greeted&&d.uid!==o.uid)o.toast(p.n+' came in')}
      else{if(d.e!==p.e){p.e=d.e;p.wave=2.4}const e=p.path.length?p.path[p.path.length-1]:[p.x,p.z],k=p.want>=0?p.want:p.seat;if(k!==s||(s<0&&Math.hypot(e[0]-x,e[1]-z)>.3)){if(s>=0){const q=spot(s);go(p,q.x,q.z,s)}else go(p,x,z,-1)}}});
    greeted=true;if(fresh)say(true);who()}
  setInterval_(()=>{if(others().length&&now()-beatAt>12e4&&!document.hidden)say(true);crowd(hereDocs)},15e3);
  function setInterval_(f,ms){const i=setInterval(f,ms);off.push(()=>clearInterval(i))}

  /* ---- loading and saving ---- */
  function hello(){off.push(o.store.watchHome(home,d=>{if(over)return;const fresh=d&&decode(d.d);
      if(mine){if(loaded)return;loaded=true;isOpen=d?d.open!==false:true;L=fresh||decode(o.code)||starter();full=fresh?encode(L):'';begin();if(!fresh){dirty=true;save()}else join();return}
      if(!d||!fresh||(!L&&d.open===false)){if(L){o.toast(o.host.name+' closed the door');end();return}stop(o.host.name+(d?" isn't having visitors right now.":" hasn't moved in yet."));return}
      if(d.open===false){o.toast(o.host.name+' closed the door');end();return}const s=encode(fresh);if(s===full)return;const first=!L;full=s;const w=L&&(L.wall!==fresh.wall||L.floor!==fresh.floor);
      if(L)/* keep what stayed where it was */fresh.items=fresh.items.map(i=>L.items.find(j=>j.i===i.i&&j.x===i.x&&j.z===i.z&&j.r===i.r&&j.c===i.c)||i);L=fresh;if(first){loaded=true;begin();join()}else if(ready){if(w)build();sync();crowd(hereDocs)}},
    e=>{if(over||L)return;const no=e&&e.code==='permission-denied';if(mine){loaded=true;L=decode(o.code)||starter();begin();o.toast(no?'Your apartment opens, but changes can\'t be saved yet.':"Couldn't reach your apartment online. Changes may not be saved.",true);return}stop(no?'You can only visit friends, while their door is open.':"Couldn't reach "+o.host.name+"'s apartment. Check your internet.")}))}
  let joined=false,noted=false;function join(){if(over)return;if(mine&&!noted){noted=true;off.push(o.store.watchNotes(home,l=>{notes=l;bell()},()=>{}))}if(joined||(mine&&!isOpen))return;joined=online=true;say(true);off.push(o.store.watchHere(home,l=>{if(!over)crowd(l)},()=>{}));}
  function stop(t){wait.classList.remove('off');wait.firstChild.innerHTML='<p style="margin:0 0 16px"></p>';wait.firstChild.firstChild.textContent=t;btn(wait.firstChild,'Go to my apartment',()=>swap(null),'go').focus()}
  let saving=false;function save(){if(!mine||!L||!dirty||saving)return;const d=encode(L);dirty=false;saving=true;savedAt=now();o.keep(d);o.store.setHome({d,open:isOpen}).then(()=>{saving=false;full=d;join();if(dirty&&!edit)save()},()=>{saving=false;dirty=true;if(!over&&!tries++)o.toast("Couldn't save your apartment. Check your internet.",true);setTimeout(()=>{if(!over&&!edit)save()},2e4)})}
  setInterval_(()=>{if(edit&&dirty&&now()-savedAt>3e4)save()},5e3);const hide=()=>{if(document.hidden&&dirty)save()};document.addEventListener('visibilitychange',hide);off.push(()=>document.removeEventListener('visibilitychange',hide));
  /* a closed tab can't say goodbye, so entries older than four and a half minutes are not shown */
  const bye=()=>{if(online){online=false;o.store.homeLeft(home).catch(()=>{})}};addEventListener('pagehide',bye);off.push(()=>removeEventListener('pagehide',bye));

  /* ---- decorating ---- */
  const have=t=>t.p?!!(o.shop&&o.shop.has('home.'+t.id)):t.e?(([a,n])=>a>=n)(o.earned(t.e[0],t.e[1])):true;
  const remember=()=>{past.push(encode(L));if(past.length>60)past.shift();dirty=true};
  /* seats are numbered by place, so everybody gets up when the order changes */
  function changed(order){if(order)folk.forEach(p=>{if(p.seat>=0||p.want>=0){p.seat=p.want=-1}});sync();const p=me(),g=wallsAt(),[a,b]=cell(p.x,p.z);if(p.seat<0&&g[b*GX+a]){const w=way(p.x,p.z,p.x,p.z);let n=null,d=9;for(let i=0;i<GX*GZ;i++)if(!g[i]){const[x,z]=mid(i%GX,(i/GX)|0),q=Math.hypot(x-p.x,z-p.z);if(q<d){d=q;n=[x,z]}}if(n){p.path=[];[p.x,p.z]=n}}draw()}
  function pick(i){sel=i;draw()}
  function drop(){if(trial){trial=null;sync()}sel=null}
  function add(k){const t=LI[k];if(!have(t)&&t.e){const[a,n]=o.earned(t.e[0],t.e[1]);o.toast(EARN[t.e[0]](t.e[1])+(t.e[0]==='badge'?'':' to get this')+(t.e[0]==='mins'&&a>0?`. You have ${Math.floor(a/60)}h ${Math.floor(a%60)}m`:''));return}
    drop();if(L.items.length>=MAX){o.toast('Your apartment is full. Take something away first.');return}const i={i:k,x:0,z:0,r:0,c:0};
    /* the free place closest to the middle of what is on screen */
    const c=t.k==='wall'?[[0,NX/2,14],[1,NZ/2-6,14]]:[[0,NX/2+(look.x/U),NZ/2+4+(look.z/U)]];let best=null,bd=1e9;for(const[r,cx,cz]of c)for(const q of t.k==='wall'?[0]:[0,1]){i.r=t.k==='wall'?r:q;const[a,b]=half(i);for(let x=a;x<=NX;x+=2)for(let z=b;z<=NZ;z+=2){i.x=x;i.z=z;const d=Math.hypot(x-cx,z-cz)+r*8+q*3;if(d<bd&&fits(i,L.items)){bd=d;best={...i}}}}
    if(!best){o.toast('There is no room for that. Move or remove something first.');return}o.blip(true);
    if(have(t)){remember();L.items.push(best);sel=best}else{trial=best;sel=best}changed(false)}
  function takeAway(){if(!sel)return;if(sel===trial){drop();draw();return}remember();L.items=L.items.filter(i=>i!==sel);sel=null;o.blip(false);changed(true)}
  function rotate(){const i=sel;if(!i)return;const t=LI[i.i];if(t.k==='wall'){const r={...i,r:1-i.r,x:1-i.r?NZ/2-4:8};for(let k=0;k<NX;k++)for(const s of[1,-1]){const q={...r,x:snap(r.x+k*s,half(r)[0])};if(fits(q,L.items)){if(i!==trial)remember();Object.assign(i,q);changed();return}}o.toast('There is no room on the other wall');return}
    for(let n=1;n<4;n++){const q={...i,r:(i.r+n)%4},[a,b]=half(q);for(const[dx,dz]of[[0,0],[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,-2],[2,-2],[-2,2]]){q.x=clamp(snap(i.x,a)+dx,a,NX-a);q.z=clamp(snap(i.z,b)+dz,b,NZ-b);if(fits(q,L.items.filter(j=>j!==i))){if(i!==trial)remember();Object.assign(i,q);changed();o.blip(true);return}}}o.toast('There is no room to turn it here')}
  function nudge(dx,dz){const i=sel;if(!i)return;const q={...i,x:i.x+dx*2,z:i.z+dz*2*(LI[i.i].k==='wall'?-1:1)};if(LI[i.i].k==='wall'&&i.r)q.x=i.x-dx*2;if(!fits(q,L.items.filter(j=>j!==i)))return;if(i!==trial)remember();Object.assign(i,q);changed()}
  function undo(){if(!past.length)return;drop();const w=L;L=decode(past.pop());dirty=true;if(w.wall!==L.wall||w.floor!==L.floor)build();changed(true)}
  async function buy(){const i=trial,t=LI[i.i],b=tool.querySelector('.go');b.disabled=true;const ok=await o.shop.spend('home.'+t.id,t.p,t.n);if(over)return;if(!ok){b.disabled=false;if(o.shop.balance()>=t.p)o.toast("Couldn't buy that. Check your internet and try again.");return}
    if(trial!==i)return;remember();trial=null;L.items.push(i);sel=i;changed()}
  function decorate(on){if(!mine||!L)return;if(!on){drop();save()}edit=on;root.classList.toggle('ed',on);panel.hidden=!on;tool.hidden=true;sel=null;tab(page);draw();size();if(on)panel.querySelector('[aria-selected=true]').focus({preventScroll:true});else bar.querySelector('button').focus({preventScroll:true})}
  panel.innerHTML='<div class="hm-h"><h2>Decorate</h2><span></span></div><div class="hm-g" role="tablist" aria-label="Kinds of furniture"></div><div class="hm-d" role="tabpanel"></div><div class="hm-f"></div>';panel.setAttribute('aria-label','Decorate');
  const tabs=panel.querySelector('.hm-g'),list=panel.querySelector('.hm-d'),foot=panel.querySelector('.hm-f'),purse=panel.querySelector('.hm-h span'),bUndo=btn(foot,'Undo',undo);btn(foot,'Done',()=>decorate(false),'go');
  PAGES.forEach(([k,n])=>{const b=$('button','',n);b.type='button';b.setAttribute('role','tab');b.dataset.k=k;b.onclick=()=>tab(k);tabs.appendChild(b)});
  tabs.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();e.stopPropagation();const n=(PAGES.findIndex(p=>p[0]===page)+d+PAGES.length)%PAGES.length;tab(PAGES[n][0]);tabs.children[n].focus()};
  function tab(k){page=k;[...tabs.children].forEach(b=>{const on=b.dataset.k===k;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;if(on&&edit)b.scrollIntoView({block:'nearest',inline:'nearest'})});list.scrollTop=0;list.innerHTML='';drawList()}
  function drawList(){if(!edit)return;
    if(page==='room'){list.innerHTML=[['Wallpaper',WALLS,'wall'],['Floor',FLOORS,'floor'],['Light',LIGHTS.map((n,i)=>[n,['#ffe2a8','#c98a4a','#33426a'][i]]),'light']].map(([h,l,f])=>`<h3>${h}</h3><div class="hm-m q" data-f="${f}">${l.map((w,i)=>`<button type="button" data-v="${i}" aria-pressed="${L[f]===i}"><i style="background:${f==='wall'?`linear-gradient(${w[1]} 62%,${w[2]} 62%)`:w[1]}"></i><span>${w[0]}</span></button>`).join('')}</div>`).join('');return}
    const y=list.scrollTop,f=list.contains(document.activeElement)&&document.activeElement.dataset.i,rows=Math.ceil(LI.length/PCOL);
    list.innerHTML='<div class="hm-m">'+LI.map((t,i)=>[t,i]).filter(([t])=>t.g===page).sort((a,b)=>(a[0].p||0)-(b[0].p||0)).map(([t,i])=>{const h=have(t),n=L.items.filter(j=>j.i===i).length,rare=!h&&t.e&&t.e[0]==='badge'&&!/hunt|zero/.test(t.e[1]);
      return`<button type="button" data-i="${i}" aria-pressed="${!!sel&&sel.i===i}"${!h&&t.e?' aria-disabled="true"':''}><i style="background-image:url('${PIC}');background-position:${(i%PCOL)/(PCOL-1)*100}% ${Math.floor(i/PCOL)/(rows-1)*100}%"></i><span>${rare?'A secret':t.n}</span><small${!h&&t.p?' class="y"':''}>${h?(n?n+' in your room':'Yours'):t.p?t.p+' tickets':EARN[t.e[0]](t.e[1])}</small></button>`}).join('')+'</div>';list.scrollTop=y;if(f){const b=list.querySelector(`[data-i="${f}"]`);if(b)b.focus({preventScroll:true})}}
  list.onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=b.closest('[data-f]');if(g){const f=g.dataset.f,v=+b.dataset.v;if(L[f]===v)return;remember();L[f]=v;o.blip(true);if(f==='light')redo();else build();draw();const n=list.querySelector(`[data-f="${f}"] [data-v="${v}"]`);if(n)n.focus({preventScroll:true})}else add(+b.dataset.i)};
  function draw(){bUndo.disabled=!past.length;if(edit){purse.innerHTML=o.shop&&o.shop.ready?`${o.shop.TICKET||''} ${o.shop.balance()} tickets`:'';drawList()}
    tool.hidden=!edit||!sel;if(tool.hidden)return;const t=LI[sel.i],tr=sel===trial;tool.innerHTML='';const n=$('b');n.textContent=t.n;tool.appendChild(n);
    if(t.c&&t.c.length>1){const c=$('div','hm-c');c.setAttribute('role','radiogroup');c.setAttribute('aria-label','Colour');t.c.forEach(([l,h],i)=>{const b=$('button');b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-checked',i===sel.c);b.setAttribute('aria-label',l);b.title=l;b.style.background=h;b.onclick=()=>{if(sel.c===i)return;if(!tr)remember();sel.c=i;changed();const q=tool.querySelectorAll('.hm-c button')[i];if(q)q.focus()};c.appendChild(b)});tool.appendChild(c)}
    btn(tool,t.k==='wall'?'Other wall':'Turn',rotate);btn(tool,tr?'Cancel':'Remove',takeAway);
    if(tr){const s=o.shop&&o.shop.ready,no=!s||o.shop.balance()<t.p;const b=btn(tool,`Buy for ${t.p} tickets`,buy,'go');b.disabled=no;if(no){const e=$('em');e.textContent=s?`You need ${t.p-o.shop.balance()} more`:'Tickets are still loading';tool.appendChild(e)}}}
  if(o.shop&&o.shop.onChange)off.push(o.shop.onChange(()=>{if(!over)draw()}));

  /* ---- windows: visiting, guestbook ---- */
  let notes=[],seen=+o.seen||0,winBack=null;const ms=t=>t&&t.toMillis?t.toMillis():0;
  function popup(h,f){winBack=document.activeElement;win.hidden=false;win.innerHTML='<div role="dialog" aria-modal="true"></div>';const d=win.firstChild;d.innerHTML=h;d.setAttribute('aria-label',d.querySelector('h2').textContent);f&&f(d);const e=$('div','f');btn(e,'Close',shut);d.appendChild(e);const b=d.querySelector('button');b.focus()}
  function shut(){win.hidden=true;win.innerHTML='';if(winBack&&winBack.isConnected)winBack.focus({preventScroll:true})}
  win.onclick=e=>{if(e.target===win)shut()};
  function swap(u){end(()=>o.visit(u))}
  function visits(){const l=o.friends().filter(f=>f.uid!==home).sort((a,b)=>b.here-a.here);popup(`<h2>Visit a friend</h2><p>${l.length?'Drop in and look around. If they are home, you will see each other.':'Add friends from the Friends window first. Then you can visit each other.'}</p><ul>${l.map(f=>`<li>${f.face}<div>${esc(f.name)}<small${f.here?' class="on"':''}>${f.here?'Here now':'Away'}</small></div><button type="button" class="hm-b go" data-u="${esc(f.uid)}" aria-label="Visit ${esc(f.name)}">Visit</button></li>`).join('')}</ul>`,d=>{d.onclick=e=>{const b=e.target.closest('[data-u]');if(b)swap(o.friends().find(f=>f.uid===b.dataset.u))};
      if(!mine)return;const b=$('label','','<input type="checkbox"><span>Friends can visit me</span>'),c=b.firstChild;c.checked=isOpen;c.onchange=()=>{isOpen=c.checked;dirty=true;save();if(!isOpen){bye();[...folk.keys()].forEach(id=>{if(id!==o.uid)leaves(id)})}else if(joined){online=true;sent='';say(true)}else join();who()};d.appendChild(b)})}
  const fresh=()=>notes.filter(n=>ms(n.t)>seen&&!o.hidden(n.uid)).length;
  function bell(){if(!bBook)return;const n=fresh();bBook.innerHTML='Guestbook'+(n?`<span class="c">${n}</span>`:'')}
  function book(){const l=notes.filter(n=>!o.hidden(n.uid)&&NOTES[n.k]).sort((a,b)=>ms(b.t)-ms(a.t)),ago=t=>{const d=Math.floor((now()-t)/864e5);return d<1?'Today':d<2?'Yesterday':d+' days ago'};popup(`<h2>Guestbook</h2><p>${l.length?'What friends wrote when they visited.':'Nobody has written anything yet. Friends can leave a note when they visit you.'}</p><ul>${l.map(n=>`<li>${window.P12Avatar.face(n.uid,'')&&o.face(n.uid)}<div>${esc(NOTES[n.k])}<small>${esc(String(n.n||'A friend').slice(0,24))}, ${ago(ms(n.t)||now()).toLowerCase()}</small></div><button type="button" class="hm-b" data-u="${esc(n.uid)}" aria-label="Remove this note">Remove</button></li>`).join('')}</ul>`,d=>{d.onclick=e=>{const b=e.target.closest('[data-u]');if(b){b.disabled=true;o.store.dropNote(home,b.dataset.u).then(()=>b.closest('li').remove(),()=>{b.disabled=false})}}});
    const m=Math.max(0,...notes.map(n=>ms(n.t)));if(m>seen){seen=m;o.sawNotes(m)}bell()}
  function write(){popup(`<h2>Leave a note</h2><p>It goes in ${esc(o.host.name)}'s guestbook, with your name. A new note replaces your last one.</p><div class="k">${NOTES.map((n,i)=>`<button type="button" class="hm-b" data-n="${i}">${esc(n)}</button>`).join('')}</div>`,d=>{d.onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;d.querySelectorAll('[data-n]').forEach(x=>x.disabled=true);o.store.addNote(home,{k:+b.dataset.n,n:String(o.name||'Rider').slice(0,24)}).then(()=>{if(over)return;shut();o.blip(true);o.toast('Your note is in the guestbook')},()=>{d.querySelectorAll('[data-n]').forEach(x=>x.disabled=false);o.toast("Couldn't leave that note. Try again.")})}})}
  let bBook=null;if(mine){btn(bar,'Decorate',()=>decorate(true),'go');btn(bar,'Visit friends',visits);bBook=btn(bar,'Guestbook',book)}else{btn(bar,'Leave a note',write,'go');btn(bar,'My apartment',()=>swap(null));btn(bar,'Visit friends',visits)}btn(bar,'Wave',wave);who();

  /* ---- looking round and pointing ---- */
  const look=new T.Vector3(0,.8,0),v={a:.72,e:.50,d:14.3,ta:.72,te:.50,td:14.3};let ptr=new Map(),drag=null,pinch=0,aspect=1;
  const ray=new T.Raycaster(),m2=new T.Vector2(),inv=new T.Matrix4(),lr=new T.Ray(),hitP=new T.Vector3();
  const aim=e=>{const b=stage.getBoundingClientRect();m2.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(m2,cam)};
  function under(rugs){let best=null,bd=1e9;meshes.forEach(m=>{const t=LI[m.userData.i];if(t.k==='rug'&&!rugs)return;const g=m.shape.main;if(!g.boundingBox)g.computeBoundingBox();inv.copy(m.matrixWorld).invert();lr.copy(ray.ray).applyMatrix4(inv);const h=lr.intersectBox(g.boundingBox,hitP);if(!h)return;const d=h.applyMatrix4(m.matrixWorld).distanceTo(cam.position)+(t.k==='rug'?.6:0);if(d<bd){bd=d;best=m.userData.it}});return best}
  const plane=(n,d)=>{const p=ray.ray.intersectPlane(new T.Plane(n,d),new T.Vector3());return p};
  const ground=()=>plane(new T.Vector3(0,1,0),0);
  function carry(){const i=drag.it,t=LI[i.i],q={...i};if(t.k==='wall'){const A=plane(new T.Vector3(0,0,1),D/2),B=plane(new T.Vector3(1,0,0),W/2),okA=A&&A.x>-W/2-.2&&A.x<W/2+.5,okB=B&&B.z>-D/2-.2&&B.z<D/2+.5,useA=okA&&(!okB||A.distanceTo(cam.position)<B.distanceTo(cam.position));if(!okA&&!okB)return;q.r=useA?0:1;const[a,b]=half(q),u=useA?A.x+W/2:B.z+D/2,y=useA?A.y:B.y;q.x=clamp(snap(u/U,a),a,(q.r?NZ:NX)-a);q.z=clamp(snap(y/U-drag.dy,b),b,Math.floor(H/U)-b)}
    else{const g=ground();if(!g)return;const[a,b]=half(q);q.x=clamp(snap((g.x+W/2)/U-drag.dx,a),a,NX-a);q.z=clamp(snap((g.z+D/2)/U-drag.dz,b),b,NZ-b)}
    if(q.x===i.x&&q.z===i.z&&q.r===i.r)return;drag.moved=true;Object.assign(i,q);const ok=fits(i,L.items.filter(j=>j!==i)),m=meshes.find(k=>k.userData.it===i);m.userData.bad=!ok;place(m,i);redo()}
  function down(e){cv.focus({preventScroll:true});try{cv.setPointerCapture(e.pointerId)}catch(x){}ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptr.size===2){if(drag&&drag.it)release();const[a,b]=[...ptr.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y);drag=null;return}if(ptr.size>2||!L||!ready)return;
    drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:now()};if(!edit)return;aim(e);const i=under(true);if(!i)return;if(sel!==i){if(trial&&i!==trial)drop();sel=i;draw()}const g=ground();Object.assign(drag,{it:i,was:{...i},code:encode(L),dx:0,dz:0,dy:0});if(LI[i.i].k!=='wall'&&g){drag.dx=(g.x+W/2)/U-i.x;drag.dz=(g.z+D/2)/U-i.z}}
  function moved(e){const p=ptr.get(e.pointerId);if(!p){if(!edit&&L&&ready&&e.pointerType==='mouse'){aim(e);const i=under(false);cv.style.cursor=i&&(LI[i.i].sit||LI[i.i].lamp||LI[i.i].music)?'pointer':'default'}else if(edit)cv.style.cursor='grab';return}
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)v.td=clamp(v.td*pinch/d,4.5,16);pinch=d;return}if(!drag)return;
    if(!drag.far&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<6)return;drag.far=true;if(drag.it){aim(e);carry()}else{v.ta=clamp(v.ta-dx*.005,.04,1.53);v.te=clamp(v.te+dy*.004,.10,1.25)}}
  /* let go of something: back to where it was if it doesn't fit there */
  function release(){const i=drag.it,m=meshes.find(k=>k.userData.it===i);if(!m||!drag.moved)return;m.userData.bad=false;if(fits(i,L.items.filter(j=>j!==i))){if(i!==trial){past.push(drag.code);dirty=true}o.blip(true)}else{Object.assign(i,drag.was);o.toast("It doesn't fit there")}changed()}
  function up(e){const had=ptr.delete(e.pointerId);if(ptr.size<2)pinch=0;if(!had||!drag){return}if(drag.it){release();drag=null;return}const tap=!drag.far;drag=null;if(!tap)return;aim(e);if(edit){drop();draw();return}click()}
  function click(){const g=ground(),i=under(false),t=i&&LI[i.i];if(i){if(t.sit){let b=-1,d=1e9;const n=L.items.indexOf(i),q=plane(new T.Vector3(0,1,0),-(t.sit[0][2]));t.sit.forEach((s,k)=>{const p=spot(n*4+k),e=(q?Math.hypot(p.x-q.x,p.z-q.z):0)+(taken(n*4+k)?50:0);if(e<d){d=e;b=n*4+k}});sitOn(b,true);return}
      if(t.music){tune(i);return}if(t.lamp){offL.has(i)?offL.delete(i):offL.add(i);o.blip(!offL.has(i));redo();return}if(t.k==='wall')return;go(me(),i.x*U-W/2,i.z*U-D/2,-1,true);return}
    if(g&&Math.abs(g.x)<W/2&&Math.abs(g.z)<D/2){go(me(),g.x,g.z,-1,true);spotK=1;mark.position.set(clamp(g.x,-W/2+.25,W/2-.2),.02,clamp(g.z,-D/2+.25,D/2-.2))}}
  const mark=new T.Mesh(bin(new T.RingGeometry(.11,.15,28).rotateX(-PI/2)),bin(new T.MeshBasicMaterial({color:'#ffd27a',transparent:true,depthWrite:false,toneMapped:false})));mark.renderOrder=2;mark.visible=false;sc.add(mark);let spotK=0;
  stage.addEventListener('wheel',e=>{e.preventDefault();v.td=clamp(v.td*Math.exp(e.deltaY*.0011),4.5,16)},{passive:false});
  /* the record player: slow chords, made here */
  let tuneT=0,chord=0;const CH=[[261.6,329.6,392,493.9],[220,261.6,329.6,392],[174.6,220,261.6,329.6],[196,246.9,293.7,349.2]];
  function tune(i){playing=playing===i?null:i;o.blip(!!playing);clearInterval(tuneT);if(!playing)return;const bar_=()=>{const a=o.audio();if(!a||document.hidden)return;const t=a.currentTime+.05,c=CH[chord++%4],n=(f,s,d,g,y)=>{const q=a.createOscillator(),k=a.createGain();q.type=y;q.frequency.value=f;k.gain.setValueAtTime(0,t+s);k.gain.linearRampToValueAtTime(g,t+s+.04);k.gain.exponentialRampToValueAtTime(.0001,t+s+d);q.connect(k).connect(a.destination);q.start(t+s);q.stop(t+s+d+.05)};c.forEach((f,j)=>n(f,j*.03,2.7,.016,'triangle'));n(c[0]/2,0,1.2,.035,'sine');n(c[0]/2,1.6,.9,.028,'sine');[0,1,2,3].forEach(()=>{if(Math.random()<.55)n(c[Math.floor(Math.random()*4)]*2,Math.floor(Math.random()*6)*.4+.4,.8,.012,'sine')})};bar_();tuneT=setInterval(bar_,2800)}

  /* ---- drawing ---- */
  let pr=1,slow=0,frames=0,sum=0,raf=0,last=0,shadeT=0;const cap=Math.min(devicePixelRatio||1,o.high?1.5:1);pr=cap;
  function dress(){R.setPixelRatio(pr);R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.setClearColor(0,0);R.autoClear=false;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;
    const room=new T.Scene();room.background=C('#4a4450');[['#ffe6c0',5,5,.1,4,0,4.4,0],['#7f9cff',2.2,5,2.4,.1,0,1.8,-5],['#ffcf94',2,.1,2.5,4,-4.5,1.6,0],['#5a4a58',1,.1,3,5,5,1.5,0]].forEach(([c,k,w,h,d,x,y,z])=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:C(c).multiplyScalar(k)}));m.position.set(x,y,z);room.add(m)});
    const pm=new T.PMREMGenerator(R);if(env)env.dispose();env=pm.fromScene(room,.04).texture;pm.dispose();room.traverse(e=>{if(e.isMesh){e.geometry.dispose();e.material.dispose()}});sc.environment=env;size()}
  function size(){const w=stage.clientWidth||1,h=stage.clientHeight||1;aspect=w/h;cam.aspect=aspect;cam.updateProjectionMatrix();if(R)R.setSize(w,h,false)}
  const ro=new ResizeObserver(size);ro.observe(stage);off.push(()=>ro.disconnect());
  const lp=new T.Vector3();
  function frame(dt,t){
    const k=reduce?1:1-Math.exp(-dt*8),p=me();v.a=lerp(v.a,v.ta,k);v.e=lerp(v.e,v.te,k);v.d=lerp(v.d,v.td,k);const near=clamp((12-v.d)/6,0,1),far=v.d*(aspect<1.25?1.25/Math.max(.45,aspect):1)*(aspect<1.25&&v.d<12?.75:1);
    lp.set(edit||!p?0:p.x*near,lerp(.85,.95,near),edit||!p?0:p.z*near);if(edit&&sel&&near)lp.set(LI[sel.i].k==='wall'?0:(sel.x*U-W/2)*near,.95,LI[sel.i].k==='wall'?0:(sel.z*U-D/2)*near);look.lerp(lp,reduce?1:1-Math.exp(-dt*4));
    cam.position.set(look.x+Math.sin(v.a)*Math.cos(v.e)*far,look.y+Math.sin(v.e)*far,look.z+Math.cos(v.a)*Math.cos(v.e)*far);cam.lookAt(look);
    folk.forEach(q=>move(q,dt,t));meshes.forEach(m=>{const i=LI[m.userData.i];if(i.tick&&!(reduce&&!i.music))i.tick(m,t,playing===m.userData.it);if(m.userData.pet)m.userData.pet.pose(dt,t,0,0,0,p&&Math.hypot(p.x-m.position.x,p.z-m.position.z)<2.2?hitP.set(p.x,1.4,p.z):null)});
    FN.screens(reduce?0:t,used);if(rainT&&!reduce)rainT.offset.y=(t*.09)%1;if(train){const c=(t%34)-4;train.position.x=reduce?-30:-17+c*4.2;train.visible=!reduce&&c>0&&c<9}
    if(edit&&sel){const q=LI[sel.i],[a,b]=half(sel);ring.visible=true;ring.scale.set(a*2*U+.08,b*2*U+.08,1);if(q.k==='wall'){ring.position.set(sel.r?-W/2+.012:sel.x*U-W/2,sel.z*U,sel.r?sel.x*U-D/2:-D/2+.012);ring.rotation.set(0,sel.r?PI/2:0,0)}else{ring.position.set(sel.x*U-W/2,.022,sel.z*U-D/2);ring.rotation.set(-PI/2,0,0)}}else ring.visible=false;
    spotK=Math.max(0,spotK-dt*1.4);mark.visible=spotK>0;mark.material.opacity=spotK*.8;mark.scale.setScalar(1.5-spotK*.5);
    R.clear();cam.updateMatrixWorld();R.render(out,cam);R.clearDepth();R.render(sc,cam);
    const w=stage.clientWidth,h=stage.clientHeight;folk.forEach(q=>{if(q.id===o.uid)return;hitP.set(q.x,(q.sit>.5?1.35:1.85)+(q.sit>.5?(q.h||.485)-.485:0),q.z).project(cam);q.el.style.transform=`translate(-50%,-100%) translate(${((hitP.x+1)/2*w).toFixed(1)}px,${((1-hitP.y)/2*h).toFixed(1)}px)`})}
  /* sharpness goes down a step when frames take too long, and stays there */
  function loop(n){raf=requestAnimationFrame(loop);const dt=Math.min(.05,(n-last)/1000);const real=n-last;last=n;if(!R||!ready)return;frame(dt,n/1000);if(real<250){sum+=real;frames++}if(frames>=50){const a=sum/frames;frames=sum=0;if(a>21&&pr>.62&&!document.hidden){if(++slow>1){slow=0;pr=Math.max(.6,pr*.84);R.setPixelRatio(pr);size()}}else slow=0}}
  const gfx=window.P12GL({canvas:cv,opts:{antialias:true,alpha:true,stencil:true,powerPreference:'high-performance'},down(){R=null},up(r,c){R=r;cv=c;c.onpointerdown=down;c.onpointermove=moved;c.onpointerup=up;c.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);if(drag&&drag.it){drag.moved&&Object.assign(drag.it,drag.was);changed()}drag=null});dress()}});
  if(!gfx){off.splice(0).forEach(f=>f());return false}
  api.running=true;document.body.appendChild(root);size();
  X=window.P12Real(T,{low:!o.high,hw:2,ch:2.5,hl:8,step:18,win:[[1,.8]],winY:[1.5,.5]});uTile.value=X.u.uTile.value;
  const std=(h,r,m,x)=>{const e=new T.MeshStandardMaterial({color:C(h),roughness:r==null?.7:r,metalness:m||0,envMapIntensity:.6,...x});e.onBeforeCompile=s=>{s.uniforms.uTiles=X.u.uTiles;s.uniforms.uTile=X.u.uTile};e.customProgramCacheKey=()=>'p12av';return e},none=()=>new T.Object3D();PPL=window.P12Passengers(T,{std,shade:none});
  const tiles=X.tiles().catch(()=>{}).then(()=>{uTiles.value=X.u.uTiles.value});
  function begin(){tiles.then(()=>{if(over)return;build();sync();const p=person(o.uid,o.name,o.look);greeted=false;if(reduce){p.x=-2.8;p.yaw=.8}else{p.x=-3.6;p.path=way(p.x,p.z,-1,1.6).path}
      /* glass is drawn once now, so that the first aquarium doesn't stop the picture while its shader is made */
      const w=new T.Mesh(new T.PlaneGeometry(.01,.01),glass);w.position.set(0,.9,0);sc.add(w);size();if(R){R.compile(sc,cam);cam.position.set(6,6,8);cam.lookAt(0,1,0);frame(0,0)}sc.remove(w);w.geometry.dispose();ready=true;last=performance.now();crowd(hereDocs);say(true);wait.classList.add('off');setTimeout(()=>{if(!over)wait.hidden=true},reduce?0:450);if(o.decorate&&mine)decorate(true);else root.focus({preventScroll:true})})}
  raf=requestAnimationFrame(n=>{last=n;loop(n)});

  /* ---- keys and leaving ---- */
  function leave(){if(!win.hidden){shut();return}if(edit){decorate(false);return}end()}
  root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();if(edit&&sel){drop();draw()}else leave();return}
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],on=e.target===cv||e.target===root||tool.contains(e.target)&&!e.target.closest('.hm-c');
    if(on&&win.hidden&&L&&ready){if(d){e.preventDefault();if(edit)nudge(...d);else{const p=me(),c=Math.cos(v.a),s=Math.sin(v.a);go(p,clamp(p.x+(d[0]*c+d[1]*s)*.6,-W/2+.25,W/2-.2),clamp(p.z+(-d[0]*s+d[1]*c)*.6,-D/2+.25,D/2-.2),-1,true)}return}if(edit&&sel&&(e.key==='r'||e.key==='R')){rotate();return}if(edit&&sel&&(e.key==='Delete'||e.key==='Backspace')){takeAway();return}}
    if(edit&&(e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();undo();return}
    if(e.key!=='Tab')return;const f=[...(win.hidden?root:win).querySelectorAll('button,input,canvas')].filter(b=>!b.disabled&&b.tabIndex>=0&&(b.offsetParent||b===cv)&&(win.hidden||win.contains(b))),i=f.indexOf(document.activeElement);if(f.length&&(i<0||(e.shiftKey?i===0:i===f.length-1))){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}});
  function end(then){if(over)return;if(trial)trial=null;save();bye();over=true;api.running=false;api.test=null;clearInterval(tuneT);clearTimeout(sayT);cancelAnimationFrame(raf);off.splice(0).forEach(f=>{try{f()}catch(e){}});root.classList.remove('in');o.onClose();if(!then&&back&&back.isConnected&&back.focus)back.focus({preventScroll:true});
    setTimeout(()=>{root.remove();folk.forEach(gone);FN.free();if(shell)shell.geometry.dispose();own.forEach(x=>x.dispose&&x.dispose());blobs.dispose();if(env)env.dispose();key.shadow.map&&key.shadow.map.dispose();X.dispose();gfx.stop();if(then)then()},reduce||then?0:300)}
  hello();root.focus({preventScroll:true});requestAnimationFrame(()=>root.classList.add('in'));
  api.test={get ready(){return ready},get L(){return L},set(s){L=decode(s);build();sync()},add,buy,pick,decorate,rotate,takeAway,sitOn,go:(x,z)=>go(me(),x,z,-1,true),folk,v,frame,get R(){return R},get past(){return past},get sel(){return sel},get trial(){return trial},sc,cam,FN,size,redo,meshes:()=>meshes,end,stopLoop(){cancelAnimationFrame(raf)}};return true}
})();
