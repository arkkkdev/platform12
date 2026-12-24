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
/* the close-up is one take of 25 pictures, f10 to f34, and it begins with the scream. When each one goes up, in seconds; the sound was cut to exactly
   these times. She snaps between four poses instead of thrashing: that keeps it under three flashes a second anywhere on the screen (WCAG 2.3.1) */
const PIC1=10,TL=[0,.034,.067,.1,.134,.176,.226,.268,.326,.368,.418,.51,.627,.669,.719,.761,.828,.87,.97,1.012,1.062,1.12,1.17,1.22,1.262];
const STARE=5,HUSH=1.6;                                           /* seconds of looking until the lights go out, and how far into them the train falls silent */
const SLAPS=[.40,.56,.68,.77,.85,.91];                            /* when each new hand lands, as a share of those seconds: the same times are drawn into handt.webp */
const HIT=1.86,BLACK=1.304,WAKE=5.14;                             /* how far into its sound the scream is; she is gone; the ride fades back in */
/* ---- and when it seems to be over ----
   Somebody else is on the train too: an old man. Nobody gets a look at him first: they may hear him, and then he is in their face, already
   screaming. Pictures k11 to k24 are that take, on a clear background so he is in the carriage with them. T2: when each goes up (0 is k11).
   The sound was cut to the same times in sound6.py */
const SND2={lamp0:[.1,1.3],lamp1:[1.65,1.3],lamp2:[3.2,1.3],pat0:[4.75,.42],pat1:[5.42,.42],pat2:[6.09,.42],pat3:[6.76,.42],air0:[7.43,1.7],air1:[9.38,1.7],howl:[11.33,3.2],roar:[19.02,4.98]};         /* in x.mp3 */
const T2=[[0,0],[.08,1],[.13,2],[.185,3],[.231,4],[.291,2],[.341,4],[.391,1],[.446,2],[.492,3],[.54,5],[.59,6],[.645,7],[.691,5],[.751,6],[.801,7],[.851,5],[.906,6],[.98,8],[1.03,9],[1.085,10],[1.131,8],[1.191,9],[1.241,10],[1.291,8],[1.346,9],[1.42,11],[1.48,12],[1.53,13]];
const WHIP=.08,BLACK2=1.58,WAKE2=5.06,PIC0=11,PICS2=14;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const now=()=>performance.now()/1000;
const css=`.mt .mt-line,.mt .mt-hint,.mt .mt-act,.mt .mt-dot,.mt .mt-btns .mt-b{transition:opacity 1.6s}
.mt.yr .mt-line,.mt.yr .mt-hint,.mt.yr .mt-act,.mt.yr .mt-dot,.mt.yr .mt-btns .mt-b:not(:last-child){opacity:0!important;pointer-events:none}
.mt.yr .mt-btns .mt-b:last-child{opacity:.3}
.mt canvas.yr-cv{pointer-events:none;cursor:auto;background:#000}`;

const any=a=>a[Math.random()*a.length|0],rnd=(a,b)=>a+Math.random()*(b-a);

/* ---- pictures and sound, fetched once per visit and only when they are about to be needed ---- */
let pack=null,pack2=null,lastWay='',lastHer='';
const raw=u=>fetch(BASE+u).then(r=>{if(!r.ok)throw 0;return r.blob()});
const pic=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(i));i.onerror=no;i.src=BASE+u});
const sound=(ac,u)=>ac?fetch(BASE+u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>ac.decodeAudioData(b,ok,no))).catch(()=>null):Promise.resolve(null);
const two=n=>String(n).padStart(2,'0');
function load2(ac){
  if(!pack2){pack2=Promise.all([Promise.all(Array.from({length:PICS2},(_,i)=>raw('k'+two(i+PIC0)+'.webp'))),sound(ac,'x.mp3')]).then(([img,buf])=>({img,buf}));pack2.catch(()=>{pack2=null})}
  return pack2}
