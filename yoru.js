/* Yoru: something that is very rarely on the last train.
   metro.js knows nothing about it. index.html loads this file when a ride opens, and only if "Scary surprises" is on
   in Settings. Its pictures and sound (the yoru folder) are fetched later still, so an ordinary ride pays nothing for
   them. Everything it changes on the train is put back, and it dies with the ride.

   For anyone it might hurt: the lights only ever go out and come back slowly (never more than twice a second), the
   pictures were measured to stay within the web's flashing limit (WCAG 2.3.1), and the sound follows the rider's own Sound setting.
   Everything here is original, built from CC0 material only (MakeHuman project assets, CC0 voice recordings). */
(()=>{'use strict';
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'')+'yoru/';
const SND={croak:[.1,2.3],breath:[2.75,1.25],scare:[4.35,8.384]};  /* where each sound sits in v.mp3, in seconds */
const BADGE='ride-yoru';
/* the close-up is one take of 35 pictures. When each one goes up, in seconds; the sound was cut to exactly these times.
   She snaps between four poses instead of thrashing: that keeps it under three flashes a second anywhere on the screen (WCAG 2.3.1) */
const TL=[0,.46,.54,.585,.65,1.02,1.2,1.265,1.6,1.68,1.86,1.894,1.927,1.96,1.994,2.036,2.086,2.128,2.186,2.228,2.278,2.37,2.487,2.529,2.579,2.621,2.688,2.73,2.83,2.872,2.922,2.98,3.03,3.08,3.122];
const STARE=5,HUSH=1.6;                                           /* seconds of looking until the lights go out, and how far into them the train falls silent */
const SLAPS=[.40,.56,.68,.77,.85,.91];                            /* when each new hand lands, as a share of those seconds: the same times are drawn into handt.webp */
const HIT=1.86,BLACK=3.164,WAKE=7.0,GAP=.3;                       /* she comes for you, she is gone, the ride fades back in; and the dark before it all */
/* ---- and when it seems to be over ----
   Pictures d00 to d25 are the second take, on a clear background so she is in the carriage with them. T2: when each goes up. Everything
   from TURN on can start later (she just hangs there for longer), so the sound is in two parts. Cut to the same times in sound5.py */
const SND2={roof0:[.1,1.5],roof1:[1.85,1.5],roof2:[3.6,1.5],creak0:[5.35,1.5],creak1:[7.1,1.5],drop:[8.85,3],turn:[12.1,5.39]};         /* in w.mp3 */
const T2=[[0,0],[0.034,1],[0.067,2],[0.16,3],[0.4,4],[0.74,5],[1.0,6],[1.036,24],[1.16,7],[1.196,25],[1.31,8],[1.42,25],[1.47,8],[1.55,9],[1.6,10],[1.645,11],[1.695,12],[1.75,13],[1.796,14],[1.856,12],[1.906,14],[1.956,11],[2.011,12],[2.057,13],[2.12,15],[2.17,16],[2.225,17],[2.271,15],[2.331,16],[2.381,17],[2.431,15],[2.486,16],[2.56,18],[2.61,19],[2.665,20],[2.711,18],[2.771,19],[2.821,20],[2.871,18],[2.926,19],[3.0,21],[3.05,22],[3.095,23]];
const TURN=.95,WHIP=1.55,BLACK2=3.14,WAKE2=6.6,PICS2=26;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const now=()=>performance.now()/1000;
const css=`.mt .mt-line,.mt .mt-hint,.mt .mt-act,.mt .mt-dot,.mt .mt-btns .mt-b{transition:opacity 1.6s}
.mt.yr .mt-line,.mt.yr .mt-hint,.mt.yr .mt-act,.mt.yr .mt-dot,.mt.yr .mt-btns .mt-b:not(:last-child){opacity:0!important;pointer-events:none}
.mt.yr .mt-btns .mt-b:last-child{opacity:.3}
.mt .yr-hair{position:absolute;left:50%;top:0;height:92%;width:auto;max-width:none;pointer-events:none;transform-origin:50% 0;filter:blur(1.5px);will-change:transform}
.mt canvas.yr-cv{pointer-events:none;cursor:auto;background:#000}`;

const any=a=>a[Math.random()*a.length|0],rnd=(a,b)=>a+Math.random()*(b-a);

/* ---- pictures and sound, fetched once per visit and only when they are about to be needed ---- */
let pack=null,pack2=null,lastWay='';
const raw=u=>fetch(BASE+u).then(r=>{if(!r.ok)throw 0;return r.blob()});
const pic=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(i));i.onerror=no;i.src=BASE+u});
const sound=(ac,u)=>ac?fetch(BASE+u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>ac.decodeAudioData(b,ok,no))).catch(()=>null):Promise.resolve(null);
const two=n=>String(n).padStart(2,'0');
function load2(ac){
  if(!pack2){pack2=Promise.all([Promise.all(Array.from({length:PICS2},(_,i)=>raw('d'+two(i)+'.webp'))),Promise.all(['h0','h1','h2','hair'].map(n=>pic(n+'.webp'))),sound(ac,'w.mp3')]).then(([img,bb,buf])=>({img,bb,buf}));pack2.catch(()=>{pack2=null})}
  return pack2}
