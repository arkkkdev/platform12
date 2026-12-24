/* Platform 12: proximity voice chat for both live trains. Loaded by index.html; train.js and ride-live.js call P12Voice.attach(o).

   Who hears whom depends on where riders are on the train. Within arm's length a voice is at full strength, it thins out with distance and is gone
   at FAR metres. It comes from the rider's direction, picks up the sound of the carriage as they walk away, and is muffled through a carriage wall.
   Riders further apart than DROP metres are not connected at all, so nobody can listen in from the other end of the train.

   Voices go from browser to browser with WebRTC, always through a relay, so riders never learn each other's internet address.
   The Realtime Database only carries the introductions (rules: database.rules.json):
     voice/{train}/{uid} = {s: this window, m: 1 while muted}          riders who have voice on
     signal/{train}/{to}/{from} = {k: 'o' offer or 'a' answer, i: call, s: sender's window, d: description, t: time}   deleted once read
     relay/ice = the relay's servers, as a JSON list or the relay dashboard's own snippet. Set by hand in the Firebase console. While it is missing, voice chat is hidden.

   o = {root, F: FBRT, net: the live connection, uid, me: ()=>({x,z,yaw}), others: Map id -> {name, tag, to:[x,z,..]}, car: z => carriage number,
        alone: ()=>true while other riders are out of sight, audio: ()=>AudioContext, mutes: the list shared with the chat (train.js, kit.mutes),
        quit(): called when the settings open, bar: where the buttons go on touch screens, touch, report(text) -> promise, play(f,delay,dur,vol,type), tell(text,s)}
   Returns {up(), show(on), key(e,down), stop()}. */
