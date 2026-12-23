/* Platform 12: the study train, a shared 3D space riders walk around in first person while they study.
   Self-contained: its own canvas, scene and styles. index.html loads this file the first time someone boards and calls
   P12Train.open(ctx). ctx = {reduce, high, name, uid, app, url, note(now) -> ms asleep, off(), hm(mins), play(f,delay,dur,vol,type), rumble(v), onClose()}

   While someone rides, note() is called every second and off() once at the end: index.html turns that into study hours.

   Live part: Firebase Realtime Database (lib/firebase/rtdb.js), because it is not billed per update the way Firestore is.
   train/{number}/{uid} = {n: name, t: time boarded, s: which window this is, p: "x,z,heading,pose", c: {m: text, t: time sent}}.
   c is the rider's latest chat message. Each one replaces the one before, so no chat history is kept anywhere. Nothing else is shared.
   The database deletes a rider's entry by itself when their connection drops. Rules: database.rules.json.
   Trains 1 to 40 are study trains. Trains 51 to 90 are The Last Train: ride-live.js borrows the live part, the riders and the chat from here (api.kit). */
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
.st-r{display:flex;flex-direction:column;align-items:flex-end;gap:8px}
.st-b:hover{background:rgba(40,46,55,.95)}
.st-b.go{background:var(--am);border-color:var(--am);color:#0b0d10}.st-b.go:hover{filter:brightness(1.1)}
.st-hint{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);padding:11px 18px;border-radius:8px;background:rgba(10,12,16,.84);font-size:15px;line-height:1.4;text-align:center;pointer-events:none;transition:opacity .3s}
.st-tip{position:absolute;left:50%;top:calc(16px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(380px,calc(100vw - 32px));box-sizing:border-box;display:flex;gap:14px;align-items:center;padding:14px 14px 14px 18px;border-radius:10px;background:rgba(10,12,16,.94);border:1px solid rgba(255,207,110,.5);opacity:0;visibility:hidden;transition:opacity .4s,visibility .4s}
.st-tip.on{opacity:1;visibility:visible}
.st-tip div{flex:1;min-width:0}.st-tip b{display:block;font:600 16px/1.3 var(--F);color:#ffcf6e}.st-tip p{margin:4px 0 0;font-size:14px;line-height:1.45;color:#e4e6e8}
@media(max-width:900px){.st-tip{top:calc(250px + env(safe-area-inset-top,0px))}}
@media(max-width:900px) and (max-height:480px){.st-tip{top:58%;transform:translate(-50%,-50%)}}
.st-dot{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:rgba(255,255,255,.75);pointer-events:none}
.st-card{position:absolute;inset:0;overflow:auto;display:grid;padding:20px 16px;background:rgba(5,7,10,.6);cursor:default}
.st-card>div{margin:auto;width:min(500px,100%);background:#14171c;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:26px 28px}
.st-card h2{margin:0 0 10px;font-size:26px;font-weight:600;line-height:1.2;text-wrap:balance}
.st-card p{margin:0 0 14px;font-size:15px;line-height:1.5;color:#d5d7da}
.st-card dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:8px 14px;margin:0 0 16px;font-size:15px;align-items:baseline}
.st-card dt{font:500 14px/1.2 var(--N);color:#ffcf6e}.st-card dd{margin:0}
.st-row{display:flex;gap:10px;flex-wrap:wrap}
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
const M=(h,r,m,o)=>new T.MeshStandardMaterial(Object.assign({color:C(h),roughness:r==null?.7:r,metalness:m||0},o));
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=(c,rx,ry)=>{const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return window.P12GL.keep(t)};
let seed=12;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};const pick=a=>a[Math.floor(rnd()*a.length)];
const JF='"IBM Plex Sans JP","Noto Sans JP",sans-serif',EF='"IBM Plex Sans",sans-serif';
function rbox(w,h,d,r){r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:3,curveSegments:3});g.translate(0,0,-(d-2*r)/2);return g}
/* joins [geometry, colour] pairs into one geometry, so each moving body part is a single draw call */
function join(parts){const gs=parts.map(([g,c])=>[g.index?g.toNonIndexed():g,c&&C(c)]),n=gs.reduce((a,[g])=>a+g.attributes.position.count,0),col=!!parts[0][1];
  const p=new Float32Array(n*3),nr=new Float32Array(n*3),uv=new Float32Array(n*2),cl=col?new Float32Array(n*3):null;let i=0;
  gs.forEach(([g,c])=>{const k=g.attributes.position.count;p.set(g.attributes.position.array,i*3);nr.set(g.attributes.normal.array,i*3);uv.set(g.attributes.uv.array,i*2);if(col)for(let j=0;j<k;j++)cl.set([c.r,c.g,c.b],(i+j)*3);i+=k;g.dispose()});
  const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('normal',new T.BufferAttribute(nr,3));b.setAttribute('uv',new T.BufferAttribute(uv,2));if(col)b.setAttribute('color',new T.BufferAttribute(cl,3));return b}
function bake(g){g.updateMatrixWorld(true);const by=new Map();g.traverse(o=>{if(!o.isMesh)return;if(!by.has(o.material))by.set(o.material,[]);const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrixWorld);by.get(o.material).push([q])});
  const out=new T.Group();by.forEach((l,m)=>out.add(new T.Mesh(join(l),m)));g.traverse(o=>o.geometry&&o.geometry.dispose());return out}

/* ================= THE TRAIN: LAYOUT ================= */
/* Three carriages in a row along z. HW = half the inside width, HL = half a carriage's length, STEP = one carriage to the next. */
const HW=2,HL=8.5,STEP=18,CH=2.55,GW=.62,CARS=[-STEP,0,STEP],BAYS=[-5,-3,-1,1,3,5],STOOLS=[-4.8,-3.6,-2.4,-1.2,0,1.2,2.4,3.6,4.8];
const NAMES=[['Quiet booths','静かな席'],['Window desks','窓側の席'],['Night booths','夜の席']];
const SEATS=[],BLOCK=[];/* seats: {x,z,yaw,out: x to stand up at}. BLOCK: boxes you can't walk through */
CARS.forEach((cz,c)=>[-1,1].forEach(s=>{
  const box=(xa,xb,za,zb)=>BLOCK.push(s>0?[xa,xb,cz+za,cz+zb]:[-xb,-xa,cz+za,cz+zb]);
  if(c!==1)BAYS.forEach(b=>{box(.92,HW,b-1,b+1);[-1,1].forEach(k=>SEATS.push({x:s*1.42,z:cz+b+k*.70,yaw:k>0?0:PI,out:s*.62}))});
  else{box(1.50,HW,-5.9,5.9);STOOLS.forEach(z=>{box(.98,1.42,z-.2,z+.2);SEATS.push({x:s*1.16,z:cz+z,yaw:-s*PI/2,out:s*.70})})}}));
const RAD=.2,END=STEP+HL-.3;
function free(x,z){const lz=Math.abs(z-CARS.reduce((a,c)=>Math.abs(c-z)<Math.abs(a-z)?c:a));
  if(Math.abs(z)>END||Math.abs(x)>HW-RAD-.03)return false;if(lz>HL-RAD-.05&&Math.abs(x)>GW-RAD)return false;
  return!BLOCK.some(b=>x>b[0]-RAD&&x<b[1]+RAD&&z>b[2]-RAD&&z<b[3]+RAD)}

