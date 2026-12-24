/* Platform 12: other riders on The Last Train, live. An add-on for metro.js, loaded by index.html: P12Riders.attach(live, {uid, app, url}).
   The connection, the riders' looks and the database rules are the study train's (train.js, api.kit). The Last Train uses trains 51 to 90.
   A rider here is {n: name, t: time boarded, s: window, p: "x,z,heading,pose"} (heading also carries emotes, see emotes.js), c: {latest chat message}, pose 0 standing, 1 sitting, 2 jumping, 3 talking to a passenger, plus 1000 times the Ghost Hour number (ghosthour.js).
   Only the riders are shared. Stops, passengers and conversations are each rider's own, so nobody has to wait for anybody. */
(function(){
const TRAINS={from:51,to:90,full:8},PI=Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k;
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const css=`
.rl-tags{position:absolute;inset:0;overflow:hidden;pointer-events:none;isolation:isolate}
.rl-tag{position:absolute;left:0;top:0;width:max-content;max-width:230px;padding:7px 11px 8px;border-radius:8px;background:rgba(10,12,16,.86);will-change:transform;transform-origin:50% 100%}
.rl-tag b{display:block;font:600 15px/1.25 var(--F);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rl-tag b::before,.rl-s::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px;background:#5fdc93}
.rl-tag span{display:block;font:500 13px/1.3 var(--N);color:#ffcf6e;white-space:nowrap}
.rl-s{margin:12px 0 0;font-size:13px;line-height:1.4;color:#d5d7da}
.rl-s:not(.on)::before{background:#8b9098}
.rl-l{list-style:none;margin:6px 0 0;padding:0;max-height:22vh;overflow:auto;font-size:13px}
.rl-l li{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid rgba(255,255,255,.1)}
.rl-l b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rl-l span{color:#c4c7cc;white-space:nowrap}
@media(max-width:640px){.rl-l{max-height:12vh}.rl-tag{padding:5px 9px 6px}.rl-tag b{font-size:13px}}
@media(max-height:480px){.rl-s{margin-top:8px}.rl-l,.mt-line .tm-f button{display:none}}
`;
const TXT={wait:'Connecting to other riders…',lost:"Can't reach other riders right now. You're riding solo.",off:"Live riders aren't switched on yet. You're riding solo.",moved:'You boarded in another window, so other riders see you there.',full:"That private carriage is full. You're riding solo."};
function attach(live,o){
  const E=live.emotes||null,T=live.T,K=window.P12Train.kit,root=live.root,cam=live.camera,me=live.me,ride=live.ride,ctx=live.ctx,{F,CL,CW}=live.size,SEAT=CW-.33,END=F+CL/2-.3;
  if(!document.getElementById('rlCss')){const s=$('style');s.id='rlCss';s.textContent=css;document.head.appendChild(s)}
  const tags=$('div','rl-tags'),stat=$('p','rl-s'),list=$('ul','rl-l');stat.setAttribute('role','status');list.hidden=true;root.insertBefore(tags,root.querySelector('.mt-dot'));root.querySelector('.mt-line').append(stat,list);
  /* a soft round shade under each rider's feet */
  const c=document.createElement('canvas');c.width=c.height=64;{const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}
  const blobG=new T.PlaneGeometry(.85,.85),blobM=new T.MeshBasicMaterial({map:window.P12GL.keep(new T.CanvasTexture(c)),transparent:true,depthWrite:false});
  K.css();
  const touch=matchMedia('(pointer:coarse)').matches,bar=live.menu||root.querySelector('.mt-btns'),slot=live.slot||bar,fold=window.P12Menu&&window.P12Menu.fold(stat,list,touch),talk=K.chat(root,{touch,bar:slot,me:ctx.name||'Rider',now:()=>now(),send:t=>net?net.say(t):Promise.reject(new Error('offline')),report:ctx.report,
    bubble(id,t){const r=others.get(id);if(r)r.bh=K.speech(r.tag,t)},sound(){ctx.play(1175,0,.12,.02,'triangle')}});live.chat=talk;
  const others=new Map(),V=new T.Vector3();let net=null,voice=null,state='wait',begun=false,over=false,liveAt=0,secs=0,slow=0;

  /* a private carriage (carriage.js): the invite code, and friends to send it to */
  const priv=()=>!!(ctx.carriage&&ctx.carriage.room()),bInv=$('button','mt-b','Invite');bInv.type='button';bInv.hidden=true;bar.append(bInv);
  bInv.onclick=()=>{if(live.away||live.hunt||live.frozen||ride.paused||ride.talking||ride.ended)return;live.card('<h2>Invite to this carriage</h2><div class="rl-pc" style="margin-top:14px"></div>',[['Back to the ride',live.resume,1]],live.resume);ctx.carriage.panel(root.querySelector('.rl-pc'))};

  /* ---- what comes in ---- */
  const parse=s=>{const a=String(s).split(',').map(Number);return a.length===4&&a.every(Number.isFinite)?[clamp(a[0],-CW,CW),clamp(a[1],-END,END),a[2],a[3]%1000,Math.floor(a[3]/1000)]:null};
  /* a rider who got off at The Abandoned Station (station.js) sends a text that starts with ~. They are not on the train then */
  const OFF=/^~[0-9a-z]{17}$/;
  function onRider(id,v){const off=OFF.test(v.p);let r=others.get(id);const q=off?[999,0,0,0,0]:parse(v.p);if(!q)return;
    if(!r){const b=K.rider(id,live.people,false,v.a),tag=$('div','rl-tag','<b></b><span></span>'),blob=new T.Mesh(blobG,blobM);blob.rotation.x=-PI/2;blob.position.y=.016;b.root.add(blob);live.scene.add(b.root);tags.appendChild(tag);const mk=window.P12Creator&&window.P12Creator.badge(id);if(mk)tag.firstChild.insertAdjacentHTML('afterend',mk);if(ctx.flame)ctx.flame(id).then(h=>tag.insertAdjacentHTML('beforeend',h));
      r={id,b,tag,blob,nm:tag.querySelector('b'),tm:tag.querySelector('span'),x:q[0],z:q[1],from:q,to:q,k:1,speed:0,aside:0};b.st.yaw=q[2];b.st.sit=q[3]===1?1:0;others.set(id,r);
      if(state==='live'&&performance.now()-liveAt>1500){/* the creator gets a pop-up of their own (creator.js), but never during a scare, a talk or a Ghost Hour */if(!(mk&&window.P12Creator.arrived(root,v,()=>ride.paused||ride.talking||live.frozen||live.scare||live.hunt||live.away||live.solo||ride.ended,()=>others.has(id))))live.tell(String(v.n)+' boarded the train.',4);ctx.play(784,0,.18,.03,'triangle');ctx.play(988,.12,.25,.03,'triangle')}}
    else{r.from=[r.x,r.z];r.k=0;if(Math.hypot(q[0]-r.x,q[1]-r.z)>3.5){r.x=q[0];r.z=q[1];r.k=1}if(q[3]===2&&r.to[3]!==2)r.b.st.jump=0;r.to=q}
    r.far=off?v.p:null;r.at=performance.now();if(E&&!off){if(!r.em)r.em=E.rider(r.b,id);r.em.set(v.p)}
    r.name=String(v.n||'Rider').slice(0,24);r.nm.textContent=r.name;if(typeof v.t==='number')r.t=v.t;talk.got(id,r.name,v.c);ticks()}
  function drop(id){const r=others.get(id);if(!r)return null;if(r.em)r.em.gone();live.scene.remove(r.b.root);r.b.dispose();r.tag.remove();others.delete(id);return r}
  function onGone(id){const r=drop(id);if(r&&state==='live')live.tell(r.name+' got off the train.',3);ticks()}
  function onState(s){if(over)return;if(s==='live'&&state!=='live')liveAt=performance.now();state=s;if(s!=='live'&&s!=='wait')[...others.keys()].forEach(drop);talk.ready(s==='live');if(voice&&s==='live')voice.up();ticks()}
  /* an add-on emptied the train for this rider only. In a Ghost Hour (ghosthour.js) the riders stay, unless it is a preview */
  const away=()=>live.solo&&!(live.hunt&&!live.hunt.own);
  const now=()=>net?net.now():Date.now();live.now=now;const set=(e,t)=>{if(e.textContent!==t)e.textContent=t};
  /* once a second, and when somebody gets on or off */
  function ticks(){const n=now();others.forEach(r=>set(r.tm,r.far?'Off the train':r.to[3]===3?'Talking to a passenger':K.clock(r.t?n-r.t:0)+' on board'));
    stat.classList.toggle('on',state==='live');set(stat,state==='live'?(priv()?others.size?`Private carriage. ${others.size+1} riders on board`:'Private carriage. Nobody else is here yet':others.size?`Live. ${others.size+1} riders on board`:"Live. You're the only rider right now"):TXT[state]);
    const rows=[...others.values()].sort((a,b)=>(a.t||0)-(b.t||0));list.hidden=!rows.length;if(fold)fold();while(list.children.length>rows.length)list.lastChild.remove();while(list.children.length<rows.length)list.appendChild($('li','','<b></b><span></span>'));
    rows.forEach((r,i)=>{const z=r.to[1];list.children[i].classList.toggle('mkr',!!window.P12Creator&&window.P12Creator.is(r.id));set(list.children[i].firstChild,r.name);set(list.children[i].lastChild,r.far?'Platform 0':z<-F/2?'Front carriage':z>F/2?'Rear carriage':'Middle carriage')})}

  /* ---- what goes out ---- */
  const turn0=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const line=()=>live.away?live.away.code():[(me.sitting?Math.sign(me.x)*SEAT:me.x).toFixed(2),me.z.toFixed(2),(Math.round(turn0(me.yaw)*12)/12).toFixed(2)+(E?E.code:''),(me.sitting?1:me.y>0?2:ride.talking?3:0)+1000*(live.hunt?live.hunt.code():0)].join(',');
  /* riders appear to each other once they press Start, not while they read the first card */
  function begin(){begun=true;bInv.hidden=!priv();slow=setTimeout(()=>{if(state==='wait')onState('lost')},9000);
    K.loadLive().then(()=>{if(over)return;net=K.live({uid:o.uid,app:o.app,url:o.url,name:ctx.name||'Rider',look:ctx.look,room:priv()?ctx.carriage.room():''},{state:onState,rider:onRider,gone:onGone,moved:()=>{if(voice){voice.stop();voice=null;live.voice=null}onState('moved')}},TRAINS);net.first(line());addVoice();
    if(ctx.battle)ctx.battle({net,root,bar,btn:'mt-b',count:()=>others.size,alarm:hunted,ok:()=>state!=='moved'&&!ride.paused&&!ride.talking&&!talk.open&&!live.frozen&&!live.away&&!live.scare&&!hunted()})}).catch(()=>onState('lost'))}

  /* a quiz battle (battle.js) must not cover the train while something is hunting the rider, or start then */
  const hunted=()=>!!live.hunt||!!(live.ghostState&&live.ghostState.st&&live.ghostState.st!=='idle')||!!(live.stationState&&live.stationState.st==='ask');

  /* voice chat (voice.js). It stays out of the way if it can't load. */
  function addVoice(){K.loadVoice().then(()=>{if(over||voice||state==='moved')return;live.voice=voice=window.P12Voice.attach({F:window.FBRT,net,root,uid:o.uid,me:()=>live.away?live.away.me:me,others,car:z=>live.away?0:z<-F/2?0:z>F/2?2:1,alone:away,
    audio:ctx.audio,mutes:K.mutes,bar:slot,touch,report:ctx.report,play:ctx.play,tell:(t,s)=>live.tell(t,s)});if(state==='live')voice.up()}).catch(()=>{})}

  /* ---- each frame ---- */
  function frame(dt,t){if(!begun){if(ride.paused)return;begin()}
    if(net)net.send(line(),others.size);
    if((secs+=dt)>=1){secs=0;ticks()}
    const alone=away(),clear=!(alone||live.frozen||ride.talking||ride.paused);talk.show(clear);if(voice)voice.show(clear);const hide=alone,W=root.clientWidth,H=root.clientHeight;
    others.forEach((r,id)=>{/* one of us is at the station: those two riders are not in the same place */
      if(r.far||live.away){const s=r.far&&live.away?live.away.rider(id,r,dt,t):null;let on=false;if(s){V.set(s.x,s.y,s.z).project(s.cam);on=V.z<1&&V.z>-1&&Math.abs(V.x)<1.15&&V.y>-1.2&&s.d<14}else r.b.root.visible=false;r.off=true;if(r.on!==on){r.on=on;r.tag.style.display=on?'':'none'}
        if(on){const k=clamp(1.1-s.d*.05,.5,1);r.tag.style.transform=`translate(${((V.x+1)/2*W).toFixed(1)}px,${Math.max((1-V.y)/2*H,(60+(r.bh||0))*k).toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(3)})`}return}
      if(r.off){r.off=false;live.scene.add(r.b.root)}
      const q=r.to,a=r.k<1?Math.min(1,r.k+dt/.24):1;if(r.k<1){r.k=a;r.x=lerp(r.from[0],q[0],a);r.z=lerp(r.from[1],q[1],a)}
      const ts=r.k<1?Math.hypot(q[0]-r.from[0],q[1]-r.from[1])/.24:0;r.speed+=(ts-r.speed)*Math.min(1,dt*8);
      /* on this screen a passenger may be in their seat: then they stand in front of it */
      const s=Math.sign(q[0])||1,sit=q[3]===1&&!live.used(s,q[1]),x=q[3]===1&&!sit?s*(CW-.92):r.x;
      /* two riders can stand in the same spot, for one when talking to the same passenger: keep an arm's length on screen */
      const dx=x-cam.position.x,dz=r.z-cam.position.z,near=!sit&&Math.hypot(dx,dz)<.62;r.aside+=((near?(dz<0?-.62:.62)-dz:0)-r.aside)*Math.min(1,dt*8);
      const z=r.z+r.aside;r.b.root.visible=!hide;r.b.root.position.set(x,0,z);if(r.em)r.em.place(x,z,sit);r.blob.visible=!sit;
      if(!hide)r.b.pose(dt,t,{sit,speed:sit?0:r.speed,bodyYaw:q[3]===1?s*PI/2:q[2],headYaw:q[2]});
      V.set(x,r.b.top()+.12,z).project(cam);const d=Math.hypot(x-cam.position.x,z-cam.position.z),on=!hide&&V.z<1&&V.z>-1&&Math.abs(V.x)<1.15&&V.y>-1.2;r.b.detail(d<4.5);
      if(r.on!==on){r.on=on;r.tag.style.display=on?'':'none'}if(!on)return;
      const k=clamp(1.18-d*.055,.55,1.1),y=Math.max((1-V.y)/2*H,(60+(r.bh||0))*k);r.tag.style.transform=`translate(${((V.x+1)/2*W).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(3)})`;const zi=Math.round(1000-d*10);if(r.zi!==zi){r.zi=zi;r.tag.style.zIndex=zi}})}
  live.taken=(s,z)=>[...others.values()].some(r=>r.to[3]===1&&Math.sign(r.to[0])===s&&Math.abs(r.to[1]-z)<.35);
  live.hooks.push(frame);live.ends.push(()=>{over=true;clearTimeout(slow);if(voice)voice.stop();if(net)net.stop();talk.stop()});
  /* not everybody starts on the same spot */
  me.x=(Math.random()-.5)*.8;me.z=.9+Math.random();
  live.riders={get net(){return state==='moved'?null:net},others,uid:o.uid,state:()=>state};ticks()}
window.P12Riders={attach};
})();