function load(ac){
  if(pack)return pack;
  const snd=sound(ac,'v.mp3');
  pack=Promise.all([Promise.all(TL.map((_,i)=>raw('f'+two(i+PIC1)+'.webp'))),Promise.all(['s0','s1','s2','hand','handt'].map(n=>pic(n+'.webp'))),snd]).then(([img,bb,buf])=>{
    let on=SND.scare[0]+HIT,vol=1;
    if(buf){/* the encoder shifts things by a few milliseconds: find the true first instant of the scream, after its bit of silence */
      const sr=buf.sampleRate,d=buf.getChannelData(0),h=SND.scare[0]+HIT,a=Math.floor((h-.06)*sr),b=Math.floor((h+.12)*sr);
      for(let i=a;i<b;i++)if(Math.abs(d[i])>.12){on=i/sr;break}
      /* as loud as the speakers go and no louder: a decoded peak above full scale would only be clipped into a crackle */
      let pk=.01;for(let c=0;c<buf.numberOfChannels;c++){const q=buf.getChannelData(c);for(let i=a,e=Math.min(q.length,Math.floor((SND.scare[0]+HIT+BLACK+.1)*sr));i<e;i++){const v=Math.abs(q[i]);if(v>pk)pk=v}}
      vol=.98/pk}
    return{img,bb,buf,on,vol}});
  pack.catch(()=>{pack=null});return pack}
/* the close-up is unpacked only shortly before it is needed, and thrown away straight after: unpacked it takes over 100 MB */
const unpack=b=>window.createImageBitmap?createImageBitmap(b).catch(()=>unpack2(b)):unpack2(b);
const unpack2=b=>new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(b);i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=no;i.src=u});

