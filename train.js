/* Platform 12: the study train, a shared 3D space riders walk around in first person while they study.
   Its own canvas, scene and styles. How things look comes from real.js (carriages, light, glass, city) and passengers.js (riders).
   index.html loads this file the first time someone boards and calls
   P12Train.open(ctx). ctx = {reduce, high, name, uid, app, url, note(now) -> ms the device was closed, away() -> {gone, most} while the rider still has to say whether they studied then, awayIs(yes) -> ms that count, rest(), off(), hm(mins), play(f,delay,dur,vol,type), rumble(v), onClose()}

   While someone rides, note() is called every second and off() once at the end: index.html turns that into study hours.
   On a break note() is not called. rest() is called once when the break starts, so the time until the next note() doesn't count.

   Live part: Firebase Realtime Database (lib/firebase/rtdb.js), because it is not billed per update the way Firestore is.
   train/{number}/{uid} = {n: name, t: time boarded, s: which window this is, p: "x,z,heading,pose" (heading also carries emotes, see emotes.js, and x a break, see BREAKS), a: avatar, c: {m: text, t: time sent}}.
   c is the rider's latest chat message. Each one replaces the one before, so no chat history is kept anywhere. Nothing else is shared.
   The database deletes a rider's entry by itself when their connection drops. Rules: database.rules.json.
   Trains 1 to 40 are study trains. Trains 51 to 90 are The Last Train: ride-live.js borrows the live part, the riders and the chat from here (api.kit).
   A private carriage has its invite code instead of a number (carriage.js, ctx.carriage). */