(function(){
const NEAR=1.4,FAR=9.5,DIAL=12,DROP=14.5,MAX=8,PI=Math.PI;/* metres, and how many riders one rider is connected to at a time */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const id6=()=>Math.random().toString(36).slice(2,10);
const css=`
.vc[hidden]{display:none!important}.vc.t{position:static}
.vc{position:absolute;left:max(20px,env(safe-area-inset-left,0px));bottom:calc(24px + env(safe-area-inset-bottom,0px));display:flex;gap:8px;align-items:flex-end;font-family:var(--F);color:var(--ink)}
.vc button{font:600 15px/1 var(--F);min-height:44px;border-radius:8px;border:1px solid rgba(255,255,255,.24);background:rgba(10,12,16,.84);color:var(--ink);cursor:pointer;white-space:nowrap}
.vc button:hover{background:rgba(40,46,55,.95)}
.vc-mic{display:flex;align-items:center;gap:9px;padding:0 16px 0 12px}
.vc-mic svg,.vc-set svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.vc-mic kbd{font:500 13px/1 var(--N);padding:4px 7px;border-radius:4px;background:rgba(255,255,255,.14)}
.vc[data-s=live] .vc-mic{border-color:#5fdc93;color:#d6ffe6;box-shadow:0 0 0 calc(var(--l,0)*7px) rgba(95,220,147,.35)}
.vc[data-s=muted] .vc-mic{color:#ffb9b0}
.vc:not([data-s=live]) .vc-w,.vc[data-s=live] .vc-x{display:none}
.vc-set{width:44px;padding:0;display:grid;place-items:center}.vc[data-s=off] .vc-set{display:none}
@media(pointer:coarse){.vc-mic kbd{display:none}}
.vc-p{position:absolute;z-index:4;left:max(20px,env(safe-area-inset-left,0px));bottom:calc(80px + env(safe-area-inset-bottom,0px));width:min(340px,calc(100vw - 40px));max-height:calc(100% - 110px);overflow:auto;box-sizing:border-box;padding:18px 20px;border-radius:12px;background:#14171c;border:1px solid rgba(255,255,255,.14);color:var(--ink);font:400 15px/1.45 var(--F);cursor:default}
.vc-p[hidden]{display:none}
.vc-p h2{margin:0 0 8px;font-size:20px;font-weight:600;line-height:1.2}
.vc-p p{margin:0 0 12px;color:#d5d7da}.vc-p .er{color:#ffb9b0}.vc-p .er:empty{display:none}
.vc-p button{font:600 14px/1 var(--F);min-height:40px;padding:0 14px;border-radius:8px;border:1px solid rgba(255,255,255,.24);background:transparent;color:var(--ink);cursor:pointer}
.vc-p button:hover{background:rgba(255,255,255,.08)}
.vc-p button.go{background:var(--am);border-color:var(--am);color:#0b0d10}.vc-p button.go:hover{filter:brightness(1.1)}
.vc-r{display:flex;gap:8px;flex-wrap:wrap}
.vc-p label{display:block;margin:0 0 12px;font-size:14px;color:#c4c7cc}
.vc-p select,.vc-p input{display:block;width:100%;box-sizing:border-box;margin-top:6px;accent-color:var(--am)}
.vc-p select{min-height:40px;padding:0 10px;border-radius:8px;border:1px solid rgba(255,255,255,.24);background:#1d2127;color:var(--ink);font:500 14px var(--F)}
.vc-seg{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 0 12px}.vc-seg button[aria-pressed=true]{background:rgba(255,182,39,.16);border-color:var(--am)}
.vc-lv{height:6px;border-radius:3px;background:rgba(255,255,255,.16);overflow:hidden;margin:0 0 14px}.vc-lv i{display:block;height:100%;background:#5fdc93;transform-origin:0 50%;transform:scaleX(var(--l,0))}
.vc-l{list-style:none;margin:0 0 14px;padding:0}.vc-l li{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid rgba(255,255,255,.1)}
.vc-l div{flex:1;min-width:0}.vc-l b{display:block;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vc-l span{font-size:13px;color:#c4c7cc}
.vc-l button{min-height:36px;padding:0 10px;font-size:13px}
/* on the name above a rider's head: three bars that follow their voice */
.vc-t{display:flex;align-items:center;gap:2px;height:12px;margin-top:4px}.vc-t u{width:3px;height:100%;border-radius:2px;background:#5fdc93;transform:scaleY(calc(.2 + var(--l,0)*var(--k)));transition:transform .09s linear}
.vc-t u:nth-child(1){--k:.55}.vc-t u:nth-child(2){--k:.8}.vc-t u:nth-child(3){--k:.62}
.vc-t em{font:500 12px/1 var(--N);color:#c4c7cc;margin-left:5px}.vc-t.m u,.vc-t.f u{background:#8b9098}
@media(prefers-reduced-motion:reduce){.vc-t u{transition:none}}
`;
const MIC='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/><path class="vc-x" d="M4 4l16 16"/></svg>';
const GEAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>';

/* how strong a voice is at a distance: like real life close by, then eased down to nothing at FAR */
const strength=d=>{const u=clamp((d-NEAR)/(FAR-NEAR),0,1);return Math.pow(NEAR/Math.max(d,NEAR),.85)*(1-u*u)};
/* What the other browser is told: only relay addresses, and speech settings that send almost nothing during silence */
const clean=s=>{const pt=(/a=rtpmap:(\d+) opus/i.exec(s)||[])[1];
  return s.split('\r\n').filter(l=>!/^a=candidate/.test(l)||/ typ relay/.test(l)).map(l=>/^a=candidate/.test(l)?l.replace(/ raddr \S+ rport \d+/,' raddr 0.0.0.0 rport 0'):pt&&l.startsWith('a=fmtp:'+pt+' ')?`a=fmtp:${pt} minptime=10;useinbandfec=1;usedtx=1;stereo=0;maxaveragebitrate=24000\r\na=ptime:40`:l).join('\r\n')};
const relayed=s=>{const c=s.split(/\r?\n/).filter(l=>/^a=candidate/.test(l));return c.length>0&&c.every(l=>/ typ relay/.test(l))};

/* The relay's servers, read from a JSON list or from the code snippet its dashboard gives, pasted as it is. Only relay (turn:) entries count. */
function servers(v){const l=[];for(const b of (typeof v==='string'?v:JSON.stringify(v||'')).match(/\{[^{}]*\}/g)||[]){const f=k=>(new RegExp('["\']?\\b'+k+'["\']?\\s*:\\s*\\[?\\s*(["\'`])(.*?)\\1').exec(b)||[])[2],u=f('urls?'),n=f('username'),c=f('credential');if(/^turns?:/.test(u||'')&&n&&c)l.push({urls:u,username:n,credential:c})}return l.length?l:null}

/* the sound of the inside of a carriage: a short, soft, slightly dull echo */
function carriage(ac){const n=Math.floor(ac.sampleRate*.55),b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){const t=i/n;l+=((Math.random()*2-1)-l)*(.65-.5*t);d[i]=l*Math.pow(1-t,3.2)*(i<ac.sampleRate*.006?0:1)}}
  const v=ac.createConvolver();v.buffer=b;return v}