/* ================= THE TRAIN: MODEL ================= */
function carriage(c,m){const g=new T.Group(),add=(geo,mt,x,y,z)=>{const e=new T.Mesh(geo,mt);e.position.set(x,y,z);g.add(e);return e},B=(w,h,d,mt,x,y,z,r)=>add(r?rbox(w,h,d,r):new T.BoxGeometry(w,h,d),mt,x,y,z),lounge=c===1;
  const fl=add(new T.PlaneGeometry(HW*2,HL*2),lounge?m.floor2:m.floor,0,0,0);fl.rotation.x=-PI/2;
  /* ceiling, light strips, slats */
  B(HW*2,.05,HL*2,m.wall,0,CH+.02,0);B(1.5,.04,HL*2-1,m.wood,0,CH-.03,0);[-1,1].forEach(s=>{B(.07,.03,HL*2-1.2,m.light,s*.82,CH-.02,0);B(.07,.05,HL*2,m.wood,s*(HW-.05),CH-.05,0)});
  for(let z=-7;z<=7;z+=2)B(.10,.02,.9,m.light,0,CH-.055,z);
  const EDGE=[-6,-4,-2,0,2,4,6];
  [-1,1].forEach(s=>{const X=s*(HW+.03);
    B(.06,.84,12.4,m.low,X,.42,0);B(.06,.62,HL*2,m.wall,X,2.25,0);B(.09,.035,12.2,m.wood,X-s*.03,.86,0);
    EDGE.forEach(z=>B(.07,1.12,.24,m.wall,X,1.40,z));[-HL+.09,HL-.09].forEach(z=>B(.06,1.96,.6,m.wall,X,.98,z));
    /* doors by each end */
    [-7.2,7.2].forEach(z=>{B(.10,.05,1.7,m.metal,X-s*.02,1.96,z);[-1,1].forEach(k=>{B(.09,1.94,.12,m.metal,X-s*.01,.97,z+k*.80);const dz=z+k*.37;B(.04,.80,.72,m.door,X,.40,dz);B(.04,.20,.72,m.door,X,1.85,dz);B(.04,.96,.09,m.door,X,1.28,dz-.315);B(.04,.96,.09,m.door,X,1.28,dz+.315)});B(.05,1.94,.018,m.dark,X-s*.005,.97,z);B(.30,.006,1.4,m.yellow,s*(HW-.17),.004,z)});
    /* luggage rack with a few bags */
    for(let r=0;r<4;r++){const q=add(new T.CylinderGeometry(.011,.011,12,8),m.metal,s*(HW-.06-r*.11),2.02,0);q.rotation.x=PI/2}EDGE.forEach(z=>B(.42,.025,.025,m.metal,s*(HW-.21),2.005,z));
    for(let i=0;i<3;i++){const z=-5+rnd()*10;B(.30,.20+rnd()*.08,.42+rnd()*.2,pick([m.bagA,m.bagB,m.bagC]),s*(HW-.24),2.16,z,.06)}
    if(!lounge)BAYS.forEach((b,i)=>{
      const f=m.seat[c?1:0];
      [-1,1].forEach(k=>{B(1.04,.14,.50,f,s*1.45,.41,b+k*.70,.05);B(1.04,.34,.40,m.dark,s*1.47,.17,b+k*.72);const bk=B(1.04,.78,.12,f,s*1.45,.84,b+k*.92,.05);bk.rotation.x=k*.07;B(.06,.86,.24,m.wood,s*.93,.74,b+k*.88,.02)});
      B(.95,.045,.62,m.wood,s*1.50,.735,b,.015);B(.05,.72,.10,m.metal,s*1.30,.36,b);
      /* a lamp and somebody's things on each table */
      lamp(s*1.80,.757,b);if(rnd()<.7)books(s*(1.28+rnd()*.12),.757,b+(rnd()-.5)*.24);if(rnd()<.6)mug(s*1.12,.757,b+(rnd()<.5?-.2:.2))});
    else{B(.50,.05,11.8,m.wood,s*1.75,.755,0,.015);for(let z=-5.4;z<=5.5;z+=1.8)B(.05,.74,.06,m.metal,s*1.60,.37,z);
      STOOLS.forEach((z,i)=>{const st=add(new T.CylinderGeometry(.21,.20,.10,24),m.seat[2],s*1.16,.43,z);add(new T.CylinderGeometry(.03,.03,.36,12),m.metal,s*1.16,.2,z);add(new T.CylinderGeometry(.17,.19,.03,24),m.metal,s*1.16,.015,z);const bk=B(.07,.26,.36,m.seat[2],s*.97,.66,z,.03);bk.rotation.z=s*.1;B(.03,.26,.05,m.metal,s*.99,.48,z);
        if(i%2===0)lamp(s*1.86,.78,z+.6);if(rnd()<.55)books(s*1.72,.78,z+(rnd()-.5)*.3);if(rnd()<.5)mug(s*1.60,.78,z+.3)})}});
  function lamp(x,y,z){add(new T.CylinderGeometry(.055,.065,.02,20),m.brass,x,y+.01,z);add(new T.CylinderGeometry(.009,.009,.2,8),m.brass,x,y+.11,z);add(new T.CylinderGeometry(.045,.085,.11,24,1,true),m.shade,x,y+.24,z);const q=add(new T.PlaneGeometry(.85,.62),m.glow,x-Math.sign(x)*.12,y+.004,z);q.rotation.x=-PI/2;if(lounge)q.scale.set(.55,1.5,1)}
  function books(x,y,z){let h=0;const n=1+Math.floor(rnd()*3);for(let i=0;i<n;i++){const t=.022+rnd()*.022,b=B(.17,t,.23,pick([m.bagA,m.bagB,m.bagC,m.paper]),x,y+h+t/2,z,.004);b.rotation.y=(rnd()-.5)*.7;h+=t}}
  function mug(x,y,z){add(new T.CylinderGeometry(.036,.031,.085,18),m.paper,x,y+.043,z)}
  /* end walls with an open doorway */
  [-1,1].forEach(e=>{const z=e*(HL-.03),last=(c===0&&e<0)||(c===2&&e>0),w=HW-GW;[-1,1].forEach(s=>{B(w,CH,.08,m.low,s*(GW+w/2),CH/2,z);B(.06,2.06,.14,m.wood,s*(GW+.01),1.03,z)});B(GW*2+.1,CH-2.06,.08,m.low,0,2.06+(CH-2.06)/2,z);B(GW*2+.14,.06,.14,m.wood,0,2.08,z);
    if(last)B(GW*2,2.06,.05,m.door,0,1.03,z);else{[-1,1].forEach(s=>B(.05,2.1,1.0,m.dark,s*(GW+.03),1.05,e*(HL+.25)));B(1.3,.05,1.0,m.dark,0,2.12,e*(HL+.25));const f=add(new T.PlaneGeometry(1.3,1.0),m.dark2,0,.002,e*(HL+.25));f.rotation.x=-PI/2}
    /* plants in the corners by the end wall */
    [-1,1].forEach(s=>{const x=s*1.02,pz=e*(HL-.24);add(new T.CylinderGeometry(.13,.10,.24,18),m.paper,x,.12,pz);for(let i=0;i<9;i++){const l=add(new T.ConeGeometry(.045,.5+rnd()*.25,5),m.leaf,x+(rnd()-.5)*.08,.46,pz+(rnd()-.5)*.08);l.rotation.set((rnd()-.5)*.8,rnd()*6,(rnd()-.5)*.8)}})});
  const o=bake(g);o.position.z=CARS[c];return o}

