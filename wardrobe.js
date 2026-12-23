/* Platform 12: the 3D side of avatar.js. P12Wardrobe(v, c, n) turns somebody's choices into what person() in passengers.js needs:
   paint() draws on the shirt, wear() adds hair, hats, glasses and the rest just before the limbs are fused, so nearly everything here
   ends up inside meshes that were there anyway. c(field) is a chosen colour, n(field) the name of a choice.
   Sizes are in the avatar's own space. In the head: skull centre y .105, half sizes .098 .122 .108, eyes at y .115, mouth at y .05, +z is forward.
   Keep parts light: up to 16 riders are on a train, so few segments, and no new materials with a texture. */
(function(){
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const INK='#17110f',WHITE='#fbfaf6',GOLD='#e2b13c';
/* hats that sit on the hair and press it down, and the two that hide it */
const OPEN=['None','Headband','Bow','Flower crown','Cat ears','Bunny ears','Halo','Alien antennae','Crown'],HIDE=['Hijab','Turban'];
const TALL={'Party hat':.17,'Wizard hat':.22,'Top hat':.15,'Chef hat':.14,'Bunny ears':.15,'Mushroom hat':.08,Halo:.08,'Alien antennae':.12,'Cowboy hat':.07,'Propeller cap':.05,'Bobble hat':.06,Crown:.05,'Cat ears':.04,'Frog hat':.05};
const SHORT=['T-shirt','Star T-shirt','Heart T-shirt','Football shirt','Polo shirt','Tie-dye','Platform 12 T-shirt','Puffer vest','Dungarees','Dress'];
const BUILT={Hoodie:'hoodie',Jumper:'plain','Striped jumper':'stripes',Shirt:'shirt','Knitted jumper':'sweater',Cardigan:'cardigan'};
const HAIR0={Short:'short',Bob:'bob',Bun:'bun',Ponytail:'pony',Bunches:'pigtails','Side braid':'braid'};
const star=(x,cx,cy,r)=>{x.beginPath();for(let i=0;i<10;i++){const a=i*PI/5-PI/2,q=i%2?r*.45:r;x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}x.closePath();x.fill()};
const heart=(x,cx,cy,r)=>{x.beginPath();x.moveTo(cx,cy+r);x.bezierCurveTo(cx-r*2,cy-r*.3,cx-r*.9,cy-r*1.4,cx,cy-r*.4);x.bezierCurveTo(cx+r*.9,cy-r*1.4,cx+r*2,cy-r*.3,cx,cy+r);x.fill()};

/* ---- drawings on tops: the canvas goes round the body, 256 is the middle of the chest, 0 the collar, 256 the waist ---- */
const PAINT={
 'T-shirt':(x,t)=>{x.fillStyle=t;x.fillRect(0,0,512,12)},
 'Star T-shirt':(x,t)=>{x.fillStyle=t;star(x,256,118,42)},
 'Heart T-shirt':(x,t)=>{x.fillStyle=t;heart(x,256,118,32)},
 'Football shirt':(x,t)=>{x.fillStyle=t;for(let i=0;i<512;i+=64)x.fillRect(i+16,0,30,256);x.fillStyle=WHITE;x.fillRect(222,78,68,76);x.fillStyle=INK;x.font='800 66px "IBM Plex Sans",sans-serif';x.textAlign='center';x.fillText('12',256,139)},
 'Checked shirt':(x,t,poly,dots)=>{x.fillStyle=t;x.globalAlpha=.55;for(let i=0;i<512;i+=48)x.fillRect(i,0,22,256);for(let j=0;j<256;j+=48)x.fillRect(0,j,512,22);x.globalAlpha=1;x.fillStyle='rgba(0,0,0,.25)';x.fillRect(255,10,3,246);dots(WHITE,[60,110,160,210]);poly(t,[[-46,0],[0,32],[-30,54]]);poly(t,[[46,0],[0,32],[30,54]])},
 'Varsity jacket':(x,t,poly,dots)=>{x.fillStyle='#f1efe8';x.fillRect(240,0,32,256);x.fillStyle='rgba(0,0,0,.3)';x.fillRect(238,0,3,256);x.fillRect(271,0,3,256);dots(t,[70,120,170,220],24);x.fillStyle=t;x.fillRect(0,226,512,30);x.fillStyle='rgba(255,255,255,.75)';x.fillRect(0,234,512,5);x.fillRect(0,245,512,5);x.fillStyle=t;x.font='800 56px "IBM Plex Sans",sans-serif';x.textAlign='center';x.fillText('P',318,116)},
 Dungarees:(x,t,poly,dots)=>{x.fillStyle=t;x.fillRect(0,170,512,86);x.fillRect(198,92,116,90);x.fillRect(200,0,20,100);x.fillRect(292,0,20,100);x.fillRect(70,0,22,180);x.fillRect(420,0,22,180);x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=2;x.setLineDash([6,5]);x.strokeRect(204,98,104,76);x.strokeRect(230,116,52,40);x.setLineDash([]);dots(GOLD,[102],-46);dots(GOLD,[102],46)},
 'Blazer and tie':(x,t,poly,dots)=>{poly('#f6f7f8',[[-42,0],[42,0],[0,160]]);poly(t,[[-9,20],[9,20],[12,120],[0,142],[-12,120]]);poly('rgba(255,255,255,.22)',[[-44,0],[-72,58],[-54,68],[0,170],[-6,146]]);poly('rgba(255,255,255,.22)',[[44,0],[72,58],[54,68],[0,170],[6,146]]);dots(GOLD,[192,224],7);x.fillStyle=GOLD;x.beginPath();x.arc(322,92,13,0,7);x.fill();x.fillStyle=t;x.beginPath();x.arc(322,92,8,0,7);x.fill()},
 Kurta:(x,t,poly,dots)=>{x.fillStyle=t;x.fillRect(243,0,26,150);x.fillRect(0,0,512,14);x.fillRect(0,240,512,16);dots(GOLD,[34,68,102,134]);for(let i=0;i<9;i++){x.beginPath();x.arc(236,18+i*16,3,0,7);x.arc(276,18+i*16,3,0,7);x.fillStyle=t;x.fill()}},
 'Polo shirt':(x,t,poly,dots)=>{poly(t,[[-46,0],[0,30],[-30,50]]);poly(t,[[46,0],[0,30],[30,50]]);x.fillStyle='rgba(0,0,0,.2)';x.fillRect(248,24,16,62);dots(WHITE,[46,72]);x.fillStyle=t;x.fillRect(0,240,512,16)},
 'Tie-dye':(x,t)=>{const l=[t,'#f7c51e','#ff4f9e','#2fb7d6','#8a5bd6'];for(let r=230;r>8;r-=13){x.fillStyle=l[Math.floor(r/13)%5];x.globalAlpha=.62;[256,0,512].forEach(cx=>{x.beginPath();for(let a=0;a<=40;a++){const q=a/40*PI*2,k=r*(1+.10*Math.sin(q*7+r*.05));x.lineTo(cx+Math.cos(q)*k,120+Math.sin(q)*k)}x.fill()})}x.globalAlpha=1},
 'Two colours':(x,t)=>{x.fillStyle=t;x.fillRect(0,128,512,128);x.fillStyle=WHITE;x.fillRect(0,122,512,10)},
 'Polka dots':(x,t)=>{x.fillStyle=t;for(let j=0;j<8;j++)for(let i=0;i<16;i++){x.beginPath();x.arc(i*32+(j%2?16:0),j*32+18,7.5,0,7);x.fill()}},
 'Puffer vest':(x,t)=>{for(let y=8;y<256;y+=40){const g=x.createLinearGradient(0,y,0,y+40);g.addColorStop(0,'rgba(255,255,255,.26)');g.addColorStop(.6,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.42)');x.fillStyle=g;x.fillRect(0,y,512,40)}x.fillStyle=t;x.fillRect(252,0,8,256)},
 'Lightning hoodie':(x,t,poly)=>{poly(t,[[14,52],[-34,136],[-4,136],[-16,206],[36,112],[6,112]]);x.strokeStyle='#f1f0ec';x.lineWidth=5;[-16,16].forEach(a=>{x.beginPath();x.moveTo(256+a,8);x.lineTo(256+a*1.1,46);x.stroke()})},
 'Platform 12 T-shirt':(x,t)=>{x.fillStyle='#ffb627';x.beginPath();x.arc(256,112,44,0,7);x.fill();x.fillStyle='#0b0d10';x.font='800 50px "IBM Plex Sans",sans-serif';x.textAlign='center';x.fillText('12',256,130);x.fillStyle=t;x.fillRect(170,172,172,8);x.fillRect(196,186,120,5)},
 Dress:(x,t)=>{x.fillStyle=t;x.fillRect(0,214,512,22);x.beginPath();x.arc(256,0,40,0,PI);x.fill()},
 'Sailor top':(x,t,poly)=>{poly(t,[[-78,0],[78,0],[48,66],[0,104],[-48,66]]);poly('#f6f7f8',[[-26,0],[26,0],[0,64]]);x.strokeStyle=WHITE;x.lineWidth=4;x.beginPath();x.moveTo(186,6);x.lineTo(214,60);x.lineTo(256,92);x.lineTo(298,60);x.lineTo(326,6);x.stroke();x.fillStyle=t;x.fillRect(0,60,150,8);x.fillRect(362,60,150,8);poly('#d8384a',[[0,92],[-30,112],[-26,142],[0,112],[26,142],[30,112]]);x.fillStyle=t;x.fillRect(0,232,512,10)}
};

/* tops that use the second colour */
const TWO=Object.keys(PAINT);
window.P12Wardrobe=function(v,c,n){
const hat=n('hat'),top=n('top'),legs=n('legs'),hs=n('hair'),t2=c('topC2'),wrap=HIDE.includes(hat),pressed=!wrap&&!OPEN.includes(hat),spec=n('specs');
const out={style:wrap?'none':HAIR0[hs]||'none',cloth:BUILT[top]||(top==='Raincoat'?'raincoat':top==='Space suit'?'space':'plain'),short:SHORT.includes(top),tall:TALL[hat]||(hs==='Mohawk'&&!pressed&&!wrap?.05:hs==='Afro'&&!pressed&&!wrap?.04:0),
  paint:PAINT[top]&&((x,poly,dots)=>PAINT[top](x,t2,poly,dots)),beard:/^(Beard|Full beard|Long beard)$/.test(n('beard'))?1:0,
  lid:n('eyes')==='Relaxed'||n('detail')==='Sleepy eyes'?-.12:n('eyes')==='Wide awake'?-1.15:null};
if(pressed&&out.style==='bun')out.style='short';
if(top==='Varsity jacket')out.sleeve=t2;if(top==='Two colours')out.sleeve=t2;if(top==='Puffer vest'||top==='Dungarees')out.short=true;
if(top==='Puffer vest')out.sleeve='#e9e7e1';
if(/^Shorts/.test(legs)||(legs==='Skirt'))out.shin=legs==='Shorts and socks'?'#f1f0ec':c('skin');
out.wear=p=>dress(p);
return out;

function dress({T,add:put,cap,rbox,M,K,o,W,root,head,body,hips,legs:lg,arms,eyes,smile,mo,browG,TH,SH}){
  const mats={},m=(h,k)=>mats[h+(k||0)]||(mats[h+(k||0)]=K(M(h,.7),k||0)),hr=c('hairC'),HM=m(hr,2);
  /* place, scale and turn in one go */
  const add=(g,geo,mt,x,y,z,r,s)=>{const e=put(g,geo,mt,x,y,z);if(r)e.rotation.set(r[0]||0,r[1]||0,r[2]||0);if(s)typeof s==='number'?e.scale.setScalar(s):e.scale.set(...s);return e};
  const S=(r,a,b)=>new T.SphereGeometry(r,a||14,b||10),Y=(a,b,h,k,op)=>new T.CylinderGeometry(a,b,h,k||20,1,!!op),TO=(r,q,k,a)=>new T.TorusGeometry(r,q,7,k||20,a||PI*2),both=f=>{f(-1);f(1)};
  const cone=(r,h,k)=>new T.ConeGeometry(r,h,k||14),lathe=(pts,k)=>new T.LatheGeometry((pts[0][1]>pts[pts.length-1][1]?pts.slice().reverse():pts).map(([r,y])=>new T.Vector2(r,y)),k||24),flat=(pts,d,bev)=>{const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:!!bev,bevelSize:bev||0,bevelThickness:bev||0,bevelSegments:1,curveSegments:6});g.translate(0,0,-d/2);return g};
  const starP=(r,k)=>Array.from({length:10},(_,i)=>{const a=i*PI/5+PI/2,q=i%2?r*(k||.48):r;return[Math.cos(a)*q,Math.sin(a)*q]}),heartP=r=>Array.from({length:22},(_,i)=>{const a=i/22*PI*2;return[r*.062*16*Math.pow(Math.sin(a),3),r*.062*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))]});
  /* the point on the face in front of (x, y), and a small flat thing stuck on there. The skull is bent the same way as in person() */
  const skin=(x,y)=>{const q=(y-.105)/.122,k=q<0?q*q:0,a=x/(.098*(1-.2*k)),d=Math.sqrt(Math.max(.02,1-q*q-a*a));return(d*(1-.1*k)+.05*k)*.108};
  const stick=(geo,mt,x,y,s,up)=>{const z=skin(x,y),e=.004,nx=-(skin(x+e,y)-skin(x-e,y))/(2*e),ny=-(skin(x,y+e)-skin(x,y-e))/(2*e);const q=put(head,geo,mt,x,y,z+(up||.0004));q.lookAt===undefined||0;q.rotation.order='YXZ';q.rotation.y=Math.atan(nx);q.rotation.x=-Math.atan(ny/Math.hypot(1,nx));if(s)q.scale.set(...s);return q};
  const group=(g,on)=>{const q=new T.Group();q.userData[on]=1;g.add(q);return q};

  /* ================= HAIR ================= */
  /* a skull a little larger than the head, with the face pushed back inside it: the same way passengers.js makes a hairline.
     part(ax) is the hairline at the forehead, nape(z) how far down it goes, vol(x,y,z) how thick it is */
  const PRESS=.150;
  function shell({part,side,low,vol,seg,band}){const g=new T.SphereGeometry(1,seg||44,Math.round((seg||44)*.72)),q=g.attributes.position;
    for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),ax=Math.abs(x),nape=lerp(side,low==null?-.62:low,clamp((.15-z)/.5,0,1)),a=Math.max(Math.min(y-part(ax,x),1),Math.min(y-nape,(.12-z)+(ax>.8?.12:0)));
      let k=lerp(.88,typeof vol==='function'?vol(x,y,z):vol,smooth(a/(band||.16)+.42));if(pressed&&y>.2)k=Math.min(k,1.075);q.setXYZ(i,x*.098*k,y*.122*k+.105,z*.108*k)}g.computeVertexNormals();put(head,g,HM)}
  const std=ax=>.56-.5*Math.pow(ax,2.2),high=ax=>.60-.16*ax*ax;
  const lock=(x,y,z,r,l,rx,rz,sc)=>add(head,new T.CapsuleGeometry(r,l,3,10),HM,x,y,z,[rx||0,0,rz||0],sc);
  /* a fall of hair down the back, as wide as the shoulders at most */
  const fall=(len,w,wave)=>{const g=new T.CylinderGeometry(1,1,1,22,8,true,PI*.42,PI*1.16),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=.5-q.getY(i),z=q.getZ(i),k=1+(wave?Math.sin(y*17+x*2)*.07*y:0)-.10*y*y;const d=Math.pow(Math.abs(z),.55);q.setXYZ(i,x*w*k,.13-y*len,-d*(.110+.035*y)*k-.006-.012*y)}g.computeVertexNormals();const inner=g.clone(),a=inner.attributes.position,ix=inner.index.array;for(let i=0;i<a.count;i++){const y=(.13-a.getY(i))/len;a.setXYZ(i,a.getX(i)*lerp(.80,.97,y),a.getY(i),a.getZ(i)*lerp(.80,.97,y))};for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}inner.computeVertexNormals();put(head,g,HM);put(head,inner,HM);};
  if(!wrap)({
   'Buzz cut'(){shell({part:high,side:-.02,vol:1.022,band:.1})},
   'Side part'(){shell({part:(a,x)=>.60-.34*clamp(x+.35,0,1)*1.1-.10*a*a,side:-.05,vol:(x,y)=>1.09+.07*clamp(y*2,0,1)*smooth((x+.55)*1.6)});if(!pressed)add(head,S(.052,16,10),HM,.022,.196,.058,[.35,.3,-.28],[1.5,.5,.85])},
   Curls(){shell({part:high,side:-.12,vol:1.08});[[0,.235,.02],[.05,.225,.03],[-.05,.225,.03],[.085,.19,0],[-.085,.19,0],[.03,.225,-.04],[-.03,.225,-.04],[.04,.200,.078],[-.04,.200,.078],[0,.210,.085],[.08,.17,.05],[-.08,.17,.05],[.075,.17,-.06],[-.075,.17,-.06],[0,.19,-.09],[.05,.13,-.105],[-.05,.13,-.105],[.1,.12,-.03],[-.1,.12,-.03],[0,.10,-.115]].forEach(([x,y,z],i)=>{if(!(pressed&&y>PRESS))add(head,S(.034,9,7),HM,x,y,z,0,i%2?1:.9)})},
   Afro(){shell({part:ax=>.62-.12*ax*ax,side:.04,low:-.16,seg:44,band:.10,vol:(x,y,z)=>1.52+.012*(Math.sin(x*23+z*9)+Math.sin(y*19+x*11)+Math.sin(z*21+2))-(z>.4&&y<.7?.13*z:0)});if(pressed)both(s=>add(head,S(.062,12,9),HM,s*.105,.10,-.03,0,[.8,1.05,1.1]))},
   Long(){shell({part:std,side:-.75,vol:1.11});fall(.40,.099);both(s=>lock(s*.100,.045,.030,.020,.15,.06,s*.03,[.75,1,1.3]))},
   'Long waves'(){shell({part:(a,x)=>.56-.28*clamp(x+.3,0,1)-.3*Math.pow(a,2.2),side:-.75,vol:1.14});fall(.42,.104,1);both(s=>{for(let i=0;i<4;i++)add(head,S(.029,10,8),HM,s*(.106+.008*(i%2)),.075-i*.045,.034+.006*(i%2),0,[.8,1.15,1.1])})},
   'Long curls'(){shell({part:std,side:-.6,vol:1.14});for(let r=0;r<6;r++)for(let i=0;i<8;i++){const a=PI*(.02+i/7*.96),k=.112+.026*Math.min(1,r/3)+.007*((i+r)%2);add(head,S(.036,8,6),HM,Math.cos(a)*k,.12-r*.052-(i%2)*.018,-Math.sin(a)*k*.92+.018,0,1)}if(!pressed)[-.05,0,.05].forEach((x,i)=>add(head,S(.034,9,7),HM,x,.222-(i%2?0:.01),.045))},
   Spikes(){shell({part:high,side:-.02,vol:1.07});if(pressed)return;[[0,.225,.045,.55,0],[.045,.215,.04,.5,-.4],[-.045,.215,.04,.5,.4],[0,.235,-.005,.05,0],[.05,.225,-.01,0,-.5],[-.05,.225,-.01,0,.5],[0,.215,-.055,-.5,0],[.05,.20,-.055,-.5,-.5],[-.05,.20,-.055,-.5,.5],[.085,.185,.02,.2,-.95],[-.085,.185,.02,.2,.95],[0,.165,-.095,-1.1,0],[.05,.155,-.09,-1.1,-.5],[-.05,.155,-.09,-1.1,.5]].forEach(([x,y,z,rx,rz])=>add(head,cone(.030,.085,8),HM,x,y,z,[rx,0,rz]))},
   Mohawk(){shell({part:high,side:-.02,vol:1.018,band:.1});if(pressed)return;for(let i=0;i<9;i++){const a=-.62+i*.29,y=Math.cos(a),z=-Math.sin(a);add(head,cone(.026,.10,7),HM,0,.105+y*.145,z*.128,[-a,0,0],[.75,1,1.35])}},
   'Space buns'(){shell({part:std,side:.02,vol:1.075});both(s=>{pressed?add(head,S(.034,14,10),HM,s*.100,.105,-.055):(add(head,S(.043,16,12),HM,s*.080,.222,-.02),add(head,TO(.024,.008,14),m(c('hatC')),s*.066,.198,-.016,[PI/2-.1,s*.62,0]))})},
   'High ponytail'(){shell({part:std,side:.05,vol:1.07});if(pressed){lock(0,.05,-.142,.030,.14,.18);return}add(head,TO(.025,.011,14),m('#f1f0ec'),0,.215,-.078,[.75,0,0]);add(head,S(.044,14,10),HM,0,.232,-.108,0,[.95,.95,1.1]);lock(0,.135,-.160,.036,.13,.10);add(head,cone(.034,.09,10),HM,0,.032,-.170,[PI+.10,0,0])},
   'Two braids'(){shell({part:std,side:.02,vol:1.085});both(s=>{for(let i=0;i<8;i++)add(head,S(.0265-.0011*i,9,7),HM,s*(.100+.006*Math.min(i,3)),.055-i*.036,-.012+.007*Math.min(i,5),0,[1,.92,.9]);add(head,TO(.014,.007,10),m(c('hatC')),s*.118,-.225,.022,[PI/2,0,0]);add(head,cone(.016,.035,8),HM,s*.118,-.248,.022,[PI,0,0])})},
   'Bob with fringe'(){shell({part:ax=>.30-.06*ax,side:-.75,vol:(x,y)=>1.17+(y<0?.03:0)})},
   Quiff(){shell({part:high,side:-.02,vol:(x,y)=>y>.35?1.09:1.03});if(pressed)return;[[-.045,.215,.05,.92],[0,.226,.056,1.05],[.045,.217,.05,.95]].forEach(([x,y,z,k])=>add(head,S(.043,14,10),HM,x,y,z,[-.55,0,x*-3],[k,.85*k,1.25*k]));add(head,S(.055,14,10),HM,0,.212,-.005,0,[1.35,.55,1.2])},
   Locs(){shell({part:high,side:-.2,vol:1.085});for(let i=0;i<15;i++){const a=-.18+i/14*(PI+.36),x=Math.cos(a),z=-Math.sin(a);lock(x*.112,.015-(i%2)*.018,z*.112+.006,.0125,.20,z*-.12,x*.10)}if(!pressed)for(let i=0;i<7;i++){const a=i/7*PI*2;add(head,new T.CapsuleGeometry(.0125,.07,3,7),HM,Math.cos(a)*.050,.218,Math.sin(a)*.050-.005,[Math.sin(a)*1.1,0,-Math.cos(a)*1.1])}},
   Messy(){shell({part:(a,x)=>.50-.12*Math.sin(x*9+1)-.08*a,side:-.12,vol:(x,y,z)=>1.13+.035*Math.sin(x*11+z*7)+.03*Math.sin(y*13+x*5)});if(pressed)return;[[.03,.238,.01,.3,-.5],[-.04,.236,-.01,-.2,.6],[0,.232,-.05,-.7,.1],[.07,.205,-.03,-.3,-1],[-.075,.205,.01,.2,1],[.01,.235,.045,.7,.2]].forEach(([x,y,z,rx,rz])=>add(head,cone(.024,.055,7),HM,x,y,z,[rx,0,rz]))},
   Mullet(){shell({part:high,side:.0,low:-.8,vol:(x,y,z)=>1.09+(z<-.2?.05:0)});fall(.24,.094)},
   Curtains(){shell({part:ax=>.66-.62*Math.pow(ax,.75),side:-.35,vol:(x,y)=>1.13-.045*(1-smooth(Math.abs(x)*7))*clamp(y*2,0,1)})}
  }[hs]||(()=>{}))();
  if(hs==='No hair'&&!wrap)add(head,S(.02,8,6),m('#ffffff'),.03,.205,.055,[-.6,.4,0],[.0,.0,.0]);

  /* ================= FACE ================= */
  const ey=n('eyes'),arc=e=>{e.g.visible=false;const s=Math.sign(e.g.position.x);const q=put(head,new T.TorusGeometry(.0165,.0031,6,14,PI*.86),m(INK),s*.037,.109,skin(.037,.112)+.0015);q.rotation.set(-.05,s*.36,PI*.07)};
  if(ey==='Happy')eyes.forEach(arc);if(ey==='Wink')arc(eyes[1]);
  if(o.lid>-.5)eyes.forEach(e=>e.lid.scale.set(1.05,.9,.74));
  if(ey==='Wide awake')eyes.forEach(e=>{e.g.scale.set(1.16,1,1.05);e.p.scale.setScalar(1.12)});
  if(ey==='Lashes')both(s=>[0,1,2].forEach(i=>add(head,Y(.0009,.0017,.013,5),m(INK),s*(.047+i*.0045),.1285-i*.004,.0985-i*.004,[.75,0,-s*(.5+i*.32)])));
  if(n('detail')==='Sleepy eyes')both(s=>{const g=new T.TorusGeometry(.0165,.0016,5,12,PI*.7),q=stick(g,m('#5a4048'),s*.037,.0985,[1,.6,1]);q.rotation.z=PI*1.15});
  const br=n('brows');browG.children.forEach((b,i)=>{const s=i?1:-1;if(br==='Thick')b.scale.set(1.9,1.12,1.3);if(br==='Thin')b.scale.set(.6,1.05,.8);if(br==='Raised')b.position.y+=.011;if(br==='Determined'){b.rotation.z=PI/2+s*.30;b.position.y-=.003}if(br==='Worried'){b.rotation.z=PI/2-s*.42;b.position.y+=.002}if(br==='Straight')b.rotation.z=PI/2});
  /* the smile is its own mesh, because it makes way when somebody talks: other mouths replace its shape */
  const lips=(g,x,y,z,r)=>{smile.geometry.dispose();smile.geometry=g;smile.position.set(x||0,y,z);smile.rotation.set(...(r||[0,0,0]))},line=(pts,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x,y,skin(x,y)+.0008))),16,r||.0025,6);
  const inside=(geo,col,x,y,z,s)=>{const e=new T.Mesh(geo,m(col));e.position.set(x,y,z);if(s)e.scale.set(...s);smile.add(e)};
  ({'Big grin'(){const g=new T.SphereGeometry(.0235,18,10,0,PI*2,PI/2,PI/2);g.scale(1,.95,.30);lips(g,0,.060,skin(0,.052)-.001);inside(rbox(.038,.0065,.0045,.0016),'#ffffff',0,-.0032,.0050)},
    'Little smile'(){lips(new T.TorusGeometry(.0125,.0024,6,12,PI*.7),0,.060,skin(0,.05)+.0008,[.1,0,-PI/2-PI*.35])},
    Straight(){lips(line([[-.016,.050],[0,.0495],[.016,.050]]),0,0,0)},Smirk(){lips(line([[-.014,.047],[.002,.046],[.014,.0495],[.021,.056]]),0,0,0)},
    Cat(){lips(line([[-.022,.054],[-.016,.0475],[-.007,.0475],[0,.055],[.007,.0475],[.016,.0475],[.022,.054]]),0,0,0)},
    'Tongue out'(){const t=new T.TorusGeometry(.022,.0026,8,18,PI*.72);t.rotateZ(-PI/2-PI*.36);lips(t,0,.064,.1025,[.12,0,0]);const g=S(.0088,12,8);g.scale(1,1.25,.45);inside(g,'#e8607c',.004,-.027,.0016)},
    Surprised(){const g=S(.0085,14,10);g.scale(1,1.3,.35);lips(g,0,.047,skin(0,.047))}}[n('mouth')]||(()=>{}))();
  const bd=n('beard'),tash=()=>both(s=>add(head,new T.CapsuleGeometry(.0068,.022,3,9),HM,s*.0145,.0655,.1065,[0,s*.2,PI/2-s*.35]));
  if(bd==='Moustache'||bd==='Full beard'||bd==='Long beard')tash();
  if(bd==='Curled moustache')both(s=>{add(head,new T.CapsuleGeometry(.0058,.024,3,9),HM,s*.0165,.0650,.1055,[0,s*.25,PI/2-s*.15]);add(head,new T.TorusGeometry(.0085,.0036,6,12,PI*1.3),HM,s*.036,.0725,.0985,[0,s*.45,s>0?PI*.95:PI*.75])});
  if(bd==='Goatee')add(head,S(.019,12,10),HM,0,.017,.0905,[.35,0,0],[1.05,1.15,.72]);
  if(bd==='Long beard')add(head,S(.060,16,12),HM,0,-.028,.056,[-.10,0,0],[1.12,1.45,.72]);
  const dt=n('detail'),disc=r=>{const g=new T.CircleGeometry(r,12);g.translate(0,0,.0006);return g};
  if(/reckles/.test(dt)){const f=m('#8a4a2a');both(s=>[[.030,.088],[.040,.092],[.049,.086],[.036,.080],[.045,.079]].forEach(([x,y])=>stick(disc(.0019),f,s*x,y)));stick(disc(.0017),f,.006,.1015,0,.009)}
  if(/lush/.test(dt))both(s=>{const g=S(.0155,14,8);g.scale(1,.72,.09);stick(g,m('#'+new T.Color(c('skin')).lerp(new T.Color('#ff4f74'),.42).getHexString(),3),s*.052,.079)});
  if(dt==='Beauty mark')stick(disc(.0026),m(INK),.032,.058);
  if(dt==='Plaster'){const q=stick(rbox(.036,.013,.0026,.0012),m('#f1cfa2'),-.048,.083);q.rotation.z=.35;const w=stick(rbox(.012,.0105,.0036,.001),m('#dfb380'),-.048,.083);w.rotation.z=.35}
  if(dt==='Star stickers')both(s=>{const q=stick(flat(starP(.0115),.0016),m('#ffd34d'),s*.052,.082);q.rotation.z=s*.2});
  if(dt==='Heart sticker')stick(flat(heartP(.0115),.0016),m('#f0476c'),.050,.082).rotation.z=-.15;
  if(dt==='Whiskers'){both(s=>[-1,0,1].forEach(i=>add(head,new T.CapsuleGeometry(.0011,.030,2,5),m(INK),s*.062,.079+i*.0085,skin(.062,.079)+.001,[0,s*.72,PI/2+s*i*.16])));add(head,S(.0095,12,8),m('#e8798f'),0,.0905,.1215,0,[1.15,.8,.7])}
  if(dt==='Bindi')stick(disc(.0043),m('#c4163a'),0,.150);
  if(dt==='Stripes')both(s=>[0,1].forEach(i=>stick(rbox(.024,.0052,.0016,.0007),m(i?'#ffffff':'#ffd34d'),s*.052,.0865-i*.009)));

  /* ================= GLASSES ================= */
  const sc=c('specsC'),G=m(sc),X=.0385,EY=.1135,EZ=.1125;
  const arms2=()=>both(s=>add(head,Y(.0022,.0022,.105,5),G,s*.0845,EY+.004,.056,[PI/2,0,s*.30])),bridge=(y)=>add(head,Y(.0024,.0024,.024,5),G,0,EY+(y==null?.005:y),EZ+.0045,[0,0,PI/2]);
  const pane=(geo,mt)=>both(s=>add(head,geo.clone(),mt,s*X,EY,EZ-.001,[0,s*.24,0]));
  const frame=(w,h,r,th)=>{const a=new T.Shape(),b=new T.Path(),rr=(q,W2,H2,R2)=>{q.moveTo(-W2+R2,-H2);q.lineTo(W2-R2,-H2);q.quadraticCurveTo(W2,-H2,W2,-H2+R2);q.lineTo(W2,H2-R2);q.quadraticCurveTo(W2,H2,W2-R2,H2);q.lineTo(-W2+R2,H2);q.quadraticCurveTo(-W2,H2,-W2,H2-R2);q.lineTo(-W2,-H2+R2);q.quadraticCurveTo(-W2,-H2,-W2+R2,-H2)};rr(a,w,h,r);rr(b,w-th,h-th,Math.max(.001,r-th*.6));a.holes.push(b);const g=new T.ExtrudeGeometry(a,{depth:.005,bevelEnabled:false,curveSegments:5});g.translate(0,0,-.0025);return g};
  if(spec==='Round glasses'){pane(new T.TorusGeometry(.0272,.0028,6,24),G);bridge();arms2()}
  if(spec==='Square glasses'){pane(frame(.0295,.0225,.007,.0052),G);bridge();arms2()}
  if(spec==='Sunglasses'){pane(rbox(.058,.040,.006,.0026),m('#101318'));pane(frame(.0305,.0215,.006,.0045),G);bridge(.010);arms2()}
  if(spec==='Aviators'){const g=S(.0285,18,10);g.scale(1,.92,.16);const q=g.attributes.position;for(let i=0;i<q.count;i++)if(q.getY(i)<0)q.setX(i,q.getX(i)*(1+q.getY(i)*9));pane(g,m('#39434a'));pane(new T.TorusGeometry(.0288,.0018,5,24).scale(1,.92,1),G);bridge(.013);arms2()}
  if(spec==='Heart glasses'){pane(flat(heartP(.031),.005,.001),G);bridge();arms2();pane(flat(heartP(.022),.0074),m('#'+new T.Color(sc).lerp(new T.Color('#000'),.5).getHexString()))}
  if(spec==='Star glasses'){pane(flat(starP(.038,.55),.005,.001),G);bridge();arms2();pane(flat(starP(.026,.55),.0074),m('#'+new T.Color(sc).lerp(new T.Color('#000'),.5).getHexString()))}
  if(spec==='Cat-eye glasses'){pane(new T.TorusGeometry(.0262,.0036,6,22).scale(1.08,.86,1),G);both(s=>add(head,cone(.0085,.028,7),G,s*.069,EY+.0195,.0985,[0,s*.4,-s*1.05],[1,1,.55]));bridge();arms2()}
  if(spec==='3D glasses'){both(s=>add(head,rbox(.052,.036,.004,.0015),m(s<0?'#d3202f':'#17a6cf'),s*X,EY,EZ-.001,[0,s*.24,0]));pane(frame(.0325,.0245,.003,.0065),m('#f5f4ee'));bridge(.004);both(s=>add(head,rbox(.004,.012,.10,.0015),m('#f5f4ee'),s*.0845,EY+.004,.056,[0,-s*.30,0]))}
  if(spec==='Monocle'){add(head,new T.TorusGeometry(.0272,.003,6,24),G,X,EY,EZ,[0,.24,0]);for(let i=0;i<9;i++)add(head,S(.0021,5,4),G,X+.027+.004*Math.sin(i*.6),EY-.018-i*.0135,.094-i*.0035)}
  if(spec==='Goggles'){const y=pressed?.113:.172,z=pressed?.1115:.090,a=pressed?0:-.62;both(s=>{add(head,Y(.0315,.034,.018,22),G,s*X,y,z,[PI/2+a,0,0]);add(head,Y(.0255,.0255,.0205,20),m('#7fc6f2'),s*X,y,z,[PI/2+a,0,0]);add(head,Y(.0265,.0265,.0010,20),m('#d8f0ff'),s*X-.004,y+.004*Math.cos(a),z+.0098,[PI/2+a,0,0],[.35,1,.35])});add(head,rbox(.026,.012,.012,.004),G,0,y,z);add(head,TO(.109,.0095,28),m('#24272d'),0,pressed?.113:.158,-.004,[PI/2-(pressed?0:.16),0,0],[1.0,1.08,1.1])}

  /* ================= EARS ================= */
  const er=n('ears'),ec=c('earsC'),EC=m(ec);
  if(er==='Headphones'||er==='Cat headphones'){const dk=m('#24272d'),r=pressed?.134:hs==='Afro'&&!wrap?.158:.125;add(head,new T.TorusGeometry(r,.0085,7,26,PI),dk,0,.112,-.004);both(s=>{const x=wrap?.128:.117;add(head,Y(.036,.036,.027,20),EC,s*x,.105,-.002,[0,0,PI/2]);add(head,TO(.028,.010,18),dk,s*(x-.012),.105,-.002,[0,PI/2,0]);add(head,Y(.018,.018,.0285,16),m(WHITE),s*x,.105,-.002,[0,0,PI/2]);if(er==='Cat headphones'){add(head,cone(.030,.055,4),EC,s*r*.60,.112+r*.92,-.004,[0,PI/4,-s*.42],[1,1,.6]);add(head,cone(.017,.034,4),m('#f7c3d4'),s*r*.60,.112+r*.90,.008,[0,PI/4,-s*.42],[1,1,.5])}})}
  if(er==='Ear muffs'){add(head,new T.TorusGeometry(pressed?.134:.125,.0065,6,24,PI),m('#e9e7e1'),0,.112,-.004);both(s=>{add(head,S(.040,16,12),K(M(ec,.9),1),s*.118,.103,-.002,0,[.62,1,1])})}
  if(!wrap){const lob=(s,f)=>f(s*.1035,.0785,.004);
    if(er==='Earbuds')both(s=>{add(head,S(.0095,10,8),EC,s*.106,.103,.010);add(head,new T.CapsuleGeometry(.0036,.017,3,7),EC,s*.1085,.088,.013,[-.15,0,0])});
    if(er==='Studs')both(s=>lob(s,(x,y,z)=>add(head,S(.0062,10,8),EC,x,y,z)));
    if(er==='Hoops')both(s=>lob(s,(x,y,z)=>add(head,TO(.0175,.0022,20),EC,x+s*.002,y-.018,z,[0,PI/2-s*.35,0])));
    if(er==='Drop earrings')both(s=>lob(s,(x,y,z)=>{add(head,S(.0050,8,6),EC,x,y,z);add(head,Y(.0014,.0014,.014,5),EC,x+s*.001,y-.010,z);add(head,lathe([[0,.012],[.008,.004],[.0115,-.008],[0,-.010]],12),EC,x+s*.001,y-.026,z);add(head,S(.0032,6,5),m(GOLD),x+s*.001,y-.039,z)}))}

  /* ================= HATS ================= */
  const hc=c('hatC'),HC=K(M(hc,.85),1),dark='#'+new T.Color(hc).lerp(new T.Color('#000'),.35).getHexString(),lite='#'+new T.Color(hc).lerp(new T.Color('#fff'),.35).getHexString();
  /* a cap that follows the skull: y0 is its edge, r how far out it sits */
  const dome=(r,y0,h,mt,z)=>{const g=new T.SphereGeometry(r,28,12,0,PI*2,0,PI/2);return add(head,g,mt||HC,0,y0,z==null?-.006:z,0,[1,h||.82,1.10])},band=(y,r,q,mt,k)=>add(head,TO(r,q,28),mt,0,y,-.006,[PI/2,0,0],[1,1.10,k||1.6]);
  const brim=(z,ry,tilt,mt)=>{const g=new T.CylinderGeometry(.092,.100,.008,22,1,false,-1.1,2.2);add(head,g,mt||HC,0,.153,z,[tilt,ry,0],[1,1,1.25])};
  ({Cap(){dome(.119,.148);brim(.045,0,.16);add(head,S(.0085,8,6),HC,0,.247,-.006)},
    'Backwards cap'(){dome(.119,.148);brim(-.052,PI,-.16);add(head,S(.0085,8,6),HC,0,.247,-.006);add(head,new T.TorusGeometry(.034,.0045,6,16,PI),m(dark),0,.152,.121,[-.28,0,0])},
    Beanie(){dome(.121,.150,.92);band(.156,.119,.0135,m(dark,1))},
    'Bobble hat'(){dome(.121,.150,.95);band(.156,.119,.0150,m(WHITE,1));for(let i=0;i<14;i++){const a=i/14*PI*2;add(head,S(.0095,6,5),m(WHITE),Math.cos(a)*.112,.196,Math.sin(a)*.123-.006)}add(head,S(.034,12,9),m(WHITE,2),0,.284,-.006)},
    'Bucket hat'(){add(head,lathe([[0,.262],[.082,.258],[.098,.240],[.118,.168],[.120,.160],[.168,.118],[.172,.120],[.124,.168],[.100,.245],[0,.268]],28),HC,0,0,-.006,0,[1,1,1.08]);band(.172,.1195,.0028,m(dark),1)},
    Beret(){add(head,S(.135,26,14),HC,-.022,.205,-.012,[.10,0,.20],[1,.36,1.05]);band(.170,.111,.009,m(dark,1),1.2);add(head,Y(.0035,.005,.022,7),HC,-.034,.258,-.012,[0,0,.2])},
    'Straw hat'(){const st=m('#e2c078',1);add(head,lathe([[0,.258],[.085,.254],[.106,.232],[.117,.166],[.215,.150],[.217,.155],[.118,.172]],30),st,0,0,-.006,0,[1,1,1.08]);band(.178,.1165,.0100,m(hc,1),1.5);for(let r=.135;r<.215;r+=.020)add(head,TO(r,.0016,28),m('#c9a357'),0,.170-(r-.117)*.16,-.006,[PI/2,0,0],[1,1.08,1])},
    'Cowboy hat'(){const g=lathe([[0,.262],[.060,.270],[.092,.248],[.114,.168],[.150,.158],[.225,.162],[.226,.168],[.150,.166],[.118,.175]],36),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),r=Math.hypot(x,z);if(r>.13)q.setY(i,q.getY(i)+Math.pow(Math.abs(x)/.226,3)*.075);else if(q.getY(i)>.24)q.setY(i,q.getY(i)-.022*(1-Math.min(1,Math.abs(x)/.045)))}g.computeVertexNormals();add(head,g,HC,0,0,-.006,0,[1,1,1.1]);band(.180,.1135,.0065,m(dark),1.6);add(head,flat(starP(.014),.004),m(GOLD),0,.186,.120,[-.2,0,0])},
    'Top hat'(){add(head,lathe([[0,.362],[.100,.362],[.104,.355],[.098,.270],[.112,.170],[.160,.166],[.163,.171],[.160,.176],[.112,.178]],28),HC,0,0,-.006,0,[1,1,1.08]);band(.194,.1075,.0125,m('#b3263a'),1.5)},
    'Party hat'(){add(head,cone(.075,.175,22),HC,0,.300,-.004);for(let i=0;i<14;i++){const a=i*2.4,y=.232+i*.0095,r=.075*(1-(y-.2125)/.175)+.001;add(head,S(.0062,6,5),m(['#fbfaf6','#ffd34d','#4fc3e8'][i%3]),Math.cos(a)*r,y,Math.sin(a)*r-.004)}add(head,S(.018,9,7),m('#ffd34d',2),0,.390,-.004);shift(.018)},
    Crown(){const w=[];for(let i=0;i<=40;i++)w.push(i%8<4?i%8:8-i%8);const g=new T.CylinderGeometry(.101,.094,.05,40,1,true),q=g.attributes.position;for(let i=0;i<=40;i++)q.setY(i,q.getY(i)-.012+w[i]*.0085);g.computeVertexNormals();const inn=new T.CylinderGeometry(.097,.090,.05,40,1,true),a=inn.attributes.position,ix=inn.index.array;for(let i=0;i<=40;i++)a.setY(i,a.getY(i)-.012+w[i]*.0085);for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}inn.computeVertexNormals();const y=hs==='Afro'?.262:.232;[g,inn].forEach(e=>add(head,e,m('#e9b93a'),0,y,-.004,0,[1,1,1.05]));add(head,TO(.0955,.0052,28),m('#f4d06a'),0,y-.024,-.004,[PI/2,0,0],[1,1.05,1]);for(let i=0;i<5;i++){const t=(i*8+4)/40*PI*2;add(head,S(.0066,8,6),HC,Math.sin(t)*.1015,y+.047,Math.cos(t)*.1065-.004);add(head,S(.0080,8,6),m(i%2?'#4fc3e8':hc),Math.sin(t)*.0985,y-.006,Math.cos(t)*.1035-.004,0,[1,1,.6])}},
    'Wizard hat'(){const g=lathe([[0,.455],[.020,.420],[.052,.330],[.088,.235],[.113,.172],[.205,.160],[.207,.166],[.115,.180]],30),q=g.attributes.position;for(let i=0;i<q.count;i++){const k=clamp((q.getY(i)-.25)/.2,0,1);q.setX(i,q.getX(i)+.055*k*k);q.setZ(i,q.getZ(i)-.035*k*k)}g.computeVertexNormals();add(head,g,HC,0,0,-.006,0,[1,1,1.08]);band(.186,.1105,.0085,m(GOLD),1.6);[[.0,.262,.082,.016],[-.055,.232,.074,.011],[.052,.236,.072,.012],[.024,.330,.050,.010]].forEach(([x,y,z,r])=>add(head,flat(starP(r),.003),m('#ffd34d'),x,y,z,[-.42,x*8,0]))},
    'Graduation cap'(){dome(.119,.148,.86);add(head,rbox(.225,.009,.225,.003),HC,0,.250,-.006,[0,PI/4,0]);add(head,S(.0085,8,6),m(GOLD),0,.257,-.006);add(head,Y(.0022,.0022,.113,5),m(GOLD),.056,.2565,.026,[0,-.52,PI/2]);add(head,Y(.0024,.0024,.055,5),m(GOLD),.107,.222,.056);add(head,Y(.0040,.0095,.030,8),m(GOLD),.107,.185,.056)},
    'Chef hat'(){const w=m('#fbfaf6',1);add(head,Y(.112,.110,.075,28),w,0,.196,-.006,0,[1,1,1.08]);for(let i=0;i<8;i++){const a=i/8*PI*2;add(head,S(.056,12,9),w,Math.cos(a)*.074,.262,Math.sin(a)*.078-.006)}add(head,S(.080,14,10),w,0,.284,-.006,0,[1,.75,1]);band(.166,.1105,.0050,HC,2)},
    Headband(){const g=new T.CylinderGeometry(.112,.114,.026,30,1,true);g.scale(1,1,1.08);const q=g.clone(),ix=q.index.array;q.scale(.97,1,.97);for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}[g,q].forEach(e=>add(head,e,HC,0,.172,-.004,[-.10,0,0],hs==='Afro'?1.16:1.02))},
    Bow(){const y=hs==='Afro'?.250:.215,x=.062,z=.045;both(s=>add(head,S(.030,12,9),HC,x+s*.030,y+s*-.010,z,[0,0,s*.35-.35],[1.05,.75,.42]));add(head,S(.0125,9,7),m(dark),x,y,z+.006)},
    'Flower crown'(){const r=hs==='Afro'?1.22:1;add(head,TO(.113,.0055,28),m('#4f8a4a'),0,.184,-.004,[PI/2-.08,0,0],[r,r*1.08,1]);for(let i=0;i<11;i++){const a=i/11*PI*2+PI/2,x=Math.cos(a)*.115*r,z=Math.sin(a)*.123*r-.004,y=.186+.009*Math.sin(a)*-1,col=[hc,'#fbfaf6',lite][i%3];for(let k=0;k<5;k++){const b=k/5*PI*2;add(head,S(.0085,6,5),m(col),x+Math.cos(a)*.004+Math.cos(b)*-Math.sin(a)*.0105,y+Math.sin(b)*.0105,z+Math.sin(a)*.004+Math.cos(b)*Math.cos(a)*.0105)}add(head,S(.0068,6,5),m('#ffd34d'),x+Math.cos(a)*.009,y,z+Math.sin(a)*.009)}},
    'Cat ears'(){const y=hs==='Afro'?.040:0;hoop(y);both(s=>{add(head,cone(.036,.068,4),HC,s*.066,.252+y,.004,[0,PI/4,-s*.30],[1,1,.55]);add(head,cone(.021,.045,4),m('#f7b3c8'),s*.066,.247+y,.0165,[0,PI/4,-s*.30],[1,1,.45])})},
    'Bunny ears'(){const y=hs==='Afro'?.040:0;hoop(y);both(s=>{add(head,new T.CapsuleGeometry(.021,.105,5,12),HC,s*.045,.302+y,-.006,[-.08,0,-s*.16],[1,1,.55]);add(head,new T.CapsuleGeometry(.0115,.078,4,8),m('#f7b3c8'),s*.045,.300+y,.0025,[-.08,0,-s*.16],[1,1,.45])})},
    Hijab(){shell2(HC,1.13);add(head,TO(.0965,.0135,30),HC,0,.108,.040,[.10,0,0],[.90,1.17,1]);add(body,lathe([[.055,.560],[.110,.525],[.180,.460],[.222,.350],[.217,.343],[.165,.430],[.05,.520]],30),HC,0,0,0,0,[1.14,1,.86]);add(head,S(.078,16,12),HC,0,-.030,.018,0,[1.12,.70,1]);},
    Turban(){const g=new T.SphereGeometry(1,40,28),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),cut=.24+.30*Math.pow(clamp(z,0,1),2)*(1-Math.abs(x)*.9)+(z<-.2?-.45*clamp((-z-.2)*1.6,0,1):0),k=smooth((y-cut)/.14+.4),fold=.022*Math.sin((y*1.0+Math.abs(x)*.75)*26);q.setXYZ(i,x*.098*lerp(.88,1.36+fold,k),y*.122*lerp(.88,1.30+fold,k)+.105,z*.108*lerp(.88,1.30+fold,k))}g.computeVertexNormals();put(head,g,HC);both(s=>add(head,S(.018,10,8),HC,s*.099,.100,-.030,0,[.6,1.6,1.1]))},
    'Conductor cap'(){add(head,Y(.130,.108,.066,26),HC,0,.216,-.004,0,[1,1,1.08]);add(head,Y(.106,.106,.032,26),m('#0d1424'),0,.17,-.002,0,[1,1,1.08]);add(head,new T.CylinderGeometry(.098,.108,.008,22,1,false,-1.15,2.3),m('#0a0c10'),0,.155,.035,[.22,0,0]);add(head,S(.013,10,8),m(GOLD),0,.19,.118,0,[1,1,.4]);add(head,TO(.107,.0028,26),m(GOLD),0,.184,-.002,[PI/2,0,0],[1,1.08,1])},
    'Propeller cap'(){const g=[hc,'#f7c51e','#fbfaf6',hc,'#4fc3e8','#fbfaf6'];g.forEach((k,i)=>add(head,new T.SphereGeometry(.119,6,10,i*PI/3,PI/3,0,PI/2),m(k,1),0,.148,-.006,0,[1,.84,1.10]));brim(.045,0,.16);add(head,Y(.0035,.0035,.035,6),m('#aab4bf'),0,.262,-.006);both(s=>add(head,rbox(.075,.005,.020,.002),m(s<0?'#e2483d':'#f7c51e'),s*.040,.279,-.006,[s*.35,.35,0]));add(head,S(.0085,8,6),m('#fbfaf6'),0,.281,-.006)},
    Halo(){add(head,TO(.078,.0085,30),m('#ffe48a'),0,hs==='Afro'?.335:.298,-.01,[PI/2-.12,0,0])},
    'Alien antennae'(){const y=hs==='Afro'?.040:0;hoop(y);both(s=>{add(head,Y(.0028,.0034,.090,6),m('#5b6675'),s*.063,.275+y,0,[.05,0,-s*.38]);add(head,S(.019,12,9),HC,s*.082,.325+y,.003)})},
    'Frog hat'(){const g=m('#69b84c',1);dome(.122,.148,.90,g);band(.156,.1195,.0095,m('#569d3c',1));both(s=>{add(head,S(.036,14,10),g,s*.056,.262,.030);add(head,S(.0255,12,9),m(WHITE),s*.058,.267,.046);add(head,S(.0135,10,8),m(INK),s*.059,.268,.0615)});add(head,new T.TorusGeometry(.045,.0028,5,16,PI*.7),m('#2f5f22'),0,.218,.108,[-.45,0,PI*1.15]);both(s=>add(head,S(.012,8,6),m('#f0849c'),s*.058,.200,.096,0,[1,.7,.5]))},
    'Mushroom hat'(){add(head,lathe([[0,.312],[.070,.300],[.130,.262],[.172,.200],[.182,.165],[.172,.150],[.115,.160]],30),HC,0,0,-.006);[[0,.306,.012,.030],[.085,.268,.055,.026],[-.090,.270,.040,.030],[.010,.246,.132,.028],[-.065,.200,.145,.020],[.120,.205,.105,.022],[.09,.262,-.08,.028],[-.08,.262,-.09,.026],[.0,.23,-.155,.028],[.165,.200,-.02,.022],[-.165,.205,-.02,.024]].forEach(([x,y,z,r])=>{const e=add(head,S(r,10,8),m(WHITE),x,y,z);const w=new T.Vector3(x,(y-.12)*1.1,z+.006).normalize();e.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w);e.position.addScaledVector(w,.007);e.scale.set(1,.30,1)})}
  }[hat]||(()=>{}))();
  function hoop(y){add(head,new T.TorusGeometry(.120,.0058,6,24,PI),m('#2a2d33'),0,.108+y,.004,0,[1,1.05+y*.6,1])}
  function shift(){}
  /* cloth close round the whole head, open at the face */
  function shell2(mt,k){const g=new T.SphereGeometry(1,40,30),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),r=Math.hypot(x/.74,(y+.02)/.80),a=z>0?r-1:1;const v=lerp(.86,k,smooth(a/.16+.5));q.setXYZ(i,x*.098*v,y*.122*v+.105,z*.108*v)}g.computeVertexNormals();put(head,g,mt)}

  /* ================= NECK ================= */
  const nk=n('neck'),nc=c('neckC'),NC=K(M(nc,.85),1),ndark='#'+new T.Color(nc).lerp(new T.Color('#000'),.3).getHexString(),chest=y=>.128+.006*Math.sin((y-.1)*8);
  const loop=(y,z,r,mt,q)=>add(body,TO(r,q,26),mt,0,y,z,[PI/2+.55,0,0],[1.15,1.35,1]);
  /* a string round the neck, down to one point on the chest */
  const RY=[[0,.158],[.1,.155],[.2,.148],[.32,.16],[.40,.158],[.455,.128],[.49,.075],[.52,.055]],rad=y=>{let i=1;while(i<RY.length-1&&RY[i][0]<y)i++;const[a,p]=RY[i-1],[b,q]=RY[i];return lerp(p,q,clamp((y-a)/(b-a),0,1))},puff=top==='Puffer vest'?.026:0;
  const cord=(low,mt,q,dots)=>{const pts=[];for(let i=0;i<=20;i++){const a=(i/20-.5)*2,b=Math.abs(a),y=lerp(low,.498,Math.pow(b,1.15)),R=rad(y),x=Math.sign(a)*Math.min(R*.95,.094*Math.pow(b,.75)),z=.80*Math.sqrt(Math.max(0,R*R-x*x/1.3456));pts.push(new T.Vector3(x,y,z+q*.6+.002+(y<.42?puff:0)))}const cv=new T.CatmullRomCurve3(pts);if(dots){const n2=dots;for(let i=0;i<=n2;i++){const w=cv.getPointAt(i/n2);add(body,S(q,8,6),typeof mt==='function'?mt(i):mt,w.x,w.y,w.z)}}else add(body,new T.TubeGeometry(cv,26,q,5),mt)};
  ({Scarf(){add(body,TO(.072,.030,24),NC,0,.500,.004,[PI/2+.12,0,0],[1.12,1.05,1]);add(body,rbox(.062,.21,.024,.010),NC,.050,.375,.142,[-.04,0,.07]);for(let i=0;i<4;i++)add(body,Y(.004,.004,.022,5),m(ndark),.036+i*.013,.262,.146);[.32,.36].forEach(y=>add(body,rbox(.064,.013,.026,.004),m(ndark,1),.052-(y-.3)*.04,y,.1425,[-.04,0,.07]))},
    Tie(){add(body,rbox(.030,.026,.020,.007),NC,0,.462,.122,[-.3,0,0]);add(body,flat([[-.011,.10],[.011,.10],[.026,-.085],[0,-.115],[-.026,-.085]],.006,.002),NC,0,.345,.139,[.015,0,0]);[-.045,-.005,.035].forEach(y=>add(body,rbox(.034+(.03-y)*.12,.008,.003,.001),m(WHITE),0,.345+y,.1445,[0,0,.45]))},
    'Bow tie'(){both(s=>add(body,cone(.026,.050,4),NC,s*.029,.468,.122,[0,0,s*PI/2],[1,1,.45]));add(body,rbox(.018,.022,.018,.006),m(ndark,1),0,.468,.125)},
    Medal(){cord(.300,NC,.0062);add(body,Y(.034,.034,.009,24),m('#e2b13c'),0,.268,.142,[PI/2,0,0]);add(body,TO(.030,.0028,22),m('#f7dc84'),0,.268,.1475);add(body,flat(starP(.017),.003),m('#fff1b8'),0,.268,.148)},
    Necklace(){cord(.385,m('#e6c15a'),.0024);add(body,flat(heartP(.017),.006,.0015),NC,0,.368,.140)},
    Pearls(){cord(.405,m('#f6f1e6'),.0098,21)},
    'Student pass'(){cord(.270,NC,.0052);add(body,rbox(.078,.100,.006,.004),m(WHITE),0,.215,.142);add(body,rbox(.078,.022,.0075,.002),NC,0,.253,.142);add(body,rbox(.028,.034,.0076,.002),m('#8fb4dc'),-.018,.215,.1422);[.225,.212,.199].forEach(y=>add(body,rbox(.026,.0045,.0074,.001),m('#8b9098'),.018,y,.1422));add(body,rbox(.014,.014,.010,.003),m('#aab4bf'),0,.268,.142)},
    Bandana(){add(body,TO(.066,.019,22),NC,0,.497,.004,[PI/2+.12,0,0],[1.1,1.05,1]);add(body,flat([[-.080,.045],[.080,.045],[0,-.070]],.010,.004),NC,0,.425,.128,[-.24,0,0]);[[-.03,.445],[.03,.445],[0,.418],[0,.45]].forEach(([x,y])=>add(body,S(.0052,6,5),m(WHITE),x,y,.137+(.445-y)*.24,0,[1,1,.5]))},
    'Flower garland'(){cord(.255,i=>m([nc,'#ffd34d',WHITE][i%3]),.0185,27)},
    Camera(){cord(.265,m('#2a2d33'),.0050);add(body,rbox(.112,.072,.040,.010),NC,0,.222,.155);add(body,rbox(.114,.020,.041,.006),m('#c9ced6'),0,.250,.155);add(body,Y(.027,.029,.030,20),m('#17191d'),0,.216,.185,[PI/2,0,0]);add(body,Y(.018,.018,.0315,16),m('#5f8fc4'),0,.216,.186,[PI/2,0,0]);add(body,rbox(.020,.012,.012,.003),m('#fbfaf6'),.036,.249,.172)}
  }[nk]||(()=>{}))();

  /* ================= TOPS WITH A SHAPE OF THEIR OWN ================= */
  const tc=c('topC'),TC=m(tc,1),Tdark='#'+new T.Color(tc).lerp(new T.Color('#000'),.22).getHexString();
  if(/hoodie/i.test(top))add(body,TO(.074,.030,20),m(Tdark,1),0,.488,-.030,[PI/2+.42,0,0],[1.15,1.05,1]);
  if(top==='Puffer vest'){[.08,.19,.30].forEach((y,i)=>add(body,TO(.150+(i===2?.003:0),.030,26),TC,0,y,0,[PI/2,0,0],[1.16*W,.80,1.7]));add(body,TO(.066,.026,20),TC,0,.495,0,[PI/2+.1,0,0],[1.1,1,1.2])}
  if(top==='Varsity jacket'||top==='Polo shirt'||top==='Kurta')add(body,TO(.060,.012,20),m(top==='Kurta'?t2:top==='Varsity jacket'?t2:Tdark,1),0,.498,.002,[PI/2+.16,0,0],[1.1,1,1.4]);
  /* a skirt has two shapes, one for standing and one for sitting, because legs go two ways */
  const skirt=(col,r,len,pleats)=>{const mt=m(col,1),a=group(hips,'standOnly'),b=group(hips,'sitOnly'),g=new T.CylinderGeometry(.150,r,len,48,3,true),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),t=Math.atan2(z,x),k=1+(pleats?.045*Math.sin(t*16)*clamp(.5-q.getY(i)/len,0,1):0);q.setX(i,x*k*1.18*W);q.setZ(i,z*k*.92)}g.computeVertexNormals();add(a,g,mt,0,.055-len/2,0);const u=g.clone(),ix=u.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}u.scale(.97,1,.97);u.computeVertexNormals();add(a,u,m('#'+new T.Color(col).lerp(new T.Color('#000'),.45).getHexString(),1),0,.055-len/2,0);
    add(b,rbox(.365*W,.190,.50,.080),mt,0,.004,.165);if(len>.6)add(b,rbox(.355*W,len-.36,.150,.060),mt,0,-(len-.36)/2+.040,.375)};
  if(top==='Kurta')skirt(tc,.205,.36);if(top==='Dress')skirt(tc,.285,.53,1);
  if(top!=='Dress'&&legs==='Skirt')skirt(c('legsC'),.275,.53,1);if(legs==='Long skirt'&&top!=='Dress')skirt(c('legsC'),.255,.66);

  /* ================= LEGS AND SHOES ================= */
  const lc=c('legsC'),LC=m(lc,1),Ld=m('#'+new T.Color(lc).lerp(new T.Color('#000'),.3).getHexString(),1),Ll=m('#'+new T.Color(lc).lerp(new T.Color('#fff'),.45).getHexString(),1),sh=n('shoes'),shc=c('shoesC'),SC=m(shc),Sd=m('#'+new T.Color(shc).lerp(new T.Color('#000'),.35).getHexString()),FY=-SH-.035;
  lg.forEach((l,i)=>{const s=i?1:-1,k=l.knee,hem=(y,r,q,mt)=>add(k,TO(r,q,18),mt,0,y,0,[PI/2,0,0],[1,1,1.7]);
    if(legs==='Jeans'){hem(-SH+.045,.061,.0095,Ll);add(k,rbox(.004,.30,.006,.0015),Ll,s*.061,-.16,0)}
    if(legs==='Joggers'){add(k,rbox(.006,.32,.026,.0025),m(WHITE),s*.060,-.155,0);add(l.hip,rbox(.006,.30,.026,.0025),m(WHITE),s*.080,-.20,0);hem(-SH+.030,.053,.0105,Ld)}
    if(/^Shorts/.test(legs)){add(k,Y(.080,.090,.085,18),LC,0,-.012,0);add(k,TO(.0885,.005,18),Ld,0,-.053,0,[PI/2,0,0])}
    if(legs==='Shorts and socks'){hem(-.125,.0535,.0050,m('#e2483d'));hem(-.150,.0535,.0050,m('#2f7fd6'))}
    if(legs==='Cargo trousers'){add(l.hip,rbox(.030,.115,.100,.012),Ld,s*.078,-.27,.004);add(l.hip,rbox(.034,.030,.104,.010),LC,s*.079,-.222,.004);hem(-SH+.035,.060,.0085,Ld)}
    if(legs==='Wide trousers')add(k,Y(.066,.118,SH-.02,20),LC,0,-SH/2-.012,.006);
    if(legs==='Long skirt'&&top!=='Dress')l.hip.children.forEach(e=>{});
    if(legs==='Leggings'){hem(-SH+.05,.055,.0050,Ll)}
    /* shoes: the plain one is already there */
    const sole=(col,h)=>add(k,rbox(.106,h||.022,.258,.010),m(col),0,FY-.036,.055);
    if(sh==='Trainers'){sole(shc===WHITE||shc==='#e9e7e1'?'#c9ccd1':WHITE,.020);[0,1,2].forEach(j=>add(k,rbox(.052,.0055,.008,.002),m(WHITE),0,FY+.046-j*.004,.075+j*.020,[.18,0,0]))}
    if(sh==='High-tops'){add(k,Y(.069,.067,.105,18),SC,0,FY+.075,-.004);sole(WHITE,.026);add(k,S(.043,12,8),m(WHITE),0,FY-.008,.145,0,[1,.62,.72]);add(k,Y(.017,.017,.003,14),m(WHITE),s*.0685,FY+.090,-.004,[0,0,PI/2]);[0,1,2].forEach(j=>add(k,rbox(.045,.005,.006,.002),m(WHITE),0,FY+.055+j*.022,.066))}
    if(sh==='Boots'){add(k,Y(.073,.069,.170,18),SC,0,FY+.105,-.002);sole('#1c1a19',.030);add(k,rbox(.100,.034,.062,.008),m('#1c1a19'),0,FY-.036,-.036);hem(FY+.185,.069,.0075,Sd);}
    if(sh==='Wellies'){add(k,Y(.078,.070,.230,18),SC,0,FY+.130,-.002);sole('#e9e7e1',.024);hem(FY+.240,.074,.0075,m(WHITE))}
    if(sh==='Sandals'){l.f.material=m(c('skin'),3);l.f.scale.set(.86,.72,.93);sole(shc,.026);[.045,.105].forEach(z=>add(k,TO(.050,.0085,14,PI),SC,0,FY-.016,z,[0,0,0],[.98,z>.1?.92:1.08,1.8]))}
    if(sh==='Smart shoes'){sole('#17130f',.018);add(k,rbox(.096,.026,.055,.007),m('#17130f'),0,FY-.034,-.040);add(k,rbox(.072,.006,.050,.002),Sd,0,FY+.040,.040,[.10,0,0])}
    if(sh==='Bunny slippers'){const w=m(shc,2);add(k,S(.078,14,10),w,0,FY+.006,.105,0,[.94,.74,1.18]);both(q=>{add(k,new T.CapsuleGeometry(.017,.065,4,8),w,q*.030,FY+.088,.060,[-.55,0,-q*.22],[1,1,.6]);add(k,new T.CapsuleGeometry(.0085,.048,3,7),m('#f7b3c8'),q*.030,FY+.089,.0695,[-.55,0,-q*.22],[1,1,.5]);add(k,S(.0078,7,6),m(INK),q*.028,FY+.034,.180)});add(k,S(.0105,8,6),m('#f0849c'),0,FY+.014,.197)}
    if(sh==='Platforms'){add(k,rbox(.112,.046,.262,.014),m(WHITE),0,FY-.024,.055);add(k,rbox(.114,.010,.264,.004),Sd,0,FY-.026,.055)}});

  /* ================= BACK ================= */
  /* seats have backs, so these come off when somebody sits down */
  const bk=n('back'),bc=c('backC');if(bk==='None')return;const B=bk==='Balloon'?body:group(body,'standOnly'),BC=m(bc,1),bd2=m('#'+new T.Color(bc).lerp(new T.Color('#000'),.3).getHexString(),1),Z=-.135,strap=col=>both(s=>add(B,new T.TorusGeometry(.150,.0125,6,18,PI*1.05),col,s*.098,.300,-.010,[0,PI/2,PI*-.02],[.92,1.12,1.5]));
  const wing=(pts,mt,d,x,y,ry)=>both(s=>{const g=flat(pts,d||.012,.004);if(s<0){g.scale(-1,1,1);const q=g.attributes,a=q.position.array,b=q.normal.array;for(let i=0;i<a.length;i+=9)for(let j=0;j<3;j++){let t=a[i+3+j];a[i+3+j]=a[i+6+j];a[i+6+j]=t;t=b[i+3+j];b[i+3+j]=b[i+6+j];b[i+6+j]=t}}add(B,g,mt,s*(x||.03),y||.30,Z-.015,[0,s*(ry==null?.42:ry),0])});
  ({Backpack(){strap(bd2);add(B,rbox(.270,.330,.130,.050),BC,0,.245,Z-.065);add(B,rbox(.200,.130,.050,.022),bd2,0,.175,Z-.140);add(B,rbox(.210,.010,.012,.004),m('#e9e7e1'),0,.330,Z-.128);add(B,TO(.026,.0065,14,PI),bd2,0,.408,Z-.050)},
    Cape(){const g=new T.CylinderGeometry(.150,.290,.86,28,6,true,PI*.5,PI),q=g.attributes.position;for(let i=0;i<q.count;i++){const k=.5-q.getY(i)/.86,a=Math.atan2(q.getX(i),-q.getZ(i)),w=1+.07*Math.sin(a*7)*k;q.setX(i,q.getX(i)*w*1.12);q.setZ(i,q.getZ(i)*w*(.95+.12*k)-.012)}g.computeVertexNormals();const u=g.clone(),ix=u.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}u.scale(.965,1,.965);u.computeVertexNormals();add(B,g,BC,0,.030,-.012);add(B,u,bd2,0,.030,-.012);add(B,TO(.105,.017,20),BC,0,.462,-.010,[PI/2+.15,0,0],[1.35,1.05,1]);add(B,S(.015,10,8),m(GOLD),0,.452,.112)},
    'Angel wings'(){const w=m('#fbfaf6',2);both(s=>{for(let i=0;i<7;i++)add(B,S(.05,10,7),i%2?m('#e3e8f0',2):w,s*(.080+i*.027-(i>4?.03*(i-4):0)),.425-i*.043,Z-.030-i*.004,[0,s*.35,-s*(.62+i*.17)],[.82,2.35-.16*Math.abs(i-2),.30]);add(B,S(.045,10,7),w,s*.085,.455,Z-.018,[0,0,-s*1.05],[.95,2.2,.55])})},
    'Butterfly wings'(){wing([[0,0],[.06,.17],[.19,.26],[.29,.22],[.27,.09],[.13,-.01]],BC);wing([[0,-.01],[.14,-.03],[.22,-.12],[.17,-.23],[.07,-.20]],BC);const l=m('#'+new T.Color(bc).lerp(new T.Color('#fff'),.55).getHexString());wing([[.04,.02],[.09,.14],[.19,.205],[.24,.18],[.22,.09],[.12,.015]],l,.024);wing([[.05,-.04],[.13,-.055],[.175,-.12],[.14,-.18],[.08,-.15]],l,.024);add(B,new T.CapsuleGeometry(.016,.16,4,8),m('#2a2d33'),0,.28,Z-.012)},
    'Dragon wings'(){wing([[0,.02],[.10,.21],[.20,.27],[.33,.22],[.31,.10],[.27,-.02],[.22,.03],[.18,-.08],[.12,-.01],[.07,-.10]],BC);wing([[0,.03],[.095,.225],[.20,.285],[.335,.225],[.20,.262],[.11,.205]],bd2,.030);wing([[.10,.205],[.115,.205],[.185,-.07],[.178,-.07]],bd2,.026);wing([[.19,.26],[.205,.26],[.275,-.01],[.267,-.01]],bd2,.026)},
    Guitar(){const g=new T.Group();g.position.set(0,.22,Z-.050);g.rotation.z=.55;g.rotation.y=PI;B.add(g);const w=m('#6b3d20');add(g,Y(.112,.112,.055,24),BC,0,-.10,0,[PI/2,0,0]);add(g,Y(.084,.084,.055,22),BC,0,.045,0,[PI/2,0,0]);add(g,Y(.036,.036,.0565,18),m('#1a1412'),0,.005,0,[PI/2,0,0]);add(g,rbox(.034,.330,.022,.006),w,0,.260,.018);add(g,rbox(.056,.085,.018,.006),m('#2a1b12'),0,.455,.018);add(g,rbox(.075,.014,.012,.004),m('#2a1b12'),0,-.115,.031);both(s=>[0,1].forEach(j=>add(g,S(.0085,6,5),m('#c9ced6'),s*.034,.435+j*.035,.018)));const q=new T.TorusGeometry(.170,.009,5,22,PI*1.15);add(B,q,m('#3a2a20'),0,.300,-.010,[.0,PI/2-.5,.2],[.95,1.15,1.3])},
    'Teddy bag'(){strap(bd2);const f=m(bc,2);add(B,S(.105,16,12),f,0,.215,Z-.075,0,[1.05,1.1,.80]);add(B,S(.082,16,12),f,0,.375,Z-.080,0,[1.08,.95,.9]);both(s=>{add(B,S(.030,10,8),f,s*.064,.442,Z-.080,0,[1,1,.6]);add(B,S(.036,10,8),f,s*.105,.250,Z-.090);add(B,S(.036,10,8),f,s*.070,.120,Z-.110);add(B,S(.0085,7,6),m(INK),s*.030,.385,Z-.150)});add(B,S(.034,10,8),m('#f3e3c8',2),0,.355,Z-.140,0,[1.1,.8,.8]);add(B,S(.0105,7,6),m(INK),0,.365,Z-.166)},
    Jetpack(){strap(m('#2a2d33'));both(s=>{add(B,new T.CapsuleGeometry(.058,.180,5,16),m('#c9ced6'),s*.068,.260,Z-.060);add(B,cone(.050,.070,16),BC,s*.068,.445,Z-.060);add(B,Y(.034,.052,.045,16),m('#3a3f47'),s*.068,.095,Z-.060);add(B,cone(.036,.110,12),m('#ff9a2e'),s*.068,.022,Z-.060,[PI,0,0]);add(B,cone(.020,.070,10),m('#ffe27a'),s*.068,.040,Z-.040,[PI,0,0]);add(B,TO(.0585,.006,18),BC,s*.068,.260,Z-.060,[PI/2,0,0])});add(B,rbox(.060,.120,.040,.012),m('#3a3f47'),0,.270,Z-.060)},
    Balloon(){add(B,S(.105,18,14),m(bc),.300,.800,-.10,0,[1,1.18,1]);add(B,cone(.016,.022,8),m(bc),.300,.670,-.10);add(B,S(.020,8,6),m('#ffffff'),.265,.855,-.022,[.4,-.3,0],[.8,1.4,.4]);add(B,new T.TubeGeometry(new T.CatmullRomCurve3([[.300,.665,-.10],[.280,.56,-.11],[.250,.47,-.08],[.176,.392,-.045]].map(a=>new T.Vector3(...a))),18,.0022,4),m('#e9e7e1'))},
    'Turtle shell'(){strap(m('#5a4630'));add(B,S(.180,24,14),m('#e6d3a0'),0,.255,Z-.015,0,[.98,1.12,.30]);const g=new T.SphereGeometry(.165,24,12,0,PI*2,0,PI/2);add(B,g,BC,0,.255,Z-.020,[-PI/2,0,0],[.98,.72,1.12]);[[0,.255,.0],[0,.365,.4],[0,.145,-.4]].concat([[.085,.31,0],[-.085,.31,0],[.085,.20,0],[-.085,.20,0]]).forEach(([x,y])=>{const dx=x/.162,dy=(y-.255)/.185,h=Math.sqrt(Math.max(0,1-dx*dx-dy*dy))*.119;const e=add(B,Y(.036,.042,.012,6),bd2,x,y,Z-.020-h);e.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/.162,dy/.185,-h/.0142).normalize())})},
    'Fox tail'(){const w=m(bc,2);[[0,-.03,-.16,.040],[0,-.075,-.215,.054],[0,-.085,-.285,.066],[0,-.045,-.350,.074],[0,.020,-.390,.072],[0,.085,-.405,.060]].forEach(([x,y,z,r])=>add(B,S(r,12,9),w,x,y,z));add(B,S(.046,12,9),m(WHITE,2),0,.140,-.405);add(B,cone(.036,.085,10),m(WHITE,2),0,.195,-.400,[.10,0,0])}
  }[bk]||(()=>{}))()}
};
window.P12Wardrobe.two=TWO;
})();