function attach(o){
  const{F,net,root,others}=o,sid=id6(),db=net.db,peers=new Map(),who=new Map(),wait=new Map();
  const pref=(k,d)=>{try{return localStorage.getItem('p12voice:'+k)??d}catch(e){return d}},setPref=(k,v)=>{try{localStorage.setItem('p12voice:'+k,v)}catch(e){}};
  let over=false,on=false,joining=null,room=0,ice=null,ac=null,bus=null,echo=null,out=null,tx=null,gate=null,mic=null,micSrc=null,micOff=0,micAsk=0,muted=true,held=false,subs=[],level=0,talkUntil=0,err='';
  let hold=pref('mode','open')==='hold',vol=clamp(+pref('vol','100')||0,0,150),dev=pref('mic','');
  if(!document.getElementById('vcCss')){const s=$('style');s.id='vcCss';s.textContent=css;document.head.appendChild(s)}
  const dock=$('div','vc'),bMic=$('button','vc-mic',MIC+'<span></span><kbd>V</kbd>'),bSet=$('button','vc-set',GEAR),panel=$('div','vc-p');
  bSet.setAttribute('aria-label','Voice chat settings');bSet.setAttribute('aria-expanded','false');panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Voice chat');dock.hidden=true;dock.append(bMic,bSet);if(o.touch){dock.classList.add('t');o.bar.append(dock)}else root.append(dock);root.append(panel);

  /* ---- is there a relay? ---- */
  subs.push(F.onValue(F.ref(db,'relay/ice'),s=>{ice=servers(s.val());if(!ice&&on)leave();seen()},()=>{}));

  let shown=true;function seen(){const h=!ice||!shown||!window.RTCPeerConnection;dock.hidden=h;if(h&&!panel.hidden)open(false)}

  /* ---- sound ---- */
  function sound(){if(ac)return true;ac=o.audio();if(!ac||!ac.createMediaStreamDestination){ac=null;return false}
    bus=ac.createGain();const lim=ac.createDynamicsCompressor();lim.threshold.value=-10;lim.knee.value=8;lim.ratio.value=8;lim.attack.value=.004;lim.release.value=.18;bus.connect(lim).connect(ac.destination);
    echo=carriage(ac);const eg=ac.createGain();eg.gain.value=.9;echo.connect(eg).connect(bus);
    out=ac.createMediaStreamDestination();out.channelCount=1;tx=ac.createGain();tx.gain.value=0;tx.connect(out);setVol();return true}
  const setVol=()=>{if(bus)bus.gain.setTargetAtTime(vol/100*1.7,ac.currentTime,.05)};
  let gateReady=null;
  const loadGate=()=>gateReady||(gateReady=ac.audioWorklet?ac.audioWorklet.addModule('voice-gate.js?v=1').catch(()=>{gateReady=null;throw 0}):Promise.reject());
  async function openMic(){const ask=++micAsk;clearTimeout(micOff);if(mic)return true;
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){err="This browser can't use a microphone here.";return false}
    const want={echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1};let m;
    try{try{m=await navigator.mediaDevices.getUserMedia({audio:dev?{...want,deviceId:{exact:dev}}:want})}catch(e){if(!dev||e.name==='NotAllowedError')throw e;dev='';m=await navigator.mediaDevices.getUserMedia({audio:want})}}
    catch(e){err=e.name==='NotAllowedError'?'Your browser is blocking the microphone. Allow it from the icon next to the web address, then try again. You can still listen.':e.name==='NotFoundError'?'No microphone found. You can still listen.':"Couldn't start your microphone. Another app may be using it.";return false}
    if(over||!on||ask!==micAsk){m.getTracks().forEach(t=>t.stop());return!!mic}
    err='';mic=m;m.getAudioTracks()[0].onended=()=>{if(mic!==m)return;closeMic();err='Your microphone was unplugged or turned off.';setMuted(true)};
    micSrc=ac.createMediaStreamSource(m);const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=90;const cp=ac.createDynamicsCompressor();cp.threshold.value=-24;cp.ratio.value=3;cp.attack.value=.006;cp.release.value=.2;
    micSrc.connect(hp);try{await loadGate();if(mic!==m)return!!mic;gate=new AudioWorkletNode(ac,'p12-gate',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit'});gate.port.onmessage=e=>{level=e.data.o?e.data.l:0};hp.connect(gate).connect(cp)}catch(e){if(mic!==m)return!!mic;gate=null;hp.connect(cp)}
    cp.connect(tx);micSrc.tail=cp;return true}
  function closeMic(){clearTimeout(micOff);micAsk++;if(!mic)return;mic.getTracks().forEach(t=>{t.onended=null;t.stop()});micSrc.disconnect();micSrc.tail&&micSrc.tail.disconnect();if(gate){gate.port.onmessage=null;gate.disconnect()}mic=micSrc=gate=null;level=0}
  const talking=()=>on&&!!mic&&!muted&&(!hold||held);
  function send(){if(!tx)return;const t=talking();tx.gain.cancelScheduledValues(ac.currentTime);tx.gain.setTargetAtTime(t?1:0,ac.currentTime+(t||muted?0:.16),t?.008:.04);if(t)peers.forEach(feed);draw()}
  /* muted: silent at once. The microphone itself is let go a little later, so unmuting again is instant. */
  async function setMuted(m){if(!on)return;if(!m){muted=false;draw();const ok=await openMic();if(!on)return;if(!ok){muted=true;if(err)open(true)}}else{muted=true;held=false;clearTimeout(micOff);micOff=setTimeout(closeMic,15e3)}
    send();tellMute()}
  let sentM=1;function tellMute(){const m=muted?1:0;if(!on||m===sentM||!net.S.live)return;sentM=m;F.set(F.ref(db,`voice/${room}/${o.uid}/m`),m).catch(()=>{})}

  /* ---- on and off ---- */
  async function join(){if(on||joining||!ice)return joining;if(!sound()){err="This browser can't play voices.";draw();return}
    if(ac.state!=='running')ac.resume().catch(()=>{});on=true;muted=true;err='';draw();o.play(660,0,.14,.04,'triangle');o.play(990,.09,.22,.04,'triangle');
    joining=arrive().catch(()=>{leave();err="Couldn't reach voice chat. Try again in a moment.";open(true)});await joining;joining=null}
  /* also after the internet comes back: the database forgot us when the connection dropped */
  let watch=[];
  async function arrive(){if(!on||over||!net.S.live)return;if(room!==net.room){watch.forEach(f=>f());watch=[];who.clear()}room=net.room;
    const mine=F.ref(db,`voice/${room}/${o.uid}`),box=F.ref(db,`signal/${room}/${o.uid}`);
    await F.onDisconnect(mine).remove();await F.onDisconnect(box).remove();await F.remove(box);if(!on||over)return;
    sentM=muted?1:0;await F.set(mine,{s:sid,m:sentM});if(!on||over){F.remove(mine).catch(()=>{});return}
    if(!watch.length){const got=s=>{const v=s.val();if(!v||s.key===o.uid)return;const w=who.get(s.key);if(w&&w.s!==v.s)hang(s.key);who.set(s.key,{s:v.s,m:v.m});draw()},no=()=>{};
      const q=F.ref(db,'voice/'+room);watch.push(F.onChildAdded(q,got,no),F.onChildChanged(q,got,no),F.onChildRemoved(q,s=>{who.delete(s.key);hang(s.key);draw()},no),F.onChildAdded(box,mail,no),F.onChildChanged(box,mail,no))}}
  function leave(){if(!on)return;on=false;muted=true;held=false;watch.forEach(f=>f());watch=[];[...peers.keys()].forEach(k=>hang(k));who.clear();wait.clear();closeMic();if(tx)tx.gain.value=0;
    if(room){for(const p of[`voice/${room}/${o.uid}`,`signal/${room}/${o.uid}`]){const r=F.ref(db,p);F.remove(r).catch(()=>{});F.onDisconnect(r).cancel().catch(()=>{})}}
    others.forEach(r=>{if(r.vc){r.vc.remove();r.vc=null}});draw()}

  /* ---- calls: the rider whose id sorts first calls, the other answers ---- */
  const dist=r=>{const m=o.me();return Math.hypot(r.to[0]-m.x,r.to[1]-m.z)};
  function peer(id,call){const pc=new RTCPeerConnection({iceServers:ice,iceTransportPolicy:'relay',bundlePolicy:'max-bundle'}),p={id,pc,call,at:performance.now(),ok:false,lvl:0};peers.set(id,p);
    pc.ontrack=e=>{if(peers.get(id)!==p||p.src)return;const st=new MediaStream([e.track]);
      p.el=new Audio();p.el.muted=true;p.el.srcObject=st;p.el.play().catch(()=>{});/* Chrome only passes a remote voice on while an audio element holds it */
      p.src=ac.createMediaStreamSource(st);p.an=ac.createAnalyser();p.an.fftSize=512;p.buf=new Float32Array(512);p.lp=ac.createBiquadFilter();p.lp.type='lowpass';p.lp.Q.value=.4;p.g=ac.createGain();p.g.gain.value=0;p.wet=ac.createGain();p.wet.gain.value=0;
      p.pan=ac.createPanner();p.pan.panningModel='HRTF';p.pan.distanceModel='linear';p.pan.rolloffFactor=0;p.src.connect(p.an);p.src.connect(p.lp);p.lp.connect(p.g).connect(p.pan).connect(bus);p.lp.connect(p.wet).connect(echo);mix()};
    pc.onconnectionstatechange=()=>{if(peers.get(id)!==p)return;const s=pc.connectionState;clearTimeout(p.lost);if(s==='connected'){p.ok=true;wait.delete(id);const q=pc.getSenders()[0],a=q&&q.getParameters();if(a&&a.encodings&&a.encodings[0]){a.encodings[0].maxBitrate=24000;a.encodings[0].networkPriority='high';q.setParameters(a).catch(()=>{}).then(()=>{p.set=true;p.open=true;feed(p)})}}
      else if(s==='failed')again(id);else if(s==='disconnected')p.lost=setTimeout(()=>again(id),5000)};
    pc.addTrack(out.stream.getAudioTracks()[0],out.stream);return p}
  function hang(id){const p=peers.get(id);if(!p)return;peers.delete(id);clearTimeout(p.lost);p.pc.onconnectionstatechange=p.pc.ontrack=null;p.pc.close();
    if(p.src){const t=ac.currentTime;p.g.gain.cancelScheduledValues(t);p.g.gain.setTargetAtTime(0,t,.03);p.wet.gain.setTargetAtTime(0,t,.03);setTimeout(()=>{[p.src,p.lp,p.g,p.wet,p.pan].forEach(n=>n.disconnect());p.el.srcObject=null},250)}}
  /* the relay's free allowance is small: send a rider nothing at all while I am silent by choice, or they are too far away to hear me */
  function feed(p){const r=others.get(p.id),y=talking()&&!!r&&dist(r)<FAR+1;if(!p.set||p.open===y)return;p.open=y;const q=p.pc.getSenders()[0],a=q&&q.getParameters();if(a&&a.encodings&&a.encodings[0]){a.encodings[0].active=y;q.setParameters(a).catch(()=>{p.open=!y})}}
  /* a call that didn't work is tried again after 3, 6, 12 ... up to 60 seconds */
  function again(id){hang(id);const n=(wait.get(id)||{n:0}).n+1;wait.set(id,{n,t:performance.now()+Math.min(60e3,1500*2**n)})}
  const gathered=pc=>new Promise((ok,no)=>{const has=()=>/ typ relay/.test((pc.localDescription||{}).sdp||'');let t1=0;const end=()=>{clearTimeout(t1);clearTimeout(t2);pc.onicecandidate=pc.onicegatheringstatechange=null;has()?ok():no(new Error('relay'))},t2=setTimeout(end,8000);
    /* the first relay address is enough to talk; a second one may follow within the blink of an eye */
    const see=()=>{if(pc.iceGatheringState==='complete')end();else if(has()&&!t1)t1=setTimeout(end,350)};pc.onicecandidate=pc.onicegatheringstatechange=see;see()});
  const post=(id,k,i,d)=>F.set(F.ref(db,`signal/${room}/${id}/${o.uid}`),{k,i,s:sid,d,t:F.serverTimestamp()});
  async function dial(id){const p=peer(id,id6()),alive=()=>peers.get(id)===p;try{await p.pc.setLocalDescription(await p.pc.createOffer());await gathered(p.pc);if(alive())await post(id,'o',p.call,clean(p.pc.localDescription.sdp))}catch(e){if(alive())again(id)}}
  async function mail(s){const id=s.key,v=s.val();if(!v||!on)return;F.remove(s.ref).catch(()=>{});
    const r=others.get(id),w=who.get(id);if(typeof v.d!=='string'||net.now()-v.t>2e4||!relayed(v.d)||(w&&w.s!==v.s)||o.mutes.has(id))return;
    if(v.k==='a'){const p=peers.get(id);if(!p||p.call!==v.i||p.pc.signalingState!=='have-local-offer')return;try{await p.pc.setRemoteDescription({type:'answer',sdp:v.d})}catch(e){if(peers.get(id)===p)again(id)}return}
    /* only riders who really are close by get an answer */
    if(v.k!=='o'||!(id<o.uid)||!r||dist(r)>DROP+1||(!peers.has(id)&&peers.size>=MAX+3))return;
    hang(id);const p=peer(id,v.i),alive=()=>peers.get(id)===p;try{await p.pc.setRemoteDescription({type:'offer',sdp:v.d});await p.pc.setLocalDescription(await p.pc.createAnswer());await gathered(p.pc);if(alive())await post(id,'a',v.i,clean(p.pc.localDescription.sdp))}catch(e){if(alive())hang(id)}}
  /* twice a second: connect to riders who come close, let go of those who walk away */
  function calls(){if(!on)return;peers.forEach(feed);const n=performance.now(),l=[];others.forEach((r,id)=>{if(who.has(id)&&!o.mutes.has(id))l.push([dist(r),id])});l.sort((a,b)=>a[0]-b[0]);
    const keep=new Set();l.forEach(([d,id],i)=>{const have=peers.has(id);if(d<(have?DROP:DIAL)&&i<(have?MAX+3:MAX)){keep.add(id);if(!have&&o.uid<id&&net.S.live&&n>((wait.get(id)||{}).t||0))dial(id)}});
    [...peers.values()].forEach(p=>{if(!keep.has(p.id)&&!(p.at>n-3000&&others.has(p.id)&&!o.mutes.has(p.id)))hang(p.id);else if(!p.ok&&n-p.at>15e3)again(p.id)})}

  /* ---- the mix: where everybody is, turned into sound ---- */
  function mix(){if(!on||!ac)return;const m=o.me(),t=ac.currentTime,alone=o.alone&&o.alone(),sn=Math.sin(m.yaw),cs=Math.cos(m.yaw),mc=o.car(m.z),K=.09;
    peers.forEach(p=>{if(!p.src)return;const r=others.get(p.id);if(!r)return;const dx=r.to[0]-m.x,dz=r.to[1]-m.z,d=Math.hypot(dx,dz),u=clamp((d-NEAR)/(FAR-NEAR),0,1),walls=Math.abs(o.car(r.to[1])-mc);
      let g=alone||o.mutes.has(p.id)?0:strength(d)*Math.pow(.45,walls);p.hear=g;
      p.g.gain.setTargetAtTime(g,t,K);p.wet.gain.setTargetAtTime(g*(.05+.5*u),t,K);p.lp.frequency.setTargetAtTime(walls?Math.max(600,1500-500*(walls-1)):16000-11500*Math.sqrt(u),t,K);
      /* the rider's place as seen from my head: x to the right, z behind me. Face to face there is no left or right. */
      const q=d<.35?[0,-1]:[cs*dx-sn*dz,sn*dx+cs*dz],y=d<.35?0:.05;
      if(p.pan.positionX){p.pan.positionX.setTargetAtTime(q[0],t,.04);p.pan.positionY.setTargetAtTime(y,t,.04);p.pan.positionZ.setTargetAtTime(q[1],t,.04)}else p.pan.setPosition(q[0],y,q[1]);
      p.an.getFloatTimeDomainData(p.buf);let s=0;for(const v of p.buf)s+=v*v;s=Math.sqrt(s/p.buf.length);const l=s<.004?0:Math.min(1,Math.sqrt(s*4));p.lvl=l>p.lvl?l:p.lvl+(l-p.lvl)*.35})}

  /* ---- what you see ---- */
  const set=(e,t)=>{if(e.textContent!==t)e.textContent=t};
  function tags(){others.forEach((r,id)=>{const w=on&&who.get(id),bl=w&&o.mutes.has(id);if(!w||bl){if(r.vc){r.vc.remove();r.vc=null}return}
      if(!r.vc||!r.tag.contains(r.vc)){r.vc=$('i','vc-t','<u></u><u></u><u></u><em></em>');r.tag.appendChild(r.vc)}
      const p=peers.get(id),far=!p||!p.ok||!p.hear,m=!!w.m,c='vc-t'+(m?' m':far?' f':'');if(r.vc.className!==c)r.vc.className=c;set(r.vc.lastChild,m?'Muted':far?(r.to&&dist(r)<FAR-.5&&!(p&&p.ok)?'Connecting':'Too far to hear'):'');
      const l=(m||far?0:p.lvl).toFixed(2);if(r.vl!==l){r.vl=l;r.vc.style.setProperty('--l',l)}})}
  function draw(){const s=!on?'off':muted?'muted':'live';dock.dataset.s=s;const t=!on?'Voice chat':muted?'Muted':hold&&!held?'Hold to talk':'Mic on';set(bMic.querySelector('span'),t);bMic.setAttribute('aria-label',!on?'Turn on voice chat':muted?'Unmute your microphone':hold?'Hold to talk':'Mute your microphone');if(!panel.hidden)fill()}
  const away=d=>d<2.5?'Right next to you':d<6?'Close by':d<FAR?'Just in earshot':'Too far to hear';
  let shape='';
  function build(){shape=on?'on':'off';
    if(!on){panel.innerHTML=`<h2>Voice chat</h2><p>Talk to riders near you. The closer you stand, the clearer you hear each other, and people far away hear nothing.</p><p>Anyone close by can listen, including people you don't know. Keep your full name, school and phone number to yourself. You can mute or report a rider at any time.</p><p class="er" role="alert"></p><div class="vc-r"><button class="go">Turn on voice</button><button class="no">Not now</button></div>`;
      panel.querySelector('.go').onclick=async()=>{await join();if(on){open(false);o.tell(matchMedia('(pointer:coarse)').matches?'Voice is on and you are muted. Tap the microphone to talk.':'Voice is on and you are muted. Press V to talk. Headphones sound best.',8)}};panel.querySelector('.no').onclick=()=>open(false);return}
    panel.innerHTML=`<h2>Voice chat</h2><p class="er" role="alert"></p><div class="vc-seg"><button data-m="open">Mic stays on</button><button data-m="hold">Hold to talk</button></div>
      <label>Microphone<select></select></label><div class="vc-lv" aria-hidden="true"><i></i></div><label>Voice volume<input type="range" min="0" max="150" step="5"></label><ul class="vc-l"></ul><p class="none">Nobody else on this train has voice on yet.</p><div class="vc-r"><button class="go">Done</button><button class="no">Turn off voice</button></div>`;
    panel.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{hold=b.dataset.m==='hold';held=false;setPref('mode',hold?'hold':'open');send()});
    const v=panel.querySelector('input');v.value=vol;v.oninput=()=>{vol=+v.value;setPref('vol',String(vol));setVol()};
    const q=panel.querySelector('select');q.onchange=async()=>{dev=q.value;setPref('mic',dev);if(mic){closeMic();if(!muted&&!await openMic())setMuted(true);send()}};mics();
    panel.querySelector('.go').onclick=()=>open(false);panel.querySelector('.no').onclick=()=>{leave();open(false)}}
  async function mics(){const q=panel.querySelector('select');if(!q||!navigator.mediaDevices||!navigator.mediaDevices.enumerateDevices)return;const l=(await navigator.mediaDevices.enumerateDevices().catch(()=>[])).filter(d=>d.kind==='audioinput'&&d.deviceId&&d.deviceId!=='default'&&d.deviceId!=='communications');
    if(!q.isConnected)return;q.replaceChildren(new Option('Your usual microphone',''),...l.map((d,i)=>new Option(d.label||'Microphone '+(i+1),d.deviceId)));q.value=dev;if(q.selectedIndex<0)q.value=''}
  function fill(){if(shape!==(on?'on':'off'))build();set(panel.querySelector('.er'),err);if(!on)return;
    panel.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.m==='hold')===hold));
    const ul=panel.querySelector('ul'),l=[];who.forEach((w,id)=>{const r=others.get(id);if(r)l.push([dist(r),id,r])});l.sort((a,b)=>a[1]<b[1]?-1:1);panel.querySelector('.none').hidden=!!l.length;
    const ids=l.map(x=>x[1]).join();if(ul.dataset.i!==ids){ul.dataset.i=ids;ul.replaceChildren(...l.map(([,id,r])=>{const li=$('li','','<div><b></b><span></span></div><button></button><button>Report</button>'),[m,b]=li.querySelectorAll('button');li.querySelector('b').textContent=r.name;
      m.onclick=()=>{o.mutes.has(id)?o.mutes.remove(id):o.mutes.add(id)};b.setAttribute('aria-label','Report '+r.name);b.onclick=()=>{b.disabled=true;o.mutes.add(id);Promise.resolve(o.report?o.report('Voice chat report: '+r.name+' (account '+id+') '+(typeof room==='number'?'on train '+room:'in a private carriage')):Promise.reject()).then(()=>set(b,'Reported'),()=>{b.disabled=false;err="Couldn't send the report. They are muted. Try reporting again.";fill()})};return li}))}
    l.forEach(([d,id,r],i)=>{const li=ul.children[i];set(li.querySelector('span'),o.mutes.has(id)?"You can't hear each other":away(d));const m=li.querySelector('button');set(m,o.mutes.has(id)?'Unmute':'Mute');m.setAttribute('aria-label',(o.mutes.has(id)?'Unmute ':'Mute ')+r.name)})}
  function open(y){if(y&&document.pointerLockElement)document.exitPointerLock();const was=!panel.hidden;if(y&&o.quit)o.quit();panel.hidden=!y;bSet.setAttribute('aria-expanded',String(y));if(y){shape='';fill();if(!was)(panel.querySelector('.go')||panel).focus({preventScroll:true})}else if(was)root.focus({preventScroll:true})}
  bSet.onclick=()=>open(panel.hidden);
  bMic.onpointerdown=e=>{if(on&&!muted&&hold){e.preventDefault();try{bMic.setPointerCapture(e.pointerId)}catch(x){}bMic.was=1;push(true)}};bMic.onpointerup=bMic.onpointercancel=()=>push(false);
  bMic.onclick=()=>{if(!on)open(panel.hidden);else if(muted)setMuted(false);else if(!hold)setMuted(true)};
  function push(y){if(held===y)return;held=y&&!muted&&hold;send()}
  const devs=()=>mics();if(navigator.mediaDevices&&navigator.mediaDevices.addEventListener)navigator.mediaDevices.addEventListener('devicechange',devs);
  subs.push(o.mutes.on((id,m)=>{if(m)hang(id);else wait.delete(id);if(on)calls();if(!panel.hidden)fill()}));
  const lost=()=>push(false);addEventListener('blur',lost);

  /* ---- clocks. A hidden tab gets these once a second, which is enough while nobody is looking. ---- */
  const fast=setInterval(()=>{if(!on)return;mix();if(document.hidden)return;tags();const l=talking()?level:0;dock.style.setProperty('--l',l.toFixed(2));if(!panel.hidden)panel.style.setProperty('--l',level.toFixed(2))},70),
    slow=setInterval(()=>{calls();if(!panel.hidden)fill()},500);
  draw();
  return{
    /* the train went live, or came back after the internet dropped */
    up(){if(on&&!joining)arrive().catch(()=>{})},
    /* the train hides the buttons at moments when they would be in the way. Voices go on. */
    show(y){if(shown!==y){shown=y;seen()}},
    /* true: the key was for voice chat, so the train should ignore it */
    key(e,down){if(dock.hidden)return false;if(!panel.hidden){if(e.key==='Escape'){if(down){e.preventDefault();open(false)}return true}
        if(e.key==='Tab'&&down){const f=[...panel.querySelectorAll('button,select,input')].filter(x=>!x.disabled&&x.offsetParent),i=f.indexOf(document.activeElement);e.preventDefault();if(f.length)f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();return true}
        if(panel.contains(e.target))return true}
      if(e.code!=='KeyV'||e.ctrlKey||e.metaKey||e.altKey)return false;if(!down){push(false);return true}if(e.repeat)return true;
      if(!on)open(true);else if(hold){if(muted)setMuted(false).then(()=>{});held=true;send()}else setMuted(!muted);return true},
    stop(){if(over)return;leave();over=true;clearInterval(fast);clearInterval(slow);removeEventListener('blur',lost);if(navigator.mediaDevices&&navigator.mediaDevices.removeEventListener)navigator.mediaDevices.removeEventListener('devicechange',devs);subs.forEach(f=>f());dock.remove();panel.remove();if(bus)setTimeout(()=>{bus.disconnect();echo.disconnect()},400)},
    /* for tests */
    test:{peers,who,join,setMuted,get on(){return on},get muted(){return muted},get level(){return level},mix}}}
window.P12Voice={attach,strength,servers};
})();
