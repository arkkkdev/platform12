/* Platform 12: flashcards. An add-on for index.html: P12Cards.attach({...}) (see attach below).
   Ready-made cards are in cards/{subject}.txt: "# n" starts chapter n (counted from 0, the order of syllabus.js), then one card a line, "front :: back".
   x^2, x^{ab}, x_1 and x_{ab} are drawn raised or lowered. A card is known by its chapter and its front, so correcting an answer keeps
   everybody's progress, and changing a question makes it a new card.
   The rider's private meta/cards-{subject} document holds only what differs from that: {p: {card: "box,due,wrong,right,at,first"}, own: {id: {c, f, b, t} | 0 once deleted}}.
   due and first are day numbers, at is in minutes. Only changed cards are sent, and merged, so two devices don't undo each other.

   A card moves up a box each time it is known and comes back after GAP[box] days. A miss sends it back to the first box, and it returns a few
   cards later until it is known. Cards missed often wait half as long. Before an exam no wait is longer than half the days left. */
(function(){
const GAP=[0,1,3,7,14,30,60],ROUND=20,NEW=10,OFTEN=2,KNOWN=3,MAXOWN=400;
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C='[\\p{L}\\p{N}°+−*-]',UP=new RegExp('\\^(?:\\{([^{}]*)\\}|('+C+'))','gu'),LOW=new RegExp('(?<![_\\s])_(?:\\{([^{}]*)\\}|('+C+'))','gu'),LOWB=/(?<![_\s])_\{([^{}]*)\}/gu;
/* a rider's own card may well say my_name, so there only x_{ab} is lowered */
const rich=(s,own)=>{const up=(_,a,b)=>'<sup>'+low(a??b)+'</sup>',low=x=>own?x.replace(LOWB,'<sub>$1</sub>'):x.replace(LOW,(_,a,b)=>'<sub>'+(a??b)+'</sub>');return low(esc(s).replace(UP,up)).replace(/\n/g,'<br>')};
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
const many=(n,w)=>n+' '+w+(n===1?'':'s');
const css=`
.fc{position:fixed;inset:0;z-index:16;display:grid;place-items:center;padding:16px;background:rgba(4,6,9,.8);color:var(--ink)}
.fc-c{position:relative;display:flex;flex-direction:column;width:min(860px,100%);height:min(680px,calc(100vh - 32px));height:min(680px,calc(100dvh - 32px));border-radius:12px;background:#101317;border:1px solid rgba(255,255,255,.14);box-shadow:0 30px 80px rgba(0,0,0,.6);overflow:hidden}
.fc-h{display:flex;align-items:flex-end;gap:12px;padding:22px 72px 16px 28px}.fc-h>div{flex:1}
.fc-h .kick{font:400 12px/1.4 var(--J);color:var(--am);letter-spacing:.08em}
.fc-h h2{margin:4px 0 0;font-size:26px;font-weight:600;line-height:1.2;text-wrap:balance;outline:0}
.fc-bk{display:inline-block;min-height:32px;padding:0;border:0;background:none;color:#c4c7cc;font-size:14px;cursor:pointer}.fc-bk:hover{color:var(--ink);text-decoration:underline}
.fc-x{position:absolute;right:14px;top:14px;z-index:1;width:44px;height:44px;border:0;border-radius:8px;background:none;color:var(--mut);font-size:16px;cursor:pointer}.fc-x:hover{color:var(--ink);background:rgba(255,255,255,.08)}
.fc-b{flex:1;min-height:0;overflow:auto;padding:0 28px 24px;overscroll-behavior:contain}
.fc sup,.fc sub{font-size:.7em;line-height:0}
.fc-t{display:flex;align-items:center;gap:18px;padding:18px 20px;border-radius:10px;background:#1b2027}.fc-t>b{font:600 46px/1 var(--F);color:var(--am);min-width:1.1em;text-align:center}
.fc-t div{flex:1}.fc-t strong{display:block;font-size:18px;font-weight:600}.fc-t span{display:block;margin-top:3px;font-size:14px;line-height:1.45;color:#c4c7cc}
.fc-t+.fc-t{margin-top:10px;padding:13px 20px}.fc-t+.fc-t>b{font-size:28px;min-width:1.8em;color:#ff8f7d}.fc-t+.fc-t strong{font-size:16px}
.fc .btn.am{background:var(--am)}.fc .btn{flex:none}
.fc h3{margin:24px 0 6px;font-size:15px;font-weight:600}
.fc-l{list-style:none;margin:0;padding:0}.fc-l li+li{border-top:1px solid var(--ln)}
.fc-l .r{display:grid;grid-template-columns:34px minmax(0,1fr) 150px 92px;align-items:center;gap:14px;width:100%;min-height:58px;padding:9px 10px;border:0;border-radius:8px;background:none;text-align:left;cursor:pointer}
.fc-l .r:hover{background:rgba(255,255,255,.06)}.fc-l .r b{font-size:16px;font-weight:600;line-height:1.35}
.fc-l .r>i{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#f6f5f1;color:#111;border:4px solid var(--c);font:700 13px/1 var(--F)}.fc-l .r>i.n{border:0;background:rgba(255,255,255,.09);color:var(--ink);font-weight:600}
.fc-p{font-size:13px;color:#b5b8bd}.fc-p u{display:block;height:5px;margin-top:5px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}.fc-p u s{display:block;height:100%;background:var(--c,var(--am))}
.fc-d{font-size:14px;text-align:right;color:#b5b8bd}.fc-d.on{color:var(--am);font-weight:600}
.fc .nt{margin:20px 0 0;font-size:13px;line-height:1.5;color:#a3a6ab}
.fc-k{padding:13px 0}.fc-k .q{font-size:16px;font-weight:600;line-height:1.45;overflow-wrap:anywhere}.fc-k .a{margin-top:4px;font-size:15px;line-height:1.55;color:#d5d7da;overflow-wrap:anywhere}
.fc-k .m{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin-top:6px;font-size:13px;color:#a3a6ab}.fc-k .m .bad{color:#ff8f7d}
.fc-m{min-height:32px;padding:0;border:0;background:none;color:#c4c7cc;font-size:13px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.fc-m:hover{color:#fff}
.fc-f{display:grid;gap:8px;margin:4px 0 14px;padding:16px;border-radius:10px;background:#1b2027}.fc-f label{font-size:14px;font-weight:600}
.fc-f textarea{width:100%;min-height:64px;padding:10px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.22);background:#0b0d10;color:var(--ink);font:16px/1.45 var(--F);resize:vertical}.fc-f p{margin:0;font-size:13px;color:#a3a6ab}
.fc-r{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.fc-s{display:flex;flex-direction:column;height:100%;min-height:300px}
.fc-g{display:flex;align-items:center;gap:14px;font-size:14px;color:#b5b8bd}.fc-g u{flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}.fc-g u s{display:block;height:100%;background:var(--am);transition:width .3s}
.fc-card{flex:1;min-height:190px;display:flex;flex-direction:column;margin:14px 0;padding:18px 24px 22px;border:0;border-top:6px solid var(--c);border-radius:10px;background:#f6f5f1;color:#14171b;text-align:left;overflow:auto;cursor:pointer;outline-offset:3px}
.fc-card.on{cursor:default}.fc-card .w{font-size:13px;color:#5b6068}
.fc-card .q{margin:auto 0;padding:14px 0;font-size:27px;font-weight:600;line-height:1.35;text-align:center;text-wrap:balance;overflow-wrap:anywhere}
.fc-card.on .q{margin:12px 0 0;padding:0 0 14px;font-size:18px;border-bottom:1px solid rgba(0,0,0,.16)}
.fc-card .a{margin:auto 0;padding:14px 0;font-size:23px;line-height:1.5;text-align:center;text-wrap:pretty;overflow-wrap:anywhere;animation:fcIn .22s ease-out}
.fc-card.long .q{font-size:22px}.fc-card.long.on .q{font-size:17px}.fc-card.long .a{font-size:19px}
@keyframes fcIn{from{opacity:0;transform:translateY(8px)}}
.fc-a{display:grid;grid-template-columns:1fr 1fr;gap:12px}.fc-a.one{grid-template-columns:1fr}
.fc-a button{min-height:58px;padding:8px 12px;border:0;border-radius:10px;font-size:17px;font-weight:600;line-height:1.25;cursor:pointer}.fc-a small{display:block;font-size:13px;font-weight:400;opacity:.85}
.fc-a .no{background:#5c2620;color:#ffe3dd}.fc-a .no:hover{background:#713029}.fc-a .ok{background:#1d5a3a;color:#dcffea}.fc-a .ok:hover{background:#246d47}.fc-a .sh{background:var(--am);color:#0b0d10}.fc-a .sh:hover{filter:brightness(1.08)}
.fc kbd{display:inline-block;min-width:22px;margin-left:8px;padding:1px 6px;border-radius:5px;background:rgba(0,0,0,.28);font:600 12px/19px var(--F);text-align:center}
.fc-u{display:flex;justify-content:space-between;min-height:32px;margin-top:8px}
.fc-e{padding:20px 0 4px;text-align:center}.fc-e b{display:block;font-size:56px;line-height:1.1;font-weight:600;color:var(--am)}.fc-e p{margin:6px auto 0;max-width:46ch;font-size:16px;line-height:1.5;color:#d5d7da}.fc-e+.fc-r{justify-content:center;margin:20px 0 6px}
.fc-row{display:flex;align-items:center;gap:10px}
@media(max-width:640px){.fc{padding:0;place-items:stretch}.fc-c{width:100%;height:100vh;height:100dvh;border:0;border-radius:0}
 .fc-h{padding:calc(16px + env(safe-area-inset-top,0px)) 60px 12px 18px}.fc-h h2{font-size:22px}.fc-x{top:calc(8px + env(safe-area-inset-top,0px));right:8px}.fc-b{padding:0 18px calc(18px + env(safe-area-inset-bottom,0px))}
 .fc-t{flex-wrap:wrap;padding:16px}.fc-t>.btn{width:100%}.fc-l .r{grid-template-columns:34px minmax(0,1fr) auto;gap:4px 12px;padding:10px 0}.fc-l .r>i{grid-row:1/3}.fc-l .r>.fc-d{grid-area:1/3}.fc-l .r>.fc-p{grid-area:2/2/3/4}
 .fc-card{padding:14px 18px 18px}.fc-card .q{font-size:22px}.fc-card .a{font-size:19px}.fc-card.long .q{font-size:19px}.fc-card.long .a{font-size:17px}}
@media(max-height:520px) and (min-width:561px){.fc{padding:0;place-items:stretch}.fc-c{width:100%;height:100vh;height:100dvh;border:0;border-radius:0}.fc-h{padding:8px 64px 6px 20px}.fc-h .kick{display:none}.fc-h h2{font-size:18px;margin:0}.fc-x{top:2px}.fc-b{padding:0 20px 10px}.fc-s{min-height:0}.fc-card{min-height:110px;margin:8px 0;padding:10px 18px}.fc-card .q,.fc-card .a{font-size:19px;padding:6px 0}.fc-a button{min-height:46px}.fc-a small,.fc-u{display:none}}
@media(pointer:coarse){.fc kbd,.fcT kbd{display:none}}
@media(prefers-reduced-motion:reduce){.fc-card .a{animation:none}.fc-g u s{transition:none}}
`;

/* o = {store, uid(), lines(): the rider's subjects as {id, name, b: badge letters, c: colour, exam, ch: [{n}]}, day(): today as a day number, daysTo(date), ready(),
   ticked(chapter id), done(chapter id), toast, sound(ok), report(text), behind(on): make the page behind inert, train(): on the study train now, changed(): counts moved} */
function attach(o){
  const files={},base={},pend={};let who=null,root=null,from=null,view=null,S=null,timer=0,loading=null,ver='',relock=false;
  if(!document.getElementById('fcCss')){const s=$('style');s.id='fcCss';s.textContent=css;document.head.appendChild(s)}

  /* ---- ready-made cards ---- */
  const parse=(sid,t)=>{let c='';const l=[];for(const x of t.split('\n')){const h=/^# (\d+)/.exec(x);if(h){c=sid+'-'+(+h[1]+1);continue}const i=x.indexOf(' :: ');if(i>0)l.push({k:hash(c+'|'+x.slice(0,i)),c,sid,f:x.slice(0,i),b:x.slice(i+4).trim()})}return l};
  /* a subject without a file simply has no ready-made cards yet. Anything else that goes wrong is tried again */
  const load=()=>loading||(loading=Promise.all(o.lines().filter(s=>!files[s.id]).map(s=>fetch('cards/'+s.id+'.txt?v='+VER).then(r=>r.ok?r.text():r.status===404?'':Promise.reject(new Error(r.status))).then(t=>{files[s.id]=parse(s.id,t)}))).then(()=>{loading=null;moved()},e=>{loading=null;throw e}));

  /* ---- the rider's own progress ---- */
  const key=()=>'p12cards:'+o.uid(),empty=()=>({p:{},own:{}});
  const at=v=>+String(v).split(',')[4]||0,ownAt=v=>v&&v.t||0;
  function keep(){try{const l=Object.keys(pend);if(l.length)localStorage.setItem(key(),JSON.stringify(pend));else localStorage.removeItem(key())}catch(e){}}
  function meta(m){if(who!==o.uid()){who=o.uid();[base,pend].forEach(x=>Object.keys(x).forEach(k=>delete x[k]));try{Object.assign(pend,JSON.parse(localStorage.getItem(key())||'{}'))}catch(e){}}
    Object.keys(m).forEach(id=>{const x=/^cards-([a-z]+)$/.exec(id);if(x)base[x[1]]={p:m[id].p||{},own:m[id].own||{}}});
    /* what another device saved later wins over what is still waiting here */
    for(const s in pend){const q=pend[s],b=base[s]||empty();q.p=q.p||{};q.own=q.own||{};for(const k in q.p)if(at(b.p[k])>=at(q.p[k]))delete q.p[k];for(const k in q.own)if(b.own[k]!==undefined&&(b.own[k]===0||ownAt(b.own[k])>=ownAt(q.own[k]))&&q.own[k]!==0)delete q.own[k];if(!Object.keys(q.p).length&&!Object.keys(q.own).length)delete pend[s]}
    keep();if(Object.keys(pend).length)later();moved()}
  function put(sid,kind,k,v){const q=pend[sid]||(pend[sid]=empty());q[kind][k]=v;keep();later()}
  const later=()=>{clearTimeout(timer);timer=setTimeout(flush,8000)};
  function flush(){clearTimeout(timer);if(!o.ready())return;for(const s in pend){const body=JSON.parse(JSON.stringify(pend[s]));
    o.store.merge('meta','cards-'+s,body).then(()=>{const q=pend[s],b=base[s]||(base[s]=empty());for(const kind of['p','own'])for(const k in body[kind]){b[kind]={...b[kind],[k]:body[kind][k]};if(q&&JSON.stringify(q[kind][k])===JSON.stringify(body[kind][k]))delete q[kind][k]}
      if(q&&!Object.keys(q.p).length&&!Object.keys(q.own).length)delete pend[s];keep()},()=>{timer=setTimeout(flush,60000)})}}
  addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});

  const get=(sid,kind,k)=>{const q=pend[sid];return q&&k in q[kind]?q[kind][k]:base[sid]&&base[sid][kind][k]};
  /* {box, due, w: times missed, r: times known, first} or null for a card never seen */
  const prog=c=>{const v=get(c.sid,'p',c.k);if(!v)return null;const a=String(v).split(',').map(Number);return{box:a[0],due:a[1],w:a[2],r:a[3],first:a[5]}};
  const owns=sid=>{const all={...(base[sid]||empty()).own,...(pend[sid]||empty()).own};return Object.keys(all).filter(k=>all[k]).map(k=>({k,sid,c:all[k].c,f:all[k].f,b:all[k].b,t:all[k].t,own:true})).sort((a,b)=>a.t-b.t)};
  const deck=(sid,cid)=>[...(files[sid]||[]),...owns(sid)].filter(c=>!cid||c.c===cid);
  const line=sid=>o.lines().find(s=>s.id===sid);
  const isDue=c=>{const p=prog(c);return!!p&&p.due<=o.day()},isOften=c=>{const p=prog(c);return!!p&&p.w>=OFTEN&&p.box<KNOWN},isKnown=c=>{const p=prog(c);return!!p&&p.box>=2};
  const every=()=>o.lines().flatMap(s=>deck(s.id));
  const hard=(a,b)=>{const x=prog(a),y=prog(b);return y.w-x.w||x.due-y.due};

  function mark(c,ok){const d=o.day(),p=prog(c)||{box:0,due:d,w:0,r:0,first:d},fresh=!prog(c);let{box,due,w,r}=p;
    if(!ok){box=0;due=d;w++}
    else{r++;if(fresh)box=2;else if(p.due<=d)box=Math.min(GAP.length-1,box+1);
      if(fresh||p.due<=d){let g=GAP[box];if(w>OFTEN)g=Math.ceil(g/2);const s=line(c.sid),e=s&&s.exam?o.daysTo(s.exam):null;if(e>1)g=Math.min(g,Math.max(1,Math.floor(e/2)));due=d+g}}
    put(c.sid,'p',c.k,[box,due,w,r,Math.floor(Date.now()/6e4),p.first].join(','));return due-d}

  /* ---- what to go through ---- */
  /* new cards come from chapters the rider has started, and the next chapter of each subject, one subject after another */
  function fresh(n){const day=o.day(),seen=every().filter(c=>{const p=prog(c);return p&&p.first===day}).length;n=Math.min(n,NEW-seen);if(n<=0)return[];
    const q=o.lines().map(s=>{const ids=s.ch.map((_,i)=>s.id+'-'+(i+1)),next=ids.find(i=>!o.done(i));return deck(s.id).filter(c=>!prog(c)&&(c.own||c.c===next||o.ticked(c.c)))}).filter(l=>l.length),out=[];
    while(out.length<n&&q.some(l=>l.length))q.forEach(l=>{if(l.length&&out.length<n)out.push(l.shift())});return out}
  function daily(){const due=every().filter(isDue).sort(hard),l=due.slice(0,ROUND);return{due:due.length,list:l.concat(fresh(ROUND-l.length))}}
  const pick=l=>{const due=l.filter(isDue).sort(hard),nw=l.filter(c=>!prog(c)),r=due.concat(nw);return(r.length?r:shuffle(l.slice())).slice(0,ROUND)};
  const shuffle=l=>{for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};

  let sum=null;/* for the row in the Today panel */
  function moved(){const l=o.lines();if(l.length&&l.every(s=>files[s.id])){const d=daily();sum={due:d.due,fresh:d.list.length-Math.min(d.due,ROUND),n:d.due||d.list.length}}else sum=null;const v=JSON.stringify(sum);if(v!==ver){ver=v;o.changed()}}

  /* ---- the window ---- */
  const q=s=>root.querySelector(s);
  function build(){root=$('div','fc','<div class="fc-c"><button class="fc-x" type="button" aria-label="Close flashcards">✕</button><div class="fc-h"><div></div></div><div class="fc-b"></div></div>');root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','fcT');document.body.appendChild(root);
    root.onclick=e=>{if(e.target===root&&!S&&!q('.fc-f'))return close();const b=e.target.closest('[data-f]');if(b)act(b.dataset.f,b)};q('.fc-x').onclick=close}
  const head=(k,h,back)=>{q('.fc-h>div').innerHTML=(back?`<button type="button" class="fc-bk" data-f="back">← ${esc(back)}</button>`:`<div class="kick">${k}</div>`)+`<h2 id="fcT" tabindex="-1">${esc(h)}</h2>`};
  const body=h=>{const b=q('.fc-b');b.innerHTML=h;b.scrollTop=0},focus=()=>q('#fcT').focus({preventScroll:true});
  const bar=l=>{const k=l.filter(isKnown).length;return `<span class="fc-p">${l.length?`${k} of ${l.length} known<u><s style="width:${k/l.length*100}%"></s></u>`:'No cards yet'}</span>`};
  const dueTx=l=>{const n=l.filter(isDue).length;return n?`<span class="fc-d on">${n} to review</span>`:`<span class="fc-d">${l.some(c=>!prog(c))?l.filter(c=>!prog(c)).length+' new':l.length?'Up to date':''}</span>`};

  function home(){S=null;view={n:'home'};const d=daily(),of=every().filter(isOften),n=d.due||d.list.length;head('単語帳 · FLASHCARDS','Flashcards');
    body(`<div class="fc-t"><b>${n}</b><div><strong>${d.due?`card${n===1?'':'s'} to review today`:n?`new card${n===1?'':'s'} for today`:'Nothing left for today'}</strong><span>${n?'Cards you know wait longer each time. Cards you miss come back sooner.':'Come back tomorrow, or pick a subject and keep going.'}</span></div>${n?'<button class="btn am" type="button" data-f="daily">Start</button>':''}</div>
     ${of.length?`<div class="fc-t"><b>${of.length}</b><div><strong>You keep getting ${of.length===1?'this one':'these'} wrong</strong><span>They stay here until you know them well.</span></div><button class="btn ghost" type="button" data-f="often">Practise</button></div>`:''}
     <h3>Your subjects</h3><ul class="fc-l">${o.lines().map(s=>{const l=deck(s.id);return `<li><button type="button" class="r" style="--c:${s.c}" data-f="sub:${s.id}"><i>${esc(s.b)}</i><b>${esc(s.name)}</b>${bar(l)}${dueTx(l)}</button></li>`}).join('')}</ul>
     <p class="nt">Claude wrote the ready-made cards to match your syllabus. Check anything that looks different in your textbook, and press "Something wrong?" on that card. You can add your own cards in every chapter.</p>`);focus()}

  function subject(sid){S=null;const s=line(sid);if(!s)return home();view={n:'sub',sid};const l=deck(sid);head('',s.name,'All subjects');
    body(`${l.length?`<div class="fc-r"><button class="btn am" type="button" data-f="run:${sid}">Study ${esc(s.name)}</button><span class="fc-p">${l.filter(isKnown).length} of ${l.length} known</span></div>`:`<p style="margin:0;color:#d5d7da">There are no ready-made cards for ${esc(s.name)} yet. Open a chapter to add your own.</p>`}
     <h3>Chapters</h3><ul class="fc-l">${s.ch.map((c,i)=>{const x=deck(sid,sid+'-'+(i+1));return `<li><button type="button" class="r" style="--c:${s.c}" data-f="ch:${sid}-${i+1}"><i class="n">${i+1}</i><b>${esc(c.n)}</b>${bar(x)}${dueTx(x)}</button></li>`}).join('')}</ul>`);focus()}

  const split=cid=>{const i=cid.lastIndexOf('-');return[cid.slice(0,i),+cid.slice(i+1)-1]};
  function chapter(cid,form){S=null;const[sid,i]=split(cid),s=line(sid);if(!s||!s.ch[i])return home();view={n:'ch',cid,sid};const l=deck(sid,cid);head('',s.ch[i].n,s.name);
    const ed=form&&form!==true?l.find(c=>c.k===form):null;
    const f=form?`<form class="fc-f"><label for="fcF">Question or word</label><textarea id="fcF" maxlength="200">${ed?esc(ed.f):''}</textarea><label for="fcB">Answer</label><textarea id="fcB" maxlength="600">${ed?esc(ed.b):''}</textarea><p>Type x^2 for a power and H_{2}O for a low number. Only you see your own cards.</p><div class="fc-r"><button class="btn am" type="submit">${ed?'Save changes':'Add card'}</button><button class="btn ghost" type="button" data-f="ch:${cid}">${ed?'Cancel':'Done'}</button></div></form>`:'';
    const row=c=>{if(ed&&c.k===ed.k)return `<li>${f}</li>`;const p=prog(c);return `<li class="fc-k"><div class="q">${rich(c.f,c.own)}</div><div class="a">${rich(c.b,c.own)}</div><div class="m"><span${p&&isOften(c)?' class="bad"':''}>${!p?'New':isOften(c)?`Missed ${p.w} times`:p.due<=o.day()?'To review':p.due-o.day()===1?'Back tomorrow':`Back in ${p.due-o.day()} days`}</span>${c.own?`<span>Your card</span><button type="button" class="fc-m" data-f="edit:${c.k}">Edit</button><button type="button" class="fc-m" data-f="del:${c.k}">Delete</button>`:''}</div></li>`};
    body(`<div class="fc-r">${l.length?`<button class="btn am" type="button" data-f="run:${cid}">Study ${many(Math.min(ROUND,pick(l).length),'card')}</button>`:''}${form?'':`<button class="btn ghost" type="button" data-f="add">Add your own card</button>`}</div>
     ${form&&!ed?'<div style="height:12px"></div>'+f:''}${l.length?`<h3>${many(l.length,'card')} in this chapter</h3><ul class="fc-l">${l.map(row).join('')}</ul>`:form?'':'<p style="margin:18px 0 0;color:#d5d7da">No cards here yet. Add the first one: a word, a formula or a date you keep forgetting.</p>'}`);
    const fm=q('form');if(fm){fm.onsubmit=e=>{e.preventDefault();const a=q('#fcF').value.trim(),b=q('#fcB').value.trim();if(!a||!b){o.toast('Write both sides of the card');(a?q('#fcB'):q('#fcF')).focus();return}
        if(!ed&&owns(sid).length>=MAXOWN){o.toast(`You can have up to ${MAXOWN} cards of your own in a subject`);return}
        put(sid,'own',ed?ed.k:'o'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),{c:cid,f:a.slice(0,200),b:b.slice(0,600),t:Date.now()});flush();o.toast(ed?'Card saved':'Card added');chapter(cid,!ed);moved()};
      q('#fcF').focus()}else focus()}

  /* ---- one round ---- */
  function run(list,name){if(!list.length)return home();S={q:list.slice(),n:list.length,name,on:false,miss:new Map(),last:null,back:view};draw()}
  const when=d=>d<=0?'today':d===1?'tomorrow':'in '+d+' days';
  function draw(){const c=S.q[0];if(!c)return end();const s=line(c.sid)||{},[,i]=split(c.c),ch=s.ch&&s.ch[i],done=S.n-S.q.length,p=prog(c);head('',S.name,'Stop here');
    body(`<div class="fc-s"><div class="fc-g"><span>${done} of ${S.n} done</span><u><s style="width:${done/S.n*100}%"></s></u></div>
     <div class="fc-card${S.on?' on':''}${c.f.length>90||c.b.length>130?' long':''}" style="--c:${s.c}" tabindex="-1" data-f="flip"><span class="w">${esc(s.name||'')}${ch?' · '+esc(ch.n):''}${S.miss.has(c.k)?' · Once more':p&&isOften(c)?' · You often miss this':''}</span><div class="q">${rich(c.f,c.own)}</div>${S.on?`<div class="a" role="status">${rich(c.b,c.own)}</div>`:''}</div>
     ${S.on?`<div class="fc-a"><button type="button" class="no" data-f="no">Didn't know it<kbd>1</kbd><small>See it again in a moment</small></button><button type="button" class="ok" data-f="ok">Knew it<kbd>2</kbd><small>${S.miss.has(c.k)?'Back tomorrow':'See it again later'}</small></button></div>`:`<div class="fc-a one"><button type="button" class="sh" data-f="flip">Show the answer<kbd>Space</kbd></button></div>`}
     <div class="fc-u">${S.last?'<button type="button" class="fc-m" data-f="undo">Undo last answer</button>':'<span></span>'}${S.on&&!c.own?'<button type="button" class="fc-m" data-f="wrong">Something wrong?</button>':''}</div></div>`);
    q('.fc-card').focus({preventScroll:true})}
  function answer(ok){if(!S||!S.on)return;const c=S.q[0];S.last={q:S.q.slice(),miss:new Map(S.miss),c,was:get(c.sid,'p',c.k)};S.q.shift();mark(c,ok);
    if(!ok){S.miss.set(c.k,c);S.q.splice(Math.min(3,S.q.length),0,c)}
    o.sound(ok);S.on=false;draw();moved()}
  function undo(){const l=S&&S.last;if(!l)return;/* a card seen for the first time goes back to "due today, never missed" */
    const v=l.was?l.was.split(','):[0,o.day(),0,0,0,o.day()];v[4]=Math.floor(Date.now()/6e4);put(l.c.sid,'p',l.c.k,v.join(','));S.q=l.q;S.miss=l.miss;S.last=null;S.on=true;draw();moved()}
  function end(){const n=S.n,m=[...S.miss.values()],k=n-m.length,b=S.back;S=null;view={n:'end',back:b};flush();const d=daily(),left=d.due||d.list.length;head('単語帳 · FLASHCARDS','Round finished');
    body(`<div class="fc-e"><b>${k} / ${n}</b><p>${k===n?'You knew every one of them. They will wait a little longer next time.':`known the first time. ${m.length===1?'The one you missed comes':'The '+m.length+' you missed come'} back tomorrow.`}</p></div>
     <div class="fc-r">${left?`<button class="btn am" type="button" data-f="daily">Another round (${Math.min(ROUND,left)})</button>`:''}<button class="btn ghost" type="button" data-f="back">${b&&b.sid?'Back to '+esc((line(b.sid)||{}).name||'subject'):'All flashcards'}</button></div>
     ${m.length?`<h3>Worth another look</h3><ul class="fc-l">${m.map(c=>`<li class="fc-k"><div class="q">${rich(c.f,c.own)}</div><div class="a">${rich(c.b,c.own)}</div></li>`).join('')}</ul>`:''}`);focus()}
  const go=v=>!v||v.n==='home'||v.n==='end'?home():v.n==='sub'?subject(v.sid):chapter(v.cid);

  function act(a,b){const[k,...r]=a.split(':'),v=r.join(':');
    if(k==='daily')run(daily().list,"Today's cards");else if(k==='often')run(every().filter(isOften).sort(hard).slice(0,ROUND),'Cards you often miss');
    else if(k==='sub')subject(v);else if(k==='ch')chapter(v);
    else if(k==='run'){const cid=/-\d+$/.test(v),sid=cid?split(v)[0]:v;run(pick(deck(sid,cid?v:'')),cid?line(sid).ch[split(v)[1]].n:line(sid).name)}
    else if(k==='back'){if(S)go(S.back);else if(view.n==='ch')subject(view.sid);else if(view.n==='end')go(view.back);else home()}
    else if(k==='flip'){if(S&&!S.on&&!String(getSelection())){S.on=true;draw()}}
    else if(k==='ok'||k==='no')answer(k==='ok');else if(k==='undo')undo();
    else if(k==='add')chapter(view.cid,true);else if(k==='edit')chapter(view.cid,v);
    else if(k==='del'){if(b.dataset.sure){put(view.sid,'own',v,0);flush();o.toast('Card deleted');chapter(view.cid);moved()}else{b.dataset.sure=1;b.textContent='Really delete?'}}
    else if(k==='wrong'){const c=S.q[0];b.disabled=true;Promise.resolve(o.report('Flashcard to check ('+c.c+'): '+c.f+' :: '+c.b)).then(()=>{b.textContent='Thanks, the creator will check it'},()=>{b.disabled=false;o.toast("Couldn't send that. Try again.")})}
    else if(k==='retry')open(view&&view.want)}

  /* '' or 'today' (straight into today's round), a subject ('physics') or a chapter ('physics-3') */
  function open(to){if(!o.ready()){o.toast('Still connecting…');return}if(!root)build();
    if(root.hidden){from=document.activeElement;relock=!!document.pointerLockElement;if(relock)document.exitPointerLock();root.hidden=false;if(!o.train())o.behind(true)}
    const show=()=>{if(root.hidden)return;const s=to&&to!=='today'&&line(to.replace(/-\d+$/,''));view=null;if(to==='today'&&daily().list.length)run(daily().list,"Today's cards");else if(s&&s.id!==to)chapter(to);else if(s)subject(to);else home()};
    if(o.lines().every(s=>files[s.id]))return show();
    view={n:'wait',want:to};head('単語帳 · FLASHCARDS','Flashcards');body('<p style="color:#d5d7da">Getting your cards…</p>');focus();
    load().then(show,()=>{if(!root.hidden)body('<p style="color:#d5d7da">Your cards didn\'t load. Check your internet and try again.</p><button class="btn am" type="button" data-f="retry">Try again</button>')})}
  function close(){if(!root||root.hidden)return;S=null;root.hidden=true;q('.fc-b').innerHTML='';flush();moved();if(!o.train())o.behind(false);
    if(from&&from.isConnected&&from!==document.body)from.focus({preventScroll:true});else if(o.train()){const t=document.querySelector('.st');if(t)t.focus({preventScroll:true})}from=null}

  document.addEventListener('click',e=>{const b=e.target.closest('[data-cards]');if(b)open(b.dataset.cards)});
  /* capture phase, and added before a train adds its own: while the cards are open nothing behind them hears a key */
  addEventListener('keydown',e=>{const typing=/INPUT|TEXTAREA/.test((e.target||{}).tagName||'');
    if(!root||root.hidden){if(e.code==='KeyF'&&!e.repeat&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&trainBtn()){e.stopImmediatePropagation();e.preventDefault();open('')}return}
    e.stopImmediatePropagation();
    if(e.key==='Escape'){e.preventDefault();if(q('.fc-f'))chapter(view.cid);else if(S)go(S.back);else close();return}
    if(e.key==='Tab'){const f=[...root.querySelectorAll('button,textarea')].filter(x=>!x.disabled&&x.offsetParent),k=f.indexOf(document.activeElement);if(k<0||(e.shiftKey?k===0:k===f.length-1)){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}return}
    if(typing||!S||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const onBtn=e.target.closest&&e.target.closest('button');
    if(!S.on&&(e.code==='Space'||e.key==='Enter')&&!(onBtn&&onBtn.dataset.f!=='flip')){e.preventDefault();S.on=true;draw()}
    else if(S.on&&(e.key==='1'||e.key==='ArrowLeft')){e.preventDefault();answer(false)}
    else if(S.on&&(e.key==='2'||e.key==='ArrowRight')){e.preventDefault();answer(true)}},true);

  /* ---- on the study train ---- a button beside Leave and Sit, so cards can be done while the time counts */
  const trainBtn=()=>{const b=document.querySelector('.st .fcT');return b&&o.train()&&!document.querySelector('.st .st-card')?b:null};
  setInterval(()=>{if(!o.train())return;const r=document.querySelector('.st .st-r');if(r&&!r.querySelector('.fcT')){const b=$('button','st-b fcT','Flashcards<kbd style="margin-left:9px;padding:2px 7px;border-radius:5px;background:var(--am);color:#0b0d10;font:600 13px/1.2 var(--F)">F</kbd>');b.type='button';b.onclick=()=>open('');r.appendChild(b)}},700);
  let day=0;setInterval(()=>{if(!o.ready()||document.hidden)return;if(o.lines().some(s=>!files[s.id])){load().catch(()=>{});return}if(day!==o.day()){day=o.day();moved()}},5000);

  return{open,close,meta,get open_(){return!!root&&!root.hidden},get sum(){return sum},count:cid=>deck(split(cid)[0],cid).length,
    /* for tests */
    test:{deck,prog,mark,daily,flush,pend,base,rich,get S(){return S}}}}
const VER=1;/* raise it when a file in cards/ changes */
window.P12Cards={attach};
})();
