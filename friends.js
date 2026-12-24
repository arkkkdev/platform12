/* Platform 12: Friends, with private chat. An add-on for index.html: P12Friends.attach({...}) (see the end of this file).
   friends/{a_b} in Firestore is one friendship, a and b being the two account ids in order:
     {u: [a, b], by: who asked, st: 'ask' | 'ok', t, n: {id: name}, lt: time of the last message, lf: who sent it}
   friends/{a_b}/msgs/{id} is one message: {f: who, m: text, t}. Only those two riders can open either, and messages only once both said yes.
   users/{uid}/blocks/{other} is the rider's own block list. The rules for all of it are in firestore.friends.rules.
   Riders are likely students who don't know each other. So: no chat until both agree, no links or contact details, swear words are starred
   (the same filter as the trains' chat, train.js), and removing, blocking and reporting are two presses away. Removing a friend deletes the chat.
   The rider's private meta/friends document: {read: {a_b: ms, read up to here}, shut: true means nobody can ask}. */
(function(){
const LINE=300,GAP=1200,PAGE=50,DAY=864e5;/* longest message, ms between two, messages loaded at a time. The rules have the same length and a gap of 1000 */
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=`
#frG .card{width:min(940px,100%)}
.fr{display:grid;grid-template-columns:310px minmax(0,1fr);height:clamp(320px,calc(100vh - 290px),560px);border:1px solid var(--ln);border-radius:8px;overflow:hidden}
.fr-l{overflow:auto;border-right:1px solid var(--ln);padding-bottom:8px}
.fr-l h3{margin:0;padding:14px 14px 6px;font-size:13px;font-weight:600;color:var(--mut)}
.fr-l ul{list-style:none;margin:0;padding:0}.fr-l .pp-f{width:42px;height:42px}
.fr-r{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;padding:9px 14px}.fr-r .fr-n{flex:1}
.fr-o{display:flex;align-items:center;gap:12px;width:100%;padding:9px 14px;min-height:60px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.fr-o:hover{background:rgba(255,255,255,.05)}.fr-o[aria-current=true]{background:rgba(255,182,39,.13)}
.fr-n{min-width:0}.fr-o .fr-n{flex:1}.fr-n b{display:block;font-size:15px;font-weight:600;line-height:1.3;overflow-wrap:anywhere}.fr-n span{display:block;font-size:13px;color:var(--mut)}.fr-n .on{color:#7fe3a8}
.fr-r .fr-a{display:flex;gap:6px;flex-basis:100%;padding-left:54px}.fr .tb{color:var(--ink);min-height:44px}.fr .tb.go{background:var(--am);border-color:var(--am);color:#0b0d10;font-weight:600}
.fr-e{margin:0;padding:14px;font-size:14px;line-height:1.5;color:var(--mut)}.fr-e .tb{display:block;margin-top:12px}
.fr-c{display:flex;flex-direction:column;min-width:0;min-height:0}
.fr-h{display:flex;align-items:center;gap:12px;padding:9px 12px 9px 14px;border-bottom:1px solid var(--ln)}.fr-h .pp-f{width:38px;height:38px}.fr-h .fr-n{flex:1}.fr-back{display:none}
.fr-m{padding:12px 14px;border-bottom:1px solid var(--ln);background:rgba(255,255,255,.04)}.fr-m p{margin:0 0 10px;font-size:14px;line-height:1.5}.fr-m div{display:flex;flex-wrap:wrap;gap:8px}
.fr-g{flex:1;min-height:0;overflow:auto;margin:0;padding:14px;list-style:none;display:flex;flex-direction:column;gap:4px;outline-offset:-2px}
.fr-g>:first-child{margin-top:auto}
.fr-g li{max-width:78%;width:fit-content;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.09);font-size:15px;line-height:1.4;overflow-wrap:anywhere}
.fr-g li .tb{display:block;margin:8px 0 2px}.fr-g li.me{align-self:flex-end;background:#5a4413}.fr-g li.wait{opacity:.6}
.fr-g .d{align-self:center;background:none;padding:10px 0 4px;font-size:12.5px;color:var(--mut)}.fr-g .more{align-self:center;background:none;padding:0}
.fr-g time{float:right;margin:5px 0 0 10px;font-size:11.5px;color:#b9bcc0}
.fr-s{margin:8px 0 0;min-height:21px;font-size:14px;color:#ffcf6e}
.fr-f{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--ln)}
.fr-f input{flex:1;min-width:0;font:inherit;font-size:16px;padding:9px 12px;min-height:44px;border-radius:6px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:var(--ink)}
.fr-ah{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:12px 14px;border-bottom:1px solid var(--ln)}.fr-ah h3{margin:0;margin-right:auto;font-size:16px;font-weight:600}.fr-ah .dsearch{width:180px;min-height:44px}
.fr-al{flex:1;min-height:0;overflow:auto;list-style:none;margin:0;padding:6px 0}.fr-al .pp-f{width:42px;height:42px}
.fr-p{margin:4px 0 0;font-size:12.5px;line-height:1.5;color:var(--mut)}
.fr-u{margin:4px 0 0;font-size:13.5px;color:var(--mut)}.fr-u summary{min-height:44px;display:flex;align-items:center;cursor:pointer}.fr-u ul{list-style:none;margin:0;padding:0}.fr-u li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 0;max-width:420px}.fr-u .tb{color:var(--ink);min-height:44px}
.fr-pill{top:calc(env(safe-area-inset-top,0px) + 96px);min-height:48px;padding:8px 18px}.fr-pill b{display:inline}
.fr-pill svg{flex:none;width:22px;height:22px;fill:none;stroke:var(--am);stroke-width:1.8;stroke-linecap:round}
@media(min-width:701px){.fr:not(.chat) [data-act=find]{display:none}}
@media(max-width:820px){.fr-pill{top:calc(env(safe-area-inset-top,0px) + 78px)}}
@media(max-width:700px){.fr{grid-template-columns:minmax(0,1fr);height:clamp(340px,calc(100dvh - 230px),640px)}.fr-l{border-right:0}.fr:not(.chat):not(.find) .fr-c,.fr.chat .fr-l,.fr.find .fr-l{display:none}.fr-back{display:block}
 .fr-h{flex-wrap:wrap;gap:8px}.fr-h .fr-n{flex:1 1 calc(100% - 240px)}.fr-h [data-act=battle],.fr-h [data-act=visit],.fr-h [data-act=join]{order:1;flex:1 1 auto;padding:0 8px;white-space:nowrap}}
`;

/* o = {store, box: the window's body, btn: the top bar button, title: the title screen, me: ()=>{uid, name}, learn(riders, true) and streak(uid) from streak.js, onTitle(), free(): nothing else is open,
        show(): opens the window, words: ()=>promise of {tidy, contact, soften}, mute(uid, on), changed(): something on the Riders page may differ,
        report(text)->promise, join('study' | 'ride'), carriage(code): get on a private carriage, visit({uid, name}): their apartment (apartment.js), toast(text, big, tag), sound()} */
function attach(o){
  let S={read:{},shut:false},ready=false,on=false,isOpen=false,rows=[],loaded=false,err='',cur=null,ask='',msgs=null,msgErr='',lim=PAGE,offMsgs=null,words=null,sentAt=-1e9,busy=false,seen=new Set(),first=true,saveT=0,infoAt=0,all=[],offFr=null,started=false,began=0,slow=false,people=null,pErr='',pAt=0,pBusy=false,find=false,q='';
  const blocked=new Map(),info=new Map(),drafts=new Map(),wait=new Set();
  if(!document.getElementById('frCss')){const s=$('style');s.id='frCss';s.textContent=css;document.head.appendChild(s)}
  const ms=t=>t&&t.toMillis?t.toMillis():0,me=()=>o.me().uid,other=r=>r.u[0]===me()?r.u[1]:r.u[0],pair=id=>[me(),id].sort().join('_');
  const row=id=>rows.find(r=>r.id===pair(id)),pals=()=>rows.filter(r=>r.st==='ok'),asks=()=>rows.filter(r=>r.st==='ask'&&r.by!==me()),sent=()=>rows.filter(r=>r.st==='ask'&&r.by===me());
  const raw=id=>{const r=row(id),i=info.get(id);return String((r&&r.n&&r.n[id])||(i&&i.name)||blocked.get(id)||'A rider').slice(0,24)};
  /* two friends may share a nickname: they get the same small numbers as on the Riders page */
  const name=id=>{const t=window.P12People.twins(rows.map(r=>({uid:other(r),name:raw(other(r))})));return raw(id)+(t.has(id)?' '+t.get(id):'')};
  const fresh=r=>ready&&r.st==='ok'&&r.lf&&r.lf!==me()&&ms(r.lt)>(S.read[r.id]||0);
  const denied=e=>!!e&&e.code==='permission-denied';

  /* ---- my own notes: what I have read, and whether riders can ask me ---- */
  const keep=()=>o.store.set('meta','friends',{read:S.read,shut:S.shut});
  function meta(m){m=m||{};const r={...(m.read||{})};for(const k in S.read)r[k]=Math.max(r[k]||0,S.read[k]);S={read:r,shut:ready&&saveT?S.shut:!!m.shut};
    const was=ready;ready=true;draw();count();if(!was&&loaded)news()}
  function mark(r){const t=ms(r.lt);if(!ready||!t||t<=(S.read[r.id]||0))return;S.read[r.id]=t;clearTimeout(saveT);saveT=setTimeout(flush,2500)}
  function flush(){if(!saveT)return;clearTimeout(saveT);saveT=0;const ids=new Set(rows.map(r=>r.id));if(loaded)for(const k in S.read)if(!ids.has(k))delete S.read[k];keep().catch(()=>{})}
  addEventListener('pagehide',flush);
  /* The list, the blocks and the rider's own notes load side by side: none of them may keep the others waiting. */
  function start(){if(started)return;started=true;pl.hidden=false;watch();blocks()}
  function blocks(){o.store.listBlocks().then(l=>{l.forEach(b=>{blocked.set(b.uid,String(b.n||'').slice(0,24));o.mute(b.uid,true)});if(l.length){sift();draw();count();o.changed()}}).catch(()=>setTimeout(blocks,3e4))}
  const sift=()=>{rows=all.filter(r=>!blocked.has(other(r)))};
  function watch(){if(offFr)offFr();loaded=slow=false;err='';began=Date.now();
    offFr=o.store.watchFriends((l,cached)=>{if(cached&&!l.length&&!loaded)return;/* "nothing" from a page that hasn't reached the database yet isn't an answer */
      const was=new Map(rows.map(r=>[r.id,r.st]));on=loaded=true;slow=false;err='';all=l.filter(r=>Array.isArray(r.u)&&r.u.length===2);sift();
      const n=o.me().name;rows.forEach(r=>{if(n&&r.n&&r.n[me()]&&r.n[me()]!==n&&!wait.has(r.id+n)){wait.add(r.id+n);o.store.setFriend(r.id,{['n.'+me()]:n}).catch(()=>{})}
        if(was.get(r.id)==='ask'&&r.st==='ok'&&r.by===me())tell(name(other(r))+' is now your friend',r.id+'ok')});
      if(cur&&!(row(cur)&&row(cur).st==='ok'))leave(row(cur)?'':'You are not friends with this rider any more, so the chat is gone.');
      sent().concat(asks()).forEach(r=>look(other(r)));draw();count();if(ready)news();o.changed()},
      e=>{offFr=null;loaded=true;err=denied(e)?"Friends aren't switched on yet.":"Couldn't load your friends. Check your internet.";draw();o.changed()})}
  /* a list that doesn't come is asked for again, and the rider is told */
  setInterval(()=>{if(!started||loaded||document.hidden)return;const t=Date.now()-began;if(t>25e3){watch();slow=true}else if(t>8e3&&!slow){slow=true;draw()}},1000);

  /* ---- telling the rider ---- */
  function count(){const n=pals().filter(fresh).length+asks().length;[o.btn,pl].forEach(b=>{const x=b.querySelector('.pp-n');x.hidden=!n;x.textContent=n>9?'9+':n;x.setAttribute('aria-label',n+' new')});
    const t=n?(asks().length?'Someone wants to be friends':'You have a new message'):'Add friends and chat';if(pl.querySelector('small').textContent!==t)pl.querySelector('small').textContent=t}
  const later=[];
  function tell(t,k){if(seen.has(k))return;seen.add(k);later.push(t);say()}
  /* whatever arrives during a ride, or while another window is open, waits until the rider is back */
  function say(){if(!later.length||!o.free())return;o.sound();o.toast(later.length===1?later[0]:later.length+' new things in Friends',true,'💬');later.length=0}
  setInterval(say,4000);
  function news(){const l=[];asks().forEach(r=>l.push([raw(other(r))+' wants to be friends',r.id+ms(r.t)]));pals().filter(fresh).forEach(r=>{peek(r);l.push(['New message from '+name(other(r)),r.id+ms(r.lt)])});
    const nw=l.filter(x=>!seen.has(x[1]));if(isOpen){nw.forEach(x=>seen.add(x[1]));if(nw.length&&!first)o.sound()}
    else if(first&&nw.length>1){nw.forEach(x=>seen.add(x[1]));later.push('You have '+nw.length+' new things in Friends');say()}else nw.forEach(x=>tell(x[0],x[1]));first=false}
  /* a new message may be a challenge to a quiz battle (battle.js), which can't wait until the chat is opened */
  const peeked=new Set();
  function peek(r){const k=r.id+ms(r.lt),id=other(r);if(!o.battle||!o.store.lastMsg||peeked.has(k)||!ms(r.lt)||Date.now()-ms(r.lt)>5*6e4)return;peeked.add(k);
    o.store.lastMsg(r.id).then(m=>{if(m&&m.f===id&&!blocked.has(id))o.battle.fromFriend(id,name(id),String(m.m),ms(m.t))}).catch(()=>{})}
  async function look(id,again){if(info.has(id)&&!again)return;info.set(id,info.get(id)||{});const r=await o.store.getRider(id).catch(()=>null);if(r){info.set(id,r);o.learn([{...r,uid:id}]);draw()}}

  /* the riders this person could add, shown next to the friends list */
  async function crowd(){if(pBusy)return;pBusy=true;pErr='';pAt=Date.now();let t;
    try{const l=await Promise.race([o.store.listRiders(),new Promise((k,no)=>{t=setTimeout(()=>no(new Error('slow')),1e4)})]);people=l.filter(r=>r.name&&typeof r.name==='string'&&typeof r.seen==='number'&&r.uid!==me());people.forEach(r=>info.set(r.uid,r));o.learn(people)}
    catch(e){if(!people)pErr="Couldn't load the other riders."}clearTimeout(t);pBusy=false;draw()}

  /* ---- asking, answering, removing, blocking ---- */
  const state=id=>{if(blocked.has(id))return'blocked';if(!on)return'';const r=row(id);return!r?'none':r.st==='ok'?'ok':r.by===me()?'sent':'ask'};
  async function add(id,nm){if(wait.has(id))return;wait.add(id);info.set(id,{...(info.get(id)||{}),name:nm});draw();
    try{await o.store.askFriend(id,o.me().name);o.sound();o.toast('Friend request sent to '+nm,true)}
    catch(e){o.toast(denied(e)?nm+" can't get friend requests right now.":"Couldn't send that. Check your internet.",true)}wait.delete(id);o.changed();draw()}
  async function yes(id){const r=row(id);if(!r||wait.has(id))return;wait.add(id);const nm=raw(id);
    try{await o.store.setFriend(r.id,{st:'ok',t:o.store.now(),['n.'+me()]:o.me().name});o.sound();if(isOpen)talk(id);else o.toast('You and '+nm+' are friends now',true)}catch(e){note("Couldn't save that. Try again.")}wait.delete(id);o.changed();draw()}
  async function remove(id){const r=row(id);if(!r)return true;try{await o.store.endFriend(r.id,r.st==='ok');return true}catch(e){note(denied(e)&&!row(id)?'':"Couldn't do that. Check your internet and try again.");return!row(id)}}
  /* the block goes first: from then on they can't ask again, even if removing fails */
  async function block(id){const nm=raw(id);try{await o.store.setBlock(id,{t:Date.now(),n:nm})}catch(e){note("Couldn't block them. Check your internet and try again.");return false}
    blocked.set(id,nm);o.mute(id,true);await remove(id);rows=rows.filter(r=>r.id!==pair(id));if(cur===id)leave('');count();draw();o.changed();return true}
  async function unblock(id){try{await o.store.setBlock(id,null)}catch(e){note("Couldn't unblock them. Try again.");return}blocked.delete(id);o.mute(id,false);draw();o.changed()}
  /* the last things they wrote go to the creator as feedback, because the creator can't open the chat from the site */
  async function report(id){const l=(msgs||[]).filter(m=>m.f===id).slice(-8).map(m=>String(m.m)),h=`Private chat report: ${raw(id)}. Their account: ${id}. They wrote: `;let t='';
    for(const m of l.reverse()){const x='"'+m.slice(0,160)+'"';if((h+x+' '+t).length>495)break;t=x+(t?' '+t:'')}
    try{await o.report(h+(t||'(no messages)'))}catch(e){note("Couldn't send the report. Try again.");return}
    const nm=raw(id);if(await block(id))note('Reported and blocked '+nm+'. The creator of Platform 12 will see your report.')}

  /* ---- one chat ---- */
  function talk(id){const r=row(id);if(!r||r.st!=='ok')return;stopMsgs();cur=id;find=false;ask='';msgs=null;msgErr='';lim=PAGE;note('');shell();listen();look(id,true);draw();
    if(matchMedia('(min-width:701px)').matches)by('.fr-f input').focus({preventScroll:true});else by('.fr-back').focus({preventScroll:true});
    if(!words)o.words().then(w=>{words=w;drawMsgs()}).catch(()=>{msgErr="Couldn't load the chat. Check your internet and open it again.";drawMsgs()})}
  function listen(){const id=cur;if(offMsgs)offMsgs();offMsgs=o.store.watchMsgs(pair(id),lim,l=>{if(cur!==id)return;msgs=l;msgErr='';drawMsgs()},e=>{offMsgs=null;if(cur!==id)return;msgErr=denied(e)?'':"Couldn't load the chat. Check your internet and open it again.";drawMsgs()})}
  function stopMsgs(){if(offMsgs){offMsgs();offMsgs=null}const i=by('.fr-f input');if(cur&&i)drafts.set(cur,i.value)}
  function leave(t){stopMsgs();cur=null;ask='';msgs=null;shell();note(t);draw()}
  /* an invite to a private carriage (carriage.js), sent from the train. The rules allow one message a second in each chat */
  const invite=(id,t)=>{const r=row(id);if(!r||r.st!=='ok')return Promise.reject(new Error('not friends'));return o.store.sendMsg(r.id,t)};
  async function send(){const i=by('.fr-f input'),id=cur;if(!words||busy||!id)return;const t=words.tidy(i.value,LINE),at=performance.now();if(!t)return;
    if(words.contact(t)){note("Links, phone numbers, emails and usernames can't be sent here.");return}
    if(at-sentAt<GAP){note('One moment. You are sending too quickly.');return}
    busy=true;sentAt=at;i.value='';note('');
    try{await o.store.sendMsg(pair(id),t)}catch(e){if(cur===id&&!i.value)i.value=t;note(denied(e)?"That message wasn't accepted. Wait a moment and try again.":"Couldn't send that. Check your internet.")}
    finally{busy=false}}

  /* ---- drawing ---- */
  const by=q=>o.box.querySelector(q);
  function note(t){by('.fr-s').textContent=t||''}
  /* the flame (login streak, streak.js) and the face are extras: if one fails, the list must still show */
  const fl=id=>{try{return(window.P12Creator?window.P12Creator.badge(id):'')+window.P12Login.flame(o.streak(id))}catch(e){return''}};/* and the Creator badge (creator.js) */
  const face=id=>{try{return window.P12People.face(id,(info.get(id)||{}).look)}catch(e){return''}};
  const here=id=>{const i=info.get(id);return!!(i&&i.name&&Math.abs(Date.now()-i.seen)<36e4)};
  const where=id=>{const i=info.get(id)||{};return here(id)?i.at==='study'?'On the study train now':i.at==='ride'?'On The Ride now':'Here now':'Not here right now'};
  o.box.innerHTML=`<div class="fr"><div class="fr-l"></div><div class="fr-c"></div></div>
<p class="fr-s" role="status"></p>
<p class="fr-p">Only you and your friend can open a chat on this site. Messages are kept in Platform 12's database, which its creator runs, until one of you removes the other. If you report someone, the creator sees what they wrote.</p>
<details class="fr-u"><summary>Requests and blocked riders</summary><label class="lbhide"><input type="checkbox" class="fr-shut">Don't let anyone send me friend requests</label><ul></ul></details>`;
  /* the right side is built when a chat opens or closes, so typing is never interrupted by news */
  function shell(){const c=by('.fr-c'),id=cur;by('.fr').classList.toggle('chat',!!id);by('.fr').classList.toggle('find',!id&&find);
    if(!id){c.innerHTML='<div class="fr-ah"><button type="button" class="tb fr-back" data-act="unfind">Back</button><h3>Add friends</h3><input class="dsearch" placeholder="Search names" aria-label="Search riders to add"></div><ul class="fr-al"></ul>';
      const i=by('.fr-ah input');i.value=q;i.oninput=()=>{q=i.value.trim().toLowerCase();drawAdd()};drawAdd();return}
    c.innerHTML=`<div class="fr-h"><button type="button" class="tb fr-back" data-act="back">Back</button><div class="pp-f">${face(id)}</div><div class="fr-n"><b></b><span></span></div>${o.battle?'<button type="button" class="tb" data-act="battle">Quiz battle</button>':''}${o.visit?'<button type="button" class="tb" data-act="visit">Visit home</button>':''}<button type="button" class="tb" data-act="join" hidden>Get on too</button><button type="button" class="tb" data-act="menu" aria-expanded="false">Options</button></div>
<div class="fr-m" hidden></div><ol class="fr-g" role="log" tabindex="0" aria-label="Messages"></ol>
<form class="fr-f"><input maxlength="${LINE}" placeholder="Write a message" autocomplete="off" enterkeyhint="send"><button class="tb go">Send</button></form>`;
    by('.fr-f input').value=drafts.get(id)||'';by('.fr-f').onsubmit=e=>{e.preventDefault();send()};head()}
  const ADD={none:'Add friend','':'Add friend',sent:'Request sent',ask:'Accept'};
  function drawAdd(){const L=by('.fr-al');if(!L)return;let h='';const again='<button type="button" class="tb" data-act="again">Try again</button>';
    if(!people)h=`<li class="fr-e">${pErr?esc(pErr)+' Check your internet.'+again:'Looking for other riders…'}</li>`;
    else{const tw=window.P12People.twins(people.concat([{uid:me(),name:o.me().name}])),l=people.filter(r=>!blocked.has(r.uid)&&state(r.uid)!=='ok'&&(!q||r.name.toLowerCase().includes(q))).sort((x,y)=>here(y.uid)-here(x.uid)||y.seen-x.seen).slice(0,100);
      h=l.map(r=>{const id=esc(r.uid),k=state(r.uid),nm=esc(r.name.slice(0,24)+(tw.has(r.uid)?' '+tw.get(r.uid):''));return`<li class="fr-r"><div class="pp-f${here(r.uid)?' on':''}">${face(r.uid)}</div><div class="fr-n"><b>${nm}${fl(r.uid)}</b><span${here(r.uid)?' class="on"':''}>${where(r.uid)}</span></div><button type="button" class="tb${k==='ask'?' go':''}" data-act="${k==='ask'?'yes':'add'}" data-id="${id}" aria-label="${ADD[k]}: ${nm}"${k==='sent'||!k||wait.has(r.uid)?' disabled':''}>${ADD[k]}</button></li>`}).join('')
        ||`<li class="fr-e">${q?'No rider with that name.':people.length?'Everyone listed here is already your friend or blocked.':'Nobody else is listed yet. Riders appear here after they open Platform 12, unless they hide themselves.'}</li>`}
    if(L.dataset.k===h)return;L.dataset.k=h;const f=L.contains(document.activeElement)&&document.activeElement.dataset.id;L.innerHTML=h;if(f){const x=[...L.querySelectorAll('button')].find(e=>e.dataset.id===f&&!e.disabled)||by('.fr-ah input');x.focus({preventScroll:true})}}
  function head(){if(!cur||!by('.fr-h'))return;const nm=name(cur),h=by('.fr-h');h.querySelector('b').innerHTML=esc(nm)+fl(cur);const s=h.querySelector('.fr-n span');s.textContent=where(cur);s.className=here(cur)?'on':'';h.querySelector('.pp-f').innerHTML=face(cur);
    by('.fr-f input').setAttribute('aria-label','Message to '+nm);h.querySelector('[data-act=join]').hidden=!(here(cur)&&/^(study|ride)$/.test(info.get(cur).at))}
  const MENU={menu:['',[['ask-remove','Remove friend'],['ask-block','Block'],['ask-report','Report']]],
    'ask-remove':['Remove NAME? Your chat is deleted for both of you.',[['remove','Remove',1],['menu-off','Cancel']]],
    'ask-block':["Block NAME? Your chat is deleted for both of you, and they can't send you friend requests. You also won't see or hear them in the train chats, or get their greetings.",[['block','Block',1],['menu-off','Cancel']]],
    'ask-report':['Report NAME? The last things they wrote to you go to the creator of Platform 12, with your name. They are blocked, and your chat is deleted.',[['report','Report and block',1],['menu-off','Cancel']]]};
  function menu(k,focus){ask=k;const m=by('.fr-m');if(!m)return;m.hidden=!k;by('[data-act=menu]').setAttribute('aria-expanded',!!k);if(!k){m.innerHTML='';if(focus)by('[data-act=menu]').focus();return}
    const[t,l]=MENU[k];m.innerHTML=(t?`<p>${esc(t.replace('NAME',()=>name(cur)))}</p>`:'')+'<div>'+l.map(([a,x,go])=>`<button type="button" class="tb${go?' go':''}" data-act="${a}">${x}</button>`).join('')+'</div>';m.querySelector('button').focus()}
  const time=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
  const day=t=>{const a=new Date(t).toDateString();return a===new Date().toDateString()?'Today':a===new Date(Date.now()-DAY).toDateString()?'Yesterday':new Date(t).toLocaleDateString([],{day:'numeric',month:'long'})};
  let shownFor='';
  function drawMsgs(){const g=by('.fr-g');if(!g||!cur)return;
    if(msgErr||!msgs||!words){g.innerHTML=`<li class="d">${esc(msgErr||'Opening the chat…')}</li>`;return}
    const nw=shownFor!==cur,low=nw||g.scrollHeight-g.scrollTop-g.clientHeight<60,top=g.scrollHeight-g.scrollTop,last=msgs[msgs.length-1];shownFor=cur;let d='',h=msgs.length>=lim?'<li class="more"><button type="button" class="tb" data-act="more">Show earlier messages</button></li>':'';
    if(!msgs.length)h=`<li class="d">You and ${esc(name(cur))} are friends. Say hi! Never share where you live, your passwords or your contact details.</li>`;
    /* checked again here, because the sender's own page can't be trusted */
    msgs.forEach(m=>{const mine=m.f===me(),t=ms(m.t)||Date.now(),x=words.tidy(m.m,LINE);if(!x||(!mine&&words.contact(x)))return;const k=day(t);if(k!==d){d=k;h+=`<li class="d">${esc(k)}</li>`}
      const inv=!mine&&o.carriage&&window.P12Carriage?window.P12Carriage.find(x):'';
      h+=`<li class="${mine?'me':''}${m.wait?' wait':''}">${esc(words.soften(x))}${inv?`<button type="button" class="tb go" data-act="carriage" data-code="${inv}">Get on</button>`:''}${!mine&&o.battle&&o.battle.codeIn(x)&&Date.now()-t<15*6e4?`<button type="button" class="tb go fr-b" data-act="take" data-code="${o.battle.codeIn(x)}">Join the battle</button>`:''}<time>${m.wait?'Sending…':esc(time(t))}</time></li>`});
    g.innerHTML=h;g.scrollTop=low||(last&&last.wait)?1e6:g.scrollHeight-top;seenNow()}
  function seenNow(){const r=cur&&row(cur);if(r&&isOpen&&!document.hidden&&msgs&&fresh(r)){mark(r);draw();count()}}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else seenNow()});
  let last='';
  function draw(){if(!isOpen)return;head();drawAdd();const r=cur&&row(cur);if(r&&msgs&&!document.hidden&&fresh(r)){mark(r);count()}
    const L=by('.fr-l'),b=(id,a,t,c)=>`<button type="button" class="tb${c?' go':''}" data-act="${a}" data-id="${esc(id)}" aria-label="${t}: ${esc(name(id))}"${wait.has(id)?' disabled':''}>${t}</button>`;let h='';
    const again='<button type="button" class="tb" data-act="retry">Try again</button>';
    if(err)h=`<p class="fr-e">${esc(err)}${again}</p>`;else if(!loaded)h=slow?`<p class="fr-e">Your friends are taking a while to load. Check your internet.${again}</p>`:'<p class="fr-e">Looking for your friends…</p>';
    else{const a=asks(),s=sent(),p=pals().sort((x,y)=>fresh(y)-fresh(x)||here(other(y))-here(other(x))||(ms(y.lt)||ms(y.t))-(ms(x.lt)||ms(x.t)));
      if(a.length)h+=`<h3>Wants to be friends</h3><ul>${a.map(r=>{const id=other(r);return`<li class="fr-r"><div class="pp-f">${face(id)}</div><div class="fr-n"><b>${esc(name(id))}${fl(id)}</b></div><div class="fr-a">${b(id,'yes','Accept',1)}${b(id,'no','Decline')}${b(id,'no-block','Block')}</div></li>`}).join('')}</ul>`;
      h+=`<h3>${p.length?p.length+(p.length===1?' friend':' friends'):'Your friends'}</h3>`;
      h+=p.length?`<ul>${p.map(r=>{const id=other(r),n=fresh(r);return`<li><button type="button" class="fr-o" data-act="talk" data-id="${esc(id)}" aria-current="${cur===id}"><div class="pp-f${here(id)?' on':''}">${face(id)}</div><div class="fr-n"><b>${esc(name(id))}${fl(id)}</b><span${here(id)||n?' class="on"':''}>${n?'New message':where(id)}</span></div>${n?'<span class="pp-n" aria-hidden="true">!</span>':''}</button></li>`}).join('')}</ul>`:'<p class="fr-e">No friends yet. Press Add friend next to someone you know. You can chat once they accept.</p>';
      if(s.length)h+=`<h3>Waiting for an answer</h3><ul>${s.map(r=>{const id=other(r);return`<li class="fr-r"><div class="pp-f">${face(id)}</div><div class="fr-n"><b>${esc(name(id))}${fl(id)}</b></div>${b(id,'no','Cancel')}</li>`}).join('')}</ul>`}
    h+=`<p class="fr-e" style="padding-top:8px"><button type="button" class="tb" data-act="find" style="margin:0">Add friends</button></p>`;
    if(h!==last){last=h;const f=L.contains(document.activeElement)&&document.activeElement.dataset,y=L.scrollTop;L.innerHTML=h;L.scrollTop=y;if(f){const x=[...L.querySelectorAll('button')].find(e=>e.dataset.act===f.act&&e.dataset.id===f.id)||L.querySelector('button');if(x)x.focus({preventScroll:true})}}
    by('.fr-shut').checked=S.shut;by('.fr-shut').disabled=!ready;const u=by('.fr-u ul'),k=[...blocked].map(([id])=>`<li><span>${esc(raw(id))}</span><button type="button" class="tb" data-act="unblock" data-id="${esc(id)}" aria-label="Unblock ${esc(raw(id))}">Unblock</button></li>`).join('');if(u.dataset.k!==k){u.dataset.k=k;u.innerHTML=k}}
  o.box.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,id=b.dataset.id||cur;
    if(a==='talk')talk(id);else if(a==='back'){leave('');const x=[...o.box.querySelectorAll('[data-act=talk]')].find(q=>q.dataset.id===id);if(x)x.focus()}
    else if(a==='yes')yes(id);else if(a==='no'){b.disabled=true;await remove(id);b.disabled=false}
    else if(a==='no-block'){b.disabled=true;const nm=raw(id);if(await block(id))note(nm+' is blocked. You can undo it under Requests and blocked riders.');b.disabled=false}
    else if(a==='unblock'){b.disabled=true;await unblock(id);b.disabled=false}
    else if(a==='menu')menu(ask?'':'menu',true);else if(a==='menu-off')menu('',true);else if(a.startsWith('ask-'))menu(a);
    else if(a==='more'){lim+=PAGE;listen()}
    else if(a==='find'){if(cur)leave('');find=true;shell();by('.fr-ah input').focus({preventScroll:true})}
    else if(a==='unfind'){find=false;shell();const x=by('[data-act=find]');if(x)x.focus()}
    else if(a==='add'){const p=(people||[]).find(r=>r.uid===id);if(p)add(id,p.name.slice(0,24))}
    else if(a==='retry'){watch();draw()}
    else if(a==='again'){crowd();drawAdd()}
    else if(a==='join')o.join(info.get(cur).at);else if(a==='carriage')o.carriage(b.dataset.code);else if(a==='battle')o.battle.show();else if(a==='visit')o.visit({uid:cur,name:name(cur)});else if(a==='take')o.battle.join(b.dataset.code);
    else if(a==='remove'||a==='block'||a==='report'){o.box.querySelectorAll('.fr-m button').forEach(x=>x.disabled=true);const nm=raw(id);
      if(a==='remove'){if(await remove(id)){if(cur===id)leave('');note(nm+' is no longer your friend.')}}else if(a==='block'){if(await block(id))note(nm+' is blocked. You can undo it under Requests and blocked riders.')}else await report(id);
      o.box.querySelectorAll('.fr-m button').forEach(x=>x.disabled=false)}});
  by('.fr-shut').addEventListener('change',async e=>{const v=e.target.checked;e.target.disabled=true;S.shut=v;try{await keep()}catch(x){S.shut=!v;note("Couldn't save that. Try again.")}e.target.disabled=false;draw()});

  /* ---- opening and closing the window ---- */
  function open(id){isOpen=true;last='';later.length=0;note('');if(id&&state(id)==='ok')talk(id);else{cur=null;ask='';find=false;q='';shell();draw()}
    if(Date.now()-pAt>3e4)crowd();if(!started||err)start(),err&&watch();
    if(Date.now()-infoAt>6e4){infoAt=Date.now();pals().slice(0,60).forEach(r=>look(other(r),true))}}
  setInterval(()=>{if(isOpen&&!document.hidden&&Date.now()-infoAt>12e4){infoAt=Date.now();pals().slice(0,60).forEach(r=>look(other(r),true))}},5000);
  function close(){if(!isOpen)return;stopMsgs();cur=null;msgs=null;shownFor='';isOpen=false;flush()}
  const pl=$('button','pn pp-pill fr-pill','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H11l-4 4v-4H4z"/></svg><span><b>Friends</b><span class="pp-n" hidden></span><br><small></small></span>');pl.type='button';pl.hidden=true;pl.dataset.open='frG';o.title.appendChild(pl);
  return{pals:()=>pals().map(r=>{const id=other(r);return{id,name:name(id),look:(info.get(id)||{}).look,here:here(id),where:where(id)}}),refresh:()=>pals().slice(0,60).forEach(r=>look(other(r),true)),send:(id,t)=>o.store.sendMsg(pair(id),t),start,meta,open,close,state,add,accept:yes,unblock,invite,face,list:()=>pals().map(r=>{const id=other(r);return{uid:id,name:name(id),here:here(id),face:face(id)}}),get ready(){return on}}}
window.P12Friends={attach};
})();
