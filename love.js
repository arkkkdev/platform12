/* Platform 12: a full-screen note for one rider, shown once. index.html decides who and when (loveDue) and only then loads this file.
   P12Love.open({name, reduce, onClose}) */
(function(){
const css=`
#loveG{position:fixed;inset:0;z-index:60;overflow:auto;overscroll-behavior:contain;background:radial-gradient(90% 70% at 50% 30%,#ff7fb0 0,#f0347f 48%,#a50f55 100%);color:#fff;font-family:var(--F,system-ui,sans-serif);text-align:center;opacity:0;transition:opacity .35s}
#loveG.on{opacity:1}
#loveG .lv-in{position:relative;z-index:1;min-height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2vh,24px);padding:clamp(20px,3vh,48px) 16px 20px}
#loveG .lv-to{margin:0;font-size:clamp(20px,2.6vw,32px);font-weight:600}
#loveG h1{margin:0;width:100%;font-weight:900;line-height:.92;text-shadow:0 .035em 0 #8d0a47,0 .09em .16em rgba(80,0,40,.45)}
#loveG h1 span{display:flex;justify-content:center;flex-wrap:wrap}
#loveG h1 .a{font-size:min(15.5vw,31vh);letter-spacing:-.01em}
#loveG h1 .b{margin-top:.12em;font-size:min(5.5vw,12vh);color:#ffe3ef}
#loveG h1 i{font-style:normal;display:inline-block;animation:lvWave 1.5s ease-in-out infinite;animation-delay:calc(var(--i)*-.09s)}
#loveG h1 .s{width:.26em}
#loveG .lv-p{display:flex;justify-content:center;gap:clamp(10px,2.4vw,34px)}
#loveG figure{margin:0;padding:9px 9px 0;background:#fff;color:#7a1244;border-radius:5px;box-shadow:0 12px 30px rgba(80,0,40,.4);width:min(27vw,20vh,230px);transform:rotate(var(--r))}
#loveG figure svg{display:block;width:100%;height:auto;border-radius:3px}
#loveG figcaption{padding:7px 0 9px;font-size:clamp(12.5px,1.35vw,17px);font-weight:600;line-height:1.2}
#loveG .lv-k{animation:lvBeat 1.1s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
#loveG .lv-go{min-height:56px;padding:12px 32px;border:0;border-radius:30px;background:#fff;color:#b80f5c;font:700 clamp(18px,1.7vw,22px)/1.2 var(--F,system-ui,sans-serif);cursor:pointer;box-shadow:0 8px 22px rgba(80,0,40,.35)}
#loveG .lv-go:hover{background:#ffe3ef}
#loveG .lv-f{margin:0;max-width:min(94vw,820px);line-height:1.25}#loveG .lv-f b{display:block;font-size:clamp(22px,2.3vw,32px);font-weight:700;margin-bottom:4px}#loveG .lv-f span{font-size:clamp(18px,1.9vw,24px);overflow-wrap:anywhere}
#loveG .lv-x{position:fixed;z-index:3;top:12px;right:16px;width:46px;height:46px;border:0;border-radius:50%;background:#8d0a47;color:#fff;font-size:20px;cursor:pointer}
#loveG button:focus-visible{outline:3px solid #fff;outline-offset:3px}
#loveG .lv-e{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none}
#loveG .lv-e.lv-t{z-index:2}
#loveG .lv-e b{position:absolute;font-weight:400;line-height:1}
#loveG .lv-e .up{bottom:-90px;animation:lvUp var(--d) linear infinite;animation-delay:var(--w)}
#loveG .lv-e .pop{animation:lvPop 1.1s ease-out forwards}
@keyframes lvWave{50%{transform:translateY(-.1em) rotate(-2deg)}}
@keyframes lvBeat{50%{transform:scale(1.16)}}
@keyframes lvUp{to{transform:translate(var(--x),calc(-100vh - 190px)) rotate(var(--t))}}
@keyframes lvPop{to{transform:translate(var(--x),var(--y)) scale(1.5);opacity:0}}
@media(max-width:700px){#loveG h1 .a{font-size:min(29vw,17vh)}#loveG h1 .a .s{width:100%;height:0}#loveG h1 .b{font-size:min(9.7vw,7vh)}#loveG figure{width:min(28vw,16vh);padding:6px 6px 0}}
@media(prefers-reduced-motion:reduce){#loveG *{animation:none!important}#loveG .lv-e .up{bottom:auto;top:var(--s)}}
#loveG.still *{animation:none!important}#loveG.still .lv-e .up{bottom:auto;top:var(--s)}`;
const heart=(x,y,s,c,k)=>`<g transform="translate(${x} ${y}) scale(${s})"><path class="${k||''}" fill="${c}" d="M0 9C-16-2-12-14-5-14-2-14 0-11 0-9 0-11 2-14 5-14 12-14 16-2 0 9Z"/></g>`;
const shut=(x,y,c)=>`<path d="M${x-7} ${y}q7 8 14 0" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>`;
const pic=(bg,s)=>`<svg viewBox="0 0 200 190" aria-hidden="true"><rect width="200" height="190" fill="${bg}"/>${s}</svg>`;
/* a cat sitting, seen from the front, leaning by `t` degrees */
const cat=(x,t,c,d,n)=>`<g transform="translate(${x} 190) rotate(${t})"><path d="M-36 4C-40-46-24-66 0-66S40-46 36 4Z" fill="${c}"/><path d="M-37-82-34-124-12-108ZM37-82 34-124 12-108Z" fill="${c}"/><path d="M-31-96-30-114-18-105ZM31-96 30-114 18-105Z" fill="${n}"/><ellipse cy="-82" rx="40" ry="34" fill="${c}"/>${shut(-16,-84,d)}${shut(16,-84,d)}<ellipse cx="-27" cy="-71" rx="7" ry="4.5" fill="${n}"/><ellipse cx="27" cy="-71" rx="7" ry="4.5" fill="${n}"/><path d="M-4-76h8l-4 5Z" fill="${d}"/><path d="M-8-67q4 5 8 0q4 5 8 0" fill="none" stroke="${d}" stroke-width="2.6" stroke-linecap="round"/></g>`;
const cats=pic('#26365f',`<g stroke="#7d96d8" stroke-width="2.4" stroke-linecap="round" opacity=".7"><path d="M20 14l-5 20M58 34l-5 20M104 8l-5 18M146 38l-5 20M182 12l-5 20M14 78l-5 20M188 82l-5 20"/></g>${cat(66,7,'#f6a04d','#5b2a0c','#ff9fb4')}${cat(134,-7,'#f4f0ea','#4a4352','#ffa9c0')}${heart(100,40,1.5,'#ff4f8b','lv-k')}`);
const bear=pic('#ffd9e6',`${heart(28,34,.7,'#ff9fc0')}${heart(174,30,.9,'#ff9fc0')}${heart(178,98,.6,'#ff9fc0')}${heart(20,104,.6,'#ff9fc0')}
<g fill="#a5683f"><circle cx="64" cy="36" r="18"/><circle cx="136" cy="36" r="18"/><ellipse cx="100" cy="164" rx="56" ry="48"/><ellipse cx="100" cy="72" rx="52" ry="46"/></g><g fill="#e8b98f"><circle cx="64" cy="37" r="9"/><circle cx="136" cy="37" r="9"/><ellipse cx="100" cy="86" rx="22" ry="17"/></g>
<circle cx="78" cy="66" r="5.5" fill="#3b1d0c"/>${shut(122,64,'#3b1d0c')}<ellipse cx="100" cy="79" rx="7" ry="5" fill="#3b1d0c"/><path d="M90 89q10 10 20 0" fill="none" stroke="#3b1d0c" stroke-width="3" stroke-linecap="round"/><ellipse cx="66" cy="82" rx="8" ry="5" fill="#ff8f9f"/><ellipse cx="134" cy="82" rx="8" ry="5" fill="#ff8f9f"/>
${heart(100,152,3.1,'#f0347f','lv-k')}<g fill="#a5683f" stroke="#8a5330" stroke-width="2"><ellipse cx="55" cy="146" rx="21" ry="13" transform="rotate(24 55 146)"/><ellipse cx="145" cy="146" rx="21" ry="13" transform="rotate(-24 145 146)"/></g>`);
/* two penguins under the moon, holding flippers */
const pen=(x,f,bow)=>`<g transform="translate(${x} 176) scale(${f} 1)"><ellipse cx="-14" cy="0" rx="13" ry="6" fill="#ffa63d"/><ellipse cx="14" cy="0" rx="13" ry="6" fill="#ffa63d"/><path d="M26-54q20 12 17 30" fill="none" stroke="#2b3350" stroke-width="13" stroke-linecap="round"/><path d="M-26-54q-18 10-22 30" fill="none" stroke="#2b3350" stroke-width="13" stroke-linecap="round"/><path d="M-34-4C-42-60-34-112 0-112S42-60 34-4Z" fill="#2b3350"/><path d="M-23-4C-28-44-26-62-14-68-26-84-16-98 2-90 18-100 30-84 18-68 27-60 28-42 23-4Z" fill="#fff"/><circle cx="-5" cy="-82" r="4" fill="#1a1f33"/><circle cx="17" cy="-82" r="4" fill="#1a1f33"/><path d="M1-76h12l-4 9Z" fill="#ffa63d"/><ellipse cx="-11" cy="-71" rx="6" ry="4" fill="#ff9fb4"/><ellipse cx="22" cy="-71" rx="5" ry="4" fill="#ff9fb4"/>${bow?'<path d="M-4-112l-17-10v19ZM-4-112l17-10v19Z" fill="#ff4f8b"/><circle cx="-4" cy="-112" r="5" fill="#d21f67"/>':''}</g>`;
const pens=pic('#4a3f86',`<circle cx="156" cy="36" r="20" fill="#ffeeb0"/><g fill="#fff"><circle cx="26" cy="28" r="2"/><circle cx="62" cy="14" r="1.6"/><circle cx="114" cy="22" r="2"/><circle cx="186" cy="74" r="1.8"/><circle cx="12" cy="72" r="1.8"/></g><path d="M0 168q100-18 200 0v22H0Z" fill="#e6f1ff"/>${pen(57,1,false)}${pen(143,-1,true)}${heart(100,58,1.35,'#ff6c9f','lv-k')}`);
const EMO=['😘','😏','💋','😉','❤️','😈','🥰','💕','🙈','😍','💘','🔥'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const TXT='I LOVE YOUUUUUUUUUUUUUUUUUUUUUUUU';
function open(o){
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  const g=document.createElement('div');g.id='loveG';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-labelledby','lvT');if(o.reduce)g.className='still';
  let n=0;const row=s=>[...s].map(c=>c===' '?'<b class="s"></b>':`<i style="--i:${n++}">${c}</i>`).join('');
  const fl=Array.from({length:26},(_,i)=>`<b class="up" style="left:${(i*37+4)%97}%;font-size:${30+i*17%38}px;--d:${9+i*5%8}s;--w:${-(i*2.7%15).toFixed(1)}s;--x:${i*29%90-45}px;--t:${i*47%70-35}deg;--s:${(i*23+6)%92}%">${EMO[i%EMO.length]}</b>`).join('');
  g.innerHTML=`<div class="lv-e" aria-hidden="true">${fl}</div><div class="lv-e lv-t" aria-hidden="true"></div><button class="lv-x" aria-label="Close">✕</button>
<div class="lv-in"><p class="lv-to">Hey ${esc(o.name||'you')} 😏</p><h1 id="lvT" aria-label="I love you"><span class="a" aria-hidden="true">${row(TXT.slice(0,10))}</span><span class="b" aria-hidden="true">${row(TXT.slice(10))}</span></h1>
<div class="lv-p"><figure style="--r:-5deg">${cats}<figcaption>You + me 💕</figcaption></figure><figure style="--r:2deg">${bear}<figcaption>All yours 😉</figcaption></figure><figure style="--r:5deg">${pens}<figcaption>Come here 😘</figcaption></figure></div>
<button class="lv-go">I love you too 💋</button><p class="lv-f"><b>From YOUR CUPCAKEEEEE</b> <span>🧁🧁🧁🧁🤗🤗🤗😍😍🥰🥰🥰🥰🥰🥰😙😙😙😙😙😙😙😘😘😘😘😘😫😫😫😝😝🥵🥵🥵😵‍💫😵‍💫😵‍💫😵‍💫🥹🥹🥹🥹🥹😇😇😇😇😇😇😇</span></p></div>`;
  const old=document.activeElement,top=g.querySelector('.lv-t'),go=g.querySelector('.lv-go'),x=g.querySelector('.lv-x');let done=false;
  const burst=(px,py,k)=>{if(g.classList.contains('still'))return;for(let i=0;i<k;i++){const b=document.createElement('b'),a=Math.random()*6.28,r=90+Math.random()*260;b.className='pop';b.textContent=EMO[Math.random()*EMO.length|0];b.style.cssText=`left:${px-18}px;top:${py-18}px;font-size:36px;--x:${Math.cos(a)*r}px;--y:${Math.sin(a)*r-60}px`;top.appendChild(b);setTimeout(()=>b.remove(),1150)}};
  const close=wait=>{if(done)return;done=true;removeEventListener('keydown',key,true);if(o.onClose)o.onClose();setTimeout(()=>{g.classList.remove('on');setTimeout(()=>{g.remove();st.remove();if(old&&old.isConnected)old.focus({preventScroll:true})},360)},wait)};
  function key(e){e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();close(0)}else if(e.key==='Tab'){e.preventDefault();(document.activeElement===go?x:go).focus()}}
  g.addEventListener('click',e=>{if(e.target.closest('.lv-x'))close(0);else if(e.target.closest('.lv-go')){burst(innerWidth/2,innerHeight*.6,34);close(g.classList.contains('still')?0:900)}else burst(e.clientX,e.clientY,7)});
  addEventListener('keydown',key,true);document.body.appendChild(g);go.focus({preventScroll:true});requestAnimationFrame(()=>requestAnimationFrame(()=>g.classList.add('on')));
}
window.P12Love={open};
})();
