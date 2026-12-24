/* Platform 12: things the creator starts for everybody on their train. An add-on for The Ride, loaded by index.html after ride-live.js: P12Spawn.attach(live).
   The creator's panel writes one small entry, spawn/{train} = {k: what, t: server time, d: seconds until it begins}, in the Realtime Database.
   Every rider on that train listens to it and starts the same thing themselves. Only the creator's account may write there: that is decided by
   database.rules.json, not by hiding the button. City events use spawn/city in the same way, see index.html.
   k: hunt, zero (station.js), her and him (yoru.js), end (stops a Ghost Hour), p-{id} (a secret passenger in metro.js).
   Ghost Hour and Platform 0 take their times from when(). It is the usual clock unless something was started by hand. Riders who
   turned Scary surprises off never load those files, so nothing here can reach them. */
(function(){
const PRE={hunt:20,zero:26},LATE=20,TRY=60;                        /* seconds: the warning each gets, how old a scare may be when it arrives, how long a passenger waits for a free moment */
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const css=`.sp-n{margin:4px 0 0}.sp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin:8px 0 4px}
.sp-g button{min-height:46px;padding:8px 12px;border-radius:8px;border:1px solid rgba(20,22,26,.28);border-left:4px solid var(--c,#8b9098);background:rgba(255,255,255,.55);color:inherit;font:600 14px/1.25 var(--F);text-align:left;cursor:pointer}
.sp-g button:hover:not(:disabled){background:#fff}.sp-g button:focus-visible{outline:3px solid #1f5fff;outline-offset:2px}.sp-g button:disabled{opacity:.45;cursor:default}`;
function attach(live){if(live.spawn||!live.riders)return;
  const ctx=live.ctx,ride=live.ride,root=live.root,S={hunt:null,zero:null,halt:null,room:0,off:null,seen:null,last:null,pending:false,wait:null,note:0,dead:false};
  const net=()=>live.riders.net,now=()=>live.now?live.now():Date.now(),F=()=>window.FBRT;
  const LEN={hunt:()=>window.P12Ghost.LEN+30,zero:()=>window.P12Station.LIMIT+90};

  /* the clock the two add-ons ask. base: their own */
  function when(kind,ms,base){const f=S[kind],n=base(ms);let w=n;
    if(f){const t=(ms-f.at)/1000,len=LEN[kind]();if(t<len)w={id:f.id,at:f.at,t,warn:t<0,on:t>=0};
      /* the usual one is skipped when it would come right on top */
      else if(Math.abs(n.at-f.at)<(len+60)*1000)w={...n,t:-999,warn:false,on:false}}
    /* called off: a hunt that is running ends when its number is gone, and one that is only announced ends when it is too late for it */
    if(kind==='hunt'&&S.halt===w.id){const g=live.ghostState;return g&&g.st==='hunt'?{...w,id:'off',t:-999}:{...w,t:9999,warn:false,on:false}}
    return w}

  function take(v){if(!v||typeof v.k!=='string'||typeof v.t!=='number')return;
    if(S.last&&(v.t<=S.last.t||S.last.k===v.k&&v.t-S.last.t<2500))return;S.last=v;       /* the creator's own page sees an entry twice, first with a guessed time */
    const age=(now()-v.t)/1000,d=+v.d||0;
    if(v.k==='hunt'||v.k==='zero'){S[v.k]={id:-1-Math.floor(v.t/1000)%1e6,at:v.t+d*1000};return}
    if(v.k==='end'){if(age<LATE&&window.P12Ghost){S.halt=null;S.halt=when('hunt',v.t,window.P12Ghost.when).id;S.note=3}return}
    if(v.k==='her'||v.k==='him'){if(age<LATE&&live.call)live.call(v.k,Math.max(0,d-age));return}
    if(v.k.startsWith('p-')&&age<LATE)S.wait={id:v.k.slice(2),left:TRY}}

  function listen(){const n=net();if(!n||!n.S.live||n.room===S.room)return;if(S.off)S.off();S.room=n.room;
    S.off=F().onValue(F().ref(n.db,'spawn/'+S.room),s=>{S.seen=s.val();if(!S.pending)take(S.seen)},()=>{S.off=null})}
  let sec=0;live.hooks.push(dt=>{if(S.dead)return;if((sec+=dt)<.5)return;const e=sec;sec=0;listen();
    if(S.wait&&!ride.paused){S.wait.left-=e;if(live.guest(S.wait.id)||S.wait.left<0)S.wait=null}
    if(S.note>0){S.note-=e;const m=root.querySelector('.gh-m');if(m&&/went on without/.test(m.textContent)){m.textContent='The lamps are coming back. This Ghost Hour is over.';S.note=0}}});
  live.ends.push(()=>{S.dead=true;if(S.off)S.off()});
  live.spawn={when,S};

  /* ---- the panel. Only the creator gets it ---- */
  if(!ctx.creator||!ctx.online)return;
  if(!document.getElementById('spCss')){const s=$('style');s.id='spCss';s.textContent=css;document.head.appendChild(s)}
  const hunting=()=>!!(live.ghostState&&/warn|hunt/.test(live.ghostState.st));
  const busy=()=>live.scare?'A jumpscare is':hunting()||live.ghostState&&/film|won/.test(live.ghostState.st)?'Ghost Hour is':live.busy?'Platform 0 is':'';
  function send(k,d,done){const n=net();if(!n||!n.S.live)return live.tell('You are not connected to the other riders right now.',5);S.pending=true;
    F().set(F().ref(n.db,'spawn/'+n.room),{k,t:F().serverTimestamp(),d:Math.round(d*10)/10}).then(()=>{S.pending=false;take(S.seen);live.tell(done,5)},
      e=>{S.pending=false;live.tell(/permission/i.test(e&&(e.code||e.message)||'')?'The database refused that. Its rules may be out of date.':"That didn't go through. Try again.",6)})}
  function open(){if(live.away||live.frozen||ride.paused||ride.talking||ride.ended)return;const b=busy(),n=live.riders.others.size+1,all=n===1?'you, the only rider on this train':n===2?'both of you':'all '+n+' riders',on=live.riders.state()==='live',off=x=>on&&!x?'':' disabled';
    const A=[['hunt','Ghost Hour','#7a0f12',PRE.hunt,`Ghost Hour begins in ${PRE.hunt} seconds for ${all}.`],['zero','The Abandoned Station','#2c6a56',PRE.zero,`The next stop is Platform 0 for ${all}.`],['her','Jumpscare: the woman','#b8c4c0',0,`She is coming for ${all}. You won't know when.`],['him','Jumpscare: the old man','#8a7a63',0,`He is coming for ${all}. You won't know when.`]];
    live.card(`<h2>Admin panel</h2><p class="lead">Start something for everybody on this train, you included. ${on?n===1?'You are the only rider on board.':n+' riders are on board.':'You are not connected to the other riders right now.'}</p>
      <h3>Scares</h3><div class="sp-g">${A.map((a,i)=>`<button data-a="${i}" style="--c:${a[2]}"${off(b)}>${a[1]}</button>`).join('')}${hunting()?`<button data-end style="--c:#ffb627"${off()}>End the Ghost Hour</button>`:''}</div>
      <p class="sm sp-n">${b?b+' on right now. Wait until it is over.':'Riders who turned Scary surprises off get none of these.'+(ctx.scary?'':' It is off for you too, so you will not see them.')}</p>
      <h3>Secret passengers</h3><div class="sp-g">${live.guests.map(q=>`<button data-p="${q.id}" style="--c:${q.col}"${off()}>${q.name}</button>`).join('')}</div>
      <p class="sm sp-n">They appear in an empty seat on everybody's train. Riders who talk to them keep the badge.</p>`,[['Close',live.resume,1]],live.resume);
    const c=root.querySelector('.mt-card');c.querySelectorAll('[data-a]').forEach(e=>e.onclick=()=>{const a=A[+e.dataset.a];live.resume();send(a[0],a[3]||3+Math.random()*12,a[4])});
    c.querySelectorAll('[data-p]').forEach(e=>e.onclick=()=>{const q=live.guests.find(q=>q.id===e.dataset.p);live.resume();send('p-'+q.id,0,q.name+' is on the train.')});
    const x=c.querySelector('[data-end]');if(x)x.onclick=()=>{live.resume();send('end',0,'You ended the Ghost Hour for everybody.')}}
  /* picked on the ride's first card: it goes out once the train is moving and the other riders are there */
  let first=ctx.startAll;ctx.startAll=null;live.hooks.push(()=>{if(!first||S.dead||!S.off||ride.phase!=='cruise'||ride.paused||ride.talking||ride.seconds<9||busy())return;const k=first,n=live.riders.others.size;first=null;
    send(k,PRE[k],(k==='zero'?'The next stop is Platform 0':'Ghost Hour begins in '+PRE.hunt+' seconds')+(n?`, for you and ${n} other rider${n>1?'s':''}.`:'. You are the only rider on this train.'))});
  const btn=$('button','mt-b','Admin panel<kbd>P</kbd>');btn.title='Admin panel (P)';btn.onclick=open;(live.menu||root.querySelector('.mt-btns')).append(btn);
  live.spawn.key=e=>{if(e.code!=='KeyP'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return false;open();return true}}
window.P12Spawn={attach};
})();
