/* Platform 12: "The Last Train", a first-person ride where you talk with passengers of different ages.
   Self-contained: its own canvas, scene and styles. index.html loads this file the first time someone boards
   and calls P12Metro.open(ctx). ctx = {reduce, high, name, exam(), heard[], save(heard), play(f,delay,dur,vol,type), rumble(v), onClose()} */
(function(){
const T=window.THREE;
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};

/* ================= STORY ================= */
const STOPS=[['Platform 12','十二番線'],['Lantern Street','灯籠通り'],['Market Road','市場通り'],['University','大学前'],['Depot Gate','車庫前'],['Garden Road','花園通り'],['Harbour Terminus','終点・港']];
/* on/off = stop where they board and leave. keep = the two lines this person can leave you with.
   A node is {t:lines, c:[[choice, next node, effect]], next, keep}. Text, choices and keep may be functions of the ride's flags f. */
const CAST=[
{id:'tara',name:'Tara',age:6,stage:'Childhood',who:'Girl in a raincoat',on:0,off:2,side:1,z:-2.1,voice:620,col:'#ffd23f',
 keep:['You can be six and in charge of a train.',"It's not lost. It's just living somewhere else now."],
 start:f=>f.toy===1?'back':f.met.tara?'wait':'a',
 n:{
  a:{t:["You're big. Do you drive the train?"],c:[['Not yet.','b1'],['Only at weekends.','b2']]},
  b1:{t:["Me neither. I'm six. You have to be at least nine."],next:'c'},
  b2:{t:['I knew it. You have a driver face.'],next:'c'},
  c:{t:['I had a train too. A red one. It went under the seats when we turned, and Papa fell asleep, so now it just lives there.'],c:[["I'll look for it.",'q'],["I'm sure it'll turn up.",'n']]},
  q:{t:["It's on the other side. It can't have gone far, it doesn't have a ticket."],quest:'Find the red toy train. It rolled under the seats across from Tara.'},
  n:{t:["That's what grown-ups say about lost things. It's not lost. It's just living somewhere else now."],keep:1},
  wait:{t:["Did you find it? It's red. It rolled across to the other side."]},
  back:{t:["You found it! It's only a bit dusty."],next:'st'},
  st:{t:["Here, this is my best sticker. It goes on your hand, not on your coat."],c:[["What is it?",'s1','sticker'],['Thank you, Tara.','s2','sticker']]},
  s1:{t:["A star. It's a tired star, so be gentle."],next:'z'},
  s2:{t:["You're welcome. That's what you say after. Papa taught me."],next:'z'},
  z:{t:["I'm going to drive it all the way home. You can be six and in charge of a train."],keep:0}}},
{id:'kabir',name:'Kabir',age:34,stage:'New parent',who:'Man, fast asleep',on:0,off:2,side:1,z:-2.9,voice:170,col:'#7fb069',
 keep:['I had all the time in the world, and I spent it looking for something to do.',"The days are very long, and then she's six."],
 start:()=>'a',
 n:{
  a:{t:['Mm. Is this Market Road? No? Good.',"Sorry. She's been awake since five, so I've been awake since five."],c:[['How old is she?','b1'],['Are you all right?','b2']]},
  b1:{t:["Six. Last week she was in a car seat and I was reading the manual for it at a red light."],next:'c'},
  b2:{t:['Tired. The good kind, mostly. Nobody tells you there are kinds.'],next:'c'},
  c:{t:['I used to ride this line at this hour, coming home from concerts. Same seat, I think. Now I know the price of every size of raincoat.'],c:[['Do you miss it?','k0'],["She seems like good company.",'k1']]},
  k0:{t:['The concerts, yes. The person who had all that time? I had all the time in the world, and I spent it looking for something to do.'],keep:0},
  k1:{t:["She told a man on the escalator that I'm scared of moths.","But yes. She is. The days are very long, and then she's six."],keep:1}}},
{id:'rhea',name:'Rhea',age:17,stage:'Class 12',who:'Student with a textbook',on:0,off:3,side:-1,z:-2.9,voice:400,col:'#8fd3ff',
 keep:['Everyone who says they finished in October is lying.','One question before my stop. Then another one.'],
 start:()=>'a',
 n:{
  a:{t:["Sorry, is my bag in your way? It's four kilos of sample papers.",f=>f.exam.text],c:[["I'm stuck on that one too.",'b1'],['Try reading it a seventh time.','b2']]},
  b1:{t:['Really? Everyone in my class says they finished the syllabus in October.'],next:'c'},
  b2:{t:["That's what my brother said. He's an accountant now. He's fine. He's a bit beige."],next:'c'},
  c:{t:['Can I ask you something? Do you ever sit down to study and then tidy your desk for an hour?'],c:[['My desk is spotless.','k0'],['I start with one tiny thing.','d']]},
  d:{t:['How tiny?'],c:[['One question.','k1'],['Finding a pen.','k1b']]},
  k0:{t:["Okay. Good. So it isn't only me. Everyone who says they finished in October is lying."],next:'p0'},
  k1:{t:['One question before my stop. Then another one. I can do that.'],next:'p1'},
  k1b:{t:["That I can do. And then one question before my stop. Then another one."],next:'p1'},
  p0:{t:["Here, have a pen. I've got eleven. My mother buys me one every time she's worried."],fx:'pen',keep:0},
  p1:{t:["Here, have a pen. I've got eleven. My mother buys me one every time she's worried."],fx:'pen',keep:1}}},
{id:'dev',name:'Dev',age:22,stage:'First job',who:'Man in a big blazer',on:1,off:4,side:1,z:2.1,voice:230,col:'#ff8a5c',
 keep:['My name on a real contract. It looks smaller than I imagined.','The first week is free. Ask every silly question you have.'],
 start:()=>'a',
 n:{
  a:{t:["Honest answer. Does this blazer look like it's mine?"],c:[["It looks like your dad's.",'b1'],['It looks great.','b2']]},
  b1:{t:["It is my dad's. He's told the whole building I'm wearing it."],next:'c'},
  b2:{t:["You're kind. The sleeves have their own plans."],next:'c'},
  c:{t:["First job. I start at nine tomorrow. I've been to look at the office twice so I don't get lost. It's one turn from the station."],next:'d'},
  d:{t:["They want this form signed, and my pen is on the kitchen table. That's how ready I am."],c:f=>f.pen===1?[['Here, use this one.','p','givepen'],["They'll have pens there.",'e']]:[["They'll have pens there.",'e'],["I don't have one either.",'e2']]},
  p:{t:["You're a lifesaver. There. My name on a real contract. It looks smaller than I imagined."],next:'g'},
  e:{t:['Right. An office. Famous for pens.'],next:'g'},
  e2:{t:["Then we're both ready."],next:'g'},
  g:{t:["What if they work out that I don't know anything?"],c:[['They hired you knowing that.','h1'],['Ask lots of questions.','h2']]},
  h1:{t:["Huh. I suppose it was on my CV. So the first week is free, and I can ask every silly question I have."],keep:f=>f.pen===2?0:1},
  h2:{t:["One free week of silly questions. I'm going to use all of it."],keep:f=>f.pen===2?0:1}}},
{id:'ananya',name:'Ananya',age:29,stage:'Finding balance',who:'Nurse after a shift',on:2,off:5,side:-1,z:2.9,voice:330,col:'#5fd1c4',
 keep:["I'll put the brushes on the table, where I can see them.","It doesn't get easier. You get better at it."],
 start:()=>'a',
 n:{
  a:{t:["Don't mind me. I'm going to look at the window until I'm a person again."],c:[['Long shift?','b1'],['Take your time.','b2']]},
  b1:{t:["Thirteen hours, children's ward. I've been bitten once, and honestly he had a point."],next:'c'},
  b2:{t:['Thank you. Most people tell me to smile.'],next:'c'},
  c:{t:['A boy asked me today if I live at the hospital. I said no, and then I had to think about it.'],c:[["What do you do when you're not there?",'d'],['Does it get easier?','k1']]},
  d:{t:["I had a whole answer to that once. I used to paint. There's a set of brushes at home that still has the plastic on."],c:[['Open them tonight.','k0'],["They'll keep.",'e']]},
  k0:{t:["Tonight I'm opening a tin of soup. But I'll put the brushes on the table, where I can see them."],keep:0},
  e:{t:["They will. That's the nice thing about brushes, and the bad thing."],c:[['Does the job get easier?','k1'],['What would you paint first?','k2']]},
  k1:{t:["It doesn't get easier. You get better at it. People mix those two up."],keep:1},
  k2:{t:["This. The window, with everyone's faces in it and the city going through them.","All right. I'll put the brushes on the table, where I can see them."],keep:0}}},
{id:'farah',name:'Farah',age:47,stage:'Starting over',who:'Woman with a tote bag',on:3,off:5,side:1,z:-2.1,voice:260,col:'#c89bff',
 keep:['I kept the letter for twenty-nine years. Then I noticed I was still keeping it.','The maths is harder now. Everything around the maths is easier.'],
 start:()=>'a',
 n:{
  a:{t:['Quick question. Do I look like a student to you?'],c:[["You've got the bag for it.",'b1'],['Are you one?','b2']]},
  b1:{t:['The bag was the best part. I bought highlighters in five colours.'],next:'c'},
  b2:{t:["Since Monday! You're the first person who's asked it as a question."],next:'c'},
  c:{t:["First year, civil engineering. I'm forty-seven. A boy in my tutorial asked me where the photocopier was, because he thought I worked there."],c:[['What did you tell him?','d1'],['What did you do before?','d2']]},
  d1:{t:["I told him where it was. I'd found it the day before and I was proud of that."],next:'e'},
  d2:{t:["Payroll, for twenty-two years. I was good at it. You can be good at a thing and still be done with it."],next:'e'},
  e:{t:['My daughter helps me with integration. She sighs exactly the way I used to sigh at her.'],c:[['Why engineering?','k0'],['Is it harder now?','k1']]},
  k0:{t:["They offered me a place at eighteen, and it wasn't a good year for it. I kept the letter for twenty-nine years. Then I noticed I was still keeping it."],keep:0},
  k1:{t:["The maths is harder now. Everything around the maths is easier. I don't mind at all who sits with me."],keep:1}}},
{id:'iyer',name:'Mr Iyer',age:60,stage:'Last day of work',who:"Man in a driver's cap",on:4,off:6,side:-1,z:-2.9,voice:140,col:'#ffb627',
 keep:["The alarm is still set for 3:40. I'd like to find out what it feels like to ignore it.",'A girl with a cello. Then a woman with a cello. Then a woman with a very small cello beside her.'],
 start:()=>'a',
 n:{
  a:{t:['Braking a little late into that curve. Not badly. Just late.'],c:[['You know this train?','b1'],["I didn't notice.",'b2']]},
  b1:{t:["Thirty-six years in the front of it. Today was my last. I've never sat back here at night."],next:'c'},
  b2:{t:["That's the highest praise there is. For thirty-six years I tried to get people not to notice. Today was my last day."],next:'c'},
  c:{t:['They gave me a cake shaped like a carriage. It had the wrong number of doors. I said nothing.'],c:[['What will you do tomorrow?','k0'],['What did you see from up there?','k1']]},
  k0:{t:["The alarm is still set for 3:40. I'd like to find out what it feels like to ignore it."],keep:0},
  k1:{t:['The same people, mostly, getting older.','A girl with a cello. Then a woman with a cello. Then a woman with a very small cello beside her.'],keep:1}}},
{id:'dsouza',name:"Mrs D'Souza",age:81,stage:'Old age',who:'Woman with a cane',on:4,off:6,side:-1,z:1.3,voice:300,col:'#ff9bb3',stands:true,
 keep:['I still keep to the left side of the bench.','Everybody photographs the party. Write down what the kitchen looked like.'],
 start:f=>f.bag?'bag':'a',
 n:{
  bag:{t:["That's a handsome bag. Does it pay for its own seat?"],c:[["Sorry! I'll move it.",'moved','movebag'],["It's mine. Please, sit down.",'moved','movebag']]},
  moved:{t:['Thank you. My knees thank you separately.'],next:'a'},
  a:{t:["Eighty-one, before you ask. People look at me on this train as if I'd done something clever."],next:f=>f.sticker?'star':'b'},
  star:{t:['Is that a star on your hand?'],c:[['A girl called Tara gave it to me.','s1'],["It's a tired star.",'s2']]},
  s1:{t:["Then you must have done something for it. They don't hand those out."],next:'b'},
  s2:{t:['Then it and I will get along.'],next:'b'},
  b:{t:["I'm going to the terminus. My husband used to say you meet a better class of person once the impatient ones get off."],c:[['Is he waiting for you there?','k0'],['What would you tell someone my age?','k1']]},
  k0:{t:["He's eleven years gone. I still keep to the left side of the bench. Look, I've done it just now."],keep:0},
  k1:{t:["Nothing you'd listen to.","All right, one thing. Everybody photographs the party. Write down what the kitchen looked like."],keep:1}}}
];
const TOTAL=CAST.length*2;

/* ================= STYLES ================= */
const css=`
.mt{position:fixed;inset:0;z-index:14;background:#07090c;overflow:hidden;opacity:0;transition:opacity .6s;user-select:none;-webkit-user-select:none;color:var(--ink)}
.mt.in{opacity:1}
.mt canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}
.mt canvas.drag{cursor:grabbing}.mt canvas.hot{cursor:pointer}
.mt .fade{position:absolute;inset:0;background:#05070a;opacity:0;pointer-events:none}
.mt-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:calc(env(safe-area-inset-top,0px) + 16px) max(20px,env(safe-area-inset-right,0px)) 0 max(20px,env(safe-area-inset-left,0px));pointer-events:none}
.mt-top>*{pointer-events:auto}
.mt-line{border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:12px 16px 14px;width:min(420px,60vw);background:rgba(10,12,16,.82)}
.mt-line .now{display:flex;justify-content:space-between;gap:12px;align-items:baseline;font-size:15px;font-weight:600}
.mt-line .now .j{font-family:var(--J);font-size:12px;font-weight:500;color:#c4c7cc}
.mt-line .now span{white-space:nowrap}
.mt-dots{display:flex;align-items:center;margin-top:12px;position:relative;height:12px;justify-content:space-between}
.mt-dots::before{content:"";position:absolute;left:4px;right:4px;top:4px;height:4px;border-radius:2px;background:rgba(255,255,255,.2)}
.mt-dots b{position:absolute;left:4px;top:4px;height:4px;border-radius:2px;background:var(--am)}
.mt-dots i{position:relative;width:12px;height:12px;border-radius:50%;background:#30353c;border:2px solid #0d1014}
.mt-dots i.on{background:var(--am)}
.mt-btns{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.mt-b{font:600 14px/1 var(--F);min-height:44px;padding:0 16px;border-radius:8px;border:1px solid rgba(255,255,255,.22);background:rgba(10,12,16,.82);color:var(--ink);cursor:pointer;white-space:nowrap}
.mt-b:disabled{opacity:.55;cursor:default}
.mt-b:hover:enabled{background:rgba(34,39,47,.95)}
.mt-b.go{background:var(--am);border-color:var(--am);color:#0b0d10}.mt-b.go:hover{filter:brightness(1.1)}
.mt-tag{position:absolute;left:0;top:0;border:0;padding:0;min-width:44px;min-height:44px;display:grid;place-items:center;background:none;cursor:pointer;color:var(--ink);font:600 13px/1 var(--F);will-change:transform}
.mt-tag span{display:flex;align-items:center;gap:8px;background:rgba(10,12,16,.86);border:1px solid rgba(255,255,255,.2);border-radius:99px;padding:8px 13px 8px 10px;white-space:nowrap}
.mt-tag span::before{content:"";width:9px;height:9px;border-radius:50%;background:var(--am)}
.mt-tag.done span::before{background:none;border:2px solid #7be3a6;width:8px;height:8px}
.mt-tag.far span{padding:7px;font-size:0;gap:0}
.mt-tag:hover span,.mt-tag:focus-visible span{padding:8px 13px 8px 10px;font-size:13px;gap:8px;border-color:var(--am)}
.mt-hint{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);max-width:calc(100vw - 32px);width:max-content;padding:11px 18px;border-radius:8px;background:rgba(10,12,16,.82);font-size:15px;text-align:center;transition:opacity .4s;pointer-events:none}
.mt-say{position:absolute;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(720px,calc(100vw - 32px));padding:18px 22px 20px;border-radius:10px;background:rgba(11,13,17,.93);border:1px solid rgba(255,255,255,.14);box-shadow:0 20px 60px rgba(0,0,0,.5)}
.mt-say .nm{display:flex;align-items:baseline;gap:10px;font-size:16px;font-weight:600;color:var(--c)}
.mt-say .nm small{font-size:13px;font-weight:500;color:#b4b8be}
.mt-say p{margin:8px 0 0;font-size:19px;line-height:1.5;min-height:3em}
.mt-ch{display:grid;gap:8px;margin-top:12px}
.mt-ch button{display:flex;gap:12px;align-items:center;text-align:left;font:500 16px/1.3 var(--F);color:var(--ink);min-height:46px;padding:8px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);cursor:pointer}
.mt-ch button:hover{background:rgba(255,255,255,.14)}
.mt-ch button kbd{font:500 13px/1 var(--N);color:#b4b8be}
.mt-ch .nx{justify-self:end}
.mt-card{position:absolute;inset:0;overflow:auto;display:grid;padding:24px 16px;background:rgba(4,6,9,.72)}
.mt-card>div{margin:auto;width:min(760px,100%);background:#f3f0e6;color:#17191d;border-radius:10px;padding:26px 28px 24px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
.mt-card h2{margin:0;font-size:28px;font-weight:600;line-height:1.2}
.mt-card .lead{margin:8px 0 18px;font-size:16px;color:#474c55;max-width:60ch}
.mt-card ul{list-style:none;margin:0 0 20px;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:0 28px}
.mt-card li{display:grid;grid-template-columns:46px minmax(0,1fr);gap:12px;padding:12px 0;border-top:1px solid #d5d0c0;font-size:15px;line-height:1.4}
.mt-card li b{display:block;font-weight:600}
.mt-card li small{font-size:13px;font-weight:400;color:#5d626b}
.mt-card li.no{color:#6d717a}
.mt-st{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;border:2px dashed #aaa595;color:#7b776a;font:700 15px/1 var(--F)}
li.yes .mt-st{border:3px solid #b5371f;color:#b5371f;transform:rotate(-9deg)}
.mt-card .row2{display:flex;gap:10px;flex-wrap:wrap}
.mt-card .mt-b{background:none;border-color:#9c988a;color:#17191d}.mt-card .mt-b:hover{background:#e6e1d2}
.mt-card .mt-b.go{background:#17191d;border-color:#17191d;color:#fff}
.mt :focus-visible{outline:2px solid #8fd3ff;outline-offset:2px}.mt-card :focus-visible{outline-color:#0a5cff}
@media(max-width:640px){.mt-top{flex-wrap:wrap;gap:8px;padding-left:12px;padding-right:12px}.mt-line{width:100%;padding:10px 14px 12px}.mt-btns{width:100%}.mt-b{padding:0 12px}.mt-say{padding:14px 16px 16px}.mt-say p{font-size:17px}.mt-ch button kbd{display:none}.mt-card>div{padding:20px 18px}}
@media(max-height:480px){.mt-say p{min-height:0;font-size:16px}.mt-ch{grid-auto-flow:column;grid-auto-columns:1fr}.mt-line{width:300px;padding:8px 12px 10px}}
`;

/* ================= 3D HELPERS ================= */
const C=h=>new T.Color(h).convertSRGBToLinear();
const M=(h,r,m,o)=>new T.MeshStandardMaterial(Object.assign({color:C(h),roughness:r==null?.7:r,metalness:m||0},o));
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=(c,rx,ry)=>{const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return t};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};const pick=a=>a[Math.floor(rnd()*a.length)];
function rbox(w,h,d,r){r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:4,curveSegments:4});g.translate(0,0,-(d-2*r)/2);return g}
/* merges a group's still parts into one mesh per material, so a whole carriage is a handful of draw calls */
function bake(g){g.updateMatrixWorld(true);const by=new Map();g.traverse(o=>{if(!o.isMesh)return;const k=o.material;if(!by.has(k))by.set(k,[]);let q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrixWorld);by.get(k).push(q);});
  const out=new T.Group();by.forEach((gs,m)=>{const n=gs.reduce((a,q)=>a+q.attributes.position.count,0),p=new Float32Array(n*3),nr=new Float32Array(n*3),uv=new Float32Array(n*2);let i=0;
    gs.forEach(q=>{p.set(q.attributes.position.array,i*3);nr.set(q.attributes.normal.array,i*3);uv.set(q.attributes.uv.array,i*2);i+=q.attributes.position.count;q.dispose()});
    const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('normal',new T.BufferAttribute(nr,3));b.setAttribute('uv',new T.BufferAttribute(uv,2));
    const me=new T.Mesh(b,m);me.castShadow=me.receiveShadow=!m.isMeshBasicMaterial&&!m.transparent;out.add(me)});
  g.traverse(o=>o.geometry&&o.geometry.dispose());return out}