/* ================= RIDERS ================= */
/* Everyone's look comes from their account id, so a rider looks the same to everybody and on every visit. */
const TOPS=['#e2483d','#2f7fd6','#2f9d6a','#f0a429','#8a5bd6','#e0669b','#2aa5b5','#d8d9dc','#4a5568','#c2703d'],LEGS=['#26365c','#37404d','#4a3b2f','#23262c','#5b6675'],SKIN=['#c68a62','#a96f4b','#d9a17c','#8d5a3b','#edc3a0','#6f4630'],HAIR=['#17110f','#2b1c15','#4a2f20','#1d1a22','#6b4a33'];
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
let skinM=null;
function rider(id){const h=hash(id),at=(a,k)=>a[Math.floor(h/k)%a.length],top=at(TOPS,1),leg=at(LEGS,11),skin=at(SKIN,67),hair=at(HAIR,401),style=Math.floor(h/2011)%5,phones=Math.floor(h/10007)%3===0;
  skinM=skinM||new T.MeshStandardMaterial({vertexColors:true,roughness:.7});
  const at3=(g,x,y,z,rx,ry,rz)=>{if(rx||ry||rz)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx||0,ry||0,rz||0)));g.translate(x,y,z);return g};
  const root=new T.Group(),body=new T.Group();root.add(body);const part=(p,x,y,z)=>{const e=new T.Mesh(join(p),skinM);e.position.set(x,y,z);body.add(e);return e};
  const legs=[-1,1].map(s=>part([[at3(rbox(.22,.56,.24,.05),0,-.27,0),leg],[at3(rbox(.225,.12,.32,.045),0,-.62,.035),'#f1f0ec']],s*.12,.68,0));
  part([[at3(rbox(.48,.62,.27,.07),0,0,0),top],[at3(rbox(.18,.10,.20,.03),0,.32,0),skin],[at3(rbox(.085,.085,.02,.006),.12,.13,.133),'#ffb627']],0,.97,0);
  const arms=[-1,1].map(s=>part([[at3(rbox(.165,.42,.20,.06),0,-.17,0),top],[at3(rbox(.15,.17,.18,.055),0,-.42,0),skin]],s*.325,1.21,0));
  const ink='#1a1412',hp=[[at3(rbox(.35,.35,.33,.10),0,0,0),skin]];
  [-1,1].forEach(s=>{hp.push([at3(new T.SphereGeometry(.026,12,10).scale(.85,1.3,.4),s*.078,.015,.163),ink],[at3(new T.SphereGeometry(.007,6,6),s*.078+.007,.028,.174),'#ffffff'])});
  hp.push([at3(new T.TorusGeometry(.045,.007,6,14,PI*.8),0,-.055,.163,0,0,PI*1.1),ink]);
  hp.push([at3(rbox(.385,.15,.37,.07),0,.135,-.012),hair],[at3(rbox(.385,.24,.15,.06),0,.05,-.115),hair]);
  if(style===1)hp.push([at3(rbox(.41,.40,.20,.08),0,-.03,-.10),hair]);
  if(style===2)hp.push([at3(new T.SphereGeometry(.095,14,12),0,.24,-.08),hair]);
  if(style===3)hp.push([at3(rbox(.12,.40,.11,.05),0,-.10,-.225,.18),hair]);
  if(style===4)hp.push([at3(rbox(.40,.12,.40,.06),0,.175,-.01),top],[at3(rbox(.30,.03,.20,.012),0,.125,.24),top]);
  if(phones)hp.push([at3(new T.TorusGeometry(.215,.017,8,24,PI),0,.03,0),'#24272d'],[at3(rbox(.06,.14,.12,.025),-.205,.0,0),'#f0a429'],[at3(rbox(.06,.14,.12,.025),.205,.0,0),'#f0a429']);
  const head=part(hp,0,1.49,0);
  const st={ph:h%7,sit:0,hy:0,yaw:0,jump:1};
  /* bodyYaw: way the body points. headYaw: way the rider looks. Both in the camera's convention, so the model turns half a circle. */
  function pose(dt,t,o){st.sit+=((o.sit?1:0)-st.sit)*Math.min(1,dt*9);const w=clamp(o.speed/2.1,0,1.5);st.ph+=dt*(2+w*5.5)*(w>.05?1:0);const sw=w>.05?Math.sin(st.ph)*.62*Math.min(1,w):0,k=st.sit;
    st.yaw+=turn(st.yaw,o.bodyYaw)*Math.min(1,dt*12);root.rotation.y=st.yaw+PI;if(st.jump<1)st.jump=Math.min(1,st.jump+dt/JUMP);
    body.position.y=lerp(Math.abs(Math.cos(st.ph))*(w>.05?.025:0),-.10,k)+4*JH*st.jump*(1-st.jump);
    legs.forEach((l,i)=>{const s=i?1:-1;l.rotation.x=lerp(sw*s,-PI/2+.02,k)});
    arms.forEach((a,i)=>{const s=i?1:-1;a.rotation.x=lerp(-sw*s,-1.12+Math.sin(t*1.7+i*2+st.ph)*.03,k);a.rotation.z=lerp(s*.05,-s*.10,k)});
    const hy=clamp(turn(st.yaw,o.headYaw),-1.2,1.2);st.hy+=(hy-st.hy)*Math.min(1,dt*10);head.rotation.set(lerp(Math.sin(t*1.3+st.ph)*.015,.12,k),st.hy,0)}
  return{root,pose,st,top:()=>root.position.y+body.position.y+1.80,dispose(){root.traverse(e=>e.geometry&&e.geometry.dispose())}}}
const JUMP=.55,JH=.42;

/* ================= THE CITY OUTSIDE ================= */
function skyline(kind){const W=2048,H=512,[c,x]=cvs(W,H),near=kind===2,mid=kind===1;let X=0;
  while(X<W-10){const w=Math.min(W-X,[34,90,150][kind]+rnd()*[46,90,160][kind]),h=H*(near?.4+rnd()*.5:mid?.35+rnd()*.6:.25+rnd()*rnd()*.7),y=H-h;
    if(near&&rnd()<.25){X+=w*.6;continue}
    x.fillStyle=pick([['#0e1a28','#101e2d'],['#121a24','#19202a'],['#1b2129','#262320','#1d2624']][kind]);x.fillRect(X,y,w,h);
    const cw=[6,13,26][kind],ch=[8,17,34][kind];
    for(let yy=y+ch*.6;yy<H-ch;yy+=ch)for(let xx=X+cw*.4;xx<X+w-cw;xx+=cw)if(rnd()<.38){x.globalAlpha=.35+rnd()*.65;x.fillStyle=rnd()<.68?pick(['#ffd79a','#ffe9c4','#ffc36e']):pick(['#cfe8ff','#9fd2ff']);x.fillRect(xx,yy,cw*.6,ch*.55)}
    x.globalAlpha=1;
    if(near&&rnd()<.7){const col=pick(['#ff4d6d','#4de1ff','#ffb238','#5dff9a','#b98bff']),wd=pick(['夜食','ホテル','珈琲','本屋','ラーメン','24H']);x.save();x.shadowColor=col;x.shadowBlur=22;x.fillStyle=col;x.font='700 34px '+JF;x.textAlign='center';const nx=X+24+rnd()*(w-48);[...wd].forEach((k,i)=>x.fillText(k,nx,y+44+i*38));x.restore()}
    X+=w+(near?6+rnd()*50:2)}
  return tex(c)}

/* ================= LIVE RIDERS ================= */
const FULL=16;/* riders per train; the next person starts a new train */
let latest=null;/* the newest live connection: an older one that is still saying goodbye must not cut it off */
const BEAT=200;/* ms between position updates while moving. Nothing is sent while someone sits still. */
function live(ctx,on,o){
  const{from,to,full}=o||{from:1,to:40,full:FULL};
  const F=window.FBRT,db=F.open(ctx.app,ctx.url),sid=Math.random().toString(36).slice(2,10),subs=[],S={live:false,offset:0,joined:0,sent:'',at:0,over:false};
  let room=0,mine=null,last='';
  const val=(first)=>({n:ctx.name,t:first||!S.joined?F.serverTimestamp():S.joined,s:sid,p:last});
  async function board(){/* first train with a free place */
    if(!room)for(let r=from;r<=to;r++){const sn=await F.get(F.ref(db,'train/'+r));if(S.over)return;let n=0;sn.forEach(c=>{if(c.key!==ctx.uid)n++});if(n<full||r===to){room=r;break}}
    mine=F.ref(db,'train/'+room+'/'+ctx.uid);await F.onDisconnect(mine).remove();if(S.over)return;
    /* after a dropped connection the original boarding time is kept, unless the ride is too old for the rules */
    try{await F.set(mine,val())}catch(e){if(!S.joined)throw e;await F.set(mine,val(true))}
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
    /* time the device was asleep does not count as time on board */
    skip(ms){if(!S.joined)return;S.joined=Math.min(Date.now()+S.offset,S.joined+ms);if(S.live)F.set(F.ref(db,'train/'+room+'/'+ctx.uid+'/t'),S.joined).catch(()=>{})},
    /* resolves once the database has taken the message, which every other rider then gets */
    say(m){return S.live?F.set(F.ref(db,'train/'+room+'/'+ctx.uid+'/c'),{m,t:F.serverTimestamp()}):Promise.reject(new Error('offline'))}}}