(function(){
const T=window.THREE;
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k;
const turn=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
const PI=Math.PI;

/* ================= STYLES ================= */
const css=`
.st{position:fixed;inset:0;z-index:14;background:#0b0d10;overflow:hidden;opacity:0;transition:opacity .5s;user-select:none;-webkit-user-select:none;color:var(--ink);outline:none}
.st.in{opacity:1}
.st canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:pointer}
.st-tags{position:absolute;inset:0;overflow:hidden;pointer-events:none;isolation:isolate}
.st-tag{position:absolute;left:0;top:0;width:max-content;min-width:112px;max-width:230px;padding:7px 11px 8px;border-radius:8px;background:rgba(10,12,16,.86);will-change:transform;transform-origin:50% 100%}
.st-tag b{display:block;font:600 15px/1.25 var(--F);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.st-tag span{display:block;font:500 13px/1.3 var(--N);color:#ffcf6e;white-space:nowrap}
.st-tag span.rest{color:#9fd8ff}
.st-pz{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;margin-top:11px;padding:0 10px}
.st-pz kbd{font:600 13px/1 var(--F);padding:3px 7px;border-radius:5px;background:rgba(0,0,0,.2)}
.st-me.rest .t span{color:#9fd8ff}.st-me.rest p.s::before{background:#9fd8ff}.st-me.rest .st-m u{background:#9fd8ff}
.st-w{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 14px}
.st-w button{white-space:normal;padding:6px 8px;line-height:1.2;min-height:50px}
.st-w button[aria-pressed=true]{background:#9fd8ff;border-color:#9fd8ff;color:#0b0d10}
.st-card p.st-bt{font:500 44px/1.1 var(--N);color:#9fd8ff;margin:0 0 12px}.st-bt small{font:500 15px/1 var(--F);color:#d5d7da;margin-left:12px}
.st-m{display:block;height:5px;border-radius:3px;background:rgba(255,255,255,.2);margin-top:5px;overflow:hidden}
.st-m u{display:block;height:100%;width:100%;background:var(--am);transform-origin:0 50%;transform:scaleX(0)}
.st-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:calc(env(safe-area-inset-top,0px) + 16px) max(20px,env(safe-area-inset-right,0px)) 0 max(20px,env(safe-area-inset-left,0px));pointer-events:none}
.st-top>*{pointer-events:auto}
.st-me{width:250px;padding:12px 14px;border-radius:10px;background:rgba(10,12,16,.84)}
.st-me .t{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font:500 26px/1.15 var(--N)}
.st-me .t small{font:500 13px/1 var(--F);color:#c4c7cc}
.st-me .s{margin:10px 0 0;font-size:13px;line-height:1.4;color:#d5d7da}
.st-me .s::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px;background:#8b9098}
.st-me .s.on::before{background:#5fdc93}
.st-me ul{list-style:none;margin:8px 0 0;padding:0;max-height:26vh;overflow:auto;font-size:13px}
.st-me li{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid rgba(255,255,255,.1)}
.st-me li b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.st-me li span{color:#c4c7cc;white-space:nowrap}
.st-b{font:600 15px/1 var(--F);min-height:44px;padding:0 18px;border-radius:8px;border:1px solid rgba(255,255,255,.24);background:rgba(10,12,16,.84);color:var(--ink);cursor:pointer;white-space:nowrap}
.st-r{display:flex;align-items:flex-start;gap:8px}@media(max-width:640px){.st-r{flex-direction:column;align-items:flex-end}}
.st-b:hover{background:rgba(40,46,55,.95)}
.st-b.go{background:var(--am);border-color:var(--am);color:#0b0d10}.st-b.go:hover{filter:brightness(1.1)}
.st-hint{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);padding:11px 18px;border-radius:8px;background:rgba(10,12,16,.84);font-size:15px;line-height:1.4;text-align:center;pointer-events:none;transition:opacity .3s}
.st-tip{position:absolute;left:50%;top:calc(16px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(380px,calc(100vw - 32px));box-sizing:border-box;display:flex;gap:14px;align-items:center;padding:14px 14px 14px 18px;border-radius:10px;background:rgba(10,12,16,.94);border:1px solid rgba(255,207,110,.5);opacity:0;visibility:hidden;transition:opacity .4s,visibility .4s}
.st-tip.on{opacity:1;visibility:visible}
.st-tip div{flex:1;min-width:0}.st-tip b{display:block;font:600 16px/1.3 var(--F);color:#ffcf6e}.st-tip p{margin:4px 0 0;font-size:14px;line-height:1.45;color:#e4e6e8}
@media(max-width:900px){.st-tip{top:auto;bottom:calc(152px + env(safe-area-inset-bottom,0px))}}
@media(max-width:900px) and (max-height:480px){.st-tip{top:58%;bottom:auto;transform:translate(-50%,-50%)}}
.st-dot{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:rgba(255,255,255,.75);pointer-events:none}
.st-card{position:absolute;inset:0;overflow:auto;display:grid;padding:20px 16px;background:rgba(5,7,10,.6);cursor:default}
.st-card>div{margin:auto;width:min(500px,100%);background:#14171c;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:26px 28px}
.st-card h2{margin:0 0 10px;font-size:26px;font-weight:600;line-height:1.2;text-wrap:balance}
.st-card p{margin:0 0 14px;font-size:15px;line-height:1.5;color:#d5d7da}
.st-card dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:8px 14px;margin:0 0 16px;font-size:15px;align-items:baseline}
.st-card dt{font:500 14px/1.2 var(--N);color:#ffcf6e}.st-card dd{margin:0}
.st-row{display:flex;gap:10px;flex-wrap:wrap}
.st-b[hidden]{display:none}
.st-touch{display:none}
.st :focus-visible{outline:2px solid #8fd3ff;outline-offset:2px}
.st-stick{position:absolute;width:110px;height:110px;margin:-55px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(10,12,16,.3);pointer-events:none}.st-stick i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.6)}
@media(pointer:coarse){.st-touch{display:block;position:absolute;right:max(20px,env(safe-area-inset-right,0px));bottom:calc(84px + env(safe-area-inset-bottom,0px));min-width:84px;min-height:56px}}
@media(max-width:640px){.st-me{width:200px;padding:10px 12px}.st-me .t{font-size:21px}.st-me ul{max-height:15vh}.st-card>div{padding:20px 18px}.st-tag{min-width:92px;padding:5px 9px 7px}.st-tag b{font-size:13px}}
/* chat, on both trains. It sits above the line of text at the bottom, and at the top on touch screens, where the keyboard needs the room */
.ch{position:absolute;left:max(20px,env(safe-area-inset-left,0px));bottom:calc(84px + env(safe-area-inset-bottom,0px));width:min(320px,calc(100vw - 32px));display:flex;flex-direction:column;gap:8px;pointer-events:none;font:14px/1.4 var(--F);color:var(--ink)}
.ch.open{padding:12px;border-radius:10px;background:rgba(10,12,16,.92);pointer-events:auto}
.ch ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;overflow:hidden;max-height:min(24vh,190px);justify-content:flex-end}
.ch.open ol{display:block;overflow:auto;max-height:min(30vh,240px);user-select:text;-webkit-user-select:text}
.ch li{flex:none;width:fit-content;max-width:100%;padding:5px 10px;border-radius:8px;background:rgba(10,12,16,.84);overflow-wrap:anywhere}
.ch.open li{background:none;padding:4px 0}
.ch:not(.open) li.old{display:none}
.ch li>b,.ch li>button{font:600 14px/1.4 var(--F);color:#ffcf6e;margin-right:7px}
.ch li>button{background:none;border:0;padding:0;cursor:pointer;text-align:left}.ch li>button:hover{text-decoration:underline}
.ch li.me>b{color:#8fd3ff}
.ch-x{display:flex;gap:8px;margin:5px 0 3px}
.ch-p{margin:0;font-size:13px;color:#c4c7cc}
.ch form,.ch-f{display:flex;gap:8px}
.ch input{flex:1;min-width:0;font:16px/1 var(--F);height:44px;padding:0 12px;border-radius:8px;border:1px solid rgba(255,255,255,.3);background:#0b0d10;color:var(--ink);user-select:text;-webkit-user-select:text}
.ch-b{font:600 14px/1 var(--F);min-height:44px;padding:0 14px;border-radius:8px;border:1px solid rgba(255,255,255,.24);background:rgba(10,12,16,.84);color:var(--ink);cursor:pointer;white-space:nowrap;pointer-events:auto}
.ch-b:hover{background:rgba(40,46,55,.95)}
.ch-b.sm{min-height:32px;padding:0 10px;font-size:13px}
.ch-b.go{background:var(--am);border-color:var(--am);color:#0b0d10}
.ch-b kbd{font:600 13px/1 var(--F);margin-left:8px;padding:3px 7px;border-radius:5px;background:var(--am);color:#0b0d10}
.ch>.ch-b{align-self:flex-start}
.ch-say{margin:0 0 6px;padding:0 0 6px;border-bottom:1px solid rgba(255,255,255,.2);font:500 15px/1.35 var(--F);color:#fff;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden}
@media(pointer:coarse){.ch.open{background:rgba(10,12,16,.97);left:12px;right:12px;width:auto;top:calc(12px + env(safe-area-inset-top,0px));bottom:auto;z-index:2}.ch.open ol{max-height:22vh}.ch-b.sm{min-height:44px}}
@media(max-height:480px){.ch:not(.open) ol{max-height:64px}}
`;

const style=()=>{if(!document.getElementById('stCss')){const s=$('style');s.id='stCss';s.textContent=css;document.head.appendChild(s)}};

/* ================= 3D HELPERS ================= */
const C=h=>new T.Color(h).convertSRGBToLinear();
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=(c,rx,ry)=>{const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return window.P12GL.keep(t)};
const JF='"IBM Plex Sans JP","Noto Sans JP",sans-serif',EF='"IBM Plex Sans",sans-serif';

/* ================= THE TRAIN: LAYOUT ================= */
/* Three carriages in a row along z, the same sizes as the script that makes real/booth.bin and real/lounge.bin. HW = half the inside width, HL = half a carriage's length, STEP = one carriage to the next. */
const HW=2.5,HL=10.5,STEP=22,CH=2.9,GW=.80,DOOR=9.2,CARS=[-STEP,0,STEP],BAYS=[-7,-5,-3,-1,1,3,5,7],STOOLS=[-7.2,-6,-4.8,-3.6,-2.4,-1.2,0,1.2,2.4,3.6,4.8,6,7.2];
const NAMES=[['Quiet booths','静かな席'],['Window desks','窓側の席'],['Night booths','夜の席']];
const SEATS=[],BLOCK=[];/* seats: {x,z,yaw,out: x to stand up at}. BLOCK: boxes you can't walk through */
CARS.forEach((cz,c)=>[-1,1].forEach(s=>{
  const box=(xa,xb,za,zb)=>BLOCK.push(s>0?[xa,xb,cz+za,cz+zb]:[-xb,-xa,cz+za,cz+zb]);
  if(c!==1)BAYS.forEach(b=>{box(1.13,HW,b-1,b+1);[-1,1].forEach(k=>SEATS.push({x:s*1.72,z:cz+b+k*.70,yaw:k>0?0:PI,out:s*.80}))});
  else{box(1.87,HW,-7.95,7.95);STOOLS.forEach(z=>{box(1.34,1.80,z-.2,z+.2);SEATS.push({x:s*1.56,z:cz+z,yaw:-s*PI/2,out:s*1.05})})}}));
/* the plush unicorn by the doors of every carriage (unicorn.js): where it stands, which way it looks (as a rider's yaw), where on its back
   they sit, how much higher that is than a seat, and the box it takes up. on: its files are here. Without them the place is simply empty */
const TOY={on:false,x:-1.78,z:9.16,yaw:-.10,back:.30,lift:.40,box:[-HW,-1.24,8.05,HL]};
CARS.forEach((cz,i)=>{SEATS.push({x:TOY.x+Math.sin(TOY.yaw)*TOY.back,z:cz+TOY.z+Math.cos(TOY.yaw)*TOY.back,yaw:TOY.yaw,out:-.92,lift:TOY.lift,toy:i});const b=[TOY.box[0],TOY.box[1],cz+TOY.box[2],cz+TOY.box[3]];b.toy=true;BLOCK.push(b)});
const RAD=.2,END=STEP+HL-.3;
function free(x,z){const lz=Math.abs(z-CARS.reduce((a,c)=>Math.abs(c-z)<Math.abs(a-z)?c:a));
  if(Math.abs(z)>END||Math.abs(x)>HW-RAD-.03)return false;if(lz>HL-RAD-.05&&Math.abs(x)>GW-RAD)return false;
  return!BLOCK.some(b=>(!b.toy||TOY.on)&&x>b[0]-RAD&&x<b[1]+RAD&&z>b[2]-RAD&&z<b[3]+RAD)}

/* ================= THE TRAIN: LOOKS ================= */
/* paint and materials of real/booth.bin and real/lounge.bin: [colour, roughness, metal, tile, repeats a metre, relief]. b1 to b4 are bags and books */
const PAINT=(runner,curtain)=>({plank:['#94694a',.27,0,4,.55,.30],runner:[runner,.96,0,6,2.2,.45],wall:['#ddd2bb',.55,0,0,1.6,.06],low:['#8d623f',.42,0,3,1.1,.18],wood:['#80532f',.34,0,3,1.2,.18],table:['#9a6540',.17,0,3,1.2,.10],dark:['#2b2623',.7,0,0,3,.10],door:['#8d623f',.42,0,3,1.1,.18],brass:['#eebc62',.27,.62,5,2,.05],metal:['#c6c9cc',.28,1,5,2.2,.10],rubber:['#1b1d20',.65,0,0,4,.1],yellow:['#d9a514',.55,0,1,2,.15],
  curtain:[curtain,.95,0,2,5,.40],seat:['#808080',.55,0,0,3,.25],paper:['#efe9db',.8,0,0,2,.03],mug:['#f0ece2',.18,0,0,1,.01],coffee:['#2a1509',.08],pot:['#d8cfc0',.6,0,0,2,.08],soil:['#2a1d14',.95],leaf:['#3f7a45',.45,0,0,3,.10],b1:['#a5412b',.6,0,2,6,.25],b2:['#2f5d8a',.6,0,2,6,.25],b3:['#4d6b45',.6,0,2,6,.25],b4:['#c9a24a',.6,0,2,6,.25],light:['#ffffff',.5],shade:['#ffffff',.5]});
const BRIGHT={booth:5.38,lounge:4.6};/* what white in real/<name>_lm.webp stands for. Printed by the script that makes them */

/* ================= RIDERS ================= */
/* Everyone looks the way they chose in the avatar editor. avatar.js turns their code into a look, and gives riders without one a look from their account id.
   PPL: passengers.js. desk: they sit at a table and write, otherwise their hands rest in their lap */
/* The look from the account id alone. Also what a rider gets when the avatar files are missing: a page that was open during an update can hold a mix of old and new files, and must still show everybody. */
const TOPS=['#e2483d','#2f7fd6','#2f9d6a','#f0a429','#8a5bd6','#e0669b','#2aa5b5','#d8d9dc','#4a5568','#c2703d'],LEGS=['#26365c','#37404d','#4a3b2f','#23262c','#5b6675'],SKIN=['#c68a62','#a96f4b','#d9a17c','#8d5a3b','#edc3a0','#6f4630'],HAIR=['#17110f','#2b1c15','#4a2f20','#1d1a22','#6b4a33'],
  STYLE=['short','bob','bun','pony','short'],CLOTH=['hoodie','plain','stripes','shirt','sweater','hoodie','cardigan'],EYES=['#4a2c1a','#2c1b12','#5a6b3a','#3d5f7a'];
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const plain=id=>{const h=hash(id),at=(a,k)=>a[Math.floor(h/k)%a.length],k=Math.floor(h/2011)%5;return{h:.98+(h%9)*.01,skin:at(SKIN,67),hair:at(HAIR,401),style:STYLE[k],hat:k===4,phones:k!==4&&Math.floor(h/10007)%3===0,top:at(TOPS,1),leg:at(LEGS,11),shoe:'#e9e7e1',cloth:at(CLOTH,97),eye:at(EYES,31),pose:'lap'}};
function build(id,PPL,code){if(PPL.wears&&window.P12Avatar&&window.P12Wardrobe)try{const A=window.P12Avatar.look(id,code);return[A,PPL.person(null,A,true)]}catch(e){}
  const A=plain(id);return[A,PPL.person(null,A,true)]}
function rider(id,PPL,desk,code){const[A,P]=build(id,PPL,code),root=P.root,L=P.look,st={sit:0,yaw:0,jump:1};
  /* bodyYaw: way the body points. headYaw: way the rider looks. Both in the camera's convention, so the model turns half a circle. */
  function pose(dt,t,o){st.sit+=((o.sit?1:0)-st.sit)*Math.min(1,dt*9);st.yaw+=turn(st.yaw,o.bodyYaw)*Math.min(1,dt*12);root.rotation.y=st.yaw+PI;if(st.jump<1)st.jump=Math.min(1,st.jump+dt/JUMP);
    L.yaw=clamp(turn(st.yaw,o.headYaw),-1.2,1.2);L.up=4*JH*st.jump*(1-st.jump);L.desk=desk&&!o.lift?1:0;if(o.sit){L.lift=o.lift||0;L.ride=o.lift?1:0}P.pose(dt,t,st.sit,o.speed>.06?clamp(o.speed/1.5,.35,1.5):0,0,null)}
  return{root,pose,st,bones:P.bones,H:P.H,tall:A.tall,detail:n=>P.detail(n),top:()=>root.position.y+L.up+P.headY(st.sit)+(.17+(A.tall||0))*P.H,dispose(){root.traverse(e=>{if(!e.isMesh||e.userData.keep)return;e.geometry.dispose();if(e.material.isMeshStandardMaterial&&e.material.map)e.material.map.dispose()})}}}/* the picture on their clothes is their own */
const JUMP=.55,JH=.42;

/* ================= LIVE RIDERS ================= */
const FULL=16;/* riders per train; the next person starts a new train */
let latest=null;/* the newest live connection: an older one that is still saying goodbye must not cut it off */
const BEAT=200;/* ms between position updates while moving. Nothing is sent while someone sits still. */
function live(ctx,on,o){
  const{from,to,full}=o||{from:1,to:40,full:FULL};
  const F=window.FBRT,db=F.open(ctx.app,ctx.url),sid=Math.random().toString(36).slice(2,10),subs=[],S={live:false,offset:0,joined:0,sent:'',at:0,over:false};
  let room=0,mine=null,last='';
  let look=ctx.look||'';/* their avatar (avatar.js) */
  const val=(first)=>({n:ctx.name,t:first||!S.joined?F.serverTimestamp():S.joined,s:sid,p:last,...(look?{a:look}:{})});
  async function board(){/* the private carriage (ctx.room, carriage.js), or the first train with a free place */
    if(!room&&ctx.room){const sn=await F.get(F.ref(db,'train/'+ctx.room));if(S.over)return;let n=0;sn.forEach(c=>{if(c.key!==ctx.uid)n++});if(n>=full){on.state('full');return}room=ctx.room}
    if(!room)for(let r=from;r<=to;r++){const sn=await F.get(F.ref(db,'train/'+r));if(S.over)return;let n=0;sn.forEach(c=>{if(c.key!==ctx.uid)n++});if(n<full||r===to){room=r;break}}
    mine=F.ref(db,'train/'+room+'/'+ctx.uid);await F.onDisconnect(mine).remove();if(S.over)return;
    /* after a dropped connection the original boarding time is kept, unless the ride is too old for the rules */
    const put=async()=>{try{await F.set(mine,val())}catch(e){if(!S.joined)throw e;await F.set(mine,val(true))}};
    /* a database whose rules don't know avatars yet refuses the whole entry: then board without one */
    try{await put()}catch(e){if(!look||why(e)!=='off')throw e;look='';await put()}
    if(S.over){F.remove(mine).catch(()=>{});return}
    const back=!!subs.room;if(!back){subs.room=1;const q=F.ref(db,'train/'+room);
      S.got=sn=>{const v=sn.val();if(!v||S.over)return;if(sn.key===ctx.uid){if(v.s!==sid){stop(true);on.moved();return}if(typeof v.t==='number')S.joined=v.t;return}on.rider(sn.key,v)};
      const err=e=>{S.live=false;on.state(why(e))};
      subs.push(F.onChildAdded(q,S.got,err),F.onChildChanged(q,S.got,err),F.onChildRemoved(q,sn=>{if(S.over)return;if(sn.key===ctx.uid){if(S.live)F.set(mine,val()).catch(()=>{});return}on.gone(sn.key)},err))}
    S.live=true;on.state('live');
    /* after a dropped connection the database only reports riders who changed meanwhile, so ask for everybody once */
    if(back)F.get(F.ref(db,'train/'+room)).then(sn=>{if(S.live)sn.forEach(c=>{S.got(c)})}).catch(()=>{})}
  const why=e=>/permission/i.test((e&&(e.code||e.message))||'')?'off':'lost';
  subs.push(F.onValue(F.ref(db,'.info/serverTimeOffset'),s=>{S.offset=s.val()||0}));
  subs.push(F.onValue(F.ref(db,'.info/connected'),s=>{if(S.over)return;if(s.val())board().catch(e=>{if(!S.over)on.state(why(e))});else if(S.live){S.live=false;on.state('lost')}}));
  latest=S;F.goOnline(db);
  function stop(taken){if(S.over)return;S.over=true;subs.forEach(f=>f());const off=()=>{if(latest===S)F.goOffline(db)};
    if(mine){if(taken)F.onDisconnect(mine).cancel().catch(()=>{}).then(off);else F.remove(mine).catch(()=>{}).then(off)}else off()}
  return{S,stop,now:()=>Date.now()+S.offset,
    send(p,crowd){last=p;const n=performance.now();if(!S.live||p===S.sent||n-S.at<(crowd>8?BEAT*1.6:BEAT)-10)return;S.sent=p;S.at=n;F.set(F.ref(db,'train/'+room+'/'+ctx.uid+'/p'),p).catch(()=>{})},
    first(p){last=p},db,get room(){return room},
    /* a break or closed time moves the boarding time on, and closed time the rider studied moves it back again */
    skip(ms){if(!S.joined)return;S.joined=Math.min(Date.now()+S.offset,S.joined+ms);if(S.live)F.set(F.ref(db,'train/'+room+'/'+ctx.uid+'/t'),S.joined).catch(()=>{})},
    /* resolves once the database has taken the message, which every other rider then gets */
    say(m){return S.live?F.set(F.ref(db,'train/'+room+'/'+ctx.uid+'/c'),{m,t:F.serverTimestamp()}):Promise.reject(new Error('offline'))}}}
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('load'))};document.head.appendChild(s)});
/* a page opened before avatars existed doesn't have their files: fetch them, but never let that keep anybody from riding */
const dress=()=>Promise.race([Promise.all([window.P12Avatar||script('avatar.js?v=50'),window.P12Wardrobe||script('wardrobe.js?v=50')]).catch(()=>{}),new Promise(f=>setTimeout(f,4000))]);
const loadLive=()=>Promise.all([window.FBRT||script('lib/firebase/rtdb.js'),dress()]);
const loadVoice=()=>window.P12Voice?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='voice.js?v=42';s.onload=ok;s.onerror=()=>{s.remove();no(new Error('load'))};document.head.appendChild(s)});

