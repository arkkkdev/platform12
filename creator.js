/* Platform 12: who made this. The Creator badge, the creator's profile window, and the small pop-up when the creator gets on your train.
   Everything here goes by the account id in config.js (creatorUid), never by a nickname. The database only lets an account write its own entries
   (riders/{uid}, train/{n}/{uid}, leaderboard), so another rider can take the same nickname but can't get the badge or set off the pop-up.
   Nothing new is stored or shared: the profile shows the creator's riders/{uid} record, the same one the Riders page (people.js) shows, and a creator
   who hides there is hidden here too.
   Other files ask is(uid) and badge(uid). The trains (train.js, ride-live.js) also call arrived(). All of them work without this file. */
(function(){
const ID=(window.P12_CONFIG||{}).creatorUid||'',STAY=8000,WAIT=6e4,AGAIN=6e5;/* ms: how long the pop-up stays, how long it waits for a free moment, and the pause before the same train ride shows it again */
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* The badge is a filled shape next to the name, which nobody can type into a nickname */
const chip='display:inline-block;flex:none;width:fit-content;padding:3px 7px;border-radius:5px;background:#ffb627;color:#0b0d10;font:700 11.5px/1.15 var(--F);letter-spacing:.01em;white-space:nowrap';
const css=`
p12-cr{${chip};margin-left:7px;vertical-align:.1em}
.st-tag p12-cr,.rl-tag p12-cr{display:block;margin:3px 0 4px}
.st-me li.mkr::before,.rl-l li.mkr::before{content:"Creator";${chip};order:1;margin-right:auto}.st-me li.mkr span,.rl-l li.mkr span{order:2}
.ch li.mkr>button::after{content:"Creator";${chip};margin-left:6px}
.mk-pop{position:absolute;left:50%;bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:3;width:max-content;max-width:min(400px,calc(100vw - 32px));box-sizing:border-box;display:flex;align-items:center;gap:14px;padding:12px 20px 12px 12px;border-radius:12px;background:rgba(10,12,16,.95);border:1px solid #ffb627;color:#f1f0ec;pointer-events:none;opacity:0;transform:translate(-50%,16px);transition:opacity .35s,transform .35s}
.mk-pop.on{opacity:1;transform:translate(-50%,0)}
.mk-pop svg{flex:none;display:block;width:52px;height:52px;border-radius:50%}
.mk-pop div{min-width:0}.mk-pop b{display:block;font:600 16px/1.3 var(--F);overflow-wrap:anywhere}.mk-pop p{margin:3px 0 0;font:400 14px/1.4 var(--F);color:#ffcf6e}
@media(max-width:900px){.mk-pop{bottom:calc(152px + env(safe-area-inset-bottom,0px))}}
@media(prefers-reduced-motion:reduce){.mk-pop{transition:none;transform:translate(-50%,0)}}
.mk-by{display:inline-flex;align-items:center;gap:9px;min-height:44px;margin:6px 0 0 -4px;padding:4px 10px 4px 4px;border:0;border-radius:22px;background:none;color:#d5d7da;font:500 14px/1.3 var(--F);text-align:left;cursor:pointer}
.mk-by[hidden]{display:none}.mk-by:hover{background:rgba(255,255,255,.1);color:#fff}.mk-by b{font-weight:600;color:#f1f0ec}.mk-by svg{display:block;width:32px;height:32px;border-radius:50%}
.mk-row{display:flex;width:100%;align-items:center;gap:14px;margin:0 0 16px;padding:12px 16px 12px 14px;border:1px solid rgba(255,182,39,.55);border-radius:8px;background:rgba(255,182,39,.08);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.mk-row[hidden]{display:none}.mk-row:hover{background:rgba(255,182,39,.16)}.mk-row svg{flex:none;display:block;width:44px;height:44px;border-radius:50%}.mk-row>span:nth-child(2){flex:1;min-width:0}.mk-row b{display:block;font-size:15.5px;overflow-wrap:anywhere}.mk-row small{font-size:13.5px;color:var(--mut)}.mk-row>span:last-child{font-weight:600;white-space:nowrap}
button.mk-n{padding:0;border:0;background:none;cursor:pointer;min-height:24px;vertical-align:middle}button.mk-n:hover p12-cr{filter:brightness(1.12)}
#mkG .card{background:#101317;width:min(520px,100%)}
.mk-h{display:flex;align-items:center;gap:20px;margin:4px 0 18px}.mk-h .pp-f{width:96px;height:96px}.mk-h .pp-f.on::after{right:5px;bottom:5px;width:18px;height:18px}
.mk-h>div:last-child{min-width:0}.mk-h h2{margin:0;font-size:26px;line-height:1.2;overflow-wrap:anywhere;padding-right:20px}.mk-h p{margin:8px 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:14.5px;color:#d5d7da}.mk-h p12-cr{margin:0}
.mk-d{margin:0 0 18px;border-top:1px solid var(--ln)}.mk-d div{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid var(--ln);font-size:14.5px}.mk-d dt{color:var(--mut);white-space:nowrap}.mk-d dd{margin:0;text-align:right;font-weight:500}
.mk-t{margin:0 0 16px;font-size:14.5px;line-height:1.5;color:#d5d7da}.mk-a{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mk-a .tb{color:var(--ink);min-height:46px}.mk-a .wide{grid-column:1/-1}.mk-a .go{background:var(--am);border-color:var(--am);color:#0b0d10;font-weight:600}
.mk-a h3{grid-column:1/-1;margin:8px 0 0;font-size:14px;font-weight:600}
@media(max-width:480px){.mk-h{gap:14px}.mk-h .pp-f{width:72px;height:72px}.mk-h h2{font-size:22px}}
`;
if(!document.getElementById('mkCss')){const s=$('style');s.id='mkCss';s.textContent=css;document.head.appendChild(s)}
const is=id=>!!ID&&id===ID;
/* nothing at all for anybody else, so callers can always add it after a name */
const badge=id=>is(id)?'<p12-cr title="Made Platform 12">Creator</p12-cr>':'';
const face=look=>{try{return window.P12Avatar.face(ID,look||'')}catch(e){return''}};

/* ---- on a train ----
   v: the creator's entry on the train {n: name, a: avatar}. busy(): something else has the rider's attention, such as a card, a talk or a Ghost Hour. here(): they are still on board.
   Returns whether the pop-up will come, so the train can leave out its usual line. A dropped connection that comes back doesn't show it twice. */
let last=-1e9;
function arrived(root,v,busy,here){const t0=performance.now();if(t0-last<AGAIN)return false;last=t0;
  const go=()=>{if(!root.isConnected||!here())return;if(document.hidden||busy()||root.querySelector('.st-tip.on')){if(performance.now()-t0<WAIT)setTimeout(go,500);return}
    const p=$('div','mk-pop',`${face(v.a)}<div><b>${esc(String(v.n||'The creator').slice(0,24))} got on your train</b><p>The creator of Platform 12 is riding with you.</p></div>`);
    p.setAttribute('role','status');root.appendChild(p);requestAnimationFrame(()=>requestAnimationFrame(()=>p.classList.add('on')));
    const off=()=>{clearInterval(w);p.classList.remove('on');setTimeout(()=>p.remove(),400)},t=performance.now(),w=setInterval(()=>{if(performance.now()-t>STAY||busy())off()},250)};
  go();return true}

/* ---- the profile ----
   o = {store, box: the window's body, title: where the title screen's button goes, menu: the button in Settings, me: ()=>{uid, name, look, days, since}, people: from people.js, friend: the same as in people.js, join('study' | 'ride')} */
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const WORD={none:'Add friend',sent:'Friend request sent',ask:'Accept friend request',ok:'Message'};
function attach(o){
  let r=null,at=0,err=false,isOpen=false,started=false,shown='';
  const mine=()=>is(o.me().uid),P=o.people;
  const name=()=>r&&typeof r.name==='string'&&r.name?r.name.slice(0,24):'';
  const by=$('button','mk-by');by.type='button';by.hidden=true;by.dataset.open='mkG';o.title.appendChild(by);
  /* on the Riders page, over the list */
  const row=$('button','mk-row');row.type='button';row.hidden=true;row.dataset.open='mkG';P.top(row);
  async function load(){at=Date.now();try{r=await o.store.getRider(ID)||{};err=false}catch(e){err=true}draw()}
  /* once an account is signed in: without one the database doesn't answer */
  function start(){if(started||!ID)return;started=true;o.menu.hidden=false;load()}
  function draw(){const n=name(),f=face(r&&r.look);
    by.hidden=!started||!r;row.hidden=by.hidden;
    if(r){const h=`${f}<span>Made by <b>${esc(n||'the creator')}</b>. See ${n?'their':'the'} profile</span>`;if(by.dataset.k!==h){by.dataset.k=h;by.innerHTML=h}
      const g=`${f}<span><b>${esc(n||'The creator')}${n?badge(ID):''}</b><small>${n?'Made Platform 12':'Made Platform 12, and is hidden right now'}</small></span><span>See profile</span>`;if(row.dataset.k!==g){row.dataset.k=g;row.innerHTML=g}}
    if(!isOpen)return;
    const self=mine(),on=!!n&&P.here(r),B=(a,t,c,x)=>`<button type="button" class="tb ${c||''}" data-act="${a}"${x||''}>${t}</button>`;let h;
    if(!r)h=`<h2 id="mkT">The creator of Platform 12</h2><p class="mk-t" style="margin-top:12px">${err?"Couldn't load the profile. Check your internet.":'Loading the profile…'}</p>${err?`<div class="mk-a">${B('again','Try again','wide')}</div>`:''}`;
    else{const fr=self?'':o.friend.state(ID),d=[['Right now',n?P.when(r)+(on&&P.moods[r.mood]?'. '+P.moods[r.mood]:''):''],['Riding since',/^\d{4}-(0[1-9]|1[0-2])$/.test(r.since||'')&&n?MON[+r.since.slice(5)-1]+' '+r.since.slice(0,4):''],['Login streak',n&&r.days>0?r.days+(r.days===1?' day':' days'):'']].filter(x=>x[1]);
      const hi=!self&&n&&P.canGreet()&&fr!=='blocked';
      h=`<div class="mk-h"><div class="pp-f${on?' on':''}">${f}</div><div><h2 id="mkT">${esc(n||'The creator')}</h2><p>${badge(ID)}<span>Made Platform 12</span></p></div></div>
${d.length?`<dl class="mk-d">${d.map(x=>`<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>`:''}
<p class="mk-t">${self?(n?'This is your profile, as other riders see it. Your name, avatar and status come from the Riders page.':'You are hidden on the Riders page, so riders see only this much. Untick Hide me there to show your name and avatar.'):n?'The Creator badge is only ever on this account. Anyone else who says they made Platform 12 did not.':'They are not showing their profile right now.'}</p>
<div class="mk-a">${self?B('avatar','Change your avatar','',' data-avatar')+B('riders','Open Riders','',' data-open="ppG"'):
  (on&&(r.at==='study'||r.at==='ride')?B('join',r.at==='study'?'Get on the study train too':'Get on The Ride too','wide go'):'')+(n&&WORD[fr]?B('friend',WORD[fr],'wide',fr==='sent'?' disabled':''):'')+(hi?`<h3>${P.cool(ID)?'You said hi. You can again in a few minutes':'Say hi'}</h3>${Object.entries(P.hi).map(([k,v])=>B('hi',`<span aria-hidden="true">${v[0]}</span> ${v[1]}`,'',` data-k="${k}"${P.cool(ID)?' disabled':''}`)).join('')}`:'')}</div>`}
    if(h===shown)return;shown=h;const a=o.box.contains(document.activeElement)&&document.activeElement.dataset;o.box.innerHTML=h;
    if(a&&a.act){const x=[...o.box.querySelectorAll('button:not(:disabled)')].find(b=>b.dataset.act===a.act&&b.dataset.k===a.k)||o.box.parentNode.querySelector('[data-shut]');if(x)x.focus({preventScroll:true})}}
  o.box.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
    if(a==='again'){err=false;draw();load()}
    else if(a==='join')o.join(r.at);
    else if(a==='hi'){P.greet(ID,b.dataset.k,name()).then(draw);draw()}
    else if(a==='friend'){const s=o.friend.state(ID);if(s==='none'){b.disabled=true;await o.friend.add(ID,name())}else if(s==='ask')await o.friend.accept(ID);else if(s==='ok')return o.friend.open(ID);draw()}});
  setInterval(()=>{if(!isOpen||document.hidden)return;if(Date.now()-at>6e4)load();else draw()},5000);
  return{start,open(){isOpen=true;shown='';draw();if(Date.now()-at>2e4||err)load()},close(){isOpen=false}}}
window.P12Creator={is,badge,arrived,attach};
})();
