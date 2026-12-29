/* Platform 12: emotes on both trains. Press Q (or the Emotes button), pick one, and the camera swings round to show your own avatar doing it.
   Everybody else on board sees it live. metro.js and train.js attach this; ride-live.js shows other riders' emotes through live.emotes.

   How it is shared: an emote travels inside the heading of a rider's position "x,z,heading,pose". The heading has two decimals; while an
   emote is on it gets three more, two for the emote's number and one that changes each time, so the same emote can be repeated.
   A page that doesn't know emotes just reads a heading, so the database rules did not have to change. Numbers in LIST never change meaning.

   How it is drawn: move() writes joint angles over the pose passengers.js has just made, so it works for every avatar and passenger.
   All sparkles, hearts and lights are flat pictures from one sheet, in two draw calls, whatever is going on (fx below). */
(function(){
const BUILD=58;/* the same number as in metro.js, train.js, real.js and passengers.js */
const PI=Math.PI,TAU=PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,rnd=(a,b)=>a+Math.random()*(b-a);
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},bump=(a,b,x)=>x<=a||x>=b?0:Math.sin((x-a)/(b-a)*PI),back=x=>{x=clamp(x,0,1)-1;return 1+2.7*x*x*x+1.7*x*x};
const turn=(a,b)=>{const d=b-a;return Math.atan2(Math.sin(d),Math.cos(d))};

/* dur: seconds, 0 = until they move. sit: works in a seat (otherwise you stand up first). loud: others would hear it */
const LIST=[null,
 {n:'Wave',id:'wave',c:'#ffcf6e',dur:2.7,sit:1},
 {n:'High five',id:'five',c:'#ff9a3d',dur:9,loud:1,tip:'Stand near someone who does it too'},
 {n:'Disco',id:'disco',c:'#ff5fc8',dur:0,loud:1,tip:'Everyone dances to the same beat'},
 {n:'Breakdance',id:'break',c:'#8f7bff',dur:0,loud:1},
 {n:'Backflip',id:'flip',c:'#5fd0ff',dur:2.9,loud:1},
 {n:'Celebrate',id:'party',c:'#ffe14d',dur:3.6,loud:1,sit:1},
 {n:'Send love',id:'love',c:'#ff5c7f',dur:3.9,sit:1},
 {n:'Laugh',id:'laugh',c:'#ffb14d',dur:4.2,loud:1,sit:1},
 {n:'Cry',id:'cry',c:'#59b4ff',dur:5.2,loud:1,sit:1},
 {n:'Mind blown',id:'mind',c:'#ff7a4d',dur:4,loud:1,sit:1},
 {n:'Fall asleep',id:'sleep',c:'#9fb4ff',dur:0,sit:1},
 {n:'Power up',id:'power',c:'#ffd23d',dur:7,loud:1},
 /* shop: 1, sold for tickets (shop.js): only on the wheel of a rider who has it, but everybody can see it done */
 {n:'Rock out',id:'rock',c:'#ff4f6e',dur:0,loud:1,shop:1},
 {n:'Robot',id:'robot',c:'#5fe3d0',dur:0,loud:1,shop:1},
 {n:'Float',id:'float',c:'#b58cff',dur:0,shop:1},
 {n:'Make it rain',id:'rain',c:'#ffc24d',dur:6.4,loud:1,shop:1}];
const mineToo=e=>!e.shop||!!(window.P12Shop&&P12Shop.has('emote-'+e.id));
const ID=Object.fromEntries(LIST.map((e,i)=>e&&[e.id,i]).filter(Boolean));
const read=p=>{const m=/^[^,]*,[^,]*,-?\d+\.\d\d(\d\d)(\d),/.exec(String(p)+',');return m&&LIST[+m[1]]?{id:+m[1],n:+m[2]}:null};

/* ================= MOVEMENT ================= */
/* Joints as names. R/L arms: f forward, o out to the side, t twist, b elbow bend, s forearm outwards. r/l legs: f forward, o out, k knee, t twist.
   hx hy hz: hips. tx ty tz: the whole body turned at the hips. bx by bz: chest. nx ny nz: head. All in the avatar's own size. */
const ARM=['f','o','t','b','s'],KEYS=['hx','hy','hz','tx','ty','tz','bx','by','bz','nx','ny','nz',...ARM.map(k=>'R'+k),...ARM.map(k=>'L'+k),'rf','ro','rk','rt','lf','lo','lk','lt'];
function grab(B,q){const h=B.hips,b=B.body.rotation,n=B.head.rotation;q.hx=0;q.hy=h.position.y;q.hz=h.position.z;q.tx=q.ty=q.tz=0;q.bx=b.x;q.by=q.bz=0;q.nx=n.x;q.ny=n.y;q.nz=n.z;
  B.arms.forEach((a,i)=>{const k=i?'L':'R';q[k+'f']=-a.sh.rotation.x;q[k+'o']=a.s*a.sh.rotation.z;q[k+'t']=0;q[k+'b']=-a.el.rotation.x;q[k+'s']=a.s*a.el.rotation.z});
  B.legs.forEach((l,i)=>{const k=i?'l':'r',s=i?1:-1;q[k+'f']=-l.hip.rotation.x;q[k+'o']=s*l.hip.rotation.z;q[k+'k']=l.knee.rotation.x;q[k+'t']=0});return q}
function put(B,q){const h=B.hips;h.position.set(q.hx,q.hy,q.hz);h.rotation.order='YXZ';h.rotation.set(q.tx,q.ty,q.tz);B.body.rotation.set(q.bx,q.by,q.bz);B.head.rotation.set(q.nx,q.ny,q.nz);
  B.arms.forEach((a,i)=>{const k=i?'L':'R';a.sh.rotation.set(-q[k+'f'],a.s*q[k+'t'],a.s*q[k+'o']);a.el.rotation.set(-q[k+'b'],0,a.s*q[k+'s'])});
  B.legs.forEach((l,i)=>{const k=i?'l':'r',s=i?1:-1;l.hip.rotation.order='XZY';l.hip.rotation.set(-q[k+'f'],s*q[k+'t'],s*q[k+'o']);l.knee.rotation.x=q[k+'k']})}
/* mixes a set of angles in: q goes w of the way to the values given */
const to=(q,w,o)=>{for(const k in o)q[k]=lerp(q[k],o[k],w)};
const HIPHAND={o:.85,s:-1.55,f:-.12,b:.1,t:0},side=(k,o)=>Object.fromEntries(Object.entries(o).map(([a,v])=>[k+a,v]));
const both=o=>({...side('R',o),...side('L',o)});
const crouch=(q,d)=>{/* bends the knees with the feet staying on the floor */const a=Math.acos(clamp(1-d/.79,-1,1));q.hy-=d;q.rf+=a;q.lf+=a;q.rk+=a*2;q.lk+=a*2;q.hz-=.02*a};
/* each one gets the standing or seated angles in q and changes them. t: seconds since it began. f: the face {m: mouth open, e: eyes shut, b: brows} */
const MOVE={
 wave(q,t,f){const w=ss(0,.22,t)*(1-ss(2.35,2.7,t)),s=Math.sin(t*12.5);to(q,w,{Ro:2.55+s*.12,Rf:.22,Rt:0,Rb:.12,Rs:.15+s*.62,Lo:.35,Lf:-.1,Ls:-.2,bz:.09+s*.02,by:-.08,nz:-.16+s*.05,ny:0,nx:-.08});
  const h=bump(.12,.5,t)*.10+bump(.6,.9,t)*.05;q.hy+=h;q.rk+=h*4;q.lk+=h*3;f.m=.55*w;f.b=w},
 five(q,t,f,A){if(A.hit>=0){const u=A.hit,w=ss(0,.2,u)*(1-ss(.95,1.35,u)),wind=1-ss(.2,.36,u),out=ss(.40,.52,u),r=Math.sin(u*38)*Math.exp(-Math.max(0,u-.38)*7)*(u>.38?.22:0);
    to(q,w,{Rf:lerp(lerp(1.95,3.3,wind),2.35,out)+r,Ro:lerp(.12,.35,wind),Rb:lerp(.10,1.0,wind)+out*.25,Rs:0,by:lerp(.42,-.55,wind),bx:lerp(.14,-.16,wind),Lf:lerp(-.55,.5,wind),Lb:.8,Lo:.35,rf:lerp(-.35,0,wind),lf:lerp(.55,0,wind),lk:lerp(.45,0,wind),rk:lerp(.2,0,wind),ny:0,nx:-.12});q.hy-=.05*w*(1-wind);
    if(u>.42)q.hy+=bump(.46,.8,u)*.13;f.m=u>.34?.9*w:.2;f.b=w;return}
  const sad=ss(7.1,7.7,t),w=ss(0,.25,t)*(1-ss(8.6,9,t)),b=Math.sin(t*6.5);
  to(q,w*(1-sad),{Rf:2.72+b*.07,Ro:.22+Math.sin(t*3.2)*.07,Rb:.12,Rs:0,by:-.22,bz:.05,...side('L',HIPHAND),nx:-.14,ny:Math.sin(t*1.5)*.5});q.hy+=Math.abs(b)*.02*w*(1-sad);
  /* nobody came: a small clap for themselves */
  if(sad){const c=t>8&&t<8.5?Math.abs(Math.sin((t-8)*TAU*2)):1;to(q,w*sad,{...both({f:1.15,o:.05+c*.28,b:.75,s:-.42,t:0}),nx:.38-ss(7.9,8.2,t)*.3,ny:0,bx:.1})}
  f.m=(1-sad)*.35*w;f.b=sad?-1:w},
 disco(q,t,f,A,beat){const b=beat%16,i=Math.floor(b),u=b-i,hop=Math.sin(u*PI),e=ss(0,.42,u),sw=i%2?1:-1,sway=lerp(-sw,sw,e);
  crouch(q,.035+.045*(1-hop));q.hx+=sway*.055;q.tz=-sway*.07;q.bz=sway*.12;q.nz=-sway*.10;q.nx=-.05+.10*(1-hop);
  if(i<8){const up=i%2?1-e:e,k=i<4?'R':'L',o=i<4?'L':'R';to(q,1,{[k+'f']:lerp(.62,.28,up),[k+'o']:lerp(-.42,2.45,up),[k+'b']:lerp(.35,.02,up),[k+'s']:0,[k+'t']:0,...side(o,HIPHAND),by:(k==='R'?1:-1)*lerp(.35,-.38,up),ny:(k==='R'?1:-1)*lerp(-.25,.55,up)});q.nx-=up*.22}
  else if(i<12){const a=b*TAU*1.0;q.bx=.16;[['R',0],['L',PI]].forEach(([k,p])=>to(q,1,{[k+'f']:1.02+Math.sin(a+p)*.30,[k+'o']:.42,[k+'b']:.72+Math.cos(a+p)*.30,[k+'s']:-1.05,[k+'t']:0}));q.ty=Math.sin((b-8)*PI/2)*.55}
  else{const spin=ss(14,15.6,b);q.ty=spin*TAU;const y=i<14?Math.abs(Math.sin(b*PI)):1;to(q,1,both({f:.25,o:2.5+y*.25,b:.1,s:.12,t:0}));q.nx=-.2;q.hy+=(i<14?y:bump(14.1,15.6,b))*.06}
  if(b>15.6||t<.01)q.ty%=TAU;f.m=.45+.35*hop;f.e=i>=8&&i<12?1:0;f.b=1},
 break(q,t,f,A){const T=9.2,b=t%T,sp=t*7.6;/* down on the back, spin, up on the head, spin, freeze, and up again */
  const down=ss(0,.55,b)*(1-ss(8.35,8.9,b)),head=ss(3.0,3.65,b)*(1-ss(7.75,8.4,b)),fr=ss(6.35,6.6,b)*(1-ss(7.75,8.0,b)),tall=.835+(A.tall||0)*.95;
  const yaw=ss(.3,.8,b)*(b<6.4?(b-.3)*8.2+head*0:(6.4-.3)*8.2+(1-Math.exp(-(b-6.4)*7))*1.15);
  q.ty=yaw;q.tx=-(PI/2)*down-(PI/2)*head;q.hy=lerp(lerp(q.hy,.20,down),tall,head)+bump(8.35,8.9,b)*.12;q.hz=0;q.bx=lerp(q.bx,.34*(1-head),down);q.nx=lerp(q.nx,.34*(1-head),down);q.ny=q.nz=0;
  const k=Math.sin(sp*.9);to(q,down,{rf:lerp(1.75+k*.25,.15+fr*1.25,head),lf:lerp(1.75-k*.25,.15-fr*.75,head),ro:lerp(.30,.72-fr*.35,head),lo:lerp(.30,.72-fr*.35,head),rk:lerp(1.7,fr*1.5,head),lk:lerp(1.7,.25+fr*.6,head),...both({f:lerp(.55,.9,head),o:lerp(1.0,1.15,head),b:lerp(1.3,1.0,head),s:lerp(-.6,.5,head),t:0})});f.m=.4+fr*.5;f.b=1},
 flip(q,t,f){const pre=ss(0,.34,t)*(1-ss(.36,.46,t)),u=clamp((t-.42)/.74,0,1),air=t>.42&&t<1.16?4*u*(1-u):0,tuck=bump(.06,.94,u)*(t<1.16?1:0),land=ss(1.14,1.22,t)*(1-ss(1.3,1.62,t)),ta=ss(1.5,1.78,t)*(1-ss(2.55,2.9,t));
  crouch(q,.24*pre+.22*land);to(q,Math.max(pre,land),{...both({f:-1.0,o:.25,b:.25,s:0,t:0}),bx:.5,nx:-.35});
  q.hy+=air*.86;q.tx=t<1.16?-TAU*ss(0,1,u*.86+.07*(u>0)):0;if(t>1.12)q.tx=0;to(q,tuck,{rf:2.1,lf:2.1,rk:2.25,lk:2.25,ro:.1,lo:.1,...both({f:1.35,o:.1,b:.9,s:-.1,t:0}),bx:.55,nx:.45});to(q,bump(.42,.62,t),both({f:3.0,o:.2,b:0,s:0,t:0}));
  to(q,ta,{...both({f:.15,o:2.45,b:.05,s:.05,t:0}),bx:-.14,nx:-.25,ny:0,ro:.16,lo:.16});f.m=ta*.9+tuck*.3;f.e=tuck>.4?1:0;f.b=1},
 party(q,t,f,A){const w=ss(0,.18,t)*(1-ss(3.2,3.6,t)),h=(t%.62)/.62,j=t<2.9?4*h*(1-h):0,n=Math.floor(t/.62)%2;
  q.hy+=j*.24*w;to(q,w,{...both({f:.35,o:2.55+j*.35,b:.25-j*.2,s:.3-j*.25,t:0}),nx:-.28,bx:-.08,bz:(n?1:-1)*.10*j,ny:0});if(!A.sit){q.rk+=j*(n?1.6:.5)*w;q.lk+=j*(n?.5:1.6)*w;q.rf+=j*(n?.35:.1)*w;q.lf+=j*(n?.1:.35)*w}f.m=.95*w;f.e=j>.5?1:0;f.b=1},
 love(q,t,f){const w=ss(0,.2,t)*(1-ss(3.5,3.9,t)),kiss=(k,a)=>{const r=ss(a,a+.3,t)*(1-ss(a+.95,a+1.2,t)),o=ss(a+.42,a+.66,t);to(q,r,{[k+'f']:lerp(1.72,1.45,o),[k+'o']:lerp(.1,.55,o),[k+'b']:lerp(1.72,.12,o),[k+'s']:lerp(-.38,0,o),[k+'t']:0,nx:lerp(.05,-.12,o),nz:(k==='R'?1:-1)*.12*o,by:(k==='R'?-1:1)*lerp(.18,-.2,o)});return r*(1-o)};
  const c=kiss('R',.05)+kiss('L',1.05),big=ss(2.1,2.45,t)*(1-ss(3.5,3.9,t)),b=Math.sin(t*5.2);to(q,big,{...both({f:.55,o:1.95+b*.08,b:.15,s:.35,t:0}),bz:b*.09,nz:-b*.10,nx:-.16,ny:0,by:0});q.hy+=big*Math.abs(b)*.03;f.m=big*.5;f.e=Math.max(c>.3?1:0,big>.5?1:0);f.b=w},
 laugh(q,t,f){const w=ss(0,.2,t)*(1-ss(3.8,4.2,t)),s=Math.sin(t*27)*.5+.5,a=ss(1.5,1.9,t)*(1-ss(3.1,3.4,t)),slap=Math.abs(Math.sin(t*8.5));
  to(q,w,{bx:lerp(-.24,.72,a)+s*.05,nx:lerp(-.42,.12,a)+s*.05,ny:0,nz:Math.sin(t*3)*.10,Rf:lerp(.62,.55+slap*.5,a),Ro:lerp(.15,.12,a),Rb:lerp(1.3,.25+slap*.5,a),Rs:lerp(-.95,0,a),Rt:0,Lf:.62,Lo:.15,Lb:1.3,Ls:-.95,Lt:0});q.hy-=s*.012*w;crouch(q,.05*w+a*.07);f.m=(.55+.45*s)*w;f.e=1;f.b=1},
 cry(q,t,f){const w=ss(0,.35,t)*(1-ss(4.8,5.2,t)),s=Math.sin(t*17)*.03,rub=ss(2.7,3.1,t)*(1-ss(4.6,4.9,t)),r=Math.sin(t*9)*.13;
  to(q,w*(1-rub),{...both({f:.1,o:.32,b:.35,s:-.1,t:0}),nx:-.42+s,ny:s*2,nz:Math.sin(t*2.3)*.12,bx:-.10+s});to(q,w*rub,{...both({f:1.88,o:.12,b:1.52,s:-.30,t:0}),nx:.20,ny:Math.sin(t*6)*.08,nz:0,bx:.16+s*1.5});q.Rb+=r*rub*w;q.Lb-=r*rub*w;crouch(q,.04*w);f.m=w*(1-rub)*(.75+.25*Math.sin(t*15))+rub*.25;f.e=1;f.b=-1},
 mind(q,t,f){const w=ss(0,.2,t)*(1-ss(3.6,4,t)),b=1.25,p=ss(.15,b,t),o=ss(b,b+.16,t),sh=t<b?Math.sin(t*55)*.035*p:0;
  to(q,w,{Rf:.15,Lf:.15,Ro:lerp(1.85,2.3,o)+sh,Lo:lerp(1.85,2.3,o)-sh,Rs:lerp(2.15,.15,o),Ls:lerp(2.15,.15,o),Rb:lerp(.15,.3,o),Lb:lerp(.15,.3,o),Rt:0,Lt:0,nx:lerp(.16*p,-.34,o)+sh,nz:sh*2,ny:0,bx:lerp(.14*p,-.16,o)});crouch(q,.09*p*(1-o));q.hy+=bump(b,b+.4,t)*.13;f.m=w*lerp(.15,.95,o);f.e=t<b&&t>.3?1:0;f.b=w},
 sleep(q,t,f,A){const y=bump(.1,1.6,t),d=A.sit?0:ss(1.5,2.5,t),n=ss(1.7,2.9,t),br=Math.sin(t*1.7);to(q,y,{...both({f:.35,o:2.5,b:.2,s:.55,t:0}),nx:-.36,bx:-.14,ny:0});
  if(!A.sit){q.hy=lerp(q.hy,.115,d);q.hz=lerp(q.hz,-.30,d);to(q,d,{rf:1.50,lf:1.50,ro:.24,lo:.30,rk:.10,lk:.05})}
  to(q,n,{nx:.46+br*.035,nz:.24,ny:.12,bx:.16+br*.03,bz:.06,...(A.sit?{}:both({f:.42,o:.10,b:.35,s:-.25,t:0}))});f.m=Math.max(y*.95,n*(.12+.10*br));f.e=Math.max(y>.35?1:0,n);f.b=y},
 power(q,t,f){const w=ss(0,.3,t)*(1-ss(6.5,7,t)),B=2.3,o=ss(B,B+.18,t),sh=(t<B?ss(.3,B,t):.35*(1-ss(4,6,t)))*Math.sin(t*61)*.018,pose=ss(4.2,4.55,t);
  to(q,w,{...both({f:lerp(.1,-.25,o),o:lerp(.55,.75,o),b:lerp(1.35,.9,o),s:lerp(-.3,.1,o),t:0}),bx:lerp(.30,-.22,o)+sh,nx:lerp(.26,-.40,o)+sh,ny:0,ro:.26,lo:.26,hx:sh});to(q,w*pose,{Rf:.3,Ro:2.75,Rb:.05,Rs:.05,...side('L',HIPHAND),nx:-.12,bx:-.04});crouch(q,w*lerp(.12+.03*ss(.3,B,t),.05,o));q.hy+=bump(B,B+.5,t)*.17*w;f.m=t<B?.25:lerp(.95,.45,pose);f.e=t>.4&&t<B?1:0;f.b=-1*(1-pose)},
 /* an air guitar made of light: the left hand on the neck, the right one on the strings */
 rock(q,t,f,A){const w=ss(0,.3,t),b=t*116/60,u=b%1,s=Math.sin(b*PI*4),bang=.5-.5*Math.cos(b*TAU),ph=b%16,solo=ss(8,8.4,ph)*(1-ss(13.6,14,ph)),mill=ph>14&&ph<15.6?(ph-14)/1.6:0,sl=Math.sin(b*PI*.5);
  to(q,w,{Rf:.62+s*.13,Ro:.16,Rb:1.12+s*.10,Rs:-.78,Rt:0,Lf:lerp(.80,1.05,solo)+sl*.05,Lo:lerp(.80,1.0,solo),Lb:.95-solo*.25+sl*.08,Ls:.05,Lt:0,bx:lerp(.16,-.30,solo)+bang*.05,by:.18+sl*.08,bz:lerp(0,-.10,solo),nx:lerp(.05+bang*.55,-.42,solo),ny:lerp(0,.25,solo),nz:sl*.10*(1-solo),ro:.28,lo:.30});
  if(mill){const a=mill*TAU;to(q,w,{Rf:.62+a,Ro:.30,Rb:.10,Rs:0,nx:-.2})}
  crouch(q,w*(.07+bang*.035+solo*.07));if(!solo)q.hy+=bump(14.9,15.9,ph)*.16;q.hx+=sl*.02*w;f.m=(.35+solo*.5+(mill?.3:0))*w;f.e=solo>.4?1:0;f.b=solo>.4?1:-1},
 /* snaps from pose to pose on every half beat, and stops dead in between */
 robot(q,t,f){const w=ss(0,.15,t),b=t*116/60,i=Math.floor(b),k=ss(0,.30,b-i),P=[{Rf:0,Ro:1.45,Rs:-1.5,Lf:0,Lo:1.45,Ls:1.5,ny:.6,by:.2},{Rf:0,Ro:1.45,Rs:1.5,Lf:0,Lo:1.45,Ls:-1.5,ny:-.6,by:-.2},{Rf:1.5,Ro:.1,Rb:.05,Lf:0,Lo:.2,Lb:1.5,ny:0,by:-.35},{Rf:0,Ro:.2,Rb:1.5,Lf:1.5,Lo:.1,Lb:.05,ny:0,by:.35},{Rf:.9,Ro:.5,Rb:.9,Lf:.9,Lo:.5,Lb:.9,ny:.7,bz:.22,nz:-.22},{Rf:.9,Ro:.5,Rb:.9,Lf:.9,Lo:.5,Lb:.9,ny:-.7,bz:-.22,nz:.22},{Rf:0,Ro:.35,Lf:0,Lo:.35,bx:.62,nx:.25},{Rf:3.0,Ro:.15,Lf:3.0,Lo:.15,bx:0,nx:-.2}],Z={Rf:0,Ro:.2,Rb:0,Rs:0,Rt:0,Lf:0,Lo:.2,Lb:0,Ls:0,Lt:0,nx:0,ny:0,nz:0,bx:0,by:0,bz:0},a={...Z,...P[(i+7)%8]},c={...Z,...P[i%8]},j=Math.exp(-(b-i-.30)*14)*(b-i>.30?.05:0)*Math.sin((b-i)*90),o={};
  for(const n in Z)o[n]=lerp(a[n],c[n],k)+(/^[RL]/.test(n)?j:0);to(q,w,o);const d=i%2?lerp(.02,.075,k):lerp(.075,.02,k);crouch(q,d*w);q.ty=0;q.lf+=(i%4===1?bump(0,.5,b-i):0)*.4;q.lk+=(i%4===1?bump(0,.5,b-i):0)*.6;q.rf+=(i%4===3?bump(0,.5,b-i):0)*.4;q.rk+=(i%4===3?bump(0,.5,b-i):0)*.6;f.m=0;f.e=0;f.b=0},
 /* legs crossed, off the floor */
 float(q,t,f){const w=ss(.15,1.5,t),br=Math.sin(t*1.25),a=ss(0,.5,t)*(1-ss(.9,1.6,t));to(q,w,{hy:.62+br*.045,rf:1.38,lf:1.30,ro:.78,lo:.78,rk:2.05,lk:2.05,rt:1.35,lt:1.35,bx:-.04+br*.015,nx:.03,ny:0,nz:0,by:0,bz:0,...both({f:.62,o:.62,b:.62,s:-.22,t:0})});to(q,a,both({f:.5,o:2.5,b:.1,s:.2,t:0}));q.ty+=Math.sin(t*.4)*.12*w;f.e=ss(.6,1.2,t);f.m=0;f.b=.6*w},
 /* one hand holds the tickets, the other sends them flying */
 rain(q,t,f,A){const w=ss(0,.3,t)*(1-ss(5.9,6.4,t)),T=(t*2.9)%1,go=t>.55&&t<5.2?1:0,sw=go*bump(0,.75,T),end=ss(5.15,5.4,t),sway=Math.sin(t*2.9*PI)*.08;
  to(q,w*(1-end),{Lf:.52,Lo:.22,Lb:1.02,Ls:-.22,Lt:0,Rf:.62+sw*.75,Ro:.12+sw*.38,Rb:1.15-sw*.75,Rs:-.60+sw*.62,Rt:0,bx:-.10,by:.10+sway,bz:sway*.8,nx:-.16,ny:-.10,nz:-sway*1.4});to(q,w*end,{...both({f:.3,o:2.3,b:.2,s:.2,t:0}),nx:-.32,bx:-.12,ny:0});if(!A.sit)crouch(q,w*(.03+Math.abs(sway)*.4));f.m=w*(.45+end*.5);f.e=end>.5?1:0;f.b=w}
};

/* ================= PICTURES FOR THE EFFECTS ================= */
const SHEET=1024,S={};/* name: [x, y, w, h] on the sheet */
function sheet(){const c=document.createElement('canvas');c.width=c.height=SHEET;const x=c.getContext('2d'),N=128;let n=0;
  const cell=(k,f,w,h)=>{let cx,cy;w=w||1;h=h||1;if(w>1){cx=k==='bang'?0:512;cy=768;w=512;h=256}else{cx=n%8*N;cy=Math.floor(n/8)*N;n++;w=h=N}S[k]=[(cx+3)/SHEET,1-(cy+h-3)/SHEET,(w-6)/SHEET,(h-6)/SHEET];x.save();x.beginPath();x.rect(cx+2,cy+2,w-4,h-4);x.clip();x.translate(cx+w/2,cy+h/2);x.fillStyle=x.strokeStyle='#fff';x.lineCap=x.lineJoin='round';f(x);x.restore()};
  const rad=(r,st)=>{const g=x.createRadialGradient(0,0,0,0,0,r);st.forEach(([o,a,k])=>g.addColorStop(o,`rgba(${k||'255,255,255'},${a})`));x.fillStyle=g;x.fillRect(-64,-64,128,128)};
  const star=(k,R,r)=>{x.beginPath();for(let i=0;i<k*2;i++){const a=i*PI/k-PI/2,q=i%2?r:R;x.lineTo(Math.cos(a)*q,Math.sin(a)*q)}x.closePath()},heart=r=>{x.beginPath();x.moveTo(0,r);x.bezierCurveTo(-r*2,-r*.3,-r*.9,-r*1.4,0,-r*.4);x.bezierCurveTo(r*.9,-r*1.4,r*2,-r*.3,0,r);x.closePath()};
  cell('glow',()=>rad(61,[[0,1],[.18,.72],[.45,.24],[.75,.06],[1,0]]));
  cell('dot',()=>rad(61,[[0,1],[.42,1],[.55,.35],[1,0]]));
  cell('ring',()=>rad(61,[[0,0],[.66,0],[.82,.35],[.90,1],[.96,.25],[1,0]]));
  cell('spark',()=>{rad(40,[[0,.8],[.4,.2],[1,0]]);x.fillStyle='#fff';star(4,60,7);x.fill()});
  cell('star',()=>{star(5,56,25);x.fill();x.lineWidth=6;x.stroke()});
  cell('heart',()=>{heart(40);x.fill();x.fillStyle='rgba(255,255,255,.95)'});
  cell('note',()=>{x.beginPath();x.ellipse(-16,34,19,14,-.4,0,7);x.fill();x.lineWidth=8;x.beginPath();x.moveTo(1,30);x.lineTo(1,-44);x.quadraticCurveTo(10,-22,32,-14);x.stroke()});
  cell('note2',()=>{[[-30,34],[22,26]].forEach(([a,b])=>{x.beginPath();x.ellipse(a,b,16,12,-.4,0,7);x.fill()});x.lineWidth=7;x.beginPath();x.moveTo(-16,32);x.lineTo(-16,-34);x.lineTo(36,-44);x.lineTo(36,24);x.stroke();x.lineWidth=14;x.beginPath();x.moveTo(-14,-28);x.lineTo(34,-37);x.stroke()});
  cell('zed',()=>{x.lineWidth=17;x.beginPath();x.moveTo(-32,-38);x.lineTo(32,-38);x.lineTo(-32,38);x.lineTo(32,38);x.stroke()});
  cell('drop',()=>{x.beginPath();x.moveTo(0,-52);x.bezierCurveTo(10,-20,34,0,34,22);x.arc(0,22,34,0,PI);x.bezierCurveTo(-34,0,-10,-20,0,-52);x.fill()});
  cell('paper',()=>x.fillRect(-46,-28,92,56));
  cell('tile',()=>{const g=x.createRadialGradient(0,0,8,0,0,80);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,.42)');x.fillStyle=g;x.beginPath();x.roundRect(-56,-56,112,112,10);x.fill();x.lineWidth=5;x.strokeStyle='#fff';x.stroke()});
  cell('ball',()=>{x.save();x.beginPath();x.arc(0,0,56,0,7);x.clip();x.fillStyle='#39404d';x.fillRect(-64,-64,128,128);for(let j=-7;j<8;j++){const h=8,y=j*h,w=Math.sqrt(Math.max(0,56*56-y*y));for(let i=-8;i<8;i++){const a=Math.sin(i/8*PI/2)*w,b=Math.sin((i+1)/8*PI/2)*w,l=.22+.78*Math.pow(Math.random(),1.6),k=Math.random();x.fillStyle=`hsl(${k<.3?320:k<.55?195:k<.7?45:220},${k<.7?75:12}%,${l*88}%)`;x.fillRect(a+.7,y+.7,b-a-1.2,h-1.4)}}
    const g=x.createRadialGradient(-20,-22,4,0,0,60);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.4,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,20,.65)');x.fillStyle=g;x.fillRect(-64,-64,128,128);x.restore()});
  cell('beam',()=>{const g=x.createLinearGradient(0,-60,0,60);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');for(let i=0;i<30;i++){x.globalAlpha=.075;x.fillStyle=g;const k=(i+1)/30;x.fillRect(-60*k,-60,120*k,120)}x.globalAlpha=1});
  cell('puff',()=>{[[0,0,40],[-24,10,27],[24,12,28],[-12,-22,26],[16,-20,27],[0,24,28]].forEach(([a,b,r])=>{const g=x.createRadialGradient(a-r*.25,b-r*.35,1,a,b,r);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.65,'rgba(225,225,232,.62)');g.addColorStop(1,'rgba(200,200,212,0)');x.fillStyle=g;x.beginPath();x.arc(a,b,r,0,7);x.fill()})});
  cell('bubble',()=>{rad(54,[[0,.05],[.7,.14],[.90,.55],[.97,.9],[1,0]]);x.lineWidth=6;x.strokeStyle='rgba(255,255,255,.95)';x.beginPath();x.arc(0,0,37,3.5,4.5);x.stroke()});
  cell('flame',()=>{for(let i=0;i<14;i++){const k=1-i/15;x.globalAlpha=.13;x.beginPath();x.moveTo(0,-60*(.55+.45*k));x.bezierCurveTo(14*k,-20,38*k,4,30*k,34);x.bezierCurveTo(22*k,58*k,-22*k,58*k,-30*k,34);x.bezierCurveTo(-38*k,4,-14*k,-20,0,-60*(.55+.45*k));x.fill()}x.globalAlpha=1});
  cell('bolt',()=>{x.lineWidth=5;x.shadowColor='#fff';x.shadowBlur=12;x.beginPath();[[4,-58],[-14,-30],[10,-16],[-12,8],[12,20],[-4,58]].forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke();x.stroke()});
  cell('ha',()=>{x.font='900 66px "IBM Plex Sans",sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=15;x.strokeStyle='#2a1206';x.rotate(-.12);x.strokeText('HA',0,4);x.fillStyle='#ffd23d';x.fillText('HA',0,4)});
  cell('ten',()=>{x.fillStyle='#fbfaf6';x.beginPath();x.roundRect(-46,-46,92,80,10);x.fill();x.fillStyle='#a5713f';x.fillRect(-6,34,12,28);x.fillStyle='#d8342c';x.font='800 62px "IBM Plex Sans",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('10',0,-3)});
  /* a guitar, head up */
  cell('guitar',()=>{x.save();x.lineWidth=5;x.shadowColor='#fff';x.shadowBlur=9;x.fillStyle='rgba(255,255,255,.28)';x.beginPath();x.moveTo(-5,8);x.bezierCurveTo(-8,-6,-30,-12,-24,8);x.bezierCurveTo(-20,20,-34,26,-32,42);x.bezierCurveTo(-30,60,30,60,32,42);x.bezierCurveTo(34,26,20,22,26,2);x.bezierCurveTo(28,-10,10,-2,5,8);x.closePath();x.fill();x.stroke();x.fillStyle='#fff';x.fillRect(-4,-44,8,62);x.beginPath();x.moveTo(-6,-44);x.lineTo(-10,-60);x.lineTo(9,-58);x.lineTo(5,-44);x.fill();x.fillRect(-13,26,26,4);x.fillRect(-13,38,26,4);x.restore()});
  cell('ticket',()=>{x.fillStyle='#ffc24d';x.beginPath();x.roundRect(-56,-30,112,60,7);x.fill();x.fillStyle='#fff3d0';x.fillRect(-47,-22,70,44);x.fillStyle='#8a5200';x.font='800 34px "IBM Plex Sans",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('12',-12,2);for(let i=-20;i<=20;i+=10){x.beginPath();x.arc(32,i,2.6,0,7);x.fill()}x.globalCompositeOperation='destination-out';[-56,56].forEach(a=>{x.beginPath();x.arc(a,0,8,0,7);x.fill()});x.globalCompositeOperation='source-over'});
  cell('rune',()=>{x.lineWidth=4;x.beginPath();x.arc(0,0,58,0,7);x.stroke();x.lineWidth=2.5;x.beginPath();x.arc(0,0,48,0,7);x.stroke();for(let k=0;k<2;k++){x.beginPath();for(let i=0;i<3;i++){const a=i*TAU/3+k*PI-PI/2;i?x.lineTo(Math.cos(a)*48,Math.sin(a)*48):x.moveTo(Math.cos(a)*48,Math.sin(a)*48)}x.closePath();x.stroke()}x.beginPath();x.arc(0,0,20,0,7);x.stroke();for(let i=0;i<12;i++){const a=i*TAU/12;x.beginPath();x.arc(Math.cos(a)*53,Math.sin(a)*53,2.4,0,7);x.fill()}});
  cell('scan',()=>{const g=x.createLinearGradient(0,-50,0,50);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;for(let i=-56;i<56;i+=14)x.fillRect(i,-50,9,100)});
  cell('swirl',()=>{x.lineWidth=7;for(let i=0;i<3;i++){x.globalAlpha=.9-.25*i;x.beginPath();x.arc(0,0,52-i*13,i*2.1,i*2.1+2.4);x.stroke()}x.globalAlpha=1});
  cell('bang',()=>{const g=(r1,r2,col)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<36;i++){const a=i*TAU/36,q=i%2?r1:r2*(.90+.10*Math.sin(i*2.7));x.lineTo(Math.cos(a)*q*2.02,Math.sin(a)*q)}x.closePath();x.fill()};g(92,122,'#2a1206');g(82,112,'#ff5a36');g(68,94,'#ffd23d');x.rotate(-.06);x.font='italic 900 72px "IBM Plex Sans",sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=18;x.strokeStyle='#2a1206';x.strokeText('HIGH FIVE!',0,3);x.fillStyle='#fff';x.fillText('HIGH FIVE!',0,3)},2);
  return c}

const css=`
.em-w{position:absolute;inset:0;display:grid;place-items:center;padding-bottom:58px;background:radial-gradient(circle at 50% 50%,rgba(5,7,10,.85),rgba(5,7,10,.5) 70%,rgba(5,7,10,.3));opacity:0;visibility:hidden;transition:opacity .14s,visibility .14s;z-index:3;font-family:var(--F);color:var(--ink)}
.em-w.on{opacity:1;visibility:visible}
.em-d{--z:min(600px,94vw,calc(100vh - 92px));position:relative;width:var(--z);height:var(--z);transform:scale(.9);transition:transform .22s cubic-bezier(.2,1.4,.4,1)}
.em-w.on .em-d{transform:none}
.em-d svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.em-d circle{fill:rgba(12,15,20,.94)}
.em-d path{fill:rgba(16,20,27,.95);stroke:rgba(255,255,255,.13);stroke-width:.4;transition:fill .1s}
.em-d path.on{fill:var(--c);stroke:#fff}
.em-i{position:absolute;width:19%;height:19%;margin:-9.5%;padding:0;border:0;background:none;color:var(--ink);cursor:pointer;display:block}
.em-i i{position:absolute;inset:0;background:url(emotes.webp?v=36) 0 0/400% 300%;transition:transform .16s cubic-bezier(.2,1.6,.4,1)}
.em-i.on i{transform:scale(1.3)}
.em-i:focus{outline:none}.em-i:focus-visible i{outline:2px solid #8fd3ff;border-radius:12px}
.em-c{position:absolute;left:50%;top:50%;width:37%;transform:translate(-50%,-50%);text-align:center;pointer-events:none}
.em-c b{display:block;font-weight:600;font-size:clamp(18px,calc(var(--z)*.046),27px);line-height:1.15;text-wrap:balance}
.em-c span{display:block;margin-top:6px;font-size:14px;line-height:1.35;color:#d5d7da;text-wrap:balance}
.em-s{position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;gap:8px}
.em-b{font:600 14px/1 var(--F);min-height:44px;padding:0 16px;border-radius:8px;border:1px solid rgba(255,255,255,.24);background:rgba(10,12,16,.88);color:var(--ink);cursor:pointer;white-space:nowrap}
.em-b:hover{background:rgba(40,46,55,.95)}
.em-b kbd{font:600 13px/1 var(--F);margin-left:8px;padding:3px 7px;border-radius:5px;background:var(--am);color:#0b0d10}
.em-open .st-tags,.em-open .rl-tags,.em-open .st-hint,.em-open .mt-hint,.em-open .mt-tag,.em-open .ch,.em-open .mt-act,.em-open .st-dot,.em-open .mt-dot{visibility:hidden}
.em-on .mt-dot,.em-on .st-dot,.em-on .mt-act{visibility:hidden}
@media(max-height:480px){.em-w{padding-bottom:0}.em-d{--z:calc(100vh - 16px)}.em-s{left:auto;right:14px;transform:none;flex-direction:column}.em-c span{display:none}}
`;

/* ================= ON A TRAIN ================= */
/* o = {T, people: passengers.js, scene, camera, root, bar: where the button goes, touch, reduce, uid, look: avatar code, desk: true if riders write at tables,
   ceil: height, half: half the width of the free floor, fits(x, z, sit): the camera may be there, me() -> {x, z, y, yaw, sit, seat: which way the seat points, speed},
   stand(), can(): emotes are allowed now, hunt(): keep it plain, now(): ms, the same for everybody, audio() -> AudioContext or null, play, locked(), tell(text, seconds), quiet: 0 to 1, how loud others are} */
function attach(o){
const {T,camera:cam,root,reduce}=o,C=h=>{const c=new T.Color(h).convertSRGBToLinear();return[c.r,c.g,c.b]},V=()=>new T.Vector3();
if(!document.getElementById('emCss')){const s=document.createElement('style');s.id='emCss';s.textContent=css;document.head.appendChild(s)}

/* ---- effects: a list of flat pictures, written again every frame ---- */
const tx=window.P12GL.keep(new T.CanvasTexture(sheet()));tx.encoding=T.sRGBEncoding;tx.anisotropy=4;
function layer(max,add){const g=new T.BufferGeometry(),p=new Float32Array(max*12),u=new Float32Array(max*8),c=new Float32Array(max*16),ix=new Uint16Array(max*6);for(let i=0;i<max;i++)ix.set([0,1,2,2,1,3].map(k=>k+i*4),i*6);
  const A=(n,a,k)=>{const b=new T.BufferAttribute(a,k);b.setUsage(T.DynamicDrawUsage);g.setAttribute(n,b);return b},at=[A('position',p,3),A('uv',u,2),A('color',c,4)];g.setIndex(new T.BufferAttribute(ix,1));g.setDrawRange(0,0);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,blending:add?T.AdditiveBlending:T.NormalBlending}));m.frustumCulled=false;m.renderOrder=add?8:7;m.visible=false;o.scene.add(m);
  return{m,g,p,u,c,at,max,n:0,flush(){m.visible=this.n>0;g.setDrawRange(0,this.n*6);if(!this.n)return;at.forEach((a,i)=>{a.updateRange.count=this.n*[12,8,16][i];a.needsUpdate=true});this.n=0}}}
const NORM=layer(520,false),GLOW=layer(520,true),cr=V(),cu=V(),cf=V(),v1=V(),v2=V(),v3=V();
function corners(L,s,col,a){const i=L.n*8,q=S[s],u=L.u,c=L.c;u[i]=q[0];u[i+1]=q[1]+q[3];u[i+2]=q[0]+q[2];u[i+3]=q[1]+q[3];u[i+4]=q[0];u[i+5]=q[1];u[i+6]=q[0]+q[2];u[i+7]=q[1];for(let k=0;k<4;k++){const j=L.n*16+k*4;c[j]=col[0];c[j+1]=col[1];c[j+2]=col[2];c[j+3]=a}}
/* mode 0: faces the camera, 1: lies on the floor, 2: stands upright and turns to the camera */
function quad(L,s,x,y,z,w,h,rot,col,a,mode){if(L.n>=L.max||a<=.003)return;corners(L,s,col,a);const c=Math.cos(rot||0),n=Math.sin(rot||0);let rx,ry,rz,ux,uy,uz;
  if(mode===1){rx=1;ry=0;rz=0;ux=0;uy=0;uz=-1}else if(mode===2){const l=Math.hypot(cr.x,cr.z)||1;rx=cr.x/l;ry=0;rz=cr.z/l;ux=0;uy=1;uz=0}else{rx=cr.x;ry=cr.y;rz=cr.z;ux=cu.x;uy=cu.y;uz=cu.z}
  const ax=(rx*c+ux*n)*w/2,ay=(ry*c+uy*n)*w/2,az=(rz*c+uz*n)*w/2,bx=(ux*c-rx*n)*h/2,by=(uy*c-ry*n)*h/2,bz=(uz*c-rz*n)*h/2;L.p.set([x-ax+bx,y-ay+by,z-az+bz,x+ax+bx,y+ay+by,z+az+bz,x-ax-bx,y-ay-by,z-az-bz,x+ax-bx,y+ay-by,z+az-bz],L.n*12);L.n++}
/* a flat strip between two points, wa wide at the first and wb at the second */
function strip(L,s,ax,ay,az,bx,by,bz,wa,wb,col,a){if(L.n>=L.max||a<=.003)return;corners(L,s,col,a);v1.set(bx-ax,by-ay,bz-az);v2.set(ax-cam.position.x,ay-cam.position.y,az-cam.position.z);v1.cross(v2).normalize();const p=v1;L.p.set([ax-p.x*wa/2,ay-p.y*wa/2,az-p.z*wa/2,ax+p.x*wa/2,ay+p.y*wa/2,az+p.z*wa/2,bx-p.x*wb/2,by-p.y*wb/2,bz-p.z*wb/2,bx+p.x*wb/2,by+p.y*wb/2,bz+p.z*wb/2],L.n*12);L.n++}
/* things that fly by themselves */
const BITS=[],COL={};const col=h=>COL[h]||(COL[h]=C(h)),hot=(h,k)=>COL[h+k]||(COL[h+k]=C(h).map(x=>x*k));
function bit(s,x,y,z,b){if(BITS.length<460)BITS.push({s,x,y,z,vx:0,vy:0,vz:0,g:0,drag:0,t:0,life:1,w:.1,grow:0,asp:1,rot:0,vr:0,c:[1,1,1],a:1,add:false,mode:0,wob:0,flut:0,wait:0,...b})}
const few=n=>reduce?Math.ceil(n*.4):n;
function burst(n,f){for(let i=0;i<few(n);i++)f(i,Math.random()*TAU)}
function bits(dt){for(let i=BITS.length-1;i>=0;i--){const b=BITS[i];if(b.wait>0){b.wait-=dt;continue}b.t+=dt;if(b.t>=b.life){BITS[i]=BITS[BITS.length-1];BITS.pop();continue}
  const k=Math.exp(-b.drag*dt);b.vx*=k;b.vy=b.vy*k-b.g*dt;b.vz*=k;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.y<.02&&b.g){b.y=.02;b.vx=b.vz=b.vy=0;b.vr=0;b.flut=0}b.rot+=b.vr*dt;
  const u=b.t/b.life,a=b.a*Math.min(1,u*12)*(1-ss(.62,1,u))*ss(.3,1,Math.hypot(b.x-cam.position.x,b.y-cam.position.y,b.z-cam.position.z)),w=Math.max(.001,b.w*(1+b.grow*(1-Math.exp(-u*3.2)))*Math.min(1,.35+u*9));
  quad(b.add?GLOW:NORM,b.s,b.x+Math.sin(b.t*3+b.wob*9)*b.wob,b.y,b.z,w*(b.flut?Math.cos(b.t*b.flut):1),w*b.asp,b.rot,b.c,a,b.mode)}}

/* ---- sound: made here, nothing to download. at: 0 to 1, how close it is ---- */
let out=null,ctxA=null,nz=null,muted=false;try{muted=localStorage.getItem('p12emote:mute')==='1'}catch(e){}
function audio(){if(muted||!o.audio)return null;const a=o.audio();if(!a)return null;if(a!==ctxA){ctxA=a;out=a.createGain();out.gain.value=.5;const c=a.createDynamicsCompressor();out.connect(c).connect(a.destination);nz=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return a}
function tone(k,f0,f1,at,dur,vol,type,cut){const a=audio();if(!a||k*vol<.002)return;const t=a.currentTime+Math.max(0,at),s=a.createOscillator(),g=a.createGain();s.type=type||'sine';s.frequency.setValueAtTime(f0,t);if(f1!==f0)s.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*k,t+Math.min(.012,dur/4));g.gain.exponentialRampToValueAtTime(.0004,t+dur);
  if(cut){const q=a.createBiquadFilter();q.type='lowpass';q.frequency.value=cut;s.connect(q).connect(g)}else s.connect(g);g.connect(out);s.start(t);s.stop(t+dur+.03)}
function hiss(k,at,dur,vol,type,f0,f1,q){const a=audio();if(!a||k*vol<.002)return;const t=a.currentTime+Math.max(0,at),s=a.createBufferSource(),g=a.createGain(),b=a.createBiquadFilter();s.buffer=nz;s.loop=true;b.type=type;b.Q.value=q||.8;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1||f0,t+dur);g.gain.setValueAtTime(vol*k,t);g.gain.exponentialRampToValueAtTime(.0004,t+dur);s.connect(b).connect(g).connect(out);s.start(t,Math.random()*.8);s.stop(t+dur+.02)}
const hear=A=>{const d=Math.hypot(A.x-ear.x,A.z-ear.z),k=clamp(1-d/7.5,0,1);return A.mine?1:k*k*(o.quiet==null?1:o.quiet)},ear=V();
const BPM=116,ROOT=[45,45,41,43];/* A A F G */const hz=m=>440*Math.pow(2,(m-69)/12);
/* one beat of the dance tune, planned a little ahead so it never stumbles */
function music(k,n,at,kind){const B=60/BPM,r=ROOT[Math.floor(n/4)%4];if(kind==='disco'){tone(k,150,44,at,.24,.62,'sine');hiss(k,at+B/2,.07,.16,'highpass',8000);if(n%2)hiss(k,at,.16,.26,'bandpass',1900,1300,.7);[0,.5].forEach((q,i)=>tone(k,hz(r+(i?12:0)),hz(r+(i?12:0)),at+q*B,.2,.22,'sawtooth',620));
    [[0,3,7],[0,4,7],[0,4,7],[0,4,7]][Math.floor(n/4)%4].forEach(q=>tone(k,hz(r+24+q),hz(r+24+q),at+B/2,.16,.06,'square',2600));const m=[76,0,79,76,81,0,79,76,72,0,76,72,74,76,79,0][n%16];if(m)tone(k,hz(m),hz(m),at,.26,.10,'triangle')}
  else{tone(k,140,42,at,.2,n%4===0||n%4===2?.62:0,'sine');if(n%4===2)tone(k,130,42,at+B*.5,.18,.5,'sine');if(n%2)hiss(k,at,.18,.34,'bandpass',1700,1100,.6);[0,.25,.5,.75].forEach((q,i)=>hiss(k,at+q*B,.04,i%2?.07:.12,'highpass',9000));if(n%4===0)tone(k,hz(33),hz(33),at,.5,.3,'square',240);if(n%8===5)hiss(k,at,.22,.20,'bandpass',900,3600,5);if(n%8===7)hiss(k,at,.2,.2,'bandpass',3600,800,5)}}
let beatN=-1,beatK='';
function tunes(now){let b=null,bk=0;if(!o.hunt())acts.forEach(A=>{if(A.id!==ID.disco&&A.id!==ID.break)return;const k=hear(A);if(k>bk){bk=k;b=A}});if(!b||bk<.03){beatN=-1;return}
  const ms=6e4/BPM,x=now/ms,n=Math.floor(x)+1;if(n===beatN)return;beatN=n;music(bk*.55,((n%16)+16)%16,(n-x)*ms/1000,LIST[b.id].id)}

/* ---- everybody who can move: you, other riders, passengers ---- */
/* A = {B: joints, root, S: size, x, z, yaw: way they face, id, t, sit, k: how far into the change of pose} */
const acts=new Set(),P=(A,part,l,out)=>{out.set(0,l||0,0);return part.localToWorld(out)};
function actor(p,look,x){return{B:p.bones,mx:p.bones.mo.scale.x,root:p.root,S:p.H,tall:look&&look.tall||0,x:0,z:0,id:0,n:-1,t:0,k:1,from:null,out:{},q:{},f:{},sit:false,hit:-1,mate:null,ev:{},dx:0,dz:0,...x}}
function begin(A,id,late){A.from=A.live?{...A.out}:null;A.k=0;A.id=id;A.t=late&&LIST[id].dur?LIST[id].dur+1:id===ID.flip?-.3:0;/* the flip waits for the camera */A.hit=-1;A.mate=null;A.ev={};A.live=true;acts.add(A)}
function finish(A){if(!A.id)return;A.from={...A.out};A.k=0;A.id=0;A.mate=null;A.hit=-1}
/* once per moment: true the first time time t passes a */
const at=(A,k,a)=>A.t>=a&&!A.ev[k]&&(A.ev[k]=1)&&A.t<a+.5;
const each=(A,k,s,dt)=>{A.ev[k]=(A.ev[k]||0)+dt;if(A.ev[k]<s)return false;A.ev[k]%=s;return true};
function pose(A,dt,beat){const q=grab(A.B,A.q),sit=A.sit,keep=sit?{...q}:null,f=A.f;f.m=f.e=f.b=0;
  if(A.id){const e=LIST[A.id];A.t+=dt;if(A.hit>=0)A.hit+=dt;if((e.dur&&A.t>e.dur)||(A.hit>1.4)){const m=A.mine;finish(A);if(m)ended()}else{MOVE[e.id](q,A.t,f,A,beat);if(keep)['hx','hy','hz','tx','ty','tz','rf','ro','rk','rt','lf','lo','lk','lt'].forEach(k=>q[k]=keep[k])}}
  A.k=Math.min(1,A.k+dt/(A.id?.16:.28));const k=ss(0,1,A.k);if(A.from&&k<1){A.from.tx=turn(0,A.from.tx);A.from.ty=turn(0,A.from.ty);KEYS.forEach(n=>{let a=A.from[n];q[n]=(n==='ty'||n==='tx')?a+turn(a,q[n])*k:lerp(a,q[n],k)})}
  put(A.B,q);Object.assign(A.out,q);
  /* face, over what pose() has just set */
  const B=A.B;if(A.id){B.mo.visible=f.m>.06;B.mo.scale.y=.12+f.m*1.05;B.mo.scale.x=A.mx*(1+f.m*.5);B.smile.visible=f.m<=.06;B.browG.position.y=f.b*.006;if(f.e>.05)B.eyes.forEach(e=>{e.lid.rotation.x=lerp(e.lid.rotation.x,.95,f.e);e.g.scale.y=lerp(e.g.scale.y,.5,f.e)})}
  /* the step towards a high five */
  let wx=0,wz=0,wy=null;if(A.mate&&A.hit>=0){const M=A.mate,x=M.x-A.x,z=M.z-A.z,l=Math.hypot(x,z)||1,go=ss(0,.34,A.hit)*(1-ss(.9,1.35,A.hit)),s=M.sit?l-.72:A.sit?0:(l-.70)/2;wx=x/l*s*go;wz=z/l*s*go;wy=Math.atan2(x,z)}
  if(wy!=null&&!A.sit)A.turnK=Math.min(1,(A.turnK||0)+dt*6);else A.turnK=Math.max(0,(A.turnK||0)-dt*4);if(wy!=null)A.wy=wy;A.dx=wx;A.dz=wz;A.root.position.x+=wx;A.root.position.z+=wz;if(A.turnK>0&&A.wy!=null)A.root.rotation.y+=turn(A.root.rotation.y,A.wy)*A.turnK;
  if(!A.id&&A.k>=1){A.live=false;A.B.mo.scale.x=A.mx;A.B.hips.rotation.set(0,0,0);acts.delete(A)}}
/* two people nearby with their hands up: they clap. Every page works this out for itself */
function match(){const l=[...acts].filter(A=>A.id===ID.five&&!A.mate&&A.t>.45&&A.t<7);for(const A of l)if(!A.mate){let b=null,bd=2.3;for(const M of l)if(M!==A&&!M.mate&&!(A.npc&&M.npc)&&!(A.sit&&M.sit)){const d=Math.hypot(M.x-A.x,M.z-A.z);if(d<bd){bd=d;b=M}}if(b){A.mate=b;b.mate=A;A.hit=b.hit=0;if(A.mine||b.mine)orbit.side=true}}}

/* ---- what each emote sets off. h: the head, r and l: hands, all in the world ---- */
const h=V(),r=V(),l=V(),g=V(),g2=V();
const FX={
 wave(A,dt,k){A.ev.arc=(A.ev.arc||0)+dt;if(A.t<2.3&&each(A,'s',.07,dt))bit('spark',r.x+rnd(-.04,.04),r.y+rnd(-.04,.04),r.z,{vx:rnd(-.3,.3),vy:rnd(.1,.5),vz:rnd(-.3,.3),life:.7,w:rnd(.08,.17),c:hot(['#ffd27a','#fff2c8','#ff9ec4'][Math.floor(rnd(0,3))],1.4),add:true,vr:rnd(-3,3)});
  if(at(A,'a',.15)){tone(k,660,660,0,.16,.16,'triangle');tone(k,990,990,.12,.28,.16,'triangle')}},
 five(A,dt,k){if(A.hit<0){if(A.t<7){const p=.5+.5*Math.sin(A.t*6.5);quad(GLOW,'glow',r.x,r.y,r.z,.42+p*.16,.42+p*.16,0,hot('#ff9a3d',1),.55);const u=(A.t*.9)%1;quad(GLOW,'ring',r.x,r.y,r.z,.12+u*.6,.12+u*.6,0,hot('#ffb45e',1.1),(1-u)*.6)}if(at(A,'a',.15))tone(k,520,780,0,.18,.14,'triangle');if(at(A,'z',7.2)){tone(k,392,370,0,.3,.12,'triangle');tone(k,330,294,.32,.5,.12,'triangle')}if(at(A,'c',8.1)||at(A,'d',8.35))hiss(k,0,.07,.25,'bandpass',1500,900,.8);return}
  if(A.hit>=.36&&!A.ev.clap){A.ev.clap=1;const M=A.mate;if(!M||M.ev.clapped||A.ev.clapped)return;A.ev.clapped=M.ev.clapped=1;const x=(A.x+A.dx+M.x+M.dx)/2,z=(A.z+A.dz+M.z+M.dz)/2,y=Math.max(r.y,.9),K=Math.max(k,hear(M));
    hiss(K,0,.10,.95,'bandpass',1500,700,.6);hiss(K,0,.03,.8,'highpass',3000);tone(K,190,60,0,.16,.5,'sine');[784,988,1175,1568].forEach((f,i)=>tone(K,f,f,.05+i*.05,.35,.13,'triangle'));if(A.mine||M.mine)shake=.5;
    bit('bang',x,y+.55,z,{w:.92,asp:.5,life:1.15,vy:.12,grow:.12,c:[1.25,1.25,1.25],vr:.05});bit('glow',x,y,z,{w:.6,grow:1.3,life:.34,c:hot('#ffe9b8',1.3),add:true});for(let i=0;i<3;i++)bit('ring',x,y,z,{w:.2,grow:3.5+i*2,life:.5+i*.12,wait:i*.06,c:hot(['#ffffff','#ffb14d','#ff5fa8'][i],1.1),add:true});
    burst(34,(i,a)=>{const e=rnd(-.9,1.2),v=rnd(1.2,3.6);bit(i%3?'spark':'star',x,y,z,{vx:Math.cos(a)*Math.cos(e)*v,vy:Math.sin(e)*v,vz:Math.sin(a)*Math.cos(e)*v,g:2.2,drag:1.8,life:rnd(.6,1.2),w:rnd(.08,.2),vr:rnd(-7,7),c:hot(['#ffd23d','#ff7a4d','#fff3cf','#ff5fa8'][i%4],1.5),add:i%3>0})})}},
 disco(A,dt,k,beat,plain){if(plain)return;/* one ball for everyone dancing together */let lead=A,n=1;acts.forEach(M=>{if(M!==A&&M.id===ID.disco&&Math.hypot(M.x-A.x,M.z-A.z)<2.6){n++;if((M.key||'')<(A.key||''))lead=null}});
  if(each(A,'n',.42,dt)){const a=rnd(0,TAU);bit(Math.random()<.5?'note':'note2',A.x+Math.cos(a)*.35,1+rnd(0,.5),A.z+Math.sin(a)*.35,{vy:.5,wob:.09,life:1.9,w:.17,c:hot(HUES[Math.floor(rnd(0,6))],1.3),rot:rnd(-.3,.3)})}
  if(!lead)return;const w=ss(.1,.8,A.t),x=A.x,z=A.z,b=beat%64,H=o.ceil,by=H-.05-w*.38,R=1.15+Math.min(2,n-1)*.35;
  /* the ball on its string */
  strip(NORM,'paper',x,H,z,x,by+.16,z,.012,.012,[.5,.5,.55],w);quad(GLOW,'glow',x,by,z,1.1,1.1,0,hot('#c9b8ff',.55),.55*w);quad(NORM,'ball',x,by,z,.36,.36,Math.sin(b*.4)*.12,[1.35,1.35,1.35],w);for(let i=0;i<4;i++){const u=(b*.7+i*.25)%1;quad(GLOW,'spark',x+Math.cos(i*2.4+b)*.11,by+Math.sin(i*4+b*.8)*.11,z,.22*Math.sin(u*PI),.22*Math.sin(u*PI),b,[1.5,1.5,1.5],w)}
  /* beams, slowly turning, and where they land */
  for(let i=0;i<8;i++){const a=i*TAU/8+b*.30,q=R*(.75+.35*Math.sin(b*.35+i*1.9)),c=HUES[i%6];let ex=x+Math.cos(a)*q,ez=z+Math.sin(a)*q;const lim=o.half+.15;ex=clamp(ex,-lim,lim);strip(GLOW,'beam',x,by,z,ex,.02,ez,.05,.42,hot(c,1),.34*w);quad(GLOW,'glow',ex,.022,ez,.72,.72,0,hot(c,1.1),.75*w,1)}
  /* the floor lights up in squares that change with the beat */
  const s=.34,i0=Math.floor(b),u=ss(0,.35,b-i0);for(let i=-4;i<=4;i++)for(let j=-5;j<=5;j++){const px=i*s,pz=Math.round(z/s)*s+j*s,d=Math.hypot(px-x,pz-z);if(d>R+.25||Math.abs(px)>o.half)continue;const cl=t=>HUES[(((i*2+j*3+t*(1+((i+j)&1)))%6)+6)%6],on=(1-ss(R*.55,R+.25,d))*w;const c0=hot(cl(i0-1),.8),c1=hot(cl(i0),.8);quad(GLOW,'tile',px,.018,pz,s*.94,s*.94,0,[0,1,2].map(m=>lerp(c0[m],c1[m],u)),on*(.42+.2*Math.sin((b-i0)*PI)),1)}},
 break(A,dt,k,beat,plain){const T=A.t%9.2,sp=ss(.5,1,T)*(1-ss(6.3,6.6,T));if(plain)return;const c=hot('#8f7bff',1.1);quad(GLOW,'swirl',A.x,.02,A.z,1.5,1.5,-A.t*8,c,.75*sp,1);quad(GLOW,'swirl',A.x,.022,A.z,1.05,1.05,-A.t*11,hot('#5fd0ff',1.2),.7*sp,1);quad(GLOW,'glow',A.x,.021,A.z,1.7,1.7,0,hot('#7a5cff',.8),.6*ss(.2,.9,T),1);
  const u=(beat%1);quad(GLOW,'ring',A.x,.024,A.z,.5+u*1.5,.5+u*1.5,0,hot('#ff5fc8',.9),(1-u)*.5,1);
  /* light drawn by the shoes */
  if(sp>.4)A.B.legs.forEach((g1,i)=>{P(A,g1.knee,-.42,g);if(each(A,'f'+i,.022,dt))bit('glow',g.x,g.y,g.z,{life:.42,w:.20,grow:-.6,c:hot(i?'#ff5fc8':'#5fd0ff',1.4),add:true,a:.9})});
  if(T>.35&&T<6.3&&each(A,'d',.12,dt)){const a=rnd(0,TAU);bit('puff',A.x+Math.cos(a)*.35,.06,A.z+Math.sin(a)*.35,{vx:Math.cos(a)*.7,vz:Math.sin(a)*.7,vy:.15,drag:2,life:.8,w:.14,grow:1.3,a:.32})}
  const fz=T>6.42&&A.ev.fz!==Math.floor(A.t/9.2);if(fz){A.ev.fz=Math.floor(A.t/9.2);burst(16,(i,a)=>bit('spark',A.x,.9,A.z,{vx:Math.cos(a)*2.2,vy:rnd(-.6,1.6),vz:Math.sin(a)*2.2,drag:3,life:.8,w:.16,vr:4,c:hot(HUES[i%6],1.5),add:true}));tone(k,196,784,0,.3,.14,'sawtooth',2400)}},
 flip(A,dt,k){if(at(A,'j',.42)){hiss(k,0,.5,.3,'bandpass',500,2600,1.2);tone(k,240,620,0,.3,.16,'triangle');ringDust(A,10)}
  if(A.t>.42&&A.t<1.16)[h,l,r].forEach((p,i)=>bit('glow',p.x,p.y,p.z,{life:.45,w:.17,grow:-.5,c:hot(['#ffffff','#5fd0ff','#5fd0ff'][i],1.2),add:true,a:.8}));
  if(at(A,'l',1.16)){tone(k,120,45,0,.22,.6,'sine');hiss(k,0,.14,.3,'lowpass',900,200);ringDust(A,18);for(let i=0;i<2;i++)bit('ring',A.x,.03,A.z,{mode:1,w:.4,grow:4+i*2,life:.55+i*.1,c:hot('#8fe0ff',1.5),add:true});if(A.mine)shake=.28}
  if(at(A,'s',1.62)){[523,659,784].forEach((f,i)=>tone(k,f,f,i*.11,.4,.13,'triangle'));const c=cr;[-1,0,1].forEach((s,i)=>bit('ten',A.x+c.x*s*.40,h.y+.42+(s?0:.10),A.z+c.z*s*.40,{wait:i*.11,w:.34,life:1.25,vy:.03,rot:-s*.14,c:[1.15,1.15,1.15]}));burst(14,(i,a)=>bit('spark',h.x,h.y,h.z,{vx:Math.cos(a)*1.7,vy:rnd(.2,1.8),vz:Math.sin(a)*1.7,g:1,drag:1.5,life:.9,w:.13,vr:5,c:hot('#ffe9a8',1.5),add:true}))}},
 party(A,dt,k){if(at(A,'a',.12)||at(A,'b',1.35)){const sec=A.ev.b;hiss(k,0,.16,.6,'bandpass',900,300,.6);tone(k,300,90,0,.12,.3,'square',1200);if(!sec)[523,659,784,1047].forEach((f,i)=>tone(k,f,f,.05+i*.09,i===3?.7:.16,.13,'square',3200));
    [-1,1].forEach(s=>{const x=A.x+cr.x*s*.45,z=A.z+cr.z*s*.45;bit('glow',x,.5,z,{w:.5,grow:1.2,life:.3,c:hot('#fff0c0',1.6),add:true});burst(sec?38:52,i=>bit(i%6===5?'star':'paper',x,.5,z,{vx:-cr.x*s*rnd(-.3,1.1)+rnd(-.5,.5),vy:rnd(2.8,5.6),vz:-cr.z*s*rnd(-.3,1.1)+rnd(-.5,.5),g:3.1,drag:1.5,life:rnd(2.2,3.6),w:rnd(.06,.115),asp:rnd(.6,1.3),rot:rnd(0,6),vr:rnd(-8,8),flut:rnd(5,13),c:hot(HUES[i%6],1.15)}))})}
  if(A.t<3&&each(A,'s',.1,dt))bit('spark',A.x+rnd(-.6,.6),rnd(.8,2.1),A.z+rnd(-.6,.6),{life:.6,w:rnd(.08,.2),c:hot('#ffe9a8',1.4),add:true,vr:2})},
 love(A,dt,k){const kiss=(p,n,a)=>{if(!at(A,n,a))return;tone(k,900,1500,0,.07,.16,'sine');hiss(k,.0,.05,.18,'highpass',4000);[659,880].forEach((f,i)=>tone(k,f,f,.12+i*.1,.4,.10,'triangle'));const y=A.root.rotation.y,fx=Math.sin(y),fz=Math.cos(y);bit('heart',p.x,p.y,p.z,{vx:fx*.85,vz:fz*.85,vy:.32,drag:.7,wob:.05,life:2.2,w:.13,grow:2.4,c:hot('#ff3d68',1.25)});burst(9,(i,q)=>bit('heart',p.x,p.y,p.z,{vx:fx*rnd(.3,1.2)+rnd(-.35,.35),vz:fz*rnd(.3,1.2)+rnd(-.35,.35),vy:rnd(.1,.8),drag:1,wob:.05,life:rnd(1,2),w:rnd(.05,.11),c:hot(['#ff5c7f','#ff9ec4','#ff3d68'][i%3],1.25)}))};
  kiss(r,'a',.52);kiss(l,'b',1.52);const b=ss(2.1,2.5,A.t)*(1-ss(3.4,3.9,A.t)),p=A.t*1.35%1,lub=1+.12*Math.exp(-p*7)+.08*Math.exp(-Math.max(0,p-.22)*9)*(p>.22?1:0);if(b){quad(GLOW,'heart',A.x-cf.x*-.35,h.y-.25,A.z-cf.z*-.35,1.75*lub*b,1.75*lub*b,0,hot('#ff2d5c',.8),.34*b);quad(GLOW,'glow',A.x+cf.x*.36,h.y-.25,A.z+cf.z*.36,2.5*lub,2.5*lub,0,hot('#ff3d78',.6),.5*b)}
  if(at(A,'c',2.15)){[523,659,784,988].forEach((f,i)=>tone(k,f,f,i*.07,.8,.09,'triangle'));burst(22,(i,a)=>bit('heart',A.x+Math.cos(a)*.3,rnd(.5,1.3),A.z+Math.sin(a)*.3,{vx:Math.cos(a)*rnd(.3,1),vz:Math.sin(a)*rnd(.3,1),vy:rnd(.6,1.7),drag:1,wob:.06,life:rnd(1.2,2.2),w:rnd(.07,.19),rot:rnd(-.4,.4),c:hot(['#ff5c7f','#ff9ec4','#ff2d5c'][i%3],1.25)}))}},
 laugh(A,dt,k){if(A.t<3.8&&each(A,'h',.30,dt)){const s=(A.ev.i=(A.ev.i||0)+1)%2?1:-1;bit('ha',h.x+cr.x*s*.24,h.y+rnd(0,.12),h.z+cr.z*s*.24,{vx:cr.x*s*.45,vz:cr.z*s*.45,vy:rnd(.5,.8),drag:.8,life:1.2,w:rnd(.19,.30),rot:-s*rnd(.05,.35),c:[1.15,1.15,1.15]});const f=[430,410,455,400,380][A.ev.i%5];[0,.13].forEach(d=>{tone(k,f*1.15,f*.8,d,.1,.16,'sawtooth',1500);hiss(k,d,.05,.05,'highpass',2500)})}
  if(A.t<3.6&&each(A,'t',.16,dt)){const s=Math.random()<.5?1:-1;bit('drop',h.x+cr.x*s*.09,h.y,h.z+cr.z*s*.09,{vx:cr.x*s*.9,vz:cr.z*s*.9,vy:.9,g:4,life:.6,w:.045,rot:s*.9,c:hot('#a9e0ff',1.2)})}},
 cry(A,dt,k){const w=ss(.35,.8,A.t)*(1-ss(4.4,5,A.t));if(at(A,'a',.3))[0,1,2].forEach(i=>{tone(k,620-i*50,390-i*40,i*.95,.75,.13,'sawtooth',1100);tone(k,625-i*50,392-i*40,i*.95,.75,.06,'triangle')});
  if(w>.1&&each(A,'t',.016,dt)){const y=A.root.rotation.y+(A.out.ty||0);[-1,1].forEach((s,i)=>{const e=A.B.eyes[i].g;P(A,e,0,g);const a=y+s*rnd(.55,.85);bit('drop',g.x,g.y,g.z,{vx:Math.sin(a)*rnd(.8,1.15),vz:Math.cos(a)*rnd(.8,1.15),vy:rnd(1.3,1.7),g:6.2,life:.75,w:rnd(.06,.11),rot:rnd(-.5,.5),c:hot('#7cc8ff',1.35),a:w})})}
  const p=ss(.8,4,A.t)*(1-ss(4.8,5.2,A.t)),fy=A.root.rotation.y,x=A.x+Math.sin(fy)*.18,z=A.z+Math.cos(fy)*.18;if(!A.sit){quad(NORM,'dot',x,.014,z,1.7*p,1.35*p,0,hot('#3f9ae8',.8),.55*p,1);for(let i=0;i<3;i++){const u=(A.t*1.2+i/3)%1;quad(GLOW,'ring',x+Math.sin(i*2.3)*.28*p,.018,z+Math.cos(i*2.3)*.24*p,.1+u*.4,.1+u*.4,0,hot('#a9e0ff',.9),(1-u)*.5*p,1)}}},
 mind(A,dt,k){const b=1.25;if(at(A,'a',.1))tone(k,120,900,0,1.15,.12,'sawtooth',1400);if(A.t<b){const u=ss(.1,b,A.t);quad(GLOW,'glow',h.x,h.y+.1,h.z,.3+u*.7,.3+u*.7,0,hot('#ff7a3d',1),u*.9);if(each(A,'c',.03,dt)){const a=rnd(0,TAU),e=rnd(-.5,1.2),R=.85;bit('spark',h.x+Math.cos(a)*Math.cos(e)*R,h.y+Math.sin(e)*R,h.z+Math.sin(a)*Math.cos(e)*R,{vx:-Math.cos(a)*Math.cos(e)*R*2.4,vy:-Math.sin(e)*R*2.4,vz:-Math.sin(a)*Math.cos(e)*R*2.4,life:.4,w:.12,c:hot('#ffb14d',1.5),add:true})}}
  if(at(A,'b',b)){hiss(k,0,1.1,1,'lowpass',2600,90);tone(k,110,28,0,.9,.9,'sine');hiss(k,0,.12,.5,'highpass',2500);if(A.mine)shake=.8;const x=h.x,y=h.y+.16,z=h.z;bit('glow',x,y,z,{w:1.2,grow:1.6,life:.45,c:hot('#ffd9a0',2),add:true});[0,1].forEach(i=>bit('ring',x,y,z,{mode:i,w:.25,grow:8,life:.65,c:hot('#ff9a4d',1.6),add:true}));
    burst(16,i=>bit('puff',x+rnd(-.05,.05),y+i*.035,z+rnd(-.05,.05),{vx:rnd(-.12,.12),vz:rnd(-.12,.12),vy:.24+i*.028,drag:1.7,life:rnd(1.5,2.3),w:.20,grow:.9,c:i<7?hot('#ff8a4d',1.1):hot('#ffd9b0',.95),a:.92,vr:rnd(-.6,.6)}));burst(15,(i,a)=>bit('puff',x,y+.30,z,{vx:Math.cos(a)*.62,vz:Math.sin(a)*.62,vy:rnd(.2,.42),drag:1.9,life:rnd(1.6,2.4),w:.25,grow:1,c:hot(i%2?'#ffb27a':'#ff7a3d',1.05),a:.9,vr:rnd(-.6,.6)}));
    burst(40,(i,a)=>{const e=rnd(-.2,1.4),v=rnd(1.6,4.4);bit(i%4?'spark':'star',x,y,z,{vx:Math.cos(a)*Math.cos(e)*v,vy:Math.sin(e)*v,vz:Math.sin(a)*Math.cos(e)*v,g:2.6,drag:1.6,life:rnd(.7,1.6),w:rnd(.07,.19),vr:rnd(-8,8),c:hot(['#ffd23d','#ff5a36','#5fd0ff','#c08bff','#ffffff'][i%5],1.5),add:i%4>0})})}
  if(A.t>b+.35){const w=ss(b+.35,b+.7,A.t)*(1-ss(3.5,4,A.t));for(let i=0;i<6;i++){const a=A.t*3.2+i*TAU/6;quad(i%2?GLOW:NORM,i%2?'spark':'star',h.x+Math.cos(a)*.32,h.y+.17+Math.sin(a*2)*.03,h.z+Math.sin(a)*.32,.13,.13,a,hot(HUES[i],1.4),w)}}},
 sleep(A,dt,k){if(at(A,'y',.2)){tone(k,330,210,0,1.1,.10,'triangle',900);hiss(k,.1,1,.05,'bandpass',700,350,1.5)}if(A.t<2.4)return;const w=ss(2.4,3.4,A.t),fy=A.root.rotation.y,u=(A.t*.27)%1,sz=u<.94?.03+.15*ss(0,.9,u):0;quad(GLOW,'glow',h.x,h.y-.1,h.z,1.6,1.6,0,hot('#4d6bff',.45),.35*w);
  P(A,A.B.head,.085,g);const nx=Math.sin(fy)*.11,nz2=Math.cos(fy)*.11;if(sz)quad(NORM,'bubble',g.x+nx*1.35,g.y-.03+sz*.2,g.z+nz2*1.35,sz,sz,0,hot('#c9ecff',1.2),.95*w);else if(A.ev.p!==Math.floor(A.t*.27)){A.ev.p=Math.floor(A.t*.27);burst(7,(i,a)=>bit('drop',g.x+nx,g.y,g.z+nz2,{vx:Math.cos(a)*.5,vy:rnd(0,.6),vz:Math.sin(a)*.5,g:3,life:.4,w:.03,c:hot('#c9ecff',1.2)}))}
  if(each(A,'z',.85,dt)){A.ev.zi=(A.ev.zi||0)+1;bit('zed',h.x+cr.x*.14,h.y+.12,h.z+cr.z*.14,{vx:cr.x*.13,vz:cr.z*.13,vy:.26,wob:.05,life:2.9,w:.085+(A.ev.zi%3)*.03,grow:1.1,rot:-.18,c:hot('#b9c8ff',1.35)})}},
 power(A,dt,k,beat,plain){const B=2.3,w=ss(.2,1.2,A.t)*(1-ss(6.4,7,A.t)),big=ss(B,B+.2,A.t),c=big?'#ffc21f':'#ff9a2d';if(at(A,'a',.15)){tone(k,55,330,0,2.15,.22,'sawtooth',900);hiss(k,0,2.1,.16,'bandpass',200,2400,1)}
  if(at(A,'b',B)){tone(k,140,32,0,1,.9,'sine');hiss(k,0,.9,.8,'lowpass',3200,140);[392,523,659,784].forEach((f,i)=>tone(k,f,f,.06+i*.03,1.3,.10,'sawtooth',2600));if(A.mine)shake=.9;bit('glow',A.x,.95,A.z,{w:1.3,grow:1.2,life:.38,c:hot('#fff0b8',1.15),add:true});for(let i=0;i<3;i++)bit('ring',A.x,.03+i*.01,A.z,{mode:1,w:.5,grow:7+i*3,life:.7+i*.15,wait:i*.08,c:hot(i%2?'#fff3c0':'#ffc21f',1.2),add:true});ringDust(A,22);burst(30,(i,a)=>bit('spark',A.x,.9,A.z,{vx:Math.cos(a)*rnd(1.5,4),vy:rnd(-.5,3),vz:Math.sin(a)*rnd(1.5,4),drag:2,life:rnd(.6,1.2),w:rnd(.1,.22),vr:6,c:hot('#ffe27a',1.6),add:true}))}
  if(plain)return;quad(GLOW,'glow',A.x,.02,A.z,2+big*.7,2+big*.7,0,hot(c,1),.8*w,1);quad(GLOW,'glow',A.x+cf.x*.25,.95,A.z+cf.z*.25,1.8+big*.7,2.6+big*.5,0,hot(c,.75),.55*w);
  /* the aura: tongues of light streaming up behind and around the body */
  const n=reduce?8:18;for(let i=0;i<n;i++){const u=(A.t*(1.5+big*.7)+i*.618)%1,a=i*2.4,R=.36+.08*Math.sin(i*5),x=A.x+Math.cos(a)*R,z=A.z+Math.sin(a)*R,s=(.7+big*.45)*(1-u*.35);quad(GLOW,'flame',x,.25+u*(1.45+big*.5),z,s*.55,s*1.25,Math.sin(i*3+A.t*5)*.12,hot(i%3?c:'#fff0b8',.7),w*Math.sin(u*PI)*.42,2)}
  if(each(A,'r',.07,dt)){const a=rnd(0,TAU),R=rnd(.35,.85);bit('dot',A.x+Math.cos(a)*R,.03,A.z+Math.sin(a)*R,{vy:rnd(.6,1.6),life:1.3,w:rnd(.025,.055),c:hot('#ffd98a',1.3),add:true})}
  if(big&&each(A,'l',.16,dt)){const a=rnd(0,TAU);bit('bolt',A.x+Math.cos(a)*.42,rnd(.5,1.5),A.z+Math.sin(a)*.42,{life:.17,w:.28,asp:rnd(1.1,1.7),rot:rnd(-.7,.7),c:hot('#bfe6ff',1.7),add:true})}},
 rock(A,dt,k,beat,plain){const w=ss(.05,.5,A.t),b=A.t*116/60,i=Math.floor(b*2),ph=b%16,solo=ph>8&&ph<14;
  /* from the hand on the neck, through the hand on the strings */
  const dx=l.x-g2.x,dy=l.y-g2.y,dz=l.z-g2.z,q=Math.hypot(dx,dy,dz)||1,L=1.02,mx=g2.x-dx/q*.26+cf.x*-.05,my=g2.y-dy/q*.26,mz=g2.z-dz/q*.26+cf.z*-.05;
  strip(GLOW,'guitar',mx+dx/q*L,my+dy/q*L,mz+dz/q*L,mx,my,mz,L*.92,L*.92,hot(solo?'#ffd23d':'#ff3d6e',1.5),w);strip(NORM,'guitar',mx+dx/q*L,my+dy/q*L,mz+dz/q*L,mx,my,mz,L*.92,L*.92,hot(solo?'#ffb52e':'#ff2d5c',1),.32*w);
  quad(GLOW,'glow',A.x,.02,A.z,1.9,1.9,0,hot(solo?'#ffb52e':'#ff3d6e',.8),.6*w,1);const u=b%1;quad(GLOW,'ring',A.x,.024,A.z,.4+u*1.9,.4+u*1.9,0,hot('#ff7a9a',1),(1-u)*.6*w,1);
  if(A.ev.i!==i){A.ev.i=i;if(w>.4){burst(solo?7:4,(n,a)=>bit(n%3?'spark':'bolt',g2.x,g2.y,g2.z,{vx:Math.cos(a)*rnd(.6,1.8),vy:rnd(-.2,1.6),vz:Math.sin(a)*rnd(.6,1.8),g:1.5,drag:1.6,life:rnd(.35,.8),w:rnd(.07,.16),vr:rnd(-6,6),c:hot(['#ff4f6e','#ffd23d','#ffffff'][n%3],1.5),add:true}));if(i%4===0)bit(i%8?'note':'note2',l.x,l.y,l.z,{vx:rnd(-.3,.3),vz:rnd(-.3,.3),vy:.6,wob:.06,life:1.6,w:.17,c:hot(HUES[i/4%6|0],1.3)});
    /* power chords, then a run up and down */
    const R=[40,40,43,45,40,40,46,45][Math.floor(b/2)%8];if(solo){const n=[64,67,69,71,74,71,69,67,76,74,71,69,67,69,71,74][i%16];tone(k,hz(n),hz(n)*1.01,0,.26,.13,'sawtooth',2600);tone(k,hz(n)*1.005,hz(n)*1.015,0,.26,.07,'square',2000)}else if([1,0,1,1,0,1,1,0][i%8])[0,7,12].forEach(n=>{tone(k,hz(R+n),hz(R+n),0,.30,.10,'sawtooth',1500);tone(k,hz(R+n)*1.006,hz(R+n)*1.006,0,.30,.05,'square',1100)});
    if(i%2===0)tone(k,130,44,0,.18,.42,'sine');if(i%4===2)hiss(k,0,.15,.26,'bandpass',1800,1200,.7)}}
  if(ph>14.05&&!A.ev.m){A.ev.m=1;tone(k,hz(76),hz(64),0,.9,.12,'sawtooth',2200)}if(ph<14)A.ev.m=0},
 robot(A,dt,k,beat,plain){const b=A.t*116/60,i=Math.floor(b),u=b-i,w=ss(0,.3,A.t);if(plain)return;const sy=.15+1.5*Math.abs(((b/4)%1)*2-1);
  /* a scanner goes up and down, the floor is a grid */
  for(let n=0;n<4;n++)quad(GLOW,'scan',A.x,sy-.02*n,A.z,1.15,.05,0,hot('#5fe3d0',1.2),.55*w,2);quad(GLOW,'glow',A.x,.02,A.z,1.8,1.8,0,hot('#2fd6c0',.7),.6*w,1);
  const s=.30;for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){const on=((x*7+z*13+i*5)%4+4)%4===0;if(on||Math.abs(x)+Math.abs(z)>3)continue;const px=A.x+x*s;if(Math.abs(px)>o.half+.1)continue;quad(GLOW,'tile',px,.019,A.z+z*s,s*.92,s*.92,0,hot(((x+z+i)%2)?'#5fe3d0':'#3d7bff',.7),(.22+.26*Math.exp(-u*4))*w,1)}
  if(A.ev.i!==i){A.ev.i=i;const p=i%2?r:l;burst(5,(n,a)=>bit(n%2?'spark':'bolt',p.x,p.y,p.z,{vx:Math.cos(a)*.9,vy:rnd(-.2,.9),vz:Math.sin(a)*.9,drag:2,life:.4,w:rnd(.07,.15),vr:4,c:hot('#a9fff2',1.5),add:true}));const f=[330,247,392,294,440,220,165,523][i%8];tone(k,f,f*(i%2?1.5:.66),0,.16,.15,'square',1700);tone(k,f*2.01,f*2.01,.17,.05,.09,'square',3200);hiss(k,0,.10,.12,'bandpass',2600,900,4);if(i%2===0)tone(k,120,46,0,.16,.32,'sine')}},
 float(A,dt,k,beat,plain){const w=ss(.3,1.6,A.t);if(plain)return;const p=.5+.5*Math.sin(A.t*1.25);quad(GLOW,'rune',A.x,.02,A.z,1.75*w,1.75*w,A.t*.35,hot('#b58cff',1),.85*w,1);quad(GLOW,'rune',A.x,.10+p*.05,A.z,1.05*w,1.05*w,-A.t*.6,hot('#7fd0ff',1),.6*w,1);quad(GLOW,'glow',A.x,.021,A.z,2.3,2.3,0,hot('#8f5cff',.8),(.45+.25*p)*w,1);quad(GLOW,'glow',A.x+cf.x*.3,h.y-.35,A.z+cf.z*.3,2.0,2.3,0,hot('#a98cff',.55),(.35+.2*p)*w);
  for(let i=0;i<9;i++){const a=A.t*(i%2?.7:-.5)+i*TAU/9,R=.62+.10*Math.sin(A.t+i),y=.55+.42*Math.sin(A.t*.8+i*1.7)+(i%3)*.16,c=hot(['#b58cff','#7fd0ff','#ffe9a8'][i%3],1.4);quad(GLOW,i%3===2?'star':'glow',A.x+Math.cos(a)*R,y,A.z+Math.sin(a)*R,i%3===2?.09:.16,i%3===2?.09:.16,a,c,w);if(each(A,'t'+i,.06,dt)&&w>.5)bit('dot',A.x+Math.cos(a)*R,y,A.z+Math.sin(a)*R,{life:.7,w:.045,grow:-.7,c,add:true,a:.6})}
  if(at(A,'a',.35)){[262,392,523,659].forEach((f,i)=>tone(k,f,f,i*.16,1.6,.09,'sine'));burst(18,(i,a)=>bit('spark',A.x+Math.cos(a)*.5,.05,A.z+Math.sin(a)*.5,{vy:rnd(.5,1.4),life:1.2,w:rnd(.06,.14),vr:3,c:hot('#cdb4ff',1.5),add:true}))}
  if(each(A,'m',2.6,dt)&&w>.6){const n=(A.ev.n=(A.ev.n||0)+1);[[0,7,16],[-3,4,12],[-5,2,14],[-7,0,9]][n%4].forEach((s,i)=>tone(k,hz(60+s),hz(60+s),i*.10,2.6,.065,'sine'));tone(k,hz([79,76,74,72][n%4]),hz([79,76,74,72][n%4]),.9,1.6,.035,'triangle')}},
 rain(A,dt,k){const T=Math.floor(A.t*2.9),on=A.t>.55&&A.t<5.2;if(on)for(let i=0;i<4;i++)quad(NORM,'ticket',l.x,l.y+.055+i*.012,l.z,.20,.10,.10-i*.06,[1.1,1.1,1.1],1);
  if(on&&A.ev.i!==T){A.ev.i=T;const y=A.root.rotation.y+(A.out.ty||0),fx=Math.sin(y),fz=Math.cos(y);for(let i=0;i<few(5);i++)bit('ticket',l.x,l.y+.10,l.z,{vx:fx*rnd(.5,1.7)+rnd(-.7,.7),vz:fz*rnd(.5,1.7)+rnd(-.7,.7),vy:rnd(1.2,2.5),g:2.0,drag:1.5,life:rnd(2,3.2),w:rnd(.15,.21),asp:.54,rot:rnd(-1,1),vr:rnd(-3,3),flut:rnd(5,10),c:[1.12,1.12,1.12]});bit('spark',l.x,l.y+.1,l.z,{w:.2,life:.3,c:hot('#ffe9a8',1.5),add:true,vr:5});hiss(k,0,.07,.30,'bandpass',3600,1700,1.4);tone(k,880+T%4*110,880+T%4*110,0,.09,.05,'triangle')}
  /* and more from above */
  if(A.t>1.1&&A.t<5.4&&each(A,'r',.085,dt)){const a=rnd(0,TAU),R=rnd(.15,1.1);bit(Math.random()<.25?'star':'ticket',clamp(A.x+Math.cos(a)*R,-o.half-.1,o.half+.1),Math.min(o.ceil-.15,2.35),A.z+Math.sin(a)*R,{vy:-.35,g:.45,drag:.9,wob:.04,life:3,w:rnd(.12,.19),asp:.54,rot:rnd(-1,1),vr:rnd(-2,2),flut:rnd(3,8),c:[1.1,1.1,1.1]})}
  if(at(A,'e',5.25)){[659,784,988,1319].forEach((f,i)=>tone(k,f,f,i*.08,.5,.12,'triangle'));tone(k,1976,1976,.36,.7,.05,'square',5000);burst(26,(i,a)=>bit(i%2?'ticket':'spark',A.x,1.3,A.z,{vx:Math.cos(a)*rnd(.8,2),vy:rnd(.8,2.6),vz:Math.sin(a)*rnd(.8,2),g:2.2,drag:1.4,life:rnd(1.2,2.2),w:rnd(.10,.18),asp:i%2?.54:1,vr:rnd(-5,5),flut:i%2?8:0,c:i%2?[1.1,1.1,1.1]:hot('#ffe9a8',1.5),add:i%2===0}))}}
};
const HUES=['#ff3d9a','#3db8ff','#ffd23d','#a45cff','#3dffa0','#ff7a3d'];
function ringDust(A,n){burst(n,(i,a)=>bit('puff',A.x+Math.cos(a)*.15,.05,A.z+Math.sin(a)*.15,{vx:Math.cos(a)*1.3,vz:Math.sin(a)*1.3,vy:rnd(.05,.3),drag:3,life:rnd(.6,1),w:.15,grow:1.2,a:.45}))}
function effects(A,dt,beat){A.root.updateMatrixWorld(true);P(A,A.B.head,.12,h);P(A,A.B.arms[0].el,-.27,r);P(A,A.B.arms[1].el,-.27,l);g2.set(0,.20,.24);A.B.body.localToWorld(g2);FX[LIST[A.id].id](A,dt,hear(A),beat,o.hunt())}

/* ---- your own body, seen only while the camera is outside it ---- */
let body=null,mine=null;
try{const A=window.P12Avatar&&window.P12Wardrobe&&o.people.wears?window.P12Avatar.look(o.uid||'me',o.look):{h:1,skin:'#c68a62',hair:'#17110f',style:'short',top:'#2f7fd6',leg:'#26365c',shoe:'#e9e7e1',cloth:'hoodie',pose:'lap'},p=o.people.person(null,A,true);if(p.bones){body=p;p.root.visible=false;o.scene.add(p.root);mine=actor(p,A,{mine:true,key:String(o.uid||'')})}}catch(e){console.warn('Platform 12: emotes without your own body',e)}
const st={sit:0};let cur=0,seq=Math.floor(Math.random()*10),lastAt=-1e9,block=false,sat=false,shake=0,shakeT=0;
function ended(){cur=0;lastAt=performance.now()}
function stop(){if(!cur)return;ended();if(mine)finish(mine)}
function go(id){const e=LIST[id];if(!e||block||!mine||!o.can()||performance.now()-lastAt<350)return;const m=o.me();if(m.sit&&!e.sit)o.stand();cur=id;seq=(seq+1)%10;sat=o.me().sit;/* where the camera swings to: in front of you, a little to one side, wherever there is most room */
  if(orbit.k<.02){const yaw=o.me().sit?m.seat:m.yaw;let b=-9;const seen=o.me().sit;/* minus: the side of the arm that waves */for(const a of m.lift?[-1.3,1.3,-1.6,1.6]/* past the head of what they ride */:[-.38,.38,-.75,.75,-1.2,1.2,-1.9,1.9]){const s=clear(o.me().x,m.z,yaw+PI+a,seen)-Math.abs(a)-(a>0?.12:0);if(s>b){b=s;orbit.yaw=yaw+PI+a}}orbit.s=0;orbit.pitch=.16;orbit.d=.6;orbit.drift=1;st.sit=sat?1:0}orbit.side=false;begin(mine,id);react(id);
  if(!told){told=true;o.tell(o.touch?'Walk to stop. Drag to look around yourself.':'Walk to stop. Move the mouse to look around yourself.',5)}}
let told=false;
/* passengers close by answer, on your screen only: they have their own ride on everybody else's */
const crowd=new Map();
function react(id){if(!o.crowd||o.hunt())return;const m=o.me(),near=o.crowd().filter(p=>p.bones&&!p.st.sleep).map(p=>({p,d:Math.hypot(p.root.position.x-m.x,p.root.position.z-m.z)})).filter(e=>e.d<3.6).sort((a,b)=>a.d-b.d);const e=LIST[id].id;
  const say={wave:['wave',3],five:['five',1,1.95],party:['party',2],love:['love',1],laugh:['laugh',2],disco:['party',3],break:['party',2],flip:['party',3],mind:['laugh',1],power:['wave',1],rock:['party',2],robot:['laugh',1],float:['wave',1],rain:['party',3]}[e];if(!say)return;
  near.filter(q=>!say[2]||q.d<say[2]).slice(0,say[1]).forEach(({p},i)=>{let A=crowd.get(p);if(!A){A=actor(p,null,{npc:true,key:'~'+i});crowd.set(p,A)}if(A.id)return;A.due=(e==='five'?.5:e==='flip'?1.7:.55)+i*.28;A.next=ID[say[0]]})}

/* ---- the camera outside ---- */
const orbit={k:0,yaw:0,pitch:.16,d:1,drift:1,side:false};const pf=V(),want=V(),aim=V();
function room(x,z,a,sit){const far=cam.aspect<1?2.9:2.45;let d=.35;for(;d<far;d+=.12){const s=d+.12;if(!o.fits(x-Math.sin(a+PI)*s,z-Math.cos(a+PI)*s,sit))break}return d}
/* room, less if somebody else would stand in the picture */
const folks=new Set();
function clear(x,z,a,sit,skip){const d=room(x,z,a,sit),ux=Math.sin(a),uz=Math.cos(a);let k=d;const see=(px,pz)=>{const dx=px-x,dz=pz-z,al=dx*ux+dz*uz;if(al>.2&&al<d+.5&&Math.abs(dx*uz-dz*ux)<.5)k-=.8};folks.forEach(A=>{if(A!==skip)see(A.x,A.z)});if(o.crowd)o.crowd().forEach(p=>{if(!skip||skip.root!==p.root)see(p.root.position.x,p.root.position.z)});return k}
/* call it right after the train has placed its own camera */
function view(dt){ear.copy(cam.position);const m=o.me(),on=cur&&!o.hunt()&&body;if(cur&&(m.speed>.35||m.y>.02||m.sit!==sat||!o.can()))stop();
  orbit.k=clamp(orbit.k+(on?dt/(reduce?.12:.5):-dt/(reduce?.12:.32)),0,1);root.classList.toggle('em-on',orbit.k>0);const wide=cam.aspect<1?84:70;if(!orbit.k){if(orbit.lens){orbit.lens=false;cam.fov=wide;cam.updateProjectionMatrix()}if(body)body.root.visible=false;return}
  orbit.lens=true;cam.fov=lerp(wide,cam.aspect<1?62:mine.mate?60:52,ss(0,1,orbit.k));cam.updateProjectionMatrix();
  if(orbit.side&&mine.mate){/* a high five is seen from the side, as far as the carriage lets the camera go back */
    if(orbit.side===true){const M=mine.mate,a=Math.atan2(M.x-m.x,M.z-m.z),cx=(m.x+M.x)/2,cz=(m.z+M.z)/2;let b=-9;for(let i=0;i<16;i++){const q=a+i*PI/8,s=clear(cx,cz,q,false,M)+Math.abs(Math.sin(q-a))*1.1-Math.abs(turn(orbit.yaw,q))*.12;if(s>b&&Math.abs(Math.sin(q-a))>.35){b=s;orbit.side={yaw:q}}}}
    orbit.yaw+=turn(orbit.yaw,orbit.side.yaw)*Math.min(1,dt*7)}
  else if(orbit.drift&&!reduce){orbit.s+=dt;orbit.yaw+=Math.cos(orbit.s*.55)*dt*.13}
  const f=mine.mate?.5:0,x=m.x+(mine.mate?(mine.mate.x-m.x)*f:0),z=m.z+(mine.mate?(mine.mate.z-m.z)*f:0),low=m.sit?.98+(m.lift||0):LIST[cur||ID.wave].id==='sleep'&&mine.t>1.6?.62:LIST[cur||ID.wave].id==='float'?1.12:1.02;const d=room(x,z,orbit.yaw,m.sit)*Math.cos(orbit.pitch);orbit.d+=(d-orbit.d)*Math.min(1,dt*(d<orbit.d?14:4));orbit.h=orbit.h==null?low:orbit.h+(low-orbit.h)*Math.min(1,dt*4);
  aim.set(x,orbit.h,z);want.set(x+Math.sin(orbit.yaw)*orbit.d,clamp(orbit.h+Math.sin(orbit.pitch)*2.3,.22,o.ceil-.25),z+Math.cos(orbit.yaw)*orbit.d);const k=ss(0,1,orbit.k);
  /* turned as a head turns, so the picture never tips over on the way round */const e=cam.rotation,dx=aim.x-want.x,dz=aim.z-want.z;e.set(lerp(e.x,Math.atan2(aim.y-want.y,Math.hypot(dx,dz)),k),e.y+turn(e.y,Math.atan2(-dx,-dz))*k,e.z*(1-k));pf.copy(cam.position);cam.position.lerpVectors(pf,want,k);
  if(shake>0&&!reduce){shakeT+=dt*46;cam.position.x+=Math.sin(shakeT)*.022*shake;cam.position.y+=Math.sin(shakeT*1.31+1)*.020*shake;shake=Math.max(0,shake-dt*1.9)}else shake=0;
  /* the body appears once the camera has left the head */
  body.root.visible=Math.hypot(cam.position.x-m.x,cam.position.z-m.z)>.42}

/* ---- each frame, after everybody on board has been posed ---- */
function frame(dt,t){const now=o.now(),beat=(now/(6e4/BPM))%64;cam.updateMatrixWorld();cam.matrixWorld.extractBasis(cr,cu,cf);cf.negate();
  if(body&&(body.root.visible||mine.live)){const m=o.me();st.sit+=((m.sit?1:0)-st.sit)*Math.min(1,dt*9);const yaw=m.sit&&m.seat!=null?m.seat:m.yaw;body.root.position.set(m.x,0,m.z);body.root.rotation.y=yaw+PI;body.look.yaw=0;body.look.up=0;body.look.desk=o.desk&&!m.lift?1:0;if(m.sit){body.look.lift=m.lift||0;body.look.ride=m.lift?1:0}body.pose(dt,t,st.sit,0,0,null);mine.x=m.x;mine.z=m.z;mine.sit=!!m.sit;if(body.root.visible&&!m.sit)quad(NORM,'glow',m.x,.013,m.z,1,1,0,[0,0,0],.55,1)}
  crowd.forEach((A,p)=>{A.x=p.root.position.x;A.z=p.root.position.z;A.sit=p.sit>.5;if(A.due>0){A.due-=dt;if(A.due<=0&&/seat|stand/.test(p.state)&&p.root.visible){const id=A.next;begin(A,id)}}if(!A.id&&!A.live&&!(A.due>0))crowd.delete(p);else if(A.id===ID.five&&!A.mate&&cur!==ID.five)finish(A);else if(A.id&&!/seat|stand/.test(p.state))finish(A)});
  match();acts.forEach(A=>pose(A,dt,beat));if(mine&&!mine.live&&!cur)mine.id=0;acts.forEach(A=>{if(A.id&&A.root.visible!==false&&Math.hypot(A.x-cam.position.x,A.z-cam.position.z)<16)effects(A,dt,beat)});
  tunes(now);bits(dt);NORM.flush();GLOW.flush()}

/* ---- another rider: call set() with every position that comes in, place() when they have been posed ---- */
function rider(b,key,p){const A=b.bones?actor({bones:b.bones,root:b.root,H:b.H||1},{tall:b.tall},{key:String(key)}):null;let first=true;if(A)folks.add(A);
  return{set(p){const e=read(p);if(!A){return}if(!e){if(A.id)finish(A)}else if(e.id!==A.id&&(e.id*10+e.n)!==A.n||(e.id*10+e.n)!==A.n)begin(A,e.id,first);A.n=e?e.id*10+e.n:-1;first=false},place(x,z,sit){if(A){A.x=x;A.z=z;A.sit=!!sit}},get id(){return A&&A.id||0},gone(){if(A){A.id=0;acts.delete(A);folks.delete(A);acts.forEach(M=>{if(M.mate===A)M.mate=null})}}}}

/* ================= THE WHEEL ================= */
/* W: the numbers in LIST that are on this rider's wheel */
const W=LIST.map((e,i)=>i).filter(i=>i&&mineToo(LIST[i])),N=W.length,$=(t,c,html)=>{const e=document.createElement(t);if(c)e.className=c;if(html!=null)e.innerHTML=html;return e};
const w=$('div','em-w'),disc=$('div','em-d'),btn=$('button',o.btn||'em-b','Emotes'+(o.touch?'':'<kbd>Q</kbd>'));btn.type='button';if(!o.touch)btn.classList.add('em-b');w.setAttribute('role','dialog');w.setAttribute('aria-label','Emotes');
const pt=(a,q)=>`${(50+Math.sin(a)*q).toFixed(2)} ${(50-Math.cos(a)*q).toFixed(2)}`,wedge=i=>{const a=(i-.5)*TAU/N+.014,b=(i+.5)*TAU/N-.014;return`M${pt(a,21)}L${pt(a,50)}A50 50 0 0 1 ${pt(b,50)}L${pt(b,21)}A21 21 0 0 0 ${pt(a,21)}Z`};
disc.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="20.3"/>'+W.map((n,i)=>`<path d="${wedge(i)}" style="--c:${LIST[n].c}"/>`).join('')+'</svg>';
const items=W.map((n,i)=>{const e=LIST[n],b=$('button','em-i','<i></i>'),a=i*TAU/N;b.type='button';b.setAttribute('aria-label',e.n);b.style.left=50+Math.sin(a)*36.5+'%';b.style.top=50-Math.cos(a)*36.5+'%';if(e.shop){b.firstChild.style.background=`url(emotes2.webp?v=1) ${(n-13)*100/3}% 0/400% 100%`}else b.firstChild.style.backgroundPosition=`${(n-1)%4*100/3}% ${Math.floor((n-1)/4)*50}%`;if(N>12)b.style.width=b.style.height='16%',b.style.margin='-8%';b.onclick=()=>pick(i);b.onfocus=()=>sel(i);disc.appendChild(b);return b});
const mid=$('div','em-c','<b></b><span></span>'),foot=$('div','em-s'),bMute=$('button','em-b'),bX=$('button','em-b','Close');bMute.type=bX.type='button';mid.setAttribute('aria-live','polite');disc.appendChild(mid);foot.append(bMute,bX);w.append(disc,foot);root.appendChild(w);
const paths=[...disc.querySelectorAll('path')];let isOpen=false,on=-1,vx=0,vy=0,qAt=0;
function sel(i){if(i===on)return;if(on>=0){paths[on].classList.remove('on');items[on].classList.remove('on')}on=i;const e=LIST[W[i]];if(i>=0){paths[i].classList.add('on');paths[i].parentNode.appendChild(paths[i]);items[i].classList.add('on');o.play(520+i*18,0,.05,.018,'triangle')}
  mid.firstChild.textContent=e?e.n:'Emotes';mid.lastChild.textContent=e?(e.tip||(e.sit?'':'You stand up for this one')):o.touch?'Tap one':o.locked()?'Move the mouse and click':'Pick one'}
function muteText(){bMute.textContent=muted?'Turn emote sounds on':'Turn emote sounds off'}
function open(){if(isOpen||block||!o.can()||!mine)return;isOpen=true;vx=vy=0;on=-2;paths.forEach(p=>p.classList.remove('on'));items.forEach(p=>p.classList.remove('on'));on=-1;sel(-2);on=-1;muteText();w.classList.add('on');root.classList.add('em-open')}
function close(){if(!isOpen)return;isOpen=false;w.classList.remove('on');root.classList.remove('em-open');if(w.contains(document.activeElement))root.focus({preventScroll:true})}
function pick(i){close();if(i>=0)go(W[i])}
btn.onclick=()=>{btn.blur();isOpen?close():open()};bX.onclick=close;bMute.onclick=()=>{muted=!muted;try{localStorage.setItem('p12emote:mute',muted?'1':'')}catch(e){}muteText()};
const which=(x,y)=>((Math.round(Math.atan2(x,-y)/TAU*N)%N)+N)%N;
/* first in line for the mouse while the wheel is open */
const move=e=>{if(!isOpen)return;if(o.locked()){e.stopImmediatePropagation();vx+=clamp(e.movementX,-80,80);vy+=clamp(e.movementY,-80,80);const d=Math.hypot(vx,vy);if(d>110){vx*=110/d;vy*=110/d}if(d>26)sel(which(vx,vy));return}
  if(e.pointerType==='touch')return;const q=disc.getBoundingClientRect(),x=e.clientX-q.left-q.width/2,y=e.clientY-q.top-q.height/2,d=Math.hypot(x,y)/q.width;if(d>.2&&d<.53)sel(which(x,y))},
 down=e=>{if(!isOpen)return;if(o.locked()){e.stopImmediatePropagation();e.preventDefault();pick(on);return}if(!w.contains(e.target))return;e.stopPropagation();const q=disc.getBoundingClientRect(),x=e.clientX-q.left-q.width/2,y=e.clientY-q.top-q.height/2,d=Math.hypot(x,y)/q.width;if(foot.contains(e.target))return;if(d>.21&&d<.5){e.preventDefault();pick(which(x,y))}else if(d>=.5)close()};
addEventListener('pointermove',move,true);addEventListener('pointerdown',down,true);
/* the train passes keys on. free: Q may open the wheel now. true: the key was for this */
function key(e,free){if(e.ctrlKey||e.metaKey||e.altKey)return false;const c=e.code;
  if(isOpen){const n=/^(Digit|Numpad)(\d)$/.exec(c);if(c==='Escape'){e.preventDefault();close();return true}if(c==='KeyQ'){if(!e.repeat)close();return true}
    if(n){const i=(+n[2]+9)%10;if(!e.repeat)pick(i);return true}if(/^Arrow(Left|Up)$/.test(c)||/^Arrow(Right|Down)$/.test(c)){e.preventDefault();const i=on<0?0:(on+(/Left|Up/.test(c)?N-1:1))%N;sel(i);return true}
    if(c==='Enter'||c==='Space'){if(foot.contains(document.activeElement))return true;e.preventDefault();if(on>=0)pick(on);return true}
    if(e.key==='Tab'){e.preventDefault();const f=[...items,bMute,bX],i=f.indexOf(document.activeElement);f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();return true}return false}
  if(c==='KeyQ'&&free&&!e.repeat){e.preventDefault();qAt=performance.now();open();return isOpen}return false}
/* holding Q, pointing and letting go works too */
function keyup(e){if(e.code==='KeyQ'&&isOpen&&performance.now()-qAt>280&&on>=0)pick(on)}
if(mine){o.bar.insertBefore(btn,o.bar.firstChild)}

return{view,frame,rider,key,keyup,go,stop,
  /* true: the mouse turns the camera round you instead of your head */
  look(dx,dy){if(isOpen&&o.locked())return true;if(!cur||o.hunt()||!body)return false;orbit.drift=0;orbit.side=false;orbit.yaw-=dx;orbit.pitch=clamp(orbit.pitch+dy,-.25,1.1);return true},
  /* three more decimals for the heading that is sent */
  get code(){return cur?String(cur).padStart(2,'0')+seq:''},
  get busy(){return orbit.k>0||isOpen},get current(){return cur?{id:LIST[cur].id,loud:!!LIST[cur].loud,t:mine.t}:null},get block(){return block},set block(v){block=!!v;if(v){stop();close()}},
  show(v){btn.hidden=!v||!mine;if(!v)close()},
  end(){close();removeEventListener('pointermove',move,true);removeEventListener('pointerdown',down,true);if(out){const q=out;out=null;ctxA=null;q.gain.value=0;setTimeout(()=>q.disconnect(),200)}},
  /* for tests */test:{acts,scene:o.scene,cam,BITS,orbit,mine,body,NORM,GLOW,open,pick,get isOpen(){return isOpen}}}}
window.P12Emotes={v:BUILD,LIST,read,attach};
})();