const JF='"IBM Plex Sans JP","Noto Sans JP",sans-serif',EF='"IBM Plex Sans",sans-serif';

/* ================= PEOPLE ================= */
const SK={a:'#c68a62',b:'#a96f4b',c:'#d9a17c',d:'#8d5a3b'};
const LOOK={
 tara:{h:.70,head:1.42,skin:SK.b,hair:'#1d1512',style:'pigtails',top:'#f7c51e',leg:'#3c5a8a',shoe:'#e2483d',cloth:'raincoat',pose:'lap',slim:.95},
 kabir:{h:1.03,skin:SK.b,hair:'#1a1412',style:'short',beard:1,top:'#5d7f58',leg:'#37404d',shoe:'#5a4030',cloth:'sweater',pose:'lap',wide:1.08,asleep:1},
 rhea:{h:.95,skin:SK.a,hair:'#17110f',style:'braid',top:'#f4f5f6',leg:'#26365c',shoe:'#1b1c20',cloth:'uniform',pose:'read',book:'#c43d3d',slim:.92},
 dev:{h:1.05,skin:SK.d,hair:'#120e0d',style:'short',top:'#39414f',leg:'#2b303a',shoe:'#1a1716',cloth:'suit',pose:'read',paper:1,wide:1.12},
 ananya:{h:.98,skin:SK.b,hair:'#1c1310',style:'pony',top:'#2f9d92',leg:'#2f9d92',shoe:'#eceff0',cloth:'scrubs',pose:'lap'},
 farah:{h:.97,skin:SK.c,hair:'#6a5a55',style:'bob',top:'#7b4fa8',leg:'#2e2a33',shoe:'#7a3b2a',cloth:'cardigan',pose:'lap',glasses:1,tote:1},
 iyer:{h:1.0,skin:SK.d,hair:'#c9c7c2',style:'short',top:'#1f2c49',leg:'#1f2c49',shoe:'#141414',cloth:'driver',pose:'lap',cap:1,tash:'#d6d4cf',wide:1.12},
 dsouza:{h:.90,skin:SK.a,hair:'#eceae6',style:'bun',top:'#b3405f',leg:'#6d3349',shoe:'#3b2b28',cloth:'shawl',pose:'lap',glasses:1,cane:1}
};
function torsoTex(o){const[c,x]=cvs(512,256);x.fillStyle=o.top;x.fillRect(0,0,512,256);
  const poly=(col,p)=>{x.fillStyle=col;x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(256+a,b):x.moveTo(256+a,b));x.closePath();x.fill()};
  const dots=(col,ys,dx)=>{x.fillStyle=col;ys.forEach(y=>{x.beginPath();x.arc(256+(dx||0),y,4,0,7);x.fill()})};
  if(o.cloth==='raincoat'){x.fillStyle='rgba(120,80,0,.4)';x.fillRect(254,0,4,256);dots('#8a5b00',[90,140,190],12);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(0,214,512,10)}
  if(o.cloth==='sweater'){for(let y=40;y<256;y+=9){x.fillStyle='rgba(255,255,255,.07)';x.fillRect(0,y,512,3)}x.fillStyle='#e8e0cc';x.fillRect(0,96,512,26);x.fillStyle='#3e5a3b';x.fillRect(0,104,512,10);poly('#d9dde2',[[-30,0],[30,0],[0,46]])}
  if(o.cloth==='uniform'){x.fillStyle='rgba(120,130,150,.25)';x.fillRect(255,30,2,226);poly('#26365c',[[-9,34],[9,34],[14,170],[0,190],[-14,170]]);for(let y=60;y<175;y+=26)poly('#d8b24a',[[-13,y+8],[13,y-4],[13,y+2],[-13,y+14]]);poly('#fff',[[-46,0],[0,38],[-30,56]]);poly('#fff',[[46,0],[0,38],[30,56]]);x.fillStyle='#26365c';x.fillRect(0,232,512,24)}
  if(o.cloth==='suit'){poly('#f3f4f6',[[-44,0],[44,0],[0,170]]);poly('#a8322f',[[-9,22],[9,22],[11,130],[0,150],[-11,130]]);poly('#4a5363',[[-46,0],[-74,60],[-56,70],[0,176],[-6,150]]);poly('#4a5363',[[46,0],[74,60],[56,70],[0,176],[6,150]]);dots('#161a20',[196,226],6)}
  if(o.cloth==='scrubs'){poly(SK.b,[[-30,0],[30,0],[0,66]]);poly('#247d74',[[-40,0],[-30,0],[2,70],[-4,82]]);poly('#247d74',[[40,0],[30,0],[-2,70],[4,82]]);x.strokeStyle='#f1f0ec';x.lineWidth=4;x.beginPath();x.moveTo(226,0);x.lineTo(252,140);x.lineTo(286,0);x.stroke();x.fillStyle='#fff';x.fillRect(236,138,34,44);x.fillStyle='#2b7fd0';x.fillRect(236,138,34,12)}
  if(o.cloth==='cardigan'){poly('#f0e6d6',[[-36,0],[36,0],[24,256],[-24,256]]);poly('#e0a63c',[[-14,34],[0,56],[14,34],[0,42]]);x.fillStyle='rgba(0,0,0,.2)';x.fillRect(228,0,4,256);x.fillRect(280,0,4,256);dots('#4b2c6b',[110,160,210],-32)}
  if(o.cloth==='driver'){poly('#f3f4f6',[[-32,0],[32,0],[0,80]]);poly('#111825',[[-7,18],[7,18],[8,74],[0,84],[-8,74]]);poly('#16213a',[[-34,0],[-56,48],[0,100]]);poly('#16213a',[[34,0],[56,48],[0,100]]);dots('#e6bf56',[120,160,200],-22);dots('#e6bf56',[120,160,200],22);x.fillStyle='#e6bf56';x.fillRect(306,70,34,8)}
  if(o.cloth==='shawl'){for(let i=0;i<40;i++){x.fillStyle=pick(['#e9c0a0','#8b2743','#f0d9b5']);x.beginPath();x.arc(rnd()*512,rnd()*256,4,0,7);x.fill()}poly('#efe3d2',[[-28,0],[28,0],[0,60]])}
  return tex(c)}
