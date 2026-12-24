/* Platform 12: private carriages, a train of your own for you and your friends, on both trains. An add-on for index.html: P12Carriage.attach({...}) (see the end of this file).
   A private carriage is an ordinary train with a secret name instead of a number: train/{code} in the Realtime Database. The code is S (study train)
   or R (The Ride) and 7 characters, shown as S7KM-PQ4X. It is the invite, and it is all that keeps strangers out. So nothing may list the trains:
   in database.rules.json only one train at a time can be read, never the whole of train, voice, signal or spawn. For the same reason a code
   must not be put anywhere other riders can read it, and the Riders page never says that somebody is in a private carriage.
   Everybody keeps one carriage of their own on each train, in their private meta/carriage document {study, ride}. A new code is a new carriage.
   Chat, voice, emotes, Ghost Hour and the rest work as on any train, because they all go by the room name that live() in train.js gives. */
(function(){
const KIND={study:['S','the study train',16],ride:['R','The Ride',8]};/* first letter, name, places: FULL in train.js and TRAINS in ride-live.js */
const ABC='23456789BCDFGHJKLMNPQRSTVWXYZ';/* nothing that looks alike, and no vowels, so no code spells a word */
const CODE=/^[SR][2-9A-HJ-NP-Z]{7}$/;
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* what somebody typed or pasted, a whole invite link too. '' if it isn't a code */
const parse=t=>{t=String(t||'').trim();const m=/[?&]carriage=([^&#]+)/i.exec(t),c=(m?m[1]:t).toUpperCase().replace(/[^0-9A-Z]/g,'');return CODE.test(c)?c:''};
const pretty=c=>c.slice(0,4)+'-'+c.slice(4),kindOf=c=>c[0]==='R'?'ride':'study';
const make=kind=>{let s=KIND[kind][0];const b=new Uint8Array(1);while(s.length<8){crypto.getRandomValues(b);if(b[0]<ABC.length*8)s+=ABC[b[0]%ABC.length]}return s};
/* a code inside a chat message. Exactly as the invite writes it, so ordinary words are never taken for one */
const find=t=>{const m=/(?:^|\s)([SR][2-9A-HJ-NP-Z]{3}-[2-9A-HJ-NP-Z]{4})(?![\w-])/.exec(t);return m?parse(m[1]):''};
/* the colours come from the card it stands in: dark on the study train, paper on The Ride */
const css=`
.pc{margin:0 0 18px;padding:14px;border:1px solid rgba(128,128,128,.5);border-radius:10px;font:15px/1.45 var(--F)}
.pc h3{margin:0 0 10px;font-size:15px;font-weight:600}
.pc-s{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pc button{font:600 14px/1.2 var(--F);min-height:44px;padding:8px 14px;border-radius:8px;border:1px solid rgba(128,128,128,.6);background:none;color:inherit;cursor:pointer}
.pc button:hover:not(:disabled){background:rgba(128,128,128,.2)}.pc button:disabled{opacity:.6;cursor:default}
.pc .pc-s button[aria-pressed=true]{background:#ffb627;border-color:#ffb627;color:#14171c}
.pc p{margin:12px 0 0;font-size:14px;line-height:1.45;color:inherit;max-width:none}
.pc-c{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}
.pc-c b{font:600 24px/1.2 var(--N);letter-spacing:.04em;margin-right:auto;user-select:all;-webkit-user-select:all}
.pc form{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.pc label{flex:1 0 100%;font-size:14px}
.pc input{flex:1;min-width:0;height:44px;padding:0 12px;border-radius:8px;border:1px solid rgba(128,128,128,.8);background:none;color:inherit;font:16px/1 var(--N);user-select:text;-webkit-user-select:text}
.pc .pc-l{list-style:none;margin:8px 0 0;padding:0;display:block;max-height:32vh;overflow:auto}
.pc .pc-l li{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border:0;border-top:1px solid rgba(128,128,128,.35)}
.pc .pc-l b{overflow-wrap:anywhere;font-weight:600}
.pc [hidden]{display:none}
`;
/* o = {count(code)->promise of how many others are on board, save({study, ride}), friends()->[{uid, name}], invite(uid, text)->promise} */
function attach(o){
  let mine={study:'',ride:''},made=false;const now={study:'',ride:''};
  const style=()=>{if(!document.getElementById('pcCss')){const s=$('style');s.id='pcCss';s.textContent=css;document.head.appendChild(s)}};
  const own=kind=>{if(!mine[kind])fresh(kind);return mine[kind]};
  function fresh(kind){mine={...mine,[kind]:make(kind)};made=true;o.save(mine)}
  const link=c=>location.origin+location.pathname+'?carriage='+c;
  async function copy(b,t){const was=b.dataset.t||(b.dataset.t=b.textContent);let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){}
    b.textContent=ok?'Copied':'Select it and copy';clearTimeout(b.t);b.t=setTimeout(()=>b.textContent=was,2500)}
  const codeRow=c=>`<div class="pc-c"><b>${pretty(c)}</b><button type="button" data-c="code">Copy code</button><button type="button" data-c="link">Copy invite link</button></div>`;
  const wire=(el,c)=>el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>copy(b,b.dataset.c==='code'?pretty(c):link(c)));

  /* on the train's first card: everyone, or a private carriage */
  function pick(kind,el){style();const[,name,full]=KIND[kind];let err='',typed='',ask=0;
    function draw(focus){const c=now[kind],me=c&&c===mine[kind];el.className='pc';
      el.innerHTML=`<h3>Who do you want to ride with?</h3><div class="pc-s" role="group" aria-label="Who do you want to ride with?"><button type="button" data-k="all" aria-pressed="${!c}">Everyone</button><button type="button" data-k="own" aria-pressed="${!!c}">Private carriage</button></div>`+
        (c?`<p>${me?'This carriage is yours. Only people with this code can get on.':"You are getting on a friend's carriage."}</p>${codeRow(c)}<p role="status" class="pc-n">Checking who is on board…</p>
        <form><label for="pcIn">Got a code from a friend? Enter it here.</label><input id="pcIn" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="200" placeholder="${KIND[kind][0]}7KM-PQ4X"><button>Use code</button></form><p role="alert" class="pc-e"${err?'':' hidden'}>${esc(err)}</p>
        <div class="pc-c"><button type="button" data-k="${me?'new':'mine'}">${me?'Make a new code':'Use my own carriage'}</button></div>${me?"<p>Make a new code if somebody has it who shouldn't, then send the new one to your friends.</p>":''}`:'');
      const q=s=>el.querySelector(s);q('[data-k=all]').onclick=()=>set('','all');q('[data-k=own]').onclick=()=>{if(!now[kind])set(own(kind),'own')};
      if(!c)return done(focus);wire(el,c);
      const n=q('[data-k=new]'),m=q('[data-k=mine]');if(n)n.onclick=()=>{fresh(kind);set(mine[kind],'new')};if(m)m.onclick=()=>set(own(kind),'own');
      const i=q('input');i.value=typed;q('form').onsubmit=e=>{e.preventDefault();const x=parse(i.value);
        if(!x||kindOf(x)!==kind){typed=i.value;err=!x?'That is not a code. A code looks like '+KIND[kind][0]+'7KM-PQ4X.':`That code is for ${KIND[kindOf(x)][1]}. Get on there and enter it.`;draw('in');return}set(x,'own')};
      const k=++ask;o.count(c).then(n=>{if(k!==ask||!el.isConnected)return;const s=q('.pc-n');s.textContent=n>=full?`It is full: ${n} riders are on board. Wait for somebody to get off, or use another carriage.`:n?`${n===1?'1 rider is':n+' riders are'} on board now.`:me?`Nobody is on board yet. There is room for ${full}.`:'Nobody is on board right now. Check the code, or get on and wait for your friend.'},
        ()=>{if(k===ask&&el.isConnected)q('.pc-n').textContent="Couldn't check who is on board. You can still get on."});done(focus)}
    function done(f){const b=f==='in'?el.querySelector('input'):f&&(el.querySelector(`[data-k=${f}]`)||el.querySelector('[data-k=own]'));if(b)b.focus({preventScroll:true})}
    function set(c,f){now[kind]=c;err=typed='';ask++;draw(f)}
    draw()}

  /* during the ride: bring somebody on board */
  function panel(kind,el){style();const c=now[kind],l=o.friends();el.className='pc';
    el.innerHTML=`<h3>Your invite code</h3>${codeRow(c)}<p>Anyone with this code can get on, so only give it to people you know. They press ${kind==='ride'?'The Ride':'Study train'}, then Private carriage, and enter it. The link brings them straight here.</p>
      <h3 style="margin:18px 0 0">Friends</h3>${l.length?`<ul class="pc-l">${l.map((f,i)=>`<li><b>${esc(f.name)}</b><button type="button" data-f="${i}" aria-label="Invite ${esc(f.name)}">Invite</button></li>`).join('')}</ul>`:'<p>Friends you add on Platform 12 show up here, and you can invite them with one press.</p>'}`;
    wire(el,c);let last=Promise.resolve();
    /* one after the other, and never faster than the chat allows */
    el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{b.disabled=true;b.textContent='Sending…';const f=l[+b.dataset.f];
      last=last.then(()=>o.invite(f.uid,`Get on my private carriage on ${KIND[kind][1]}! The code is ${pretty(c)}`)).then(()=>{b.textContent='Invited'},()=>{b.disabled=false;b.textContent='Try again'})})}

  return{
    /* before a train opens: code, or nothing for the public trains. A ride that starts again keeps its carriage */
    board(kind,code){now[kind]=code||''},
    /* what a train gets as ctx.carriage */
    of:kind=>({room:()=>now[kind],pick:el=>pick(kind,el),panel:el=>panel(kind,el)}),
    inside:kind=>!!now[kind],
    /* the account's copy. A code made before it arrived wins */
    meta(m){if(made||!m)return;['study','ride'].forEach(k=>{if(CODE.test(m[k]||'')&&kindOf(m[k])===k)mine[k]=m[k]})}}}
window.P12Carriage={attach,parse,find,kindOf,pretty};
})();
