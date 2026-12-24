/* Platform 12: tickets and the shop.
   One minute on the study train is one ticket. That part is never saved: it is worked out from the rider's days (mins of the days that have
   train time), so no minute can pay twice. The rider's own meta/tickets document holds the rest: {got: {key: tickets}, own: {item: price paid}}.
   got is what other parts of the site paid out (missions, through earnTickets in index.html), each under a key that pays only once.
   Balance = study minutes + everything in got - everything in own. Both maps are only ever added to, so two devices can't undo each other.

   To sell something new, make the thing first and then add its line to ITEMS:
   - an outfit piece: at the END of its list in avatar.js, past FREE, with its 3D part in wardrobe.js. id is saved, so it never changes
   - an emote: at the end of LIST in emotes.js with shop:1, id 'emote-' and its id
   - a style for The Ride: in STYLES in metro.js with shop:1, id 'ride-' and its id
   - a colour for the city's trains: here is enough, id 'city-' and a name
   and a picture shop/{id}.webp (300 x 300, The Ride 480 x 300, emotes are moving pictures). Never take away or reprice what somebody owns.
   index.html attaches it. avatar-edit.js, emotes.js and metro.js ask has(id) what a rider may use. */
(function(){
const A=window.P12Avatar,VER='?v=1',BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'')+'shop/';
/* p: tickets. f, v: the list and the name in avatar.js. c: colours it is put on with */
const ITEMS=[
 {id:'specs-pixel',f:'specs',v:'Pixel shades',p:90,t:'Deal with it.'},
 {id:'neck-chain',f:'neck',v:'Gold chain',p:120,c:{neckC:31},t:'With a star on the end'},
 {id:'shoes-skates',f:'shoes',v:'Roller skates',p:120,c:{shoesC:33},t:'Pink wheels, white laces'},
 {id:'specs-visor',f:'specs',v:'Cyber visor',p:150,c:{specsC:28},t:'Any colour you like'},
 {id:'hat-pirate',f:'hat',v:'Pirate hat',p:180,c:{hatC:27},t:'A compass and a white feather'},
 {id:'top-haori',f:'top',v:'Haori',p:180,c:{topC:10,topC2:5},t:'Wide sleeves and cherry blossom'},
 {id:'hat-fox',f:'hat',v:'Fox mask',p:210,c:{hatC:0},t:'Worn at the side, festival style'},
 {id:'shoes-winged',f:'shoes',v:'Winged shoes',p:210,c:{shoesC:33},t:'Gold trim and small wings'},
 {id:'top-circuit',f:'top',v:'Circuit jacket',p:240,c:{topC:27,topC2:6},t:'Lit up like a motherboard'},
 {id:'back-lantern',f:'back',v:'Paper lantern',p:240,c:{backC:18},t:'On a pole over your shoulder'},
 {id:'top-galaxy',f:'top',v:'Galaxy hoodie',p:300,c:{topC:26,topC2:28},t:'A night sky all the way round'},
 {id:'hat-horns',f:'hat',v:'Dragon horns',p:300,c:{hatC:4},t:'With ear fins'},
 {id:'top-royal',f:'top',v:'Royal coat',p:360,c:{topC:16,topC2:31},t:'Gold braid and a sash'},
 {id:'hat-samurai',f:'hat',v:'Samurai helmet',p:420,c:{hatC:16},t:'With a golden crescent'},
 {id:'back-crystal',f:'back',v:'Crystal wings',p:480,c:{backC:20},t:'Cut from ice'},
 {id:'back-phoenix',f:'back',v:'Phoenix wings',p:600,t:'The rarest thing in the shop'},
 {id:'emote-robot',g:'emote',v:'Robot',p:240,t:'Stiff, sharp and on the beat'},
 {id:'emote-float',g:'emote',v:'Float',p:300,t:'Cross your legs and leave the floor'},
 {id:'emote-rain',g:'emote',v:'Make it rain',p:300,t:'Tickets for everyone. Not real ones.'},
 {id:'emote-rock',g:'emote',v:'Rock out',p:360,t:'A guitar made of light, solo included'},
 {id:'ride-blossom',g:'ride',v:'Blossom Express',p:240,t:'Pink seats and a dawn sky'},
 {id:'ride-tide',g:'ride',v:'Deep Tide',p:240,t:'Sea green, with waves on the seats'},
 {id:'ride-aurora',g:'ride',v:'Northern Lights',p:360,t:'Snowflakes and a green sky'},
 {id:'ride-arcade',g:'ride',v:'Arcade',p:360,t:'Purple, pink and pixels'},
 {id:'ride-royal',g:'ride',v:'Royal Night',p:480,t:'Crowns, dark wood and a full moon'},
 {id:'city-mint',g:'city',v:'Mint train',p:120,col:'#58e0ae',t:'For every line in the city'},
 {id:'city-blue',g:'city',v:'Electric blue train',p:120,col:'#2f8cff',t:'For every line in the city'},
 {id:'city-violet',g:'city',v:'Violet train',p:120,col:'#9a5cff',t:'For every line in the city'}];
const TABS=[['wear','Outfits','Everyone sees these on both trains, in the city and on the Riders page.'],['emote','Emotes','New moves for your wheel. Press Q on either train.'],['ride','The Ride','How the last train looks inside, for you.'],['city','City trains','The colour of the trains you take through the city.']];
const by=Object.fromEntries(ITEMS.map(i=>[i.id,i]));
const kind=i=>i.g||'wear',at=i=>A.LIST[i.f].indexOf(i.v),fmt=n=>n.toLocaleString('en-IN'),many=n=>fmt(n)+' ticket'+(n===1?'':'s');
const TICKET='<svg class="tk" viewBox="0 0 24 16" aria-hidden="true"><path d="M2 0h20a2 2 0 0 1 2 2v3.200a2.900 2.900 0 0 0 0 5.600V14a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-3.200a2.900 2.900 0 0 0 0-5.600V2a2 2 0 0 1 2-2z" fill="#ffb627"/><path d="M16.500 2.500v11" stroke="#8a5200" stroke-width="1.600" stroke-dasharray="2 1.700"/><path d="M5 5h7M5 8h7M5 11h4" stroke="#8a5200" stroke-width="1.500"/></svg>';
const css=`
.tk{width:1.35em;height:.9em;flex:none;vertical-align:-.06em}
.shp.card{width:min(1020px,100%);max-width:none}
.sh-b{display:flex;align-items:center;gap:8px 18px;flex-wrap:wrap;margin:14px 0 18px;padding:14px 18px;border-radius:10px;background:rgba(255,182,39,.10);border:1px solid rgba(255,182,39,.32)}
.sh-b b{display:flex;align-items:center;gap:10px;font-size:26px;line-height:1;font-weight:700;font-variant-numeric:tabular-nums}
.sh-b p{margin:0;flex:1 1 260px;font-size:14px;line-height:1.45;color:#d5d7da}
.sh-t{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
.sh-t button{font:500 15px/1 var(--F);min-height:44px;padding:0 16px;border-radius:8px;border:1px solid transparent;background:rgba(255,255,255,.07);color:#d5d7da;cursor:pointer}
.sh-t button:hover{background:rgba(255,255,255,.13)}.sh-t button[aria-selected=true]{background:var(--ink);color:#0b0d10;font-weight:600}
.sh-n{margin:0 0 14px;font-size:14px;color:var(--mut)}
.sh-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(206px,1fr));gap:14px;margin:0;padding:0;list-style:none}
.sh-g.big{grid-template-columns:repeat(auto-fill,minmax(270px,1fr))}
.sh-g li{display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:#1a1e26;border:1px solid rgba(255,255,255,.10)}
.sh-g li.own{border-color:rgba(255,182,39,.45)}
.sh-g .pic{position:relative;aspect-ratio:1;background:#1c2430;overflow:hidden}.sh-g.big .pic{aspect-ratio:8/5}
.sh-g .pic img,.sh-g .pic>svg{display:block;width:100%;height:100%;object-fit:cover}
.sh-g .in{display:flex;flex-direction:column;flex:1;gap:3px;padding:12px 12px 12px}
.sh-g .in b{font-size:16px;line-height:1.25;font-weight:600}.sh-g .in small{font-size:13px;line-height:1.4;color:var(--mut);margin-bottom:10px}
.sh-g .go{display:flex;gap:8px;margin-top:auto}
.sh-g .go button{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:7px;font:600 14px/1.15 var(--F);min-height:44px;padding:4px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:none;color:var(--ink);cursor:pointer}
.sh-g .go button:hover{background:rgba(255,255,255,.09)}
.sh-g .go .buy{border-color:rgba(255,182,39,.6)}.sh-g .go .buy.sure,.sh-g .go .use{background:var(--am);border-color:var(--am);color:#0b0d10}
.sh-g .go .buy.sure .tk{display:none}
.sh-g .go .on{border-color:var(--am);color:var(--am)}
.sh-g .go button:disabled{cursor:default;opacity:1;background:none;border-color:rgba(255,255,255,.12);color:var(--mut)}
.sh-g .wh{margin-top:auto;min-height:44px;display:flex;align-items:center;font-size:14px;color:var(--am);font-weight:600}
.sh-m{margin:0 0 12px;font-size:14px;color:#ffb3a8}.sh-m:empty{display:none}
.shN{position:absolute;top:1px;left:calc(50% + 7px);padding:1px 5px;border-radius:8px;background:var(--am);color:#0b0d10;font:700 11px/1.3 var(--F);font-variant-numeric:tabular-nums}
.mg .shN{top:7px;left:auto;right:7px;font-size:12px}
@media(max-width:560px){.sh-g{grid-template-columns:1fr 1fr;gap:10px}.sh-g.big{grid-template-columns:1fr}.sh-g .go{flex-direction:column}.sh-g .go button{flex:none}.sh-g .in{padding:10px}.sh-t{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.sh-t button{flex:none}}
`;
const st=document.createElement('style');st.id='shCss';st.textContent=css;document.head.appendChild(st);

let o=null,got={},own={},live=false,mins=0,tab='wear',sure=null,sureT=0,busy=false,err='',told=null,due=0,dueT=0,wake=[];const hear=new Set();
const sum=m=>Object.values(m).reduce((a,n)=>a+(+n||0),0);
const balance=()=>mins+sum(got)-sum(own),has=id=>own[id]!=null;
const ready=()=>live&&told!==null;
/* the part of an avatar that comes from the shop, as items */
const inLook=v=>ITEMS.filter(i=>i.f&&at(i)>0&&v[i.f]===at(i));
function save(b,ms){return Promise.race([o.save(b),new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),ms||12000))])}
/* pays for a few things at once. They count as owned as soon as this device has written them down */
const buy=ids=>pay(ids.map(i=>by[i]).filter(Boolean));
function pay(all){const l=all.filter(i=>!has(i.id)),n=l.reduce((a,i)=>a+i.p,0);if(!l.length)return Promise.resolve(true);
  if(busy||!ready()||n>balance())return Promise.resolve(false);if(navigator.onLine===false){return Promise.resolve(false)}
  busy=true;return save({own:Object.fromEntries(l.map(i=>[i.id,i.p]))}).then(()=>true,()=>l.every(i=>has(i.id))).then(ok=>{busy=false;if(ok)o.bought();draw();return ok})}
