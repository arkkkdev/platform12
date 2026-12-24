/* Platform 12: daily and weekly missions. An add-on for index.html: P12Missions.attach({...}) (see below).
   Three missions a day and three a week, the same for every rider: study, syllabus and fun. Which ones is worked out from the date.
   A rider who can't do one (Scary surprises off, no study slots, syllabus finished) gets the next in its list that they can do.

   Study and syllabus missions are worked out from what the site already saves (days/{date} and chapters), so they can't drift from it.
   Only the fun ones are counted, through did(). The rider's own meta/missions document holds:
   {from: first day with missions, d: {k: day, c: {kind: count}, l: {kind: last thing counted}}, w: the same for the week, got: {id: 1 finished, 2 its tickets are saved too}}
   An id is d:{date}:{0..2} or w:{Monday}:{0..2}, and d:{date}:all for the bonus. It belongs to the place in the list and not to the mission,
   so a place pays once even if its mission changes. The tickets go through earnTickets(amount, reason, key) in index.html with that id, which never pays a key twice. */
(function(){
/* [kind, how many, tickets]. Changing a list changes everybody's missions at once, so do it only for good reasons. */
const DAY=[[['study',30,15],['study',45,20],['study',30,15],['study',60,30],['study',45,20]],
  [['topics',3,15],['slots',2,15],['topics',5,25],['slots',3,20]],
  [['talk',3,15],['hunt',1,30],['event',1,15],['talk',5,25]]];
const WEEK=[[['study',240,100],['study',300,120],['study',360,150]],
  [['topics',15,100],['days',4,120],['slots',10,100],['topics',20,130],['days',5,150]],
  [['hunt',2,130],['talk',12,100],['zero',1,130],['event',4,100]]];
const ELSE={d:['study',75,35],w:['study',420,150]},BONUS=20,ALL="All of today's missions";
/* kinds worked out from saved data. They also finish late, when a ride is saved after midnight */
const SAVED=['study','topics','slots','days'];
const s_=(n,w)=>n+' '+w+(n===1?'':'s');
const hrs=m=>m%60?m+' minutes':s_(m/60,'hour');
const SAY={study:n=>`Study for ${hrs(n)} on the study train`,topics:n=>`Tick off ${s_(n,'topic')}`,slots:n=>`Mark ${s_(n,'study slot')} as Done`,days:n=>`Study 30 minutes on ${n} different days`,
  talk:n=>`Finish talking to ${s_(n,'passenger')} on The Ride`,hunt:n=>n===1?'Survive a Ghost Hour on The Ride':`Survive ${n} Ghost Hours on The Ride`,event:n=>n===1?'Watch a city event':`Watch ${n} different city events`,zero:()=>'Make it back from the Abandoned Station'};
const GO={study:['study','Board'],days:['study','Board'],topics:['map','Map'],talk:['ride','Ride'],hunt:['ride','Ride'],zero:['ride','Ride'],event:['events','Events']};
const ICO={study:'<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>',topics:'<path d="M4 7l2 2 3-4M4 16l2 2 3-4M13 7h7M13 17h7"/>',slots:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  talk:'<path d="M4 5h16v11H11l-4 4v-4H4z"/>',hunt:'<path d="M9 4h6M12 4v2M7 9h10M7 19h10M8 9c-2 3-2 7 0 10M16 9c2 3 2 7 0 10M9 6h6l1 3H8z"/><circle cx="12" cy="14" r="1.500"/>',event:'<path d="M12 3v5M12 16v5M3 12h5M16 12h5M5.600 5.600l3.500 3.500M14.900 14.900l3.500 3.500M18.400 5.600l-3.500 3.500M9.100 14.900l-3.500 3.500"/>',zero:'<path d="M5 21V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v15M3 21h18M12 3v18"/>'};
ICO.days=ICO.slots;
const css=`
#msG .card{background:#101317}#hudT .hrow:first-child{border-top:0;padding-bottom:10px}#hudT .hrow:first-child+.slots{border-top:1px solid var(--ln)}
.ms{margin-top:18px}.ms h3{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0 0 6px;font-size:16px;font-weight:600}.ms h3 small{font-size:13px;font-weight:400;color:var(--mut)}
.ms ul{list-style:none;margin:0;padding:0}
.ms li{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:12px 0;border-top:1px solid var(--ln)}
.ms .i{display:grid;place-items:center;width:40px;height:40px;border-radius:8px;background:rgba(255,255,255,.07);color:var(--mut)}.ms .i svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ms b{display:block;font-size:15px;font-weight:600;line-height:1.35}
.ms .p{display:flex;align-items:center;gap:10px;margin-top:6px;font-size:13px;color:var(--mut);font-variant-numeric:tabular-nums}
.ms .p i{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}.ms .p u{display:block;height:100%;background:#8fd3ff}.ms .p span{white-space:nowrap}
.ms .e{display:grid;gap:4px;justify-items:end;min-width:72px}.ms .e em{font-style:normal;font-size:13px;color:var(--am);white-space:nowrap}.ms .e .tb{min-height:44px;min-width:72px;color:var(--ink)}
.ms .on .i{background:var(--am);color:#0b0d10}.ms .on b{color:var(--mut)}.ms .on .e{font-size:14px;font-weight:600}
.ms .bn{margin:0;padding:12px 0 0;border-top:1px solid var(--ln);font-size:14px;color:var(--mut)}
#msG .priv{margin-top:18px}
`;
const isDay=s=>/^\d{4}-\d\d-\d\d$/.test(s||'');
const mod=(a,n)=>((a%n)+n)%n;

/* o = {store, today(), dayNum(day), week(offset): the seven days of a week, mins(day), topics(day): ticked off that day, slots(day): [marked Done, all], left(): topics not ticked off yet,
   scary(), events(): city events can be watched, streakMin, uid(), free(): nothing covers the page, moved(): something to redraw,
   tickets(): earnTickets, or null while there are no tickets, done(text): celebrate one, hm(minutes)} */
function attach(o){
  let S={from:'',d:{k:'',c:{},l:{}},w:{k:'',c:{},l:{}},got:{}},ready=false,dirty=false,saving=false,again=0,html='',row='',box=null;
  const tell=[];
  if(!document.getElementById('msCss')){const s=document.createElement('style');s.id='msCss';s.textContent=css;document.head.appendChild(s)}
  const monday=()=>o.week(0)[0];

  /* ---- what is saved ---- */
  const nums=c=>Object.fromEntries(Object.entries(c||{}).filter(([,n])=>Number.isInteger(n)&&n>0));
  const part=p=>({k:p&&isDay(p.k)?p.k:'',c:nums(p&&p.c),l:{...(p&&p.l)}});
  /* two copies of one document, from two tabs or devices: nothing either of them counted is lost */
  const most=(a,b)=>{const c={...a};for(const k in b)c[k]=Math.max(c[k]||0,b[k]);return c};
  const join=(a,b)=>a.k!==b.k?a.k>b.k?a:b:{k:a.k,c:most(a.c,b.c),l:{...b.l,...a.l}};
  function take(m){m=m||{};S={from:[S.from,isDay(m.from)?m.from:''].filter(Boolean).sort()[0]||'',d:join(S.d,part(m.d)),w:join(S.w,part(m.w)),got:most(S.got,nums(m.got))}}
  function meta(m){take(m);ready=true;check()}
  /* starts from the server's copy, so a tab that slept for days can't undo what another device saved */
  async function save(){if(saving||!dirty||Date.now()<again)return;saving=true;dirty=false;
    try{const r=await o.store.getMeta('missions');if(!r.fresh)throw new Error('offline');take(r.data);await o.store.set('meta','missions',S)}
    catch(e){dirty=true;again=Date.now()+3e4}saving=false}

  /* ---- the missions of a day (off 0 today, -1 yesterday) or a week ---- */
  const span=(t,off)=>{if(t==='w'){const l=o.week(off);return{t,k:l[0],l,n:Math.floor((o.dayNum(l[0])+3)/7),now:!off}}
    const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+off);const k=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');return{t,k,l:[k],n:o.dayNum(k),now:!off}};
  const sum=(l,f)=>l.reduce((a,d)=>a+f(d),0);
  function value(p,kind){switch(kind){case'study':return sum(p.l,o.mins);case'topics':return sum(p.l,o.topics);case'slots':return sum(p.l,d=>o.slots(d)[0]);case'days':return p.l.filter(d=>o.mins(d)>=o.streakMin).length}
    const c=S[p.t];return p.now&&c.k===p.k?c.c[kind]||0:0}
  function can(p,[kind,n]){switch(kind){case'topics':return o.left()+value(p,'topics')>=n;case'slots':return o.slots(p.l[0])[1]*(p.t==='w'?5:1)>=n||value(p,'slots')>=n;case'hunt':case'zero':return o.scary();case'event':return o.events()}return true}
  function list(p){return(p.t==='w'?WEEK:DAY).map((pool,i)=>{let m=null;for(let j=0;j<pool.length&&!m;j++){const x=pool[mod(p.n+j,pool.length)];if(can(p,x))m=x}
      const[kind,n,pay]=m||ELSE[p.t],id=p.t+':'+p.k+':'+i,on=!!S.got[id],v=on?n:Math.min(n,value(p,kind));return{id,kind,n,pay,v,on,text:SAY[kind](n)}})}

  /* ---- counting and finishing ---- */
  /* one more of a fun one. key: the same thing twice in a row counts once */
  function did(kind,key){[['d',o.today()],['w',monday()]].forEach(([t,k])=>{if(S[t].k!==k)S[t]={k,c:{},l:{}};const p=S[t];if(key!=null&&p.l[kind]===key)return;if(key!=null)p.l[kind]=key;p.c[kind]=(p.c[kind]||0)+1;dirty=true});check()}
  const count=()=>Object.keys(S.got).filter(k=>!k.endsWith(':all')).length;
  const full=()=>Object.keys(S.got).some(k=>k.startsWith('d:')&&k.endsWith(':all'));
  const week=()=>Object.keys(S.got).some(k=>/^w:.*:0$/.test(k)&&S.got[k.slice(0,-1)+1]&&S.got[k.slice(0,-1)+2]);
  function check(){if(!ready)return;if(!S.from){S.from=o.today();dirty=true}
    /* yesterday and last week too: the end of a ride may be saved after they are over */
    [span('d',-1),span('d',0),span('w',-1),span('w',0)].forEach(p=>{if(p.l[p.l.length-1]<S.from)return;
      list(p).forEach(m=>{if(!m.on&&m.v>=m.n&&(p.now||SAVED.includes(m.kind))){S.got[m.id]=1;dirty=true;tell.push(m.text)}});
      const all=p.t+':'+p.k+':all';if(p.t==='d'&&!S.got[all]&&[0,1,2].every(i=>S.got[p.t+':'+p.k+':'+i])){S.got[all]=1;dirty=true;tell.push(ALL)}});
    save();draw()}
  /* finished, but its tickets are not saved yet: just now, or before the page closed or lost its connection */
  function owed(){for(let i=0;i<12;i++){const p=i<8?span('d',-i):span('w',8-i),m=list(p).find(m=>S.got[m.id]===1),all=p.t+':'+p.k+':all';if(m)return m;if(S.got[all]===1)return{id:all,pay:BONUS,text:ALL}}return null}
  /* one at a time, and only where the rider can see it: a train covers the page */
  let paying=false,wait=0;
  async function pay(){if(!ready||document.hidden||paying||!o.free())return;const f=o.tickets(),t=tell.shift();if(!f){if(t)o.done(t);return}
    tell.length=0;if(Date.now()<wait)return;const m=owed();if(!m)return;paying=true;
    try{if(await f(m.pay,m.text,m.id)!==true)throw new Error('not saved');S.got[m.id]=2;dirty=true;save()}catch(e){wait=Date.now()+3e4}paying=false}
  setInterval(()=>{check();pay()},2500);

  /* ---- the window, and the line in the day panel ---- */
  const hm=o.hm,show=(k,n)=>k==='study'?hm(n):String(n);
  function left(t){const n=new Date(),e=new Date(n.getFullYear(),n.getMonth(),n.getDate()+(t==='d'?1:o.dayNum(monday())+7-o.dayNum(o.today()))),m=Math.max(1,Math.ceil((e-n)/6e4));return m>1440?s_(Math.ceil(m/1440),'day'):m>60?s_(Math.ceil(m/60),'hour'):s_(m,'minute')}
  function sect(t){const p=span(t,0),l=list(p),T=o.tickets();
    return `<section class="ms"><h3>${t==='d'?'Today':'This week'}<small>New ones in ${left(t)}</small></h3><ul>${l.map(m=>{const g=GO[m.kind];return `<li class="${m.on?'on':''}"><span class="i"><svg viewBox="0 0 24 24" aria-hidden="true">${m.on?'<path d="M5 12.500l4.500 4.500L19 7.500"/>':ICO[m.kind]}</svg></span><div><b>${m.text}</b>${m.on?'':`<div class="p"><i><u style="width:${m.v/m.n*100}%"></u></i><span>${show(m.kind,m.v)} of ${show(m.kind,m.n)}</span></div>`}</div><div class="e">${T?`<em>+${m.pay} tickets</em>`:''}${m.on?'<span>Done</span>':g?`<button class="tb" data-ms="${g[0]}" aria-label="${g[1]}: ${m.text}">${g[1]}</button>`:''}</div></li>`}).join('')}</ul>${t==='d'?`<p class="bn">${l.every(m=>m.on)?'All three done. Come back tomorrow for new ones.':T?`Finish all three for ${BONUS} tickets more.`:'Finish all three in one day for the Full Service badge.'}</p>`:''}</section>`}
  function draw(){const r=line();if(r!==row){row=r;o.moved()}if(!box||!box.offsetParent)return;const h=sect('d')+sect('w');if(h===html&&box.firstChild)return;html=h;
    const had=box.contains(document.activeElement)&&document.activeElement.getAttribute('aria-label');box.innerHTML=h;if(had){const b=[...box.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')===had)||box.closest('[role=dialog]').querySelector('[data-shut]');b.focus({preventScroll:true})}}
  function open(b){box=b;html='';draw()}
  /* for the day panel: today's missions in a few words */
  function line(){if(!ready)return'';const l=list(span('d',0)),n=l.filter(m=>m.on).length,x=n<3;return `<div class="hrow skrow">Missions<b>${n} of 3 today${x?'':' ✓'}</b><span class="kp"></span><button class="tb" data-open="msG">See missions</button></div>`}
  return{meta,did,line,open,count,full,week,today:()=>list(span('d',0)),thisWeek:()=>list(span('w',0))}}
window.P12Missions={attach};
})();