function attach(live,o){
  if(!live||!live.alone||!live.light||live.yoru)return;live.yoru=true;
  const {F,CL,CH}=live.size||{F:15.6,CL:15,CH:2.3},WALL=F+CL/2;                      /* the carriage: metres between middles, length, ceiling; and the wall at the very back */
  const T=live.T,me=live.me,ride=live.ride,ctx=live.ctx,root=live.root,cam=live.camera,reduce=!!(o&&o.reduce);
  if(!document.getElementById('yrCss')){const s=document.createElement('style');s.id='yrCss';s.textContent=css;document.head.appendChild(s)}
  const S={st:'idle',t:0,gone:0,gone0:0,hold:0,redo:false,scream:null,stare:0,seen:0,slap:0,s0:0,away:0,k:1,done:false,dead:false,P:null,P2:null,second:false,loading:false,E0:live.exposure,nodes:[],step:0,lit:false};
  /* for other add-ons: true from the first sign of her until the reward has been closed. And while live.hunt is true, nothing starts here */
  Object.defineProperty(live,'scare',{configurable:true,get:()=>!S.dead&&(S.st!=='idle'||(S.gifted&&ride.paused))});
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
  function draw(i,zoom,dx,dy){const w=cv.width,h=cv.height,im=reel&&(reel[i]||reel.filter(Boolean).pop());if(!im)return black();const s=Math.max(w/im.width,h/im.height)*zoom;g2.setTransform(1,0,0,1,0,0);g2.globalAlpha=1;g2.globalCompositeOperation='source-over';g2.fillStyle='#000';g2.fillRect(0,0,w,h);
    g2.translate(w/2+dx*w,h/2+dy*h);g2.drawImage(im,-im.width*s/2,-im.height*s/2,im.width*s,im.height*s);g2.setTransform(1,0,0,1,0,0);
    g2.globalAlpha=.16;g2.globalCompositeOperation='overlay';const ox=Math.random()*256|0,oy=Math.random()*256|0;for(let y=-oy;y<h;y+=512)for(let x=-ox;x<w;x+=512)g2.drawImage(grain,x,y,512,512);g2.globalAlpha=1;g2.globalCompositeOperation='source-over'}
  const black=()=>{g2.setTransform(1,0,0,1,0,0);g2.globalAlpha=1;g2.fillStyle='#000';g2.fillRect(0,0,cv.width,cv.height)};

  let reel=null;
  function thread(){if(reel)return;const q=reel=[];(S.second?S.P2:S.P).img.reduce((p,b,i)=>p.then(()=>reel===q?unpack(b).then(m=>{if(reel===q)q[i]=m;else if(m.close)m.close()},()=>{}):0),Promise.resolve()).then(()=>{q.over=true})}
  function unthread(){const q=reel;reel=null;if(q)q.forEach(m=>{if(m&&m.close)m.close()})}

  const wake=()=>S.second?WAKE2:WAKE;

  /* ---- only while the rider is here ----
     On another tab or in another window everything stops where it is, in silence. It goes on a moment after they are back,
     and if they left in the middle of the take they get it again from the start. */
  const here=()=>!document.hidden&&document.hasFocus()&&!!live.renderer;
  function level(v,s){if(!out||!ac)return;const g=out.gain,t=ac.currentTime;g.cancelScheduledValues(t);if(s){g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+s)}else g.setValueAtTime(v,t)}
  function leave(){if(S.gone||S.dead||here())return;S.gone=S.hold>0?S.gone0:now();S.gone0=S.gone;S.hold=0;S.stare=0;level(0,0);
    if(S.st==='hit'){if(S.scream)try{S.scream.stop()}catch(e){}S.scream=null;if(now()-S.T0<(S.second?BLACK2:BLACK)){S.redo=true;black()}}}
  function back(){S.gone=0;S.hold=1.4;if(S.st!=='hit')level(1,1.4)}
  /* true while nothing may happen */
  function waiting(dt){if(!here()){leave();return true}if(S.gone)back();if(!(S.hold>0))return false;S.hold-=dt;if(S.hold>0)return true;
    if(S.st==='hit'){if(S.redo)(S.second?roll2:roll)();else S.T0=now()-wake()}else if(S.st==='after')S.T0+=now()-S.gone0;
    return false}
  document.addEventListener('visibilitychange',leave);addEventListener('blur',leave);

  /* ---- what happens, in order ---- */
  const STEPS=[[26,3.3,.7,0],[15.5,2.7,.7,0],[9.6,2.3,.6,1],[5.7,1.8,.9,1],[3.0,1.15,1.7,2]];/* how far away she stands, seconds lit, seconds dark, which picture */
  const go=(st)=>{S.st=st;S.t=0};
  /* started by hand for the whole train (spawn.js): who, and in how many seconds. It waits for a moment when nothing else goes on, comes
     without any sign, and leaves the one that is hidden on the train as it was */
  live.call=(who,sec)=>{if(!S.dead)S.call={him:who==='him',at:now()+sec}};
  function called(){const c=S.call;if(ride.ended||now()>c.at+45){S.call=null;return false}if(ride.paused||ride.talking)return false;
    if(c.him?!S.P2:!(S.P&&gh)){c.him?more():first();return false}
    S.call=null;S.called=c;S.was=S.done;S.stare=0;S.second=c.him;S.blk=S.redo=S.redone=false;sndOn();thread();go('lurk');return true}
  function first(){if(S.loading)return;S.loading=true;load(audio()).then(p=>{if(S.dead)return;S.P=p;figures(p);more()},()=>{setTimeout(()=>{S.loading=false},20000)})}
  /* over: everything as before it was called */
  function done(){end();S.done=S.was;S.second=false;S.called=null;S.quiet=true;if(!S.was&&hand)hand.visible=true}
  const full=()=>reel&&(reel.over||S.t>12);                                                                                       /* the pictures are unpacked */
  /* nothing, for as long as it takes. Either the lamps stay out, or they come back, the train sounds as ever, and they can walk */
  function dark(){if(S.her.way!=='over'){S.k=0;if(S.t>S.after&&full())hit();return}
    if(!S.lit){S.k=0;if(S.t<1.1)return;S.lit=true;light(1,1,1);clunk(.3);droneOff(2.5);root.classList.remove('yr')}                             /* no stop comes up before it is over */
    S.k=sm((S.t-1.1)/1.6);if(S.t>S.after+1.1&&full()&&!ride.talking&&!ride.paused)hit()}
  const facingBack=()=>me.z>WALL-2.6&&Math.abs(me.x)<.95&&-Math.cos(me.yaw)>.8&&Math.abs(me.pitch)<.6;
  /* how she comes this time, never the same twice in a row: while they still look, out of the dark, after they have seen her far off, or when it all seems over */
  function plan1(){lastHer=any(['look','dark','far','over'].filter(w=>w!==lastHer));
    return{way:lastHer,look:rnd(2.7,4.8),steps:lastHer==='far'?1+Math.random()*3|0:lastHer==='over'?Math.random()*3|0:0,wait:lastHer==='over'?rnd(2,5.5):rnd(.9,5.5)}}
  function begin(){S.her=S.her||plan1();sndOn();drone();thread();live.alone(true);root.classList.add('yr');S.away=0;S.s0=S.stare;go('omen')}
  function place(i){const d=STEPS[i][0];S.gz=Math.max(-WALL+1.2,S.z0-d);gh.material.map=tex[STEPS[i][3]];gh.position.set([.12,-.42,.40,-.36,.10][i],1.0,S.gz);S.tw=.5+Math.random()*(STEPS[i][1]-.9);S.cr=false}
  function hit(){if(S.st==='hit')return;go('hit');S.nodes.forEach(n=>{if(n.level)try{n.stop()}catch(e){}});root.classList.add('yr');live.alone(true);S.k=0;r0(0);droneOff(.05);live.lock(true);const tb=root.querySelector('.mt-top');if(tb)tb.inert=true;if(gh)gh.visible=false;ref.visible=false;
    light(1,1,1);screen();clunk(.4);S.lag=0;live.cover(true);                              /* the train is covered up, so nothing is spent on drawing it */
    roll()}
  /* the take itself, from its first instant */
  function roll(){S.redo=false;S.scream=null;if(audio()&&out){level(1,0);S.scream=clip('scare',S.P.vol,0,0,S.P.on);S.lag=clamp(ac.outputLatency||ac.baseLatency||0,0,.08)}       /* the picture waits for the speakers */
    S.T0=now()+S.lag}
  /* one moment of the take. Between pictures the camera itself keeps moving, like something held in a hand */
  function film(t){let i=0;while(i<TL.length-1&&t>=TL[i+1])i++;
    if(reduce&&i>3&&i<22)i=10;                                                                                         /* reduced motion: one face, held */
    if(cv.width<cv.height&&i>11&&i<17)i=11;                                                                            /* an upright phone sees only the middle, where every snap counts: one fewer */
    const w=(a,b)=>Math.sin(t*a+b)*.6+Math.sin(t*a*2.3+b*3)*.4,m=reduce?0:.0012;                                       /* keep this shake small: a bigger one makes the edges of her flicker */
    draw(i,1.06+.09*Math.min(1,t/.9),m*w(61,1),m*w(53,2))}
  function gift(){const b=ctx.badgeInfo&&ctx.badgeInfo(BADGE);if(!b||!live.card)return;const had=!!(ctx.badges&&ctx.badges()[BADGE]);if(!had&&ctx.badge)ctx.badge(BADGE);
    live.card(`<div class="mt-gift"><span style="--c:${b.color}">${b.icon}</span><div><h2>${b.name}</h2><p class="lead" style="margin:4px 0 0">${had?'She remembers you. She let you go again.':'Almost nobody meets her, and fewer still stay on the train afterwards. You did.'}</p></div></div><p class="lead">${had?'It comes with':'You also unlocked'} the <b>Higanbana</b> train style. Pick it when you start a ride. Your badges are in Settings.</p>`,[['Back to the ride',live.resume,1]],live.resume)}
  function end(){S.done=true;live.alone(false);S.k=1;root.classList.remove('yr');light(1,1,1);hand.visible=false;if(ref)ref.visible=false;if(gh)gh.visible=false;setTimeout(hush,400);go('idle')}

  /* ================= it is not over =================
     The ride looks normal again. Then, at a moment nobody can guess, he is in their face, screaming. They never see him before that.
     It is different every time: he comes out of nothing at all, or while the lamps die towards them, or while something runs at them in
     the dark, or once that has stopped and everything seems fine. */
  let wall=null;
  /* fetched as soon as the first part is in, so that it is ready in time on a slow connection. A failed try is made again */
  function more(){if(S.more2||S.P2||S.dead)return;S.more2=true;
    load2(audio()).then(p=>{if(S.dead)return;darkness();S.P2=p}).catch(()=>{setTimeout(()=>{S.more2=false;more()},3000)})}
  /* the dark is a few black sheets across the carriage, one behind the other, so it has no edge */
  function darkness(){wall=new T.Group();const w=new T.PlaneGeometry(9,6),m=new T.MeshBasicMaterial({color:0,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false});
    for(let i=0;i<8;i++){const q=new T.Mesh(w,i<7?m:new T.MeshBasicMaterial({color:0,side:T.DoubleSide,fog:false,toneMapped:false}));q.position.set(0,1.2,i*.42);q.renderOrder=i<7?8-i*.1:7;wall.add(q)}live.scene.add(wall);
    if(live.renderer)live.renderer.compile(live.scene,cam);wall.visible=false}                                         /* now, and not in the moment it appears */
  /* what will happen this time, never the same twice in a row */
  function plan(){const n=any([2,3,3,4]),far=rnd(14,18),near=rnd(5,9),D=[];
    for(let i=0;i<n;i++)D.push({d:lerp(far,near,i/(n-1)),wait:rnd(.7,2.2)});
    lastWay=any(['nothing','lamps','feet','after'].filter(w=>w!==lastWay));
    return{D,way:lastWay,wait:rnd(1.5,7),at:1+Math.random()*n|0,cut:rnd(.15,.95),near:rnd(1,6.5),dark:Math.random()<.35,air:rnd(.15,.6),x:any([-1,1])*rnd(.2,.5)}}
  const dirOf=()=>-Math.cos(me.yaw)>=0?1:-1;                                                                           /* the way they are looking, along the train */
  const fit=()=>ride.phase==='cruise'&&ride.moving&&!ride.talking&&!ride.ended;
  /* between the two of them: the lamps are a little too low and something hums. It isn't over, and that is all it says */
  function uneasy(){if(!dr){drone();if(dr){const g=dr.g.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(0,t);g.linearRampToValueAtTime(.3,t+3)}}}
  function quietOn(){if(dr){const g=dr.g.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(.3,t);g.linearRampToValueAtTime(1,t+3)}else drone();live.alone(true);root.classList.add('yr')}
  /* the dark now starts this far from them */
  function darkAt(d){const room=WALL-S.dir*me.z;S.dz=me.z+S.dir*Math.min(d,Math.max(3,room-.4));wall.position.z=S.dz;wall.scale.z=S.dir;wall.visible=true}
  const city=k=>{if(live.city)live.city(k)};                                                                            /* the city outside the windows, 1 is normal */
  function dropNow(){if(S.st==='hit')return;go('hit');S.k=0;r0(0);droneOff(.04);S.nodes.forEach(n=>{if(n.level)try{n.stop()}catch(e){}});root.classList.add('yr');live.lock(true);const tb=root.querySelector('.mt-top');if(tb)tb.inert=true;
    wall.visible=false;still();city(1);live.alone(true);light(1,1,1);                    /* nobody else is heard until the ride is back */
    live.cover(true);S.blk=S.redone=false;roll2()}
  /* the carriage exactly as they see it this instant, kept as a picture to put behind him */
  let shot=null;
  function still(){const old=cv;light(.55,.42,.7);live.renderer.render(live.scene,cam);const e=live.renderer.domElement;shot=document.createElement('canvas');shot.width=Math.round(e.width/2);shot.height=Math.round(e.height/2);shot.getContext('2d').drawImage(e,0,0,shot.width,shot.height);
    if(old&&old.parentNode)old.remove();screen();g2.drawImage(shot,0,0,cv.width,cv.height)}
  function roll2(){S.redone=S.redo;S.redo=false;S.scream=null;S.lag=0;if(audio()&&out){level(1,0);S.scream=clip('roar',.94);S.lag=clamp(ac.outputLatency||ac.baseLatency||0,0,.08)}
    S.T0=now()+S.lag}
  function film2(t){let i=0;while(i<T2.length-1&&t>=T2[i+1][0])i++;let p=T2[i][1];
    if(reduce)p=t<1.42?2:13;                                                                                          /* reduced motion: one face, held */
    const w=cv.width,h=cv.height,im=reel&&(reel[p]||reel.filter(Boolean).pop()),wv=(a,b)=>Math.sin(t*a+b)*.6+Math.sin(t*a*2.3+b*3)*.4;if(!im)return black();
    const k=clamp((t-WHIP)/1.4,0,1),z=1.06+.09*k,dx=reduce?0:.0014*wv(61,1),dy=reduce?0:.0014*wv(53,2);                 /* keep this shake small: a bigger one makes his edges flicker */
    g2.setTransform(1,0,0,1,0,0);g2.globalCompositeOperation='source-over';g2.globalAlpha=1;g2.fillStyle='#000';g2.fillRect(0,0,w,h);
    const place=(m,s,a,ex,ey)=>{g2.globalAlpha=a;g2.drawImage(m,w/2+ex*w-m.width*s/2,h/2+ey*h-m.height*s/2,m.width*s,m.height*s)};
    if(shot&&!S.redone&&k<1)place(shot,Math.max(w/shot.width,h/shot.height)*1.1,.26*(1-k),-dx*1.5,-dy*.8);
    place(im,Math.max(w/im.width,h/im.height)*z*(reduce?1:1+.24*Math.exp(-t/.035)),1,dx,dy);                           /* it hits too close, and settles */
    g2.globalAlpha=.15;g2.globalCompositeOperation='overlay';const ox=Math.random()*256|0,oy=Math.random()*256|0;for(let y=-oy;y<h;y+=512)for(let x=-ox;x<w;x+=512)g2.drawImage(grain,x,y,512,512);g2.globalAlpha=1;g2.globalCompositeOperation='source-over'}

  const DIM=[.004,.03,.42];                                                                                              /* what light is left where they stand */
  const low=()=>{S.dim=Math.min(1,(S.dim||0)+.006);light(1-.25*S.dim,1-.2*S.dim,1-.16*S.dim)};
  const SECOND={
    /* the ride is itself again, sound and light, and they can walk and look. But nobody has come back, and no stop comes up */
    calm(){if(ride.ended){end();return}
      low();
      if(S.t>75){end();S.st='gift';S.t=0;return}                                                                       /* it could not be fetched at all: let them go */
      if(!S.P2)return;if(!S.second){S.second=true;if(!out)sndOn();thread();uneasy()}
      if(S.t<S.wait||!full()||!fit())return;
      S.plan=plan();S.dir=dirOf();if(WALL-S.dir*me.z<9)S.dir=-S.dir;S.i=0;S.next=.6;S.dip=-9;if(S.plan.way==='nothing')go('lull');else{quietOn();go('dying')}},
    /* no sign of anything */
    lull(){low();if(ride.ended)end();else if(S.t>S.plan.wait&&fit())dropNow()},
    /* the lamps go out, a few at a time, and the dark is nearer after each */
    dying(){const p=S.plan,n=p.D.length,k=S.i/n;S.k=1-sm(S.t/1.5);
      if(p.way==='lamps'&&S.i===p.at&&S.t>=S.dip+p.cut*p.D[S.i-1].wait){dropNow();return}
      if(S.t>=S.next){
        if(S.i<n){darkAt(p.D[S.i].d);clip('lamp'+S.i%3,lerp(.35,.9,k),S.i%2?-.25:.25,lerp(1500,9000,k));clunk(.12+.1*k);S.next=S.t+p.D[S.i].wait;S.i++;S.dip=S.t}
        else{light(...DARK);clunk(.4);S.pz=S.dz+S.dir*.6;S.v=1.2;S.f=0;S.fp=-1;clip('howl',.75,0,6000);go('feet');return}}
      const q=sm(S.i/n),d=1-sm((S.t-S.dip)/.5);city(1-.95*q);light(lerp(.75,DIM[0],Math.sqrt(q))*(1-.3*d),lerp(.8,DIM[1],q)*(1-.3*d),lerp(.84,DIM[2],q))},
    /* something runs at them on its hands and feet. It is too dark to see what */
    feet(dt){S.k=0;const p=S.plan;if(S.t<.55)return;                                                                  /* only the howl */
      S.v=Math.min(6.5,S.v+dt*9);S.pz-=S.dir*S.v*dt;S.f+=S.v*dt*3.5;const d=S.dir*(S.pz-me.z),near=1-clamp(d/14,0,1),f=Math.floor(S.f);
      if(p.way==='feet'?d<p.near:d<.9){p.way==='feet'?dropNow():quiet();return}
      if(f!==S.fp){S.fp=f;if(f%2===0||S.v>5)clip('pat'+f%4,lerp(.22,1,near*near),clamp(p.x*(f%2?2:-2),-.6,.6),lerp(1500,9000,near))}},
    /* and it stops. The lamps come back and there is nobody, or they stay out */
    still(){const p=S.plan;if(!S.lit&&!p.dark&&S.t>S.D0){S.lit=true;city(1);light(1,1,1);clunk(.3);S.wake=S.t}
      if(S.lit)S.k=.7*sm((S.t-S.wake)/1.4);
      if(!S.cr&&S.t>S.D0+S.T*p.air){S.cr=true;if(S.T>2.5)clip(any(['air0','air1']),.45,any([-.9,.9]),0)}                  /* a breath, and then nothing: it never says when */
      if(S.t>S.D0+S.T&&fit())dropNow()}};
  function quiet(){wall.visible=false;light(...DARK);clunk(.5);droneOff(.05);S.nodes.forEach(n=>{if(n.level)try{n.level.gain.setTargetAtTime(0,ac.currentTime,.03)}catch(e){}});S.lit=S.cr=false;S.D0=rnd(.7,1.6);S.T=S.plan.dark?rnd(.6,4):rnd(1.2,7);go('still')}

  /* Scary surprises was turned off during the ride (o.on): whatever has begun is called off, unless they are already in the middle of it */
  function calm(){S.call=S.called=null;handU.fade.value=0;if(/^(idle|hit|after|gift)$/.test(S.st))return S.st==='idle';if(wall)wall.visible=false;city(1);end();S.second=false;return true}
  function update(dt){
    if(S.dead||waiting(dt))return;if(o&&o.on&&!o.on()&&calm())return;const st=S.st;
    if(st==='hit'||st==='after'){
      const t=now()-S.T0;
      if(st==='hit'){
        const end=S.second?BLACK2:BLACK;
        if(t<0){if(!S.second||S.redone)black()}
        else if(t<end)S.second?film2(t):film(t);
        else if(!S.blk){S.blk=true;black();unthread();if(!S.second)more()}
        if(t>wake()){live.cover(false);if(S.second)live.alone(false);S.st='after';S.t=0}}
      else{const u=(t-wake())/2.4;cv.style.opacity=1-sm(u);S.k=sm((t-wake())/3.5);
        if(u>=1&&cv.parentNode){cv.remove();live.lock(false);const tb=root.querySelector('.mt-top');if(tb)tb.inert=false;root.classList.remove('yr')}
        if(t>wake()+(S.second?3.6:2.5)){S.k=1;if(S.called){done();S.st='gift';S.rest=rnd(2,4)}else if(S.second){end();S.st='gift';S.rest=rnd(2,5.5)}else{hand.visible=false;S.st='calm';S.wait=rnd(1,4)}S.t=0}}
      return}
    if(ride.paused&&st!=='idle'&&st!=='gift'){return}
    S.t+=dt;
    if(st==='gift'){if(S.t>(S.rest||.9)&&!ride.paused&&!ride.talking){go('idle');const q=S.quiet;S.quiet=false;if(q&&ctx.badges&&ctx.badges()[BADGE])return;S.gifted=true;gift()}return}
    if(st==='lurk'){const c=S.called;if(ride.ended||now()>c.at+45){done();return}if(now()>=c.at&&full()&&!ride.talking)S.second?dropNow():hit();return}
    if(SECOND[st]){SECOND[st](dt);return}
    if(st==='idle'){
      if(S.call&&!live.hunt&&!live.busy&&called())return;
      if(S.done||ride.ended){handU.fade.value=0;return}
      if(live.hunt||live.busy){S.stare=0;handU.fade.value=0;return}
      if(me.z>F+4.2)first();
      const can=ride.phase==='cruise'&&ride.moving;if(S.P)handU.fade.value=clamp(handU.fade.value+(can?dt:-dt)/1.2,0,1);     /* the mark is only there while something can come of it */
      const ok=can&&facingBack()&&!ride.talking&&!ride.paused&&!me.sitting;
      S.stare=ok&&gh?S.stare+dt:Math.max(0,S.stare-dt*.5);
      /* what has run stays while they can see it. Look away, and the next look finds only the first hand */
      if(-Math.cos(me.yaw)<.1){S.seen=0;S.slap=0}else S.seen=Math.max(S.seen,S.stare/STARE);
      handU.seen.value=S.seen;if(S.stare>=HUSH&&gh)begin();return}
    if(st==='omen'){
      const T5=S.s0+S.t;S.k=1-sm(S.t/2.4);handU.fade.value=1;handU.seen.value=S.seen=Math.max(S.seen,Math.min(1,T5/STARE));ref.material.opacity=.30*sm((S.t-.8)/2.4);
      while(S.slap<SLAPS.length&&T5/STARE>=SLAPS[S.slap]){slap(.30+.09*S.slap,[.5,.4,-.5,-.6,0,0][S.slap]);S.slap++}
      S.away=facingBack()?0:S.away+dt;                                                                                  /* from here on it always happens: looking away or stepping back only makes it sooner */
      if(S.her.way==='look'&&T5>=S.her.look&&full()){hit();return}
      if(T5>=STARE||S.away>.8){light(...DARK);clunk(.5);hand.visible=false;ref.visible=false;S.z0=me.z;S.step=0;S.lit=false;S.after=S.her.wait;go(S.her.steps?'stalk':'dark');if(S.her.steps)S.t=-1.5}return}
    if(st==='dark'){dark();return}
    if(st==='stalk'){
      S.k=0;const sp=STEPS[S.step];
      if(!S.lit){if(S.t>=0){/* the lights come back, and she is nearer */
          if(S.step>=S.her.steps){go('dark');return}
          place(S.step);if(Math.hypot(me.x,me.z-S.gz)<1.9||S.gz>me.z-1.2){hit();return}
          light(...LIT);clunk(.28);gh.visible=true;gh.material.color.setScalar([.8,.8,.85,.95,1][S.step]);S.lit=true;S.t=0}
        return}
      gh.rotation.y=Math.atan2(cam.position.x-gh.position.x,cam.position.z-gh.position.z);gh.rotation.z=reduce?0:Math.sin(now()*.7)*.008;
      const nx=STEPS[Math.min(S.step+1,STEPS.length-1)][3];gh.material.map=tex[S.t>S.tw&&S.t<S.tw+.09&&!reduce?nx:sp[3]];
      if(!S.cr&&S.t>.55){S.cr=true;const k=S.step/(STEPS.length-1);clip('croak',lerp(.10,.55,k),0,lerp(1100,7000,k*k))}
      if(Math.hypot(me.x-gh.position.x,me.z-gh.position.z)<1.8){hit();return}
      if(S.t>=sp[1]){light(...DARK);clunk(.22);gh.visible=false;S.lit=false;S.step++;S.t=-sp[2]}
      return}
  }
  live.hooks.push(update);
  const iv=setInterval(()=>{if(window.P12Metro&&window.P12Metro.live===live)return;clearInterval(iv);S.dead=true;document.removeEventListener('visibilitychange',leave);removeEventListener('blur',leave);unthread();hush();(tex||[]).forEach(t=>t.dispose());ctx.rumble=r0;ctx.play=p0},300);
  live.yoruState=S;
}
window.P12Yoru={attach};
})();
