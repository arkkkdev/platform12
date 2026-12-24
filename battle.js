/* Platform 12: quiz battles, live against a friend, everyone on the same train, or anybody with the code. An add-on for index.html: P12Battle.attach({...}).

   The questions are files here (quiz/science.js, quiz/more.js, quiz/cbse.js), so a battle only shares which ones were picked. Everything else is in the
   Realtime Database (rules: database.rules.json):
     battle/{code}/h = {by, n: who made it, s: subject or "mix", q: "physics.3,physics.17,…", k: 5 or 10, t: made at, g: started at, r: code of the rematch}
     battle/{code}/p/{uid} = {n: name, a: avatar, j: joined at, x: left at}
     battle/{code}/a/{uid}/{question number} = {c: choice, 0 is always the right one, t: answered at}. Written once, stamped by the database
     battleat/{train} = {id, by, n, s, k, t}: the newest battle somebody opened for their train, which the others on it are asked to join
   Nobody runs the battle. Every page works out the same question, clock and score from those times (timeline), so it carries on whoever leaves.
   A battle can be read only by someone who has its code: never allow reading "battle" or "battleat" as a whole, since a private carriage's name is its invite code.
   A friend is asked with an ordinary private message (ask), which friends.js recognises. It needs no rule of its own. */
(function(){
const LEAD=4000,TIME=20000,SHOW=4500,LATE=800,MOST=16;/* ms before the first question, per question, to show the answer, of grace for a slow connection. MOST players */
const ALPHA='23456789BCDFGHJKLMNPQRSTVWXYZ',CODE=/^[2-9B-DF-HJ-NP-TV-Z]{5}$/;/* no vowels, so a code never spells anything */
const ASK=/^Quiz battle: ([^|]{2,60}), (5|10) questions\. My code is ([2-9B-DF-HJ-NP-TV-Z]{5})$/;
const FILES=['quiz/science.js?v=1','quiz/more.js?v=1','quiz/cbse.js?v=1'],FRESH=6e4,OLD=31*6e4;
/* CBSE subjects that ask from an ISC list: all of it, or [list, the ones that are in the CBSE syllabus]. A list of their own in quiz/cbse.js comes on top */
const CBSE={cbphysics:['physics'],cbchemistry:['chemistry'],cbmaths:['maths'],cbbiology:['biology'],cbbiotech:['biotech'],cbai:['ai'],cbpe:['pe'],cblegal:['legal'],cbmassmedia:['massmedia'],
  cbaccounts:['accounts',n=>n<23],cbaccountsca:['accounts',n=>n<23],cbapplmaths:['applmaths',n=>n<16||n>18],cbeconomics:['economics',n=>n>11],cbgeography:['geography',n=>n>14],cbpsychology:['psychology',n=>n<10||n>11],cbsociology:['sociology',n=>[0,1,2,3,4,8,12,13,14,16].includes(n)]};
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=`
.qb{z-index:17}.qb[hidden]{display:none}
.qb .card{background:#101317;width:min(860px,100%)}
.qb h3{margin:20px 0 10px;font-size:15px;font-weight:600}
.qb-b{display:contents}
.qb-s:empty{display:none}
.qb .tb{color:var(--ink);min-height:44px}.qb .hf .tb{font-size:16px;min-height:48px;padding:0 18px}.qb .hb>h3:first-child{margin-top:6px}
.qb-c{display:flex;flex-wrap:wrap;gap:8px}
.qb-c button{font:inherit;font-size:14px;min-height:44px;padding:0 14px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:none;color:var(--ink);cursor:pointer}
.qb-c button:hover{border-color:rgba(255,255,255,.45)}
.qb-c button[aria-pressed=true]{background:rgba(255,182,39,.16);border-color:var(--am)}
.qb-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 28px}
.qb ul,.qb ol{list-style:none;margin:0;padding:0}
.qb-l li{display:flex;align-items:center;gap:12px;padding:8px 0;border-top:1px solid var(--ln)}.qb-l li:first-child{border-top:0}
.qb-l .pp-f{width:40px;height:40px}.qb-l span{flex:1;min-width:0;font-size:15px;overflow-wrap:anywhere}.qb-l small{display:block;font-size:13px;color:var(--mut)}.qb-l small.on{color:#7fe3a8}
.qb-l.sc{max-height:262px;overflow:auto}
.qb-f{display:flex;gap:8px;margin-top:8px}
.qb-f input{flex:1;min-width:0;font:600 18px/1 var(--N);letter-spacing:.14em;text-transform:uppercase;padding:0 12px;min-height:44px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:var(--ink)}
.qb-f input::placeholder{letter-spacing:0;font:400 15px/1 var(--F);text-transform:none}
.qb-n{margin:10px 0 0;font-size:14px;line-height:1.5;color:var(--mut)}
.qb-s{flex:none;margin:0;padding:0 28px 16px;font-size:14px;color:#ffcf6e}
.qb-w{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.qb-code{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 16px;margin:18px 0 4px}.qb-code b{font:600 40px/1.1 var(--N);letter-spacing:.12em;color:var(--am)}.qb-code span{font-size:14px;color:var(--mut)}
.qb .hb.play{padding-top:24px}.qb-t{display:flex;align-items:center;gap:14px;padding-right:44px;min-height:26px;font-size:14px;color:var(--mut)}.qb-t b{font:600 20px/1 var(--N);color:var(--ink);min-width:2ch;text-align:right;margin-left:auto}
.qb-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden;margin:12px 0 22px}.qb-bar u{display:block;height:100%;background:var(--am);transform-origin:0 50%}.qb-bar.low u{background:#ff6b57}
.qb-q{margin:0 0 20px;font-size:clamp(20px,2.6vw,26px);font-weight:600;line-height:1.35;min-height:2.7em;text-wrap:balance;overflow-wrap:anywhere}
.qb-a{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.qb-a button{display:flex;align-items:center;gap:12px;text-align:left;font:500 16px/1.35 var(--F);min-height:64px;padding:10px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.04);color:var(--ink);cursor:pointer;overflow-wrap:anywhere}
.qb-a button:not(:disabled):hover{border-color:var(--am);background:rgba(255,182,39,.1)}
.qb-a i{flex:none;width:28px;height:28px;border-radius:7px;display:grid;place-items:center;font:600 14px/1 var(--N);background:rgba(255,255,255,.12)}
.qb-a span{flex:1;min-width:0}.qb-a em{font-style:normal;font-size:13px;font-weight:600;white-space:nowrap}
.qb-a button:disabled{cursor:default;opacity:.55}.qb-a .mine{border-color:var(--am);background:rgba(255,182,39,.16);opacity:1!important}
.qb-a .yes{border-color:#5fdc93;background:rgba(95,220,147,.16);opacity:1!important}.qb-a .no{border-color:#ff6b57;background:rgba(255,107,87,.14);opacity:1!important}
.qb-m{min-height:24px;margin:14px 0 0;font-size:15px;font-weight:600}
.qb-p{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px!important;padding-top:14px!important;border-top:1px solid var(--ln)}
.qb-p li{display:flex;align-items:center;gap:8px;padding:5px 12px 5px 5px;border-radius:24px;background:rgba(255,255,255,.07);font-size:14px;max-width:230px}
.qb-p li.me{box-shadow:inset 0 0 0 1px var(--am)}.qb-p li.off{opacity:.5}
.qb-p .pp-f{width:30px;height:30px}.qb-p b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qb-p u{text-decoration:none;font:500 14px/1 var(--N);color:#ffcf6e}.qb-p em{font-style:normal;color:#7fe3a8}
.qb-go{display:grid;place-items:center;min-height:280px;text-align:center}.qb-go b{font:600 96px/1 var(--N);color:var(--am)}.qb-go p{margin:14px 0 0;font-size:16px;color:var(--mut)}
.qb-r li{display:grid;grid-template-columns:34px 44px minmax(0,1fr) auto;align-items:center;gap:10px;padding:9px 12px;border-radius:10px}
.qb-r li.me{background:rgba(255,182,39,.13)}.qb-r .n{font:600 18px/1 var(--N);color:var(--mut);text-align:center}.qb-r li:first-child .n{color:var(--am)}
.qb-r .pp-f{width:42px;height:42px}.qb-r span b{display:block;font-weight:600;font-size:16px;overflow-wrap:anywhere}.qb-r small{font-size:13px;color:var(--mut)}.qb-r u{text-decoration:none;font:600 20px/1 var(--N)}
.qb-v{margin-top:20px;border-top:1px solid var(--ln)}.qb-v summary::after{content:'';width:8px;height:8px;margin:-4px 4px 0 auto;border:solid var(--mut);border-width:0 2px 2px 0;transform:rotate(45deg)}.qb-v[open] summary::after{margin-top:4px;transform:rotate(225deg)}.qb-v summary{min-height:48px;display:flex;align-items:center;cursor:pointer;font-weight:600;font-size:15px}
.qb-v li{padding:12px 0;border-top:1px solid var(--ln);font-size:14px;line-height:1.5}.qb-v li b{display:block;font-weight:600}.qb-v .r{color:#7fe3a8}.qb-v .w{color:#ff9a8b}
.qb-v .tb{min-height:36px;padding:0 10px;margin-top:6px;font-size:13px}
.qb-x[hidden]{display:none}.qb-x{display:flex;flex-wrap:wrap;align-items:center;gap:10px;flex:none;margin:16px 68px 0 28px;padding:12px 14px;border-radius:8px;background:rgba(255,255,255,.07);font-size:15px}.qb-x span{flex:1;min-width:180px}
.qb-al{flex:none;margin:16px 68px 0 28px;padding:10px 14px;border-radius:8px;background:#5b1c14;font-size:14px;line-height:1.45}
.qb-i{position:fixed;left:50%;top:calc(var(--top,80px) + 10px);transform:translateX(-50%);z-index:16;width:min(420px,calc(100vw - 32px));box-sizing:border-box;padding:16px 18px;border-radius:10px;background:#12151a;border:1px solid rgba(255,182,39,.6);box-shadow:0 12px 40px rgba(0,0,0,.5);color:var(--ink)}
.qb-i[hidden]{display:none}.qb-i.tr1{top:calc(16px + env(safe-area-inset-top,0px))}
.qb-i b{display:block;font-size:16px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}.qb-i p{margin:4px 0 12px;font-size:14px;color:#d5d7da}
.qb-i div{display:flex;flex-wrap:wrap;gap:8px}.qb-i .tb{color:var(--ink);min-height:44px}.qb-i .tb.go{background:var(--am);border-color:var(--am);color:#0b0d10;font-weight:600}.qb-i kbd{font:600 13px/1 var(--F);margin-left:6px;padding:3px 7px;border-radius:5px;background:#0b0d10;color:var(--am)}
@media(max-width:560px){.qb-s{padding:0 18px 14px}.qb-x,.qb-al{margin:16px 64px 0 18px}}
@media(max-width:640px){.qb-two,.qb-a{grid-template-columns:minmax(0,1fr)}.qb-a button{min-height:54px}.qb-q{min-height:0;font-size:19px;margin-bottom:14px}.qb-bar{margin-bottom:14px}.qb-code b{font-size:32px}.qb-p li{max-width:160px}}
`;

/* ================= THE QUESTIONS ================= */
let bank=null,loading=null;
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('load'))};document.head.appendChild(s)});
function load(){if(bank)return Promise.resolve(bank);if(loading)return loading;
  return loading=Promise.all(FILES.map(script)).then(()=>{const b={};for(const k in window.P12Quiz)b[k]=window.P12Quiz[k].trim().split('\n').map(l=>l.split('|'));loading=null;return bank=b},e=>{loading=null;throw e})}
