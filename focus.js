/* Platform 12: the focus timer everybody on the study train shares. An add-on for train.js, which loads this file and calls P12Focus.attach(o).
   25 minutes of focus, then a 5 minute break in which the carriage lights warm up.

   The times come from the clock alone: a round starts at every full and half hour of world time, for every rider on every train. So nothing
   is sent, nothing is stored and no database rule is involved. now() is the database's clock when the rider is live, which also
   corrects a computer whose own clock is wrong.

   The timer never touches study hours by itself. A rider who presses "Take the break" starts the train's own personal break through
   o.rest(), and that one pauses their time. Everybody else keeps studying. When the next round starts, a rider who is still on a break is
   asked to come back, but their time only runs again when they press the button: someone who walked away must not collect hours.

   o = {T, X: real.js, scene, root, panel: where the row goes, signs: [[z, side]], now(), t0() -> boarded at, others: Map of riders with .t,
        play, touch, busy() -> a card, the chat or another note is up, rest(): starts a personal break (missing: breaks can't be taken), unrest(): ends it, resting(), pause() -> the break card, if it is up} */
(function(){
const FOCUS=25*6e4,CYCLE=30*6e4,FADE=4;/* FADE: seconds the lights take to change */
const ENOUGH=20*6e4;/* a round counts for a rider who studied at least this much of it */
/* where the round is at a moment: {brk, left: ms until it changes, part: 0 to 1, id: number of the round, next: when it changes} */
function phase(ms){const id=Math.floor(ms/CYCLE),r=ms-id*CYCLE,brk=r>=FOCUS,left=(brk?CYCLE:FOCUS)-r;return{id,brk,left,next:ms+left,part:brk?(r-FOCUS)/(CYCLE-FOCUS):r/FOCUS}}
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const at=ms=>new Date(ms).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const css=`
.fo{margin:12px 0 0;padding:10px 0 0;border-top:1px solid rgba(255,255,255,.14)}
.fo-t{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font:600 15px/1.2 var(--F)}
.fo-t span{font:500 20px/1.1 var(--N)}
.fo .st-m u{background:#8fd3ff}.fo.brk .st-m u{background:#ffb627}.fo.brk .fo-t{color:#ffcf6e}
.fo-s{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0 0;font-size:13px;line-height:1.35;color:#d5d7da}
.fo-s button{flex:none;margin:-8px -8px -8px 0;min-height:36px;padding:0 8px;border:0;background:none;color:#8fd3ff;font:600 13px/1 var(--F);cursor:pointer}
.fo-s button:hover{text-decoration:underline}
.st-card p.fo-in{margin:0 0 16px;padding:12px 14px;border-radius:8px;background:rgba(143,211,255,.14);border:1px solid rgba(143,211,255,.5);color:#fff}
.fo.off .fo-t span,.fo.off .st-m{display:none}
.fo-n{flex-wrap:wrap;gap:12px;padding:14px 18px;z-index:3}.fo-n>div{flex:1 1 100%}
@media(pointer:coarse){.fo-s button{min-height:44px}}
`;
const pref={get(){try{return localStorage.getItem('p12focus')!=='off'}catch(e){return true}},set(v){try{localStorage.setItem('p12focus',v?'on':'off')}catch(e){}}};

function attach(o){const{T,X,root}=o;
  if(!document.getElementById('foCss')){const s=$('style');s.id='foCss';s.textContent=css;document.head.appendChild(s)}
  let on=pref.get(),was=null,last=0,mine=0,rounds=0,queue=null,noteT=0,dead=false;/* mine: ms studied in this round, rounds: finished on this ride */

  /* ---- the row in the rider's own panel ---- */
  const row=$('div','fo','<div class="fo-t"><b></b><span></span></div><i class="st-m"><u></u></i><div class="fo-s"><em style="font-style:normal"></em><button type="button"></button></div>');
  const nm=row.querySelector('b'),tm=row.querySelector('.fo-t span'),bar=row.querySelector('u'),sub=row.querySelector('em'),btn=row.querySelector('button');
  const put=(e,t)=>{if(e.textContent!==t)e.textContent=t};
  btn.onclick=()=>{on=!on;pref.set(on);if(!on)hush();tick();root.focus({preventScroll:true})};
  o.panel.insertBefore(row,o.panel.querySelector('ul'));

  /* ---- notes: the same look as the train's own reminder, one at a time ---- */
  const tip=$('div','st-tip fo-n','<div role="status"></div>');root.appendChild(tip);
  function hush(){clearTimeout(noteT);queue=null;if(tip.contains(document.activeElement))root.focus({preventScroll:true});tip.classList.remove('on')}
  function note(h,p,btns,stay,until){queue={h,p,btns,stay,until};show()}
  /* a note waits until the rider can see it, and is dropped when it is too late for it */
  function show(){const q=queue;if(!q)return;if(o.now()>q.until){queue=null;return}if(document.hidden||o.busy())return;queue=null;
    const c=o.pause&&o.pause();if(c){const e=c.querySelector('.fo-in')||c.insertBefore($('p','fo-in'),c.firstChild);e.setAttribute('role','status');e.textContent=q.h+'. '+q.p;return}/* the rider's own break card is up, and has the buttons already */
    tip.firstChild.innerHTML='<b>'+q.h+'</b><p>'+q.p+'</p>';tip.querySelectorAll('button').forEach(b=>b.remove());
    q.btns.forEach(([t,f,go])=>{const b=$('button','st-b'+(go?' go':''),t);b.type='button';b.onclick=()=>{hush();if(f)f()};tip.appendChild(b)});
    tip.classList.add('on');clearTimeout(noteT);noteT=setTimeout(hush,Math.min(q.stay,Math.max(1000,q.until-o.now())))}

  /* ---- the clock over every doorway ---- one picture for all of them */
  const cv=document.createElement('canvas');cv.width=384;cv.height=96;const x=cv.getContext('2d'),map=new T.CanvasTexture(cv);map.encoding=T.sRGBEncoding;map.anisotropy=8;
  const mat=new T.MeshBasicMaterial({map}),geo=new T.PlaneGeometry(.84,.21),signs=o.signs.map(([z,side])=>{const m=new T.Mesh(geo,mat);m.position.set(0,2.725,z);m.rotation.y=side>0?Math.PI:0;o.scene.add(m);return m});
  let drawn='';
  function sign(f){const t=(f.brk?'Break':'Focus')+'|'+mmss(f.left);if(t===drawn||document.hidden)return;drawn=t;const[a,b]=t.split('|'),c=f.brk?'#ffb627':'#8fd3ff';
    x.fillStyle='#101419';x.fillRect(0,0,384,96);x.fillStyle=c;x.fillRect(0,88,384*(1-f.part),8);x.textBaseline='middle';x.font='600 40px "IBM Plex Sans",sans-serif';x.textAlign='left';x.fillText(a,20,44);x.fillStyle='#fff';x.font='600 58px "IBM Plex Sans",sans-serif';x.textAlign='right';x.fillText(b,366,46);map.needsUpdate=true}

  /* ---- the lights ---- */
  const u=X.u,base=u.uLight.value.clone(),lamp0=u.uLamp.value,warm=base.clone();warm.x*=1.40;warm.y*=1.0;warm.z*=.52;let k=0;
  function frame(dt){const to=on&&was&&was.brk?1:0;if(k===to)return;k=to>k?Math.min(to,k+dt/FADE):Math.max(to,k-dt/FADE);const e=k*k*(3-2*k);
    u.uLight.value.copy(base).lerp(warm,e);u.uGain.value.copy(u.uLight.value);u.uLamp.value=lamp0*(1+.12*e)}

  /* ---- once a second ---- */
  const bell=up=>(up?[[659,0],[784,.28],[988,.56]]:[[988,0],[784,.28],[659,.56]]).forEach(([f,d])=>o.play(f,d,1.1,.05,'triangle'));
  const together=n=>n?` with ${n} other rider${n>1?'s':''}`:'';
  function change(f,late){
    if(f.brk){const full=mine>=ENOUGH;if(full)rounds++;if(!late)bell(false);
      const n=full?[...o.others.values()].filter(q=>q.t&&o.now()-q.t>=ENOUGH).length:0,free=o.rest&&!o.resting();
      const p=(full?`You finished a focus round${together(n)}. `:'')+`Stretch, drink some water, or say hello in the chat until ${at(f.next)}.`+(free?` Taking the break${o.touch?'':' (B)'} pauses your study time.`:'');
      note('Break time',p,free?[['Take the break',o.rest,1],['Keep studying']]:[['OK']],45000,f.next-15000)}
    else{mine=0;if(!late)bell(true);const back=o.resting&&o.resting();
      if(back)note('Focus time',`A new round has started. Your study time is still paused. Ready to go on${o.touch?'':' (B)'}?`,[['Back to studying',o.unrest,1],['Not yet']],12e4,f.next-6e4);
      else note('Focus time',`A new round starts now, for everyone on board. The next break is at ${at(f.next)}.`,[['OK']],9000,f.next-FOCUS+6e4)}}
  function tick(){if(dead)return;const n=o.now(),f=phase(n),rest=!!(o.resting&&o.resting());
    if(!o.t0())return;
    if(was&&!was.brk&&!rest&&last)mine+=Math.min(Math.max(0,n-last),9e4);/* a hidden page may only get one tick a minute. More than that was sleep */
    last=n;
    row.classList.toggle('off',!on);row.classList.toggle('brk',on&&f.brk);put(btn,on?'Turn off':'Turn on');btn.setAttribute('aria-label',on?'Turn the focus timer off':'Turn the focus timer on');
    if(on){put(nm,f.brk?'Break':'Focus');put(tm,mmss(f.left));bar.style.transform='scaleX('+f.part.toFixed(3)+')';put(sub,f.brk?'Focus at '+at(f.next):rounds?rounds+(rounds>1?' rounds':' round')+' finished':'Break at '+at(f.next))}
    else{put(nm,'Focus timer');put(sub,'Off for you')}
    signs.forEach(m=>{m.visible=on});if(on)sign(f);
    const old=was;was=f;
    if(old&&(old.id!==f.id||old.brk!==f.brk)){const start=f.next-(f.brk?CYCLE-FOCUS:FOCUS);
      if(on)change(f,n-start>3e4);else if(!f.brk)mine=0}
    show()}
  function stop(){if(dead)return;dead=true;hush();tip.remove();row.remove();signs.forEach(m=>o.scene.remove(m));geo.dispose();mat.dispose();map.dispose()}
  tick();
  return{tick,frame,stop,phase:()=>phase(o.now()),
    /* true while the train's own reminder should wait: a note is up, or everybody is on a break */
    quiet:()=>on&&(tip.classList.contains('on')||!!queue||phase(o.now()).brk),
    get up(){return tip.classList.contains('on')},hush,get state(){return{on,rounds,mine,k}},set mine(v){mine=v}}}
window.P12Focus={attach,phase,FOCUS,CYCLE};
})();