function load(ac){
  if(pack)return pack;
  const snd=sound(ac,'v.mp3');
  pack=Promise.all([Promise.all(TL.map((_,i)=>raw('f'+two(i)+'.webp'))),Promise.all(['s0','s1','s2','hand','handt'].map(n=>pic(n+'.webp'))),snd]).then(([img,bb,buf])=>{
    let on=SND.scare[0],vol=1;
    if(buf){/* the encoder shifts things by a few milliseconds: find the true first instant of the scream, after its bit of silence */
      const sr=buf.sampleRate,d=buf.getChannelData(0),h=SND.scare[0]+HIT,a=Math.floor((h-.06)*sr),b=Math.floor((h+.12)*sr);
      for(let i=a;i<b;i++)if(Math.abs(d[i])>.12){on=i/sr-HIT;break}
      /* as loud as the speakers go and no louder: a decoded peak above full scale would only be clipped into a crackle */
      let pk=.01;for(let c=0;c<buf.numberOfChannels;c++){const q=buf.getChannelData(c);for(let i=a,e=Math.min(q.length,Math.floor((SND.scare[0]+BLACK+.1)*sr));i<e;i++){const v=Math.abs(q[i]);if(v>pk)pk=v}}
      vol=.98/pk}
    return{img,bb,buf,on,vol}});
  pack.catch(()=>{pack=null});return pack}
/* the close-up is unpacked only shortly before it is needed, and thrown away straight after: unpacked it takes over 100 MB */
const unpack=b=>window.createImageBitmap?createImageBitmap(b):new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(b);i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=no;i.src=u});

