/* Platform 12: Riders, the page that shows who else uses the site. An add-on for index.html: P12People.attach({...}) (see the end of this file).
   What a rider shares is one small record, riders/{uid} in Firestore: {name, seen: last time here (ms), at: 'city' | 'study' | 'ride', mood, since: 'YYYY-MM', days: login streak (streak.js), left out when 0}.
   It never holds progress, subjects, study hours or email. A hidden rider's record is blanked, and one who was never listed has none.
   A greeting is waves/{to}/from/{from}: {k: kind, t: ms}. Only the rider it was sent to can read it. There is no free text, so nothing needs moderating.
   The rules for both are in firestore.riders.rules. The rider's own choices are in their private meta/people document: {hide, mood, wseen, listed, ok}. */
(function(){
const BEAT=24e4,HERE=36e4,COOL=3e5,DAY=864e5;/* how often "still here" is saved, how long it counts, and the wait between greetings to one rider (COOL is in the rules too) */
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const MOODS={study:'Studying',test:'Test coming up',brk:'On a break',late:'Up late',chat:'Happy to chat on the train'};
const HI={wave:['👋','Wave','waved at you'],five:['🙌','High five','gave you a high five'],luck:['🍀','Good luck','wished you good luck'],rest:['🍵','Take a break','says take a break']};
const FR={none:'Add friend',sent:'Request sent',ask:'Accept friend',ok:'Message',blocked:'Unblock'};/* the friend button, by friends.js state() */
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];

/* ---- faces: drawn from the account id, so a rider looks the same to everybody ---- */
const TOPS=['#e2483d','#2f7fd6','#2f9d6a','#f0a429','#8a5bd6','#e0669b','#2aa5b5','#d8d9dc','#4a5568','#c2703d'],SKIN=['#c68a62','#a96f4b','#d9a17c','#8d5a3b','#edc3a0','#6f4630'],HAIR=['#17110f','#2b1c15','#4a2f20','#1d1a22','#6b4a33'],BACK=['#27405c','#4a3560','#1f4d47','#5a3a34','#3d4660','#54502c'];
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
/* Two riders may pick the same nickname. In a list where that happens, each of them gets a number made from their account id,
   so it is the same number on every screen and every visit. Returns the numbers by uid; riders with a name of their own have none. */
function twins(l){const by=new Map(),out=new Map();
  l.forEach(r=>{const k=String(r.name).normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();if(!by.has(k))by.set(k,new Set());by.get(k).add(r.uid)});
  by.forEach(ids=>{if(ids.size>1)ids.forEach(id=>out.set(id,'#'+(100+hash(id)%900)))});return out}
function face(id){const h=hash(id),at=(a,k)=>a[Math.floor(h/k)%a.length],top=at(TOPS,1),skin=at(SKIN,67),hair=at(HAIR,401),st=Math.floor(h/2011)%5,ph=Math.floor(h/10007)%3===0;
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${at(BACK,31)}"/>${st===1?`<rect x="15" y="16" width="34" height="36" rx="9" fill="${hair}"/>`:''}${st===2?`<circle cx="32" cy="10" r="7" fill="${hair}"/>`:''}${st===3?`<rect x="43" y="22" width="9" height="27" rx="4.5" fill="${hair}"/>`:''}
<path d="M11 64v-5a10 10 0 0 1 10-10h22a10 10 0 0 1 10 10v5z" fill="${top}"/><rect x="26" y="42" width="12" height="11" rx="4" fill="${skin}"/><rect x="18" y="16" width="28" height="30" rx="9" fill="${skin}"/>
<path d="M17 27v-5a10 10 0 0 1 10-10h10a10 10 0 0 1 10 10v5l-4-4H21z" fill="${hair}"/>${st===4?`<path d="M16 23v-3a10 10 0 0 1 10-10h12a10 10 0 0 1 10 10v3z" fill="${top}"/><rect x="14" y="21" width="36" height="4" rx="2" fill="${top}"/><rect x="14" y="21" width="36" height="4" rx="2" fill="#000" opacity=".25"/>`:''}
<ellipse cx="26" cy="32" rx="2.1" ry="2.8" fill="#1a1412"/><ellipse cx="38" cy="32" rx="2.1" ry="2.8" fill="#1a1412"/><path d="M27.5 38.5q4.5 3.6 9 0" fill="none" stroke="#1a1412" stroke-width="1.7" stroke-linecap="round"/>
${ph?'<path d="M16 31V25a16 16 0 0 1 32 0v6" fill="none" stroke="#24272d" stroke-width="2.6"/><rect x="12.5" y="27" width="7" height="12" rx="3" fill="#f0a429"/><rect x="44.5" y="27" width="7" height="12" rx="3" fill="#f0a429"/>':''}</svg>`}

const css=`
.pp-f{position:relative;flex:none;width:52px;height:52px}.pp-f svg{display:block;width:100%;height:100%;border-radius:50%}
.pp-f.on::after{content:"";position:absolute;right:0;bottom:0;width:13px;height:13px;border-radius:50%;background:#5fdc93;border:3px solid #101317}
#ppG .card{background:#101317}
.pp-me{display:flex;gap:16px;align-items:flex-start;padding:14px 16px;margin-bottom:16px;border-radius:8px;background:rgba(255,255,255,.05)}
.pp-me>div:last-child{min-width:0;flex:1}.pp-me b{font-size:16px;overflow-wrap:anywhere}.pp-me p{margin:2px 0 10px;font-size:13.5px;color:var(--mut)}
.pp-ch{display:flex;flex-wrap:wrap;gap:8px}
.pp-ch button{font:inherit;font-size:13.5px;color:var(--ink);background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:6px 14px;min-height:40px;cursor:pointer}
.pp-ch button:hover{border-color:rgba(255,255,255,.4)}.pp-ch button[aria-pressed=true]{background:var(--am);border-color:var(--am);color:#0b0d10;font-weight:600}
.pp-w{margin:0 0 16px}.pp-w h3,.pp-bar h3{margin:0;font-size:15px;font-weight:600}
.pp-w ul{list-style:none;margin:6px 0 0;padding:0}.pp-w li{display:flex;align-items:center;gap:12px;padding:8px 0;border-top:1px solid var(--ln);font-size:14.5px}
.pp-w li>span{flex:1;min-width:0;overflow-wrap:anywhere}.pp-w small{color:var(--mut);font-size:12.5px;margin-left:6px;white-space:nowrap}.pp-w .pp-f{width:36px;height:36px}.pp-w .tb{color:var(--ink)}
.pp-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}.pp-bar h3{margin-right:auto}
.pp-bar .seg2{margin:0}.pp-bar .dsearch{width:180px;min-height:44px}
.pp-l{list-style:none;margin:0 0 14px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,350px),1fr));gap:10px}
.pp-l>li{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:12px 14px;border:1px solid var(--ln);border-radius:8px;background:rgba(255,255,255,.025)}
.pp-l>li.on{border-color:rgba(95,220,147,.4)}
.pp-t b{display:block;font-size:15.5px;font-weight:600;overflow-wrap:anywhere}.pp-t span{display:block;font-size:13px;line-height:1.4;color:var(--mut)}.pp-t .m{color:#ffcf6e}.pp-l .on .pp-t .s{color:#7fe3a8}
.pp-b{display:grid;gap:6px}.pp-b .tb{color:var(--ink);min-height:44px;white-space:nowrap}
.pp-hi{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding-top:8px}.pp-hi .tb{color:var(--ink);min-height:44px}
.pp-l>.emp{display:block;grid-column:1/-1;color:var(--mut);font-size:14.5px;line-height:1.5}
.pp-n{display:inline-grid;place-items:center;min-width:19px;height:19px;margin-left:7px;padding:0 5px;border-radius:10px;background:var(--am);color:#0b0d10;font:700 11.5px/1 var(--F)}.pp-n[hidden]{display:none}
.pp-pill{position:absolute;right:max(48px,env(safe-area-inset-right,0px));top:calc(env(safe-area-inset-top,0px) + 32px);display:flex;align-items:center;gap:14px;padding:8px 18px 8px 10px;min-height:52px;font-size:13px;line-height:1.35;text-align:left;color:#d5d7da;cursor:pointer}
.pp-pill[hidden]{display:none}.pp-pill:hover{border-color:var(--am)}.pp-pill b{display:block;font-size:15px;font-weight:600;color:var(--ink)}
.pp-fs{display:flex}.pp-fs .pp-f{width:36px;height:36px;margin-left:-10px;border-radius:50%;box-shadow:0 0 0 2px #101317}.pp-fs .pp-f:first-child{margin-left:0}
@media(max-width:820px){.pp-pill{right:16px;top:calc(env(safe-area-inset-top,0px) + 16px)}}
@media(max-width:560px){#ppG{padding:10px}#ppG .card{padding:22px 16px 16px}.pp-bar .dsearch{width:100%}.pp-l>li{padding:12px 10px;gap:4px 12px}}
`;

/* o = {store, box: the window's body, btn: the top bar button, title: the title screen, me: ()=>{uid, name, since, boardHide, days}, learn(riders) and streak(uid) from streak.js, agreed: ()=>the rider was told about the list,
        at: ()=>'city' | 'study' | 'ride', open(), join(at), friend: {state(uid), add(uid, name), accept(uid), unblock(uid), open(uid)} from friends.js, toast(text, big, tag), sound()} */
function attach(o){
  const S0={hide:false,mood:'',wseen:0,listed:false,ok:false},esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let S=null,skew=0,sent='',sentAt=0,busy=false,off=false,offList=null,offWaves=null,rows=null,err='',isOpen=false,only=false,q='',menu=null,waves=[],told=0,pillAt=0,fresh=0;
  const names=new Map(),greeted=new Map(),cards=new Map(),now=()=>Date.now()+skew;
  if(!document.getElementById('ppCss')){const s=$('style');s.id='ppCss';s.textContent=css;document.head.appendChild(s)}
  /* a computer with a wrong clock would look away, or here forever: the site's own server says what time it is */
  fetch('config.js',{method:'HEAD',cache:'no-store'}).then(r=>{const d=Date.parse(r.headers.get('date')||'')-Date.now();if(Math.abs(d)>9e4)skew=d}).catch(()=>{});

  /* muted riders are the same list as in the trains' chat (train.js) */
  const mutes={all(){try{return JSON.parse(localStorage.getItem('p12chat:muted'))||{}}catch(e){return{}}},has:id=>!!mutes.all()[id],
    set(id,v){const k=window.P12Train&&window.P12Train.kit.mutes;if(k)return v?k.add(id):k.remove(id);const m=mutes.all();if(v)m[id]=1;else delete m[id];try{localStorage.setItem('p12chat:muted',JSON.stringify(m))}catch(e){}}};

  /* ---- my own record ---- */
  const keep=x=>{S={...S,...x};return o.store.set('meta','people',S)};
  const body=()=>{const m=o.me();return{name:m.name,at:o.at(),mood:MOODS[S.mood]?S.mood:'',since:m.since,...(m.days?{days:m.days}:{})}};
  function meta(m){const first=!S;S={...S0,hide:!!o.me().boardHide,...(m||{})};if(first){offWaves=o.store.watchWaves(onWaves,()=>{});beat();pill()}else if(isOpen)draw()}
  async function beat(){if(!S||busy||off||!o.me().name)return;const t=Date.now();
    if(S.hide){if(!S.listed)return;busy=true;try{await o.store.setRider({name:'',seen:now(),at:'city',mood:'',since:''});sent='';await keep({listed:false})}catch(e){}busy=false;return}
    if(!(S.ok||o.agreed())||(document.hidden&&o.at()==='city'))return;
    const b=body(),k=JSON.stringify(b);if(k===sent?t-sentAt<BEAT:t-sentAt<5e3)return;busy=true;const was=sent;sent=k;sentAt=t;
    try{await o.store.setRider({...b,seen:now()});if(!S.listed&&!S.hide)await keep({listed:true})}catch(e){sent=was;if(e&&e.code==='permission-denied'&&!was)off=true}busy=false;if(S.hide&&S.listed)beat()}
  setInterval(beat,3000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)beat()});

  /* ---- greetings ---- */
  function onWaves(l){waves=l.filter(w=>HI[w.k]&&typeof w.t==='number').sort((a,b)=>b.t-a.t);notice()}
  const mine=()=>waves.filter(w=>!mutes.has(w.uid)&&now()-w.t<7*DAY),unread=()=>mine().filter(w=>w.t>S.wseen);
  async function name(id){if(!names.has(id)){const r=await o.store.getRider(id).catch(()=>null);names.set(id,r&&r.name?String(r.name).slice(0,24):'')}return names.get(id)}
  async function notice(){const l=unread();for(const w of mine().slice(0,20))await name(w.uid);
    const n=unread().filter(w=>names.get(w.uid)).length,b=o.btn.querySelector('.pp-n');b.hidden=!n;b.textContent=n>9?'9+':n;b.setAttribute('aria-label',n+' new');
    if(isOpen){draw();return}pop(l)}
  /* a greeting that arrives during a train ride or another window waits until the rider is back */
  function pop(l){const nw=(l||unread()).filter(w=>w.t>told&&names.get(w.uid));if(!nw.length||!o.free())return;told=Math.max(...nw.map(w=>w.t));o.sound();
    if(nw.length===1)o.toast(names.get(nw[0].uid)+' '+HI[nw[0].k][2],true,HI[nw[0].k][0]);else o.toast(nw.length+' riders said hi to you',true,'👋')}
  setInterval(()=>{if(S&&!isOpen)pop();if(S&&Date.now()-pillAt>18e4)pill();if(isOpen&&Date.now()-fresh>3e4)draw()},4000);
  async function greet(id,k,el){menu=null;greeted.set(id,Date.now());draw();const nm=names.get(id)||'them';
    try{await o.store.sendWave(id,{k,t:now()});o.sound();o.toast(HI[k][1]+' sent to '+nm,false,HI[k][0])}
    catch(e){if(!(e&&e.code==='permission-denied'))greeted.delete(id);o.toast(e&&e.code==='permission-denied'?"That didn't go through. You can greet the same rider once every 5 minutes.":"Couldn't send that. Check your internet.");draw()}
    const c=cards.get(id);if(c&&isOpen){const b=c.li.querySelector('.pp-b button:not(:disabled)')||o.box.querySelector('.pp-bar button');if(b)b.focus({preventScroll:true})}}

  /* ---- the page ---- */
  const here=r=>now()-r.seen<HERE;
  const when=r=>{const d=(now()-r.seen)/DAY;if(here(r))return r.at==='study'?'On the study train now':r.at==='ride'?'On The Ride now':'Here now';return d<1/24?'Here a few minutes ago':d<1?'Here in the last day':d<7?'Here this week':d<31?'Here this month':'Away for a while'};
  const since=s=>/^\d{4}-(0[1-9]|1[0-2])$/.test(s||'')?'Riding since '+MON[+s.slice(5)-1]+' '+s.slice(0,4):'';
  const clean=l=>{o.learn(l);l.forEach(r=>{if(r.name)names.set(r.uid,String(r.name).slice(0,24));else names.set(r.uid,'')});return l.filter(r=>r.name&&typeof r.name==='string'&&typeof r.seen==='number')};
  const count=l=>{const n=l.length,h=l.filter(here).length;return[n+(n===1?' rider':' riders'),h+' here now']};
  /* I always count as here on my own screen, unless hidden */
  const withMe=l=>{const m=o.me(),x=l.filter(r=>r.uid!==m.uid);return S.hide?x:x.concat([{uid:m.uid,name:m.name,seen:now(),at:'city'}])};

  o.box.innerHTML=`<div class="pp-me"><div class="pp-f on" id="ppMe"></div><div><b id="ppMn"></b><p id="ppMs"></p><div class="pp-ch" role="group" aria-label="What you're up to">${Object.entries(MOODS).map(([k,v])=>`<button type="button" data-mood="${k}">${v}</button>`).join('')}</div></div></div>
<section class="pp-w" id="ppW" hidden><h3>They said hi to you</h3><ul></ul></section>
<div class="pp-bar"><h3 id="ppC" aria-live="polite"></h3><input class="dsearch" id="ppQ" placeholder="Search names" aria-label="Search names"><div class="seg2" role="group" aria-label="Show"><button type="button" data-only="">Everyone</button><button type="button" data-only="1">Here now</button></div></div>
<ul class="pp-l" id="ppL"></ul>
<p class="priv">Other riders can see your nickname, your login streak, whether you are here, what you picked above and the month you joined. They can't see your progress, subjects, study hours or email here.</p>
<label class="lbhide"><input type="checkbox" id="ppH">Hide me from this page</label>`;
  const by=id=>o.box.querySelector('#'+id);
  function draw(){if(!isOpen||!S)return;fresh=Date.now();const m=o.me();
    if(by('ppMe').dataset.id!==m.uid){by('ppMe').dataset.id=m.uid;by('ppMe').innerHTML=face(m.uid)}by('ppMe').classList.toggle('on',!S.hide);by('ppMn').innerHTML=esc(m.name)+' (you)'+window.P12Login.flame(m.days);
    by('ppMs').textContent=S.hide?'You are hidden. Nobody sees you here, and nobody can greet you.':'Pick what you are up to, and other riders will see it.';
    o.box.querySelectorAll('[data-mood]').forEach(b=>{b.setAttribute('aria-pressed',S.mood===b.dataset.mood);b.disabled=S.hide});by('ppH').checked=S.hide;
    o.box.querySelectorAll('[data-only]').forEach(b=>{b.classList.toggle('on',!!b.dataset.only===only);b.setAttribute('aria-pressed',!!b.dataset.only===only)});
    const ws=S.hide?[]:mine().filter(w=>names.get(w.uid)).slice(0,5),wk=ws.map(w=>w.uid+w.t+cool(w.uid)).join();by('ppW').hidden=!ws.length;
    if(by('ppW').dataset.k!==wk){by('ppW').dataset.k=wk;by('ppW').querySelector('ul').innerHTML=ws.map(w=>`<li><div class="pp-f">${face(w.uid)}</div><span>${HI[w.k][0]} <b>${esc(names.get(w.uid))}</b> ${HI[w.k][2]}<small>${ago(w.t)}</small></span><button type="button" class="tb" data-back="${esc(w.uid)}"${cool(w.uid)?' disabled':''}>${cool(w.uid)?'Sent':'Wave back'}</button><button type="button" class="tb" data-mute="${esc(w.uid)}" aria-label="Mute ${esc(names.get(w.uid))}">Mute</button></li>`).join('')}
    list()}
  const ago=t=>{const m=Math.floor((now()-t)/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.floor(m/60)+'h ago':Math.floor(m/1440)+'d ago'},cool=id=>Date.now()-(greeted.get(id)||0)<COOL;
  function list(){const L=by('ppL');
    if(err||!rows){cards.clear();L.innerHTML=`<li class="emp">${esc(err||'Looking for other riders…')}</li>`;by('ppC').textContent='';by('ppQ').hidden=true;return}
    const all=withMe(rows),tw=twins(all),me=o.me().uid,[a,b]=count(all);by('ppC').textContent=a+', '+b;const oth=all.filter(r=>r.uid!==me);by('ppQ').hidden=oth.length<9&&!q;
    const show=oth.filter(r=>(!only||here(r))&&(!q||r.name.toLowerCase().includes(q))).sort((x,y)=>here(y)-here(x)||(here(x)?x.name.localeCompare(y.name)||(x.uid<y.uid?-1:1):y.seen-x.seen)).slice(0,300);
    if(!show.length){cards.clear();L.innerHTML=`<li class="emp">${q?'No rider with that name.':only?'Nobody else is here right now.':'Nobody else yet. Riders appear here the next time they open Platform 12.'}</li>`;return}
    L.querySelectorAll('.emp').forEach(e=>e.remove());const keepIds=new Set(show.map(r=>r.uid));cards.forEach((c,id)=>{if(!keepIds.has(id)){c.li.remove();cards.delete(id)}});
    const had=document.activeElement;show.forEach((r,i)=>{let c=cards.get(r.uid);if(!c){const li=$('li','',`<div class="pp-f">${face(r.uid)}</div><div class="pp-t"></div><div class="pp-b"></div>`);c={li,k:''};cards.set(r.uid,c)}
      const on=here(r),mu=mutes.has(r.uid),cl=cool(r.uid),fr=o.friend?o.friend.state(r.uid):'',mo=menu===r.uid&&!mu&&!cl&&!S.hide,nm=esc(r.name.slice(0,24)+(tw.has(r.uid)?' '+tw.get(r.uid):'')),fl=window.P12Login.flame(o.streak(r.uid)),k=[nm,fl,when(r),r.mood,r.since,mu,cl,mo,S.hide,fr].join('|');
      if(c.k!==k){c.k=k;const f=c.li.contains(document.activeElement)&&document.activeElement.dataset.act,id=esc(r.uid);c.li.className=on?'on':'';c.li.firstChild.className='pp-f'+(on?' on':'');
        c.li.children[1].innerHTML=`<b>${nm}${fl}</b><span class="s">${when(r)}</span>${on&&MOODS[r.mood]?`<span class="m">${MOODS[r.mood]}</span>`:since(r.since)?`<span>${since(r.since)}</span>`:''}`;
        c.li.children[2].innerHTML=(on&&(r.at==='study'||r.at==='ride')?`<button type="button" class="tb" data-act="join" data-at="${r.at}" aria-label="Get on the ${r.at==='study'?'study train':'Ride'}">Get on too</button>`:'')+(FR[fr]?`<button type="button" class="tb" data-act="friend" data-id="${id}" aria-label="${FR[fr]}: ${nm}"${fr==='sent'?' disabled':''}>${FR[fr]}</button>`:'')+(fr==='blocked'?'':mu?`<button type="button" class="tb" data-act="unmute" data-id="${id}">Unmute</button>`:S.hide?'':`<button type="button" class="tb" data-act="hi" data-id="${id}" aria-expanded="${mo}" aria-label="${cl?'You greeted':'Say hi to'} ${nm}"${cl?' disabled':''}>${cl?'Sent':'Say hi'}</button>`);
        const old=c.li.querySelector('.pp-hi');if(old)old.remove();if(mo)c.li.appendChild($('div','pp-hi',Object.entries(HI).map(([k,v])=>`<button type="button" class="tb" data-act="send" data-id="${id}" data-k="${k}"><span aria-hidden="true">${v[0]}</span> ${v[1]}</button>`).join('')));
        if(f){const x=c.li.querySelector(`[data-act="${f}"]`);if(x)x.focus({preventScroll:true})}}
      if(L.children[i]!==c.li)L.insertBefore(c.li,L.children[i]||null)});
    if(had&&had.isConnected&&had!==document.activeElement&&o.box.contains(had))had.focus({preventScroll:true})}
  o.box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!S)return;const d=b.dataset;
    if(d.mood){keep({mood:S.mood===d.mood?'':d.mood}).catch(()=>o.toast("Couldn't save that. Check your internet."));draw();beat()}
    else if('only'in d){only=!!d.only;draw()}
    else if(d.back)greet(d.back,'wave');
    else if(d.mute){const nm=names.get(d.mute);mutes.set(d.mute,true);o.toast(nm+' is muted, here and in the train chat');notice();by('ppQ').parentElement.querySelector('button').focus({preventScroll:true})}
    else if(d.act==='hi'){menu=menu===d.id?null:d.id;draw();const x=o.box.querySelector('.pp-hi button');if(x)x.focus({preventScroll:true})}
    else if(d.act==='friend'){const f=o.friend,s=f.state(d.id);if(s==='none'){b.disabled=true;f.add(d.id,names.get(d.id)||'them')}else if(s==='ask')f.accept(d.id);else if(s==='ok')f.open(d.id);else if(s==='blocked')f.unblock(d.id)}
    else if(d.act==='unmute'){mutes.set(d.id,false);draw()}
    else if(d.act==='send')greet(d.id,d.k);
    else if(d.act==='join')o.join(d.at)});
  by('ppQ').addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();draw()});
  by('ppH').addEventListener('change',async e=>{const hide=e.target.checked;e.target.disabled=true;
    try{await keep({hide,ok:true});if(hide&&S.listed){await o.store.setRider({name:'',seen:now(),at:'city',mood:'',since:''});sent='';await keep({listed:false})}else{sent='';sentAt=0;off=false;await beat()}o.toast(hide?'You are hidden from Riders':'You are back on the Riders page')}
    catch(x){o.toast(hide?"Couldn't finish hiding you yet. It will try again while this page is open.":"Couldn't change that. Try again.")}e.target.disabled=false;draw();pill()});
  function open(){if(!S)return;isOpen=true;menu=null;q='';only=false;by('ppQ').value='';rows=null;err='';by('ppW').dataset.k='';if(!S.ok&&!S.hide)keep({ok:true}).catch(()=>{});draw();beat();
    if(offList)offList();offList=o.store.watchRiders(l=>{rows=clean(l);err='';draw();chip(rows)},e=>{offList=null;err=e&&e.code==='permission-denied'?"The Riders page isn't switched on yet.":"Couldn't load the riders. Check your internet and open this again.";draw()});
    saw()}
  /* the badge clears once the greetings have been on screen */
  function saw(){const l=waves;if(!l.length||l[0].t<=S.wseen)return;told=Math.max(told,l[0].t);keep({wseen:l[0].t}).catch(()=>{});o.btn.querySelector('.pp-n').hidden=true}
  function close(){if(!isOpen)return;saw();isOpen=false;if(offList){offList();offList=null}}

  /* ---- the button on the title screen ---- */
  const pl=$('button','pn pp-pill','<span class="pp-fs"></span><span><b></b><span></span></span>');pl.type='button';pl.hidden=true;pl.dataset.open='ppG';o.title.appendChild(pl);
  function chip(l){const x=withMe(l).sort((a,b)=>b.seen-a.seen),[a,b]=count(x);pl.hidden=!x.length;pl.querySelector('.pp-fs').innerHTML=x.slice(0,4).map(r=>`<span class="pp-f">${face(r.uid)}</span>`).join('');pl.querySelector('b').textContent=a;pl.lastChild.lastChild.textContent=b+'. See who'}
  function pill(){if(document.hidden||!o.onTitle())return;pillAt=Date.now();o.store.listRiders().then(l=>chip(clean(l))).catch(()=>{pl.hidden=true})}
  return{meta,open,close,mute:(id,v)=>{mutes.set(id,v);if(S)notice()},refresh(){if(isOpen&&S)draw()}}}
window.P12People={attach,face,twins};
})();
