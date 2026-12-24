/* Platform 12: the drop-down menu at the top right of both trains, and the riders list that folds away. Used by train.js and metro.js.

   P12Menu(o) -> menu. o = {root, btn: class of the train's buttons, touch, settings: the train's ctx.settings (index.html) or nothing,
     busy(): true while a card is up or something else has the screen, lock(): take the mouse again}
   menu.el     the button with its list, for the train's own row of buttons
   menu.top    a place in the list for the train's own buttons, above menu.bar
   menu.bar    where emotes, flashcards, quiz battles and the rest put their button. A NEW FEATURE ON A TRAIN GOES HERE, not beside it:
               append a <button>, with its key in a <kbd> after the text. The list closes before the button's own click runs.
   menu.key(e) belongs in the train's keydown handler, after chat, voice and emotes. true: the menu used the key
   The trains still work without this file: they put the buttons in their row then. */
(function(){
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const css=`
.tm{position:relative;pointer-events:auto}
.tm-o{display:flex;align-items:center;gap:9px}
.tm-o::after{content:"";width:7px;height:7px;margin:-4px 1px 0 2px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}
.tm-o[aria-expanded=true]::after{margin-top:4px;transform:rotate(225deg)}
.tm kbd{font:600 13px/1 var(--F);padding:3px 7px;border-radius:5px;background:var(--am);color:#0b0d10}
.tm-l{position:absolute;right:0;top:calc(100% + 8px);z-index:3;box-sizing:border-box;width:max-content;min-width:232px;max-width:calc(100vw - 24px);max-height:calc(100vh - 92px);max-height:calc(100dvh - 92px);overflow:auto;overscroll-behavior:contain;padding:6px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:#101317;box-shadow:0 18px 50px rgba(0,0,0,.5)}
.tm-l[hidden],.tm .tm-l button[hidden]{display:none}.tm-l div{display:contents}
.tm .tm-l button{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;min-height:46px;padding:0 12px;border:0;border-radius:7px;background:none;color:var(--ink);font:500 15px/1.2 var(--F);text-align:left;white-space:nowrap;cursor:pointer}
.tm .tm-l button:hover:enabled{background:rgba(255,255,255,.1)}
.tm .tm-l kbd{margin:0}
.tm .tm-l .tm-s{margin-top:6px;border-top:1px solid rgba(255,255,255,.14);border-radius:0 0 7px 7px}
.tm-f{display:flex;align-items:center;justify-content:space-between;gap:8px}
.tm-f button{flex:none;display:grid;place-items:center;width:44px;height:32px;margin:8px -10px 0 0;padding:0;border:0;border-radius:7px;background:none;color:var(--ink);cursor:pointer}.tm-f button:hover{background:rgba(255,255,255,.12)}
.tm-f button::before{content:"";width:7px;height:7px;margin-top:-4px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}
.tm-f button[aria-expanded=true]::before{margin-top:4px;transform:rotate(225deg)}
.tm-f button[hidden],.tm-shut{display:none!important}
@media(pointer:coarse){.tm-f button{height:44px;margin:2px -10px -6px 0}}
`;
const style=()=>{if(!document.getElementById('tmCss')){const s=$('style');s.id='tmCss';s.textContent=css;document.head.appendChild(s)}};
window.P12Menu=o=>{style();
  const el=$('div','tm'),btn=$('button',o.btn+' tm-o','Menu'+(o.touch?'':'<kbd>M</kbd>')),list=$('div','tm-l'),top=$('div'),bar=$('div');let isOpen=false,relock=false;
  btn.type='button';btn.setAttribute('aria-expanded','false');list.hidden=true;list.append(top,bar);el.append(btn,list);
  if(o.settings){const b=$('button','tm-s','Settings');b.type='button';b.onclick=()=>o.settings({busy:o.busy,back});list.append(b)}
  const back=()=>{o.root.focus({preventScroll:true});if(relock)o.lock();relock=false};
  const items=()=>[...list.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.disabled);
  function open(){if(isOpen||o.busy())return;isOpen=true;relock=!!document.pointerLockElement;if(relock)document.exitPointerLock();list.hidden=false;btn.setAttribute('aria-expanded','true');const f=items()[0];if(f&&!o.touch)f.focus({preventScroll:true})}
  /* again: hand the mouse back to the train as well */
  function close(again){if(!isOpen)return;isOpen=false;list.hidden=true;btn.setAttribute('aria-expanded','false');if(again)back();else if(list.contains(document.activeElement)||document.activeElement===document.body)o.root.focus({preventScroll:true})}
  btn.onclick=()=>isOpen?close(true):open();
  /* before the button's own click, so that whatever it opens finds the train as it was */
  list.addEventListener('click',e=>{if(e.target.closest('button')){const r=relock;close();relock=r}},true);
  o.root.addEventListener('pointerdown',e=>{if(isOpen&&!el.contains(e.target))close()},true);
  return{el,top,bar,open,close,get open_(){return isOpen},
    key(e){if(e.ctrlKey||e.metaKey||e.altKey)return false;const c=e.code;
      if(c==='KeyM'&&!e.repeat&&(isOpen||!o.busy())){e.preventDefault();isOpen?close(true):open();return true}
      if(!isOpen)return false;
      if(c==='Escape'){e.preventDefault();close(true);return true}
      if(c==='ArrowDown'||c==='ArrowUp'){e.preventDefault();const f=items(),i=f.indexOf(document.activeElement);f[(i+(c==='ArrowDown'?1:i<0?0:-1)+f.length)%f.length].focus();return true}
      return false}}};
/* the names on board, behind an arrow beside the line that counts them. stat: that line, already in the page. Closed at first on touch screens */
const KEY='p12riderlist';
window.P12Menu.fold=(stat,list,touch)=>{style();const row=$('div','tm-f'),b=$('button');b.type='button';b.setAttribute('aria-label','Names of the riders on board');stat.replaceWith(row);row.append(stat,b);
  let on=!touch;try{const v=localStorage.getItem(KEY);if(v)on=v==='1'}catch(e){}
  const draw=()=>{b.hidden=list.hidden;b.setAttribute('aria-expanded',String(on));list.classList.toggle('tm-shut',!on)};
  b.onclick=()=>{on=!on;try{localStorage.setItem(KEY,on?'1':'0')}catch(e){}draw()};draw();return draw};
})();