const G0={};const shared=(k,f)=>G0[k]||(G0[k]=f());
function person(id){const o=LOOK[id],root=new T.Group(),W=(o.wide||1)*(o.slim||1);
  const skin=M(o.skin,.62),hair=M(o.hair,.55),leg=M(o.leg,.85),shoe=M(o.shoe,.45),top=new T.MeshStandardMaterial({map:torsoTex(o),roughness:.85}),slv=M(o.cloth==='shawl'?'#b3405f':o.top,.85),ink=M('#17110f',.25),mouthM=M('#7a3730',.7);
  const add=(p,g,m,x,y,z)=>{const e=new T.Mesh(g,m);e.position.set(x||0,y||0,z||0);e.castShadow=true;p.add(e);return e};
  const cap=(r,l)=>{const g=new T.CapsuleGeometry(r,l,6,14);g.translate(0,-l/2,0);return g};
  const hips=new T.Group();root.add(hips);
  /* legs */
  const TH=.40,SH=.39,legs=[-1,1].map(s=>{const hip=new T.Group();hip.position.set(s*.088*W,0,0);hips.add(hip);add(hip,cap(o.cloth==='shawl'?.095:.082,TH),leg);const knee=new T.Group();knee.position.y=-TH;hip.add(knee);add(knee,cap(o.cloth==='shawl'?.085:.062,SH-.03),leg);
    const f=add(knee,rbox(.10,.085,.25,.038),shoe,0,-SH-.035,.055);return{hip,knee,f}});
  /* torso */
  const prof=[[0,-.07],[.12,-.07],[.158,0],[.155,.1],[.148,.2],[.16,.32],[.158,.40],[.128,.455],[.07,.49],[.045,.50]].map(([r,y])=>new T.Vector2(r,y));
  const body=new T.Group();hips.add(body);const tg=new T.LatheGeometry(prof,28,-Math.PI,Math.PI*2);tg.scale(1.16*W,1,.80);add(body,tg,top);
  add(body,new T.CylinderGeometry(.047,.055,.12,16),skin,0,.53,0);
  if(o.cloth==='raincoat')add(body,new T.TorusGeometry(.075,.035,10,20),slv,0,.49,-.02).rotation.x=Math.PI/2+.25;
  if(o.cloth==='shawl'){const s=new T.LatheGeometry([[.23,.19],[.226,.30],[.19,.42],[.10,.49],[.06,.505]].map(([r,y])=>new T.Vector2(r,y)),28,-Math.PI+.35+Math.PI,Math.PI*2-.7);s.scale(1.08,1,.86);const sm=M('#e8d3b4',.95);sm.side=T.DoubleSide;add(body,s,sm)}
  /* arms */
  const arms=[-1,1].map(s=>{const sh=new T.Group();sh.position.set(s*.172*W,.392,0);body.add(sh);add(sh,cap(.047,.23),slv);const el=new T.Group();el.position.y=-.24;sh.add(el);
    add(el,cap(.043,o.cloth==='scrubs'?.03:.17),slv);if(o.cloth==='scrubs')add(el,cap(.034,.18),skin);const hd=add(el,new T.SphereGeometry(.043,14,12),skin,0,-.245,0);hd.scale.set(.8,1.2,.95);return{sh,el,hd,s}});
  /* head */
  const hs=(o.head||1.12),head=new T.Group();head.position.y=.565;head.scale.setScalar(hs);body.add(head);
  const hg=new T.SphereGeometry(1,40,30),hp=hg.attributes.position;for(let i=0;i<hp.count;i++){let x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i);if(y<0){const k=y*y;x*=1-.20*k;z*=1-.10*k;if(z>0)z+=.05*k}hp.setXYZ(i,x*.098,y*.122+.105,z*.108)}hg.computeVertexNormals();add(head,hg,skin);
  [-1,1].forEach(s=>{const e=add(head,new T.SphereGeometry(.022,12,10),skin,s*.098,.10,-.004);e.scale.set(.45,1.15,.8)});
  const nose=add(head,new T.SphereGeometry(.0165,14,12),skin,0,.085,.107);nose.scale.set(.85,1.1,1);
  const white=M('#f4f1ea',.35),eyes=[-1,1].map(s=>{const g=new T.Group();g.position.set(s*.037,.115,.0965);g.rotation.y=s*.30;head.add(g);const w=add(g,new T.SphereGeometry(.0165,16,12),white);w.scale.set(1,.82,.42);w.castShadow=false;const p=new T.Group();g.add(p);const q=add(p,new T.SphereGeometry(.0105,14,12),ink,0,0,.0045);q.scale.set(1,1.08,.42);const l=add(p,new T.SphereGeometry(.003,8,6),new T.MeshBasicMaterial({color:0xffffff}),.0035,.0045,.0092);l.castShadow=false;
    const lid=add(g,new T.SphereGeometry(.0185,16,8,0,Math.PI*2,0,Math.PI/2),skin,0,0,0);lid.scale.set(1,.85,.52);lid.castShadow=false;return{g,p,lid}});
  const brows=[-1,1].map(s=>{const b=add(head,new T.CapsuleGeometry(.0036,.021,4,8),M(o.tash||(o.style==='bun'?'#c9c5bf':o.style==='bob'?'#4a3b36':o.hair),.8),s*.038,.147,.101);b.rotation.set(0,s*.3,Math.PI/2+s*-.12);return b});
  const mo=add(head,new T.SphereGeometry(.0175,16,10),mouthM,0,.045,.0985);mo.scale.set(1,.16,.35);
  const smile=add(head,new T.TorusGeometry(.022,.0026,8,18,Math.PI*.72),mouthM,0,.064,.1025);smile.rotation.z=-Math.PI/2-Math.PI*.36;smile.rotation.x=.12;
  if(o.glasses){const gm=M('#3a2a22',.3,.3);[-1,1].forEach(s=>{const r=add(head,new T.TorusGeometry(.0265,.0026,8,26),gm,s*.0385,.113,.110);r.rotation.y=s*.24;const a=add(head,new T.CylinderGeometry(.002,.002,.1,6),gm,s*.082,.117,.055);a.rotation.set(Math.PI/2,0,s*.32)});add(head,new T.CylinderGeometry(.0022,.0022,.022,6),gm,0,.118,.115).rotation.z=Math.PI/2}
  /* hair: a slightly larger head whose face area is pushed inside the skin, which leaves a clean hairline */
  const vol={short:1.10,pigtails:1.10,braid:1.09,pony:1.075,bob:1.18,bun:1.10}[o.style],side=o.style==='short'?-.02:o.style==='bob'?-.75:.05,hh=new T.SphereGeometry(1,64,48),q=hh.attributes.position;
  /* a = how far a point is outside the face opening; blending over a small band keeps the hairline smooth */
  for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),ax=Math.abs(x),bob=o.style==='bob',sh=o.style==='short';
    const part=sh?.56-.16*ax*ax:.56-.5*Math.pow(ax,2.2)*(bob?.5:1),nape=lerp(side,-.62,clamp((.15-z)/.5,0,1));
    const a=Math.max(Math.min(y-part,1),Math.min(y-nape,(.12-z)+(ax>.8?.12:0)));const v=lerp(.88,vol+(sh?.05*clamp(y*2,0,1):0)+(bob&&y<0?.03:0),smooth(a/.16+.42));
    q.setXYZ(i,x*.098*v,y*.122*v+.105,z*.108*v)}hh.computeVertexNormals();add(head,hh,hair);
  if(o.style==='pigtails')[-1,1].forEach(s=>{const t=add(head,new T.SphereGeometry(.040,16,14),hair,s*.128,.125,-.03);t.scale.set(.85,1.35,.9);t.rotation.z=s*.35;add(head,new T.TorusGeometry(.015,.007,8,14),M('#e2483d',.5),s*.105,.155,-.025).rotation.y=Math.PI/2});
  if(o.style==='braid'){for(let i=0;i<11;i++){const b=add(body,new T.SphereGeometry(.034-.0014*i,12,10),hair,.072+.034*Math.min(1,i/4),.64-i*.034,-.085+Math.min(.205,i*.034));b.scale.set(1,.9,.85)}add(body,new T.SphereGeometry(.018,10,8),M('#e8edf5',.6),.10,.285,.12)}
  if(o.style==='pony'){const t=add(head,new T.CapsuleGeometry(.030,.13,6,14),hair,0,.055,-.142);t.rotation.x=.18;add(head,new T.TorusGeometry(.021,.009,8,16),M('#f1f0ec',.6),0,.135,-.122).rotation.x=.5}
  if(o.style==='bun')add(head,new T.SphereGeometry(.05,18,14),hair,0,.20,-.085);
  if(o.beard){const b=new T.SphereGeometry(1,72,54),p=b.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const line=-.30+.42*Math.pow(Math.abs(x),2.2);const lip=z>0?Math.max(Math.abs(y+.49)-.12,Math.abs(x)-.20):1,a=Math.min(line-y,z+.25,lip);const v=lerp(.88,1.05,smooth(a/.14+.4)),k=y<0?y*y:0;p.setXYZ(i,x*(1-.2*k)*.098*v,y*.122*v+.105,(z*(1-.1*k)+(z>0?.05*k:0))*.108*v)}b.computeVertexNormals();add(head,b,hair)}
  if(o.tash){const tm=M(o.tash,.8);[-1,1].forEach(s=>{const t=add(head,new T.CapsuleGeometry(.0068,.022,4,10),tm,s*.0145,.0635,.1055);t.rotation.z=Math.PI/2-s*.35;t.rotation.y=s*.2})}
  if(o.cap){const nv=M('#16213a',.6);const a=add(head,new T.CylinderGeometry(.128,.108,.05,28),nv,0,.208,-.004);a.scale.z=1.08;const b=add(head,new T.CylinderGeometry(.106,.106,.032,28),M('#0d1424',.4),0,.17,-.002);b.scale.z=1.08;const v=add(head,new T.CylinderGeometry(.098,.108,.008,24,1,false,-1.15,2.3),M('#0a0c10',.2),0,.155,.035);v.rotation.x=.22;add(head,new T.SphereGeometry(.013,12,10),M('#e6bf56',.3,.7),0,.19,.118).scale.z=.4}
  /* things they carry */
  const prop=new T.Group();body.add(prop);
  if(o.book){[-1,1].forEach(s=>{const c=add(prop,rbox(.15,.21,.012,.004),M(o.book,.7),s*.073,0,0);c.rotation.y=s*.28;const pg=add(prop,rbox(.138,.196,.014,.004),M('#f6f1e2',.9),s*.072,.004,-.010);pg.rotation.y=s*.28})}
  if(o.paper)add(prop,rbox(.19,.26,.006,.002),M('#f7f6f1',.9));
  prop.position.set(0,.13,.30);prop.rotation.x=.75;
  if(o.tote){const t=add(root,rbox(.30,.32,.13,.03),M('#e6d7b8',.95),.36,.61,-.02);t.userData.sitOnly=1;t.visible=false}
  let cane=null;if(o.cane){cane=new T.Group();root.add(cane);const wm=M('#5b3a22',.4);add(cane,new T.CylinderGeometry(.011,.011,.74,10),wm,0,.37,0);const c=add(cane,new T.TorusGeometry(.036,.011,8,16,Math.PI),wm,0,.74,-.036);c.rotation.y=Math.PI/2}
  if(id==='tara'||id==='rhea'){const bp=add(body,rbox(id==='tara'?.24:.28,.30,.12,.045),M(id==='tara'?'#e2483d':'#39506f',.8),0,.24,-.17);bp.userData.standOnly=1}
  const [bc,bx]=cvs(64,64),bg=bx.createRadialGradient(32,32,2,32,32,32);bg.addColorStop(0,'rgba(0,0,0,.5)');bg.addColorStop(1,'rgba(0,0,0,0)');bx.fillStyle=bg;bx.fillRect(0,0,64,64);
  const blob=new T.Mesh(shared('blob',()=>new T.PlaneGeometry(.75,.75)),new T.MeshBasicMaterial({map:tex(bc),transparent:true,depthWrite:false}));blob.rotation.x=-Math.PI/2;root.add(blob);
  root.scale.setScalar(o.h);const S=o.h,LH=TH+SH+.077;
  const st={blink:1+rnd()*3,look:0,yaw:0,pitch:0,sleep:o.asleep?1:0,mouth:0,walk:0};
  const only=[];root.traverse(e=>{if(e.userData.standOnly||e.userData.sitOnly)only.push(e)});
  /* sit: 0 standing to 1 seated. talk: 0..1. target: world point to look at, or null */
  const wv=new T.Vector3();
  function pose(dt,t,sit,walk,talk,target){
    st.walk+=dt*walk*7.2;const sw=Math.sin(st.walk)*walk*.5,seatY=(.505)/S,standY=LH;
    hips.position.y=lerp(standY,seatY,sit)+Math.abs(Math.cos(st.walk))*walk*.018;hips.position.z=lerp(0,-.06/S,sit);
    legs.forEach((l,i)=>{const s=i?1:-1;l.hip.rotation.x=lerp(sw*s,-1.5,sit);l.hip.rotation.z=lerp(0,s*.06,sit);l.knee.rotation.x=lerp(Math.max(0,-sw*s)*1.3,1.5-(S<.8?.25+.18*Math.sin(t*2.2+i*2):0),sit)});
    const br=Math.sin(t*1.4+S*9)*.004;body.scale.set(1+br,1,1+br*2);body.rotation.x=lerp(.02,o.pose==='read'?.06:-.03,sit)+st.sleep*.05;
    const read=o.pose==='read'?1:0;
    arms.forEach((a,i)=>{const s=a.s,g=talk&&i===1?Math.max(0,Math.sin(t*2.3+S*5))*.35*talk:0;
      a.sh.rotation.x=lerp(-sw*s*.8,read?-.62:-.42-g*.5,Math.max(sit,read*.7));a.sh.rotation.z=lerp(s*.09,read?s*-.04:s*.10,sit);
      a.el.rotation.x=lerp(-.18,read?-1.15:-1.02-g,Math.max(sit,read*.7));a.el.rotation.z=lerp(0,-s*(read?.42:.48),sit)});
    if(cane){cane.position.set(lerp(.27,.10,sit),0,lerp(.12,.44,sit));if(!sit){arms[1].sh.rotation.x=-.42;arms[1].el.rotation.x=-.45}}
    only.forEach(e=>e.visible=e.userData.sitOnly?sit>.6:sit<.5);
    prop.visible=true;blob.visible=true;blob.position.set(0,.012,sit*.32);blob.material.opacity=1-.45*sit;
    /* head */
    let ty=0,tp=read&&sit>.5?.34:.03;if(target&&!st.sleepHold){wv.copy(target);head.parent.worldToLocal(wv);wv.sub(head.position);ty=clamp(Math.atan2(wv.x,wv.z),-1.15,1.15);tp=clamp(-Math.atan2(wv.y-.11,Math.hypot(wv.x,wv.z)),-.5,.5)}else if(!read)ty=Math.sin(t*.23+S*40)*.35*(1-st.sleep);
    if(st.sleep>.5){tp=.42+Math.sin(t*1.1)*.02;ty=.18}
    const k=1-Math.exp(-dt*5);st.yaw+=(ty-st.yaw)*k;st.pitch+=(tp-st.pitch)*k;head.rotation.set(st.pitch+(talk?Math.sin(t*5.1)*.018*talk:0),st.yaw*.85,st.sleep*.14);
    eyes.forEach(e=>{e.p.position.x=clamp(st.yaw*.15,-1,1)*.004;st.blink>0||0});
    st.blink-=dt;const bl=st.blink<0?1:0;if(st.blink<-.12)st.blink=1.8+Math.random()*3.5;const shut=Math.max(bl,st.sleep>.5?1:0);eyes.forEach(e=>{e.lid.rotation.x=lerp(-.62,.95,shut);e.g.scale.y=lerp(1,.5,shut)});
    const mt=talk?(.25+.75*Math.abs(Math.sin(t*13+Math.sin(t*7)*2)))*talk:0;st.mouth+=(mt-st.mouth)*Math.min(1,dt*22);mo.visible=st.mouth>.06;mo.scale.y=.12+st.mouth*.55;smile.visible=st.mouth<=.06;
    brows.forEach(b=>b.position.y=.147+st.mouth*.004)}
  const hit=new T.Mesh(new T.CylinderGeometry(.27,.27,1,8),new T.MeshBasicMaterial({visible:false}));root.add(hit);
  return{root,pose,st,head,hit,H:S,headY:sit=>(lerp(LH,.505/S,sit)+.565+.13*hs)*S,setHit(sit){const h=(lerp(LH,.505/S,sit)+.85);hit.scale.y=h;hit.position.set(0,h/2,sit*.1)}}}