/* ================= CHAT ================= */
/* Riders are students who don't know each other. So: no links, phone numbers, emails or usernames, swear words are starred out,
   anyone can be muted or reported, and the whole chat can be turned off. Messages are checked again when they arrive, because the
   sender's own page can't be trusted. */
const LINE=160,CHATGAP=1500;/* longest message, and ms between two. database.rules.json has the same length and a gap of 1000 */
const CONTACT=/https?:|www\.|\S@\S|(^|\s)@\w{2,}|\b[a-z0-9-]{2,}\.(com|net|org|in|io|gg|me|co|ly|app|xyz|link|tv|site|online)\b|(\d[\s().-]*){9,}/i;
const SWEAR=/\b(f+u+c+k\w*|motherf\w*|sh[i1]t\w*|b[i1]tch\w*|cunts?|dick(head)?s?|puss(y|ies)|ass+holes?|bastards?|sluts?|whores?|n[i1]gg\w*|fag(got)?s?|retard(ed|s)?|rap(e|ed|ist)|porn\w*|nudes?|kys|kill yourself|chut[iy]+y?a\w*|b(e|eh|he|hai)nch?od\w*|mad(a|e)rch?od\w*|bh?osd[iy]\w*|gaa?ndu?|lund|lau?da|randi|harami|bc|mc)\b/gi;
const tidy=(s,max=LINE)=>String(s).normalize('NFKC').replace(/(?![\u200c\u200d])[\p{C}\u115f\u1160\u3164]/gu,' ').replace(/\p{M}{5,}/gu,'').replace(/\s+/g,' ').trim().slice(0,max);
const soften=s=>s.replace(SWEAR,w=>w[0]+'*'.repeat(w.length-1));
const keep={get(k,d){try{return JSON.parse(localStorage.getItem('p12chat:'+k))||d}catch(e){return d}},set(k,v){try{localStorage.setItem('p12chat:'+k,JSON.stringify(v))}catch(e){}}};
/* the riders this person has muted, kept in this browser. One list for everything riders can send each other. on(f): f(uid, muted) runs after each change */
const mutes=(()=>{let m=keep.get('muted',{});const fs=new Set(),put=(id,v)=>{if(!!m[id]===v)return;m={...m};if(v)m[id]=1;else delete m[id];keep.set('muted',m);fs.forEach(f=>f(id,v))};
  return{has:id=>!!m[id],add:id=>put(id,true),remove:id=>put(id,false),list:()=>Object.keys(m),on(f){fs.add(f);return()=>fs.delete(f)}}})();
/* o = {touch, bar: where the button goes on touch screens, me: your name, now(), send(text) -> promise, bubble(uid, text or null), report(text) -> promise, sound()}
   key(event, free) belongs first in the train's own keydown handler: true means the chat used the key. free: T may open the chat now. */