/* the ids of every question a subject can ask */
const pool=s=>{const[k,f]=CBSE[s]||[],ids=(k,f)=>(bank&&bank[k]||[]).map((_,i)=>i).filter(f||(()=>true)).map(i=>k+'.'+i);return[...ids(s),...(k?ids(k,f):[])]};
const ask1=id=>{const[k,i]=id.split('.'),q=bank&&bank[k]&&bank[k][+i];return q?{id,k,q:q[0],a:q.slice(1)}:null};
/* the same mixed order of choices on everybody's screen */
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const order=seed=>{let h=hash(seed)||1;const a=[0,1,2,3];for(let i=3;i>0;i--){h=Math.imul(h^h>>>15,2246822519)>>>0;h=(h^h>>>13)>>>0;const j=h%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const mix=l=>{l=[...l];for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};
/* k questions, first the ones this browser has not seen lately. A mix takes the subjects in turn, so none crowds out another */
function pick(subs,k){let seen=[];try{seen=JSON.parse(localStorage.getItem('p12qb:seen'))||[]}catch(e){}
  const age=new Map(seen.map((x,i)=>[x,i+1])),lists=mix(subs).map(s=>mix(pool(s)).sort((a,b)=>(age.get(a)||0)-(age.get(b)||0))),out=[];
  for(let n=0;out.length<k&&lists.some(l=>l.length);n++){const l=lists[n%lists.length];if(l.length)out.push(l.shift())}return mix(out)}
function saw(ids){try{const l=(JSON.parse(localStorage.getItem('p12qb:seen'))||[]).filter(x=>!ids.includes(x));localStorage.setItem('p12qb:seen',JSON.stringify(l.concat(ids).slice(-250)))}catch(e){}}

/* ================= WHERE A BATTLE IS ================= */
/* b = {h, p, a} as in the database. A player who leaves (x) is no longer waited for, but can come back and go on answering. */
function timeline(b,now){const h=b.h,ids=h.q.split(','),out={ids,at:[],players:[]};
  out.players=Object.keys(b.p||{}).filter(u=>{const p=b.p[u];return p&&(h.g?!(p.x<=h.g):!p.x)}).sort((x,y)=>b.p[x].j-b.p[y].j||(x<y?-1:1));
  if(!h.g)return{...out,ph:'lobby'};let t=h.g+LEAD;if(now<t)return{...out,ph:'count',left:t-now};
  for(let i=0;i<ids.length;i++){let end=t;
    for(const u of out.players){const a=got(b,u,i,t),x=b.p[u].x;end=Math.max(end,a&&!(x<a.t)?a.t:x?x:t+TIME)}
    end=Math.min(t+TIME,end);out.at.push([t,end]);
    if(now<end)return{...out,ph:'ask',i,left:end-now};if(now<end+SHOW)return{...out,ph:'show',i,left:end+SHOW-now};t=end+SHOW}
  return{...out,ph:'done'}}
function got(b,u,i,start){const a=b.a&&b.a[u]&&b.a[u][i];return a&&typeof a.t==='number'&&a.t>=start-500&&a.t<=start+TIME+LATE?a:null}
/* a right answer is worth 1000 at once, and 500 at the last moment */
const worth=(a,start)=>a&&a.c===0?500+Math.round(50*(1-Math.min(1,Math.max(0,a.t-start)/TIME)))*10:0;
/* upto: how many questions to count, so nobody's points give away the answer early */
function table(b,T,upto){const l=T.players.map(u=>{let s=0,r=0;for(let i=0;i<upto;i++){const a=got(b,u,i,T.at[i][0]),w=worth(a,T.at[i][0]);s+=w;if(w)r++}return{u,s,r}}).sort((x,y)=>y.s-x.s);l.forEach((x,i)=>x.n=i&&l[i-1].s===x.s?l[i-1].n:i+1);return l}

/* ================= THE WINDOW ================= */
/* o = {app, url, me: ()=>{uid, name, look}, subjects: [{id, name}], board: ()=>ids of the subjects on the rider's board, mine: ()=>ids of the ones they study, cards(id): open its flashcards, or null, friends: ()=>[{id, name, look, here, where}], send(id, text)->promise, free(): nothing else is open,
        guard(): the rider is signed in, behind(on), say(text): the site's toast, play(f, delay, dur, vol, type), muted(uid), report(text)->promise, done({solo, players, place, right, of, subject})} */
function attach(o){
  let isOpen=false,B=null,screen='',sub='',num=10,all=false,busy=false,tk=0,back=null,ride=null,inv=null,invT=0,F=null,db=null,leaving=false,said=false,openedAt=0;
  const offs=[];
  const st=$('style');st.textContent=css;document.head.appendChild(st);
  const root=$('div','gate2 qb','<div class="card hcard"><button class="x" type="button" aria-label="Close">✕</button><p class="qb-al" role="alert" hidden></p><div class="qb-x" hidden></div><div class="qb-b"></div><p class="qb-s" role="status"></p></div>'),card=$('section','qb-i');
  root.hidden=card.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Quiz battle');card.setAttribute('role','region');card.setAttribute('aria-label','Quiz battle invitation');document.body.append(root,card);
  const by=q=>root.querySelector(q),box=by('.qb-b'),me=()=>o.me().uid,note=t=>{by('.qb-s').textContent=t||''};
  const name=s=>s==='mix'?'Mixed subjects':s==='general'?'General knowledge':(o.subjects.find(x=>x.id===s)||{name:'Quiz'}).name;
  const face=(u,look)=>{try{return'<div class="pp-f">'+window.P12People.face(u,look)+'</div>'}catch(e){return'<div class="pp-f"></div>'}};
  const who=u=>String(B.p[u]&&B.p[u].n||'Rider').slice(0,24),now=()=>Date.now()+(B&&!B.solo?B.off:0);
  const denied=e=>/permission/i.test((e&&(e.code||e.message))||'');
  const online=()=>!!(o.app()&&o.url);

  /* ---- the connection. It is the trains' own, and only open while a battle is, because the free plan allows 100 at once ---- */
  const riding=()=>!!((window.P12Train&&window.P12Train.running)||(window.P12Metro&&window.P12Metro.running));
  async function connect(){if(!window.FBRT)await script('lib/firebase/rtdb.js');F=window.FBRT;db=F.open(o.app(),o.url);F.goOnline(db)}
  const at=p=>F.ref(db,'battle/'+p),wait=(p,ms=12000)=>{let t;return Promise.race([p,new Promise((_,no)=>{t=setTimeout(()=>no(new Error('slow')),ms)})]).finally(()=>clearTimeout(t))};
  function drop(){offs.splice(0).forEach(f=>f());if(db&&!riding())F.goOffline(db)}
  /* finished battles are removed by the next visit of anyone who was in them */
  const past={all(){try{return JSON.parse(localStorage.getItem('p12qb:old'))||{}}catch(e){return{}}},set(m){try{localStorage.setItem('p12qb:old',JSON.stringify(m))}catch(e){}}};
  function sweep(){const m=past.all(),n=Date.now();for(const id in m)if(n-m[id]>OLD){delete m[id];F.remove(at(id)).catch(()=>{})}past.set(m)}

  const mineP=()=>{const m=o.me();return{n:m.name||'Rider',...(m.look?{a:m.look}:{}),j:F.serverTimestamp()}};
  const newCode=()=>{const r=crypto.getRandomValues(new Uint32Array(5));return[...r].map(x=>ALPHA[x%ALPHA.length]).join('')};
  async function make(s,k){const subs=s==='mix'?mineSubs():[s],q=pick(subs,k).join(','),m=o.me();
    for(let n=0;;n++){const id=newCode();try{await wait(F.set(at(id),{h:{by:m.uid,n:m.name||'Rider',s,q,k,t:F.serverTimestamp()},p:{[m.uid]:mineP()}}));return id}catch(e){if(!denied(e)||n>1)throw e}}}
  /* follow a battle I am in */
  function follow(id,extra){const x=B={id,h:null,p:{},a:{},off:0,solo:false,...extra};leaving=said=false;const m=past.all();m[id]=Date.now();past.set(m);
    const gone=at(id+'/p/'+me()+'/x');let first=true;
    offs.push(F.onValue(F.ref(db,'.info/serverTimeOffset'),s=>{x.off=s.val()||0}),
      F.onValue(at(id),s=>{if(B!==x)return;const v=s.val();if(!v||!v.h){if(x.h&&!x.h.g)home('That battle was called off.');return}x.h=v.h;x.p=v.p||{};x.a=v.a||{};tick()},()=>{if(B===x)home("Couldn't follow that battle. Try again.")}),
      F.onValue(F.ref(db,'.info/connected'),s=>{if(B!==x)return;x.lost=!s.val();
        if(!s.val()){if(!first)setTimeout(()=>{if(B===x&&x.lost)F.goOnline(db)},2500);first=false;return}first=false;
        F.onDisconnect(gone).set(F.serverTimestamp()).catch(()=>{});
        /* back after a break in the lobby: count me in again. Once it has started the database keeps the mark, and the others don't wait for me */
        F.get(at(id)).then(q=>{const v=q.val();if(B===x&&v&&v.h&&!v.h.g&&v.p&&v.p[me()]&&v.p[me()].x)return F.remove(gone)}).catch(()=>{})}));
    show('battle')}
  async function run(f){if(busy)return;busy=true;note('One moment…');box.querySelectorAll('button').forEach(b=>b.disabled=true);let bad='';
    try{await load();await connect();sweep();await f();note('')}
    catch(e){console.warn('Platform 12 battle:',e);bad=e.tell||(denied(e)?"Quiz battles aren't switched on for you right now. Try again in a minute.":"Couldn't reach the other riders. Check your internet and try again.");if(!B)drop()}
    busy=false;if(!isOpen){if(B)leave();return}if(bad){if(!B)show('home');note(bad)}}
  const stop=t=>{const e=new Error(t);e.tell=t;return e};
  async function join(code){code=String(code||'').toUpperCase().replace(/[^0-9A-Z]/g,'');if(!CODE.test(code))throw stop('A code has 5 letters and numbers. Check it and try again.');
    const v=(await wait(F.get(at(code)))).val();if(!v||!v.h||Date.now()-v.h.t>36e5)throw stop('There is no battle with that code. It may be over.');
    if(v.h.q.split(',').some(q=>!ask1(q)))throw stop('Platform 12 was updated. Refresh the page, then join again.');
    const mine=v.p&&v.p[me()];
    if(v.h.g&&!mine)throw stop('That battle has already started. Ask them for a rematch.');
    if(!v.h.g){if(!mine&&Object.values(v.p||{}).filter(p=>!p.x).length>=MOST)throw stop('That battle is full.');await wait(F.set(at(code+'/p/'+me()),mineP()))}
    follow(code)}
  /* to: {friend: {id, name}} or {train: true} or {} */
  async function host(s,k,to){const id=await make(s,k);
    if(to.friend)try{await o.send(to.friend.id,words(s,k,id))}catch(e){F.remove(at(id)).catch(()=>{});throw stop("Couldn't send the challenge to "+to.friend.name+'. Try again.')}
    if(to.train&&ride)await announce(id,s,k).catch(()=>o.say("Couldn't ask the other riders. Read them the code instead."));
    follow(id,{to})}
  const words=(s,k,id)=>`Quiz battle: ${name(s)}, ${k} questions. My code is ${id}`;
  const announce=(id,s,k)=>wait(F.set(F.ref(db,'battleat/'+ride.net.room),{id,by:me(),n:o.me().name||'Rider',s,k,t:F.serverTimestamp()}));
  function leave(){if(!B)return;const b=B;B=null;if(b.solo)return;const u=me(),mine=b.p[u],T=b.h&&timeline(b,Date.now()+b.off),alone=T&&T.ph==='lobby'&&T.players.filter(x=>x!==u).length===0;
    /* say goodbye first, then hang up */
    const x=at(b.id+'/p/'+u+'/x');offs.splice(0).forEach(f=>f());
    const bye=alone&&b.h.by===u?F.remove(at(b.id)):mine&&!mine.x&&T&&T.ph!=='done'?F.set(x,F.serverTimestamp()):Promise.resolve();
    Promise.race([bye.catch(()=>{}).then(()=>F.onDisconnect(x).cancel()).catch(()=>{}),new Promise(f=>setTimeout(f,3000))]).then(()=>{if(!B&&!busy)drop()})}
  function practise(s,k){const u=me(),q=pick(s==='mix'?mineSubs():[s],k).join(','),t=Date.now();leaving=said=false;
    B={id:'solo'+t,solo:true,off:0,h:{by:u,n:o.me().name,s,q,k,t,g:t},p:{[u]:{n:o.me().name||'You',a:o.me().look,j:t}},a:{}};show('battle')}

  /* ---- the first screen ---- */
  const head=(h,p,k)=>`<div class="hh"><div class="kick">${k||'クイズ · QUIZ BATTLE'}</div><h2>${esc(h)}</h2>${p?`<p class="sub">${esc(p)}</p>`:''}</div>`;
  const mineSubs=()=>{const l=o.mine().filter(s=>pool(s).length&&s!=='general');return l.length?l:['general']};
  function home(t){if(B)leave();show('home');note(t||'')}
  function show(s){screen=s;leaving=false;key='';by('.qb-x').hidden=true;if(s==='home')drawHome();else tick()}
  function drawHome(){if(!bank){box.innerHTML=head('Quiz battle','Getting the questions…');return}
    const own=mineSubs().filter(s=>s!=='general'),rest=o.board().filter(s=>pool(s).length&&!own.includes(s)),ids=[...(own.length>1?['mix']:[]),...own,'general',...(all?rest:[])];if(!ids.includes(sub))sub=ids[0];
    const chip=(a,v,t,on)=>`<button type="button" data-a="${a}" data-v="${v}" aria-pressed="${on}">${esc(t)}</button>`;
    const fr=online()?o.friends().sort((a,b)=>b.here-a.here||a.name.localeCompare(b.name)):[],n=ride?ride.count():0;
    box.innerHTML=head('Quiz battle','Everyone gets the same questions at the same time. The faster you are right, the more you score.')+`<div class="hb"><h3>Pick a subject</h3><div class="qb-c">${ids.map(s=>chip('sub',s,name(s),s===sub)).join('')}${rest.length?`<button type="button" data-a="all">${all?'Show fewer':'More subjects'}</button>`:''}</div>
<h3>How many questions?</h3><div class="qb-c">${[5,10].map(k=>chip('num',k,k+' questions',k===num)).join('')}</div>
<div class="qb-two"><div><h3>Challenge a friend</h3>${!online()?'<p class="qb-n">Sign in to battle other riders.</p>':fr.length?`<ul class="qb-l sc">${fr.map(f=>`<li>${face(f.id,f.look)}<span>${esc(f.name)}<small${f.here?' class="on"':''}>${esc(f.where)}</small></span><button type="button" class="tb" data-a="friend" data-v="${esc(f.id)}" aria-label="Challenge ${esc(f.name)}">Challenge</button></li>`).join('')}</ul>`:'<p class="qb-n">No friends yet. Add some in Friends, or play with a code.</p>'}</div>
<div><h3>${ride?'Everyone on your train':'Play with a code'}</h3>${ride?`<p class="qb-n" style="margin-top:0">${n?`Ask the ${n===1?'other rider':n+' other riders'} on board.`:'You are the only rider on board right now.'}</p><div class="qb-w" style="margin-top:10px"><button type="button" class="btn am" data-a="train"${n?'':' disabled'}>Challenge the train</button></div><h3>Play with a code</h3>`:''}
${online()?`<p class="qb-n" style="margin-top:0">Open a battle and share its code, or type one you were given.</p><div class="qb-w" style="margin-top:10px"><button type="button" class="tb" data-a="open">Open a battle</button></div><div class="qb-f"><input maxlength="8" autocomplete="off" spellcheck="false" aria-label="Battle code" placeholder="Code"><button type="button" class="tb" data-a="code">Join</button></div>`:''}</div></div>
</div><div class="hf"><button type="button" class="tb" data-a="solo">Practise on your own</button></div>`}

  /* ---- the battle ---- */
  let key='',T=null,lastN=0;
  const chips=(l,extra)=>l.map(r=>`<li class="${r.u===me()?'me':''}${B.p[r.u].x?' off':''}">${face(r.u,B.p[r.u].a)}<b>${esc(who(r.u))}</b><u>${r.s}</u>${extra(r.u)}</li>`).join('');
  function tick(){if(!isOpen)return;
    const al=by('.qb-al'),warn=ride&&ride.alarm();if(al.hidden===!!warn){al.hidden=!warn;al.textContent=warn?'Something is happening on The Ride. Close this window to get back to your train.':''}
    if(screen!=='battle'||!B||!B.h)return;
    T=timeline(B,now());const lob=T.ph==='lobby',k=lob?'lobby'+T.players.map(u=>u+who(u)).join()+B.h.by:T.ph==='done'?'done'+(B.h.r||'')+table(B,T,T.ids.length).map(r=>r.u+r.s):T.ph+(T.i||0);
    if(k!==key){const was=key;key=k;note('');if(lob)lobby(was.startsWith('lobby'));else if(T.ph==='count')count();else if(T.ph==='done')done(was);else ask(was)}
    if(T.ph==='count'){const n=Math.min(3,Math.ceil(T.left/1000)),e=by('.qb-go b');if(e.textContent!==String(n)){e.textContent=n;o.play(523,0,.12,.05,'triangle')}}
    if(T.ph==='ask'){const s=Math.ceil(T.left/1000),e=by('.qb-t b'),bar=by('.qb-bar');bar.firstChild.style.transform='scaleX('+Math.min(1,T.left/TIME).toFixed(3)+')';if(e.textContent!==String(s)){e.textContent=s;bar.classList.toggle('low',s<=5);if(s<=5&&s>0&&!mineAt(T.i))o.play(880,0,.05,.03,'square')}strip()}
    if(B&&B.lost)note('You lost the connection. Trying to get back…');else if(by('.qb-s').textContent.startsWith('You lost'))note('')}
  const mineAt=i=>{const a=B.a[me()];return a&&a[i]};
  function strip(){const L=by('.qb-p'),shown=T.ph==='show'?T.i+1:T.i,h=chips(table(B,T,shown),u=>T.ph==='ask'&&got(B,u,T.i,T.at[T.i][0])?'<em aria-label="answered">✓</em>':'');if(L.dataset.h!==h){L.dataset.h=h;L.innerHTML=h}}
  const boss=()=>{const p=B.p[B.h.by];return p&&!p.x?B.h.by:T.players[0]};
  function lobby(again){const mine=boss()===me(),n=T.players.length,to=B.to||{},f=again&&root.contains(document.activeElement)&&document.activeElement.dataset.a;
    if(again&&n>lastN)o.play(784,0,.18,.05,'triangle');lastN=n;
    const fr=mine?o.friends().filter(x=>!T.players.includes(x.id)&&!(to.sent||[]).includes(x.id)&&!(to.friend&&to.friend.id===x.id)).sort((a,b)=>b.here-a.here).slice(0,30):[];
    box.innerHTML=head(name(B.h.s)+', '+B.h.k+' questions')+`<div class="hb"><div class="qb-code"><b>${B.id}</b><span>Anyone with this code can join until it starts.</span></div>
<h3>${n===1?'1 player':n+' players'}</h3><ul class="qb-l">${T.players.map(u=>`<li>${face(u,B.p[u].a)}<span>${esc(who(u))}${u===me()?' (you)':''}</span></li>`).join('')}</ul>
<p class="qb-n">${mine?n>1?'Start when everybody is here.':to.friend?`Challenge sent to ${esc(to.friend.name)}. Waiting for them to join.`:to.train?'The other riders have been asked. Waiting for somebody to join.':'Share the code. You can start once somebody joins.':`Waiting for ${esc(who(boss()))} to start.`}</p>
${fr.length?`<h3>Ask more friends</h3><ul class="qb-l sc">${fr.map(x=>`<li>${face(x.id,x.look)}<span>${esc(x.name)}<small${x.here?' class="on"':''}>${esc(x.where)}</small></span><button type="button" class="tb" data-a="also" data-v="${esc(x.id)}" aria-label="Ask ${esc(x.name)}">Ask</button></li>`).join('')}</ul>`:''}</div>
<div class="hf">${mine?`<button type="button" class="btn am" data-a="start"${n>1?'':' disabled'}>Start the battle</button>`:''}<button type="button" class="tb" data-a="home">Leave</button></div>`;
    const b=f&&box.querySelector(`[data-a="${f}"]:not(:disabled)`)||box.querySelector('.btn.am:not(:disabled)');if(b)b.focus({preventScroll:true});else if(!again)by('.x').focus({preventScroll:true})}
  function count(){saw(T.ids);box.innerHTML=`<div class="hb qb-go"><div><b></b><p>${esc(name(B.h.s))}. Answer with the mouse or keys 1 to 4.</p></div></div>`;by('.x').focus({preventScroll:true})}
  function ask(was){const i=T.i,q=ask1(T.ids[i]),shown=T.ph==='show',ord=order(B.id+T.ids[i]),a=got(B,me(),i,T.at[i][0]),pts=worth(a,T.at[i][0]);
    box.innerHTML=`<div class="hb play"><div class="qb-t"><span>Question ${i+1} of ${T.ids.length}</span>${B.h.s==='mix'?`<span>${esc(name(q.k))}</span>`:''}<b>${shown?'':Math.ceil(T.left/1000)}</b></div><div class="qb-bar"><u${shown?' style="transform:scaleX(0)"':''}></u></div>
<p class="qb-q" role="status">${esc(q.q)}</p><div class="qb-a">${ord.map((c,n)=>`<button type="button" data-a="pick" data-v="${c}"${shown||a?' disabled':''} class="${shown?c===0?'yes':a&&a.c===c?'no':'':a&&a.c===c?'mine':''}"><i aria-hidden="true">${n+1}</i><span>${esc(q.a[c])}</span>${shown&&c===0?'<em>Right</em>':shown&&a&&a.c===c?'<em>You</em>':''}</button>`).join('')}</div>
<p class="qb-m" role="status">${shown?pts?'Right! +'+pts:a?'Not this time.':'Time is up.':a?'Locked in.':''}</p><ul class="qb-p"></ul></div>`;
    strip();if(shown&&was.startsWith('ask')){if(pts){o.play(784,0,.12,.06,'triangle');o.play(1175,.1,.25,.06,'triangle')}else o.play(196,0,.3,.06,'triangle')}
  }
  function choose(c){if(!T||T.ph!=='ask'||mineAt(T.i))return;const i=T.i,x=B;o.play(660,0,.08,.05,'triangle');
    const b=box.querySelector(`[data-a=pick][data-v="${c}"]`);box.querySelectorAll('[data-a=pick]').forEach(e=>e.disabled=true);b.classList.add('mine');by('.qb-m').textContent=T.players.length>1?'Locked in. Waiting for the others.':'Locked in.';
    if(x.solo){(x.a[me()]=x.a[me()]||{})[i]={c,t:Date.now()};tick();return}
    F.set(at(x.id+'/a/'+me()+'/'+i),{c,t:F.serverTimestamp()}).catch(()=>{if(B===x&&T.ph==='ask'&&T.i===i){key='';tick();note("That answer didn't get through. Try again.")}})}
  function done(was){const l=table(B,T,T.ids.length),mine=l.find(r=>r.u===me()),top=l.filter(r=>r.n===1),win=mine&&mine.n===1,many=l.length>1;
    const h=!many?`You got ${mine?mine.r:0} of ${T.ids.length}`:win?top.length>1?"It's a draw!":'You won!':top.length>1?"It's a draw at the top":who(top[0].u)+' won';
    /* the word "live" battle counts for badges only if I was there for it and somebody else played */
    if(!said){said=true;if(was&&mine){if(many&&win){[523,659,784,1047].forEach((f,i)=>o.play(f,i*.11,.3,.06,'triangle'))}o.done({solo:B.solo,players:l.length,place:mine.n,right:mine.r,of:T.ids.length,subject:B.h.s})}}
    const next=B.h.r&&!B.solo,cd=!ride&&mine&&mine.r<T.ids.length&&o.cards(B.h.s);
    box.innerHTML=head(h,'','結果 · '+esc(name(B.h.s).toUpperCase()))+`<div class="hb"><ol class="qb-r">${l.map(r=>`<li class="${r.u===me()?'me':''}"><span class="n">${r.n}</span>${face(r.u,B.p[r.u].a)}<span><b>${esc(who(r.u))}</b><small>${r.r} right${B.p[r.u].x?', left early':''}</small></span><u>${r.s}</u></li>`).join('')}</ol>
${cd?`<div class="qb-w"><button type="button" class="tb" data-a="cards">Revise ${esc(name(B.h.s))} with flashcards</button></div>`:''}
<details class="qb-v"><summary>See the answers</summary><ol>${T.ids.map((id,i)=>{const q=ask1(id),a=got(B,me(),i,T.at[i][0]);return`<li><b>${i+1}. ${esc(q.q)}</b><span class="r">${esc(q.a[0])}</span>${a&&a.c?`<br><span class="w">You said ${esc(q.a[a.c])}</span>`:a?'<br>You got it right.':'<br>You did not answer.'}<br>${online()?`<button type="button" class="tb" data-a="wrong" data-v="${id}">This question looks wrong</button>`:''}</li>`}).join('')}</ol></details></div>
<div class="hf"><button type="button" class="btn am" data-a="again">${B.solo?'Go again':next?'Join the rematch':'Rematch'}</button><button type="button" class="tb" data-a="home">New battle</button><button type="button" class="tb" data-a="close">Close</button></div>`;
    box.querySelector('.btn').focus({preventScroll:true})}
  async function rematch(){const b=B;if(b.solo){practise(b.h.s,b.h.k);return}
    const v=(await wait(F.get(at(b.id+'/h/r')))).val();let id=v,mine=false;
    /* somebody else had different subjects in a mix: mine are used for this one */
    if(!id){id=await make(b.h.s,b.h.k);mine=true;try{await wait(F.set(at(b.id+'/h/r'),id))}catch(e){/* another player was first */F.remove(at(id)).catch(()=>{});id=(await wait(F.get(at(b.id+'/h/r')))).val();mine=false;if(!id)throw e}}
    offs.splice(0).forEach(f=>f());F.onDisconnect(at(b.id+'/p/'+me()+'/x')).cancel().catch(()=>{});B=null;
    if(mine){if(b.to&&b.to.train&&ride)announce(id,b.h.s,b.h.k).catch(()=>{});follow(id,{to:b.to&&b.to.train?b.to:{}})}else await join(id)}

  /* ---- pressing things ---- */
  function askLeave(){if(leaving){close();return}leaving=true;const x=by('.qb-x');x.innerHTML='<span>Leave the battle? The others will finish without you.</span><button type="button" class="tb" data-a="stay">Keep playing</button><button type="button" class="tb" data-a="close">Leave</button>';x.hidden=false;x.querySelector('button').focus()}
  const shut=()=>{if(B&&T&&screen==='battle'&&!B.solo&&/^(count|ask|show)$/.test(T.ph))askLeave();else close()};
  root.addEventListener('click',e=>{if(e.target===root||e.target.closest('.x')){if(e.target===root&&B)return;shut();return}
    const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,v=b.dataset.v;
    if(a==='sub'){sub=v;redraw(b)}else if(a==='num'){num=+v;redraw(b)}else if(a==='all'){all=!all;redraw(b)}
    else if(a==='friend'){const f=o.friends().find(x=>x.id===v);if(f)run(()=>host(sub,num,{friend:{id:f.id,name:f.name}}))}
    else if(a==='train')run(()=>host(sub,num,{train:true}));else if(a==='open')run(()=>host(sub,num,{}));
    else if(a==='code')run(()=>join(code));else if(a==='solo')practise(sub,num);
    else if(a==='also'){const f=o.friends().find(x=>x.id===v);if(!f)return;b.disabled=true;o.send(f.id,words(B.h.s,B.h.k,B.id)).then(()=>{if(!B)return;B.to=B.to||{};(B.to.sent=B.to.sent||[]).push(f.id);b.textContent='Asked'},()=>{b.disabled=false;note("Couldn't ask "+f.name+'. Try again.')})}
    else if(a==='start'){b.disabled=true;F.set(at(B.id+'/h/g'),F.serverTimestamp()).catch(()=>{b.disabled=false;note("Couldn't start. Try again.")})}
    else if(a==='pick')choose(+v);else if(a==='home')home();else if(a==='close')close();else if(a==='cards'){const f=o.cards(B.h.s);close();if(f)f()}
    else if(a==='stay'){leaving=false;by('.qb-x').hidden=true;by('.x').focus({preventScroll:true})}
    else if(a==='again')B.solo?rematch():run(rematch);
    else if(a==='wrong'){const q=ask1(v);b.disabled=true;b.textContent='Sending…';o.report(`Quiz question ${v} looks wrong: "${q.q}" Answer given: "${q.a[0]}"`).then(()=>{b.textContent='Sent. Thank you'},()=>{b.disabled=false;b.textContent="Couldn't send. Try again"})}});
  let code='';root.addEventListener('input',e=>{if(e.target.matches('.qb-f input'))code=e.target.value});
  function redraw(b){const a=b.dataset.a,v=b.dataset.v;const y=box.querySelector('.hb').scrollTop;code='';drawHome();box.querySelector('.hb').scrollTop=y;const x=[...box.querySelectorAll(`[data-a="${a}"]`)].find(e=>e.dataset.v===v);if(x)x.focus({preventScroll:true})}
  const typing=()=>/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'');
  /* capture phase, and added before the trains', so a train never sees keys meant for the battle */
  addEventListener('keydown',e=>{const plain=!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat;
    if(!isOpen){if(!plain||typing()||e.code!=='KeyK')return;if(!card.hidden){e.preventDefault();e.stopImmediatePropagation();take()}else if(ride&&ride.ok()){e.preventDefault();e.stopImmediatePropagation();open()}return}
    e.stopImmediatePropagation();
    if(e.key==='Escape'){e.preventDefault();shut()}
    else if(e.key==='Tab'){const f=[...root.querySelectorAll('button,input,summary')].filter(x=>!x.disabled&&x.offsetParent&&x.checkVisibility?.()!==false),k=f.indexOf(document.activeElement);if(f.length&&(k<0||(e.shiftKey?k===0:k===f.length-1))){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}
    else if(e.key==='Enter'&&e.target.matches&&e.target.matches('.qb-f input')){e.preventDefault();run(()=>join(code))}
    else if(plain&&/^[1-4]$/.test(e.key)&&T&&T.ph==='ask'&&screen==='battle'){e.preventDefault();const b=box.querySelectorAll('[data-a=pick]')[+e.key-1];if(b&&!b.disabled)choose(+b.dataset.v)}},true);

  /* ---- opening and closing ---- */
  function open(join1){if(isOpen||!o.guard()||(!ride&&!o.free()))return;if(ride&&!ride.ok())return;hide();if(document.pointerLockElement)document.exitPointerLock();isOpen=true;api.open=true;back=document.activeElement;if(!ride)o.behind(true);root.hidden=false;code='';show('home');by('.x').focus({preventScroll:true});
    tk=setInterval(tick,100);openedAt=performance.now();
    if(join1)run(()=>join(join1));else load().then(()=>{if(isOpen&&screen==='home')drawHome()},()=>{if(isOpen)box.innerHTML=head('Quiz battle','The questions did not load. Check your internet, close this window and open it again.')})}
  function close(){if(!isOpen)return;leave();isOpen=false;api.open=false;clearInterval(tk);root.hidden=true;box.innerHTML='';if(!ride&&!riding())o.behind(false);const t=ride?ride.root:back;if(t&&t.isConnected&&t.focus)t.focus({preventScroll:true})}

  /* ---- being asked ---- */
  function hide(){clearTimeout(invT);card.hidden=true;inv=null}
  function invite(x){/* x = {id, name, text, until} */if(isOpen||inv&&inv.id===x.id)return;const w=()=>ride?ride.ok():!riding()&&o.free();
    if(!w()){if(Date.now()<x.until)setTimeout(()=>invite(x),1500);return}
    inv=x;card.className='qb-i'+(ride?' tr1':'');card.innerHTML=`<b>${esc(x.name)} challenges you to a quiz battle</b><p>${esc(x.text)}</p><div><button type="button" class="tb go">Join${matchMedia('(pointer:coarse)').matches?'':' <kbd>K</kbd>'}</button><button type="button" class="tb">Not now</button>${x.train?'<button type="button" class="tb">Not on this ride</button>':''}</div>`;
    const[y,n,q]=card.querySelectorAll('button');y.onclick=take;n.onclick=hide;if(q)q.onclick=()=>{if(ride)ride.quiet=true;hide()};card.hidden=false;o.play(784,0,.14,.05,'triangle');o.play(988,.14,.22,.05,'triangle');clearTimeout(invT);invT=setTimeout(hide,Math.max(4000,Math.min(45000,x.until-Date.now())))}
  function take(){const x=inv;if(!x)return;hide();open(x.id)}
  /* a private message that is a challenge, found by friends.js. t: when it was sent */
  function fromFriend(id,nm,text,t){const m=ASK.exec(text);if(!m||Date.now()-t>5*6e4)return false;invite({id:m[3],name:nm,text:m[1]+', '+m[2]+' questions',until:t+5*6e4});return true}

  /* A train calls this once its live part is running. r = {net, bar: where the button goes, btn: its class, root, count(): other riders, ok(): the rider is free to play, alarm(): something is hunting them} */
  function board(r){const n=r.net,b=$('button',r.btn,'Quiz battle'+(r.btn!=='st-b'||matchMedia('(pointer:coarse)').matches?'':'<kbd style="margin-left:9px;padding:2px 7px;border-radius:5px;background:var(--am);color:#0b0d10;font:600 13px/1.3 var(--F)">K</kbd>'));b.type='button';b.onclick=()=>{if(r.ok())open()};ride=r;r.quiet=false;r.bar.appendChild(b);let off=null,room=0;
    const iv=setInterval(()=>{if(n.S.over||!r.root.isConnected){clearInterval(iv);if(off)off();b.remove();if(ride===r){ride=null;hide();if(isOpen)close()}return}
      if(inv&&!r.ok())card.hidden=true;else if(inv)card.hidden=false;
      if(n.S.live&&n.room!==room){if(off)off();room=n.room;off=window.FBRT.onValue(window.FBRT.ref(n.db,'battleat/'+room),s=>{const v=s.val();if(!v||v.by===me()||r.quiet||!CODE.test(v.id)||n.now()-v.t>FRESH||o.muted(v.by))return;
        invite({id:v.id,name:String(v.n||'A rider').slice(0,24),text:name(v.s)+', '+(v.k===5?5:10)+' questions. Everyone on this train is invited.',until:Date.now()+FRESH-(n.now()-v.t),train:true})},()=>{})}},700)}

  const api={open:false,show:()=>open(),with(id){open()},join:c=>open(c),board,fromFriend,isAsk:t=>ASK.test(t),codeIn:t=>{const m=ASK.exec(t);return m?m[3]:null},test:{get B(){return B},get T(){return T},timeline,table,order}};
  return api}
window.P12Battle={attach,timeline,table,isAsk:t=>ASK.test(t),codeIn:t=>{const m=ASK.exec(t);return m?m[3]:null}};
})();