/* ================= THE CARRIAGE ================= */
const CL=15,CW=1.42,CH=2.3,DOORS=[-5,0,5],DW=.66;
function carriage(mats){const g=new T.Group(),B=(w,h,d,m,x,y,z,r)=>{const e=new T.Mesh(r?rbox(w,h,d,r):new T.BoxGeometry(w,h,d),m);e.position.set(x,y,z);g.add(e);return e};
  const fl=new T.Mesh(new T.PlaneGeometry(CW*2,CL+.7),mats.floor);fl.rotation.x=-Math.PI/2;g.add(fl);
  const yl=.012;[-1,1].forEach(s=>DOORS.forEach(z=>B(.14,.006,DW*2,mats.yellow,s*(CW-.10),yl/2,z)));
  /* ceiling: centre panel, slopes, two long lights, air vents */
  B(1.1,.04,CL,mats.wall,0,CH,0);[-1,1].forEach(s=>{const p=B(.98,.03,CL,mats.wall,s*1.0,CH-.035,0);p.rotation.z=-s*.10;B(.15,.025,CL-.5,mats.light,s*.56,CH-.018,0);B(.05,.03,CL,mats.trim,s*.45,CH-.022,0);B(.05,.03,CL,mats.trim,s*.67,CH-.028,0)});
  for(let z=-6.5;z<7;z+=1.3)B(.5,.02,.5,mats.vent,0,CH-.022,z);
  [-1,1].forEach(s=>{const X=s*CW;
    B(.06,.30,CL,mats.wall,X,CH-.12,0);
    const segs=[[-CL/2,-5-DW],[-5+DW,-DW],[DW,5-DW],[5+DW,CL/2]];
    segs.forEach(([a,b],i)=>{const m=(a+b)/2,l=b-a;
      B(.06,.92,l,mats.wall,X,.46,m);B(.06,.18,l,mats.wall,X,1.98,m);[a+.09,b-.09].forEach(z=>B(.07,1.2,.18,mats.wall,X,1.45,z));
      [[.94],[1.88]].forEach(([y])=>B(.03,.035,l-.34,mats.metal,X-s*.035,y,m));
      if(l>3)B(.035,.98,.045,mats.metal,X-s*.02,1.41,m);
      /* bench */
      const n=l-.16;B(.46,.10,n,mats.seat,s*(CW-.27),.42,m,.045);const bk=B(.09,.46,n,mats.seat,s*(CW-.085),.70,m,.04);bk.rotation.z=-s*.10;B(.38,.30,n-.1,mats.under,s*(CW-.22),.20,m);
      const k=Math.round(n/.8);for(let j=1;j<k;j++)B(.465,.105,.012,mats.seam,s*(CW-.27),.42,m-n/2+n*j/k,.005);
      /* end screens and poles by the doors */
      [a+.04,b-.04].forEach((z,j)=>{if((i===0&&j===0)||(i===3&&j===1))return;B(.44,.62,.022,mats.panel,s*(CW-.27),.78,z,.01);const p=new T.Mesh(new T.CylinderGeometry(.017,.017,CH,14),mats.metal);p.position.set(s*(CW-.50),CH/2,z);g.add(p);B(.5,.026,.026,mats.metal,s*(CW-.26),1.10,z)});
      /* luggage rack and strap rail */
      if(l>3){for(let r=0;r<4;r++){const q=new T.Mesh(new T.CylinderGeometry(.009,.009,n,8),mats.metal);q.rotation.x=Math.PI/2;q.position.set(s*(CW-.08-r*.085),1.80-.0*r,m);g.add(q)}[m-n/2+.2,m,m+n/2-.2].forEach(z=>B(.33,.02,.02,mats.metal,s*(CW-.18),1.79,z))}
    });
    const rl=new T.Mesh(new T.CylinderGeometry(.015,.015,CL-.6,10),mats.metal);rl.rotation.x=Math.PI/2;rl.position.set(s*.72,1.96,0);g.add(rl);
    for(let z=-6;z<=6;z+=2)B(.02,.30,.02,mats.metal,s*.72,2.11,z);
    /* door header and frame */
    DOORS.forEach(z=>{B(.12,.36,DW*2+.12,mats.wall,X-s*.03,1.99,z);[-1,1].forEach(k=>B(.08,1.86,.05,mats.metal,X-s*.01,.93,z+k*(DW+.02)))})});
  [-2.5,2.5].forEach(z=>{const p=new T.Mesh(new T.CylinderGeometry(.018,.018,CH,14),mats.metal);p.position.set(0,CH/2,z);g.add(p)});
  /* open gangway to the next carriage */
  [-1,1].forEach(e=>{const z=e*CL/2;[-1,1].forEach(s=>B(.72,CH,.10,mats.wall,s*1.06,CH/2,z));B(2.8,.30,.10,mats.wall,0,CH-.14,z);[-1,1].forEach(s=>B(.05,CH-.28,.14,mats.metal,s*.70,(CH-.28)/2,z));
    [-1,1].forEach(s=>B(.04,CH,.6,mats.rubber,s*.74,CH/2,z+e*.32));B(1.5,.04,.6,mats.rubber,0,CH-.26,z+e*.32)});
  return bake(g)}