function chat(root,o){
  const box=$('div','ch'),log=$('ol'),note=$('p','ch-p'),form=$('form','','<input maxlength="'+LINE+'" aria-label="Message to the riders on this train" placeholder="Say something" autocomplete="off" enterkeyhint="send"><button class="ch-b go">Send</button>'),foot=$('div','ch-f','<button class="ch-b sm" type="button">Close'+(o.touch?'':'<kbd>Esc</kbd>')+'</button><button class="ch-b sm" type="button">Turn chat off</button><button class="ch-b sm" type="button">Unmute everyone</button>'),
    btn=$('button','ch-b'),inp=form.firstChild,[bX,bOff,bUn]=foot.children;
  const TIP='Press a name to mute or report someone. Never share where you live or your contact details.';
  log.setAttribute('role','log');note.setAttribute('role','status');btn.type='button';box.append(log,note,form,foot);(o.touch?o.bar:box).append(btn);root.appendChild(box);
  const seen=new Map(),timers=new Map();let off=keep.get('off',false),ready=false,show=true,isOpen=false,relock=false,sentAt=-1e9,busy=false,gone=false,noteT=0;
  function draw(){box.hidden=!ready||!show;btn.hidden=!ready||!show||isOpen;box.classList.toggle('open',isOpen);note.hidden=form.hidden=foot.hidden=!isOpen;log.hidden=off;btn.innerHTML=(off?'Turn chat on':'Chat')+(o.touch?'':'<kbd>T</kbd>');bUn.hidden=!mutes.list().length}
  function tell(t){clearTimeout(noteT);note.textContent=t||TIP;if(t)noteT=setTimeout(()=>tell(''),6000)}
  function bubble(id,t){clearTimeout(timers.get(id));timers.delete(id);o.bubble(id,t);if(t)timers.set(id,setTimeout(()=>{timers.delete(id);o.bubble(id,null)},5000+t.length*60))}
  function add(id,name,text){const li=$('li',!id?'me':window.P12Creator&&window.P12Creator.is(id)?'mkr':''),n=$(id?'button':'b');n.textContent=name;if(id){n.type='button';n.title='Mute or report';li.dataset.id=id;n.onclick=()=>acts(li,id,name,text)}li.append(n,document.createTextNode(text));
    const low=log.scrollHeight-log.scrollTop-log.clientHeight<40;log.appendChild(li);while(log.children.length>60)log.firstChild.remove();if(low||!id)log.scrollTop=1e6;setTimeout(()=>li.classList.add('old'),14000);return li}
  function acts(li,id,name,text){const was=li.querySelector('.ch-x');log.querySelectorAll('.ch-x').forEach(e=>e.remove());if(was)return;
    const x=$('div','ch-x','<button class="ch-b sm" type="button">Mute</button><button class="ch-b sm" type="button">Report</button>'),[m,r]=x.children;li.appendChild(x);x.scrollIntoView({block:'nearest'});
    const mute=()=>{mutes.add(id);inp.focus()};
    m.onclick=()=>{mute();tell('You muted '+name+'.')};
    r.onclick=()=>{if(r.disabled)return;r.disabled=true;r.textContent='Reporting…';o.report(`Chat report: ${name} wrote "${text}". Their account: ${id}`).then(()=>{mute();tell('Reported '+name+' to the creator of Platform 12, and muted them.')},()=>{r.disabled=false;r.textContent='Report';tell("Couldn't send the report. Try again.")})}}
  function open(){if(!ready||!show||isOpen)return;if(off){off=false;keep.set('off',false)}isOpen=true;relock=!!document.pointerLockElement;if(relock)document.exitPointerLock();tell('');draw();log.scrollTop=1e6;inp.focus({preventScroll:true})}
  /* back: hand the mouse and the keys back to the train */
  function close(back){if(!isOpen)return;isOpen=false;log.querySelectorAll('.ch-x').forEach(e=>e.remove());draw();log.scrollTop=1e6;if(!back)return;root.focus({preventScroll:true});
    if(relock)try{const q=root.querySelector('canvas').requestPointerLock();if(q&&q.catch)q.catch(()=>{})}catch(e){}}
  function send(){const t=tidy(inp.value),at=performance.now();if(!t){close(true);return}if(busy){tell('One moment. Your last message is still being sent.');return}
    if(CONTACT.test(t)){tell("Links, phone numbers, emails and usernames can't be sent here.");return}
    /* the box stays open and empties at once, so the next message can be typed while this one goes out. One sent too soon waits its turn */
    const wait=Math.max(0,sentAt+CHATGAP-at);busy=true;sentAt=at+wait;inp.value='';inp.focus({preventScroll:true});
    new Promise(f=>setTimeout(f,wait)).then(()=>{if(gone||off)throw new Error('offline');return o.send(t)}).then(()=>{busy=false;add('',o.me,soften(t))},e=>{busy=false;if(gone||off)return;inp.value=tidy(t+' '+inp.value);tell(/permission/i.test((e&&(e.code||e.message))||'')?"That message wasn't accepted. Wait a moment and try again.":"You're not connected to the other riders right now.")})}
  form.onsubmit=e=>{e.preventDefault();send()};btn.onclick=open;bX.onclick=()=>close(true);
  bOff.onclick=()=>{off=true;keep.set('off',true);[...timers.keys()].forEach(id=>bubble(id,null));log.textContent='';close(true)};
  bUn.onclick=()=>{mutes.list().forEach(mutes.remove);tell('Nobody is muted now.');inp.focus()};
  /* a click anywhere else puts the chat away; what was typed stays */
  const out=e=>{if(isOpen&&!box.contains(e.target))close(false)};root.addEventListener('pointerdown',out,true);
  const unsub=mutes.on((id,on)=>{if(on){bubble(id,null);[...log.children].forEach(e=>{if(e.dataset.id===id)e.remove()})}draw()});
  draw();
  return{get open(){return isOpen},close,
    /* every change to a rider comes through here, so the same message can arrive many times */
    got(id,name,c){if(!c||typeof c.m!=='string'||typeof c.t!=='number'||c.t-(seen.get(id)||0)<900)return;/* sooner than the rules allow: a page that was tampered with */seen.set(id,c.t);if(off||mutes.has(id)||o.now()-c.t>10000)return;
      const t=tidy(c.m);if(!t||CONTACT.test(t))return;const s=soften(t);add(id,name,s);bubble(id,s);if(o.sound)o.sound()},
    ready(on){if(ready===on)return;ready=on;if(!on)close(false);draw()},show(on){if(show===on)return;if(!on)close(false);show=on;draw()},
    key(e,free){if(isOpen&&box.contains(e.target)){if(e.key==='Tab')return false;e.stopImmediatePropagation();if(e.key==='Escape'&&!e.isComposing){e.preventDefault();close(true)}return true}
      if(free&&ready&&show&&e.code==='KeyT'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();e.stopImmediatePropagation();open();return true}return false},
    stop(){gone=true;unsub();timers.forEach(clearTimeout);timers.clear();clearTimeout(noteT);root.removeEventListener('pointerdown',out,true)}}}
/* what somebody says, shown above their name tag */
function speech(tag,t){let p=tag.querySelector('.ch-say');if(!t){if(p)p.remove();return 0}if(!p){p=$('p','ch-say');tag.prepend(p)}p.textContent=t;return p.offsetHeight+6}

/* ================= BREAKS ================= */
/* A break pauses the rider's timer and shows the others what it is for. It travels as a third decimal of x in the rider's position
   (1 to 9, the place in this list), so it needs no database rule, and a page that doesn't know breaks just sees the position.
   Never change what a number means. Fixed choices instead of free text, because riders are students who don't know each other. */
const BREAKS=['Just a break','Eating','Getting a drink','Bathroom','Stretching','Resting my eyes','Power nap','On a call','Helping at home'];
const restOf=p=>{const m=/^-?\d+\.\d\d([1-9]),/.exec(String(p));return m?+m[1]:0};
const restText=n=>n>1?'On a break: '+BREAKS[n-1]:'On a break';

/* ================= THE HONESTY REMINDER ================= */
/* A small note that comes up now and then during a ride. It never pauses the ride, takes the mouse or changes anyone's study hours. */
const TIPEVERY=25*6e4,TIPSTAY=15000;/* ms between two, and ms each one stays up */
const TIPS=[
  ['Keep it honest','Please stay on the study train only while you are studying. Your time here counts on the leaderboard.'],
  ['No cheating, please','Hours only mean something if you really studied them. Taking a break? Pause your timer first.'],
  ['This train is for studying','If you have stopped studying, please get off for now. There will always be a seat when you come back.'],
  ['Be fair to the other riders','They are working for their hours too. If you are studying, great, keep going!']];