/* earnTickets: tickets from somewhere other than studying. key pays once, ever */
function give(n,why,key){n=Math.round(+n);key=String(key||'');if(!(n>0&&n<=1000)||!key||key.length>80)return Promise.resolve(false);
  return new Promise(f=>ready()?f():wake.push(f)).then(()=>{if(got[key]!=null)return true;return o.save({got:{[key]:n}}).then(()=>{o.toast(String(why||'Tickets earned'),'+'+many(n));return true},()=>false)})}
/* for things other files sell themselves, such as furniture: id is saved in own like the rest and must never change */
function spend(id,price,name){id=String(id||'');price=Math.round(+price);if(!id||id.length>60||!(price>0&&price<=5000))return Promise.resolve(false);const had=has(id);
  return pay([{id,p:price}]).then(ok=>{if(ok&&!had&&name)o.toast(name+' is yours','\u2212'+many(price));return ok})}
/* called whenever the account's documents or days have changed */
/* only whole numbers a mission or gift could have paid, so rubbish in the document can't break the balance */
const fair=m=>Object.fromEntries(Object.entries(m||{}).filter(([,n])=>Number.isInteger(n)&&n>=0&&n<=5000));
function meta(d){got=fair(d&&d.got);own=fair(d&&d.own);live=true;sync()}
function days(n,sure){mins=n;if(!sure)return sync();if(told===null)told=n;else if(n>told){due+=n-told;told=n;if(!dueT)dueT=setInterval(tell,900)}else told=n;sync()}
/* the train covers the page, so what a ride earned is said after it */
function tell(){if(o.riding())return;clearInterval(dueT);dueT=0;const n=due;due=0;if(n>0)o.toast('For your time on the study train','+'+many(n))}
function sync(){if(!o)return;if(ready()){wake.splice(0).forEach(f=>f());const n=balance();hear.forEach(f=>{try{f(n)}catch(e){console.warn(e)}});document.querySelectorAll('.shN').forEach(e=>{e.hidden=false;e.textContent=n>9999?Math.floor(n/1000)+'k':fmt(n)});document.querySelectorAll('.shL').forEach(e=>e.textContent=many(n)+' to spend')}draw()}

