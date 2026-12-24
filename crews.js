/* Platform 12: study crews, teams that compete on weekly study hours. An add-on for index.html: P12Crews.attach({...}) (see the end of this file).
   crews/{id} in Firestore is one crew: {name, logo: code, open: riders may ask to join, own: the captain, t, m: {uid: {n: name, t, wk: Monday of the week they joined, b: minutes they already had that week}}}
   crewOf/{uid} = {c: crew} is the one crew a rider is in. crews/{id}/secret/code = {k: invite code}, for members only. crews/{id}/asks/{uid} = {n, t, ok: the captain said yes}.
   The rules for all of it are in firestore.crews.rules.
   A crew's hours are not stored: they are added up from the leaderboard (leaderboard/{Monday}/riders), minus b in the week somebody joined. So nobody can carry hours
   into a crew, and a rider who hides from the leaderboard adds none.
   Riders are likely students who don't know each other. So: no crew chat, a stranger gets in only with the code or the captain's yes, logos are built from the lists below instead
   of uploaded, names pass the trains' chat filter (train.js), and any crew can be reported. The creator can remove one.
   The rider's private meta/crew document: {ask: the crew they asked to join, n: its name}. */
(function(){
const MAX=8,ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';/* members in a crew (the rules have it too), and the letters of a code: none that look alike */
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---- logos: four characters, one for each list. Only add to the end of a list, or saved logos change ---- */
const SHAPES=[['Circle','M24 2.500a21.500 21.500 0 1 0 0 43 21.500 21.500 0 0 0 0-43z'],['Shield','M24 2.500l18 5.500v15c0 11-7.500 18-18 22.500C13.500 41 6 34 6 23V8z'],['Hexagon','M24 2.500l19 10.750v21.500L24 45.500 5 34.750v-21.500z'],
  ['Square','M10 3h28a7 7 0 0 1 7 7v28a7 7 0 0 1-7 7H10a7 7 0 0 1-7-7V10a7 7 0 0 1 7-7z'],['Diamond','M24 1.500L46.500 24 24 46.500 1.500 24z'],['Ticket','M3 7h42v12a5 5 0 0 0 0 10v12H3V29a5 5 0 0 0 0-10z']];
const SIGNS=[['Train','M6 4h12a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM4 11h16M12 4v7M7 21l2-3M17 21l-2-3M8 14.500h.01M16 14.500h.01'],['Moon','M19 14.500A8 8 0 1 1 9.500 5a6.500 6.500 0 0 0 9.500 9.500z'],['Star','M12 3l2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17.200l-5.600 3.100L7.600 14 3 9.600l6.300-.8z'],
  ['Book','M12 6.500C10 5 7 4.500 3 4.500v14c4 0 7 .5 9 2 2-1.500 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.500v14'],['Lightning','M13 2.500L5 14h6l-1 7.500 9-12h-6.500z'],['Flame','M12 21.500c-4 0-6.500-2.700-6.500-6.200C5.500 11 9.500 9 10 3c4 2 8.500 6.500 8.500 12 0 3.800-2.500 6.500-6.500 6.500zM12 21.500c-1.700 0-2.800-1.200-2.800-2.900 0-1.900 1.800-2.800 2.800-4.600 1 1.800 2.800 2.700 2.800 4.600 0 1.700-1.100 2.900-2.800 2.900z'],
  ['Owl','M5 4c1.500 1.500 3 2 4.500 2h5C16 6 17.500 5.500 19 4v9.500a7 7 0 0 1-14 0zM11 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM17 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM12 14v2'],['Cat','M4 4l4.500 3.500a10 10 0 0 1 7 0L20 4v9.500a8 7.500 0 0 1-16 0zM9 12v1M15 12v1M10.500 16.500l1.500 1 1.500-1'],['Crown','M4 19h16M4 15.500L3 6.500l5 4L12 4l4 6.500 5-4-1 9z'],
  ['Mountain','M2.500 19.500L9.500 6l4 7.500 2.500-4 5.500 10zM7.200 10.500l2.300 1.500 2.200-1.500'],['Pencil','M4 20l1-5L16 4l4 4L9 19zM13.500 6.500l4 4'],['Clock','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.500V12l3.500 2'],['Umbrella','M12 3v1M3 13a9 9 0 0 1 18 0zM12 13v6a2 2 0 0 1-4 0'],
  ['Rocket','M12 2.500c4 3 5 7 4.500 13h-9C7 9.500 8 5.500 12 2.500zM7.500 11l-3 4v3.500l3-2M16.500 11l3 4v3.500l-3-2M12 18.500v3M13.700 9a1.700 1.700 0 1 1-3.400 0 1.700 1.700 0 0 1 3.400 0z'],['Cup','M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.500a2.500 2.500 0 0 1 0 5H17M8 5V3M12.500 5V3'],['Headphones','M4 16v-3a8 8 0 0 1 16 0v3M4 14h3v6H5.500A1.500 1.500 0 0 1 4 18.500zM20 14h-3v6h1.500a1.500 1.500 0 0 0 1.500-1.500z']];
const COLS=[['Navy','#1d3a6e'],['Blue','#2f7de1'],['Teal','#0f8f86'],['Green','#2f9e55'],['Lime','#b7d64a'],['Yellow','#ffb627'],['Orange','#ee6c2b'],['Red','#cf3341'],['Pink','#f28bb5'],['Purple','#7a4fd0'],['Black','#17191e'],['White','#f1f0ec']];
const LISTS=[SHAPES,SIGNS,COLS,COLS],LN=['Shape','Sign','Colour','Edge'];
const parse=c=>LISTS.map((l,i)=>{const n=parseInt(String(c||'')[i],36);return n<l.length?n:0}),code=a=>a.map(n=>n.toString(36)).join('');
const light=h=>{const[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return r*.299+g*.587+b*.114>150};
function logo(c){const[s,e,f,r]=parse(c),k=s===4?.78:1;
  return`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${SHAPES[s][1]}" fill="${COLS[f][1]}" stroke="${COLS[r][1]}" stroke-width="3" stroke-linejoin="round"/><path d="${SIGNS[e][1]}" transform="translate(24 24) scale(${k}) translate(-12 -12)" fill="none" stroke="${light(COLS[f][1])?'#14161a':'#fff'}" stroke-width="${1.9/k}" stroke-linecap="round" stroke-linejoin="round"/></svg>`}

/* ---- hours ---- */
/* what each member adds in the week wk. board: Map(uid -> leaderboard row). Weeks are dates, so they compare as text */
const adds=(id,e,board,wk)=>{const r=board.get(id);return r&&r.name&&Number.isFinite(r.mins)&&e.wk<=wk?Math.max(0,r.mins-(e.wk===wk?e.b:0)):0};
const total=(c,board,wk)=>Object.entries(c.m||{}).reduce((a,[id,e])=>a+adds(id,e,board,wk),0);
/* the crews in order, with their place. Equal hours share a place, and no hours means no place */
function table(crews,board,wk){const l=crews.map(c=>({c,mins:total(c,board,wk)})).sort((a,b)=>b.mins-a.mins||String(a.c.name).localeCompare(String(b.c.name))||(a.c.id<b.c.id?-1:1));
  let p=0;l.forEach((x,i)=>{if(!i||x.mins<l[i-1].mins)p=i+1;x.p=x.mins?p:0});return l}

const css=`
#crG .card{background:#101317}
.cr-lg{flex:none;width:48px;height:48px}.cr-lg svg{display:block;width:100%;height:100%}.cr-lg.xl{width:92px;height:92px}
.cr .tb{color:var(--ink);min-height:44px}.cr .tb.go{background:var(--am);border-color:var(--am);color:#0b0d10;font-weight:600}
.cr h3{margin:22px 0 8px;font-size:16px;font-weight:600}.cr p{margin:0;font-size:14px;line-height:1.5;color:var(--mut)}
.cr-my{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;padding:16px;border-radius:8px;background:rgba(255,182,39,.1)}
.cr-my>div:nth-child(2){flex:1;min-width:180px}.cr-my b{display:block;font-size:21px;font-weight:600;line-height:1.25;overflow-wrap:anywhere}.cr-my p{color:#d5d7da}
.cr-st{display:grid;grid-template-columns:1fr 1fr;gap:12px}.cr-st>div{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:16px;border:1px solid var(--ln);border-radius:8px}.cr-st h3{margin:0}.cr-st p{flex:1}
.cr-in{font:inherit;font-size:16px;padding:9px 12px;min-height:44px;min-width:0;border-radius:6px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:var(--ink)}
.cr-f{display:flex;gap:8px;width:100%}.cr-f .cr-in{flex:1;width:0;text-transform:uppercase;font-family:var(--N);letter-spacing:.12em}.cr-f .cr-in::placeholder{text-transform:none;font-family:var(--F);letter-spacing:0}
.cr ol,.cr ul{list-style:none;margin:0;padding:0}
.cr-o{display:grid;grid-template-columns:30px 48px minmax(0,1fr) auto;gap:2px 12px;align-items:center;width:100%;padding:10px;min-height:68px;border:0;border-radius:6px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.cr-o:hover{background:rgba(255,255,255,.05)}.cr-o.me{background:rgba(255,182,39,.12)}
.cr-o .p,.cr-o .h,.cr-mb .h{font-family:var(--N);font-size:15px}.cr-o .p{color:var(--mut)}
.cr-n{min-width:0}.cr-n b{display:block;font-size:15.500px;font-weight:600;overflow-wrap:anywhere}.cr-n b small{font:400 13px var(--N);color:var(--mut)}.cr-n span{display:block;font-size:13px;color:var(--mut)}
.cr-w{display:inline-block!important;margin-left:8px;padding:0 7px;border-radius:4px;background:var(--am);color:#0b0d10!important;font-size:12px!important;font-weight:700;line-height:19px;white-space:nowrap}
.cr-b{grid-column:3/5;height:4px;border-radius:2px;background:rgba(255,255,255,.08)}.cr-b u{display:block;height:100%;border-radius:2px;background:#8fd3ff}.me .cr-b u{background:var(--am)}
.cr-hd{display:flex;align-items:center;gap:18px;margin:14px 0 4px}.cr-hd>div:last-child{min-width:0}.cr-hd h3{margin:0 0 4px;font-size:24px;line-height:1.2;overflow-wrap:anywhere}.cr-hd p{color:#d5d7da;font-size:15px}
.cr-mb li{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:9px 10px;border-top:1px solid var(--ln)}.cr-mb li:first-child{border-top:0}.cr-mb .pp-f{width:42px;height:42px}.cr-mb .cr-n{flex:1;min-width:120px}
.cr-cd{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}.cr-cd output{font:500 26px/1.3 var(--N);letter-spacing:.16em;color:var(--am);user-select:all}
.cr-a{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.cr-q{margin:12px 0;padding:12px 14px;border-left:3px solid var(--am);background:rgba(255,255,255,.05)}.cr-q p{color:var(--ink);margin:0 0 10px}.cr-q div{display:flex;flex-wrap:wrap;gap:8px}
.cr-e{display:grid;grid-template-columns:190px minmax(0,1fr);gap:24px;margin-top:12px}.cr-pv{display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center}.cr-pv .cr-lg{width:150px;height:150px}.cr-pv b{font-size:18px;overflow-wrap:anywhere;max-width:100%}
.cr-e label{display:block;font-size:14px;font-weight:600;margin-bottom:6px}.cr-e .cr-in{width:100%}
.cr-k h4{margin:16px 0 8px;font-size:14px;font-weight:600}.cr-k div{display:flex;flex-wrap:wrap;gap:6px}.cr-k button{display:grid;place-items:center;width:43px;height:44px;padding:6px;border:2px solid transparent;border-radius:8px;background:rgba(255,255,255,.06);color:var(--ink);cursor:pointer}
.cr-k button:hover{background:rgba(255,255,255,.14)}.cr-k button[aria-pressed=true]{border-color:var(--am);background:rgba(255,182,39,.16)}.cr-k svg{width:100%;height:100%}.cr-k i{display:block;width:100%;height:100%;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}
.cr-s{min-height:21px;margin:10px 0 0!important;color:#ffcf6e!important}
.cr .priv{font-size:12.500px}
@media(max-width:620px){#crG{padding:10px}#crG .card{padding:22px 14px 16px}.cr-st{grid-template-columns:minmax(0,1fr)}.cr-e{grid-template-columns:minmax(0,1fr);gap:14px}.cr-pv .cr-lg{width:104px;height:104px}.cr-o{padding:10px 4px;gap:2px 10px;grid-template-columns:22px 42px minmax(0,1fr) auto}.cr-o .cr-lg{width:42px;height:42px}.cr-lg.xl{width:72px;height:72px}}
`;

/* o = {store, box: the window's body, btn: the top bar button, me: ()=>{uid, name, hide: hidden from the leaderboard}, free(): nothing else is open, week(n): the Monday n weeks from now,
        mins(): my minutes this week, sync(): publishes them, hm(minutes), blocked(uid), words: ()=>promise of {tidy, contact, soften}, creator(), report(text)->promise, toast(text, big, tag), sound()} */
function attach(o){
  let isOpen=false,started=false,known=false,cid=null,crew=null,offCrew=null,offAsks=null,asks=[],ask={},askOk=null,offAsk=null,askOf='',crews=null,board=null,past=null,bErr='',offCrews=null,offBoard=null,wk='',
    words=null,view='home',at=null,edit=null,sure=null,invite='',busy=false,last='',seenAsks=null,joining='',renamed='';
  const later=[],info=new Map(),st=o.store,me=()=>o.me().uid,denied=e=>!!e&&e.code==='permission-denied',by=q=>o.box.querySelector(q);
  if(!document.getElementById('crCss')){const s=$('style');s.id='crCss';s.textContent=css;document.head.appendChild(s)}
  o.box.className='cr';o.box.innerHTML='<div class="cr-v"></div><p class="cr-s" role="status"></p>';
  const V=by('.cr-v'),note=t=>{by('.cr-s').textContent=t||''};
  const off=f=>{if(f)f();return null},cap=()=>!!crew&&crew.own===me();
  /* a save that gets no answer must not leave the buttons dead */
  const soon=p=>{let t;return Promise.race([p,new Promise((k,no)=>{t=setTimeout(()=>no(new Error('slow')),15e3)})]).finally(()=>clearTimeout(t))};
  const NET="Couldn't do that. Check your internet and try again.";
  /* checked when shown too, because the page that saved it can't be trusted */
  const title=c=>{const t=words?words.tidy(c.name,24):'';return!t||words.contact(t)?'A crew':words.soften(t)};
  const numbers=()=>window.P12People.twins((crews||[]).map(c=>({uid:c.id,name:title(c)})));
  const full=(c,tw)=>esc(title(c))+(tw&&tw.has(c.id)?` <small>${tw.get(c.id)}</small>`:'');

  /* ---- which crew I am in ---- */
  function start(){if(started)return;started=true;
    st.watchCrewOf((d,cached)=>{if(cached&&!d&&!known)return;known=true;const id=d?d.c:null;if(id===cid){draw();return}
      cid=id;crew=null;invite='';sure=null;offCrew=off(offCrew);offAsks=off(offAsks);asks=[];seenAsks=null;count();if(cid)follow();draw()},()=>{known=true;draw()})}
  function follow(){const id=cid;offCrew=st.watchCrew(id,(c,cached)=>{if(cid!==id)return;if(!c&&cached)return;
      /* removed by the captain, or the crew is gone: this page tidies up, so the rider can join another */
      if(!c||!c.m||!c.m[me()]){if(cached||busy)return;const nm=crew&&words?title(crew):'your crew';crew=null;later.push('You are no longer in '+nm);say();st.dropCrewOf().catch(()=>{});return}
      crew=c;const n=o.me().name;if(n&&c.m[me()].n!==n&&renamed!==id+n){renamed=id+n;st.setCrew(id,{['m.'+me()+'.n']:n}).catch(()=>{})}
      if(cap()&&!offAsks)offAsks=st.watchAsks(id,l=>{if(cid!==id)return;asks=l.filter(a=>!a.ok&&!o.blocked(a.id));const nw=asks.filter(a=>!seenAsks||!seenAsks.has(a.id));seenAsks=new Set(asks.map(a=>a.id));
          if(nw.length&&!isOpen){later.push(nw.length===1?String(nw[0].n).slice(0,24)+' wants to join your crew':nw.length+' riders want to join your crew');say()}count();draw()},()=>{offAsks=null});
      else if(!cap()&&offAsks){offAsks=off(offAsks);asks=[];count()}
      draw()},()=>{offCrew=null})}
  /* the crew I asked to join: once its captain says yes, this page joins */
  function meta(m){ask=m||{};if(!ask.ask){offAsk=off(offAsk);askOf='';askOk=null;draw();return}if(askOf===ask.ask)return;offAsk=off(offAsk);askOf=ask.ask;const id=askOf;
    offAsk=st.watchAsk(id,async(d,cached)=>{if(askOf!==id||(cached&&!d))return;askOk=!!(d&&d.ok);
      if(!d){if(joining!==id&&!busy){if(!cid){later.push((ask.n||'The crew')+" didn't take your request this time");say()}forget()}}
      else if(askOk&&!cid&&known&&joining!==id){joining=id;const ok=await join(id,'');joining='';if(!ok){st.dropAsk(id).catch(()=>{});forget()}}
      draw()},()=>{offAsk=null})}
  const forget=()=>{meta(null);return st.set('meta','crew',{}).catch(()=>{})};

  function count(){const n=asks.length,x=o.btn.querySelector('.pp-n');x.hidden=!n;x.textContent=n>9?'9+':n;x.setAttribute('aria-label',n+' new')}
  /* whatever happens during a ride, or while another window is open, waits until the rider is back */
  function say(){if(!later.length||(!isOpen&&!o.free()))return;o.sound();o.toast(later.length===1?later[0]:later.length+' new things in Crews',true);later.length=0}
  setInterval(say,4000);

  /* ---- doing things ---- */
  async function run(f){if(busy)return false;busy=true;note('');o.box.querySelectorAll('button').forEach(b=>b.disabled=true);let ok=false;
    try{ok=(await f())!==false}catch(e){note(e&&e.say||(denied(e)?"That didn't go through. Something changed in the meantime, so take another look.":NET))}
    busy=false;last='';draw();return ok}
  const no=t=>Object.assign(new Error(t),{say:t});
  /* what I already studied this week stays mine: it doesn't count for the crew */
  const entry=async()=>{await o.sync();return{n:o.me().name,wk:o.week(),b:o.mins()}};
  async function join(id,k){try{const c=await soon(st.getCrew(id));if(!c)throw no('That crew is gone.');if(Object.keys(c.m).length>=MAX)throw no('That crew is full.');
      await soon(st.joinCrew(id,await entry(),k));const was=ask.ask;if(was){st.dropAsk(was).catch(()=>{});forget()}later.push('You are in '+(words?title(c):'the crew')+' now');say();return true}
    catch(e){note(e.say||(denied(e)?"You couldn't join that crew. Ask its captain for a new code.":NET));return false}}
  const fresh=()=>Array.from(crypto.getRandomValues(new Uint32Array(6)),n=>ABC[n%ABC.length]).join('');
  const DO={
    home(){view='home';at=null;edit=null;sure=null;note('')},
    crew(id){view='crew';at=id;sure=null;note('');if(id===cid&&!invite)st.crewCode(id).then(k=>{invite=k;draw()}).catch(()=>{});const c=(crews||[]).find(x=>x.id===id);if(c)Object.keys(c.m||{}).forEach(look)},
    make(){view='edit';edit={name:'',logo:code([Math.random()*SHAPES.length|0,Math.random()*SIGNS.length|0,Math.random()*COLS.length|0,11])}},
    edit(){view='edit';edit={id:cid,name:crew.name,logo:crew.logo}},
    unedit(){edit=null;if(cid)DO.crew(cid);else DO.home()},
    save:()=>run(async()=>{const t=words.tidy(edit.name,24);if(t.length<3)throw no('The name needs at least 3 characters.');if(words.contact(t))throw no("Links, phone numbers, emails and usernames can't be in a name.");if(words.soften(t)!==t)throw no('Pick a friendlier name.');
      if(edit.id)await soon(st.setCrew(edit.id,{name:t,logo:edit.logo}));
      else{const k=fresh(),id=await soon(st.newCrew({name:t,logo:edit.logo,open:true},await entry(),k));if(ask.ask){st.dropAsk(ask.ask).catch(()=>{});forget()}invite=k;at=id;o.sound()}
      edit=null;view=at?'crew':'home'}),
    code:()=>run(async()=>{const k=by('.cr-f .cr-in').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(k.length!==6)throw no('A code has 6 letters and numbers.');const id=await soon(st.findCode(k));if(!id)throw no('No crew has that code.');if(!await join(id,k))return false;DO.crew(id)}),
    ask:id=>run(async()=>{const c=(crews||[]).find(x=>x.id===id);if(ask.ask)throw no('You already asked a crew. Cancel that first.');try{await soon(st.askCrew(id,o.me().name))}catch(e){throw denied(e)?no("This crew can't take requests right now."):e}
      const b={ask:id,n:title(c)};await st.set('meta','crew',b).catch(()=>{});meta(b);note('Asked. You join as soon as the captain says yes.');return true}),
    unask:()=>run(async()=>{const id=ask.ask;joining=id;try{await soon(st.dropAsk(id))}finally{joining=''}await forget()}),
    yes:id=>run(async()=>{const a=asks.find(x=>x.id===id);await soon(st.okAsk(cid,id));note((a?String(a.n).slice(0,24):'They')+' can join now. They appear here the next time they have Platform 12 open.')}),no:id=>run(()=>soon(st.dropAsk(cid,id))),
    open:()=>run(()=>soon(st.setCrew(cid,{open:!crew.open}))),
    newcode:()=>run(async()=>{const k=fresh();await soon(st.newCode(cid,await st.crewCode(cid),k));invite=k;sure=null;note('The old code no longer works.')}),
    async copy(){try{await navigator.clipboard.writeText(invite);note('Code copied. Send it only to people you know.')}catch(e){getSelection().selectAllChildren(by('.cr-cd output'));note('Press Ctrl+C to copy the code.')}},
    captain:id=>run(async()=>{await soon(st.setCrew(cid,{own:id}));sure=null}),
    kick:id=>run(async()=>{const c=await soon(st.getCrew(cid)),m={...c.m};delete m[id];await soon(st.setCrew(cid,{m}));st.dropAsk(cid,id).catch(()=>{});sure=null}),
    leave:()=>run(async()=>{const id=cid,c=await soon(st.getCrew(id)),m={...c.m};delete m[me()];const left=Object.entries(m).sort((a,b)=>a[1].t.toMillis()-b[1].t.toMillis());
      if(!left.length)await soon(st.endCrew(id,await st.crewCode(id),asks.map(a=>a.id)));else await soon(st.leaveCrew(id,m,c.own===me()?left[0][0]:c.own));DO.home()}),
    report:id=>run(async()=>{const c=(crews||[]).find(x=>x.id===id);await soon(o.report(`Crew report. Name: "${String(c.name).slice(0,24)}". Crew: ${id}. Captain: ${String((c.m[c.own]||{}).n).slice(0,24)}, account ${c.own}.`));sure=null;note('Reported. The creator of Platform 12 will look at it.')}),
    drop:id=>run(async()=>{await soon(st.dropCrew(id));DO.home()})};
  const SURE={leave:c=>[Object.keys(c.m).length===1?'Leave? You are the only one in it, so the crew closes.':'Leave '+title(c)+'? Your hours this week leave with you.'+(cap()?' The member who has been here longest becomes the captain.':''),'Leave'],
    kick:(c,id)=>['Remove '+c.m[id].n+' from the crew? Their hours this week go too. If they know the code, make a new one afterwards.','Remove'],captain:(c,id)=>['Make '+c.m[id].n+' the captain? You stay in the crew, but only they can manage it.','Make captain'],
    newcode:()=>['Make a new code? The old one stops working.','New code'],report:c=>['Report '+title(c)+'? Its name and captain go to the creator of Platform 12, with your name.','Report'],drop:c=>['Remove '+title(c)+' for everybody? This can\'t be undone.','Remove crew']};
  async function look(id){if(info.has(id))return;info.set(id,null);const r=await st.getRider(id).catch(()=>null);if(r){info.set(id,r.look);draw()}}

  /* ---- drawing ---- */
  const B=(a,t,c,id,l)=>`<button type="button" class="tb${c?' go':''}" data-act="${a}"${id?` data-id="${esc(id)}"`:''}${l?` aria-label="${esc(l)}"`:''}>${t}</button>`;
  const riders=n=>n+(n===1?' rider':' riders'),place=p=>p+(p%100>10&&p%100<14?'th':['th','st','nd','rd'][p%10]||'th');
  const standing=(x,n)=>x&&x.p?`${place(x.p)} of ${n} this week, with ${o.hm(x.mins)}`:'No hours yet this week. Board the study train to get on the board.';
  function asking(k,c,id){if(!sure||sure.k!==k||(sure.id||'')!==(id||''))return'';const[t,b]=SURE[k](c,id);return`<div class="cr-q"><p>${esc(t)}</p><div>${B(k,b,1,id)}${B('off','Cancel')}</div></div>`}
  function home(t){const tw=numbers(),mine=t.find(x=>x.c.id===cid),pl=past&&past[0]&&past[0].p?past.filter(x=>x.p===1).map(x=>x.c.id):[],top=t.length?t[0].mins:0;let h='';
    if(cid&&crew)h+=`<section class="cr-my"><div class="cr-lg xl">${logo(crew.logo)}</div><div><b>${full(crew,tw)}</b><p>${standing(mine,t.length)}</p></div>${B('crew',asks.length?`Open crew (${asks.length} asking)`:'Open crew',1,cid)}</section>`;
    else if(cid||!known)h+='<p>Looking for your crew…</p>';
    else{if(ask.ask)h+=`<div class="cr-q"><p>You asked to join ${esc(ask.n||'a crew')}. You join as soon as its captain says yes.</p><div>${B('unask','Cancel request')}</div></div>`;
      h+=`<div class="cr-st"><div><h3>Start a crew</h3><p>Pick a name and build a logo. You get a code to invite up to ${MAX-1} riders.</p>${B('make','Start a crew',1)}</div><div><h3>Join with a code</h3><p>Got a code from a friend? Type it here.</p><form class="cr-f"><input class="cr-in" maxlength="8" placeholder="Code" aria-label="Crew code" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="tb">Join</button></form></div></div>`}
    h+='<h3>This week</h3>';
    h+=t.length?`<ol>${t.slice(0,50).concat(t.indexOf(mine)>=50?[mine]:[]).map(x=>`<li><button type="button" class="cr-o${x.c.id===cid?' me':''}" data-act="crew" data-id="${esc(x.c.id)}"><span class="p">${x.p||'–'}</span><span class="cr-lg">${logo(x.c.logo)}</span><span class="cr-n"><b>${full(x.c,tw)}${pl.includes(x.c.id)?'<span class="cr-w">Won last week</span>':''}</b><span>${riders(Object.keys(x.c.m||{}).length)}${x.c.id===cid?', your crew':''}</span></span><span class="h">${o.hm(x.mins)}</span><span class="cr-b"><u style="width:${top?x.mins/top*100:0}%"></u></span></button></li>`).join('')}</ol>`:'<p>No crews yet. Start the first one.</p>';
    return h+`<p class="priv" style="margin-top:16px">Hours start again every Monday. Other riders can see a crew's name, logo, members and hours. Riders hidden from the leaderboard add no hours.</p>`}
  function page(t){const x=t.find(y=>y.c.id===at);if(!x)return'<p>This crew is gone.</p><div class="cr-a">'+B('home','Back')+'</div>';
    const c=x.c,mine=at===cid&&!!crew,boss=mine&&cap(),n=Object.keys(c.m).length,l=Object.entries(c.m).map(([id,e])=>({id,e,m:adds(id,e,board,wk)})).sort((a,b)=>b.m-a.m||(b.id===c.own)-(a.id===c.own)||String(a.e.n).localeCompare(String(b.e.n))),nt=window.P12People.twins(l.map(r=>({uid:r.id,name:r.e.n})));
    let h=B('home','Back')+`<div class="cr-hd"><div class="cr-lg xl">${logo(c.logo)}</div><div><h3>${full(c,numbers())}</h3><p>${standing(x,t.length)}</p></div></div>`;
    if(boss&&asks.length)h+=`<h3>Asking to join</h3><ul class="cr-mb">${asks.map(a=>`<li><div class="pp-f">${face(a.id)}</div><div class="cr-n"><b>${esc(String(a.n).slice(0,24))}</b></div>${B('yes','Accept',1,a.id,'Accept '+a.n)}${B('no','Decline',0,a.id,'Decline '+a.n)}</li>`).join('')}</ul>`;
    h+=`<h3>${n} of ${MAX} riders</h3><ul class="cr-mb">${l.map(r=>{const hid=!(board.get(r.id)||{name:1}).name,nm=esc(String(r.e.n).slice(0,24))+(nt.has(r.id)?` <small>${nt.get(r.id)}</small>`:'');
      return`<li><div class="pp-f">${face(r.id)}</div><div class="cr-n"><b>${nm}${r.id===me()?' (you)':''}</b><span>${[r.id===c.own?'Captain':'',hid?'Hidden from the leaderboard, so no hours':r.e.wk===wk?'Joined this week':''].filter(Boolean).join('. ')}</span></div><span class="h">${o.hm(r.m)}</span>${boss&&r.id!==me()?B('sure','Make captain',0,'captain '+r.id,'Make '+r.e.n+' captain')+B('sure','Remove',0,'kick '+r.id,'Remove '+r.e.n):''}${boss?asking('captain',c,r.id)+asking('kick',c,r.id):''}</li>`}).join('')}</ul>`;
    if(mine){h+=`<h3>Invite code</h3><div class="cr-cd"><output>${esc(invite||'······')}</output>${invite?B('copy','Copy'):''}${boss?B('sure','New code',0,'newcode'):''}</div><p>Anyone with this code can join straight away, so give it only to people you know.</p>${asking('newcode',c)}`;
      if(boss)h+=`<label class="lbhide"><input type="checkbox" data-act="open"${c.open?' checked':''}>Let other riders ask to join. You decide who gets in.</label>`;
      h+=`<div class="cr-a">${boss?B('edit','Change name and logo'):''}${B('sure','Leave crew',0,'leave')}</div>${asking('leave',c)}`}
    else{const f=n>=MAX;if(!cid)h+=ask.ask===at?`<div class="cr-a">${B('unask','Cancel request')}</div>`:`<div class="cr-a">${f||!c.open||ask.ask?`<p>${f?'This crew is full.':!c.open?'This crew only takes riders with a code.':'You already asked another crew.'}</p>`:B('ask','Ask to join',1,at)}</div>`;
      h+=`<div class="cr-a">${B('sure','Report this crew',0,'report')}${o.creator()?B('sure','Remove this crew',0,'drop'):''}</div>${asking('report',c)}${asking('drop',c)}`}
    return h}
  const face=id=>{try{return window.P12People.face(id,info.get(id)||undefined)}catch(e){return''}};
  function editor(){const a=parse(edit.logo);
    V.innerHTML=B('unedit','Back')+`<div class="cr-e"><div class="cr-pv"><div class="cr-lg"></div><b></b></div><div><label for="crN">Crew name</label><input class="cr-in" id="crN" maxlength="24" autocomplete="off" placeholder="Night Owls"><div class="cr-k">${LISTS.map((l,i)=>`<h4 id="crK${i}">${LN[i]}</h4><div role="group" aria-labelledby="crK${i}">${l.map((x,j)=>`<button type="button" data-l="${i}" data-j="${j}" aria-label="${x[0]}" title="${x[0]}" aria-pressed="${a[i]===j}">${i>1?`<i style="background:${x[1]}"></i>`:`<svg viewBox="${i?'0 0 24 24':'0 0 48 48'}"><path d="${x[1]}" fill="none" stroke="currentColor" stroke-width="${i?1.8:3.5}" stroke-linecap="round" stroke-linejoin="round"/></svg>`}</button>`).join('')}</div>`).join('')}</div><div class="cr-a">${B('save',edit.id?'Save':'Start the crew',1)}</div></div></div>`;
    const i=by('#crN'),p=()=>{by('.cr-pv .cr-lg').innerHTML=logo(edit.logo);by('.cr-pv b').textContent=edit.name.trim()||'Your crew'};i.value=edit.name;p();
    i.oninput=()=>{edit.name=i.value;p()};i.onkeydown=e=>{if(e.key==='Enter')DO.save()};
    by('.cr-k').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=parse(edit.logo);v[+b.dataset.l]=+b.dataset.j;edit.logo=code(v);b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));p()}}
  function draw(){if(!isOpen||busy)return;
    if(view==='edit'){if(last!=='edit'){last='edit';editor();by('#crN').focus({preventScroll:true})}return}
    let h;if(bErr)h=`<p>${esc(bErr)}</p><div class="cr-a">${B('retry','Try again')}</div>`;else if(!crews||!board||!words)h='<p>Loading the crews…</p>';
    else{const t=table(crews,board,wk);h=view==='crew'?page(t):home(t)}
    if(h===last)return;last=h;
    /* news must not take away the focus or a half-typed code */
    const f=V.contains(document.activeElement)&&document.activeElement,k=f&&[f.dataset.act,f.dataset.id],i=by('.cr-f .cr-in'),v=i&&i.value,ic=i===f;V.innerHTML=h;const j=by('.cr-f .cr-in');if(j){j.value=v||'';j.closest('form').onsubmit=e=>{e.preventDefault();DO.code()}}
    if(ic&&j)j.focus({preventScroll:true});else if(f){const x=by('.cr-q button')||[...V.querySelectorAll('[data-act]')].find(b=>b.dataset.act===k[0]&&b.dataset.id===k[1])||V.querySelector('button');if(x)x.focus({preventScroll:true})}}
  V.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||busy)return;const{act,id}=b.dataset;
    if(act==='sure'){const[k,w]=id.split(' ');sure={k,id:w}}else if(act==='off')sure=null;else if(act==='retry')listen();else DO[act](id||at);
    const v=view;draw();if(act==='crew'||act==='home')o.box.closest('.gate2').scrollTop=0;if(v==='edit'&&act==='make')note('')});

  /* ---- opening and closing the window ---- */
  function listen(){stop();bErr='';crews=board=null;wk=o.week();const bad=e=>{bErr=denied(e)?"Crews aren't switched on yet.":"Couldn't load the crews. Check your internet.";draw()};
    offCrews=st.watchCrews((l,cached)=>{if(cached&&!l.length&&!crews)return;crews=l.filter(c=>c.m&&typeof c.name==='string');if(view==='crew'&&at){const c=crews.find(x=>x.id===at);if(c)Object.keys(c.m).forEach(look)}draw()},e=>{offCrews=null;bad(e)});
    offBoard=st.watchBoard(wk,l=>{board=new Map(l.map(r=>[r.uid,r]));draw()},e=>{offBoard=null;bad(e)});
    if(!words)o.words().then(w=>{words=w;draw()}).catch(bad);
    /* who won last week: the same sum over last week's leaderboard */
    if(!past){const lw=o.week(-1);Promise.all([st.getBoard(lw),new Promise(k=>{const t=setInterval(()=>{if(crews||!isOpen){clearInterval(t);k()}},200)})]).then(([l])=>{if(crews){past=table(crews,new Map(l.map(r=>[r.uid,r])),lw);draw()}}).catch(()=>{})}}
  function stop(){offCrews=off(offCrews);offBoard=off(offBoard)}
  function open(){isOpen=true;last='';view='home';at=edit=sure=null;note('');start();o.sync();if(past&&wk!==o.week())past=null;listen();draw()}
  function close(){if(!isOpen)return;isOpen=false;stop()}
  return{start,meta,open,close,get mine(){return crew}}}
window.P12Crews={attach,logo,table,parse,code};
})();