const loadLive=()=>window.FBRT?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/firebase/rtdb.js';s.onload=ok;s.onerror=()=>{s.remove();no(new Error('load'))};document.head.appendChild(s)});
const loadVoice=()=>window.P12Voice?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='voice.js?v=16';s.onload=ok;s.onerror=()=>{s.remove();no(new Error('load'))};document.head.appendChild(s)});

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
  const box=$('div','ch'),log=$('ol'),note=$('p','ch-p'),form=$('form','','<input maxlength="'+LINE+'" aria-label="Message to the riders on this train" placeholder="Say something" autocomplete="off" enterkeyhint="send"><button class="ch-b go">Send</button>'),foot=$('div','ch-f','<button class="ch-b sm" type="button">Close</button><button class="ch-b sm" type="button">Turn chat off</button><button class="ch-b sm" type="button">Unmute everyone</button>'),
    btn=$('button','ch-b'),inp=form.firstChild,[bX,bOff,bUn]=foot.children;
  const TIP='Press a name to mute or report someone. Never share where you live or your contact details.';
  log.setAttribute('role','log');note.setAttribute('role','status');btn.type='button';box.append(log,note,form,foot);(o.touch?o.bar:box).append(btn);root.appendChild(box);
  const seen=new Map(),timers=new Map();let off=keep.get('off',false),ready=false,show=true,isOpen=false,relock=false,sentAt=-1e9,busy=false,noteT=0;
  function draw(){box.hidden=!ready||!show;btn.hidden=!ready||!show||isOpen;box.classList.toggle('open',isOpen);note.hidden=form.hidden=foot.hidden=!isOpen;log.hidden=off;btn.innerHTML=(off?'Turn chat on':'Chat')+(o.touch?'':'<kbd>T</kbd>');bUn.hidden=!mutes.list().length}
  function tell(t){clearTimeout(noteT);note.textContent=t||TIP;if(t)noteT=setTimeout(()=>tell(''),6000)}
  function bubble(id,t){clearTimeout(timers.get(id));timers.delete(id);o.bubble(id,t);if(t)timers.set(id,setTimeout(()=>{timers.delete(id);o.bubble(id,null)},5000+t.length*60))}
  function add(id,name,text){const li=$('li',id?'':'me'),n=$(id?'button':'b');n.textContent=name;if(id){n.type='button';n.title='Mute or report';li.dataset.id=id;n.onclick=()=>acts(li,id,name,text)}li.append(n,document.createTextNode(text));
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
  function send(){const t=tidy(inp.value),at=performance.now();if(busy)return;if(!t){close(true);return}
    if(CONTACT.test(t)){tell("Links, phone numbers, emails and usernames can't be sent here.");return}
    if(at-sentAt<CHATGAP){tell('One moment. You are sending too quickly.');return}
    busy=true;sentAt=at;o.send(t).then(()=>{busy=false;add('',o.me,soften(t));inp.value='';if(!o.touch&&isOpen)close(true)},e=>{busy=false;tell(/permission/i.test((e&&(e.code||e.message))||'')?"That message wasn't accepted. Wait a moment and try again.":"You're not connected to the other riders right now.")})}
  form.onsubmit=e=>{e.preventDefault();send()};btn.onclick=open;bX.onclick=()=>close(true);
  bOff.onclick=()=>{off=true;keep.set('off',true);[...timers.keys()].forEach(id=>bubble(id,null));log.textContent='';close(true)};
  bUn.onclick=()=>{mutes.list().forEach(mutes.remove);tell('Nobody is muted now.');inp.focus()};
  /* a click anywhere else puts the chat away; what was typed stays */
  const out=e=>{if(isOpen&&!box.contains(e.target))close(false)};root.addEventListener('pointerdown',out,true);
  const unsub=mutes.on((id,on)=>{if(on){bubble(id,null);[...log.children].forEach(e=>{if(e.dataset.id===id)e.remove()})}draw()});
  draw();
  return{get open(){return isOpen},close,
    /* every change to a rider comes through here, so the same message can arrive many times */
    got(id,name,c){if(!c||typeof c.m!=='string'||typeof c.t!=='number'||seen.get(id)>=c.t)return;seen.set(id,c.t);if(off||mutes.has(id)||o.now()-c.t>10000)return;
      const t=tidy(c.m);if(!t||CONTACT.test(t))return;const s=soften(t);add(id,name,s);bubble(id,s);if(o.sound)o.sound()},
    ready(on){if(ready===on)return;ready=on;if(!on)close(false);draw()},show(on){if(show===on)return;if(!on)close(false);show=on;draw()},
    key(e,free){if(isOpen&&box.contains(e.target)){if(e.key==='Tab')return false;e.stopImmediatePropagation();if(e.key==='Escape'&&!e.isComposing){e.preventDefault();close(true)}return true}
      if(free&&ready&&show&&e.code==='KeyT'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();e.stopImmediatePropagation();open();return true}return false},
    stop(){unsub();timers.forEach(clearTimeout);timers.clear();clearTimeout(noteT);root.removeEventListener('pointerdown',out,true)}}}
/* what somebody says, shown above their name tag */
function speech(tag,t){let p=tag.querySelector('.ch-say');if(!t){if(p)p.remove();return 0}if(!p){p=$('p','ch-say');tag.prepend(p)}p.textContent=t;return p.offsetHeight+6}

/* ================= THE HONESTY REMINDER ================= */
/* A small note that comes up now and then during a ride. It never pauses the ride, takes the mouse or changes anyone's study hours. */
const TIPEVERY=25*6e4,TIPSTAY=15000;/* ms between two, and ms each one stays up */
const TIPS=[
  ['Keep it honest','Please stay on the study train only while you are studying. Your time here counts on the leaderboard.'],
  ['No cheating, please','Hours only mean something if you really studied them. Taking a long break? Hop off and come back after.'],
  ['This train is for studying','If you have stopped studying, please get off for now. There will always be a seat when you come back.'],
  ['Be fair to the other riders','They are working for their hours too. If you are studying, great, keep going!']];

