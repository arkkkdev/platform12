/* Website version: headlines + daily facts straight from Wikipedia (it allows cross-site requests). */
(function(){
  const ent=s=>{const d=new DOMParser().parseFromString('<!doctype html><body>'+String(s||''),'text/html');return (d.body.textContent||'').replace(/\s+/g,' ').trim()};
  let cache=null;
  async function feeds(force){
    if(!force&&cache&&Date.now()-cache.at<2*3600e3)return cache;
    const d=new Date(),ymd=d.getUTCFullYear()+'/'+String(d.getUTCMonth()+1).padStart(2,'0')+'/'+String(d.getUTCDate()).padStart(2,'0');
    const r=await fetch('https://en.wikipedia.org/api/rest_v1/feed/featured/'+ymd);if(!r.ok)throw new Error(r.status);const w=await r.json();
    const out={at:Date.now(),headlines:[],dyk:[],otd:[]};
    for(const n of (w.news||[]).slice(0,8)){const l=(n.links||[])[0];out.headlines.push({headline:ent(n.story).slice(0,220),source:'Wikipedia · In the news',url:l&&l.content_urls&&l.content_urls.desktop?l.content_urls.desktop.page:'https://en.wikipedia.org/wiki/Portal:Current_events'})}
    for(const a of ((w.mostread&&w.mostread.articles)||[]).filter(a=>a.extract&&a.content_urls).slice(0,6))out.headlines.push({headline:(a.normalizedtitle||a.title)+': '+String(a.extract).slice(0,160),source:'Wikipedia · Trending today',url:a.content_urls.desktop.page});
    out.dyk=(w.dyk||[]).map(x=>ent(x.html||x.text)).filter(Boolean).slice(0,12);
    out.otd=(w.onthisday||[]).filter(o=>o.text&&o.year).slice(0,12).map(o=>({year:o.year,text:ent(o.text)}));
    cache=out;return out}
  if(!window.p12)window.p12={feeds};
})();
