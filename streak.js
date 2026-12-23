/* Platform 12: login streaks, the small flame with a number next to a rider's name. An add-on for index.html: P12Login.attach({...}) (see below).
   It counts days in a row on which the rider opened Platform 12. It is NOT the study streak (index.html), which needs 30 minutes on the study train.
   The rider's own count is in their private meta/login document: {last: 'YYYY-MM-DD', n: days in a row, best}.
   Other riders see only n, as the optional `days` field of riders/{uid} (people.js, firestore.riders.rules). A rider who is hidden there shows no flame anywhere. */
(function(){
/* the flame changes colour as the streak grows: [from day, outside, inside, core] */
const TIERS=[[100,'#25b8ff','#a5efff','#ffffff'],[30,'#9a45ff','#ee8dff','#fff0ff'],[7,'#ff2f55','#ff9a3d','#ffe66b'],[1,'#ff7a12','#ffc928','#fff3a6']];
const css=`
p12-fl{display:inline-flex;align-items:center;vertical-align:middle;white-space:nowrap;position:relative;top:-.12em;margin-left:5px;font:italic 700 15px/1 var(--F);color:#fff;pointer-events:none}
p12-fl svg{display:block;flex:none;width:1.5em;height:1.75em;margin:-.3em 0;overflow:visible}
p12-fl i{margin-left:-.42em;padding-top:.2em;letter-spacing:-.02em;-webkit-text-stroke:.28em #15100f;paint-order:stroke fill}
.st-tag p12-fl,.rl-tag p12-fl{position:absolute;top:auto;left:100%;bottom:9px;margin-left:-11px;font-size:19px}
.flb{display:inline-flex;align-items:center;min-height:44px;margin:-12px 0;padding:0 8px 0 2px;border:0;background:none;cursor:pointer;vertical-align:middle;border-radius:8px}
.flb p12-fl{font-size:19px;transition:transform .18s}.flb:hover p12-fl{transform:scale(1.12) rotate(-3deg)}.flb[hidden]{display:none}
.toast div:has(p12-fl){display:flex;align-items:center;white-space:nowrap}
.toast p12-fl{flex:none;margin:0 10px 0 0;font-size:26px;animation:flIn .55s cubic-bezier(.2,1.7,.4,1) both}
@keyframes flIn{from{transform:scale(.2) rotate(-25deg)}}
#logG .card{background:#101317}
.lg-n{display:flex;align-items:center;gap:18px;margin:10px 0 4px}.lg-n p12-fl{margin:0;font-size:58px;padding:.25em 0}.lg-n b{display:block;font-size:20px}.lg-n span{display:block;margin-top:2px;font-size:14px;color:var(--mut)}
.lg-w{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:16px 0;padding:0;list-style:none;text-align:center;font-size:12.5px;color:var(--mut)}
.lg-w li{padding:9px 0 7px;border-radius:8px;background:rgba(255,255,255,.05)}.lg-w svg{display:block;width:26px;height:31px;margin:0 auto 6px}.lg-w .no svg{opacity:.28;filter:grayscale(1)}
.lg-w .now{color:var(--ink);font-weight:600;box-shadow:inset 0 0 0 2px var(--am)}
@media(max-width:560px){.lg-w{font-size:11px;gap:4px}}
@media(prefers-reduced-motion:reduce){.toast p12-fl{animation:none}.flb p12-fl{transition:none}}
`;
const tier=n=>TIERS.find(t=>n>=t[0])||TIERS[TIERS.length-1];
const svg=n=>{const[,a,b,c]=tier(n);return `<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M23 2c0 9 13 13 13 27 0 10-7 17-16 17S4 39 4 29c0-7 4-10 4-17 4 2 6 5 6.500 9C19 16 23 10 23 2z" fill="${a}" stroke="#15100f" stroke-width="3.600" stroke-linejoin="round"/><path d="M22 18c1 7 8 9 8 17 0 6-4.500 9-10 9s-10-4-10-10c0-4 2.500-6 3-10 3 1 4 3 4.500 5 2.500-3 4.500-6 4.500-11z" fill="${b}"/><path d="M21 31c.5 3 4 4.500 4 8 0 3-2 5-5 5s-5-2-5-5c0-2 1-3 1.500-5 1.500.5 2 1 2.500 2 1.500-1.500 2-3 2-5z" fill="${c}"/></svg>`};
const good=n=>Number.isInteger(n)&&n>0&&n<=9999;
const say=n=>n+'-day login streak';
/* nothing at all without a streak, so callers can always add it after a name */
const flame=n=>good(n)?`<p12-fl role="img" aria-label="${say(n)}" title="${say(n)}">${svg(n)}<i aria-hidden="true">${n}</i></p12-fl>`:'';
const isDay=s=>/^\d{4}-\d\d-\d\d$/.test(s||'');

/* o = {store, today(): 'YYYY-MM-DD', dayNum(day), ymd(Date), uid(), changed(): my own streak moved, up(n): it went up, now is the time to say so, free(): nothing covers the page} */
function attach(o){
  let S=null,ready=false,busy=false,again=0,odd='',news=0,all=0;const seen=new Map();
  if(!document.getElementById('flCss')){const s=document.createElement('style');s.id='flCss';s.textContent=css;document.head.appendChild(s)}
  const gap=day=>o.dayNum(o.today())-o.dayNum(day);

  /* ---- my own streak ---- */
  /* alive while today is still open: yesterday's number stands until today is counted */
  const mine=()=>S&&gap(S.last)<=1?S.n:0;
  const read=d=>d&&isDay(d.last)&&good(d.n)?{last:d.last,n:d.n,best:Math.max(d.n,good(d.best)?d.best:0)}:null;
  function meta(d){const r=read(d);ready=true;if(r&&(!S||r.last>=S.last)){S=r;o.changed()}check()}
  /* The count always starts from the server's copy. A tab that slept for days would otherwise not know about the visits from another device, and end a streak that is alive. */
  async function check(){const t=o.today();if(!ready||busy||document.hidden||Date.now()<again||odd===t||(S&&S.last===t))return;busy=true;
    try{const r=await o.store.getMeta('login');if(!r.fresh)throw new Error('offline');
      const was=read(r.data);if(was&&gap(was.last)<=0){S=was;if(was.last!==t)odd=t/* this device's date is behind: leave the count alone */}
      else{const n=was&&gap(was.last)===1?Math.min(9999,was.n+1):1,next={last:t,n,best:Math.max(n,was?was.best:0)};await o.store.set('meta','login',next);S=next;news=n}
      o.changed()}
    catch(e){again=Date.now()+6e4}busy=false}
  setInterval(()=>{check();if(news&&o.free()&&!document.hidden){const n=news;news=0;o.up(n)}},2000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});

  /* ---- everybody else: `days` stands while the rider was here today or yesterday ---- */
  const live=r=>r&&r.name&&good(r.days)&&typeof r.seen==='number'&&gap(o.ymd(new Date(r.seen)))<=1?r.days:0;
  /* some: only these riders, not the whole list */
  function learn(l,some){l.forEach(r=>seen.set(r.uid,{r,t:Date.now()}));if(!some)all=Date.now()}
  const known=id=>id===o.uid()?mine():live((seen.get(id)||{}).r);
  async function of(id){const c=seen.get(id);if(id!==o.uid()&&!(c&&Date.now()-c.t<3e5)){const r=await o.store.getRider(id).catch(()=>null);seen.set(id,{r,t:Date.now()})}return known(id)}
  /* for a list of names: fetches every rider once, at most every two minutes */
  async function load(){if(Date.now()-all<12e4)return false;try{learn(await o.store.listRiders());return true}catch(e){return false}}

  /* ---- the window ---- */
  function draw(box){const n=mine(),t=o.today(),done=!!S&&S.last===t,left=done?n:n+1,now=new Date();now.setHours(12,0,0,0);
    const next=TIERS.map(x=>x[0]).reverse().find(d=>d>n);
    const week=[6,5,4,3,2,1,0].map(k=>{const d=new Date(now);d.setDate(d.getDate()-k);const on=k<left&&(k>0||done);return `<li class="${on?'':'no'}${k?'':' now'}"><span hidden>${on?'Counted':'Not counted'}: </span>${svg(on?Math.max(1,n-k+(done?0:1)):1)}${k?['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()]:'Today'}</li>`}).join('');
    box.innerHTML=`<div class="lg-n">${flame(n)}<div><b>${n===1?'1 day':n+' days'} in a row</b><span>Longest: ${S?S.best===1?'1 day':S.best+' days':'0 days'}</span></div></div><ul class="lg-w">${week}</ul><p class="sub" style="margin:0 0 6px">${done?`Today counts. Open Platform 12 tomorrow for day ${n+1}.`:'Today is not counted yet. Check your internet.'}${next?` Your flame changes colour on day ${next}.`:''}</p>`}
  return{meta,mine,known,of,learn,load,draw}}
window.P12Login={attach,flame};
})();
