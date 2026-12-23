/* Platform 12: keeps a 3D view on screen when the browser takes its graphics away.
   A browser can drop a page's 3D graphics at any time, most often while its tab is in the background. Chrome puts them back by
   itself only once: after a second loss within two minutes it refuses this site any 3D graphics until the two minutes are over,
   never tries again for a canvas that was open, and paints that canvas solid white, also after a refresh.
   So a view here never waits for the browser. It hides the dead canvas, then keeps trying with a new one until it gets a picture.

   const view = P12GL({canvas, opts, up(renderer, canvas), down()}), or null if this browser has never shown 3D graphics.
   up runs for every new renderer, also the first: set it up there, and rebuild anything that exists only on the graphics card.
   down runs when the renderer has gone. view.R is null in between.
   rest() gives the graphics card back while something else covers the view, wake() brings the picture back, stop() is final.
   Signs, adverts and floors are drawn on 2D canvases, and a graphics crash wipes those too. P12GL.keep(texture) holds a copy
   of the drawing in normal memory, for as long as the texture and the view opened last before it are in use.
   Give the canvas its pointer handlers as on… properties: those move to the new canvas, added listeners don't. */
(function(){
const views=[];
/* copies are taken while the page is idle, and again after a drawing changes */
const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:400}):setTimeout(f,60);
function copies(){
  const all=new Map(),[probe,px]=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,64,64);return[c,x]})();
  let timer=0,over=false;
  const wiped=()=>px.getImageData(9,9,1,1).data[0]<128;
  /* a few milliseconds' worth at a time */
  function save(){if(over)return;const t0=performance.now();let left=false;
    if(!wiped())for(const [t,k] of all){const v=t.source.version;if(!v||v===k.v)continue;if(performance.now()-t0>6){left=true;break}
      const c=t.image;k.v=v;k.d=c.getContext('2d').getImageData(0,0,c.width,c.height)}
    timer=setTimeout(next,left?40:2000)}
  const next=()=>idle(save);
  timer=setTimeout(next,1500);
  return{add(t){all.set(t,{v:-1,d:null});t.addEventListener('dispose',()=>all.delete(t))},
    restore(){if(!wiped())return;px.fillRect(0,0,64,64);for(const [t,k] of all)if(k.d)t.image.getContext('2d').putImageData(k.d,0,0)},
    stop(){over=true;clearTimeout(timer);all.clear()}}}
window.P12GL=function(o){
const T=window.THREE,HANDLERS=['onpointerdown','onpointerup','onpointermove'],GIVE_UP=150000;
const store=copies();views.push(store);
const seen=on=>{try{if(on)localStorage.setItem('p12gl','1');return localStorage.getItem('p12gl')==='1'}catch(e){return false}};
let cv=o.canvas,R=null,off=false,timer=0,tries=0,since=0,lastLoss=-1e9,note=null,noteT=0,told=false;
function make(c){let r=null;c.addEventListener('webglcontextlost',lost);
  try{r=new T.WebGLRenderer({canvas:c,...o.opts})}catch(e){}
  if(r&&r.getContext().isContextLost()){r.dispose();r=null}
  return r}
/* added before three.js adds its own, so the browser's one attempt on the old canvas is never asked for */
function lost(e){e.stopImmediatePropagation();if(e.target!==cv||!R)return;
  const n=performance.now(),again=n-lastLoss<60000;lastLoss=since=n;tries=0;drop();later(again?5000:1000)}
function drop(){const r=R;R=null;cv.style.visibility='hidden';if(o.down)o.down();try{r.dispose();if(!r.getContext().isContextLost())r.forceContextLoss()}catch(e){}}
function later(ms){clearTimeout(timer);timer=setTimeout(attempt,ms)}
function attempt(){clearTimeout(timer);if(off||R||document.hidden)return;
  const c=cv.cloneNode(false),r=make(c);
  if(r){HANDLERS.forEach(h=>c[h]=cv[h]);cv.replaceWith(c);begin(r,c);return}
  tries++;const t=performance.now()-since;if(tries>1)say(t);
  later(t>GIVE_UP?15000:Math.min(5000,1000*tries))}
function begin(r,c){store.restore();R=r;cv=c;cv.style.visibility='';say(-1);seen(true);o.up(R,cv)}
function say(t){if(t<0||told){if(t<0){told=false;clearTimeout(noteT);if(note){note.remove();note=null}}return}
  if(!note){note=document.createElement('div');note.setAttribute('role','status');
    note.style.cssText='position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);box-sizing:border-box;width:max-content;max-width:min(420px,calc(100vw - 32px));padding:14px 20px;border-radius:8px;background:#14171c;color:#f3f0ea;font-size:15px;line-height:1.5;text-align:center;pointer-events:none';cv.after(note)}
  const text=t>GIVE_UP?'Your browser is still not allowing 3D graphics. Closing every browser window and opening it again usually fixes that. Everything else here still works.':'Your browser paused 3D graphics. The picture comes back by itself, usually within two minutes.';
  if(note.textContent!==text)note.textContent=text;
  if(t>GIVE_UP){told=true;noteT=setTimeout(()=>{if(note){note.remove();note=null}},20000)}}
const vis=()=>{if(!document.hidden&&!R&&!off)later(tries?0:300)};
document.addEventListener('visibilitychange',vis);
const view={get R(){return R},
  rest(){off=true;clearTimeout(timer);say(-1);if(R)drop()},
  wake(){off=false;if(R)return;tries=0;since=performance.now();attempt()},
  stop(){store.stop();const i=views.indexOf(store);if(i>=0)views.splice(i,1);document.removeEventListener('visibilitychange',vis);view.rest()}};
since=performance.now();const first=make(cv);
if(first)begin(first,cv);else{cv.style.visibility='hidden';if(!seen()){view.stop();return null}later(1000)}
return view};
window.P12GL.keep=t=>{const v=views[views.length-1];if(v)v.add(t);return t};
})();