/* ================= ON BOARD ================= */
let open=null;
const clock=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s/60)%60,p=n=>String(n).padStart(2,'0');return h?h+':'+p(m)+':'+p(s%60):m+':'+p(s%60)};
function start(ctx){
  if(open)return true;if(!T||!T.ExtrudeGeometry)return false;
  let cv=$('canvas'),R=null,ready=false,easy=0;
  /* gl.js replaces the renderer and its canvas whenever the browser takes the graphics away. The ride and its clock go on meanwhile. */
  const gfx=window.P12GL({canvas:cv,opts:{antialias:true,powerPreference:'high-performance'},down(){R=null},up(r,c){R=r;cv=c;if(ready)dress()}});
  if(!gfx||!gfx.R){if(gfx)gfx.stop();return false}
  style();
  seed=12;const reduce=ctx.reduce,back=document.activeElement,touch=matchMedia('(pointer:coarse)').matches;
  let PR=Math.min(devicePixelRatio||1,ctx.high?1.5:1);
  const root=$('div','st');root.tabIndex=-1;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Study train');
  const tags=$('div','st-tags'),dot=$('div','st-dot'),top=$('div','st-top'),me=$('div','st-me'),hint=$('div','st-hint'),bLeave=$('button','st-b','Leave train'),bSit=$('button','st-b st-touch','Sit'),tip=$('div','st-tip','<div role="status"></div><button class="st-b" type="button">OK</button>');dot.hidden=true;hint.setAttribute('aria-live','polite');
  me.innerHTML='<div class="t"><span>0:00</span><small>on board</small></div><i class="st-m"><u></u></i><p class="s" role="status"></p><ul hidden></ul>';
  const myT=me.querySelector('.t span'),myBar=me.querySelector('u'),stat=me.querySelector('.s'),list=me.querySelector('ul');
  const right=$('div','st-r');right.append(bLeave);top.append(me,right);root.append(cv,tags,dot,top,hint,bSit,tip);document.body.appendChild(root);
  const talk=chat(root,{touch,bar:right,me:ctx.name,now:()=>now(),send:t=>net?net.say(t):Promise.reject(new Error('offline')),report:ctx.report,bubble(id,t){const o=others.get(id);if(o)o.bh=speech(o.tag,t)}});

  /* ---- scene ---- */
  const sc=new T.Scene();sc.background=C('#0a1420');const cam=new T.PerspectiveCamera(70,1,.06,400);cam.rotation.order='YXZ';
  function mirror(){const e=new T.Scene(),lm=new T.MeshBasicMaterial();lm.color.setRGB(6,5.2,4);[-1,1].forEach(s=>{const b=new T.Mesh(new T.BoxGeometry(.3,.1,9),lm);b.position.set(s*1.2,2.6,0);e.add(b)});e.add(new T.Mesh(new T.BoxGeometry(8,6,12),new T.MeshBasicMaterial({color:new T.Color(.24,.20,.16),side:T.BackSide})));const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(e,.03).texture;pm.dispose()}
  /* everything a new renderer needs */
  function dress(){R.setPixelRatio(PR);R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;mirror();easy=performance.now()+3000;if(ready)rs()}
  dress();
  sc.add(new T.HemisphereLight(C('#ffe6c4'),C('#5a4c42'),.42));const key=new T.DirectionalLight(C('#ffe3bd'),.62);key.position.set(.8,5,1.4);sc.add(key);
  /* floors, with soft shade painted under the seats instead of real shadows */
  const floor=(a,b,lounge)=>{const[c,x]=cvs(512,2176),px=128;for(let i=0;i<16;i++){const w=32;for(let y=-rnd()*300;y<2176;){const l=200+rnd()*260;x.fillStyle=pick(a);x.fillRect(i*w,y,w-1,l-1);x.fillStyle='rgba(0,0,0,.05)';for(let k=0;k<4;k++)x.fillRect(i*w+rnd()*28,y,1,l);y+=l}}
    x.fillStyle=b;x.fillRect(256-.62*px,0,1.24*px,2176);x.fillStyle='rgba(255,255,255,.10)';[-.58,.55].forEach(k=>x.fillRect(256+k*px,0,4,2176));for(let i=0;i<9000;i++){x.fillStyle=rnd()<.5?'rgba(0,0,0,.09)':'rgba(255,255,255,.05)';x.fillRect(256-.62*px+rnd()*1.24*px,rnd()*2176,2,2)}
    const sh=(x0,x1,z0,z1)=>[-1,1].forEach(s=>{x.save();x.filter='blur(12px)';x.fillStyle='rgba(8,5,3,.55)';const u=v=>256+s*v*px;x.fillRect(Math.min(u(x0),u(x1)),(z0+HL)*px,(x1-x0)*px,(z1-z0)*px);x.restore()});
    if(lounge)sh(1.0,2.1,-5.9,5.9);else sh(.96,2.1,-6,6);return new T.MeshStandardMaterial({map:tex(c),roughness:.62})};
  const cloth=(bg,a,b)=>{const[c,x]=cvs(128,128);x.fillStyle=bg;x.fillRect(0,0,128,128);for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?a:'rgba(0,0,0,.10)';x.fillRect(i*16,j*16,16,16);if((i*3+j*5)%11===0){x.fillStyle=b;x.fillRect(i*16+6,j*16+6,4,4)}}return new T.MeshStandardMaterial({map:tex(c,2.2,2.2),roughness:.95})};
  const[gc,gx]=cvs(128,128),gg=gx.createRadialGradient(64,64,4,64,64,64);gg.addColorStop(0,'rgba(255,205,130,.62)');gg.addColorStop(.5,'rgba(255,180,90,.20)');gg.addColorStop(1,'rgba(255,170,80,0)');gx.fillStyle=gg;gx.fillRect(0,0,128,128);
  const mats={floor:floor(['#7b5a3e','#85634a','#73523a','#8a6848'],'#3a2f3d'),floor2:floor(['#8c7558','#947d60','#846d52'],'#2f4344',true),wall:M('#e6dcc8',.7),low:M('#c9b393',.75),wood:M('#8a5a36',.5),metal:M('#cfd2d6',.28,1),brass:M('#c79a4b',.3,.9),door:M('#b9bdc2',.4,.6),dark:M('#2a2c31',.85),dark2:M('#4a4d54',.8),yellow:M('#f2b51d',.7),paper:M('#efe9db',.75),leaf:M('#3f7a4a',.8),bagA:M('#b5472f',.85),bagB:M('#2f5d8a',.85),bagC:M('#4d6b45',.85),
    seat:[cloth('#1f6a60','rgba(255,255,255,.06)','rgba(255,196,84,.6)'),cloth('#33406f','rgba(255,255,255,.06)','rgba(255,150,170,.6)'),M('#b8622f',.8)],
    light:new T.MeshBasicMaterial({color:new T.Color(3,2.6,2)}),shade:new T.MeshBasicMaterial({color:new T.Color(1.9,1.25,.62),side:T.DoubleSide}),glow:new T.MeshBasicMaterial({map:tex(gc),transparent:true,depthWrite:false,blending:T.AdditiveBlending})};
  CARS.forEach((z,i)=>sc.add(carriage(i,mats)));
  /* signs over each doorway */
  CARS.forEach((cz,i)=>[-1,1].forEach(e=>{const[c,x]=cvs(768,144);x.fillStyle='#101419';x.fillRect(0,0,768,144);x.fillStyle='#ffb627';x.fillRect(0,0,120,144);x.fillStyle='#101419';x.font='700 92px '+EF;x.textAlign='center';x.fillText(i+1,60,105);x.textAlign='left';x.fillStyle='#fff';x.font='600 56px '+EF;x.fillText(NAMES[i][0],150,66);x.fillStyle='#ffcf6e';x.font='500 38px '+JF;x.fillText(NAMES[i][1],150,118);
    const p=new T.Mesh(new T.PlaneGeometry(1.45,.272),new T.MeshBasicMaterial({map:tex(c),toneMapped:false}));p.position.set(0,2.30,cz+e*(HL-.085));p.rotation.y=e>0?PI:0;sc.add(p)}));
  /* a screen at each end of the train: the time and how many people are studying */
  const[bc,bx]=cvs(512,384),boardT=tex(bc);[-1,1].forEach(e=>{const p=new T.Mesh(new T.PlaneGeometry(.92,.69),new T.MeshBasicMaterial({map:boardT,toneMapped:false}));p.position.set(0,1.50,e*(STEP+HL-.065));p.rotation.y=e>0?PI:0;sc.add(p)});
  function screen(){bx.fillStyle='#0e1217';bx.fillRect(0,0,512,384);bx.fillStyle='#ffb627';bx.fillRect(0,0,512,10);bx.textAlign='center';bx.fillStyle='#fff';bx.font='600 118px '+EF;bx.fillText(new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false}),256,160);const n=others.size+1;bx.fillStyle='#ffcf6e';bx.font='500 44px '+EF;bx.fillText(n===1?'1 rider studying':n+' riders studying',256,250);bx.fillStyle='#aeb6c0';bx.font='500 34px '+JF;bx.fillText('自習列車 · ノンストップ',256,320);boardT.needsUpdate=true}
  /* window glass with rain */
  {const[c,x]=cvs(512,256);for(let i=0;i<110;i++){const a=rnd()*512,b=rnd()*256,l=10+rnd()*40,g=x.createLinearGradient(a,b,a+l,b+l*.35);g.addColorStop(0,'rgba(200,225,240,0)');g.addColorStop(1,'rgba(215,235,250,.4)');x.strokeStyle=g;x.lineWidth=.8+rnd();x.beginPath();x.moveTo(a,b);x.lineTo(a+l,b+l*.35);x.stroke()}
    var rainT=tex(c,10,1);const mt=new T.MeshBasicMaterial({map:rainT,transparent:true,depthWrite:false,opacity:.7,side:T.DoubleSide}),g=new T.Group();CARS.forEach(z=>[-1,1].forEach(s=>{const p=new T.Mesh(new T.PlaneGeometry(HL*2,1.16),mt);p.rotation.y=-s*PI/2;p.position.set(s*(HW+.045),1.40,z);g.add(p)}));sc.add(bake(g))}
  const outs=[];
  {const[c,x]=cvs(16,256),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#050a12');g.addColorStop(.62,'#12304a');g.addColorStop(1,'#33566b');x.fillStyle=g;x.fillRect(0,0,16,256);const mt=new T.MeshBasicMaterial({map:tex(c),toneMapped:false,depthWrite:false});[-1,1].forEach(s=>{const p=new T.Mesh(new T.PlaneGeometry(800,120),mt);p.rotation.y=-s*PI/2;p.position.set(s*150,28,0);p.renderOrder=-20;sc.add(p)});
    [[0,700,46,120,10,170,.75],[1,400,32,48,5,105,.95],[2,240,17,17,0,62,1.15]].forEach(([k,w,h,x,y,wrap,tint])=>{const t=skyline(k);[-1,1].forEach(s=>{const m=t.clone();m.needsUpdate=true;m.wrapS=T.RepeatWrapping;m.repeat.set(w/wrap,1);const q=new T.MeshBasicMaterial({map:m,transparent:true,alphaTest:.02,depthWrite:false,toneMapped:false});q.color.setScalar(tint);const p=new T.Mesh(new T.PlaneGeometry(w,h),q);p.rotation.y=-s*PI/2;p.position.set(s*x,y,0);p.renderOrder=-x/10;sc.add(p);outs.push({m,s,wrap,off:s*.37})})})}
  /* a soft round shade under each rider's feet */
  const[sc1,sx1]=cvs(64,64),sg=sx1.createRadialGradient(32,32,2,32,32,32);sg.addColorStop(0,'rgba(0,0,0,.5)');sg.addColorStop(1,'rgba(0,0,0,0)');sx1.fillStyle=sg;sx1.fillRect(0,0,64,64);const blobG=new T.PlaneGeometry(.85,.85),blobM=new T.MeshBasicMaterial({map:tex(sc1),transparent:true,depthWrite:false});

  /* ---- you ---- */
  const p={x:(Math.random()-.5)*.7,z:7.4+Math.random()*.6,y:0,vx:0,vz:0,vy:0,yaw:0,pitch:-.04,seat:null,eye:1.52,speed:0,bob:0};
  const keys={};let paused=true,card=null,wokeAt=0,hintT=0;
  function setHint(t,s){hint.textContent=t;hint.style.opacity=t?1:0;hintT=s||0}
  const seatTaken=s=>[...others.values()].some(o=>o.sit&&Math.hypot(o.to[0]-s.x,o.to[1]-s.z)<.35);
  function nearSeat(){let b=null,bd=1.5;for(const s of SEATS){const dx=s.x-p.x,dz=s.z-p.z,d=Math.hypot(dx,dz);if(d>1.5)continue;const f=(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)/(d||1),v=d-f*.55;if(v<bd&&!seatTaken(s)){bd=v;b=s}}return b}
  function sit(){if(paused)return;if(p.seat){stand();return}const s=nearSeat();if(!s){setHint(SEATS.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<1.5)?'That seat is taken. Try the next one.':'Walk up to a seat first.',3);return}
    p.seat=s;p.x=s.x;p.z=s.z;p.y=p.vy=0;p.yaw=s.yaw;p.pitch=-.12;bSit.textContent='Stand up';ctx.play(170,0,.12,.05);setHint(touch?'You are seated. Your time counts while this page is open.':'You are seated. Your time keeps counting, even if you switch to another tab. Press E to stand up.',7)}
  function stand(){const s=p.seat;p.seat=null;bSit.textContent='Sit';p.x=s.out;p.z=s.z;setHint('')}
  function step(dt){
    let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),run=keys.ShiftLeft||keys.ShiftRight;if(stick){f=-stick.y;r=stick.x;run=Math.hypot(f,r)>.95}
    const l=Math.hypot(f,r);if(l>1){f/=l;r/=l}
    if(p.seat){if(l>.3&&!paused)stand();else{p.speed=0;return}}
    const v=paused?0:run?3.7:2.2,sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),tx=(-sn*f+cs*r)*v,tz=(-cs*f-sn*r)*v,k=Math.min(1,dt*12);p.vx=lerp(p.vx,tx,k);p.vz=lerp(p.vz,tz,k);
    const ox=p.x,oz=p.z;if(free(p.x+p.vx*dt,p.z))p.x+=p.vx*dt;else p.vx=0;if(free(p.x,p.z+p.vz*dt))p.z+=p.vz*dt;else p.vz=0;
    p.speed=Math.hypot(p.x-ox,p.z-oz)/Math.max(dt,.001);
    if(p.y>0||p.vy>0){p.vy-=8*JH/JUMP/JUMP*dt;p.y+=p.vy*dt;if(p.y<=0){p.y=p.vy=0}}}
  const jump=()=>{if(!paused&&!p.seat&&!p.y)p.vy=4*JH/JUMP};

  /* ---- everybody else ---- */
  const others=new Map(),V=new T.Vector3();let net=null,state='wait',t0=0;
  const parse=s=>{const a=String(s).split(',').map(Number);return a.length===4&&a.every(Number.isFinite)?[clamp(a[0],-HW,HW),clamp(a[1],-END,END),a[2],a[3]]:null};
  function onRider(id,v){const q=parse(v.p);if(!q)return;let o=others.get(id);
    if(!o){const b=rider(id),tag=$('div','st-tag','<b></b><span></span><i class="st-m"><u></u></i>'),blob=new T.Mesh(blobG,blobM);blob.rotation.x=-PI/2;blob.position.y=.012;b.root.add(blob);sc.add(b.root);tags.appendChild(tag);
      o={id,b,tag,blob,nm:tag.querySelector('b'),tm:tag.querySelector('span'),bar:tag.querySelector('u'),x:q[0],z:q[1],yaw:q[2],from:[q[0],q[1]],to:q,k:1,speed:0,sit:q[3]===1};b.st.yaw=q[2];b.st.sit=o.sit?1:0;others.set(id,o);
      if(state==='live'&&performance.now()-liveAt>1500){setHint(String(v.n)+' boarded the train.',4);ctx.play(784,0,.18,.03,'triangle');ctx.play(988,.12,.25,.03,'triangle')}crowd()}
    else{const d=Math.hypot(q[0]-o.x,q[1]-o.z);o.from=[o.x,o.z];o.k=0;if(d>3.5){o.x=q[0];o.z=q[1];o.k=1}if(q[3]===2&&o.to[3]!==2)o.b.st.jump=0;o.to=q;o.sit=q[3]===1;wokeAt=performance.now()}
    o.seat=o.sit?SEATS.reduce((a,s)=>Math.hypot(s.x-q[0],s.z-q[1])<Math.hypot(a.x-q[0],a.z-q[1])?s:a):null;
    o.name=String(v.n||'Rider').slice(0,24);o.nm.textContent=o.name;if(typeof v.t==='number')o.t=v.t;talk.got(id,o.name,v.c)}
  function onGone(id){const o=others.get(id);if(!o)return;sc.remove(o.b.root);o.b.dispose();o.tag.remove();others.delete(id);if(state==='live')setHint(o.name+' got off the train.',3);crowd()}
  function crowd(){screen();ticks()}
  let liveAt=0;
  const TXT={wait:'Connecting to other riders…',lost:"Can't reach other riders right now. You're riding solo, and your time still counts.",off:"Live riders aren't switched on yet. You're riding solo.",solo:"You're riding solo on this computer."};
  let voice=null;
  function onState(s){const was=state;state=s;if(s==='live'){if(was!=='live')liveAt=performance.now()}else if(s!=='wait')[...others.keys()].forEach(onGone);talk.ready(s==='live');if(voice&&s==='live')voice.up();crowd()}
  const now=()=>net?net.now():Date.now(),since=()=>{if(net&&net.S.joined)t0=net.S.joined;return now()-t0};
  const carOf=z=>CARS.findIndex(c=>Math.abs(c-z)<=STEP/2)+1||1;
  /* once a second: clocks and meters. The bar fills up over each hour. */
  let minute='';
  function meter(ms,tm,bar,word){const t=clock(ms)+word;if(tm.textContent!==t)tm.textContent=t;bar.style.transform='scaleX('+((ms/36e5)%1).toFixed(3)+')'}
  function ticks(){if(!t0||!going)return;const z=ctx.note(now());if(z){t0=Math.min(now(),t0+z);if(net)net.skip(z)}meter(since(),myT,myBar,'');const n=now();others.forEach(o=>meter(o.t?n-o.t:0,o.tm,o.bar,' studying'));
    stat.classList.toggle('on',state==='live');const s=state==='live'?(others.size?`Live. ${others.size+1} riders on board`:"Live. You're the first on board"):TXT[state];if(stat.textContent!==s)stat.textContent=s;
    const rows=[...others.values()].sort((a,b)=>(a.t||0)-(b.t||0));list.hidden=!rows.length;while(list.children.length>rows.length)list.lastChild.remove();while(list.children.length<rows.length)list.appendChild($('li','','<b></b><span></span>'));
    rows.forEach((o,i)=>{const li=list.children[i],c='Carriage '+carOf(o.to[1]);if(li.firstChild.textContent!==o.name)li.firstChild.textContent=o.name;if(li.lastChild.textContent!==c)li.lastChild.textContent=c});
    const m=new Date().toTimeString().slice(0,5);if(m!==minute){minute=m;screen()}remind()}
  let tk=0,snd=0;
  /* the honesty reminder. If it is due while the page is hidden, a card is up or the chat is open, it waits until the rider can see it. */
  let tipAt=0,tipN=Math.floor(Math.random()*TIPS.length),tipT=0;
  function tipOff(){clearTimeout(tipT);if(tip.contains(document.activeElement))root.focus({preventScroll:true});tip.classList.remove('on')}
  function remind(){if(performance.now()<tipAt||document.hidden||paused||talk.open)return;tipAt=performance.now()+TIPEVERY;const[h,t]=TIPS[tipN++%TIPS.length];tip.firstChild.innerHTML='<b>'+h+'</b><p>'+t+'</p>';tip.classList.add('on');clearTimeout(tipT);tipT=setTimeout(tipOff,TIPSTAY)}
  tip.lastChild.onclick=tipOff;

  /* ---- cards ---- */
  function show(html,after){hideCard();tipOff();talk.show(false);if(voice)voice.show(false);if(document.pointerLockElement)document.exitPointerLock();paused=true;for(const k in keys)keys[k]=false;stick=null;stickE.hidden=true;setHint('');card=$('div','st-card');const d=$('div');d.innerHTML=html;card.appendChild(d);root.appendChild(card);after(d);const b=d.querySelector('.go')||d.querySelector('button');b&&b.focus({preventScroll:true})}
  function hideCard(){if(card){card.remove();card=null}}
  function resume(){hideCard();talk.show(true);if(voice)voice.show(true);paused=false;root.focus({preventScroll:true});clk=performance.now()}
  function intro(){
    show(`<h2>Study train</h2><p>A shared train for studying. Walk around, pick a seat, and stay as long as you like. Other riders are here live.</p>
      <p>Your time on board goes into your study hours by itself, even if you close the page.</p>
      <dl>${touch?'<dt>Left side</dt><dd>Drag to walk</dd><dt>Right side</dt><dd>Drag to look around</dd>':'<dt>W A S D</dt><dd>Walk. Hold Shift to run</dd><dt>Mouse</dt><dd>Look around. Click the train first, press Esc to get your mouse back</dd><dt>E</dt><dd>Sit down or stand up</dd><dt>Space</dt><dd>Jump</dd><dt>T</dt><dd>Chat</dd>'}</dl>
      <p>${ctx.app?'Riders on this train see your name <b class="nm"></b>, where you are, and how long you have been on board. You can chat with them. Messages are not saved.':''}</p>
      <div class="st-row"><button class="st-b go" id="stGo">Get on board</button><button class="st-b" id="stNo">Not now</button></div>`,d=>{
      const nm=d.querySelector('.nm');if(nm)nm.textContent=ctx.name;d.querySelector('#stGo').onclick=board;d.querySelector('#stNo').onclick=()=>end()})}
  const mins=(a,b)=>Math.floor((b-a)/6e4);
  let going=false;
  function board(){if(going)return;going=true;t0=Date.now();tipAt=performance.now()+TIPEVERY;resume();ctx.play(988,0,.35,.05,'triangle');ctx.play(784,.3,.6,.05,'triangle');ctx.rumble(.22);
    if(!touch){lock();setHint('Move the mouse to look around. W A S D to walk, E to sit.',8)}else setHint('Drag on the left to walk, on the right to look around.',7);
    tk=setInterval(ticks,1000);
    if(!ctx.app){onState('solo');return}
    onState('wait');loadLive().then(()=>{if(!open)return;net=live(ctx,{state:onState,rider:onRider,gone:onGone,moved});net.first(line());addVoice();snd=setInterval(()=>net.send(line(),others.size),50);ticks()}).catch(()=>onState('lost'));
    slow=setTimeout(()=>{if(state==='wait')onState('lost')},9000)}
  let slow=0;
  /* voice chat (voice.js). It stays out of the way if it can't load. */
  function addVoice(){const n=net;loadVoice().then(()=>{if(!open||net!==n||voice||!going)return;voice=window.P12Voice.attach({F:window.FBRT,net,root,uid:ctx.uid,me:()=>p,others,car:carOf,audio:ctx.audio,mutes,bar:right,touch,report:ctx.report,play:ctx.play,tell:setHint});if(card)voice.show(false);if(state==='live')voice.up()}).catch(()=>{})}
  const line=()=>[p.x.toFixed(2),p.z.toFixed(2),(Math.round(turn(0,p.yaw)*12)/12).toFixed(2),p.seat?1:p.y>0?2:0].join(',');
  /* the same account boarded in another window: that one carries on, this one stops */
  function moved(){ctx.off();talk.ready(false);if(voice){voice.stop();voice=null}clearInterval(tk);clearInterval(snd);going=false;[...others.keys()].forEach(onGone);
    show('<h2>You boarded in another window</h2><p>Your ride carries on there, so this one has stopped.</p><div class="st-row"><button class="st-b go">Close</button></div>',d=>{d.querySelector('button').onclick=()=>end()})}
  function askLeave(){if(!going){end();return}if(card)return;const m=mins(0,since());if(m<1){end();return}
    show(`<h2>You were on board for ${ctx.hm(m)}</h2><p>This time goes into your study hours by itself. It also counts towards your streak and the leaderboard.</p><div class="st-row"><button class="st-b go" id="stOut">Leave the train</button><button class="st-b" id="stStay">Stay on board</button></div>`,d=>{
      d.querySelector('#stOut').onclick=()=>end();d.querySelector('#stStay').onclick=resume})}
  bLeave.onclick=askLeave;bSit.onclick=sit;

  /* ---- controls ---- */
  let drag=null,stick=null,sid=null,sx=0,sy=0;const stickE=$('div','st-stick','<i></i>');stickE.hidden=true;root.appendChild(stickE);
  const look=(dx,dy,k)=>{p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.25,1.2);wokeAt=performance.now()};
  function lock(){try{const r=cv.requestPointerLock&&cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
  const locked=()=>document.pointerLockElement===cv;
  cv.onpointerdown=e=>{if(paused)return;if(e.pointerType==='mouse'){if(!locked())lock();drag={id:e.pointerId,x:e.clientX,y:e.clientY};return}
    try{cv.setPointerCapture(e.pointerId)}catch(x){}if(e.clientX<innerWidth*.45&&sid===null){sid=e.pointerId;sx=e.clientX;sy=e.clientY;stick={x:0,y:0};stickE.style.left=sx+'px';stickE.style.top=sy+'px';stickE.firstChild.style.transform='';stickE.hidden=false}else drag={id:e.pointerId,x:e.clientX,y:e.clientY}};
  const mv=e=>{if(paused)return;if(locked()){look(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200),.0023);return}
      if(e.pointerId===sid){let x=(e.clientX-sx)/48,y=(e.clientY-sy)/48;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick={x,y};stickE.firstChild.style.transform=`translate(${x*42}px,${y*42}px)`;return}
      if(drag&&e.pointerId===drag.id){look(e.clientX-drag.x,e.clientY-drag.y,.0045);drag.x=e.clientX;drag.y=e.clientY}},
    up=e=>{if(e.pointerId===sid){sid=null;stick=null;stickE.hidden=true}if(drag&&e.pointerId===drag.id)drag=null},
    lk=()=>{dot.hidden=!locked();if(!locked()&&!paused&&!touch&&!talk.open)setHint('Click the train to look around again.',5)},
    blur=()=>{for(const k in keys)keys[k]=false},
    kd=e=>{if(talk.key(e,!card)){blur();return}if(!card&&voice&&voice.key(e,true)){e.stopImmediatePropagation();return}const b=e.target&&e.target.closest&&e.target.closest('button');
      if(e.key==='Tab'){const f=[...(card||root).querySelectorAll('button')].filter(x=>x.offsetParent),i=f.indexOf(document.activeElement);if(f.length&&(i<0||(e.shiftKey?i===0:i===f.length-1))){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}e.stopImmediatePropagation();return}
      e.stopImmediatePropagation();if(e.ctrlKey||e.metaKey||e.altKey)return;
      if(e.key==='Escape'){e.preventDefault();if(card){if(going)resume();else end()}else askLeave();return}
      if(card||(b&&(e.code==='Space'||e.code==='Enter')))return;
      if(/^(Key[WASD]|Arrow|Shift)/.test(e.code)){keys[e.code]=true;if(/^Arrow/.test(e.code))e.preventDefault();return}
      if(e.repeat)return;if(e.code==='KeyE')sit();if(e.code==='Space'){e.preventDefault();jump()}},
    ku=e=>{keys[e.code]=false;if(voice)voice.key(e,false)},
    rs=()=>{const w=root.clientWidth||innerWidth,h=root.clientHeight||innerHeight;cam.aspect=w/h;cam.fov=w<h?84:70;cam.updateProjectionMatrix();if(R)R.setSize(w,h,false)},
    vis=()=>{cancelAnimationFrame(raf);if(!document.hidden){clk=performance.now();slowT=0;ticks();raf=requestAnimationFrame(loop)}};
  const L=[[window,'pointermove',mv],[window,'pointerup',up],[window,'pointercancel',up],[document,'pointerlockchange',lk],[window,'blur',blur],[window,'resize',rs],[document,'visibilitychange',vis]];L.forEach(([o,n,f])=>o.addEventListener(n,f));
  addEventListener('keydown',kd,true);addEventListener('keyup',ku,true);

  /* ---- each frame ---- */
  let raf=0,clk=performance.now(),dist=0,skip=false,slowT=0,slowN=0,frames=0;
  function loop(n){raf=requestAnimationFrame(loop);
    /* nothing but the view outside is moving: draw every other frame, so a long study session stays cool and quiet */
    const calm=n-wokeAt>1500;if(calm&&(skip=!skip))return;
    const gap=n-clk,dt=clamp(gap/1000,0,.05);clk=n;
    if(!calm&&n>easy){slowT+=gap;slowN++;if(slowT>2500){const av=slowT/slowN;if(av>26&&PR>.65&&slowN>20){PR=Math.max(.65,PR*.82);if(R)R.setPixelRatio(PR);rs()}slowT=slowN=0}}else slowT=slowN=0;
    draw(dt,n/1000)}
  function draw(dt,t){frames++;step(dt);if(p.speed>.05||p.y>0)wokeAt=performance.now();
    const eye=p.seat?1.36:1.55;p.eye+=(eye-p.eye)*Math.min(1,dt*9);p.bob+=dt*p.speed*3.4;
    const sway=reduce?0:1;cam.position.set(p.x+Math.sin(t*1.1)*.006*sway,p.eye+p.y+(reduce?0:Math.abs(Math.sin(p.bob))*.028*Math.min(1,p.speed/2))+Math.sin(t*7.3)*.0014*sway,p.z);cam.rotation.set(p.pitch,p.yaw,Math.sin(t*.8)*.0022*sway);
    dist+=dt*(reduce?6:15);outs.forEach(o=>{o.m.offset.x=((-o.s*dist/o.wrap+o.off)%1+1)%1});rainT.offset.x=(t*.13)%1;
    others.forEach(o=>{if(o.k<1){const a=Math.min(1,o.k+dt/.24),nx=lerp(o.from[0],o.to[0],a),nz=lerp(o.from[1],o.to[1],a);o.k=a;o.x=nx;o.z=nz}
      const ts=o.k<1?Math.hypot(o.to[0]-o.from[0],o.to[1]-o.from[1])/.24:0;o.speed+=(ts-o.speed)*Math.min(1,dt*8);
      o.b.root.position.set(o.x,0,o.z);o.b.pose(dt,t,{sit:o.sit,speed:o.sit?0:o.speed,bodyYaw:o.seat?o.seat.yaw:o.to[2],headYaw:o.to[2]});o.blob.visible=!o.sit});
    place();if(R)R.render(sc,cam)}
  /* the name and time above each head */
  let W=1,H=1;
  function place(){W=root.clientWidth;H=root.clientHeight;cam.updateMatrixWorld();others.forEach(o=>{V.set(o.x,o.b.top()+.12,o.z).project(cam);const d=Math.hypot(o.x-cam.position.x,o.z-cam.position.z),v=V.z<1&&V.z>-1&&Math.abs(V.x)<1.15&&V.y>-1.2;
      if(o.shown!==v){o.shown=v;o.tag.style.display=v?'':'none'}if(!v)return;const k=clamp(1.18-d*.055,.55,1.1),y=Math.max((1-V.y)/2*H,(74+(o.bh||0))*k);o.tag.style.transform=`translate(${((V.x+1)/2*W).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(3)})`;const zi=Math.round(1000-d*10);if(o.zi!==zi){o.zi=zi;o.tag.style.zIndex=zi}})}
  function hints(){if(hintT>0){hintT-=.5;if(hintT<=0)setHint('')}else if(!hint.textContent||hint.dataset.s){const s=!paused&&!p.seat&&p.speed<.3&&nearSeat();if(s&&!touch){hint.textContent='Press E to sit here';hint.dataset.s=1;hint.style.opacity=1}else if(hint.dataset.s){delete hint.dataset.s;setHint('')}}}
  const hk=setInterval(hints,500);

  function end(why){if(!open)return;if(going){ctx.note(now());ctx.off();going=false}open=null;api.running=false;clearInterval(tk);clearInterval(snd);clearInterval(hk);clearTimeout(slow);clearTimeout(tipT);cancelAnimationFrame(raf);if(voice)voice.stop();if(net)net.stop();talk.stop();
    L.forEach(([o,n,f])=>o.removeEventListener(n,f));removeEventListener('keydown',kd,true);removeEventListener('keyup',ku,true);if(locked())document.exitPointerLock();
    ctx.rumble(0);root.classList.remove('in');setTimeout(()=>{root.remove();sc.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m){if(m.map)m.map.dispose();if(m!==skinM)m.dispose()}});if(sc.environment)sc.environment.dispose();if(skinM){skinM.dispose();skinM=null}gfx.stop()},reduce?0:500);
    ctx.onClose(why);if(back&&back.isConnected&&back.focus)back.focus({preventScroll:true})}
  open={end};api.running=true;ready=true;rs();screen();onState('wait');stat.textContent='';draw(.016,0);intro();requestAnimationFrame(()=>root.classList.add('in'));raf=requestAnimationFrame(loop);
  /* for tests */
  api.test={p,talk,voice:()=>voice,others,draw,free,seats:SEATS,sit,info:()=>R&&R.info.render,state:()=>state,stop:()=>cancelAnimationFrame(raf),get frames(){return frames},t0:()=>t0,tipDue(){tipAt=0},tipIn:()=>tipAt-performance.now(),back(ms){t0-=ms;if(net)net.S.joined-=ms}};
  return true}
const api=window.P12Train={open:start,running:false,kit:{live,loadLive,loadVoice,rider,clock,chat,speech,mutes,words:{tidy,soften,contact:s=>CONTACT.test(s)},css:style}};
})();
