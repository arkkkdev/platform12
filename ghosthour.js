/* Platform 12: Ghost Hour. An add-on for metro.js, loaded by index.html only while Scary surprises is on: P12Ghost.attach(live, {audio, reduce, when: another clock, for tests}).
   About every twenty minutes the lamps on The Ride die and everybody on board is hunted together. The Conductor has no eyes: he listens.
   Six lanterns, two in each carriage, send him away once all of them burn. The rules riders are told are in RULES.

   Nothing new is kept in the database and no server runs it:
   - when(ms) works out every hunt from the clock alone, so all trains start at the same moment and the city can show it.
   - each rider's place on the train (ride-live.js) carries one more number, see code(). It says whether they are still in, which lanterns
     they have seen lit, and, from one rider only, where the Conductor is. That rider is the first by id; if they fall silent the next takes over.
   - every page decides for itself whether he caught its own rider.
   It freezes and nobody can be caught while the page is hidden or another window is in front.
   Files: ghosthour/, made by the scripts kept with the project. man.bin is him, k*.webp the attack, s.mp3 and x.mp3 the sound. */
(function(){
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'')+'ghosthour/',VER='?v=1',PI=Math.PI;
const SLOT=1200,WARN=40,LEN=300,SAFE=10,LIGHT=2.6,NZ=48;                       /* seconds. SAFE: nobody is caught right at the start. LIGHT: how long a lantern takes */
const WALK=0,LISTEN=1,RUSH=2,LEAN=3,CLIP=['walk','listen','rush','lean'];
const SHOTS=58,SHOT=i=>i<30?i/30:i<50?1+(i-30)/20:2+(i-50)/24,FILM=2.34,BADGE='ride-hunt';
const RULES='He has no eyes. He hears you. Light all six lanterns, and stand still when he is close.';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},rnd=(a,b)=>a+Math.random()*(b-a);
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const hash=n=>{let x=(n^0x9e3779b9)>>>0;x=Math.imul(x^x>>>16,0x45d9f3b)>>>0;x=Math.imul(x^x>>>16,0x45d9f3b)>>>0;return((x^x>>>16)>>>0)/4294967296};
/* the hunt of the twenty minutes that ms falls in. t: seconds since it began, negative before */
function when(ms){const s=ms/1000,id=Math.floor(s/SLOT),at=id*SLOT+120+Math.floor(hash(id)*720);return{id,at:at*1000,t:s-at,warn:s-at>=-WARN&&s-at<0,on:s-at>=0&&s-at<LEN}}
const get=(f,k)=>{const one=o=>fetch(BASE+f+VER,o).then(r=>{if(!r.ok)throw new Error(f);return r[k]()});return one().catch(()=>one({cache:'reload'}))};
const unzip=async b=>{const h=new Uint8Array(b,0,2);if(h[0]!==31||h[1]!==139)return b;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
const css=`
.gh{position:absolute;inset:0;pointer-events:none;z-index:2;font:500 15px/1.35 var(--F)}
.gh-b{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 96px);transform:translateX(-50%);display:flex;align-items:center;gap:14px;padding:9px 16px;border-radius:8px;background:rgba(8,6,7,.8);color:#f0e9df;white-space:nowrap;font-variant-numeric:tabular-nums}
.gh-l{display:flex;gap:7px}.gh-l i{width:11px;height:15px;border-radius:4px 4px 3px 3px;border:1.5px solid #8d857a}.gh-l i.on{background:#ffb14d;border-color:#ffcf85;box-shadow:0 0 12px #ff9a2e}
.gh-m{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);padding:11px 18px;border-radius:8px;background:rgba(8,6,7,.84);color:#f6efe4;text-align:center;transition:opacity .5s}
.gh-m:empty{display:none}.gh-m button{pointer-events:auto;display:block;margin:10px auto 2px;min-height:40px;padding:6px 16px;border-radius:7px;border:1px solid rgba(255,255,255,.35);background:none;color:inherit;font:600 14px/1.2 var(--F);cursor:pointer}
.gh-m button:hover{background:rgba(255,255,255,.12)}.gh-m button:focus-visible{outline:3px solid #ffb627;outline-offset:2px}
.gh-n{display:flex;align-items:center;gap:8px;min-width:112px}.gh-n u{display:block;width:44px;height:6px;border-radius:3px;background:#3a3431;overflow:hidden}.gh-n u::after{content:"";display:block;height:100%;width:calc(var(--n,0)*100%);background:var(--c,#9fb7a6);transition:width .12s}
.gh-p{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px;transform:rotate(-90deg)}.gh-p circle{fill:none;stroke:#ffb14d;stroke-width:5;stroke-linecap:round;stroke-dasharray:170;stroke-dashoffset:calc(170*(1 - var(--p,0)))}
.gh-v{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,transparent 38%,rgba(0,0,0,.92) 100%)}
.gh-f{position:absolute;inset:0;width:100%;height:100%;z-index:9;background:#000}
.mt.gh-w .mt-hint,.mt.gh-on .mt-hint,.mt.gh-on .mt-b.gh-x,.gh [hidden]{display:none}
@media(max-width:640px){.gh-b{gap:10px;padding:8px 11px;font-size:13px;top:calc(env(safe-area-inset-top,0px) + 148px)}.gh-n{min-width:0}.gh-m{bottom:calc(150px + env(safe-area-inset-bottom,0px));font-size:14px}}`;

/* ================= HIM ================= */
let raw=null;
const fetchMan=()=>raw||(raw=Promise.all([get('man.bin','arrayBuffer').then(unzip),...['skin.webp','skin_n.webp'].map(f=>get(f,'blob').then(b=>createImageBitmap(b,{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'})))]).catch(e=>{raw=null;throw e}));
const PAINT={navy:'#161c2c',band:'#6d0d10',brass:'#b98a38',patent:'#0c0c0e',shoe:'#0e0b0a',teeth:'#a8986f'};
function body(T,X,[buf,im,im2]){const hl=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));let p=4+hl;
  const take=(A,n)=>{const a=new A(buf.slice(p,p+n*A.BYTES_PER_ELEMENT));p+=n*A.BYTES_PER_ELEMENT;return a},{n,ni,nd}=h,NB=h.bones.length;
  const q=take(Uint16Array,n*3),uv=take(Uint16Array,n*2),ix=take(Uint16Array,ni),dv=take(Uint16Array,nd),dd=take(Int16Array,nd*3),frames=Object.values(h.clips).reduce((a,b)=>a+b),mx=take(Int16Array,frames*NB*12),nm=take(Int8Array,n*3),bi=take(Uint8Array,n*4),bw=take(Uint8Array,n*4);
  const rest=new Float32Array(n*3),U=new Float32Array(n*2),col=new Float32Array(n*3).fill(1);for(let i=0;i<n*3;i++)rest[i]=h.lo[i%3]+q[i]/65535*h.sz[i%3];
  for(let i=0;i<n;i++){U[i*2]=(uv[i*2]/65535-.36)/.64;U[i*2+1]=(uv[i*2+1]/65535)/.83}
  const g=new T.BufferGeometry(),pos=new T.BufferAttribute(rest.slice(),3),c=new T.Color();g.setIndex(new T.BufferAttribute(ix,1));g.setAttribute('position',pos);g.setAttribute('uv',new T.BufferAttribute(U,2));
  g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(nm,v=>v/127),3));g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(bi),4));g.setAttribute('skinWeight',new T.BufferAttribute(Float32Array.from(bw,v=>v/255),4));
  h.groups.forEach(([k,s,l])=>{if(k==='skin')return;c.set(PAINT[k]||'#333').convertSRGBToLinear();for(let i=s;i<s+l;i++){const v=ix[i]*3;col[v]=c.r;col[v+1]=c.g;col[v+2]=c.b}});g.setAttribute('color',new T.BufferAttribute(col,3));
  const [,s0,l0]=h.groups[0];g.addGroup(s0,l0,0);g.addGroup(l0,ni-l0,1);
  const tex=(i,srgb)=>{const t=new T.Texture(i);t.flipY=false;if(srgb)t.encoding=T.sRGBEncoding;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t},map=tex(im,true),nor=tex(im2,false);
  const m0=X.std('#ffffff',.52,0,{map,normalMap:nor}),m1=X.std('#ffffff',.8,0,{vertexColors:true});m0.normalScale.set(1.1,1.1);
  const bones=h.bones.map(()=>new T.Bone()),sk=new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),mesh=new T.SkinnedMesh(g,[m0,m1]);mesh.bindMode='detached';mesh.bind(sk,new T.Matrix4());sk.update=()=>{if(sk.boneTexture)sk.boneTexture.needsUpdate=true};mesh.frustumCulled=false;mesh.scale.setScalar(h.scale);
  const at={};let o=0;for(const k in h.clips){at[k]=[o,h.clips[k]];o+=h.clips[k]}
  const M=new Float32Array(NB*12),cur={},[ra,ta]=h.ms,HB=h.bones.indexOf('head'),WB=h.bones.indexOf('wrist.R'),jaw={v:-1},rot=new T.Matrix4(),eu=new T.Euler();
  /* mix: [[clip, 0..1 through it, weight]…]. look: how far the head is turned towards what he hears */
  function pose(mix,yaw,pitch,open){M.fill(0);for(const [k,u,w] of mix){if(w<.001)continue;const [s,l]=at[k],loop=k!=='lean',f=loop?((u%1)+1)%1*l:clamp(u,0,1)*(l-1),i=Math.floor(f),a=s+Math.min(i,l-1),b=s+(loop?(i+1)%l:Math.min(i+1,l-1)),e=f-i;
      for(let j=0,A=a*NB*12,B=b*NB*12;j<NB*12;j++)M[j]+=(mx[A+j]*(1-e)+mx[B+j]*e)/32767*(j%4===3?ta:ra)*w}
    const E=sk.boneMatrices;const put=(b,m)=>{const e=b*16,s=b*12;for(let r=0;r<3;r++)for(let k=0;k<4;k++)E[e+k*4+r]=m[s+r*4+k];E[e+3]=E[e+7]=E[e+11]=0;E[e+15]=1};for(let b=0;b<NB;b++)put(b,M);
    if(yaw||pitch){const s=HB*12,j=h.head,x=M[s]*j[0]+M[s+1]*j[1]+M[s+2]*j[2]+M[s+3],y=M[s+4]*j[0]+M[s+5]*j[1]+M[s+6]*j[2]+M[s+7],z=M[s+8]*j[0]+M[s+9]*j[1]+M[s+10]*j[2]+M[s+11];rot.makeRotationFromEuler(eu.set(pitch,yaw,0,'YXZ'));
      const hm=new T.Matrix4().fromArray(E,HB*16),t=new T.Matrix4().makeTranslation(x,y,z).multiply(rot).multiply(new T.Matrix4().makeTranslation(-x,-y,-z)).multiply(hm);t.toArray(E,HB*16)}
    if(Math.abs(open-jaw.v)>.02){jaw.v=open;const P=pos.array;for(let i=0;i<nd;i++){const v=dv[i]*3;for(let a=0;a<3;a++)P[v+a]=rest[v+a]+dd[i*3+a]/32767*h.ds*open}pos.needsUpdate=true}}
  const joint=(b,j,out)=>{const e=sk.boneMatrices,s=b*16;return out.set(e[s]*j[0]+e[s+4]*j[1]+e[s+8]*j[2]+e[s+12],e[s+1]*j[0]+e[s+5]*j[1]+e[s+9]*j[2]+e[s+13],e[s+2]*j[0]+e[s+6]*j[1]+e[s+10]*j[2]+e[s+14]).applyMatrix4(mesh.matrixWorld)};
  pose([['walk',0,1]],0,0,0);
  return{mesh,pose,hand:o=>joint(WB,h.grip,o),face:o=>joint(HB,h.eyes,o),free(){g.dispose();map.dispose();nor.dispose();sk.dispose()}}}

/* ================= THE HUNT ================= */
function attach(live,o){if(live.ghost||!live.wait||!live.real)return;live.ghost=true;
  const T=live.T,X=live.real,me=live.me,ride=live.ride,ctx=live.ctx,root=live.root,cam=live.camera,reduce=!!(o&&o.reduce),{F,CL,CW,CH}=live.size,END=F+CL/2-.3,E0=live.exposure,own=!!ctx.huntNow,touch=matchMedia('(pointer:coarse)').matches;
  if(!document.getElementById('ghCss')){const s=$('style');s.id='ghCss';s.textContent=css;document.head.appendChild(s)}
  const S={st:'idle',t:0,id:-1,k:1,dead:false,over:-1,alive:true,mask:0,noise:0,loud:0,strike:-1,by:null,open:0,yaw:0,pitch:0,mode:WALK,z:0,x:0,face:0,u:0,mix:[1,0,0,0],vis:false,host:false,lost:0,away:0,G:null,near:1,ready:0,mans:0,shots:null,beat:0,hidden:false};
  const LZ=[-F-3.3,-F+3.3,-3.3,3.3,F-3.3,F+3.3],uHL=X.u.uHL.value,uH=X.u.uHunt,sweep0=X.u.uSweep.value;

  /* ---- things in the carriage: six lanterns, the one he carries, him ---- */
  const bin=[],keep=x=>(bin.push(x),x),grp=new T.Group();live.scene.add(grp);
  const join=(list)=>{const P=[],N=[],I=[];for(const [g,x,y,z] of list){const b=P.length/3,p=g.attributes.position,n=g.attributes.normal,q=g.index;for(let i=0;i<p.count;i++){P.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);N.push(n.getX(i),n.getY(i),n.getZ(i))}for(let i=0;i<q.count;i++)I.push(q.getX(i)+b);g.dispose()}const g=keep(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);return g};
  const cyl=(a,b,h,n)=>new T.CylinderGeometry(a,b,h,n||14),frame=join([[cyl(.062,.075,.035),0,-.115,0],[cyl(.05,.066,.03),0,.10,0],[cyl(.022,.05,.05),0,.14,0],[new T.TorusGeometry(.055,.006,6,16,PI),0,.165,0],...[0,1,2,3].map(i=>[cyl(.005,.005,.2,5),Math.cos(i*PI/2+.78)*.062,-.005,Math.sin(i*PI/2+.78)*.062])]),glass=keep(cyl(.046,.05,.185));
  const metal=X.std('#3b3027',.5,.0),glow=keep(new T.MeshBasicMaterial({color:0xffffff})),lampF=new T.InstancedMesh(frame,metal,7),lampG=new T.InstancedMesh(glass,glow,7),m4=new T.Matrix4(),q0=new T.Quaternion(),one=new T.Vector3(1,1,1),v=new T.Vector3(),w3=new T.Vector3(),c3=new T.Color();
  [lampF,lampG].forEach(e=>{e.frustumCulled=false;grp.add(e)});for(let i=0;i<7;i++)lampG.setColorAt(i,c3.setRGB(0,0,0));
  const hc=document.createElement('canvas');hc.width=hc.height=128;{const x=hc.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.16,'rgba(255,255,255,.26)');g.addColorStop(.5,'rgba(255,255,255,.05)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}
  const halo=new T.InstancedMesh(keep(new T.PlaneGeometry(1,1)),keep(new T.MeshBasicMaterial({map:keep(new T.CanvasTexture(hc)),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false})),7);halo.frustumCulled=false;halo.renderOrder=5;grp.add(halo);for(let i=0;i<7;i++)halo.setColorAt(i,c3);
  const shade=new T.Mesh(keep(new T.PlaneGeometry(1.5,1.5)),keep(new T.MeshBasicMaterial({map:halo.material.map,color:0x000000,transparent:true,opacity:.9,depthWrite:false})));shade.rotation.x=-PI/2;shade.position.y=.018;grp.add(shade);
  const lamp=new Float32Array(7),lx=i=>.17*(i%2?1:-1);let man=null;const lampAt=(i,p,s)=>{m4.compose(p,q0,one);lampF.setMatrixAt(i,m4);lampG.setMatrixAt(i,m4)};
  LZ.forEach((z,i)=>lampAt(i,v.set(lx(i),1.42,z)));lampAt(6,v.set(0,-9,0));
  grp.visible=false;live.wait.push(fetchMan().then(r=>{if(S.dead)return;man=body(T,X,r);grp.add(man.mesh)}));

  /* ---- the writing on the screen ---- */
  const hud=$('div','gh','<div class="gh-v"></div><div class="gh-b" hidden><span class="gh-t"></span><span class="gh-l" role="img">'+'<i></i>'.repeat(6)+'</span><span class="gh-n"><u></u><span></span></span></div><svg class="gh-p" viewBox="0 0 64 64" hidden><circle cx="32" cy="32" r="27"/></svg><div class="gh-m" aria-live="polite"></div>');root.insertBefore(hud,root.querySelector('.mt-act'));
  const bar=hud.querySelector('.gh-b'),tE=hud.querySelector('.gh-t'),pips=[...hud.querySelectorAll('.gh-l i')],pipE=hud.querySelector('.gh-l'),nE=hud.querySelector('.gh-n'),nT=nE.lastChild,ring=hud.querySelector('.gh-p'),msg=hud.querySelector('.gh-m'),vig=hud.querySelector('.gh-v'),next=[...root.querySelectorAll('.mt-btns .mt-b')].find(b=>b.textContent==='Next stop');if(next)next.classList.add('gh-x');
  let msgT=0;const say=(t,s,btn)=>{msg.textContent=t;msgT=s||4;if(btn){const b=$('button','',btn[0]);b.onclick=btn[1];msg.appendChild(b)}};const set=(e,t)=>{if(e.textContent!==t)e.textContent=t};

  /* ---- sound. s.mp3: one-off sounds, played from where he is. x.mp3: beds and the attack, in stereo ---- */
  let ac=null,out=null,bed=null,ten=null,heart=null,bank=null,nodes=[],muteT=0;const audio=()=>{const a=o&&o.audio?o.audio():null;return a&&a.state!=='closed'?a:null};
  const decode=(a,b)=>new Promise((ok,no)=>{const p=a.decodeAudioData(b,ok,no);if(p&&p.catch)p.catch(no)});
  function sounds(){const a=audio();if(!a||bank)return;ac=a;bank={};out=a.createGain();out.connect(a.destination);[['s','s.mp3'],['x','x.mp3']].forEach(([k,f])=>get(f,'arrayBuffer').then(b=>decode(a,b)).then(b=>{if(bank)bank[k]=b}).catch(()=>{}))}
  /* cam space: x right, y up, z behind */
  const hear=(p,x,y,z)=>{const a=cam.rotation.y,dx=x-cam.position.x,dz=z-cam.position.z,c=Math.cos(a),s=Math.sin(a),X_=c*dx-s*dz,Z_=s*dx+c*dz,Y_=y-cam.position.y;if(p.positionX){p.positionX.value=X_;p.positionY.value=Y_;p.positionZ.value=Z_}else p.setPosition(X_,Y_,Z_);return Math.hypot(X_,Y_,Z_)};
  /* at: null = in your head, 'him' = from him, or [x, y, z]. reach: metres at which it is half as loud */
  function play(name,vol,at,opt){const M=MARKS[name];if(!M||!ac||!bank||!bank[M[0]]||!audio()||S.dead)return null;opt=opt||{};const s=ac.createBufferSource(),g=ac.createGain();s.buffer=bank[M[0]];s.playbackRate.value=opt.rate||1;let node=s,p=null,lp=null;
    if(at){lp=ac.createBiquadFilter();lp.type='lowpass';p=ac.createPanner();p.panningModel='HRTF';p.distanceModel='linear';p.rolloffFactor=0;s.connect(lp).connect(p).connect(g)}else s.connect(g);
    g.connect(opt.raw?ac.destination:out);const n={s,g,p,lp,at,vol,reach:opt.reach||6,end:ac.currentTime+(opt.loop?1e9:M[2]/(opt.rate||1))+.1};place(n,1);if(opt.loop){s.loop=true;s.loopStart=M[1];s.loopEnd=M[1]+M[2];s.start(ac.currentTime,M[1])}else s.start(ac.currentTime+(opt.wait||0),M[1],M[2]);nodes.push(n);s.onended=()=>{g.disconnect()};return n}
  function place(n,now){if(!n.at){if(now)n.g.gain.value=n.vol;return}const a=n.at==='him'?[S.x,n.y||1.2,S.z]:n.at,d=hear(n.p,a[0],a[1],a[2]),walls=Math.abs(Math.round(a[2]/F)-Math.round(cam.position.z/F)),k=n.vol/(1+(d/n.reach)*(d/n.reach));if(now)n.g.gain.value=k;else n.g.gain.setTargetAtTime(k,ac.currentTime,.05);n.lp.frequency.value=clamp(15000/(1+d*.14)/(1+walls*1.6),500,15000)}
  const fadeOut=(n,s)=>{if(n&&ac){n.g.gain.cancelScheduledValues(ac.currentTime);n.g.gain.setTargetAtTime(0,ac.currentTime,s/3);try{n.s.stop(ac.currentTime+s*2)}catch(e){}}};
  function hush(s){nodes.forEach(n=>fadeOut(n,s));nodes=[];bed=ten=heart=null}
  /* the train itself goes quiet with S.k. Other add-ons wrap these two as well, so they are never put back while the ride is open */
  const r0=ctx.rumble,p0=ctx.play,h0=ctx.hush;ctx.rumble=k=>r0(S.dead?k:k*S.k);ctx.play=(...a)=>{if(S.dead||S.k>.6)p0(...a)};
  const here=()=>!document.hidden&&document.hasFocus()&&!!live.renderer,scare=()=>!!live.scare||!!(live.yoruState&&!/^(idle|after)$/.test(live.yoruState.st));

  const now=()=>live.now?live.now():Date.now(),clock=()=>(o&&o.when||when)(now());

  /* ---- between riders ---- */
  const others=()=>live.riders&&!own?live.riders.others:new Map();let myId='';/* ride-live.js may come later than this file */
  const read=G=>{if(!G)return null;const n=G-1,g=Math.floor(n/256);return{st:n%4,mask:(n>>2)%64,mode:g?(g-1)%4:0,z:g?((Math.floor((g-1)/4)%NZ)/(NZ-1)*2-1)*END:null}};
  function code(){if(own||S.hidden||!/hunt|film|won/.test(S.st))return 0;if(S.st==='won')return 1+4*63;/* so the others hear of the last lantern */const st=S.st==='film'||S.told?2:!S.alive?0:S.strike>=0?1:S.loud>0?3:0;/* not told before it hits: friends on a call would give it away */return 1+st+4*S.mask+256*(S.host?1+S.mode+4*Math.round((clamp(S.z,-END,END)/END+1)/2*(NZ-1))+4*NZ*(Math.floor(S.t)%2):0)}

  /* the others on this train: is anybody being hunted, and has he taken somebody */
  function crew(){let on=false,took=null;if(!own)others().forEach(r=>{const g=read(r.to&&r.to[4]);if(!g||performance.now()-(r.at||0)>20000)return;if(g.st===2)took=r;else if(g.mask!==63)on=true});return{on,took}}
  const unsure=()=>!own&&!!live.riders&&(live.riders.state()==='wait'||live.riders.others.size>0);

  /* ---- beginning and end ---- */
  const shots=()=>{if(!S.shots)S.shots=Array.from({length:SHOTS},(_,i)=>get('k'+String(i).padStart(2,'0')+'.webp','blob').catch(()=>null))};
  function warn(){S.st='warn';S.t=0;S.dip=0;S.rang=0;sounds();shots();root.classList.add('gh-w');say('The lamps are failing. This train will not be stopping. '+RULES+(others().size?' If he takes one of you, it is over for everyone.':''),WARN+20,['Sit this one out',skip]);S.why=''}
  function skip(){const id=S.id;finish(1);say('You are sitting this one out.',12,['Join after all',()=>{msg.textContent='';if(S.over===id)S.over=-1;root.focus({preventScroll:true})}]);root.focus({preventScroll:true})}
  /* he took somebody else: it is over for everyone on board */
  function lose(r){const z=r.z;finish(5);play('far',1,[0,1.5,z],{reach:16});say('He took '+r.name+'. Ghost Hour is over for everyone.',9)}
  /* the warning is over but this rider can't start yet: say why */
  function why(t){if(t===S.why)return;S.why=t;msg.textContent=t}
  function begin(at){S.st='hunt';S.t=at;S.alive=true;S.mask=0;S.strike=-1;S.loud=S.noise=0;S.host=false;S.lost=0;S.near=1;S.told=0;S.had=false;S.G={mode:WALK,t:0,goal:0,q:0};S.z=(me.z>0?-1:1)*(END-.6);S.x=0;S.face=S.z>0?PI:0;S.mode=WALK;S.vis=true;S.hit=0;S.safe=at+SAFE;
    live.hunt={act,code,up,own};if(E&&E.stop)E.stop();live.alone(true);root.classList.remove('gh-w');root.classList.add('gh-on');bar.hidden=false;grp.visible=true;X.u.uSweep.value=0;live.light(0,0);play('dark',1,null,{raw:0});bed=play('bed',0,null,{loop:1});ten=play('tension',0,null,{loop:1});heart=play('heart',0,null,{loop:1});nodes.forEach(n=>n.hold=n===bed||n===ten||n===heart);
    say(touch?'Walk to a lantern and tap to light it. '+RULES:'Stand by a lantern and hold E to light it. '+RULES,9)}
  const E=live.emotes;
  /* everything back as it was. k: seconds the lamps take */
  function finish(k){const was=S.st;S.st='back';S.t=0;S.back=k||1;S.vis=false;S.alive=false;live.hunt=null;live.lock(false);if(was!=='idle'&&live.solo)live.alone(false);root.classList.remove('gh-on','gh-w');bar.hidden=ring.hidden=true;vig.style.opacity=0;grp.visible=false;uH.value=0;X.u.uSweep.value=sweep0;hush(1.5);if(E)E.block=false;S.over=S.id}
  function win(){if(!own&&ctx.did)ctx.did('hunt');S.st='won';S.t=0;S.vis=false;S.strike=-1;ring.hidden=true;hush(.3);play('gone',1,[S.x,1.8,S.z],{reach:14});play('surge',.9,null);say('All six are burning. He is gone.',5)}
  function reward(){const b=ctx.badgeInfo&&ctx.badgeInfo(BADGE);if(!b||!live.card||ride.paused||ride.talking)return;const had=!!(ctx.badges&&ctx.badges()[BADGE]);if(!own&&!had&&ctx.badge)ctx.badge(BADGE);
    live.card(`<div class="mt-gift"><span style="--c:${b.color}">${b.icon}</span><div><h2>${own?'You survived':b.name}</h2><p class="lead" style="margin:4px 0 0">All six lanterns are lit, and he never laid a hand on you.</p></div></div><p class="lead">${own?"This was a preview. Survive a real Ghost Hour to keep the badge and its train style.":had?'You have survived him again.':'You unlocked the <b>Last Lantern</b> train style. Pick it when you start a ride.'}</p>`,[['Back to the ride',live.resume,1]],live.resume)}

  /* ---- caught. First nothing at all, for as long as it takes. Then this ---- */
  let film=null;
  function caught(){if(!S.alive)return;S.alive=false;S.host=false;S.strike=-1;ring.hidden=true;S.vis=false;S.hit=Math.random()<.35?rnd(.1,.5):rnd(.9,6.5);S.t0=S.t;hush(.12);S.k=0;if(ctx.hush)ctx.hush(0);decodeShots()}
  function decodeShots(){if(film)return;shots();const f=film={im:[],i:-1,t:0,cv:null,snd:null};const n=reduce?[2,13,34]:[...Array(SHOTS).keys()];(async()=>{for(const i of n){if(film!==f)return;const b=await S.shots[i];if(b)try{f.im[i]=await createImageBitmap(b)}catch(e){}f.ok=(f.ok||0)+1}})()}
  function strike(){S.st='film';S.t=0;live.lock(true);if(E)E.block=true;msg.textContent='';bar.hidden=true;const c=film.cv=$('canvas','gh-f');c.width=Math.min(1600,innerWidth*Math.min(1.5,devicePixelRatio||1));c.height=c.width*innerHeight/innerWidth;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);root.appendChild(c);live.cover(true);root.querySelector('.mt-top').inert=true;film.lag=ac?clamp(ac.outputLatency||ac.baseLatency||0,0,.08):0;film.snd=play('attack',1,null,{raw:1});film.at=ac?ac.currentTime:0}
  function show(dt){const f=film,g=f.cv.getContext('2d'),W=f.cv.width,H=f.cv.height;if(!here()){if(f.snd){fadeOut(f.snd,.03);f.snd=null}if(S.t<FILM)f.redo=true;S.t=Math.max(S.t,FILM+.4);g.fillStyle='#000';g.fillRect(0,0,W,H);return}
    S.t+=dt;if(f.snd&&S.t<FILM&&ac.state==='running')S.t+=clamp(ac.currentTime-f.at-f.lag-S.t,-.2,.2)*.1;let i=0;while(i<SHOTS-1&&SHOT(i+1)<=S.t)i++;if(reduce)i=S.t<.4?2:S.t<1?13:34;else if(f.cv.width<f.cv.height*1.3)i=i<3?3:i>5&&i<12?8:i;
    if(S.t<FILM){while(i>0&&!f.im[i])i--;const m=f.im[i];if(m){/* no shaking here, and fewer poses on a narrow screen: measured with flash7.py, more would flash too often */const q=reduce?0:(smooth((S.t-.36)/.22)+smooth((S.t-.6)/.9))/2*(1-smooth((S.t-1.8)/.45)),z=1.06+.46*q,k=Math.max(W/m.width,H/m.height)*z,x=(W-m.width*k)/2,y=(H-m.height*k)/2-q*.07*z*H;g.drawImage(m,x,y,m.width*k,m.height*k)}}
    else if(!f.black){f.black=true;g.fillStyle='#000';g.fillRect(0,0,W,H);f.im.forEach(m=>m&&m.close());f.im=[]}
    if(S.t>5.4){const c=f.cv;film=null;live.cover(false);root.querySelector('.mt-top').inert=false;finish(2.5);setTimeout(()=>c.remove(),60);if(live.card)live.card('<h2>He heard you</h2><p class="lead">The Conductor has your ticket now. '+(others().size?'Ghost Hour is over for everyone on board, until the next one.':'This Ghost Hour is over, but you can stay on the train.')+'</p>',[['Back to the ride',live.resume,1]],live.resume)}}

  /* ---- lanterns ---- */
  const beside=()=>{let b=-1,bd=1.35;LZ.forEach((z,i)=>{if(S.mask>>i&1)return;const d=Math.hypot(me.x,me.z-z);if(d<bd){bd=d;b=i}});return b};
  const still={t:'Keep still…',go(){}},lightIt={t:touch?'Light the lantern':'Hold to light the lantern',go(){const i=beside();if(i<0||S.strike>=0)return;S.strike=i;S.on=0;S.by=performance.now();play('match',.7,[lx(i),1.4,LZ[i]],{reach:4})}};
  function act(){return!S.alive||S.st!=='hunt'?null:S.strike>=0?still:beside()>=0?lightIt:null}
  function up(k){if(k==='KeyE'&&S.strike>=0)S.strike=-1}
  const bell=i=>{play('bell',.9,[lx(i),1.4,LZ[i]],{reach:12});noise(LZ[i],1)};
  /* something he can hear, anywhere on the train */
  const noise=(z,k)=>{if(S.host&&S.t>4)heard(z,k)};

  /* ---- his mind. Only runs on one rider's page ---- */
  function heard(z,k){const g=S.G;if(S.mode===RUSH&&Math.abs(g.goal-z)<1)return;g.goal=clamp(z,-END+.5,END-.5);g.q=k;if(S.mode!==RUSH){S.mode=RUSH;g.t=0}}
  function think(dt,list){const g=S.G;g.t+=dt;const live_=list.filter(r=>r.in);if(S.mode===LISTEN){if(g.t>g.w){S.mode=WALK;g.t=0;const r=live_[Math.floor(Math.random()*live_.length)],dark=LZ.filter((z,i)=>!(S.mask>>i&1));g.goal=r&&Math.random()<.4?clamp(r.z+rnd(-7,7),-END+.6,END-.6):dark.length?dark[Math.floor(Math.random()*dark.length)]:rnd(-END,END)}}
    else if(S.mode===LEAN){if(g.t>2.8){S.mode=WALK;g.t=0;g.off=7;g.goal=clamp(S.z+(S.z>8||S.z>-8&&Math.random()<.5?-1:1)*rnd(12,26),-END+.6,END-.6)}}
    else{const v=S.mode===RUSH?4.7:1.2+.07*pipsOn()+(g.q2>0?.45:g.off>0?.95:0);g.off=Math.max(0,(g.off||0)-dt);g.q2=Math.max(0,(g.q2||0)-dt);const d=g.goal-S.z,s=v*dt;if(Math.abs(d)<=s){S.z=g.goal;S.mode=S.mode===RUSH?LEAN:LISTEN;g.t=0;g.w=rnd(1.4,3)}else S.z+=Math.sign(d)*s}
    if(S.mode!==RUSH)for(const r of live_){if(r.loud){heard(r.z,1);break}if(r.soft&&Math.abs(r.z-S.z)<6&&S.mode!==LEAN){if(S.mode===LISTEN&&g.t>.5){S.mode=WALK;g.t=0}g.goal=clamp(r.z,-END+.5,END-.5);g.q2=1}}
    else{const l=live_.find(r=>r.loud);if(l)g.goal=clamp(l.z,-END+.5,END-.5)}}
  const pipsOn=()=>{let n=0;for(let i=0;i<6;i++)n+=S.mask>>i&1;return n};

  let px=me.x,pz=me.z,air=0,emo=null;
  function listen(dt){const sp=Math.hypot(me.x-px,me.z-pz)/Math.max(dt,.001);px=me.x;pz=me.z;S.sp=lerp(S.sp||0,Math.min(sp,6),Math.min(1,dt*14));let n=S.sp>2.75?1:S.sp>.35?.42:0;if(me.y>.02)air=1;else if(air){air=0;n=1;S.thud=.25}if((S.thud=Math.max(0,(S.thud||0)-dt))>0)n=1;
    const e=E&&E.current;if(e)n=Math.max(n,e.loud?1:.1);const v=live.voice&&live.voice.test;if(v&&v.on&&!v.muted&&v.level>.22)n=1;if(S.strike>=0)n=Math.max(n,.3);S.noise=n>S.noise?n:Math.max(n,S.noise-dt*1.8);S.loud=n>=1?.6:Math.max(0,S.loud-dt)}

  function hunt(dt,t){S.t+=dt;
    /* the clock is the same for everybody, however slow a computer is or how long this page was out of sight */
    if(!own){const c=clock();if(c.id!==S.id||c.t-S.t>25&&S.alive){S.over=S.id;finish(1);return say('Ghost Hour went on without you.',5)}if(c.t>S.t)S.t=c.t}
    const on=here(),ot=others(),cr=crew();if(cr.took&&S.alive&&LEN-S.t>4)return lose(cr.took);if(on&&!S.hidden)S.had=cr.on;myId=live.riders&&live.riders.uid||'';if(!on){S.away+=dt;S.hidden=true;S.k=0;if(out)out.gain.value=0;S.strike=-1;if(S.away>25){S.over=S.id;finish(1);say('Ghost Hour went on without you.',5)}return}if(S.hidden){S.hidden=false;if(out)out.gain.value=1;if(S.had&&!cr.on&&S.alive){finish(1);return say('Ghost Hour went on without you.',5)}}S.away=0;
    if(!S.alive){/* silence. Nothing on the screen gives it away */lights(dt,t);S.k=0;if(S.t-S.t0>S.hit&&(film.ok||0)>=(reduce?3:9)||S.t-S.t0>12){if((film.ok||0)>=3)strike();else if(!S.told)S.told=S.t;/* no pictures to show: still let the others know */else if(S.t-S.told>3){film=null;finish(2)}}return}
    if(!ride.paused)listen(dt);else S.noise=S.loud=0;
    /* everybody still in: what they have lit, and what he can hear of them */
    const list=[{in:true,z:me.z,loud:S.loud>0,soft:S.noise>.35}];let boss=null,rank=0;
    ot.forEach((r,id)=>{const g=read(r.to&&r.to[4]);if(!g||performance.now()-(r.at||0)>20000&&!g.z)return;for(let i=0;i<6;i++)if((g.mask&~S.mask)>>i&1){S.mask|=1<<i;play('bell',.9,[lx(i),1.4,LZ[i]],{reach:12});noise(LZ[i],1)}
      if(g.st!==2){list.push({in:true,z:r.z,loud:g.st===3,soft:r.speed>.5||g.st===1});if(id<myId)rank++}
      if(g.z!=null&&performance.now()-r.at<2600&&(!boss||id<boss.id))boss={id,g}});
    if(boss&&boss.id<myId||boss&&!S.host&&S.t<2){S.host=false;S.lost=0}else if(boss)S.host=true;else if((S.lost+=dt)>(S.t<3?.2+rank*2.6:1+rank*2.6))S.host=true;if(!ot.size)S.host=true;
    if(S.host)think(dt,list);else if(boss){const d=boss.g.z-S.z;S.mode=boss.g.mode;const v=S.mode===RUSH?5.4:Math.abs(d)>3?5:1.9;if(Math.abs(d)>.35||S.mode===LEAN||S.mode===LISTEN)S.z+=clamp(d,-v*dt,v*dt)}
    body3(dt,t);lights(dt,t);voices(dt,t);
    /* my lantern */
    if(S.strike>=0){const i=S.strike;S.on+=dt;if(S.sp>.6||beside()<0||S.mask>>i&1||ride.paused)S.strike=-1;else if(S.on>=LIGHT){S.mask|=1<<i;S.strike=-1;bell(i);if(S.mask!==63)say(6-pipsOn()+(6-pipsOn()===1?' lantern':' lanterns')+' to go. He heard that.',3)}}
    ring.hidden=S.strike<0;if(S.strike>=0)ring.style.setProperty('--p',(S.on/LIGHT).toFixed(3));
    const left=Math.max(0,LEN-S.t);set(tE,Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0'));pips.forEach((e,i)=>e.classList.toggle('on',!!(S.mask>>i&1)));const lab=pipsOn()+' of 6 lanterns lit';if(pipE.getAttribute('aria-label')!==lab)pipE.setAttribute('aria-label',lab);
    nE.style.setProperty('--n',S.noise.toFixed(2));nE.style.setProperty('--c',S.noise>.8?'#ff4a3d':S.noise>.35?'#ffb14d':'#9fb7a6');set(nT,S.noise>.8?'He hears you':S.noise>.25?'Quiet':'Silent');
    if(S.mask===63)return win();if(left<=0)return caught();
    const d=Math.hypot(S.x-me.x,S.z-me.z);if(S.t>S.safe&&!ride.paused&&d<1.55&&(S.noise>.35||S.mode===RUSH&&S.noise>.2))caught()}

  /* ---- where he stands and how he moves ---- */
  function body3(dt,t){if(!man)return;const dz=S.z-(S.pz==null?S.z:S.pz);S.pz=S.z;const sp=Math.abs(dz)/Math.max(dt,.001);S.v=lerp(S.v||0,Math.min(sp,6),Math.min(1,dt*6));
    /* he goes round the poles, and round you: close enough to touch */
    const lz=S.z-Math.round(S.z/F)*F,gate=Math.abs(lz)>CL/2-1.2,pole=Math.min(Math.abs(Math.abs(lz)-3.3)/1.3,1),close=1-smooth((Math.abs(S.z-me.z)-.5)/1.6),aim=gate?0:lerp(lerp(.52*(S.side||1),Math.sin(t*.4)*.18,pole),me.x>0?-.62:.62,close);S.x+=clamp(aim-S.x,-dt*1.3,dt*1.3);if(pole===1&&close===0)S.side=S.x<0?-1:1;
    if(Math.abs(dz)>.0005){const f=dz>0?0:PI;let a=f-S.face;a=Math.atan2(Math.sin(a),Math.cos(a));S.face+=a*Math.min(1,dt*(S.mode===RUSH?9:3.2))}
    const f0=S.u;S.u+=S.mode===RUSH?S.v*dt/2.9:S.mode===WALK?S.v*dt/1.75:0;if(Math.floor(f0*2)!==Math.floor(S.u*2)&&S.v>.3)step();S.lu=(S.lu||0)+dt*(S.mode===LISTEN?.32:.15);S.le=S.mode===LEAN?Math.min(1,(S.le||0)+dt*1.1):Math.max(0,(S.le||0)-dt*1.6);
    const want=[S.mode===WALK,S.mode===LISTEN,S.mode===RUSH,S.mode===LEAN];let sum=0;S.mix=S.mix.map((m,i)=>{m+=((want[i]?1:0)-m)*Math.min(1,dt*(S.mode===RUSH?9:4.5));sum+=m;return m});
    const dx=me.x-S.x,dZ=me.z-S.z,d=Math.hypot(dx,dZ);let a=Math.atan2(dx,dZ)-S.face;a=Math.atan2(Math.sin(a),Math.cos(a));const turn=d<5&&S.mode!==RUSH&&Math.abs(a)<2?clamp(a,-1.15,1.15)*smooth((5-d)/3)*.85:0;S.yaw+=(turn-S.yaw)*Math.min(1,dt*2.4);S.pitch+=((d<2.4&&S.mode!==RUSH?.38*smooth((2.4-d)/1.2):0)-S.pitch)*Math.min(1,dt*2);
    S.open+=((S.mode===RUSH?1:S.mode===LEAN?.55:d<2.6?.35:.06)-S.open)*Math.min(1,dt*(S.mode===RUSH?7:1.6));
    man.mesh.position.set(S.x,0,S.z);man.mesh.rotation.y=S.face;man.mesh.updateMatrixWorld();man.pose(S.mix.map((m,i)=>[CLIP[i],i===LISTEN?S.lu:i===LEAN?S.le:S.u,m/sum]),S.yaw,S.pitch,Math.round(S.open*25)/25);shade.position.x=S.x;shade.position.z=S.z}

  /* ---- light. Slow on purpose: nothing here may flash ---- */
  function lights(dt,t){live.light(0,.0004);live.exposure=E0*1.18;uH.value=Math.min(1,uH.value+dt*2);const d=S.vis?Math.hypot(S.x-me.x,S.z-me.z):99;
    for(let i=0;i<6;i++){const on=S.mask>>i&1,l=S.strike===i?.22+.35*S.on/LIGHT:0,near=S.vis?smooth((5-Math.abs(S.z-LZ[i]))/3.5):0,aim=on?1.55*(1-.62*near)*(1+.05*Math.sin(t*5.1+i*2)+.04*Math.sin(t*8.3+i)):l;lamp[i]+=(aim-lamp[i])*Math.min(1,dt*3);uHL[i].set(lx(i),1.42,LZ[i],lamp[i])}
    let hx=0,hy=-9,hz=0;if(S.vis&&man){man.hand(w3);hx=w3.x+Math.sin(t*2.1)*.02;hy=w3.y-.2;hz=w3.z}lamp[6]+=((S.vis?1.5+.15*Math.sin(t*2.3)+(S.mode===RUSH?.6:0):0)-lamp[6])*Math.min(1,dt*(S.vis?2.5:12));lampAt(6,v.set(hx,hy,hz));uHL[6].set(hx,hy,hz,lamp[6]);lampF.instanceMatrix.needsUpdate=lampG.instanceMatrix.needsUpdate=true;
    if(man)man.mesh.visible=S.vis;shade.visible=S.vis;
    for(let i=0;i<7;i++){const k=lamp[i]/(i===6?1.1:1.5);lampG.setColorAt(i,i===6?c3.setRGB(.62*k+.02,.012*k,.006*k):c3.setRGB(3.4*k+.015,1.7*k+.012,.6*k+.01));const q=uHL[i];v.set(q.x,q.y,q.z);w3.copy(cam.position).sub(v);const far=w3.length()||1;v.addScaledVector(w3,Math.min(.12/far,.5));const s=(i===6?1.5:1.9)*Math.min(1,.35+far*.16);m4.compose(v,cam.quaternion,w3.setScalar(k>.02?s:.0001));halo.setMatrixAt(i,m4);halo.setColorAt(i,i===6?c3.setRGB(.75*k,.07*k,.035*k):c3.setRGB(.7*k,.36*k,.13*k))}
    lampG.instanceColor.needsUpdate=halo.instanceColor.needsUpdate=halo.instanceMatrix.needsUpdate=true}

  /* ---- what you hear of him: his feet and keys, his breath, a tune he hums, and nothing at all when he is beside you ---- */
  let foot=0;function step(){const k=S.mode===RUSH;foot++;const n=play('step'+foot%4,k?1.15:.95,'him',{reach:k?13:8,rate:k?rnd(1.05,1.15):rnd(.94,1.02)});if(n)n.y=.1;if(!k&&foot%2)play('keys'+foot%3,.5,'him',{reach:4.5,rate:rnd(.94,1.05)});if(!k&&foot%5===0)play('creak',.4,'him',{reach:6,rate:rnd(.85,1.1)})}
  let tB=2,tH=9,tK=14,was=WALK;function voices(dt,t){const d=Math.hypot(S.x-me.x,S.z-me.z),rush=S.mode===RUSH,q=rush?1:smooth((d-1.5)/1.8);S.near+=(q-S.near)*Math.min(1,dt*(q<S.near?3.5:1.6));S.k=.42*S.near;if(ctx.hush)ctx.hush(0);
    if(!ac||!out)return;const n0=ac.currentTime;nodes=nodes.filter(n=>n.end>n0);nodes.forEach(n=>n.at&&place(n));const g=(n,v)=>n&&n.g.gain.setTargetAtTime(v,n0,.18);if(!bed&&bank.x){bed=play('bed',0,null,{loop:1});ten=play('tension',0,null,{loop:1});heart=play('heart',0,null,{loop:1})}
    g(bed,.45*S.near);g(ten,(rush?.85:.7*smooth((11-d)/8))*S.near);g(heart,.9*smooth((8-d)/5)*(.35+.65*S.near));if(heart)heart.s.playbackRate.setTargetAtTime(rush?1.5:1+.35*smooth((6-d)/4),n0,.4);
    vig.style.opacity=(.35+.55*smooth((7-d)/5.5)).toFixed(2);
    if(S.mode!==was){if(rush)play('shriek'+Math.floor(Math.random()*2),1.15,'him',{reach:16});else if(S.mode===LISTEN)play('sniff',.8,'him',{reach:5});else if(S.mode===LEAN)play('crack',.9,'him',{reach:7});was=S.mode}
    if((tB-=dt)<0&&!rush){if(d<9&&d>1.2)play('breath'+Math.floor(Math.random()*3),d<3?.75:.9,'him',{reach:3.2,rate:rnd(.92,1.04)});tB=rnd(2.6,3.6)}
    if((tH-=dt)<0){if(!rush&&d>4)play('hum',.85,'him',{reach:10});tH=rnd(17,26)}
    /* and sometimes the train plays along, somewhere he is not */
    if((tK-=dt)<0){const r=Math.random(),z=clamp(me.z+(Math.random()<.5?-1:1)*rnd(5,13),-END,END);if(d>6&&!rush){if(r<.3)play('knock',.9,[rnd(-1.6,1.6),1.5,z],{reach:9});else if(r<.55)play('whisper'+Math.floor(Math.random()*2),.6,[Math.sin(cam.rotation.y)*.35+me.x,1.6,me.z+Math.cos(cam.rotation.y)*.35],{reach:3});else if(r<.8)play('drag',.8,[0,2.6,z],{reach:9});else play('child',.55,[0,1.1,z],{reach:9})}tK=rnd(11,21)}}

  /* ---- each frame ---- */
  function update(dt,t){if(S.dead)return;
    if(msgT>0&&S.st!=='warn'){msgT-=dt;if(msgT<=0)msg.textContent=''}
    if(S.st==='film')return show(dt);
    if(S.st==='hunt')return hunt(dt,t);
    if(S.st==='won'){S.t+=dt;S.k=smooth(S.t/3);lights(dt,t);const k=smooth((S.t-.4)/2.2);live.light(k,Math.pow(k,2));uH.value=1-.999*k;if(S.t>3.2){finish(.1);S.gift=here()?1.2:0}return}
    if(S.st==='back'){S.t+=dt;const k=smooth(S.t/S.back);S.k=k;live.light(k,k);live.exposure=E0;if(ctx.hush)ctx.hush(1);if(S.t>=S.back){S.st='idle';S.k=1;live.light(1,1)}return}
    if(S.gift>0&&(S.gift-=dt)<=0)reward();
    if(ride.ended)return;
    /* the clock. A preview has its own, which starts once the train is moving */
    const ms=now();let w;if(own){if(S.over===0)return;if(ride.phase==='cruise'&&!S.own0)S.own0=ms+16000;w={id:0,t:S.own0?(ms-S.own0)/1000:-999}}else w=clock();
    if(w.id===S.over||live.away||live.busy)return;S.id=w.id;const cr=crew(),late=w.t>30&&!cr.on&&unsure();/* joining late is for a rider whose friends are still in it */
    /* the other scare doesn't start shortly before a hunt or while it can still be joined */
    const ys=live.yoruState;if(ys&&ys.st==='idle'&&w.t>-WARN-30&&w.t<LEN*.8&&!late)ys.stare=0;
    if(S.st==='idle'){if(w.t>=-WARN&&w.t<LEN*.8&&!scare()&&ride.seconds>=8&&!ride.paused&&!late&&!cr.took){warn();S.rush=w.t>-6?6:0}else return}
    if(S.st==='warn'){S.t+=dt;
      if(scare()){/* the other one was first. This hunt can still be joined after it */S.st='idle';S.k=1;root.classList.remove('gh-w');msg.textContent='';hush(.4);return}
      if(cr.took)return lose(cr.took);
      if(w.t<-WARN-5){/* the computer's own clock was wrong, and the right time has come in */finish(1);S.over=-1;msg.textContent='';return}
      if(w.t>LEN*.85||late&&S.t>8){finish(1);msg.textContent='';return}
      const left=S.rush?S.rush-S.t:-w.t,u=clamp(1-left/WARN,0,1);
      /* each dip takes two seconds or more, so this never flashes */
      S.dip-=dt;if(S.dip<=0){S.dip=rnd(5.5,8)-3*u;S.d0=0;S.deep=.35+.5*u;play('lampdie'+Math.floor(Math.random()*2),.35+.4*u,null)}S.d0=(S.d0||0)+dt;const e=S.d0<1.1?smooth(S.d0/1.1):1-smooth((S.d0-1.1)/1.4),b=(1-.45*u)*(1-S.deep*clamp(e,0,1));live.light(b,b);S.k=1-.5*u;
      if(!S.rang&&S.t>1.2){S.rang=1;play('chime',.8,null)}if(S.rang===1&&S.t>4.2){S.rang=2;play('speaker',.85,null)}if(S.rang===2&&u>.62){S.rang=3;play('hum',.5,[0,1.5,me.z>0?-END:END],{reach:30});bed=play('bed',0,null,{loop:1});if(bed)bed.g.gain.setTargetAtTime(.4,ac.currentTime,3)}
      if(left<=0){if(ride.phase==='cruise'&&!ride.talking&&!ride.paused&&here()){hush(.2);msg.textContent='';begin(own?0:Math.max(0,w.t))}else if(!document.hidden&&!document.hasFocus())why('Ghost Hour has started. Click the train to join.');else if(ride.talking)why('Ghost Hour has started. Finish talking to join.')}}}
  live.hooks.push(update);
  live.ends.push(()=>{S.dead=true;S.st='idle';live.hunt=null;hush(.2);uH.value=0;film&&film.im.forEach(m=>m&&m.close());film=null;if(ctx.hush)ctx.hush(1);if(man)man.free();[lampF,lampG,halo].forEach(e=>e.dispose());bin.forEach(e=>e.dispose())});
  live.ghostState=S}

/* ---- the city, while a hunt is on somewhere down the line: once in a while, very far off ---- */
let far=null,farAt=0;
function city(audio){const w=when(Date.now());if(!w.on||document.hidden||!document.hasFocus())return;const a=audio(),n=performance.now();if(!a||n<farAt)return;farAt=n+rnd(38000,65000);if(!far)far=get('c.mp3','arrayBuffer').then(b=>new Promise((ok,no)=>{const p=a.decodeAudioData(b,ok,no);if(p&&p.catch)p.catch(no)})).catch(()=>{far=null});
  far.then(b=>{if(!b)return;const s=a.createBufferSource(),g=a.createGain();s.buffer=b;g.gain.value=.5;s.connect(g).connect(a.destination);s.start()})}
/* where each sound is: [file, start, length]. Written by sound7.py */
const MARKS={step0:['s',0.2,1.6],step1:['s',2.0,1.6],step2:['s',3.8,1.6],step3:['s',5.6,1.6],keys0:['s',7.4,1.15],keys1:['s',8.75,1.15],keys2:['s',10.1,1.15],creak:['s',11.45,1.6],sniff:['s',13.25,2.4],crack:['s',15.85,2.0],breath0:['s',18.05,2.85],breath1:['s',21.1,3.2],breath2:['s',24.5,3.55],shriek0:['s',28.25,3.0],shriek1:['s',31.45,3.0],whisper0:['s',34.65,3.7458],whisper1:['s',38.5958,3.1818],knock:['s',41.9776,3.2],drag:['s',45.3776,4.8],child:['s',50.3776,2.6541],match:['s',53.2318,1.5],bell:['s',54.9318,5.0],far:['s',60.1318,3.5],gone:['s',63.8318,6.2667],hum:['s',70.2984,14.6],attack:['x',0.2,5.6],dark:['x',6.0,4.2],surge:['x',10.4,5.8],chime:['x',16.4,4.7],speaker:['x',21.3,9.7789],lampdie0:['x',31.2789,3.0],lampdie1:['x',34.4789,3.0],bed:['x',37.7789,11.0],tension:['x',49.1789,7.0],heart:['x',56.5789,1.0]};
window.P12Ghost={attach,when,city,LEN,WARN};
})();