/* ================= CITY OUTSIDE ================= */
function skyline(kind){const W=2048,H=512,[c,x]=cvs(W,H);let X=0;const neon=['#ff4d6d','#4de1ff','#ffb238','#5dff9a','#ff5ad1','#b98bff'],words=['夜食','ホテル','薬局','カラオケ','珈琲','本屋','ラーメン','24H'];
  while(X<W-10){const near=kind==='near';const w=Math.min(W-X,(near?150:kind==='mid'?90:34)+rnd()*(near?160:kind==='mid'?90:46)),h=H*(near?.42+rnd()*.5:kind==='mid'?.35+rnd()*.6:.25+rnd()*rnd()*.7),y=H-h;
    if(near&&rnd()<.22){X+=w*.6;continue}
    x.fillStyle=near?pick(['#1b2129','#232830','#262320','#1d2624']):kind==='mid'?pick(['#121a24','#162029','#19202a']):pick(['#0e1a28','#101e2d','#0d1826']);x.fillRect(X,y,w,h);
    if(near){x.fillStyle='rgba(255,255,255,.05)';x.fillRect(X,y,w,5);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(X+w-7,y,7,h)}
    const cw=near?26:kind==='mid'?13:6,ch=near?34:kind==='mid'?17:8,on=near?.42:kind==='mid'?.40:.30;
    for(let yy=y+ch*.6;yy<H-ch;yy+=ch)for(let xx=X+cw*.4;xx<X+w-cw;xx+=cw)if(rnd()<on){x.globalAlpha=.35+rnd()*.65;x.fillStyle=rnd()<.68?pick(['#ffd79a','#ffe9c4','#ffc36e']):pick(['#cfe8ff','#9fd2ff']);x.fillRect(xx,yy,cw*.6,ch*.55);if(near&&rnd()<.4){x.fillStyle='rgba(20,16,14,.6)';x.fillRect(xx,yy,cw*.6,ch*.2)}}
    x.globalAlpha=1;
    if(near&&rnd()<.75){const col=pick(neon),wd=pick(words);x.save();x.shadowColor=col;x.shadowBlur=22;x.fillStyle=col;x.font='700 34px '+JF;x.textAlign='center';const nx=X+20+rnd()*(w-40),ny=y+44;[...wd].forEach((k,i)=>{x.fillText(k,nx,ny+i*38);x.fillText(k,nx,ny+i*38)});x.restore()}
    if(kind==='far'&&rnd()<.3){x.fillStyle='#ff4a3d';x.fillRect(X+w/2,y-5,3,3)}
    X+=w+(near?6+rnd()*50:2)}
  const t=tex(c,1,1);return t}