const train=c=>`<svg viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#101722"/><g fill="#1b2636"><path d="M0 34h44v110H0zM52 14h50v130H52zM112 46h42v98h-42zM166 22h56v122h-56zM232 52h36v92h-36zM276 8h44v136h-44z"/></g><g fill="#ffcf7a" opacity=".55"><path d="M10 48h8v10h-8zM26 70h8v10h-8zM62 30h8v10h-8zM80 52h8v10h-8zM122 62h8v10h-8zM178 38h8v10h-8zM200 60h8v10h-8zM242 66h8v10h-8zM288 26h8v10h-8zM304 50h8v10h-8z"/></g><rect y="150" width="320" height="50" fill="#0a0e14"/><path d="M0 156h320" stroke="#4a5568" stroke-width="3"/><rect x="26" y="84" width="268" height="66" rx="12" fill="${c}"/><rect x="26" y="84" width="268" height="13" rx="6.500" fill="#fff" opacity=".28"/><rect x="26" y="132" width="268" height="7" fill="#fff" opacity=".75"/><g fill="#fff0cc"><rect x="42" y="102" width="42" height="24" rx="4"/><rect x="128" y="102" width="42" height="24" rx="4"/><rect x="176" y="102" width="42" height="24" rx="4"/><path d="M262 102h20q6 8 8 24h-28z"/></g><g fill="#0d131c" opacity=".55"><rect x="92" y="100" width="28" height="44" rx="3"/><rect x="226" y="100" width="28" height="44" rx="3"/></g><circle cx="288" cy="141" r="4" fill="#fff6d8"/><ellipse cx="160" cy="172" rx="136" ry="8" fill="${c}" opacity=".22"/></svg>`;
function card(i){const k=kind(i),mine=has(i.id),n=balance(),e=o.esc,q=mine?o.using(i):false,short=i.p-n;
  const b=mine?(k==='emote'?'<div class="wh">On your wheel</div>':`<div class="go"><button type="button" class="${q?'on':'use'}" data-use="${i.id}" aria-label="${e(i.v)}: ${q?'on. Press to take it off':k==='wear'?'wear':'use'}">${q?(k==='wear'?'Take off':'Stop using'):k==='wear'?'Wear':'Use'}</button></div>`)
   :`<div class="go">${k==='wear'?`<button type="button" data-try="${i.id}" aria-label="Try on: ${e(i.v)}">Try on</button>`:''}<button type="button" class="buy${sure===i.id?' sure':''}" data-buy="${i.id}"${!ready()||short>0?' disabled':''} aria-label="${short>0?`${e(i.v)}: ${many(i.p)}. You need ${fmt(short)} more`:sure===i.id?`Yes, buy ${e(i.v)} for ${many(i.p)}`:`Buy ${e(i.v)} for ${many(i.p)}`}">${TICKET}${sure===i.id?`Buy for ${fmt(i.p)}?`:fmt(i.p)}</button></div>`;
  return `<li class="${mine?'own':''}"><div class="pic">${i.col?train(i.col):`<img alt="" loading="lazy" src="${BASE+i.id}.webp${VER}">`}</div><div class="in"><b>${e(i.v)}</b><small>${e(i.t)}${!mine&&ready()&&short>0?`<br>${many(short)} to go`:''}</small>${b}</div></li>`}
