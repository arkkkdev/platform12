/* Platform 12: the avatar editor. index.html loads it, with passengers.js, real.js and wardrobe.js, the first time somebody opens it.
   P12AvatarEdit.open({uid, code: the saved avatar or '', name, reduce, high, save(code) -> promise, onClose(), toast(text), on: things to try on, as {field: number}}).
   Things from the shop (shop.js) can be tried on by everyone. Saving a look with some that aren't owned yet buys them first.
   The big figure and every little picture are the real thing: the same person() the trains use, drawn by one renderer. The pictures are
   made one per frame, so opening a page with thirty hats never makes the figure stutter. */
(function(){
const A=window.P12Avatar,PI=Math.PI;
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e},lerp=(a,b,k)=>a+(b-a)*k;
const css=`
.av{position:fixed;inset:0;z-index:16;display:grid;grid-template-columns:minmax(0,1fr) min(540px,48vw);background:#12151b;color:var(--ink);opacity:0;transition:opacity .3s;outline:none}
.av.in{opacity:1}
.av-s{position:relative;overflow:hidden;background:radial-gradient(60% 46% at 50% 44%,#4a5a78,#28313f 58%,#171b23)}
.av-s canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}.av-s canvas:active{cursor:grabbing}
.av-s>svg{position:absolute;left:50%;top:44%;width:min(300px,60%);transform:translate(-50%,-50%);border-radius:50%}
.av-n{position:absolute;left:max(20px,env(safe-area-inset-left,0px));top:calc(20px + env(safe-area-inset-top,0px));max-width:60%;padding:8px 16px;border-radius:8px;background:rgba(10,12,16,.8);font:600 16px/1.25 var(--F);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.av-t{position:absolute;left:0;right:0;bottom:calc(22px + env(safe-area-inset-bottom,0px));display:flex;justify-content:center;gap:10px;flex-wrap:wrap;padding:0 14px}
.av-b{font:600 15px/1 var(--F);min-height:44px;padding:0 18px;border-radius:8px;border:1px solid rgba(255,255,255,.24);background:rgba(10,12,16,.84);color:var(--ink);cursor:pointer;white-space:nowrap}
.av-b:hover{background:rgba(40,46,55,.95)}.av-b:disabled{opacity:.45;cursor:default}.av-b.go{background:var(--am);border-color:var(--am);color:#0b0d10}.av-b.go:not(:disabled):hover{filter:brightness(1.1)}
.av-p{display:flex;flex-direction:column;min-height:0;background:#14171c;border-left:1px solid rgba(255,255,255,.1)}
.av-h{padding:calc(20px + env(safe-area-inset-top,0px)) 24px 0}.av-h h2{margin:0 0 14px;font-size:24px;font-weight:600;line-height:1.2}
.av-c{display:flex;flex-wrap:wrap;gap:6px;padding-bottom:16px;border-bottom:1px solid rgba(255,255,255,.1)}
.av-c button{font:500 14px/1 var(--F);min-height:40px;padding:0 13px;border-radius:8px;border:1px solid transparent;background:rgba(255,255,255,.06);color:#d5d7da;cursor:pointer}
.av-c button:hover{background:rgba(255,255,255,.12)}.av-c button[aria-selected=true]{background:var(--ink);color:#0b0d10;font-weight:600}
.av-l{flex:1;min-height:0;overflow:auto;padding:18px 24px 24px}
.av-l h3{margin:0 0 10px;font-size:15px;font-weight:600}.av-l h3 span{font-weight:400;color:#a3a6ab;margin-left:8px}
.av-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px;margin-bottom:22px}
.av-g button{display:flex;flex-direction:column;padding:0;border-radius:10px;border:2px solid transparent;background:#232934;color:var(--ink);cursor:pointer;overflow:hidden;font:500 13px/1.25 var(--F)}
.av-g button:hover{background:#2e3643}.av-g button[aria-checked=true]{border-color:var(--am)}
.av-g canvas{display:block;width:100%;aspect-ratio:1}.av-g span{display:grid;place-items:center;min-height:38px;padding:3px 6px 7px;width:100%;box-sizing:border-box;text-align:center}
.av-w{display:flex;flex-wrap:wrap;gap:6px;margin:0 -2px 22px}
.av-w button{width:40px;height:40px;padding:0;border-radius:50%;border:3px solid #14171c;box-shadow:0 0 0 1px rgba(255,255,255,.2);cursor:pointer}
.av-w button:hover{box-shadow:0 0 0 2px rgba(255,255,255,.55)}.av-w button[aria-checked=true]{box-shadow:0 0 0 3px var(--am)}
.av-m{margin:0;padding:12px 24px 0;font-size:14px;line-height:1.4;color:#ffb3a8}.av-m:empty{display:none}
.av-f{display:flex;gap:10px;padding:14px 24px calc(16px + env(safe-area-inset-bottom,0px));border-top:1px solid rgba(255,255,255,.1)}.av-f .go{flex:1}
.av-q{position:absolute;inset:0;z-index:2;display:grid;place-items:center;padding:20px;background:rgba(5,7,10,.65)}.av-q>div{width:min(400px,100%);box-sizing:border-box;padding:24px;border-radius:12px;background:#1a1e25;border:1px solid rgba(255,255,255,.14)}.av-q h2{margin:0 0 16px;font-size:20px;font-weight:600}.av-q p{display:flex;gap:10px;flex-wrap:wrap;margin:0}
.av-g button{position:relative}.av-g em{position:absolute;left:6px;top:6px;display:flex;align-items:center;gap:5px;padding:4px 7px;border-radius:7px;background:rgba(10,12,16,.86);font:600 13px/1 var(--F)}.av-f .go .tk{margin-right:7px}.av-f .go .tk path:first-child{fill:#0b0d10}.av-f .go .tk path+path{stroke:#ffb627}.av-m.ok{color:#d5d7da}
.av :focus-visible{outline:2px solid #8fd3ff;outline-offset:2px}
@media(max-width:900px),(max-aspect-ratio:1/1){.av{grid-template-columns:minmax(0,1fr);grid-template-rows:42% minmax(0,1fr)}.av-p{border-left:0;border-top:1px solid rgba(255,255,255,.1)}.av-h{padding:12px 16px 0}.av-h h2{display:none}.av-c{flex-wrap:nowrap;overflow-x:auto;padding-bottom:12px;scrollbar-width:none}.av-c button{flex:none;min-height:44px}.av-l{padding:14px 16px}.av-f{padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px))}.av-t{bottom:12px}.av-n{top:calc(10px + env(safe-area-inset-top,0px))}.av-g{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}}
@media(max-height:480px) and (min-aspect-ratio:1/1){.av{grid-template-columns:minmax(0,1fr) 54vw;grid-template-rows:none}.av-c{flex-wrap:nowrap;overflow-x:auto}.av-h h2{display:none}}
`;
/* where the camera looks for each page: height, distance, how far the figure is turned. big: the large figure, small: the pictures */
const BIG={all:[.86,5.4,.40],head:[1.42,2.5,.45],face:[1.44,1.9,.22],hat:[1.56,2.9,.40],side:[1.44,2.1,.85],body:[1.12,3.5,.35],legs:[.55,3.4,.45],feet:[.26,2.3,.65],back:[1.08,5.0,2.65]};
const SMALL={all:[.88,4.5,.45],head:[1.45,1.55,.50],face:[1.45,1.10,.12],hat:[1.61,1.72,.42],side:[1.47,1.55,.92],body:[1.12,2.1,.32],legs:[.50,2.5,.45],feet:[.16,1.45,.70],back:[1.06,3.25,2.70]};
const HIDE={hatC:'hat',specsC:'specs',earsC:'ears',neckC:'neck',backC:'back'};
/* colours are shown greys first, then round the colour wheel, and not in the order they are stored in */
const wheel=f=>{const l=A.pal(f).map((c,i)=>{const r=[1,3,5].map(k=>parseInt(c[1].slice(k,k+2),16)/255),M=Math.max(...r),m=Math.min(...r),d=M-m,h=!d?0:M===r[0]?((r[1]-r[2])/d+6)%6:M===r[1]?(r[2]-r[0])/d+2:(r[0]-r[1])/d+4;return{i,c,g:d<.13,h,l:M+m}});
  return f==='skin'||f==='hairC'||f==='eyeC'?l:l.sort((a,b)=>b.g-a.g||(a.g?b.l-a.l:Math.round(a.h*2)-Math.round(b.h*2)||b.l-a.l))};
const api=window.P12AvatarEdit={running:false,open};

/* what of this look the rider doesn't own yet, and what it costs */
const SH=()=>window.P12Shop,wants=v=>SH()?SH().inLook(v).filter(i=>!SH().has(i.id)):[],cost=v=>wants(v).reduce((a,i)=>a+i.p,0);
function open(o){if(api.running)return;api.running=true;
  if(!document.getElementById('avCss')){const s=$('style');s.id='avCss';s.textContent=css;document.head.appendChild(s)}
  const T=window.THREE,reduce=o.reduce,back=document.activeElement,first=A.code(A.values(o.uid,o.code));let v=A.values(o.uid,o.code),past=[],page=0,busy=false,over=false,sit=false,saved=!!o.code;
  const root=$('div','av'),stage=$('div','av-s'),panel=$('div','av-p'),name=$('div','av-n'),tools=$('div','av-t'),head=$('div','av-h','<h2 id="avT">Your avatar</h2>'),tabs=$('div','av-c'),list=$('div','av-l'),foot=$('div','av-f'),msg=$('p','av-m');msg.setAttribute('role','status');
  root.tabIndex=-1;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Your avatar');name.textContent=o.name||'You';
  const btn=(p,t,f,c)=>{const b=$('button','av-b'+(c?' '+c:''),t);b.type='button';b.onclick=f;p.appendChild(b);return b};
  const bRnd=btn(tools,'Surprise me',()=>set(A.random())),bUndo=btn(tools,'Undo',()=>{if(past.length){v=A.parse(past.pop());changed()}}),bSit=btn(tools,'Sit down',()=>{sit=!sit;bSit.textContent=sit?'Stand up':'Sit down'});
  btn(foot,'Close',leave);const bSave=btn(foot,'Save avatar',save,'go');
  tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','What to change');list.setAttribute('role','tabpanel');
  A.PAGES.forEach((p,i)=>{const b=$('button','',p.n);b.type='button';b.setAttribute('role','tab');b.onclick=()=>go(i);tabs.appendChild(b)});
  tabs.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();go((page+d+A.PAGES.length)%A.PAGES.length);tabs.children[page].focus()}});
  head.appendChild(tabs);panel.append(head,list,msg,foot);let cv=$('canvas');stage.append(cv,name,tools);root.append(stage,panel);document.body.appendChild(root);

  /* ---- the 3D part ---- */
  let R=null,env=null,ready=false,PPL=null,me=null,X=null,flat=null;const sc=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.05,30),tc=new T.PerspectiveCamera(24,1,.05,30),tsc=new T.Scene(),C=h=>new T.Color(h).convertSRGBToLinear(),own=[];
  const cap=o.high?2:1.25,view={y:.86,d:5.4,a:.4},spin={v:0,to:0};let hop=1;
  /* the light stands a little to the left of the camera, also behind the figure */
  const light=s=>{const k=new T.DirectionalLight('#ffe9cf',.62);s.add(k);return a=>k.position.set(Math.sin(a+.25)*2.8,2.4,Math.cos(a+.25)*2.8)},lit=light(sc),litS=light(tsc);
  function dress(){R.setPixelRatio(Math.min(devicePixelRatio||1,cap));R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.15;R.setClearColor(0,0);R.autoClear=false;
    const room=new T.Scene();room.background=C('#39414f');[['#fff1dc',6,4,.1,4,0,4,0],['#ffe2b8',3.4,.1,3,3,-4,1.5,2],['#bcd6ff',3,.1,3,3,4,1.5,1],['#ffffff',2.2,3,2,.1,0,1.5,5],['#9fb4ff',2.2,3,2,.1,0,1.8,-5]].forEach(([c,k,w,h,d,x,y,z])=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:C(c).multiplyScalar(k)}));m.position.set(x,y,z);room.add(m)});
    const pm=new T.PMREMGenerator(R);env=pm.fromScene(room,.03).texture;pm.dispose();room.traverse(e=>{if(e.isMesh){e.geometry.dispose();e.material.dispose()}});sc.environment=tsc.environment=env;size()}
  function size(){const w=stage.clientWidth||1,h=stage.clientHeight||1;cam.aspect=w/h;cam.updateProjectionMatrix();if(R)R.setSize(w,h,false)}
  const gfx=window.P12GL({canvas:cv,opts:{antialias:true,alpha:true},down(){R=null},up(r,c){R=r;cv=c;dress()}});
  if(gfx){
    /* passengers.js wants its materials from real.js. There is no carriage here, so these are plain ones that know the cloth and hair tiles */
    X=window.P12Real(T,{low:true,hw:2,ch:2.5,hl:8,step:18,win:[[1,.8]],winY:[1.5,.5]});
    const std=(h,r,m,x)=>{const e=new T.MeshStandardMaterial({color:C(h),roughness:r==null?.7:r,metalness:m||0,...x});e.onBeforeCompile=s=>{s.uniforms.uTiles=X.u.uTiles;s.uniforms.uTile=X.u.uTile};e.customProgramCacheKey=()=>'p12av';return e};
    const none=()=>new T.Object3D();PPL=window.P12Passengers(T,{std,shade:none});
    /* what they stand on: a round piece of the platform, with its yellow edge */
    [[1.02,.10,-.002,'#10131a',.9],[1.0,.012,.001,'#262c38',.8],[.90,.012,.003,'#a8730c',.7],[.78,.012,.005,'#262c38',.8]].forEach(([r,h,y,c,q])=>{const e=new T.Mesh(new T.CylinderGeometry(r,r,h,64),std(c,q));e.position.y=y-h/2;sc.add(e);own.push(e)});
    const[bc,bx]=(()=>{const c=$('canvas');c.width=c.height=64;return[c,c.getContext('2d')]})(),g=bx.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');bx.fillStyle=g;bx.fillRect(0,0,64,64);const sh=new T.Mesh(new T.PlaneGeometry(.85,.85),new T.MeshBasicMaterial({map:new T.CanvasTexture(bc),transparent:true,depthWrite:false}));sh.rotation.x=-PI/2;sh.position.y=.008;sc.add(sh);own.push(sh);
    const bench=new T.Group(),wd=std('#7a4d2e',.55),mt=std('#3a3f47',.4,.5);[[.95,.06,.44,wd,0,.455,-.03],[.06,.43,.36,mt,-.36,.215,-.03],[.06,.43,.36,mt,.36,.215,-.03]].forEach(([w,h,d,m,x,y,z])=>{const e=new T.Mesh(new T.BoxGeometry(w,h,d),m);e.position.set(x,y,z);bench.add(e);own.push(e)});bench.visible=false;sc.add(bench);sc.userData.bench=bench;
    X.tiles().then(()=>{if(over)return;ready=true;build();fill()},()=>{if(over)return;ready=true;build();fill()});
    cv.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX};try{cv.setPointerCapture(e.pointerId)}catch(x){}};cv.onpointermove=e=>{if(drag&&drag.id===e.pointerId){spin.v+=(e.clientX-drag.x)*.011;spin.to=spin.v;drag.x=e.clientX}};cv.onpointerup=()=>{drag=null}
  }else{cv.remove();bSit.remove()}
  let drag=null;
  const gone=p=>{p.root.traverse(e=>{if(e.isMesh){e.geometry.dispose();if(e.material.map)e.material.map.dispose();if(!e.material.vertexColors&&!e.material.isMeshBasicMaterial)e.material.dispose()}})};
  function build(){if(!PPL){if(flat)flat.remove();flat=$('div','',A.face(o.uid,A.code(v))).firstChild;stage.prepend(flat);return}if(!ready)return;
    const old=me;me=PPL.person(null,A.look(o.uid,A.code(v)),true);if(old){me.st.yaw=old.st.yaw;me.st.walk=old.st.walk;sc.remove(old.root)}sc.add(me.root);if(old)gone(old)}

  /* ---- the little pictures ---- */
  let todo=[];const SZ=128;
  function fill(){todo=[...list.querySelectorAll('canvas')].filter(c=>c.dataset.want!==c.dataset.have)}
  function shot(){const c=todo.shift();if(!c||!c.isConnected||c.dataset.want===c.dataset.have)return;const p=PPL.person(null,A.look(o.uid,c.dataset.want),true),[y,d,a]=SMALL[c.dataset.view],W=stage.clientWidth,H=stage.clientHeight,pr=R.getPixelRatio(),s=Math.min(SZ,H*pr,W*pr)/pr;
    for(let i=0;i<12;i++)p.pose(.1,1,0,0,0,null);p.st.blink=1;p.pose(0,1,0,0,0,null);p.root.rotation.y=-0;tsc.add(p.root);tc.position.set(Math.sin(a)*d,y+.07*d,Math.cos(a)*d);tc.lookAt(0,y,0);litS(a);
    R.setViewport(0,H-s,s,s);R.setScissor(0,H-s,s,s);R.setScissorTest(true);R.clear();R.render(tsc,tc);const x=c.getContext('2d');x.clearRect(0,0,SZ,SZ);x.drawImage(R.domElement,0,0,Math.round(s*pr),Math.round(s*pr),0,0,SZ,SZ);c.dataset.have=c.dataset.want;tsc.remove(p.root);gone(p);R.setScissorTest(false);R.setViewport(0,0,W,H)}

  /* ---- the choices ---- */
  const group=(title,f)=>{const h=$('h3','',title+'<span></span>'),id='av-'+f;h.id=id;return h};
  function draw(){const p=A.PAGES[page];list.textContent='';[...tabs.children].forEach((b,i)=>{b.setAttribute('aria-selected',i===page);b.tabIndex=i===page?0:-1});
    p.f.forEach(f=>{const g=$('div','av-g');g.setAttribute('role','radiogroup');g.dataset.f=f;const t={height:'Height',build:'Build',brows:'Eyebrows'}[f]||p.n;if(p.f.length>1)list.appendChild(group(t,f));g.setAttribute('aria-label',t);
      A.LIST[f].forEach((n,i)=>{const it=A.paid(f,i)&&SH()&&SH().item(f,i);if(A.paid(f,i)&&!it)return;const b=$('button','',PPL?'<canvas width="'+SZ+'" height="'+SZ+'"></canvas><span></span>':'<span></span>');b.type='button';b.setAttribute('role','radio');b.lastChild.textContent=n;b.dataset.i=i;if(PPL)b.firstChild.dataset.view=p.view;if(it&&!SH().has(it.id)){b.appendChild($('em','',SH().TICKET+it.p));b.setAttribute('aria-label',n+', '+SH().many(it.p)+' in the shop')}g.appendChild(b)});list.appendChild(g)});
    p.c.forEach(([f,t])=>{const h=group(t,f),w=$('div','av-w');h.dataset.c=f;w.dataset.f=f;w.dataset.c=f;w.setAttribute('role','radiogroup');w.setAttribute('aria-label',t);wheel(f).forEach(({i,c})=>{const b=$('button');b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-label',c[0]);b.title=c[0];b.style.background=c[1];b.dataset.i=i;w.appendChild(b)});
      /* hands the colours to the top of the page when there is a long list below them */
      if(p.f.length===1&&A.LIST[p.f[0]].length>8||page===0)list.insertBefore(w,list.querySelector('.av-g,h3:not([data-c])'));else list.appendChild(w);list.insertBefore(h,w)});
    list.scrollTop=0;marks()}
  function marks(){list.querySelectorAll('[role=radiogroup]').forEach(g=>{const f=g.dataset.f;let any=null;[...g.children].forEach(b=>{const on=+b.dataset.i===v[f];b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1;if(on)any=b;const c=PPL&&b.firstChild;if(c&&c.dataset&&c.dataset.view)c.dataset.want=A.code({...v,[f]:+b.dataset.i,...(f==='hat'||c.dataset.view==='hat'?{}:/^(face|head)$/.test(c.dataset.view)&&f!=='specs'?{hat:0,specs:0}:{}),...(f==='back'?{}:{back:0})})});if(!any)g.firstChild.tabIndex=0;
      const h=g.previousElementSibling;if(h&&h.tagName==='H3'&&g.dataset.c)h.lastChild.textContent=A.pal(f)[v[f]][0]});
    list.querySelectorAll('[data-c]').forEach(e=>{const f=e.dataset.c;e.hidden=HIDE[f]?!v[HIDE[f]]:f==='topC2'?!window.P12Wardrobe.two.includes(A.LIST.top[v.top]):false;e.style.display=e.hidden?'none':''});
    bUndo.disabled=!past.length;pay();fill()}
  /* the button that saves also buys */
  function pay(){const n=cost(v),b=n?SH().balance():0,short=n-b;bSave.disabled=busy||(saved&&A.code(v)===(o.code||first))||(n>0&&(!SH().ready||short>0));if(busy)return;bSave.innerHTML=n?SH().TICKET+'<span></span>':'<span></span>';bSave.lastChild.textContent=n?'Buy for '+n+' and save':'Save avatar';
    msg.classList.toggle('ok',n>0);if(n)msg.textContent=(l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0])(wants(v).map(i=>i.v))+(wants(v).length>1?' are':' is')+' from the shop. '+(!SH().ready?'Still counting your tickets.':short>0?'You have '+SH().many(b)+', so study '+short+' more minute'+(short===1?'':'s')+' on the study train to get '+(wants(v).length>1?'them.':'it.'):'You have '+SH().many(b)+'.');else if(msg.dataset.n)msg.textContent='';msg.dataset.n=n||''}
  list.addEventListener('click',e=>{const b=e.target.closest('button'),g=b&&b.parentElement;if(!g||!g.dataset.f)return;set({...v,[g.dataset.f]:+b.dataset.i})});
  list.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key],b=e.target.closest('[role=radio]');if(!d||!b)return;e.preventDefault();const l=[...b.parentElement.children],n=l[(l.indexOf(b)+d+l.length)%l.length];n.click();n.focus()});
  function set(n){const was=A.code(v),now=A.code(n);if(was===now)return;past.push(was);if(past.length>60)past.shift();v=A.parse(now);changed()}
  function changed(){hop=0;build();marks()}
  function go(i){page=i;const p=A.PAGES[i],w=BIG[p.view];view.to=w;spin.to=0;while(spin.v>PI)spin.v-=PI*2;while(spin.v<-PI)spin.v+=PI*2;draw();tabs.children[i].scrollIntoView({block:'nearest',inline:'nearest'})}

  /* ---- each frame ---- */
  let raf=0,last=performance.now(),sat=0,dist=0;
  function loop(n){raf=requestAnimationFrame(loop);const dt=Math.min(.05,(n-last)/1000),t=n/1000;last=n;if(!R||!ready||!me)return;
    if(todo.length)try{shot()}catch(e){todo=[]}
    const k=reduce?1:1-Math.exp(-dt*7),w=view.to||BIG.all,a=cam.aspect,far=a<.8?.8/a:1;view.y=lerp(view.y,w[0]-(sit?.30:0)*(w[0]>.9?1:.3),k);view.d=lerp(view.d,w[1]*far,k);view.a=lerp(view.a,w[2],k);if(!drag)spin.v=lerp(spin.v,spin.to,k);
    sat=reduce?+sit:lerp(sat,sit?1:0,1-Math.exp(-dt*9));sc.userData.bench.visible=sat>.25;hop=Math.min(1,hop+dt*3.4);me.look.up=reduce?0:.20*hop*(1-hop);me.look.yaw=Math.max(-.7,Math.min(.7,view.a*(view.a>1.6?0:.55)))+Math.sin(t*.6)*.06;me.look.pitch=.02;me.pose(dt,t,sat,0,0,null);me.root.rotation.y=spin.v;sc.userData.bench.rotation.y=spin.v;
    cam.position.set(Math.sin(view.a)*view.d,view.y+.09*view.d,Math.cos(view.a)*view.d);cam.lookAt(0,view.y-.02*view.d,0);lit(view.a);R.clear();R.render(sc,cam)}
  raf=requestAnimationFrame(loop);

  /* ---- saving and leaving ---- */
  function save(){if(busy)return;const l=wants(v),n=cost(v);if(n&&n>SH().balance())return;busy=true;msg.textContent='';bSave.textContent='Saving…';marks();const c=A.code(v);(l.length?SH().buy(l.map(i=>i.id)).then(ok=>{if(!ok)throw 0}):Promise.resolve()).then(()=>o.save(c)).then(()=>{busy=false;if(over)return;o.toast('Your avatar is saved. Other riders will see it on the trains.');end()},()=>{busy=false;if(over)return;draw();msg.textContent="Couldn't save that. Check your internet and try again."})}
  let ask=null;
  function leave(){if(ask){ask.remove();ask=null;root.focus();return}if(!past.length||A.code(v)===first){end();return}
    ask=$('div','av-q','<div role="alertdialog" aria-label="Save your new look?"><h2>Save your new look?</h2><p></p></div>');const p=ask.querySelector('p');const n=cost(v);if(!n||(SH().ready&&n<=SH().balance()))btn(p,n?'Buy for '+n+' tickets and save':'Save avatar',()=>{ask.remove();ask=null;save()},'go');btn(p,"Don't save",()=>end());btn(p,'Keep editing',()=>leave());root.appendChild(ask);p.firstChild.focus()}
  const kd=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();leave();return}if(e.key!=='Tab')return;const f=[...(ask||root).querySelectorAll('button')].filter(b=>!b.disabled&&b.tabIndex>=0&&b.offsetParent),i=f.indexOf(document.activeElement);if(f.length&&(i<0||(e.shiftKey?i===0:i===f.length-1))){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}};
  root.addEventListener('keydown',kd);const ro=new ResizeObserver(size);ro.observe(stage);
  function end(){if(over)return;over=true;api.running=false;cancelAnimationFrame(raf);ro.disconnect();root.classList.remove('in');o.onClose();if(back&&back.isConnected&&back.focus)back.focus({preventScroll:true});
    setTimeout(()=>{root.remove();if(me)gone(me);own.forEach(e=>{e.geometry.dispose();e.material.dispose()});if(env)env.dispose();if(X)X.dispose();if(gfx)gfx.stop()},reduce?0:300)}
  if(!gfx)build();const on=o.on&&Object.keys(o.on),pg=on&&A.PAGES.findIndex(p=>p.f.some(f=>f===on[on.length-1]));go(pg>0?pg:0);if(on){set({...v,...o.on});const b=list.querySelector('.av-g [aria-checked=true]');if(b)b.scrollIntoView({block:'center'})}root.focus({preventScroll:true});requestAnimationFrame(()=>root.classList.add('in'));
  /* for tests */
  api.test={go,set,get v(){return v},get left(){return todo.length},get ready(){return !!me},end}}
})();