/* ================= THE RIDE ================= */
let open=null;
function start(ctx){
  if(open)return true;if(!T||!T.CapsuleGeometry)return false;
  const cv=$('canvas');let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch(e){return false}
  if(!document.getElementById('mtCss')){const s=$('style');s.id='mtCss';s.textContent=css;document.head.appendChild(s)}
  seed=7;const reduce=ctx.reduce,back=document.activeElement;
  let PR=Math.min(devicePixelRatio||1,ctx.high?1.5:1);R.setPixelRatio(PR);R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.98;
  R.shadowMap.enabled=!!ctx.high;R.shadowMap.type=T.PCFSoftShadowMap;
  const root=$('div','mt');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','The Last Train, a first-person train ride');
  const fade=$('div','fade'),tags=$('div'),topB=$('div','mt-top'),line=$('div','mt-line'),btns=$('div','mt-btns'),hint=$('div','mt-hint'),say=$('div','mt-say');say.hidden=true;hint.setAttribute('aria-live','polite');
  const bNext=$('button','mt-b','Next stop'),bTick=$('button','mt-b'),bQuit=$('button','mt-b','Leave');btns.append(bNext,bTick,bQuit);topB.append(line,btns);root.append(cv,tags,fade,topB,hint,say);document.body.appendChild(root);
  line.innerHTML='<div class="now"><span id="mtNow"></span><span class="j" id="mtJ"></span></div><div class="mt-dots"><b id="mtBar"></b>'+STOPS.map(()=>'<i></i>').join('')+'</div>';
  const nowE=line.querySelector('#mtNow'),jE=line.querySelector('#mtJ'),bar=line.querySelector('#mtBar'),dots=[...line.querySelectorAll('i')];

  /* ---- scene ---- */
  const sc=new T.Scene();sc.background=C('#0a1420');const cam=new T.PerspectiveCamera(66,1,.05,400);
  /* soft reflections for metal, from a tiny room with two light strips */
  {const e=new T.Scene();e.background=new T.Color(.06,.07,.09);const lm=new T.MeshBasicMaterial();lm.color.setScalar(7);[-1,1].forEach(s=>{const b=new T.Mesh(new T.BoxGeometry(.5,.1,9),lm);b.position.set(s*1.4,2.6,0);e.add(b)});const wl=new T.MeshBasicMaterial({color:new T.Color(.27,.25,.22),side:T.BackSide});const w=new T.Mesh(new T.BoxGeometry(8,6,12),wl);e.add(w);const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(e,.03).texture;pm.dispose()}
  const [fc,fx]=cvs(512,512);fx.fillStyle='#676c73';fx.fillRect(0,0,512,512);for(let i=0;i<9000;i++){const v=pick([70,95,150,175,190]);fx.fillStyle=`rgba(${v},${v+3},${v+8},.5)`;fx.fillRect(rnd()*512,rnd()*512,2,2)}
  const [qc,qx]=cvs(128,128);qx.fillStyle='#1d6f63';qx.fillRect(0,0,128,128);for(let y=0;y<8;y++)for(let x=0;x<8;x++){qx.fillStyle=(x+y)%2?'rgba(255,255,255,.07)':'rgba(0,0,0,.10)';qx.fillRect(x*16,y*16,16,16);if((x*3+y)%8===0){qx.fillStyle='rgba(255,196,84,.55)';qx.fillRect(x*16+6,y*16+6,4,4)}}
  const mats={floor:new T.MeshStandardMaterial({map:tex(fc,3,15),roughness:.42}),wall:M('#d9d4c6',.55),trim:M('#c9c7bf',.6),vent:M('#8f9296',.6),metal:M('#d5d8dc',.22,1),seat:new T.MeshStandardMaterial({map:tex(qc,2.2,2.2),roughness:.95}),seam:M('#0f443c',.9),under:M('#53585f',.6),panel:M('#cfd5d6',.25,.1),rubber:M('#2c3036',.9),yellow:M('#f2b51d',.7),light:new T.MeshBasicMaterial({color:new T.Color(3.2,3,2.6)})};
  const car=carriage(mats);sc.add(car);[-1,1].forEach(e=>{const n=car.clone();n.position.z=e*(CL+.6);sc.add(n);const w=new T.Mesh(new T.PlaneGeometry(1.5,2.1),mats.vent);w.position.set(0,1.05,e*(CL*1.5+.7));w.rotation.y=e>0?Math.PI:0;const g=new T.Mesh(new T.PlaneGeometry(.6,.8),mats.rubber);g.position.set(0,1.45,e*(CL*1.5+.68));g.rotation.y=w.rotation.y;sc.add(w,g)});
  sc.add(new T.HemisphereLight(C('#ffe9cc'),C('#4d4a48'),.40));
  const key=new T.DirectionalLight(C('#ffe8c8'),.80);key.position.set(.7,5,1.1);key.castShadow=!!ctx.high;key.shadow.mapSize.set(2048,1024);Object.assign(key.shadow.camera,{left:-8,right:8,top:3,bottom:-3,near:2.65,far:7});key.shadow.camera.up.set(1,0,0);key.shadow.bias=-.0006;key.shadow.normalBias=.012;key.shadow.radius=4;sc.add(key,key.target);
  car.children.forEach(m=>{if(m.material===mats.wall||m.material===mats.trim||m.material===mats.vent)m.castShadow=false});
  /* glass with rain streaks */
  const [rc,rx]=cvs(512,256);for(let i=0;i<150;i++){const x=rnd()*512,y=rnd()*256,l=10+rnd()*46;const g=rx.createLinearGradient(x,y,x+l,y+l*.35);g.addColorStop(0,'rgba(200,225,240,0)');g.addColorStop(1,'rgba(215,235,250,.45)');rx.strokeStyle=g;rx.lineWidth=.8+rnd();rx.beginPath();rx.moveTo(x,y);rx.lineTo(x+l,y+l*.35);rx.stroke()}
  const rainT=tex(rc,1.6,1),glass=new T.MeshStandardMaterial({color:C('#0b1218'),roughness:.05,transparent:true,opacity:.16,depthWrite:false}),streak=new T.MeshBasicMaterial({map:rainT,transparent:true,depthWrite:false,opacity:.75});
  [-1,1].forEach(s=>[[-2.5,3.4],[2.5,3.4],[-6.55,1.6],[6.55,1.6]].forEach(([z,l])=>[glass,streak].forEach((m,i)=>{const p=new T.Mesh(new T.PlaneGeometry(l,.96),m);p.rotation.y=-s*Math.PI/2;p.position.set(s*(CW+.01+i*.015),1.41,z);if(s<0&&i)p.scale.x=-1;sc.add(p)})));
  /* doors: right side opens */
  const doorM=M('#c9ced3',.3,.75),leaves=[];
  [-1,1].forEach(s=>DOORS.forEach(z=>[-1,1].forEach(k=>{const g=new T.Group();const w=DW,B=(h,d,y,zz)=>{const e=new T.Mesh(new T.BoxGeometry(.035,h,d),doorM);e.position.set(0,y,zz);e.receiveShadow=true;g.add(e)};
    B(.78,w,.39,0);B(.14,w,1.75,0);B(.92,.10,1.23,-w/2+.05);B(.92,.10,1.23,w/2-.05);const gl=new T.Mesh(new T.PlaneGeometry(w-.2,.92),glass);gl.rotation.y=-s*Math.PI/2;gl.position.y=1.22;g.add(gl);const ru=new T.Mesh(new T.BoxGeometry(.04,1.82,.014),mats.rubber);ru.position.set(0,.91,-k*(w/2-.007));g.add(ru);
    g.position.set(s*(CW+.015),0,z+k*w/2);sc.add(g);if(s>0)leaves.push({g,z:z+k*w/2,k})})));
  /* screens above the doors */
  const [lc,lx]=cvs(1024,192),lcdT=tex(lc),lcdM=new T.MeshBasicMaterial({map:lcdT});
  [-1,1].forEach(s=>DOORS.forEach(z=>{const p=new T.Mesh(new T.PlaneGeometry(1.12,.21),lcdM);p.rotation.y=-s*Math.PI/2;p.position.set(s*(CW-.095),1.985,z);sc.add(p)}));
  function lcd(a,j,b){lx.fillStyle='#0c1118';lx.fillRect(0,0,1024,192);lx.fillStyle='#ffb627';lx.fillRect(0,0,10,192);lx.fillStyle='#aeb6c0';lx.font='500 34px '+EF;lx.fillText(b,36,48);lx.fillStyle='#fff';lx.font='600 60px '+EF;lx.fillText(a,36,118);lx.fillStyle='#ffb627';lx.font='500 40px '+JF;lx.textAlign='right';lx.fillText(j,992,52);lx.textAlign='left';
    const y=162;lx.fillStyle='#3a4350';lx.fillRect(40,y-3,944,6);STOPS.forEach((_,i)=>{lx.beginPath();lx.arc(40+i*944/6,y,11,0,7);lx.fillStyle=i<=stop?'#ffb627':'#e8ecf0';lx.fill()});lcdT.needsUpdate=true}
  /* adverts over the windows */
  const ads=[['Night Library','夜の図書館','Open until the last train','#1f4e79'],['Moon Curry House','月カレー','Half price after 9 PM','#a3401f'],['Lost something?','お忘れ物','Ask at Depot Gate','#2f6b4a'],['Piano for beginners','はじめてのピアノ','Any age. Really, any age.','#6b3f7d']];
  [-1,1].forEach((s,a)=>[-2.5,2.5].forEach((z,b)=>[-.85,.85].forEach((o,c)=>{const d=ads[(a*2+b*3+c)%4],[k,x]=cvs(800,128);x.fillStyle=d[3];x.fillRect(0,0,800,128);x.fillStyle='rgba(255,255,255,.10)';x.beginPath();x.arc(720,64,90,0,7);x.fill();x.fillStyle='#fff';x.font='600 42px '+EF;x.fillText(d[0],22,56);x.font='500 25px '+EF;x.fillStyle='rgba(255,255,255,.88)';x.fillText(d[2],22,100);x.font='500 34px '+JF;x.textAlign='right';x.fillText(d[1],778,76);x.textAlign='left';const p=new T.Mesh(new T.PlaneGeometry(1.1,.17),new T.MeshStandardMaterial({map:tex(k),roughness:.6}));p.rotation.set(0,-s*Math.PI/2,0);p.position.set(s*(CW-.034),2.0,z+o);sc.add(p)})));
  /* hanging straps, which swing with the train */
  const straps=[];{const g=new T.Group();const a=new T.Mesh(new T.BoxGeometry(.022,.17,.006),mats.trim);a.position.y=-.085;const r=new T.Mesh(new T.TorusGeometry(.046,.0085,8,20),mats.trim);r.position.y=-.215;g.add(a,r);const one=bake(g).children[0].geometry,sm=M('#f0eee6',.4);
    [-1,1].forEach(s=>{for(let z=-4.1;z<=4.2;z+=.42){if(DOORS.some(d=>Math.abs(z-d)<.5))continue;const m=new T.Mesh(one,sm);m.position.set(s*.72,1.95,z);m.castShadow=true;sc.add(m);straps.push(m)}})}
  /* the bag on the seat and the toy under it */
  const bag=new T.Group();{const m=M('#d4622f',.85),d=M('#8f3d1a',.85);const b=new T.Mesh(rbox(.34,.40,.20,.075),m);b.position.y=.20;const p=new T.Mesh(rbox(.25,.17,.07,.03),d);p.position.set(0,.12,.11);const h=new T.Mesh(new T.TorusGeometry(.045,.011,8,16,Math.PI),d);h.position.y=.395;bag.add(b,p,h);bag.children.forEach(e=>e.castShadow=true);bag.position.set(-(CW-.30),.47,1.3);bag.rotation.set(-.12,Math.PI/2,0,'YXZ');sc.add(bag)}
  const toy=new T.Group();{const r=M('#e02f2a',.35),y=M('#ffd23f',.4),k=M('#1c1f24',.5),b=M('#cfe8ff',.2);const A=(g,m,x,yy,z)=>{const e=new T.Mesh(g,m);e.position.set(x,yy,z);e.castShadow=true;toy.add(e)};A(rbox(.075,.06,.19,.02),r,0,.058,0);A(rbox(.07,.055,.075,.015),r,0,.105,-.05);A(rbox(.074,.024,.05,.005),b,0,.108,-.05);A(new T.CylinderGeometry(.012,.016,.045,12),y,0,.105,.055);A(rbox(.08,.012,.20,.004),y,0,.038,0);[-.06,0,.06].forEach(z=>[-1,1].forEach(s=>{const w=new T.Mesh(new T.CylinderGeometry(.02,.02,.014,16),k);w.rotation.z=Math.PI/2;w.position.set(s*.04,.02,z);toy.add(w)}));toy.position.set(-.90,0,-1.75);toy.rotation.y=.7;sc.add(toy)}

  /* ---- outside ---- */
  const outs=[];const layer=(t,w,h,x,y,wrapW,tint)=>[-1,1].forEach(s=>{const m=t.clone();m.needsUpdate=true;m.wrapS=T.RepeatWrapping;m.repeat.set(w/wrapW*(s>0?1:-1),1);const mt=new T.MeshBasicMaterial({map:m,transparent:true,alphaTest:.02,depthWrite:false,toneMapped:false});mt.color.setScalar(tint);const p=new T.Mesh(new T.PlaneGeometry(w,h),mt);p.rotation.y=-s*Math.PI/2;p.position.set(s*x,y,0);p.renderOrder=-10+30/x;sc.add(p);outs.push({m,s,wrapW,w,p,off:s*.37})});
  {const [c,x]=cvs(16,256),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#050a12');g.addColorStop(.62,'#12304a');g.addColorStop(1,'#33566b');x.fillStyle=g;x.fillRect(0,0,16,256);[-1,1].forEach(s=>{const p=new T.Mesh(new T.PlaneGeometry(700,110),new T.MeshBasicMaterial({map:tex(c),toneMapped:false,depthWrite:false}));p.rotation.y=-s*Math.PI/2;p.position.set(s*150,28,0);p.renderOrder=-20;sc.add(p)})}
  layer(skyline('far'),620,46,120,10,170,.75);layer(skyline('mid'),330,32,48,5,105,.95);layer(skyline('near'),170,17,17,0,62,1.15);
  outs.forEach(o=>{o.p.renderOrder=-Math.abs(o.p.position.x)/10});
  {const m=M('#3b4249',.9);[-1,1].forEach(s=>{const p=new T.Mesh(new T.BoxGeometry(.2,1.0,260),m);p.position.set(s*3.6,-.45,0);p.userData.par=s;sc.add(p);if(s>0)parapet=p})}
  var parapet;const poles=[];for(let i=0;i<8;i++){const g=new T.Group();const m=mats.under,a=new T.Mesh(new T.BoxGeometry(.16,5,.16),m);a.position.y=1.4;g.add(a);const l=new T.Mesh(new T.BoxGeometry(.35,.07,.12),new T.MeshBasicMaterial({color:new T.Color(3,2.3,1.3)}));l.position.set(i%2?-.3:.3,2.6,0);g.add(l);g.position.x=i%2?3.4:-3.4;sc.add(g);poles.push(g)}
  /* platform */
  const pf=new T.Group();sc.add(pf);pf.visible=false;const [sc2,sx]=cvs(1024,256),signT=tex(sc2);
  {const tl=M('#c9c6bc',.55),gr=M('#8d9196',.6),dk=M('#3b4046',.6);const P=(w,h,d,m,x,y,z)=>{const e=new T.Mesh(new T.BoxGeometry(w,h,d),m);e.position.set(x,y,z);pf.add(e);return e};
   P(5.4,.5,46,gr,1.55+2.7,-.26,0);P(.32,.012,46,mats.yellow,2.05,0,0);P(.12,4.4,46,tl,6.7,2.1,0);P(5.6,.12,46,dk,4.3,3.35,0);P(.14,.5,46,M('#1d6f63',.6),6.66,2.35,0);
   for(let z=-21;z<=21;z+=6)P(.34,3.4,.34,tl,4.9,1.6,z);for(let z=-20;z<=20;z+=4)P(.2,.05,2.6,mats.light,3.2,3.26,z);
   for(let z=-19;z<=19;z+=7.6){const p=new T.Mesh(new T.PlaneGeometry(2.8,.7),new T.MeshBasicMaterial({map:signT}));p.rotation.y=-Math.PI/2;p.position.set(6.55,1.62,z);pf.add(p)}
   for(let z=-15;z<=16;z+=7.6)P(.5,.09,1.7,M('#8a5a34',.6),6.2,.46,z);
   const l=new T.PointLight(C('#fff2dd'),.9,14,1.6);l.position.set(3.6,2.8,0);pf.add(l)}
  function sign(i){sx.fillStyle='#f4f6f7';sx.fillRect(0,0,1024,256);sx.fillStyle='#ffb627';sx.fillRect(0,214,1024,42);sx.fillStyle='#14161a';sx.textAlign='center';sx.font='700 88px '+EF;sx.fillText(STOPS[i][0],512,112);sx.font='500 50px '+JF;sx.fillStyle='#4a5058';sx.fillText(STOPS[i][1],512,184);sx.textAlign='left';signT.needsUpdate=true}

  /* ---- ride state ---- */
  const f={met:{},toy:0,pen:0,bag:true,sticker:false,exam:ctx.exam()};const got={},heard=new Set(ctx.heard||[]);let fresh=0;
  let stop=0,phase='intro',pt=0,v=0,dist=0,acc=0,d0=0,pDist=0,doors=0,skip=false,ended=false,paused=true,quest='';const V=15;
  const people=CAST.map(c=>{const p=person(c.id);p.c=c;p.state='away';p.sit=0;p.walk=0;p.path=[];p.root.visible=false;sc.add(p.root);
    const b=$('button','mt-tag','<span></span>');b.hidden=true;b.onclick=()=>goTalk(p);tags.appendChild(b);p.tag=b;p.lab=b.firstChild;p.hit.userData.who=p;return p});
  const by=Object.fromEntries(people.map(p=>[p.c.id,p]));
  const seatX=s=>s*(CW-.33),face=s=>-s*Math.PI/2;
  function seatNow(p){p.state='seat';p.sit=1;p.root.position.set(seatX(p.c.side),0,p.c.z);p.root.rotation.y=face(p.c.side);p.root.visible=true}
  const doorFor=z=>DOORS.reduce((a,d)=>Math.abs(d-z)<Math.abs(a-z)?d:a);
  people.filter(p=>p.c.on===0).forEach(seatNow);by.kabir.st.sleep=1;
  const toyTag=$('button','mt-tag','<span>Red toy train</span>');toyTag.hidden=true;toyTag.onclick=()=>takeToy();const bagTag=$('button','mt-tag','<span>Your bag</span>');bagTag.hidden=true;bagTag.onclick=()=>moveBag();tags.append(toyTag,bagTag);
  function label(p){p.lab.textContent=f.met[p.c.id]?p.c.name+', '+p.c.age:p.c.who;p.tag.classList.toggle('done',got[p.c.id]!=null);p.tag.setAttribute('aria-label','Talk to '+(f.met[p.c.id]?p.c.name:p.c.who.toLowerCase()))}
  people.forEach(label);
  const aboard=()=>people.filter(p=>p.state==='seat'||p.state==='stand');

  /* ---- player ---- */
  const me={x:0,z:1.7,y:1.56,yaw:.0,pitch:-.06,tx:null,tz:null,sit:null};const cp=new T.Vector3(0,1.56,1.7),lookQ={yaw:-.32,pitch:-.08};let talk=null;const keys={};
  const hints=matchMedia('(pointer:coarse)').matches?'Drag to look around. Tap a passenger to talk, or tap the floor to walk.':'Drag to look around, W A S D to walk. Click a passenger to talk.';
  let hintT=0;function setHint(t,s){hint.textContent=t;hint.style.opacity=t?1:0;hintT=s||0}

  /* ---- talking ---- */
  let typed=0,full='',lineI=0,node=null,waitC=false;
  const val=x=>typeof x==='function'?x(f):x;
  function goTalk(p){if(talk||ended||paused||!(p.state==='seat'||p.state==='stand'))return;const c=p.c;me.sit=null;me.tx=null;me.tz=null;
    talk={p,t:0};if(p.st.sleep){p.st.sleep=0}const s=c.start(f);f.met[c.id]=true;label(p);say.style.setProperty('--c',c.col);say.innerHTML='<div class="nm"><span></span><small></small></div><p aria-live="polite"></p><div class="mt-ch"></div>';say.querySelector('.nm span').textContent=c.name;say.querySelector('.nm small').textContent=c.age+' · '+c.stage;say.hidden=false;setHint('');root.classList.add('talking');enter(s)}
  function enter(k){node=talk.p.c.n[k];lineI=0;if(node.fx)effect(node.fx);showLine()}
  function showLine(){full=val(node.t[lineI]);typed=0;waitC=false;say.querySelector('p').textContent='';say.querySelector('.mt-ch').innerHTML='';if(reduce)typed=full.length-1}
  function lineDone(){if(waitC)return;waitC=true;typed=full.length;say.querySelector('p').textContent=full;const box=say.querySelector('.mt-ch'),last=lineI===node.t.length-1,cs=last&&node.c?val(node.c):null;box.innerHTML='';
    if(cs)cs.forEach((c,i)=>{const b=$('button','','<kbd>'+(i+1)+'</kbd><span></span>');b.lastChild.textContent=c[0];b.onclick=()=>{ctx.play(880,0,.08,.03);if(c[2])effect(c[2]);enter(c[1])};box.appendChild(b)});
    else{const end=last&&!node.next,b=$('button','nx mt-b'+(end?' go':''),end?'Goodbye':'Continue');b.onclick=advance;box.appendChild(b)}
    const b=box.querySelector('button');b&&b.focus({preventScroll:true})}
  function advance(){if(!talk)return;if(!waitC){lineDone();return}if(node.c&&lineI===node.t.length-1)return;if(lineI<node.t.length-1){lineI++;showLine();return}if(node.next){enter(val(node.next));return}endTalk()}
  function endTalk(){const p=talk.p,c=p.c;if(node.keep!=null&&got[c.id]!==0){const k=val(node.keep),nw=got[c.id]==null;got[c.id]=k;const id=c.id+k;if(!heard.has(id)){heard.add(id);fresh++;ctx.save([...heard])}
      setHint(nw?c.name+"'s stamp is on your ticket.":c.name+' gave you a new line for your ticket.',4);[523,659,784].forEach((q,i)=>ctx.play(q,i*.09,.4,.045,'triangle'))}
    if(node.quest)quest=node.quest;talk=null;say.hidden=true;root.classList.remove('talking');label(p);tick();
    lookQ.yaw=yawTo(p);if(document.activeElement===document.body||!root.contains(document.activeElement))root.focus({preventScroll:true});if(quest&&!hintT)setHint(quest)}
  function effect(e){if(e==='sticker'){f.sticker=true;f.toy=2;quest='';ctx.play(1200,0,.2,.04)}if(e==='pen'&&!f.pen)f.pen=1;if(e==='givepen')f.pen=2;if(e==='movebag')moveBag(true)}
  function takeToy(){if(f.toy||talk||!(by.tara.state==='seat'))return;f.toy=1;toy.visible=false;quest='You found the red train. Give it back to Tara.';setHint(quest);ctx.play(990,0,.15,.05);ctx.play(1320,.08,.2,.05)}
  function moveBag(inTalk){if(!f.bag||(talk&&!inTalk))return;f.bag=false;bag.visible=false;ctx.play(180,0,.2,.06);const d=by.dsouza;if(d.state==='stand'){d.state='walk';d.path=[{x:-.55,z:1.3},{seat:1}]}else setHint('You put your bag on your lap.',3)}
  const headPos=(p,o)=>{o.set(0,p.headY(p.sit),0);o.x+=p.root.position.x-Math.sign(p.root.position.x)*p.sit*.05;o.z+=p.root.position.z;return o};
  const yawTo=p=>Math.atan2(-(p.root.position.x-cp.x),-(p.root.position.z-cp.z));

  /* ---- ticket, pause, ending ---- */
  let card=null;
  function tick(){const n=Object.keys(got).length;bTick.textContent='Ticket '+n+'/'+CAST.length;bTick.setAttribute('aria-label','Open your ticket. '+n+' of '+CAST.length+' stamps')}
  function list(end){return '<ul>'+CAST.map(c=>{const k=got[c.id],m=k!=null;const sub=m?'“'+c.keep[k]+'”':c.on>stop?'Gets on at '+STOPS[c.on][0]+'.':(end||c.off<=stop&&phase!=='intro')?'Got off at '+STOPS[c.off][0]+' before you talked.':f.met[c.id]?'Not finished talking yet.':"On the train now. You haven't talked yet.";
    return `<li class="${m?'yes':'no'}"><span class="mt-st" aria-hidden="true">${m||f.met[c.id]?c.age:'?'}</span><span><b>${m||f.met[c.id]?c.name+', '+c.age:c.who} <small>${c.stage}</small></b>${sub}</span></li>`}).join('')+'</ul>'}
  function showCard(html,acts,close){hideCard();paused=true;card=$('div','mt-card');const d=$('div','',html);const r=$('div','row2');acts.forEach(([t,fn,go])=>{const b=$('button','mt-b'+(go?' go':''));b.textContent=t;b.onclick=fn;r.appendChild(b)});d.appendChild(r);card.appendChild(d);card.close=close;root.appendChild(card);[topB,tags,say].forEach(e=>e.inert=true);const g=r.querySelector('.go');g&&g.focus({preventScroll:true})}
  function hideCard(){if(!card)return;card.remove();card=null;paused=false;[topB,tags,say].forEach(e=>e.inert=false)}
  const resume=()=>hideCard();
  bTick.onclick=()=>showCard('<h2>Your ticket</h2><p class="lead">Everyone you talk to leaves you with something. Each passenger can say one of two things, depending on how you talk to them.</p>'+list(false),[['Back to the ride',resume,1]],resume);
  bQuit.onclick=()=>showCard('<h2>Leave the train?</h2><p class="lead">This ride ends here. Everything passengers have told you stays saved.</p>',[['Keep riding',resume,1],['Leave the train',()=>close()]],resume);
  bNext.onclick=()=>{if(phase==='cruise'){skip=true;bNext.disabled=true}};
  function ending(){ended=true;const n=Object.keys(got).length;const h=n===CAST.length?'You met everyone':n?'End of the line':'A quiet ride';
    showCard(`<h2>${h}</h2><p class="lead">${n===CAST.length?'Eight people, from six to eighty-one, and you talked to all of them.':n?`You talked to ${n} of ${CAST.length} passengers tonight.`:'You reached the harbour without a word. Some nights are like that.'} You have now heard ${heard.size} of the ${TOTAL} things they can tell you${fresh?`, ${fresh} of them new`:''}.${heard.size<TOTAL?' Ride again and answer differently to hear the rest.':''}</p>`+list(true),[['Ride again',()=>{const c2=Object.assign({},ctx,{heard:[...heard]});const oc=ctx.onClose;ctx.onClose=()=>{};close(true);ctx.onClose=oc;start(c2)},1],['Back to Platform 12',()=>close()]],null)}

  /* ---- train movement and stops ---- */
  function setPhase(p){phase=p;pt=0;
    if(p==='accel'){doorsTo=0;head('Next stop',STOPS[stop+1])}
    if(p==='cruise'){skip=false;bNext.disabled=false}
    if(p==='brake'){d0=dist;pDist=dist+V*6/2;sign(stop+1);pf.visible=true;people.filter(q=>q.c.on===stop+1).forEach((q,i)=>{q.state='wait';q.root.visible=true;q.door=doorFor(q.c.z)});ctx.play(784,0,.5,.05,'triangle');ctx.play(659,.25,.7,.05,'triangle');head('Arriving at',STOPS[stop+1])}
    if(p==='dwell'){stop++;head('Now at',STOPS[stop]);doorsTo=1;moved=false;[784,988,1175].forEach((q,i)=>ctx.play(q,i*.14,.4,.04,'triangle'));tick()}
    bNext.hidden=p!=='cruise'&&p!=='accel';bNext.disabled=p!=='cruise'}
  let doorsTo=0,moved=false;
  function head(a,s){nowE.textContent=a+': '+s[0];jE.textContent=s[1];lcd(s[0],s[1],a);dots.forEach((d,i)=>d.classList.toggle('on',i<=stop))}
  function onOff(){moved=true;people.filter(p=>p.c.off===stop&&p.state==='seat'||p.c.off===stop&&p.state==='stand').forEach((p,i)=>{const d=doorFor(p.c.z);p.state='walk';p.leaving=true;p.delay=i*.7;p.path=[{x:p.c.side*.45,z:p.c.z},{x:.15,z:d},{x:2.6,z:d},{x:3.4,z:d+6}]});
    if(by.tara.leaving&&!f.toy){toy.visible=false;if(/red toy/.test(quest))quest=''}if(by.tara.leaving)quest='';
    people.filter(p=>p.state==='wait').forEach((p,i)=>{p.state='walk';p.delay=2.2+i*1.2;const d=p.door,st=p.c.stands&&f.bag;p.path=[{x:1.9,z:d},{x:.1,z:d},st?{x:-.42,z:.55,end:'stand'}:{x:p.c.side*.45,z:p.c.z},...(st?[]:[{seat:1}])]})}
  function walkers(dt){people.forEach(p=>{if(p.state==='wait'){p.root.position.set(2.75,0,p.door+pf.position.z+(p.c.id==='iyer'?.9:0));p.root.rotation.y=-Math.PI/2;return}
    if(p.state!=='walk'){p.walk+=(0-p.walk)*Math.min(1,dt*8);return}
    if(p.delay>0){p.delay-=dt;return}
    const g=p.path[0];if(!g){p.walk=0;if(p.leaving){p.state='gone';p.root.visible=false}return}
    if(g.seat){const tx=seatX(p.c.side),ty=face(p.c.side);p.walk*=Math.max(0,1-dt*8);turn(p,ty,dt);p.root.position.x+=(tx-p.root.position.x)*Math.min(1,dt*4);p.root.position.z+=(p.c.z-p.root.position.z)*Math.min(1,dt*4);if(Math.abs(p.root.position.x-tx)<.12)p.sit=Math.min(1,p.sit+dt*1.7);if(p.sit>=1){p.root.position.set(tx,0,p.c.z);p.root.rotation.y=ty;p.state='seat';p.path=[]}return}
    if(p.sit>0){p.sit=Math.max(0,p.sit-dt*1.8);p.root.position.x+=(p.c.side*.75-p.root.position.x)*Math.min(1,dt*3);return}
    const dx=g.x-p.root.position.x,dz=g.z-p.root.position.z,l=Math.hypot(dx,dz),sp=(p.c.id==='dsouza'?.75:1.15);if(l<.06){p.path.shift();if(g.end==='stand'){p.state='stand';p.root.rotation.y=.7}return}
    const s=Math.min(l,sp*dt);p.root.position.x+=dx/l*s;p.root.position.z+=dz/l*s;p.walk+=(1-p.walk)*Math.min(1,dt*6);turn(p,Math.atan2(dx,dz),dt);
    /* step aside for people walking past */
    if(!talk&&!me.sit&&Math.abs(p.root.position.z-me.z)<.9&&Math.abs(p.root.position.x-me.x)<.55&&Math.abs(p.root.position.x)<1){me.x+=(p.root.position.x>me.x?-1:1)*dt*.9;me.x=clamp(me.x,-.62,.62)}})}
  function turn(p,a,dt){let d=a-p.root.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));p.root.rotation.y+=d*Math.min(1,dt*7)}
  const busy=()=>people.some(p=>p.state==='walk'&&!(p.leaving&&p.root.position.x>2.2));
  function train(dt){pt+=dt;const v0=v;
    if(phase==='intro'){if(pt>2.2)setPhase('accel')}
    else if(phase==='accel'){v=V*smooth(pt/6);dist+=v*dt;if(pt>=6)setPhase('cruise')}
    else if(phase==='cruise'){v=V;dist+=v*dt;if(!talk&&(skip||pt>58))setPhase('brake')}
    else if(phase==='brake'){const u=clamp(pt/6,0,1);v=V*(1-smooth(u));dist=d0+V*6*(u-u*u*u+u*u*u*u/2);if(u>=1){v=0;dist=pDist;setPhase('dwell')}}
    else if(phase==='dwell'){v=0;if(stop===STOPS.length-1){if(!moved&&pt>1.4&&!talk){moved=true;people.filter(p=>p.state==='seat'||p.state==='stand').forEach((p,i)=>{const d=doorFor(p.c.z);p.state='walk';p.leaving=true;p.delay=i*1.2;p.path=[{x:p.c.side*.45,z:p.c.z},{x:.15,z:d},{x:2.6,z:d},{x:3.4,z:d+6}]})}if(moved&&!talk&&!busy()&&pt>5)ending()}
      else{if(!moved&&pt>1.3&&!talk)onOff();if(moved&&!busy()&&pt>5&&!talk&&doorsTo){doorsTo=0;ctx.play(1175,0,.25,.04,'triangle');ctx.play(988,.2,.35,.04,'triangle')}if(!doorsTo&&doors<.02){people.forEach(p=>{if(p.leaving&&p.state==='walk'){p.root.position.x=Math.max(p.root.position.x,2.4)}});setPhase('accel')}}}
    acc+=(((v-v0)/Math.max(dt,.001))-acc)*Math.min(1,dt*4);
    doors+=clamp(doorsTo-doors,-dt*.9,dt*.9);const e=smooth(doors);leaves.forEach(l=>{l.g.position.z=l.z+l.k*e*(DW-.06);l.g.position.x=CW+.015+Math.min(1,e*8)*.045});
    const pz=dist-pDist;pf.position.z=pz;if(phase!=='brake'&&phase!=='dwell'&&pz>45)pf.visible=false;parapet.position.x=pf.visible?9:3.6;
    people.forEach(p=>{if(p.leaving&&p.root.position.x>2.2&&phase==='accel')p.root.position.z+=v*dt;if(p.leaving&&p.root.position.z>24){p.root.visible=false;p.state='gone'}});
    outs.forEach(o=>o.m.offset.x=((o.off+(o.s>0?-1:1)*dist/o.wrapW)%1));
    poles.forEach((g,i)=>{const sp=18*4;let z=((dist+i*9)%sp+sp)%sp-sp/2;g.position.z=z;g.visible=!(pf.visible&&g.position.x>0)});
    rainT.offset.y=(performance.now()/9000)%1;
    bar.style.width='calc('+((stop+(phase==='accel'?.1:phase==='cruise'?.12+.7*Math.min(1,pt/58):phase==='brake'?.85+.15*pt/6:0))/(STOPS.length-1)*100)+'% - 8px)';
    ctx.rumble(v/V*.8)}
  /* rails: a soft double knock, faster with speed */
  let clack=0;function rails(dt){clack+=v*dt;if(clack>19){clack-=19;ctx.play(85,0,.09,.05,'sine');ctx.play(70,.13,.1,.04,'sine')}}

  /* ---- camera ---- */
  const hv=new T.Vector3(),e=new T.Euler(0,0,0,'YXZ');let bob=0,cy=-.32,cpit=-.08,seatHits=[];
  [-1,1].forEach(s=>[-3.7,-2.9,-2.1,-1.3,1.3,2.1,2.9,3.7].forEach(z=>{if(CAST.some(c=>c.side===s&&c.z===z))return;const m=new T.Mesh(new T.BoxGeometry(.5,.55,.76),new T.MeshBasicMaterial({visible:false}));m.position.set(s*(CW-.27),.62,z);m.userData.seat={s,z};sc.add(m);seatHits.push(m)}));
  const floorHit=new T.Mesh(new T.PlaneGeometry(2.8,14),new T.MeshBasicMaterial({visible:false}));floorHit.rotation.x=-Math.PI/2;floorHit.userData.floor=1;sc.add(floorHit);
  function view(dt,t){let gx,gz,gy=1.56,gyaw=lookQ.yaw,gp=lookQ.pitch;
    if(talk){talk.t+=dt;const p=talk.p;headPos(p,hv);const s=Math.sign(p.root.position.x)||-1;const st=p.sit<.5&&p.state!=='walk';gx=st?.55:s>0?-.42:.42;gz=st?p.root.position.z+.75:p.root.position.z;gy=clamp(hv.y+.12,1.02,1.6);const dx=hv.x-cp.x,dz=hv.z-cp.z,l=Math.hypot(dx,dz);gyaw=Math.atan2(-dx,-dz);const lift=innerHeight<innerWidth?.17:.22;gp=Math.atan2(hv.y-cp.y,l)-lift;me.x=gx;me.z=gz}
    else if(me.sit){gx=me.sit.s*(CW-.38);gz=me.sit.z;gy=1.16}
    else{const f1=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),s1=(keys.d?1:0)-(keys.a?1:0);if(f1||s1){me.tx=null;const y=lookQ.yaw;me.x+=(-Math.sin(y)*f1+Math.cos(y)*s1)*dt*1.7;me.z+=(-Math.cos(y)*f1-Math.sin(y)*s1)*dt*1.7;bob+=dt*8}
      if(me.tx!=null){const dx=me.tx-me.x,dz=me.tz-me.z,l=Math.hypot(dx,dz),q=Math.min(l,dt*1.9);if(l<.04)me.tx=null;else{me.x+=dx/l*q;me.z+=dz/l*q;bob+=dt*8}}
      me.x=clamp(me.x,-.62,.62);me.z=clamp(me.z,-6.9,6.9);people.forEach(p=>{if(p.state!=='stand')return;const dx=me.x-p.root.position.x,dz=me.z-p.root.position.z,l=Math.hypot(dx,dz)||1;if(l<.5){me.x+=dx/l*(.5-l);me.z+=dz/l*(.5-l)}});gx=me.x;gz=me.z;gy=1.56+(reduce?0:Math.sin(bob)*.014)}
    if(keys.arrowleft)lookQ.yaw+=dt*1.7;if(keys.arrowright)lookQ.yaw-=dt*1.7;
    const k=1-Math.exp(-dt*(talk||me.sit?4.2:14)),k2=1-Math.exp(-dt*(talk?5:22));cp.x+=(gx-cp.x)*k;cp.z+=(gz-cp.z)*k;cp.y+=(gy-cp.y)*(1-Math.exp(-dt*5));let d=gyaw-cy;d=Math.atan2(Math.sin(d),Math.cos(d));cy+=d*k2;cpit+=(gp-cpit)*k2;if(talk){lookQ.yaw=cy;lookQ.pitch=cpit}
    const sh=reduce?0:v/V;cam.position.set(cp.x+Math.sin(t*1.3)*.006*sh,cp.y+Math.sin(t*9.1)*.0016*sh,cp.z-clamp(acc,-4,4)*(reduce?0:.012));e.set(cpit+(reduce?0:clamp(acc,-4,4)*.004),cy,Math.sin(t*.9)*.005*sh);cam.quaternion.setFromEuler(e);
    const wf=innerWidth<innerHeight?78:66,tf=talk?wf*.70:wf;if(Math.abs(cam.fov-tf)>.05){cam.fov+=(tf-cam.fov)*(1-Math.exp(-dt*4));cam.updateProjectionMatrix()}}
  function placeTags(){const w=innerWidth,h=innerHeight;let best=null,bd=1e9;const put=(b,x,y,z,show)=>{hv.set(x,y,z).project(cam);const on=show&&!talk&&hv.z<1&&Math.abs(hv.x)<.96&&Math.abs(hv.y)<.95;b.hidden=!on;if(on)b.style.transform=`translate(${((hv.x+1)/2*w).toFixed(1)}px,${((1-hv.y)/2*h).toFixed(1)}px) translate(-50%,-90%)`;return on?Math.hypot(hv.x*w,hv.y*h*.5)+20*Math.hypot(x-cp.x,z-cp.z):1e9};
    people.forEach(p=>{const q=p.root.position,dd=put(p.tag,q.x-Math.sign(q.x)*p.sit*.05,p.headY(p.sit)+.16*p.H,q.z,p.state==='seat'||p.state==='stand');p.tag.classList.add('far');if(dd<bd){bd=dd;best=p}});if(best)best.tag.classList.remove('far');
    put(toyTag,toy.position.x,.22,toy.position.z,toy.visible&&f.met.tara&&!f.toy&&by.tara.state==='seat');put(bagTag,bag.position.x,1.0,bag.position.z,f.bag&&(by.dsouza.state==='stand'));}

  /* ---- input ---- */
  const ray=new T.Raycaster(),nd=new T.Vector2();let dn=null;
  function at(ev){nd.set(ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2);ray.setFromCamera(nd,cam);const objs=[...people.filter(p=>p.state==='seat'||p.state==='stand').map(p=>p.hit),...seatHits,floorHit];if(toy.visible)objs.push(...toy.children);if(bag.visible)objs.push(...bag.children);const h=ray.intersectObjects(objs,false)[0];if(!h)return null;const o=h.object;return o.userData.who?{who:o.userData.who}:o.parent===toy?{toy:1}:o.parent===bag?{bag:1}:o.userData.seat?{seat:o.userData.seat}:{floor:h.point}}
  cv.addEventListener('pointerdown',ev=>{dn={x:ev.clientX,y:ev.clientY,lx:ev.clientX,ly:ev.clientY,m:0};try{cv.setPointerCapture(ev.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',ev=>{if(dn){const dx=ev.clientX-dn.lx,dy=ev.clientY-dn.ly;dn.lx=ev.clientX;dn.ly=ev.clientY;dn.m+=Math.abs(dx)+Math.abs(dy);if(!talk&&dn.m>5){cv.classList.add('drag');const k=.0042*(ev.pointerType==='touch'?1.35:1);lookQ.yaw+=dx*k;lookQ.pitch=clamp(lookQ.pitch+dy*k,-.95,.7)}}else if(!talk&&!paused){const h=at(ev);cv.classList.toggle('hot',!!(h&&(h.who||h.toy||h.bag||h.seat)))}});
  const up=ev=>{if(!dn)return;const c=dn.m<=6;dn=null;cv.classList.remove('drag');if(!c||ev.type!=='pointerup'||paused)return;if(talk){advance();return}const h=at(ev);if(!h)return;if(h.who)goTalk(h.who);else if(h.toy)takeToy();else if(h.bag){if(by.dsouza.state==='stand')moveBag();else setHint("Your bag. It's enjoying the seat.",3)}else if(h.seat){me.sit=h.seat;me.x=h.seat.s*.5;me.z=h.seat.z;lookQ.yaw=h.seat.s*Math.PI/2;lookQ.pitch=-.03}else if(h.floor){me.sit=null;me.tx=clamp(h.floor.x,-.5,.5);me.tz=clamp(h.floor.z,-6.9,6.9)}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  /* capture phase, so the site's own shortcuts stay quiet during a ride */
  const kd=ev=>{if(ev.ctrlKey||ev.metaKey||ev.altKey)return;ev.stopImmediatePropagation();const k=ev.key.toLowerCase();
    if(k==='tab'){const b=[...(card||root).querySelectorAll('button')].filter(x=>!x.disabled&&!x.closest('[hidden]')&&!x.closest('[inert]'));if(b.length){ev.preventDefault();const i=b.indexOf(document.activeElement);b[(i+(ev.shiftKey?-1:1)+b.length)%b.length].focus()}return}
    if(k==='escape'){if(card){card.close&&card.close()}else if(talk){advance()}else bQuit.click();return}
    if(card)return;
    if(talk){if(/^[1-9]$/.test(k)){if(!waitC)lineDone();else{const b=say.querySelectorAll('.mt-ch button kbd')[+k-1];b&&b.parentElement.click()}}else if((k===' '||k==='enter')&&!waitC){ev.preventDefault();lineDone()}else if(/^arrow(up|down)$/.test(k)){ev.preventDefault();const b=[...say.querySelectorAll('.mt-ch button')],i=b.indexOf(document.activeElement);b.length&&b[(i+(k==='arrowdown'?1:-1)+b.length)%b.length].focus()}return}
    if(/^(w|a|s|d|arrow\w+)$/.test(k)){ev.preventDefault();keys[k]=true;if(me.sit&&!/left|right/.test(k)){me.x=me.sit.s*.4;me.sit=null}return}
    if(k==='e'){const b=people.filter(p=>!p.tag.hidden&&!p.tag.classList.contains('far'))[0];if(b)goTalk(b)}};
  const ku=ev=>{keys[ev.key.toLowerCase()]=false;ev.stopImmediatePropagation()},blur=()=>{for(const k in keys)keys[k]=false};
  addEventListener('keydown',kd,true);addEventListener('keyup',ku,true);addEventListener('blur',blur);
  function size(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}addEventListener('resize',size);size();

  /* ---- loop ---- (shadows are redrawn every third frame, which nobody can see and saves a third of the work) */
  R.shadowMap.autoUpdate=false;let fr=0;
  let alive=true,last=0,slowT=0,slowN=0,T0=0,said=0;
  function loop(now){if(!alive)return;requestAnimationFrame(loop);const raw=last?(now-last)/1000:.016;last=now;const dt=clamp(raw,0,.05),t=now/1000;
    if(!paused){train(dt);rails(dt);walkers(dt);
      if(talk&&!waitC){typed+=dt*46;const n=Math.floor(typed);if(n>=full.length)lineDone();else{say.querySelector('p').textContent=full.slice(0,n);if(n-said>4||n<said){said=n;if(/\w/.test(full[n]||''))ctx.play(talk.p.c.voice*(.94+Math.random()*.14),0,.05,.018,'triangle')}}}
      if(hintT>0){hintT-=dt;if(hintT<=0)setHint(quest)}
    }else ctx.rumble(v/V*.35);
    view(dt,t);
    people.forEach(p=>{if(!p.root.visible)return;const tk=talk&&talk.p===p;let tg=null;if(p.state!=='walk'&&(tk||(p.state!=='wait'&&!p.st.sleep&&Math.hypot(p.root.position.x-cp.x,p.root.position.z-cp.z)<1.5&&!talk)))tg=cam.position;p.pose(dt,t,p.sit,p.walk,tk&&!waitC?1:0,tg);p.setHit(p.sit)});
    if(!reduce){const a=clamp(acc,-4,4)*.09;straps.forEach((m,i)=>{m.rotation.x=a+Math.sin(t*2.1+i*.5)*.045*v/V;m.rotation.z=Math.sin(t*1.5+i*.3)*.05*v/V})}
    placeTags();if(fr++%3===0)R.shadowMap.needsUpdate=true;R.render(sc,cam);
    if(!document.hidden&&raw<.5&&t>T0+3){slowT+=raw;slowN++;if(slowT>2){const av=slowT/slowN;slowT=slowN=0;if(av>.03&&R.shadowMap.enabled){R.shadowMap.enabled=false;key.castShadow=false;sc.traverse(o=>{if(o.material)o.material.needsUpdate=true})}else if(av>.027&&PR>.65){PR=Math.max(.65,PR-.2);R.setPixelRatio(PR);size()}}}}
  function close(again){if(!alive)return;alive=false;open=null;ctx.rumble(0);removeEventListener('keydown',kd,true);removeEventListener('keyup',ku,true);removeEventListener('blur',blur);removeEventListener('resize',size);
    const kill=()=>{root.remove();sc.traverse(o=>{if(o.geometry)o.geometry.dispose();[].concat(o.material||[]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})});for(const k in G0)delete G0[k];if(sc.environment)sc.environment.dispose();R.dispose();R.forceContextLoss()};
    if(again===true)kill();else{root.classList.remove('in');setTimeout(kill,600)}
    ctx.onClose();if(again!==true&&back&&back.isConnected&&back.focus)back.focus({preventScroll:true})}
  open={close};root.tabIndex=-1;tick();sign(0);pf.visible=true;pDist=0;phase='intro';head('Now at',STOPS[0]);bNext.hidden=true;setHint(hints,14);paused=false;
  root.focus({preventScroll:true});
  if(ctx.first)showCard('<h2>The Last Train</h2><p class="lead">You are riding the night line from Platform 12 to the harbour. Eight passengers get on and off along the way, from a six-year-old to an eighty-one-year-old. Talk to them before their stop. Each one stamps your ticket and leaves you with something to think about.</p>',[['Start the ride',()=>{hideCard();setHint(hints,14)},1],['Not now',()=>close()]],()=>close());
  requestAnimationFrame(n=>{T0=n/1000;loop(n);root.classList.add('in')});return true}
window.P12Metro={open:start,get running(){return !!open}};
})();