/* ================= ON BOARD ================= */
let open=null;
const clock=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s/60)%60,p=n=>String(n).padStart(2,'0');return h?h+':'+p(m)+':'+p(s%60):m+':'+p(s%60)};
function start(ctx){
  if(open)return true;if(!T||!window.P12Real||!window.P12Passengers)return false;
  let cv=$('canvas'),R=null,ready=false,easy=0;
  /* gl.js replaces the renderer and its canvas whenever the browser takes the graphics away. The ride and its clock go on meanwhile. */
  const gfx=window.P12GL({canvas:cv,opts:{antialias:true,powerPreference:'high-performance'},down(){R=null},up(r,c){R=r;cv=c;if(ready)dress()}});
  if(!gfx||!gfx.R||!gfx.R.capabilities.isWebGL2){if(gfx)gfx.stop();return false}
  style();
  const reduce=ctx.reduce,back=document.activeElement,touch=matchMedia('(pointer:coarse)').matches;
  const root=$('div','st');root.tabIndex=-1;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Study train');
  const tags=$('div','st-tags'),dot=$('div','st-dot'),top=$('div','st-top'),me=$('div','st-me'),hint=$('div','st-hint'),bLeave=$('button','st-b','Leave train'),bInv=$('button','st-b','Invite'),bSit=$('button','st-b st-touch','Sit'),tip=$('div','st-tip','<div role="status"></div><button class="st-b" type="button">OK</button>');dot.hidden=true;hint.setAttribute('aria-live','polite');
  me.innerHTML='<div class="t"><span>0:00</span><small>studied</small></div><i class="st-m"><u></u></i><p class="s" role="status"></p><button class="st-b go st-pz" type="button"></button><ul hidden></ul>';
  const myT=me.querySelector('.t span'),myBar=me.querySelector('u'),stat=me.querySelector('.s'),list=me.querySelector('ul'),bRest=me.querySelector('.st-pz'),word=me.querySelector('small');
  const right=$('div','st-r');bInv.hidden=true;
  /* the drop-down menu (train-menu.js). Without it, all buttons stand in the row beside Leave */
  const menu=window.P12Menu?window.P12Menu({root,btn:'st-b',touch,settings:ctx.settings,busy:()=>!!card||!going,lock:()=>lock()}):null,bar=menu?menu.bar:right,fold=menu&&window.P12Menu.fold(stat,list,touch);if(menu){right.append(menu.el,bLeave);menu.top.after(bInv)}else right.append(bLeave,bInv);top.append(me,right);root.append(cv,tags,dot,top,hint,bSit,tip);document.body.appendChild(root);
  const talk=chat(root,{touch,bar:right,me:ctx.name,now:()=>now(),send:t=>net?net.say(t):Promise.reject(new Error('offline')),report:ctx.report,bubble(id,t){const o=others.get(id);if(o)o.bh=speech(o.tag,t)}});

  let rest=0,restAt=0,restMs=0;/* your break: its number in BREAKS (0: none), when it began, and what your timer said */
  /* ---- scene ---- */
  const X=window.P12Real(T,{low:!ctx.high,style:{sky:['#060a1e','#152350','#43365e']},hw:HW,ch:CH,hl:HL,step:STEP,win:[[1,.85],[3,.85],[5,.85],[7,.85],[DOOR-.37,.26],[DOOR+.37,.26]],winY:[1.50,.58],seed:12}),PPL=window.P12Passengers(T,X),M=X.std;let drops=null,loaded=false;
  const sc=new T.Scene();sc.background=C('#0a1420');const cam=new T.PerspectiveCamera(70,1,.05,1200);cam.rotation.order='YXZ';
  const city=X.outside(),pace=X.pace(city,v=>{if(R&&ready){R.setPixelRatio(v);rs()}});
  /* everything a new renderer needs. The picture of the city and the reflections live on the graphics card only, so they are made again. */
  function dress(){pace.use();R.setPixelRatio(pace.pixels);R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.28;city.lost();if(loaded)drops=X.probe(R,sc,0);easy=performance.now()+3000;if(ready)rs()}
  X.light(1,1.7);/* bright enough to read by */
  dress();
  const key=new T.DirectionalLight(C('#ffe0b4'),.40);key.position.set(.7,5,1.1);sc.add(key,key.target);
  /* seat leather: the first and last carriage have the same benches in another colour */
  const leather=h=>{const[c,x]=cvs(256,256);x.fillStyle=h;x.fillRect(0,0,256,256);return tex(c,1,1)};
  function fit(b,l){[[b,'#3a2f3d','#7d2f22','#2c6b57'],[l,'#2f4a44','#2c4b4d','#b5622c'],[b,'#2f3350','#2f3a66','#3a4a86']].forEach(([c,run,cur,seat],i)=>{const m=X.surface(c,PAINT(run,cur),{seat:leather(seat),seatS:1,glow:[2.6,2.1,1.5]}),g=X.surface(c,PAINT(run,cur),{seat:leather(seat),seatS:1,glow:[1.9,1.2,.58]});
    X.stand(sc,c,CARS[i],k=>k==='shade'?g:m)})}
  /* glass: the windows and the doors */
  {const q=[];CARS.forEach(c=>[-1,1].forEach(s=>{BAYS.forEach(z=>q.push([s*(HW+.02),1.50,c+z,1.70,1.16,s]));[-DOOR,DOOR].forEach(d=>[-1,1].forEach(k=>q.push([s*(HW+.02),1.40,c+d+k*.37,.52,1.16,s])))}));sc.add(X.glass(q),X.backdrop())}
  /* the last hand's width of panelling between the windows and the doors */
  {const g=new T.BoxGeometry(.05,.84,.24),e=new T.InstancedMesh(g,M('#5d3d25',.45),CARS.length*4),m=new T.Matrix4();let i=0;CARS.forEach(c=>[-1,1].forEach(s=>[-1,1].forEach(k=>e.setMatrixAt(i++,m.makeTranslation(s*(HW+.024),.42,c+k*(DOOR-.92))))));e.frustumCulled=false;sc.add(e);
    const q=new T.InstancedMesh(new T.BoxGeometry(.03,2.16,.05),M('#1b1d20',.65),CARS.length*8);i=0;CARS.forEach(c=>[-1,1].forEach(s=>[-1,1].forEach(k=>[-1,1].forEach(d=>q.setMatrixAt(i++,m.makeTranslation(s*(HW+.02),1.08,c+k*DOOR+d*.75))))));q.frustumCulled=false;sc.add(q)}
  /* the closed door at each end of the train */
  {const wd=M('#6f4628',.4),br=M('#c79a4b',.3,1),dk=M('#1b1d20',.6);[-1,1].forEach(e=>{const g=new T.Group(),B=(w,h,d,m,x,y,z)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);g.add(q)};B(1.8,2.35,.04,wd,0,1.17,-.02);B(.012,2.2,.006,dk,0,1.1,.002);B(1.1,.84,.03,dk,0,1.52,.012);[-1,1].forEach(s=>B(.022,.34,.03,br,s*.62,1.05,.02));B(1.62,.14,.012,br,0,.09,.004);g.position.z=e*(STEP+HL+.10);g.rotation.y=e>0?PI:0;sc.add(g)})}
  /* signs over each doorway */
  CARS.forEach((cz,i)=>[-1,1].forEach(e=>{const[c,x]=cvs(768,144);x.fillStyle='#101419';x.fillRect(0,0,768,144);x.fillStyle='#ffb627';x.fillRect(0,0,120,144);x.fillStyle='#101419';x.font='700 92px '+EF;x.textAlign='center';x.fillText(i+1,60,105);x.textAlign='left';x.fillStyle='#fff';x.font='600 56px '+EF;x.fillText(NAMES[i][0],150,66);x.fillStyle='#ffcf6e';x.font='500 38px '+JF;x.fillText(NAMES[i][1],150,118);
    const p=new T.Mesh(new T.PlaneGeometry(1.45,.272),new T.MeshBasicMaterial({map:tex(c)}));p.position.set(0,2.47,cz+e*(HL-.10));p.rotation.y=e>0?PI:0;sc.add(p)}));
  /* a screen at each end of the train: the time and how many people are studying */
  const[bc,bx]=cvs(512,384),boardT=tex(bc);[-1,1].forEach(e=>{const p=new T.Mesh(new T.PlaneGeometry(1.04,.78),new T.MeshBasicMaterial({map:boardT}));p.position.set(0,1.52,e*(STEP+HL+.070));p.rotation.y=e>0?PI:0;sc.add(p)});
  function screen(){bx.fillStyle='#0e1217';bx.fillRect(0,0,512,384);bx.fillStyle='#ffb627';bx.fillRect(0,0,512,10);bx.textAlign='center';bx.fillStyle='#fff';bx.font='600 118px '+EF;bx.fillText(new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false}),256,160);const n=[...others.values()].filter(o=>!o.rest).length+(rest?0:1);bx.fillStyle='#ffcf6e';bx.font='500 44px '+EF;bx.fillText(n===1?'1 rider studying':n+' riders studying',256,250);bx.fillStyle='#aeb6c0';bx.font='500 34px '+JF;bx.fillText('自習列車 · ノンストップ',256,320);boardT.needsUpdate=true}
  /* a soft round shade under each rider's feet */
  const[sc1,sx1]=cvs(64,64),sg=sx1.createRadialGradient(32,32,2,32,32,32);sg.addColorStop(0,'rgba(0,0,0,.5)');sg.addColorStop(1,'rgba(0,0,0,0)');sx1.fillStyle=sg;sx1.fillRect(0,0,64,64);const blobG=new T.PlaneGeometry(.85,.85),blobM=new T.MeshBasicMaterial({map:tex(sc1),transparent:true,depthWrite:false});

  /* ---- you ---- */
  const p={x:.25+Math.random()*.35,z:9.75+Math.random()*.4,/* the unicorn of this carriage is the first thing they see */y:0,vx:0,vz:0,vy:0,yaw:.38,pitch:-.04,seat:null,eye:1.52,speed:0,bob:0};
  const keys={};let paused=true,card=null,hintT=0;
  function setHint(t,s){hint.textContent=t;hint.style.opacity=t?1:0;hintT=s||0}
  const seatTaken=s=>[...others.values()].some(o=>o.sit&&Math.hypot(o.to[0]-s.x,o.to[1]-s.z)<.35);
  function nearSeat(){let b=null,bd=1.5;for(const s of SEATS){if(s.lift&&!TOY.on)continue;const dx=s.x-p.x,dz=s.z-p.z,d=Math.hypot(dx,dz);if(d>1.5)continue;const f=(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)/(d||1),v=d-f*.55;if(v<bd&&!seatTaken(s)){bd=v;b=s}}return b}
  function sit(){if(paused)return;if(p.seat){stand();return}const s=nearSeat();if(!s){setHint(SEATS.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<1.5)?'That seat is taken. Try the next one.':'Walk up to a seat first.',3);return}
    p.seat=s;p.x=s.x;p.z=s.z;p.y=p.vy=0;p.yaw=s.yaw;p.pitch=s.lift?-.2:-.12;bSit.textContent=s.lift?'Get down':'Stand up';if(s.lift&&toys)toys.squish(s.toy);ctx.play(170,0,.12,.05);setHint(s.lift?'You are on the unicorn. Your time counts here too.'+(touch?'':' Press E to get down.'):touch?'You are seated. Your time counts while this page is open.':'You are seated. Your time keeps counting, even if you switch to another tab. Press E to stand up.',7)}
  function stand(){const s=p.seat;p.seat=null;if(s.lift&&toys)toys.squish(s.toy);bSit.textContent='Sit';p.x=s.out;p.z=s.z;setHint('')}
  function step(dt){
    let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),run=keys.ShiftLeft||keys.ShiftRight;if(stick){f=-stick.y;r=stick.x;run=Math.hypot(f,r)>.95}
    const l=Math.hypot(f,r);if(l>1){f/=l;r/=l}
    if(p.seat){if(l>.3&&!paused)stand();else{p.speed=0;return}}
    const v=paused?0:run?3.7:2.2,sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),tx=(-sn*f+cs*r)*v,tz=(-cs*f-sn*r)*v,k=Math.min(1,dt*12);p.vx=lerp(p.vx,tx,k);p.vz=lerp(p.vz,tz,k);
    const ox=p.x,oz=p.z;if(free(p.x+p.vx*dt,p.z))p.x+=p.vx*dt;else p.vx=0;if(free(p.x,p.z+p.vz*dt))p.z+=p.vz*dt;else p.vz=0;
    p.speed=Math.hypot(p.x-ox,p.z-oz)/Math.max(dt,.001);
    if(p.y>0||p.vy>0){p.vy-=8*JH/JUMP/JUMP*dt;p.y+=p.vy*dt;if(p.y<=0){p.y=p.vy=0}}}
  const jump=()=>{if(!paused&&!p.seat&&!p.y)p.vy=4*JH/JUMP};

  /* ---- emotes (emotes.js) ---- the train works the same without them */
  let E=null;try{E=window.P12Emotes&&window.P12Emotes.attach({T,people:PPL,scene:sc,camera:cam,root,bar,btn:'st-b',touch,reduce,uid:ctx.uid,look:ctx.look,desk:true,ceil:CH,half:1.05,quiet:.35,
    fits:(x,z,sit)=>{const lz=Math.abs(z-CARS.reduce((a,c)=>Math.abs(c-z)<Math.abs(a-z)?c:a));return Math.abs(z)<END&&Math.abs(x)<(lz>HL-.3?GW-.2:sit?HW-.3:1.12)},
    me:()=>({x:p.x,z:p.z,y:p.y,yaw:p.yaw,sit:!!p.seat,lift:p.seat&&p.seat.lift||0,seat:p.seat&&p.seat.yaw,speed:p.speed}),stand,can:()=>going&&!paused&&!talk.open,hunt:()=>false,now:()=>now(),audio:ctx.sfx,play:ctx.play,locked:()=>locked(),tell:setHint})}catch(e){console.warn('Platform 12: no emotes',e)}

  /* ---- everybody else ---- */
  const others=new Map(),V=new T.Vector3();let net=null,state='wait',t0=0;
  const parse=s=>{const a=String(s).split(',').map(Number);return a.length===4&&a.every(Number.isFinite)?[clamp(a[0],-HW,HW),clamp(a[1],-END,END),a[2],a[3]]:null};
  function onRider(id,v){const q=parse(v.p);if(!q)return;let o=others.get(id),turned=false;
    if(!o){const b=rider(id,PPL,true,v.a),tag=$('div','st-tag','<b></b><span></span><i class="st-m"><u></u></i>'),blob=new T.Mesh(blobG,blobM);blob.rotation.x=-PI/2;blob.position.y=.012;b.root.add(blob);sc.add(b.root);tags.appendChild(tag);const mk=window.P12Creator&&window.P12Creator.badge(id);if(mk)tag.firstChild.insertAdjacentHTML('afterend',mk);if(ctx.flame)ctx.flame(id).then(h=>tag.insertAdjacentHTML('beforeend',h));
      o={id,b,tag,blob,nm:tag.querySelector('b'),tm:tag.querySelector('span'),bar:tag.querySelector('u'),x:q[0],z:q[1],yaw:q[2],from:[q[0],q[1]],to:q,k:1,speed:0,sit:q[3]===1};b.st.yaw=q[2];b.st.sit=o.sit?1:0;others.set(id,o);
      if(state==='live'&&performance.now()-liveAt>1500){/* the creator gets a pop-up of their own (creator.js) */if(!(mk&&window.P12Creator.arrived(root,v,()=>paused,()=>others.has(id))))setHint(String(v.n)+' boarded the train.',4);ctx.play(784,0,.18,.03,'triangle');ctx.play(988,.12,.25,.03,'triangle')}crowd()}
    else{const d=Math.hypot(q[0]-o.x,q[1]-o.z);o.from=[o.x,o.z];o.k=0;if(d>3.5){o.x=q[0];o.z=q[1];o.k=1}if(q[3]===2&&o.to[3]!==2)o.b.st.jump=0;o.to=q;o.sit=q[3]===1}
    const b=restOf(v.p);if(b!==(o.rest||0)){o.rest=b;turned=true}
    if(E){if(!o.em)o.em=E.rider(o.b,id);o.em.set(v.p)}
    {const was=o.seat;o.seat=o.sit?SEATS.reduce((a,s)=>Math.hypot(s.x-q[0],s.z-q[1])<Math.hypot(a.x-q[0],a.z-q[1])?s:a):null;const u=o.seat||was;if(toys&&u&&u.lift&&was!==o.seat)toys.squish(u.toy)}
    o.name=String(v.n||'Rider').slice(0,24);o.nm.textContent=o.name;if(typeof v.t==='number')o.t=v.t;talk.got(id,o.name,v.c);if(turned)crowd()}
  function onGone(id){const o=others.get(id);if(!o)return;if(o.em)o.em.gone();sc.remove(o.b.root);o.b.dispose();o.tag.remove();others.delete(id);if(state==='live')setHint(o.name+' got off the train.',3);crowd()}
  function crowd(){screen();ticks()}
  let liveAt=0;
  const TXT={wait:'Connecting to other riders…',lost:"Can't reach other riders right now. You're riding solo, and your time still counts.",off:"Live riders aren't switched on yet. You're riding solo.",solo:"You're riding solo on this computer.",full:'That private carriage is full. You are riding solo, and your time still counts.'};
  const priv=()=>!!(ctx.carriage&&ctx.carriage.room());
  let voice=null;
  function onState(s){const was=state;state=s;if(s==='live'){if(was!=='live')liveAt=performance.now()}else if(s!=='wait')[...others.keys()].forEach(onGone);talk.ready(s==='live');if(voice&&s==='live')voice.up();crowd()}
  const now=()=>net?net.now():Date.now(),since=()=>{if(net&&net.S.joined)t0=net.S.joined;return rest?restMs:now()-t0};
  const carOf=z=>CARS.findIndex(c=>Math.abs(c-z)<=STEP/2)+1||1;
  /* once a second: clocks and meters. The bar fills up over each hour. */
  let minute='';
  function meter(ms,tm,bar,word){const t=clock(ms)+word;if(tm.textContent!==t)tm.textContent=t;bar.style.transform='scaleX('+((ms/36e5)%1).toFixed(3)+')'}
  let offWas=0;
  /* counts up to now. Once connected, now() follows the database's clock instead of this device's. If this device's clock is wrong, now() jumps:
     that jump is not time studied, and must not be mistaken for a closed laptop. */
  function count(){const off=net?net.S.offset:0,d=off-offWas;if(Math.abs(d)>5e3){if(ctx.shift)ctx.shift(d);if(!net.S.joined)t0+=d;offWas=off}return rest?0:ctx.note(now())}
  function ticks(){if(!t0||!going)return;const z=count();if(z){t0=Math.min(now(),t0+z);if(net)net.skip(z)}
    if(ctx.away&&ctx.away()&&!asking())askAway();
    meter(since(),myT,myBar,'');const n=now();others.forEach(o=>{o.tm.classList.toggle('rest',!!o.rest);o.bar.parentNode.hidden=!!o.rest;if(o.rest){const t=o.rest>1?'Break: '+BREAKS[o.rest-1]:'On a break';if(o.tm.textContent!==t)o.tm.textContent=t}else meter(o.t?n-o.t:0,o.tm,o.bar,' studying')});restDraw();
    stat.classList.toggle('on',state==='live');const s=rest?restText(rest):state==='live'?priv()?others.size?`Private carriage. ${others.size+1} riders on board`:'Private carriage. Nobody else is here yet':others.size?`Live. ${others.size+1} riders on board`:"Live. You're the first on board":TXT[state];if(stat.textContent!==s)stat.textContent=s;
    const rows=[...others.values()].sort((a,b)=>(a.t||0)-(b.t||0));list.hidden=!rows.length;if(fold)fold();while(list.children.length>rows.length)list.lastChild.remove();while(list.children.length<rows.length)list.appendChild($('li','','<b></b><span></span>'));
    rows.forEach((o,i)=>{const li=list.children[i];li.classList.toggle('mkr',!!window.P12Creator&&window.P12Creator.is(o.id));const c=o.rest?BREAKS[o.rest-1]:'Carriage '+carOf(o.to[1]);if(li.firstChild.textContent!==o.name)li.firstChild.textContent=o.name;if(li.lastChild.textContent!==c)li.lastChild.textContent=c});
    const m=new Date().toTimeString().slice(0,5);if(m!==minute){minute=m;screen()}if(focus)focus.tick();remind()}
  let tk=0,snd=0;
  /* back after the laptop or phone was closed: that time only counts if the rider says they studied. No button is ready to be pressed by the key that woke the laptop. */
  const asking=()=>!!(card&&card.querySelector('.st-aw'));
  function askAway(){const{gone,most}=ctx.away();show(`<h2>Welcome back</h2><p class="st-aw">Your screen was off or the site was paused for ${ctx.hm(mins(0,gone+3e4))}. Were you studying?</p>${gone>most?`<p>Up to ${ctx.hm(mins(0,most))} of it can count.</p>`:''}
      <div class="st-row"><button class="st-b go" id="stAwYes">Yes, I was studying</button><button class="st-b" id="stAwNo">No, don't count it</button></div>`,d=>{
      const say=yes=>{const ms=ctx.awayIs(yes);if(ms){t0-=ms;if(net)net.skip(-ms)}resume();setHint(ms?`${ctx.hm(mins(0,ms+3e4))} added to your study time.`:'That time was left out. Your timer is running.',6);ticks()};
      d.querySelector('#stAwYes').onclick=()=>say(true);d.querySelector('#stAwNo').onclick=()=>say(false)});card.tabIndex=-1;card.focus({preventScroll:true})}
  /* ---- breaks ---- the timer stands still from the moment the button is pressed. What the break is for can be picked or changed at any time. */
  function restDraw(){const c=card&&card.querySelector('.st-bt span');if(c)c.textContent=clock(Date.now()-restAt);if(bRest.dataset.rest===String(!!rest))return;bRest.dataset.rest=!!rest;me.classList.toggle('rest',!!rest);word.textContent=rest?'paused':'studied';
    bRest.innerHTML=(rest?'Back to studying':'Take a break')+(touch?'':'<kbd>B</kbd>')}
  function restStart(why){if(!going||rest||card)return;ticks();restMs=since();ctx.rest();restAt=Date.now();rest=BREAKS[why-1]?why:1;if(p.y)p.y=p.vy=0;ctx.play(660,0,.25,.04,'triangle');ctx.play(523,.14,.35,.04,'triangle');restCard()}
  function restCard(){show(`<h2>Your timer is paused</h2><p class="st-bt"><span>0:00</span><small>on your break</small></p><p>What is your break for?${ctx.app?' Other riders see it above your head.':''}</p>
      <div class="st-w">${[1,2,3,4,5,6,7,8,0].map(i=>`<button class="st-b" type="button" data-r="${i+1}" aria-pressed="${rest===i+1}">${BREAKS[i]}</button>`).join('')}</div>
      <p>Your study time stays safe, and break time doesn't count.</p>
      <div class="st-row"><button class="st-b go" id="stBack">Back to studying</button><button class="st-b" id="stWalk">Look around the train</button></div>`,d=>{
      d.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{rest=+b.dataset.r;d.querySelectorAll('[data-r]').forEach(x=>x.setAttribute('aria-pressed',x===b));ticks()});
      d.querySelector('#stBack').onclick=restEnd;d.querySelector('#stWalk').onclick=resume});crowd()}
  /* the boarding time moves on by the length of the break, here and for the other riders */
  function restEnd(){if(!rest)return;const from=net&&net.S.joined||t0,z=Math.max(0,now()-restMs-from);rest=0;t0=from+z;if(net)net.skip(z);tipAt=Math.max(tipAt,performance.now()+6e4);if(card)resume();ctx.play(523,0,.25,.04,'triangle');ctx.play(784,.14,.4,.04,'triangle');setHint('Your timer is running again.',4);crowd()}
  bRest.hidden=!ctx.rest;/* a page opened before breaks existed can't pause its study hours */
  bRest.onclick=()=>{if(rest)restEnd();else restStart();if(!card)root.focus({preventScroll:true})};
  /* the honesty reminder. If it is due while the page is hidden, a card is up or the chat is open, it waits until the rider can see it. */
  let tipAt=0,tipN=Math.floor(Math.random()*TIPS.length),tipT=0;
  function tipOff(){clearTimeout(tipT);if(tip.contains(document.activeElement))root.focus({preventScroll:true});tip.classList.remove('on')}
  function remind(){if(performance.now()<tipAt||document.hidden||paused||rest||talk.open||(focus&&focus.quiet()))return;tipAt=performance.now()+TIPEVERY;const[h,t]=TIPS[tipN++%TIPS.length];tip.firstChild.innerHTML='<b>'+h+'</b><p>'+t+'</p>';tip.classList.add('on');clearTimeout(tipT);tipT=setTimeout(tipOff,TIPSTAY)}
  tip.lastChild.onclick=tipOff;

  /* ---- the focus timer everybody shares (focus.js) ---- the train works the same without it */
  let focus=null;
  function addFocus(){(window.P12Focus?Promise.resolve():script('focus.js?v=1')).then(()=>{if(!open||focus||!going)return;
    focus=window.P12Focus.attach({T,X,scene:sc,root,panel:me,signs:CARS.flatMap(c=>[-1,1].map(e=>[c+e*(HL-.10),e])),now:()=>now(),t0:()=>t0,others,play:ctx.play,touch,
      busy:()=>!!(card&&!card.querySelector('.st-bt'))||talk.open||tip.classList.contains('on'),pause:()=>card&&card.querySelector('.st-bt')&&card.firstChild,rest:ctx.rest&&(()=>restStart()),unrest:()=>restEnd(),resting:()=>!!rest})}).catch(e=>console.warn('Platform 12: no focus timer',e))}

  /* ---- cards ---- */
  function show(html,after){hideCard();tipOff();if(menu)menu.close();if(focus)focus.hush();if(E){E.stop();E.show(false)}talk.show(false);if(voice)voice.show(false);if(document.pointerLockElement)document.exitPointerLock();paused=true;for(const k in keys)keys[k]=false;stick=null;stickE.hidden=true;setHint('');card=$('div','st-card');const d=$('div');d.innerHTML=html;card.appendChild(d);root.appendChild(card);after(d);const b=d.querySelector('.go')||d.querySelector('button');b&&b.focus({preventScroll:true})}
  function hideCard(){if(card){card.remove();card=null}}
  function resume(){hideCard();if(E)E.show(true);talk.show(true);if(voice)voice.show(true);paused=false;root.focus({preventScroll:true});clk=performance.now()}
  const MENU='flashcards, quiz battle, emotes and settings';
  function intro(){
    show(`<h2>Study train</h2><p>A shared train for studying. Walk around, pick a seat, and stay as long as you like. Other riders are here live.</p>
      <p>Your time on board goes into your study hours by itself. You can close your laptop: if the site stays open, you can add up to 3 hours of that when you come back.</p>
      <p>Everyone on board shares one focus timer: 25 minutes of focus, then a 5 minute break.</p>
      <div id="stPc"></div>
      <dl>${touch?'<dt>Left side</dt><dd>Drag to walk</dd><dt>Right side</dt><dd>Drag to look around</dd><dt>Menu</dt><dd>'+MENU[0].toUpperCase()+MENU.slice(1)+'</dd>':'<dt>W A S D</dt><dd>Walk. Hold Shift to run</dd><dt>Mouse</dt><dd>Look around. Click the train first, press Esc to get your mouse back</dd><dt>E</dt><dd>Sit down or stand up</dd><dt>Space</dt><dd>Jump</dd><dt>M</dt><dd>Menu: '+MENU+'</dd><dt>Q</dt><dd>Emotes: wave, dance, high five and more</dd><dt>T</dt><dd>Chat</dd>'+(ctx.rest?'<dt>B</dt><dd>Take a break, or go back to studying</dd>':'')}</dl>
      <p>${ctx.app?'Riders on this train see your name <b class="nm"></b>, your login streak, where you are, how long you have studied, and what your break is for. You can chat with them. Messages are not saved.':''}</p>
      <div class="st-row"><button class="st-b go" id="stGo"></button><button class="st-b" id="stNo">Not now</button></div>`,d=>{
      const nm=d.querySelector('.nm');if(nm)nm.textContent=ctx.name;if(ctx.carriage)ctx.carriage.pick(d.querySelector('#stPc'));goText();d.querySelector('#stGo').onclick=()=>{if(failed)load();else if(loaded)board()};d.querySelector('#stNo').onclick=()=>end()})}
  /* the carriages come from files. Boarding opens when they are here. */
  let failed=false,toys=null;
  /* the unicorns. The train leaves without them if they can't load, or take too long */
  const addToys=()=>Promise.race([(window.P12Unicorn?Promise.resolve():script('unicorn.js?v=1')).then(async()=>{const u=window.P12Unicorn(T,M);await u.load();return u}),new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),15000))]).catch(e=>{console.warn('Platform 12: no unicorns',e);return null});
  function goText(){const b=card&&card.querySelector('#stGo');if(!b)return;b.disabled=!loaded&&!failed;b.textContent=loaded?'Get on board':failed?"The train didn't load. Try again":'The train is pulling in…';if(!b.disabled&&(document.activeElement===document.body||document.activeElement===root))b.focus({preventScroll:true})}
  function load(){failed=false;goText();Promise.all([X.tiles(),X.carriage('booth',BRIGHT.booth*1.3),X.carriage('lounge',BRIGHT.lounge*1.3),addToys()]).then(async([,b,l,u])=>{if(!open)return;fit(b,l);TOY.on=!!u;toys=u;if(u)CARS.forEach(c=>{u.add(sc,TOY.x,c+TOY.z,TOY.yaw+PI);const q=X.shade(1.5,2.5,.85);q.position.set(TOY.x,.012,c+TOY.z);sc.add(q)});/* one rider nobody sees, so the first real one to board costs nothing */const q=rider('p12',PPL,true).root;q.visible=false;q.add(X.shade(.5,.5));sc.add(q);
    const r=R;const d=r&&await X.ready(r,sc,cam,city,false);if(!open)return;loaded=true;if(d&&R===r)drops=d;else if(R)try{drops=X.probe(R,sc,0)}catch(e){console.warn(e)}easy=performance.now()+3000;goText()}).catch(()=>{if(open){failed=true;goText()}})}
  const mins=(a,b)=>Math.floor((b-a)/6e4);
  let going=false;
  function board(){if(going)return;going=true;bInv.hidden=!priv();t0=Date.now();tipAt=performance.now()+TIPEVERY;resume();ctx.play(988,0,.35,.05,'triangle');ctx.play(784,.3,.6,.05,'triangle');ctx.rumble(.22);
    if(!touch){lock();setHint('Move the mouse to look around. W A S D to walk, E to sit.',8)}else setHint('Drag on the left to walk, on the right to look around.',7);
    tk=setInterval(ticks,1000);addFocus();
    if(!ctx.app){onState('solo');return}
    onState('wait');loadLive().then(()=>{if(!open)return;net=live({...ctx,room:priv()?ctx.carriage.room():''},{state:onState,rider:onRider,gone:onGone,moved});net.first(line());addVoice();if(ctx.battle)ctx.battle({net,root,bar,btn:'st-b',count:()=>others.size,ok:()=>going&&!card&&!talk.open,alarm:()=>false});snd=setInterval(()=>net.send(line(),others.size),50);ticks()}).catch(()=>onState('lost'));
    slow=setTimeout(()=>{if(state==='wait')onState('lost')},9000)}
  let slow=0;
  /* voice chat (voice.js). It stays out of the way if it can't load. */
  function addVoice(){const n=net;loadVoice().then(()=>{if(!open||net!==n||voice||!going)return;voice=window.P12Voice.attach({F:window.FBRT,net,root,uid:ctx.uid,me:()=>p,others,car:carOf,audio:ctx.audio,mutes,bar:right,touch,report:ctx.report,play:ctx.play,tell:setHint});if(card)voice.show(false);if(state==='live')voice.up()}).catch(()=>{})}
  const line=()=>[p.x.toFixed(2)+(rest||''),p.z.toFixed(2),(Math.round(turn(0,p.yaw)*12)/12).toFixed(2)+(E?E.code:''),p.seat?1:p.y>0?2:0].join(',');
  /* the same account boarded in another window: that one carries on, this one stops */
  function moved(){ctx.off();if(focus){focus.stop();focus=null}rest=0;talk.ready(false);if(voice){voice.stop();voice=null}clearInterval(tk);clearInterval(snd);going=false;[...others.keys()].forEach(onGone);
    show('<h2>You boarded in another window</h2><p>Your ride carries on there, so this one has stopped.</p><div class="st-row"><button class="st-b go">Close</button></div>',d=>{d.querySelector('button').onclick=()=>end()})}
  function askLeave(){if(!going){end();return}if(card)return;const m=mins(0,since());if(m<1){end();return}
    show(`<h2>You studied for ${ctx.hm(m)}</h2><p>This time goes into your study hours by itself. It also counts towards your streak and the leaderboard.</p><div class="st-row"><button class="st-b go" id="stOut">Leave the train</button><button class="st-b" id="stStay">Stay on board</button></div>`,d=>{
      d.querySelector('#stOut').onclick=()=>end();d.querySelector('#stStay').onclick=resume})}
  bInv.onclick=()=>{if(card||!going)return;show('<h2>Invite to this carriage</h2><div></div><div class="st-row"><button class="st-b go">Back to the train</button></div>',d=>{ctx.carriage.panel(d.children[1]);d.querySelector('.go').onclick=resume})};
  bLeave.onclick=askLeave;bSit.onclick=sit;

  /* ---- controls ---- */
  let drag=null,stick=null,sid=null,sx=0,sy=0;const stickE=$('div','st-stick','<i></i>');stickE.hidden=true;root.appendChild(stickE);
  const look=(dx,dy,k)=>{if(E&&E.look(dx*k,dy*k))return;p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.25,1.2)};
  function lock(){try{const r=cv.requestPointerLock&&cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
  const locked=()=>document.pointerLockElement===cv;
  cv.onpointerdown=e=>{if(paused)return;if(e.pointerType==='mouse'){if(!locked())lock();drag={id:e.pointerId,x:e.clientX,y:e.clientY};return}
    try{cv.setPointerCapture(e.pointerId)}catch(x){}if(e.clientX<innerWidth*.45&&sid===null){sid=e.pointerId;sx=e.clientX;sy=e.clientY;stick={x:0,y:0};stickE.style.left=sx+'px';stickE.style.top=sy+'px';stickE.firstChild.style.transform='';stickE.hidden=false}else drag={id:e.pointerId,x:e.clientX,y:e.clientY}};
  const mv=e=>{if(paused)return;if(locked()){look(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200),.0023);return}
      if(e.pointerId===sid){let x=(e.clientX-sx)/48,y=(e.clientY-sy)/48;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick={x,y};stickE.firstChild.style.transform=`translate(${x*42}px,${y*42}px)`;return}
      if(drag&&e.pointerId===drag.id){look(e.clientX-drag.x,e.clientY-drag.y,.0045);drag.x=e.clientX;drag.y=e.clientY}},
    up=e=>{if(e.pointerId===sid){sid=null;stick=null;stickE.hidden=true}if(drag&&e.pointerId===drag.id)drag=null},
    lk=()=>{dot.hidden=!locked();if(!locked()&&!paused&&!touch&&!talk.open&&!(menu&&menu.open_))setHint('Click the train to look around again.',5)},
    blur=()=>{for(const k in keys)keys[k]=false},
    kd=e=>{if(talk.key(e,!card)){blur();return}if(!card&&voice&&voice.key(e,true)){e.stopImmediatePropagation();return}if(!card&&E&&E.key(e,true)){e.stopImmediatePropagation();return}if(going&&menu&&menu.key(e)){e.stopImmediatePropagation();return}const b=e.target&&e.target.closest&&e.target.closest('button');
      if(e.key==='Tab'){const f=[...(card||root).querySelectorAll('button,input')].filter(x=>x.offsetParent),i=f.indexOf(document.activeElement);if(f.length&&(i<0||(e.shiftKey?i===0:i===f.length-1))){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}e.stopImmediatePropagation();return}
      e.stopImmediatePropagation();if(e.ctrlKey||e.metaKey||e.altKey)return;
      if(e.key==='Escape'){e.preventDefault();if(asking())return;if(card){if(going)resume();else end()}else askLeave();return}
      if(e.code==='KeyB'&&!e.repeat&&ctx.rest&&going){if(rest&&(!card||card.querySelector('.st-bt')))restEnd();else restStart();return}
      if(card||(b&&(e.code==='Space'||e.code==='Enter')))return;
      if(/^(Key[WASD]|Arrow|Shift)/.test(e.code)){keys[e.code]=true;if(/^Arrow/.test(e.code))e.preventDefault();return}
      if(e.repeat)return;if(e.code==='KeyE')sit();if(e.code==='Space'){e.preventDefault();jump()}},
    ku=e=>{keys[e.code]=false;if(E)E.keyup(e);if(voice)voice.key(e,false)},
    rs=()=>{const w=root.clientWidth||innerWidth,h=root.clientHeight||innerHeight;cam.aspect=w/h;cam.fov=w<h?84:70;cam.updateProjectionMatrix();if(R)R.setSize(w,h,false)},
    vis=()=>{cancelAnimationFrame(raf);if(!document.hidden){clk=performance.now();pace.rest();ticks();raf=requestAnimationFrame(loop)}};
  const L=[[window,'pointermove',mv],[window,'pointerup',up],[window,'pointercancel',up],[document,'pointerlockchange',lk],[window,'blur',blur],[window,'resize',rs],[document,'visibilitychange',vis]];L.forEach(([o,n,f])=>o.addEventListener(n,f));
  addEventListener('keydown',kd,true);addEventListener('keyup',ku,true);

  /* ---- each frame ---- */
  let raf=0,clk=performance.now(),dist=0,frames=0;
  function loop(n){raf=requestAnimationFrame(loop);
    const gap=n-clk,dt=clamp(gap/1000,0,.05);clk=n;
    if(loaded&&R&&n>easy)pace.frame(gap);else pace.rest();
    draw(dt,n/1000)}
  function draw(dt,t){frames++;step(dt);
    const eye=p.seat?1.36+(p.seat.lift?p.seat.lift+.16:0):1.55;p.eye+=(eye-p.eye)*Math.min(1,dt*9);p.bob+=dt*p.speed*3.4;
    const sway=reduce?0:1;cam.position.set(p.x+Math.sin(t*1.1)*.006*sway,p.eye+p.y+(reduce?0:Math.abs(Math.sin(p.bob))*.028*Math.min(1,p.speed/2))+Math.sin(t*7.3)*.0014*sway,p.z);cam.rotation.set(p.pitch,p.yaw,Math.sin(t*.8)*.0022*sway);
    if(E)E.view(dt);if(focus)focus.frame(dt);if(toys)toys.frame(dt);dist+=dt*(reduce?6:15);city.move(dist,dt,t,1);
    others.forEach(o=>{if(o.k<1){const a=Math.min(1,o.k+dt/.24),nx=lerp(o.from[0],o.to[0],a),nz=lerp(o.from[1],o.to[1],a);o.k=a;o.x=nx;o.z=nz}
      const ts=o.k<1?Math.hypot(o.to[0]-o.from[0],o.to[1]-o.from[1])/.24:0;o.speed+=(ts-o.speed)*Math.min(1,dt*8);
      o.b.root.position.set(o.x,0,o.z);o.b.pose(dt,t,{sit:o.sit,speed:o.sit?0:o.speed,lift:o.seat&&TOY.on?o.seat.lift||0:0,bodyYaw:o.seat?o.seat.yaw:o.to[2],headYaw:o.to[2]});if(o.em)o.em.place(o.x,o.z,o.sit);o.blob.visible=!o.sit;o.b.detail(Math.hypot(o.x-cam.position.x,o.z-cam.position.z)<4.5)});
    if(E)E.frame(dt,t);place();if(R&&loaded){X.see(cam.position.z);city.draw(R,cam,null);R.render(sc,cam)}}
  /* the name and time above each head */
  let W=1,H=1;
  function place(){W=root.clientWidth;H=root.clientHeight;cam.updateMatrixWorld();others.forEach(o=>{V.set(o.x,o.b.top()+.12,o.z).project(cam);const d=Math.hypot(o.x-cam.position.x,o.z-cam.position.z),v=V.z<1&&V.z>-1&&Math.abs(V.x)<1.15&&V.y>-1.2;
      if(o.shown!==v){o.shown=v;o.tag.style.display=v?'':'none'}if(!v)return;const k=clamp(1.18-d*.055,.55,1.1),y=Math.max((1-V.y)/2*H,(74+(o.bh||0))*k);o.tag.style.transform=`translate(${((V.x+1)/2*W).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(3)})`;const zi=Math.round(1000-d*10);if(o.zi!==zi){o.zi=zi;o.tag.style.zIndex=zi}})}
  function hints(){if(hintT>0){hintT-=.5;if(hintT<=0)setHint('')}else if(!hint.textContent||hint.dataset.s){const s=!paused&&!p.seat&&!(E&&E.busy)&&p.speed<.3&&nearSeat();if(s&&!touch){hint.textContent=s.lift?'Press E to ride the unicorn':'Press E to sit here';hint.dataset.s=1;hint.style.opacity=1}else if(hint.dataset.s){delete hint.dataset.s;setHint('')}}}
  const hk=setInterval(hints,500);

  function end(why){if(!open)return;if(going){count();ctx.off();going=false}open=null;api.running=false;clearInterval(tk);clearInterval(snd);clearInterval(hk);clearTimeout(slow);clearTimeout(tipT);cancelAnimationFrame(raf);if(voice)voice.stop();if(focus)focus.stop();if(net)net.stop();talk.stop();if(E)E.end();
    L.forEach(([o,n,f])=>o.removeEventListener(n,f));removeEventListener('keydown',kd,true);removeEventListener('keyup',ku,true);if(locked())document.exitPointerLock();
    ctx.rumble(0);root.classList.remove('in');setTimeout(()=>{root.remove();sc.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m){if(m.map)m.map.dispose();[].concat(m).forEach(q=>q.dispose())}});X.dispose();city.dispose();if(drops)drops();gfx.stop()},reduce?0:500);
    ctx.onClose(why);if(back&&back.isConnected&&back.focus)back.focus({preventScroll:true})}
  open={end};api.running=true;ready=true;rs();screen();onState('wait');stat.textContent='';draw(.016,0);intro();load();requestAnimationFrame(()=>root.classList.add('in'));raf=requestAnimationFrame(loop);
  /* for tests */
  api.test={focus:()=>focus,p,line,since,rest:()=>rest,talk,E,sc,cam,get R(){return R},voice:()=>voice,others,draw,free,seats:SEATS,sit,info:()=>R&&R.info.render,loaded:()=>loaded,rider:onRider,screen,state:()=>state,stop:()=>cancelAnimationFrame(raf),get frames(){return frames},t0:()=>t0,tipDue(){tipAt=0},tipIn:()=>tipAt-performance.now(),back(ms){t0-=ms;if(net)net.S.joined-=ms}};
  return true}
/* A page left open during an update holds older files than the ones it fetches next. They need not fit together, so the numbers are
   compared, and the right files fetched, before the ride opens. Raise BUILD here, in metro.js, real.js and passengers.js, and after ?v= in
   index.html, all together. */
const BUILD=58;
function boarded(ctx){const old=[['P12Passengers','passengers.js'],['P12Real','real.js'],['P12Emotes','emotes.js']].filter(([n])=>!window[n]||window[n].v!==BUILD);if(!old.length)return start(ctx);
  Promise.all(old.map(([,f])=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=f+'?v='+BUILD;s.onload=ok;s.onerror=no;document.head.appendChild(s)}))).catch(()=>{}).then(()=>{let ok=false;try{ok=start(ctx)}catch(e){console.error(e)}if(!ok)ctx.onClose()});return true}
const api=window.P12Train={open:boarded,running:false,kit:{live,loadLive,loadVoice,rider,clock,chat,speech,mutes,words:{tidy,soften,contact:s=>CONTACT.test(s)},css:style}};
})();