let last='';
function draw(){const box=o&&document.getElementById('shopB');if(!box||document.getElementById('shopG').hidden)return;
  const T=TABS.find(t=>t[0]===tab),l=ITEMS.filter(i=>kind(i)===tab),x=sum(got);
  const h=`<div class="sh-b"><b>${TICKET}${ready()?many(balance()):'Counting…'}</b><p>${!mins&&ready()?'Every minute on the study train earns you a ticket, and it adds up by itself.':`Every minute on the study train is a ticket.${ready()?` You have earned ${fmt(mins)} by studying${x?` and ${fmt(x)} in other ways`:''}.`:''}`}</p><button type="button" class="tb" data-board>Study train</button><button type="button" class="tb" data-home="decorate">Furniture</button></div>
   <div class="sh-t" role="tablist" aria-label="What to buy">${TABS.map(t=>`<button type="button" role="tab" id="sh-${t[0]}" data-t="${t[0]}" aria-selected="${t[0]===tab}" aria-controls="shL" tabindex="${t[0]===tab?0:-1}">${t[1]}</button>`).join('')}</div>
   <p class="sh-m" role="alert">${o.esc(err)}</p><div role="tabpanel" id="shL" aria-labelledby="sh-${tab}"><p class="sh-n">${T[2]}</p><ul class="sh-g${tab==='ride'||tab==='city'?' big':''}">${l.map(card).join('')}</ul></div>`;
  if(h===last&&box.firstChild)return;last=h;
  /* the pictures stay where they are, so nothing blinks and a moving one goes on moving */
  const f=document.activeElement,key=box.contains(f)&&['buy','use','try','t'].map(k=>f.dataset[k]&&[k,f.dataset[k]]).find(Boolean),pics={};box.querySelectorAll('.pic img').forEach(m=>pics[m.getAttribute('src')]=m);box.innerHTML=h;box.querySelectorAll('.pic img').forEach(m=>{const w=pics[m.getAttribute('src')];if(w)m.replaceWith(w)});
  if(key){const b=box.querySelector(`[data-${key[0]}="${key[1]}"]`)||box.querySelector(`[data-use="${key[1]}"]`);if(b)b.focus({preventScroll:true})}}