function attach(live,o){
  if(!live||!live.alone||!live.light||live.yoru)return;live.yoru=true;
  const {F,CL,CH}=live.size||{F:15.6,CL:15,CH:2.3},WALL=F+CL/2;                      /* the carriage: metres between middles, length, ceiling; and the wall at the very back */
  const T=live.T,me=live.me,ride=live.ride,ctx=live.ctx,root=live.root,cam=live.camera,reduce=!!(o&&o.reduce);
  if(!document.getElementById('yrCss')){const s=document.createElement('style');s.id='yrCss';s.textContent=css;document.head.appendChild(s)}
  const S={st:'idle',t:0,gone:0,gone0:0,hold:0,redo:false,scream:null,stare:0,seen:0,slap:0,s0:0,away:0,k:1,done:false,dead:false,P:null,P2:null,second:false,more:0,loading:false,E0:live.exposure,nodes:[],step:0,lit:false};
  const r0=ctx.rumble,p0=ctx.play;
  /* the train's own sounds go through here, so they can fall silent and come back */
  ctx.rumble=v=>{r0(S.dead?v:v*S.k);if(ctx.hush)ctx.hush(S.dead?1:S.k)};ctx.play=(...a)=>{if(S.dead||S.k>.6)p0(...a)};

  /* ---- a mark on the glass at the very back ----
     One picture of the finished glass, and one that says when each bit of it appears (red) and where the glass is misted (green).
     seen goes from 0 to 1 while the rider looks. */
  const handU={map:{value:null},when:{value:null},seen:{value:0},fade:{value:0}};
  const hand=new T.Mesh(new T.PlaneGeometry(.6,.8),new T.ShaderMaterial({uniforms:handU,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D map,when;uniform float seen,fade;
void main(){vec4 b=texture2D(map,v);vec2 w=texture2D(when,v).rg;float on=b.a*smoothstep(0.,.02,seen+.021-w.r),mist=w.g*.3*(1.-on),a=on+mist;
gl_FragColor=vec4((b.rgb*on+vec3(.588,.635,.667)*mist)/max(a,.001),a*fade);}`}));
  hand.position.set(0,1.45,WALL-.014);hand.rotation.y=Math.PI;hand.renderOrder=4;hand.visible=false;live.scene.add(hand);
  let gh=null,ref=null,tex=null;
  function figures(p){tex=p.bb.map((im,i)=>{const t=new T.Texture(im);if(i<3)t.encoding=T.sRGBEncoding;else t.anisotropy=8;t.needsUpdate=true;if(live.renderer)live.renderer.initTexture(t);return t});
    handU.when.value=tex.pop();handU.map.value=tex.pop();hand.visible=true;
    gh=new T.Mesh(new T.PlaneGeometry(1.05,2.1),new T.MeshBasicMaterial({map:tex[0],transparent:true,depthWrite:false,toneMapped:false}));gh.visible=false;gh.renderOrder=6;live.scene.add(gh);
    ref=new T.Mesh(new T.PlaneGeometry(.19,.38),new T.MeshBasicMaterial({map:tex[0],transparent:true,opacity:0,depthWrite:false,toneMapped:false}));ref.position.set(.10,1.47,WALL-.016);ref.rotation.y=Math.PI;ref.scale.x=-1;ref.renderOrder=5;live.scene.add(ref)}

  /* ---- light ---- */
  let lv=1;function light(a,b,e){lv=a;live.light(a,b);live.exposure=S.E0*e}
  const LIT=[.10,.17,.12],DARK=[0,0,.016];

  /* ---- sound ---- */
  let ac=null,out=null,dr=null;
  const audio=()=>{const a=o&&o.audio?o.audio():null;return a&&a.state!=='closed'?a:null};
  function sndOn(){ac=audio();if(!ac)return;out=ac.createGain();out.connect(ac.destination)}
  function keep(n){S.nodes.push(n);return n}
  function drone(){if(!ac)return;const t=ac.currentTime,g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+STARE-HUSH);g.connect(out);
    [[46,.10],[49.6,.09],[92.7,.035]].forEach(([f,v])=>{const q=keep(ac.createOscillator()),a=ac.createGain();q.frequency.value=f;a.gain.value=v;q.connect(a).connect(g);q.start()});
    const hi=ac.createGain();hi.gain.setValueAtTime(.0001,t);hi.gain.exponentialRampToValueAtTime(.007,t+STARE-HUSH+1);hi.connect(g);
    [2960,3118,4431].forEach((f,i)=>{const q=keep(ac.createOscillator());q.frequency.value=f;q.frequency.linearRampToValueAtTime(f*1.035,t+40);const a=ac.createGain();a.gain.value=i<2?1:.5;q.connect(a).connect(hi);q.start()});
    const len=ac.sampleRate*2,b=ac.createBuffer(1,len,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    const n=keep(ac.createBufferSource());n.buffer=b;n.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=230;f.Q.value=1.1;const a=ac.createGain();a.gain.value=.05;n.connect(f).connect(a).connect(g);n.start();
    dr={g,hi}}
  function droneOff(s){if(!dr||!ac)return;const t=ac.currentTime;dr.g.gain.cancelScheduledValues(t);dr.g.gain.setValueAtTime(dr.g.gain.value,t);dr.g.gain.linearRampToValueAtTime(0,t+s);dr=null}
  function clunk(v){if(!ac)return;const t=ac.currentTime,q=ac.createOscillator(),g=ac.createGain();q.frequency.setValueAtTime(74,t);q.frequency.exponentialRampToValueAtTime(36,t+.14);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.22);q.connect(g).connect(out);q.start(t);q.stop(t+.25);
    const len=Math.floor(ac.sampleRate*.07),b=ac.createBuffer(1,len,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len)**2;const n=ac.createBufferSource();n.buffer=b;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=900;const a=ac.createGain();a.gain.value=v*.7;n.connect(f).connect(a).connect(out);n.start(t)}
  /* a wet hand on the other side of the glass */
  function slap(v,pan){if(!ac||!out)return;const t=ac.currentTime,m=ac.createGain();m.gain.value=v;let h=m;if(ac.createStereoPanner){h=ac.createStereoPanner();h.pan.value=pan;m.connect(h)}h.connect(out);
    const q=ac.createOscillator(),g=ac.createGain();q.frequency.setValueAtTime(128,t);q.frequency.exponentialRampToValueAtTime(58,t+.12);g.gain.setValueAtTime(.9,t);g.gain.exponentialRampToValueAtTime(.0001,t+.26);q.connect(g).connect(m);q.start(t);q.stop(t+.3);
    const len=Math.floor(ac.sampleRate*.12),b=ac.createBuffer(1,len,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len)**4;const n=ac.createBufferSource();n.buffer=b;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=1700;n.connect(f).connect(m);n.start(t)}
  function clip(name,vol,pan,lp,at,wait){const M2=SND2[name],P=M2?S.P2:S.P;if(!ac||!out||!P||!P.buf)return null;const n=keep(ac.createBufferSource());n.buffer=P.buf;const g=ac.createGain();g.gain.value=vol;let h=n;
    if(lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;h.connect(f);h=f}
    if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;h.connect(p);h=p}
    h.connect(g).connect(out);n.start(wait?ac.currentTime+wait:0,at!=null?at:(M2||SND[name])[0],(M2||SND[name])[1]);n.level=g;return n}
  function hush(){S.nodes.forEach(n=>{try{n.stop()}catch(e){}});S.nodes=[];if(out){try{out.disconnect()}catch(e){}}out=null;dr=null}

  /* ---- the picture that fills the screen ---- */
  let cv=null,g2=null,grain=null;
  function screen(){cv=document.createElement('canvas');cv.className='yr-cv';cv.width=Math.round(Math.min(innerWidth*Math.min(devicePixelRatio||1,1.5),1920));cv.height=Math.round(cv.width*innerHeight/innerWidth);g2=cv.getContext('2d',{alpha:false});g2.fillStyle='#000';g2.fillRect(0,0,cv.width,cv.height);root.appendChild(cv);
    grain=document.createElement('canvas');grain.width=grain.height=256;const x=grain.getContext('2d'),d=x.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0)}
  function draw(i,zoom,dx,dy,rot,fade){const w=cv.width,h=cv.height,im=reel&&(reel[i]||reel.filter(Boolean).pop());if(!im)return black();const s=Math.max(w/im.width,h/im.height)*zoom;g2.setTransform(1,0,0,1,0,0);g2.globalAlpha=1;g2.globalCompositeOperation='source-over';g2.fillStyle='#000';g2.fillRect(0,0,w,h);
    g2.translate(w/2+dx*w,h/2+dy*h);g2.rotate(rot);g2.drawImage(im,-im.width*s/2,-im.height*s/2,im.width*s,im.height*s);g2.setTransform(1,0,0,1,0,0);
    if(fade<1){g2.globalAlpha=1-fade;g2.fillRect(0,0,w,h)}
    g2.globalAlpha=.16;g2.globalCompositeOperation='overlay';const ox=Math.random()*256|0,oy=Math.random()*256|0;for(let y=-oy;y<h;y+=512)for(let x=-ox;x<w;x+=512)g2.drawImage(grain,x,y,512,512);g2.globalAlpha=1;g2.globalCompositeOperation='source-over'}
  const black=()=>{g2.setTransform(1,0,0,1,0,0);g2.globalAlpha=1;g2.fillStyle='#000';g2.fillRect(0,0,cv.width,cv.height)};

  let reel=null;
  function thread(){if(reel)return;const q=reel=[];(S.second?S.P2:S.P).img.reduce((p,b,i)=>p.then(()=>reel===q?unpack(b).then(m=>{if(reel===q)q[i]=m;else if(m.close)m.close()},()=>{}):0),Promise.resolve())}
  function unthread(){const q=reel;reel=null;if(q)q.forEach(m=>{if(m&&m.close)m.close()})}

  const wake=()=>S.second?WAKE2+S.more:WAKE;

  /* ---- only while the rider is here ----
     On another tab or in another window everything stops where it is, in silence. It goes on a moment after they are back,
     and if they left in the middle of the take they get it again from the start. */
  const here=()=>!document.hidden&&document.hasFocus()&&!!live.renderer;
  function level(v,s){if(!out||!ac)return;const g=out.gain,t=ac.currentTime;g.cancelScheduledValues(t);if(s){g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+s)}else g.setValueAtTime(v,t)}
  function leave(){if(S.gone||S.dead||here())return;S.gone=S.hold>0?S.gone0:now();S.gone0=S.gone;S.hold=0;S.stare=0;level(0,0);
    if(S.st==='hit'){[S.scream,S.bang].forEach(n=>{if(n)try{n.stop()}catch(e){}});S.scream=S.bang=null;if(now()-S.T0<(S.second?BLACK2+S.more:BLACK)){S.redo=true;black()}}}
  function back(){S.gone=0;S.hold=1.4;if(S.st!=='hit')level(1,1.4)}
  /* true while nothing may happen */
  function waiting(dt){if(!here()){leave();return true}if(S.gone)back();if(!(S.hold>0))return false;S.hold-=dt;if(S.hold>0)return true;
    if(S.st==='hit'){if(S.redo)(S.second?roll2:roll)();else S.T0=now()-wake()}else if(S.st==='after')S.T0+=now()-S.gone0;
    return false}
  document.addEventListener('visibilitychange',leave);addEventListener('blur',leave);

  /* ---- what happens, in order ---- */
  const STEPS=[[26,3.3,.7,0],[15.5,2.7,.7,0],[9.6,2.3,.6,1],[5.7,1.8,.9,1],[3.0,1.15,1.7,2]];/* how far away she stands, seconds lit, seconds dark, which picture */
  const go=(st)=>{S.st=st;S.t=0};
  const facingBack=()=>me.z>WALL-1.95&&Math.abs(me.x)<.55&&-Math.cos(me.yaw)>.9&&Math.abs(me.pitch)<.42;
  function begin(){sndOn();drone();thread();live.alone(true);root.classList.add('yr');S.away=0;S.s0=S.stare;go('omen')}
  function cancel(){unthread();droneOff(1.5);setTimeout(()=>{if(S.st==='idle')hush()},1700);live.alone(false);root.classList.remove('yr');S.k=1;S.stare=0;if(ref)ref.material.opacity=0;go('idle')}
  function place(i){const d=STEPS[i][0];S.gz=Math.max(-WALL+1.2,S.z0-d);gh.material.map=tex[STEPS[i][3]];gh.position.set([.12,-.42,.40,-.36,.10][i],1.0,S.gz);S.tw=.5+Math.random()*(STEPS[i][1]-.9);S.cr=false}
  function hit(){if(S.st==='hit')return;go('hit');S.k=0;r0(0);droneOff(.05);live.lock(true);const tb=root.querySelector('.mt-top');if(tb)tb.inert=true;if(gh)gh.visible=false;
    light(1,1,1);screen();clunk(.4);S.lag=0;live.cover(true);                              /* the train is covered up, so nothing is spent on drawing it */
    roll()}
  /* the take itself, from its first instant */
  function roll(){S.redo=false;S.scream=null;if(audio()&&out){level(1,0);S.scream=clip('scare',S.P.vol,0,0,S.P.on,GAP);S.lag=clamp(ac.outputLatency||ac.baseLatency||0,0,.08)}       /* the picture waits for the speakers */
    S.T0=now()+GAP+S.lag}
  /* one moment of the take. Between pictures the camera itself keeps moving, like something held in a hand */
  function film(t){let i=0;while(i<TL.length-1&&t>=TL[i+1])i++;
    if(reduce&&i>13&&i<32)i=20;                                                                                        /* reduced motion: one face, held */
    if(cv.width<cv.height&&i>21&&i<27)i=21;                                                                            /* an upright phone sees only the middle, where every snap counts: one fewer */
    const w=(a,b)=>Math.sin(t*a+b)*.6+Math.sin(t*a*2.3+b*3)*.4;let z,dx=0,dy=0,rot=0;
    if(t<HIT){const q=Math.max(0,...[1,2,3,6].map(j=>t>=TL[j]?Math.exp(-(t-TL[j])/.05):0));z=1.05+.05*t/HIT;dx=.0022*w(5.1,1);dy=.0026*w(4.3,2)+(reduce?0:.004*q);rot=.0025*w(3.1,.5)}
    else{z=1.06+.09*Math.min(1,(t-HIT)/.9);if(!reduce){dx=.0012*w(61,1);dy=.0012*w(53,2)}}                             /* keep this shake small: a bigger one makes the edges of her flicker */
    draw(i,z,dx,dy,rot,sm(t/.4))}
  function gift(){const b=ctx.badgeInfo&&ctx.badgeInfo(BADGE);if(!b||!live.card)return;const had=!!(ctx.badges&&ctx.badges()[BADGE]);if(!had&&ctx.badge)ctx.badge(BADGE);
    live.card(`<div class="mt-gift"><span style="--c:${b.color}">${b.icon}</span><div><h2>${b.name}</h2><p class="lead" style="margin:4px 0 0">${had?'She remembers you. She let you go again.':'Almost nobody meets her, and fewer still stay on the train afterwards. You did.'}</p></div></div><p class="lead">${had?'It comes with':'You also unlocked'} the <b>Higanbana</b> train style. Pick it when you start a ride. Your badges are in Settings.</p>`,[['Back to the ride',live.resume,1]],live.resume)}
  function end(){S.done=true;live.alone(false);S.k=1;root.classList.remove('yr');light(1,1,1);hand.visible=false;if(ref)ref.visible=false;if(gh)gh.visible=false;setTimeout(hush,400);go('idle')}

  /* ================= it is not over =================
     The ride looks normal again. After a while nobody can guess, she comes back along the ceiling, and it is different every time: what
     they hear, how many times they see her, how near, what the last thing before it is, and how long she hangs there. */
  let hg=null,htex=null;
  /* fetched as soon as the first part is in, so that it is ready in time on a slow connection. A failed try is made again */
  function more(){if(S.more2||S.P2||S.dead)return;S.more2=true;
    load2(audio()).then(p=>{if(S.dead)return;hangers(p);S.P2=p}).catch(()=>{setTimeout(()=>{S.more2=false;more()},3000)})}
  function hangers(p){htex=p.bb.slice(0,3).map(im=>{const t=new T.Texture(im);t.encoding=T.sRGBEncoding;t.needsUpdate=true;if(live.renderer)live.renderer.initTexture(t);return t});
    const g=new T.PlaneGeometry(1.7*2/3,1.7);g.translate(0,-.85,0);                                                     /* it swings from the ceiling */
    hg=new T.Mesh(g,new T.MeshBasicMaterial({map:htex[0],transparent:true,depthWrite:false,toneMapped:false}));hg.visible=false;hg.renderOrder=6;live.scene.add(hg)}
  /* what will happen this time */
  function plan(){const roof=Math.random()<.6,n=roof?any([2,3,3,4]):any([3,4,4,5]),far=rnd(11,17),near=rnd(1.95,2.5),L=[];
    for(let i=0;i<n;i++){const k=i/(n-1);L.push({d:far*Math.pow(near/far,Math.pow(k,.85))*(i&&i<n-1?rnd(.88,1.12):1),lit:lerp(rnd(1.9,2.9),rnd(.8,1.3),k),dark:rnd(.45,1.5),pic:k>.8?2:any([0,1]),x:any([-1,1])*lerp(rnd(.34,.5),rnd(.26,.34),k)})}
    if(n>3&&Math.random()<.45)L[any([1,2])].gone=true;                                                                 /* once, the lights come back and nobody is there */
    const ways=['dark','empty','hair','clear'].filter(w=>w!==lastWay);lastWay=any(ways);
    return{roof:roof?any([3,4,5]):0,L,way:lastWay}}
  const dirOf=()=>-Math.cos(me.yaw)>=0?1:-1;                                                                           /* the way they are looking, along the train */
  const fit=()=>live.ride.phase==='cruise'&&ride.moving&&!ride.talking&&!ride.ended;
  function quietOn(){if(!out)sndOn();drone();live.alone(true);root.classList.add('yr');S.second=true;thread()}
  /* off to one side, or a pole in the middle of the aisle would hide her */
  function showUp(q){let s=dirOf(),room=s>0?WALL-me.z:WALL+me.z;if(room<2.4){s=-s;room=s>0?WALL-me.z:WALL+me.z}
    hg.material.map=htex[q.pic];hg.position.set(Math.abs(me.x)>.3?-Math.sign(me.x)*Math.abs(q.x):q.x,CH+.22,me.z+s*Math.min(q.d,room-.5));hg.material.color.setScalar(lerp(1,.8,clamp(q.d/14,0,1)));hg.visible=true}
  function dropNow(){if(S.st==='hit')return;go('hit');S.k=0;r0(0);droneOff(.04);root.classList.add('yr');if(hg)hg.visible=false;live.lock(true);const tb=root.querySelector('.mt-top');if(tb)tb.inert=true;
    still();hairOff();live.alone(true);light(1,1,1);                             /* nobody else is heard until the ride is back */
    live.cover(true);S.blk=S.redone=false;S.more=rnd(0,1.5)*(Math.random()<.75?1:0);roll2()}
  /* the carriage exactly as they see it this instant, kept as a picture to put behind her */
  let shot=null;
  function still(){const old=cv;light(.55,.42,.7);live.renderer.render(live.scene,cam);const e=live.renderer.domElement;shot=document.createElement('canvas');shot.width=Math.round(e.width/2);shot.height=Math.round(e.height/2);shot.getContext('2d').drawImage(e,0,0,shot.width,shot.height);
    if(old&&old.parentNode)old.remove();screen();g2.drawImage(shot,0,0,cv.width,cv.height)}
  function roll2(){S.redone=S.redo;S.redo=false;S.scream=S.bang=null;S.turned=false;S.lag=0;if(audio()&&out){level(1,0);S.bang=clip('drop',.94,0,0);S.lag=clamp(ac.outputLatency||ac.baseLatency||0,0,.08);S.bang&&(S.bangT=ac.currentTime)}
    S.T0=now()+S.lag+.02}
  function film2(t){
    if(!S.turned&&t>=TURN+S.more-S.lag-.02){S.turned=true;if(S.bang&&S.bang.level){const g=S.bang.level.gain,q=ac.currentTime;g.setValueAtTime(g.value,q);g.linearRampToValueAtTime(0,q+.06)}S.scream=clip('turn',.94,0,0,null,Math.max(0,TURN+S.more-S.lag-t))}
    const u=t<TURN?t:t<TURN+S.more?TURN:t-S.more;let i=0;while(i<T2.length-1&&u>=T2[i+1][0])i++;let p=T2[i][1];
    if(reduce)p=u<.067?2:u<1?4:u<WHIP?7:u<3?12:22;                                                                    /* reduced motion: three faces, held */
    const w=cv.width,h=cv.height,im=reel&&(reel[p]||reel.filter(Boolean).pop()),wv=(a,b)=>Math.sin(t*a+b)*.6+Math.sin(t*a*2.3+b*3)*.4;if(!im)return black();
    const hit=reduce?0:Math.exp(-u/.11),scr=u>=WHIP,k=scr?Math.min(1,(u-WHIP)/1.4):0;let z,dx,dy,rot;
    if(!scr){const j=reduce?0:Math.max(0,...[1,1.16,1.42].map(q=>u>=q?Math.exp(-(u-q)/.05):0));z=1.05+.05*t/(TURN+S.more+.6);dx=.0035*wv(1.9,1);dy=.004*wv(1.5,2)+.030*hit*Math.cos(u*42)+.005*j;rot=.010*wv(1.1,.5)}
    else{z=1.05+.07*k;dx=reduce?0:.0014*wv(61,1);dy=reduce?0:.0014*wv(53,2);rot=0}
    g2.setTransform(1,0,0,1,0,0);g2.globalCompositeOperation='source-over';g2.globalAlpha=1;g2.fillStyle='#000';g2.fillRect(0,0,w,h);
    const place=(m,s,a,ex,ey,r)=>{g2.globalAlpha=a;g2.translate(w/2+ex*w,h/2+ey*h);g2.rotate(r);g2.drawImage(m,-m.width*s/2,-m.height*s/2,m.width*s,m.height*s);g2.setTransform(1,0,0,1,0,0)};
    if(shot&&!S.redone){const a=(scr?.30*(1-k):lerp(.95,.24,sm(u/.3)));if(a>.02)place(shot,Math.max(w/shot.width,h/shot.height)*(1.10+.03*hit),a,-dx*1.5,-dy*.8,-rot*.6)}
    place(im,Math.max(w/im.width,h/im.height)*z,1,dx,dy,rot);
    g2.globalAlpha=.15;g2.globalCompositeOperation='overlay';const ox=Math.random()*256|0,oy=Math.random()*256|0;for(let y=-oy;y<h;y+=512)for(let x=-ox;x<w;x+=512)g2.drawImage(grain,x,y,512,512);g2.globalAlpha=1;g2.globalCompositeOperation='source-over'}
  /* the ends of her hair, coming down in front of their eyes */
  let hr=null;
  function hairOn(){hairOff();hr=S.P2.bb[3];hr.className='yr-hair';hr.alt='';hr.style.transform='translate(-50%,-101%)';root.appendChild(hr)}
  function hairAt(y,t){if(hr)hr.style.transform=`translate(${-50+1.4*Math.sin(t*1.3)}%,${-101+y*62}%) rotate(${reduce?0:1.6*Math.sin(t*1.1+1)}deg)`}
  function hairOff(){if(hr)hr.remove();hr=null}

  const SECOND={
    /* the ride is itself again, sound and light, and they can walk and look. But nobody has come back, and no stop comes up */
    calm(){if(ride.ended){end();return}
      if(S.t>75){end();S.st='gift';S.t=0;return}                                                                             /* it could not be fetched at all: let them go */
      if(S.t<S.wait||!S.P2||!hg||!fit())return;
      S.plan=plan();S.i=0;S.lit=false;quietOn();if(S.plan.roof){go('roof');S.next=1.4}else{light(...DARK);clunk(.4);go('hang');S.t=-rnd(.9,1.8)}},
    /* something heavy crosses the roof towards them, and stops right above */
    roof(){S.k=1-sm(S.t/1.6);const n=S.plan.roof,k=S.i/n;
      if(S.t>=S.next){if(S.i<n){const v=lerp(.16,.95,Math.pow(k,1.4));clip('roof'+S.i%3,v,(S.i%2?-1:1)*(1-k)*.8,lerp(420,5200,k*k));S.dip=S.t;S.i++;S.next=S.t+(S.i<n?lerp(1.2,.68,k)*rnd(.8,1.3):rnd(1,2.2));if(S.i===n)S.ck=S.t+.55}
        else{light(...DARK);clunk(.5);S.i=0;S.lit=false;go('hang');S.t=-rnd(.7,1.6);return}}
      if(S.ck&&S.t>S.ck){S.ck=0;clip(any(['creak0','creak1']),.6,rnd(-.3,.3),0)}
      const d=S.dip!=null?1-sm((S.t-S.dip)/.45):0;light(1-.45*d*k,1-.45*d*k,1-.15*sm(S.t/2))},
    /* dark, light: she hangs there. Dark, light: nearer */
    hang(){S.k=0;const q=S.plan.L[S.i];
      if(!S.lit){if(S.t<0)return;
        if(!q){finale();return}
        light(...LIT);clunk(.26);S.lit=true;S.t=0;S.cr=false;if(!q.gone)showUp(q);return}
      if(!q.gone){hg.rotation.y=Math.atan2(cam.position.x-hg.position.x,cam.position.z-hg.position.z);hg.rotation.z=reduce?0:Math.sin(now()*1.3)*.035;
        if(Math.abs(me.z-hg.position.z)<1.7){dropNow();return}}
      if(!S.cr&&S.t>.35){S.cr=true;const k=S.i/S.plan.L.length;if(q.gone)clip('creak1',.5,any([-.9,.9]),0);else{clip('croak',lerp(.12,.6,k),0,lerp(1200,7000,k*k));if(Math.random()<.5)clip('creak0',lerp(.1,.4,k),rnd(-.5,.5),lerp(900,5000,k))}}
      if(S.t>=q.lit){light(...DARK);clunk(.2);hg.visible=false;S.lit=false;S.i++;S.t=-q.dark;if(S.i===S.plan.L.length&&S.plan.way==='dark')S.t=-rnd(.5,2.6)}},
    /* the lights are on and there is nobody. Then hair, or nothing at all, and then her */
    empty(){const w=S.plan.way;if(w==='clear')S.k=sm(S.t/1.4);
      if(w==='hair'){const a=S.t-.8;if(a>0&&!hr)hairOn();
        if(a>0){const up=S.up?sm((S.t-S.hairT-1.7)/.35):0;hairAt(sm(a/2.1)*(1-up),S.t);if(!S.cr&&a>.5){S.cr=true;clip('croak',.4,0,2600)}}
        if(S.t>S.T){dropNow();return}}
      else if((S.t>S.T||(S.t>.9&&me.pitch>.55))&&fit()){dropNow();return}                                                      /* do not look up */
      if(w!=='hair'&&!S.cr&&S.t>S.T*.4){S.cr=true;if(w==='empty')clip(any(['creak0','creak1']),.35,rnd(-.6,.6),0);else clip('breath',.4,any([-.85,.85]),0)}}};
  function finale(){const w=S.plan.way;if(w==='dark'){dropNow();return}
    clunk(.3);S.cr=false;S.up=Math.random()<.5;S.hairT=2.4;
    if(w==='clear'){light(1,1,1);droneOff(1.5);root.classList.remove('yr');S.T=rnd(2.2,8)}
    else{light(.5,.42,.85);if(w==='empty'){droneOff(.4);S.T=rnd(1.4,5)}else S.T=S.up?S.hairT+rnd(2.2,3.6):S.hairT+rnd(.5,2)}
    go('empty')}

  function update(dt){
    if(S.dead||waiting(dt))return;const st=S.st;
    if(st==='hit'||st==='after'){
      const t=now()-S.T0;
      if(st==='hit'){
        const end=S.second?BLACK2+S.more:BLACK;
        if(t<0){if(!S.second||S.redone)black()}
        else if(t<end)S.second?film2(t):film(t);
        else if(!S.blk){S.blk=true;black();unthread();if(!S.second)more()}
        if(t>wake()){live.cover(false);if(S.second)live.alone(false);S.st='after';S.t=0}}
      else{const u=(t-wake())/2.4;cv.style.opacity=1-sm(u);S.k=sm((t-wake())/3.5);
        if(u>=1&&cv.parentNode){cv.remove();live.lock(false);const tb=root.querySelector('.mt-top');if(tb)tb.inert=false;root.classList.remove('yr')}
        if(t>wake()+(S.second?3.6:2.5)){S.k=1;if(S.second){end();S.st='gift'}else{hand.visible=false;S.st='calm';S.wait=rnd(1,5)}S.t=0}}
      return}
    if(ride.paused&&st!=='idle'&&st!=='gift'){return}
    S.t+=dt;
    if(st==='gift'){if(S.t>.9&&!ride.paused&&!ride.talking){go('idle');gift()}return}
    if(SECOND[st]){SECOND[st](dt);return}
    if(st==='idle'){
      if(S.done||ride.ended){handU.fade.value=0;return}
      if(!S.loading&&me.z>F+4.2){S.loading=true;load(audio()).then(p=>{if(S.dead)return;S.P=p;figures(p);more()},()=>{setTimeout(()=>{S.loading=false},20000)})}
      if(S.P)handU.fade.value=Math.min(1,handU.fade.value+dt/1.2);
      const ok=facingBack()&&ride.phase==='cruise'&&ride.moving&&!ride.talking&&!ride.paused&&!me.sitting;
      S.stare=ok&&gh?S.stare+dt:Math.max(0,S.stare-dt*2);
      /* what has run stays while they can see it. Look away, and the next look finds only the first hand */
      if(-Math.cos(me.yaw)<.1){S.seen=0;S.slap=0}else S.seen=Math.max(S.seen,S.stare/STARE);
      handU.seen.value=S.seen;if(S.stare>=HUSH&&gh)begin();return}
    if(st==='omen'){
      const T5=S.s0+S.t;S.k=1-sm(S.t/2.4);handU.fade.value=1;handU.seen.value=S.seen=Math.max(S.seen,Math.min(1,T5/STARE));ref.material.opacity=.30*sm((S.t-.8)/2.4);
      while(S.slap<SLAPS.length&&T5/STARE>=SLAPS[S.slap]){slap(.30+.09*S.slap,[.5,.4,-.5,-.6,0,0][S.slap]);S.slap++}
      S.away=facingBack()?0:S.away+dt;if(S.away>1&&T5<STARE-1){cancel();return}
      if(T5>=STARE){light(...DARK);clunk(.5);hand.visible=false;ref.visible=false;S.z0=me.z;S.step=0;S.lit=false;go('stalk');S.t=-1.5}return}
    if(st==='stalk'){
      S.k=0;const sp=STEPS[S.step];
      if(!S.lit){if(S.t>=0){/* the lights come back, and she is nearer */
          if(S.step>=STEPS.length){light(1,1,1);clunk(.3);droneOff(2.5);live.alone(false);root.classList.remove('yr');S.yaw0=me.yaw;S.p0=[me.x,me.z];S.T=3.3+Math.random()*2.5;S.br=false;go('relief');return}
          place(S.step);if(Math.hypot(me.x,me.z-S.gz)<1.9||S.gz>me.z-1.2){hit();return}
          light(...LIT);clunk(.28);gh.visible=true;gh.material.color.setScalar([.8,.8,.85,.95,1][S.step]);S.lit=true;S.t=0}
        return}
      gh.rotation.y=Math.atan2(cam.position.x-gh.position.x,cam.position.z-gh.position.z);gh.rotation.z=reduce?0:Math.sin(now()*.7)*.008;
      const nx=STEPS[Math.min(S.step+1,STEPS.length-1)][3];gh.material.map=tex[S.t>S.tw&&S.t<S.tw+.09&&!reduce?nx:sp[3]];
      if(!S.cr&&S.t>.55){S.cr=true;const k=S.step/(STEPS.length-1);clip('croak',lerp(.10,.55,k),0,lerp(1100,7000,k*k))}
      if(Math.hypot(me.x-gh.position.x,me.z-gh.position.z)<1.8){hit();return}
      if(S.t>=sp[1]){light(...DARK);clunk(.22);gh.visible=false;S.lit=false;S.step++;S.t=-sp[2]}
      return}
    if(st==='relief'){
      S.k=sm(S.t/1.6);let d=me.yaw-S.yaw0;d=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)));
      if(!S.br&&S.t>S.T-1.15){S.br=true;clip('breath',.5,Math.random()<.5?-.85:.85,0)}
      if((S.t>1.5&&(d>1.15||Math.hypot(me.x-S.p0[0],me.z-S.p0[1])>1.1))||S.t>S.T)hit();
      return}
  }
  live.hooks.push(update);
  const iv=setInterval(()=>{if(window.P12Metro&&window.P12Metro.live===live)return;clearInterval(iv);S.dead=true;document.removeEventListener('visibilitychange',leave);removeEventListener('blur',leave);unthread();hush();[...(tex||[]),...(htex||[])].forEach(t=>t.dispose());ctx.rumble=r0;ctx.play=p0},300);
  live.yoruState=S;
}
window.P12Yoru={attach};
})();