function click(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.t){tab=d.t;sure=null;err='';draw();return}
  if(d.try){sure=null;o.tryOn(by[d.try]);return}
  if(d.use){err='';const i=by[d.use];Promise.resolve(o.use(i,!o.using(i))).then(draw,()=>{err="Couldn't save that. Check your internet and try again.";draw()});draw();return}
  if(d.buy){const i=by[d.buy];err='';clearTimeout(sureT);if(sure!==i.id){sure=i.id;sureT=setTimeout(()=>{sure=null;draw()},6000);draw();return}
    sure=null;buy([i.id]).then(ok=>{if(ok)o.toast(kind(i)==='emote'?i.v+' is on your wheel now':i.v+' is yours','−'+many(i.p));else{err="Couldn't buy that. Check your internet and try again. No tickets were taken.";draw()}});draw()}}
function keys(e){const l=e.target.closest('[role=tab]'),d=l&&{ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;e.preventDefault();const i=TABS.findIndex(t=>t[0]===tab);tab=TABS[(i+d+TABS.length)%TABS.length][0];draw();document.getElementById('sh-'+tab).focus()}

window.P12Shop={ITEMS,TICKET,has,buy,inLook,balance,many,price:l=>l.reduce((a,i)=>a+(has(i.id)?0:i.p),0),at,meta,days,give,spend,/* f(balance) after every change. Returns a function that stops it */onChange(f){hear.add(f);return()=>hear.delete(f)},get ready(){return ready()},
  item:(f,i)=>ITEMS.find(q=>q.f===f&&at(q)===i),
  /* the colour of the city's trains, if this rider owns it */
  city:id=>{const i=by[id];return i&&i.col&&has(id)?{v:i.col}:null},
  open(k){if(k)tab=k;err='';sure=null;last='';draw()},
  /* x = {save(part) -> promise, toast(text, tag), esc, riding(), using(item), use(item, on), tryOn(item), bought()} */
  attach(x){o=x;const b=document.getElementById('shopB');b.addEventListener('click',click);b.addEventListener('keydown',keys);sync()}};
})();
