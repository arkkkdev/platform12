/* Platform 12: the people on both trains. Simple, rounded figures, lit by the same lamps and reflections as the carriage around them (real.js).
   P12Passengers(T, {std, shade}) gives {person(id, look, bare)}: root stands with its feet at y = 0 and faces +z; pose() moves it every frame.
   Everybody is built here from basic shapes and drawings, so there is nothing to download. */
(function(){
const SEAT=.485;/* height of every seat, the same in all carriages */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
window.P12Passengers=function(T,{std,shade}){
const C=h=>new T.Color(h).convertSRGBToLinear(),M=std;
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=c=>{const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return window.P12GL.keep(t)};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},pick=a=>a[Math.floor(rnd()*a.length)];
function rbox(w,h,d,r){r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:4,curveSegments:4});g.translate(0,0,-(d-2*r)/2);return g}
/* what a part is made of: 0 smooth, 1 cloth, 2 hair or fur, 3 skin */
const K=(m,k)=>{m.userData.k=k;return m};
/* cloth shows its weave and a soft edge of light, hair has strands, and light glows a little through skin. kind: one for the whole material, or null when every part brings its own (aT) */
function feel(m,key,kind){const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO,vON;varying float vT;'+(kind==null?'attribute float aT;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vON=normal;vT='+(kind==null?'aT':kind+'.')+';');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO,vON;varying float vT;precision highp sampler2DArray;uniform sampler2DArray uTiles;uniform float uTile;float feelR;')
  .replace('#include <map_fragment>',`#include <map_fragment>
feelR=0.;{vec3 oa=abs(vON);vec2 oq=oa.y>max(oa.x,oa.z)?vO.xz:oa.x>oa.z?vO.zy:vO.xy;float ol=log2(max(length(fwidth(vO)),1e-5)*uTile);
if(vT>.5&&vT<1.5){vec3 w=textureLod(uTiles,vec3(oq*6.5,2.),ol+2.7).rgb;diffuseColor.rgb*=.62+.76*w.b;}
else if(vT>1.5&&vT<2.5){float n=textureLod(uTiles,vec3(atan(vO.x,vO.z+.0001)*1.9,vO.y*.9,7.),2.).g*.5+textureLod(uTiles,vec3(atan(vO.x,vO.z+.0001)*5.3,vO.y*1.7,7.),ol+2.).b*.5;diffuseColor.rgb*=.45+1.1*n;feelR=(n-.5)*.35;}}`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+feelR,.08,1.);')
  .replace('#include <aomap_fragment>',`#include <aomap_fragment>
{float fe=1.-saturate(dot(normal,normalize(vViewPosition))),up=inverseTransformDirection(normal,viewMatrix).y,sh=mix(.58,1.,smoothstep(-.9,.35,up));reflectedLight.indirectDiffuse*=sh;reflectedLight.indirectSpecular*=sh;
if(vT>.5&&vT<1.5){reflectedLight.indirectDiffuse+=diffuseColor.rgb*.20*fe*fe*fe;reflectedLight.indirectSpecular*=.35;}
if(vT>2.5){float l=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33)),.02);reflectedLight.indirectDiffuse*=1.22;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.075,.030,.018)*smoothstep(.75,.12,l);reflectedLight.indirectSpecular*=.7;}}`)};
  m.customProgramCacheKey=()=>key;return m}
const vm=feel(std('#ffffff',.72,0,{vertexColors:true}),'p12part',null),glint=new T.MeshBasicMaterial({color:'#ffffff'});
const SK={a:'#c68a62',b:'#a96f4b',c:'#d9a17c',d:'#8d5a3b'};
const LOOK={
 tara:{h:.70,head:1.42,skin:SK.b,hair:'#1d1512',style:'pigtails',top:'#f7c51e',leg:'#3c5a8a',shoe:'#e2483d',cloth:'raincoat',pose:'lap',slim:.95},
 kabir:{h:1.03,skin:SK.b,hair:'#1a1412',style:'short',beard:1,top:'#5d7f58',leg:'#37404d',shoe:'#5a4030',cloth:'sweater',pose:'lap',wide:1.08,asleep:1},
 rhea:{h:.95,skin:SK.a,hair:'#17110f',style:'braid',top:'#f4f5f6',leg:'#26365c',shoe:'#1b1c20',cloth:'uniform',pose:'read',book:'#c43d3d',slim:.92},
 dev:{h:1.05,skin:SK.d,hair:'#120e0d',style:'short',top:'#39414f',leg:'#2b303a',shoe:'#1a1716',cloth:'suit',pose:'read',paper:1,wide:1.12},
 ananya:{h:.98,skin:SK.b,hair:'#1c1310',style:'pony',top:'#2f9d92',leg:'#2f9d92',shoe:'#eceff0',cloth:'scrubs',pose:'lap'},
 farah:{h:.97,skin:SK.c,hair:'#6a5a55',style:'bob',top:'#7b4fa8',leg:'#2e2a33',shoe:'#7a3b2a',cloth:'cardigan',pose:'lap',glasses:1,tote:1},
 iyer:{h:1.0,skin:SK.d,hair:'#c9c7c2',style:'short',top:'#1f2c49',leg:'#1f2c49',shoe:'#141414',cloth:'driver',pose:'lap',cap:1,tash:'#d6d4cf',wide:1.12},
 dsouza:{h:.90,skin:SK.a,hair:'#eceae6',style:'bun',top:'#b3405f',leg:'#6d3349',shoe:'#3b2b28',cloth:'shawl',pose:'lap',glasses:1,cane:1},
 zoya:{h:.78,head:1.32,skin:SK.a,hair:'#231612',style:'bob',top:'#ff8f4d',leg:'#2e5e6e',shoe:'#f1f0ec',cloth:'stripes',pose:'lap',slim:.94},
 arjun:{h:.93,head:1.18,skin:SK.b,hair:'#15100e',style:'short',top:'#4f8f3a',leg:'#30363f',shoe:'#e8e8e6',cloth:'hoodie',pose:'read',paper:1,slim:.92},
 meher:{h:.98,skin:SK.c,hair:'#2b1a14',style:'bun',brow:'#2b1a14',top:'#e8dcc6',leg:'#5b4a44',shoe:'#7a4632',cloth:'apron',pose:'lap'},
 sam:{h:1.04,skin:SK.a,hair:'#1c1412',style:'short',top:'#f1e9ea',leg:'#2a2f45',shoe:'#2a1b16',cloth:'shirt',pose:'read',ring:1},
 leela:{h:.94,skin:SK.d,hair:'#120d0c',style:'pony',top:'#3f86c9',leg:'#3a3f52',shoe:'#e2b13c',cloth:'hoodie',pose:'lap',suitcase:'#d9566b'},
 joseph:{h:1.04,skin:SK.d,hair:'#4a4644',style:'short',beard:1,top:'#5a6b82',leg:'#3d3a36',shoe:'#4a3024',cloth:'sweater',pose:'read',stick:1,wide:1.12},
 nasreen:{h:.95,skin:SK.c,hair:'#77706c',style:'bob',top:'#1f8f8a',leg:'#33475a',shoe:'#f0f0ee',cloth:'towel',pose:'lap',glasses:1},
 bose:{h:.96,skin:SK.b,hair:'#dedbd5',style:'short',tash:'#e6e3dd',top:'#8c6f3f',leg:'#4a443c',shoe:'#2e211a',cloth:'cardigan',pose:'read',phone:1,glasses:1},
 robot:{h:1.0,skin:'#c4ccd6',hair:'#c4ccd6',style:'short',top:'#dfe5ec',leg:'#8a95a3',shoe:'#39434f',cloth:'panel',pose:'lap',robot:1},
 astro:{h:1.03,skin:SK.b,hair:'#1f1613',style:'pony',top:'#eef1f5',leg:'#e3e7ec',shoe:'#c9ced6',cloth:'space',pose:'read',helmet:1,wide:1.16},
 ghost:{h:1.05,skin:'#bfe8dd',hair:'#dff5ef',style:'short',tash:'#e8faf5',top:'#4d8a80',leg:'#4d8a80',shoe:'#38685f',cloth:'driver',pose:'lap',cap:1,wide:1.06,ghost:1},
 you:{h:1.0,skin:SK.a,hair:'#d8d5cf',style:'short',top:'#2f5d50',leg:'#4a4540',shoe:'#6b4630',cloth:'sweater',pose:'lap',glasses:1,mybag:1}
};
function torsoTex(o){const[c,x]=cvs(512,256);x.fillStyle=o.top;x.fillRect(0,0,512,256);
  const poly=(col,p)=>{x.fillStyle=col;x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(256+a,b):x.moveTo(256+a,b));x.closePath();x.fill()};
  const dots=(col,ys,dx)=>{x.fillStyle=col;ys.forEach(y=>{x.beginPath();x.arc(256+(dx||0),y,4,0,7);x.fill()})};
  if(o.paint)o.paint(x,poly,dots);
  if(o.cloth==='raincoat'){x.fillStyle='rgba(120,80,0,.4)';x.fillRect(254,0,4,256);dots('#8a5b00',[90,140,190],12);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(0,214,512,10)}
  if(o.cloth==='sweater'){for(let y=40;y<256;y+=9){x.fillStyle='rgba(255,255,255,.07)';x.fillRect(0,y,512,3)}x.fillStyle='#e8e0cc';x.fillRect(0,96,512,26);x.fillStyle='#3e5a3b';x.fillRect(0,104,512,10);poly('#d9dde2',[[-30,0],[30,0],[0,46]])}
  if(o.cloth==='uniform'){x.fillStyle='rgba(120,130,150,.25)';x.fillRect(255,30,2,226);poly('#26365c',[[-9,34],[9,34],[14,170],[0,190],[-14,170]]);for(let y=60;y<175;y+=26)poly('#d8b24a',[[-13,y+8],[13,y-4],[13,y+2],[-13,y+14]]);poly('#fff',[[-46,0],[0,38],[-30,56]]);poly('#fff',[[46,0],[0,38],[30,56]]);x.fillStyle='#26365c';x.fillRect(0,232,512,24)}
  if(o.cloth==='suit'){poly('#f3f4f6',[[-44,0],[44,0],[0,170]]);poly('#a8322f',[[-9,22],[9,22],[11,130],[0,150],[-11,130]]);poly('#4a5363',[[-46,0],[-74,60],[-56,70],[0,176],[-6,150]]);poly('#4a5363',[[46,0],[74,60],[56,70],[0,176],[6,150]]);dots('#161a20',[196,226],6)}
  if(o.cloth==='scrubs'){poly(SK.b,[[-30,0],[30,0],[0,66]]);poly('#247d74',[[-40,0],[-30,0],[2,70],[-4,82]]);poly('#247d74',[[40,0],[30,0],[-2,70],[4,82]]);x.strokeStyle='#f1f0ec';x.lineWidth=4;x.beginPath();x.moveTo(226,0);x.lineTo(252,140);x.lineTo(286,0);x.stroke();x.fillStyle='#fff';x.fillRect(236,138,34,44);x.fillStyle='#2b7fd0';x.fillRect(236,138,34,12)}
  if(o.cloth==='cardigan'){poly('#f0e6d6',[[-36,0],[36,0],[24,256],[-24,256]]);poly('#e0a63c',[[-14,34],[0,56],[14,34],[0,42]]);x.fillStyle='rgba(0,0,0,.2)';x.fillRect(228,0,4,256);x.fillRect(280,0,4,256);dots('#4b2c6b',[110,160,210],-32)}
  if(o.cloth==='driver'){poly('#f3f4f6',[[-32,0],[32,0],[0,80]]);poly('#111825',[[-7,18],[7,18],[8,74],[0,84],[-8,74]]);poly('#16213a',[[-34,0],[-56,48],[0,100]]);poly('#16213a',[[34,0],[56,48],[0,100]]);dots('#e6bf56',[120,160,200],-22);dots('#e6bf56',[120,160,200],22);x.fillStyle='#e6bf56';x.fillRect(306,70,34,8)}
  if(o.cloth==='stripes')for(let y=20;y<256;y+=44){x.fillStyle='#fff3df';x.fillRect(0,y,512,20)}
  if(o.cloth==='hoodie'){x.strokeStyle='#f1f0ec';x.lineWidth=5;[-16,16].forEach(a=>{x.beginPath();x.moveTo(256+a,10);x.lineTo(256+a*1.1,80);x.stroke()});x.fillStyle='rgba(0,0,0,.2)';x.beginPath();x.moveTo(196,240);x.lineTo(214,176);x.lineTo(298,176);x.lineTo(316,240);x.fill();x.fillStyle='rgba(0,0,0,.18)';x.fillRect(0,0,512,14)}
  if(o.cloth==='apron'){poly('#a8432f',[[-40,40],[40,40],[86,256],[-86,256]]);x.strokeStyle='#a8432f';x.lineWidth=10;[-1,1].forEach(k=>{x.beginPath();x.moveTo(256+k*36,44);x.lineTo(256+k*26,0);x.stroke()});x.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<30;i++){x.beginPath();x.arc(180+rnd()*150,80+rnd()*160,2+rnd()*7,0,7);x.fill()}}
  if(o.cloth==='shirt'){x.fillStyle='rgba(120,90,110,.3)';x.fillRect(255,20,2,236);dots('#b9a7b0',[60,110,160,210]);poly('#fff',[[-44,0],[0,34],[-28,52]]);poly('#fff',[[44,0],[0,34],[28,52]]);x.fillStyle='#c8455f';x.fillRect(296,70,30,8);poly('#c8455f',[[42,70],[68,70],[55,54]])}
  if(o.cloth==='towel'){poly('#f3efe6',[[-90,0],[-34,0],[-40,230],[-84,230]]);poly('#f3efe6',[[90,0],[34,0],[40,230],[84,230]]);x.fillStyle='#e58a5b';x.fillRect(172,196,44,10);x.fillRect(296,196,44,10)}
  if(o.cloth==='panel'){x.strokeStyle='rgba(60,75,95,.5)';x.lineWidth=3;x.strokeRect(196,50,120,130);x.fillStyle='#10151c';x.fillRect(212,66,88,40);x.fillStyle='#66e3ff';x.font='700 30px "IBM Plex Sans",sans-serif';x.textAlign='center';x.fillText('P-12',256,96);dots('#ff6b5e',[140],-26);dots('#ffcf4d',[140],0);dots('#6be39a',[140],26)}
  if(o.cloth==='space'){x.fillStyle='rgba(80,95,120,.25)';x.fillRect(0,120,512,4);x.fillRect(150,0,4,256);x.fillRect(358,0,4,256);x.fillStyle='#8f9bad';x.fillRect(206,120,100,70);x.fillStyle='#e0563f';x.fillRect(216,132,20,14);x.fillStyle='#3f7fe0';x.fillRect(244,132,20,14);x.fillStyle='#e9c14d';x.fillRect(272,132,20,14);x.beginPath();x.arc(324,62,22,0,7);x.fillStyle='#1f3f86';x.fill();x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.ellipse(324,62,30,9,-.5,0,7);x.stroke()}
  if(o.cloth==='shawl'){for(let i=0;i<40;i++){x.fillStyle=pick(['#e9c0a0','#8b2743','#f0d9b5']);x.beginPath();x.arc(rnd()*512,rnd()*256,4,0,7);x.fill()}poly('#efe3d2',[[-28,0],[28,0],[0,60]])}
  return tex(c)}
const G0={};const shared=(k,f)=>G0[k]||(G0[k]=f());
/* id: a name in LOOK. look: anybody else, described the same way. bare: no shade of their own on the floor */
function person(id,look,bare){if(id==='cat')return cat(vm);const o=look||LOOK[id],root=new T.Group(),W=(o.wide||1)*(o.slim||1);
  const hard=o.robot||o.helmet,cl=hard?0:1,skin=K(M(o.skin,o.robot?.3:.55),o.robot?0:3),hair=K(M(o.hair,.5),o.robot?0:2),leg=K(M(o.leg,hard?.45:.9),cl),shoe=M(o.shoe,.38),top=feel(std('#ffffff',hard?.45:.9,0,{map:torsoTex(o)}),'p12torso'+cl,cl),slv=K(M(o.sleeve||(o.cloth==='shawl'?'#b3405f':o.top),hard?.45:.9),cl),short=o.short||o.cloth==='scrubs',ink=M('#17110f',.25),mouthM=M('#7a3730',.7);
  const add=(p,g,m,x,y,z)=>{const e=new T.Mesh(g,m);e.position.set(x||0,y||0,z||0);p.add(e);return e};
  const cap=(r,l)=>{const g=new T.CapsuleGeometry(r,l,6,14);g.translate(0,-l/2,0);return g};
  const hips=new T.Group();root.add(hips);
  /* legs */
  const TH=.40,SH=.39,legs=[-1,1].map(s=>{const hip=new T.Group();hip.position.set(s*.088*W,0,0);hips.add(hip);add(hip,cap(o.cloth==='shawl'?.095:.082,TH),leg);const knee=new T.Group();knee.position.y=-TH;hip.add(knee);add(knee,cap(o.cloth==='shawl'?.085:o.shin?.054:.062,SH-.03),o.shin?K(M(o.shin,.55),3):leg);
    const f=add(knee,rbox(.10,.085,.25,.038),shoe,0,-SH-.035,.055);return{hip,knee,f}});
  /* torso */
  const prof=[[0,-.07],[.12,-.07],[.158,0],[.155,.1],[.148,.2],[.16,.32],[.158,.40],[.128,.455],[.07,.49],[.045,.50]].map(([r,y])=>new T.Vector2(r,y));
  const body=new T.Group();hips.add(body);const tg=new T.LatheGeometry(prof,28,-Math.PI,Math.PI*2);tg.scale(1.16*W,1,.80);add(body,tg,top);
  add(body,new T.CylinderGeometry(.047,.055,.12,16),skin,0,.53,0);
  if(o.cloth==='raincoat')add(body,new T.TorusGeometry(.075,.035,10,20),slv,0,.49,-.02).rotation.x=Math.PI/2+.25;
  if(o.cloth==='shawl'){const s=new T.LatheGeometry([[.23,.19],[.226,.30],[.19,.42],[.10,.49],[.06,.505]].map(([r,y])=>new T.Vector2(r,y)),28,-Math.PI+.35+Math.PI,Math.PI*2-.7);s.scale(1.08,1,.86);const sm=M('#e8d3b4',.95);sm.side=T.DoubleSide;add(body,s,sm)}
  /* arms */
  const arms=[-1,1].map(s=>{const sh=new T.Group();sh.position.set(s*.172*W,.392,0);body.add(sh);add(sh,cap(.047,.23),slv);const el=new T.Group();el.position.y=-.24;sh.add(el);
    add(el,cap(.043,short?.03:.17),slv);if(short)add(el,cap(.034,.18),skin);const hd=add(el,new T.SphereGeometry(.043,14,12),skin,0,-.245,0);hd.scale.set(.8,1.2,.95);const th=add(el,new T.CapsuleGeometry(.0125,.028,4,10),skin,s*-.020,-.232,.034);th.rotation.set(-.55,0,s*.35);if(cl&&!short)add(el,new T.TorusGeometry(.0375,.0085,8,20),slv,0,-.198,0).rotation.x=Math.PI/2;return{sh,el,hd,s}});
  /* head */
  const hs=(o.head||1.12),head=new T.Group();head.position.y=.565;head.scale.setScalar(hs);body.add(head);
  const hg=new T.SphereGeometry(1,40,30),hp=hg.attributes.position;for(let i=0;i<hp.count;i++){let x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i);if(y<0){const k=y*y;x*=1-.20*k;z*=1-.10*k;if(z>0)z+=.05*k}hp.setXYZ(i,x*.098,y*.122+.105,z*.108)}hg.computeVertexNormals();add(head,hg,skin);
  [-1,1].forEach(s=>{const e=add(head,new T.SphereGeometry(.022,12,10),skin,s*.098,.10,-.004);e.scale.set(.45,1.15,.8)});
  const nose=add(head,new T.SphereGeometry(.0165,14,12),skin,0,.085,.107);nose.scale.set(.85,1.1,1);
  const white=M('#f4f1ea',.35),eyes=[-1,1].map(s=>{const g=new T.Group();g.position.set(s*.037,.115,.0965);g.rotation.y=s*.30;head.add(g);const w=add(g,new T.SphereGeometry(.0165,16,12),white);w.scale.set(1,.82,.42);const p=new T.Group();g.add(p);const ir=add(p,new T.SphereGeometry(.0108,18,14),M(o.eye||'#4a2c1a',.12),0,0,.0042);ir.scale.set(1,1.08,.42);const q=add(p,new T.SphereGeometry(.0068,14,12),ink,0,0,.0066);q.scale.set(1,1.08,.45);const l=add(p,new T.SphereGeometry(.003,8,6),glint,.0035,.0045,.0100);
    const lid=add(g,new T.SphereGeometry(.0185,16,8,0,Math.PI*2,0,Math.PI/2),skin,0,0,0);lid.scale.set(1,.85,.52);return{g,p,lid}});
  const browG=new T.Group();head.add(browG);[-1,1].forEach(s=>{const b=add(browG,new T.CapsuleGeometry(.0036,.021,4,8),M(o.brow||o.tash||(o.style==='bun'?'#c9c5bf':o.style==='bob'?'#4a3b36':o.hair),.8),s*.038,.147,.101);b.rotation.set(0,s*.3,Math.PI/2+s*-.12)});
  const mo=add(head,new T.SphereGeometry(.0175,16,10),mouthM,0,.045,.0985);mo.scale.set(1,.16,.35);
  const smile=add(head,new T.TorusGeometry(.022,.0026,8,18,Math.PI*.72),mouthM,0,.064,.1025);smile.rotation.z=-Math.PI/2-Math.PI*.36;smile.rotation.x=.12;
  if(o.glasses){const gm=M('#3a2a22',.3,.3);[-1,1].forEach(s=>{const r=add(head,new T.TorusGeometry(.0265,.0026,8,26),gm,s*.0385,.113,.110);r.rotation.y=s*.24;const a=add(head,new T.CylinderGeometry(.002,.002,.1,6),gm,s*.082,.117,.055);a.rotation.set(Math.PI/2,0,s*.32)});add(head,new T.CylinderGeometry(.0022,.0022,.022,6),gm,0,.118,.115).rotation.z=Math.PI/2}
  /* hair: a slightly larger head whose face area is pushed inside the skin, which leaves a clean hairline */
  if(o.style!=='none'){const vol={short:1.10,pigtails:1.10,braid:1.09,pony:1.075,bob:1.18,bun:1.10}[o.style],side=o.style==='short'?-.02:o.style==='bob'?-.75:.05,hh=new T.SphereGeometry(1,64,48),q=hh.attributes.position;
  /* a = how far a point is outside the face opening; blending over a small band keeps the hairline smooth */
  for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),ax=Math.abs(x),bob=o.style==='bob',sh=o.style==='short';
    const part=sh?.56-.16*ax*ax:.56-.5*Math.pow(ax,2.2)*(bob?.5:1),nape=lerp(side,-.62,clamp((.15-z)/.5,0,1));
    const a=Math.max(Math.min(y-part,1),Math.min(y-nape,(.12-z)+(ax>.8?.12:0)));const v=lerp(.88,vol+(sh?.05*clamp(y*2,0,1):0)+(bob&&y<0?.03:0),smooth(a/.16+.42));
    q.setXYZ(i,x*.098*v,y*.122*v+.105,z*.108*v)}hh.computeVertexNormals();add(head,hh,hair);}
  if(o.style==='pigtails')[-1,1].forEach(s=>{const t=add(head,new T.SphereGeometry(.040,16,14),hair,s*.128,.125,-.03);t.scale.set(.85,1.35,.9);t.rotation.z=s*.35;add(head,new T.TorusGeometry(.015,.007,8,14),M('#e2483d',.5),s*.105,.155,-.025).rotation.y=Math.PI/2});
  if(o.style==='braid'){for(let i=0;i<11;i++){const b=add(body,new T.SphereGeometry(.034-.0014*i,12,10),hair,.072+.034*Math.min(1,i/4),.64-i*.034,-.085+Math.min(.205,i*.034));b.scale.set(1,.9,.85)}add(body,new T.SphereGeometry(.018,10,8),M('#e8edf5',.6),.10,.285,.12)}
  if(o.style==='pony'){const t=add(head,new T.CapsuleGeometry(.030,.13,6,14),hair,0,.055,-.142);t.rotation.x=.18;add(head,new T.TorusGeometry(.021,.009,8,16),M('#f1f0ec',.6),0,.135,-.122).rotation.x=.5}
  if(o.style==='bun')add(head,new T.SphereGeometry(.05,18,14),hair,0,.20,-.085);
  if(o.beard){const b=new T.SphereGeometry(1,72,54),p=b.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const line=-.30+.42*Math.pow(Math.abs(x),2.2);const lip=z>0?Math.max(Math.abs(y+.49)-.12,Math.abs(x)-.20):1,a=Math.min(line-y,z+.25,lip);const v=lerp(.88,1.05,smooth(a/.14+.4)),k=y<0?y*y:0;p.setXYZ(i,x*(1-.2*k)*.098*v,y*.122*v+.105,(z*(1-.1*k)+(z>0?.05*k:0))*.108*v)}b.computeVertexNormals();add(head,b,hair)}
  if(o.phones){const dk=M('#24272d',.35);add(head,new T.TorusGeometry(.118,.008,10,32,Math.PI),dk,0,.112,-.004);[-1,1].forEach(s=>{const c=add(head,new T.CylinderGeometry(.036,.036,.026,24),M('#f0a429',.4),s*.117,.105,-.002);c.rotation.z=Math.PI/2;add(head,new T.TorusGeometry(.028,.010,10,24),dk,s*.106,.105,-.002).rotation.y=Math.PI/2})}
  if(o.hat){const m=K(M(o.top,.9),1),a=add(head,new T.SphereGeometry(.119,32,16,0,Math.PI*2,0,Math.PI/2),m,0,.148,-.006);a.scale.set(1,.82,1.10);const v=add(head,new T.CylinderGeometry(.092,.100,.008,28,1,false,-1.1,2.2),m,0,.153,.045);v.rotation.x=.16;v.scale.z=1.25}
  if(o.tash){const tm=M(o.tash,.8);[-1,1].forEach(s=>{const t=add(head,new T.CapsuleGeometry(.0068,.022,4,10),tm,s*.0145,.0635,.1055);t.rotation.z=Math.PI/2-s*.35;t.rotation.y=s*.2})}
  if(o.cap){const nv=M('#16213a',.6);const a=add(head,new T.CylinderGeometry(.128,.108,.05,28),nv,0,.208,-.004);a.scale.z=1.08;const b=add(head,new T.CylinderGeometry(.106,.106,.032,28),M('#0d1424',.4),0,.17,-.002);b.scale.z=1.08;const v=add(head,new T.CylinderGeometry(.098,.108,.008,24,1,false,-1.15,2.3),M('#0a0c10',.2),0,.155,.035);v.rotation.x=.22;add(head,new T.SphereGeometry(.013,12,10),M('#e6bf56',.3,.7),0,.19,.118).scale.z=.4}
  /* things they carry */
  const prop=new T.Group();body.add(prop);
  if(o.book){[-1,1].forEach(s=>{const c=add(prop,rbox(.15,.21,.012,.004),M(o.book,.7),s*.073,0,0);c.rotation.y=s*.28;const pg=add(prop,rbox(.138,.196,.014,.004),M('#f6f1e2',.9),s*.072,.004,-.010);pg.rotation.y=s*.28})}
  if(o.paper)add(prop,rbox(.19,.26,.006,.002),M('#f7f6f1',.9));
  if(o.phone){add(prop,rbox(.075,.15,.010,.004),M('#1b1e24',.3),0,0,0);add(prop,rbox(.066,.135,.004,.001),M('#bfe2ff',.4),0,0,-.006)}
  if(o.ring){add(prop,rbox(.075,.05,.075,.012),M('#7a1f33',.6),0,0,0);add(prop,new T.TorusGeometry(.016,.003,8,20),M('#ffd76a',.2),0,.036,0)}
  if(o.stick){const w=add(prop,new T.CylinderGeometry(.008,.011,.38,10),M('#d9b27c',.5),0,0,0);w.rotation.z=1.35}
  prop.position.set(0,.13,.30);prop.rotation.x=.75;
  if(o.suitcase){const t=add(root,rbox(.36,.50,.20,.04),M(o.suitcase,.5),.42,.27,.42);t.userData.sitOnly=1}
  if(o.tote){const t=add(root,rbox(.30,.32,.13,.03),M('#e6d7b8',.95),.36,.61,-.02);t.userData.sitOnly=1;t.visible=false}
  let cane=null;if(o.cane){cane=new T.Group();root.add(cane);const wm=M('#5b3a22',.4);add(cane,new T.CylinderGeometry(.011,.011,.74,10),wm,0,.37,0);const c=add(cane,new T.TorusGeometry(.036,.011,8,16,Math.PI),wm,0,.74,-.036);c.rotation.y=Math.PI/2}
  if(id==='tara'||id==='rhea'){const bp=add(body,rbox(id==='tara'?.24:.28,.30,.12,.045),M(id==='tara'?'#e2483d':'#39506f',.8),0,.24,-.17);bp.userData.standOnly=1}
  let led=null;if(o.robot){head.clear();const mt=M('#c4ccd6',.3),dk=M('#10151c',.2),gl=new T.MeshBasicMaterial({color:C('#66e3ff')});add(head,rbox(.23,.20,.19,.045),mt,0,.10,0);add(head,rbox(.185,.125,.02,.009),dk,0,.105,.09);[-1,1].forEach(s=>{add(head,new T.CylinderGeometry(.03,.03,.03,18),M('#4a5563',.4),s*.125,.10,0).rotation.z=Math.PI/2;add(head,new T.SphereGeometry(.0165,14,12),gl,s*.042,.122,.1005).scale.set(1,1.25,.25)});led=add(head,rbox(.062,.013,.006,.0025),gl,0,.074,.102);add(head,new T.CylinderGeometry(.0035,.0035,.07,8),mt,0,.23,0);add(head,new T.SphereGeometry(.012,12,10),gl,0,.27,0)}
  if(o.helmet){const w=M('#f2f4f7',.35);add(prop,new T.SphereGeometry(.135,28,20),w,0,.0,0);const v=add(prop,new T.SphereGeometry(.125,28,20),M('#d9a441',.12),0,.01,.032);v.scale.set(.9,.75,1);prop.rotation.x=0;prop.position.set(0,.09,.27)}
  if(o.mybag){const t=add(root,rbox(.32,.38,.19,.07),M('#b45428',.9),.36,.64,-.02);t.userData.sitOnly=1}
  /* riders: everything else they picked (wardrobe.js) */
  if(o.wear)o.wear({T,add,cap,rbox,M,K,o,W,root,head,body,hips,legs,arms,eyes,mo,smile,browG,skin,hair,leg,shoe,slv,TH,SH});
  fuse(root,vm,[mo,smile,led].concat(eyes.map(e=>e.lid)));
  const blob=shade(.68,.68,o.ghost?.2:.62),lap=shade(.62,.50,o.ghost?.15:.5);root.add(blob,lap);if(bare)blob.visible=false;
  root.scale.setScalar(o.h);const S=o.h,LH=TH+SH+.077;
  const st={blink:1+rnd()*3,look:0,yaw:0,pitch:0,sleep:o.asleep?1:0,mouth:0,walk:0};
  const only=[];root.traverse(e=>{if(e.userData.standOnly||e.userData.sitOnly)only.push(e)});
  /* sit: 0 standing to 1 seated. talk: 0..1. target: world point to look at, or null */
  const wv=new T.Vector3();
  const body2={up:0,desk:0,yaw:null,pitch:0,ride:0,lift:0};/* for riders: how high they jump, writing at a table, which way they look, sitting astride something (1), and how much higher than a seat it is */
  function pose(dt,t,sit,walk,talk,target){const desk=body2.desk*sit,ride=body2.ride*sit;
    st.walk+=dt*walk*7.2;const sw=Math.sin(st.walk)*walk*.5,seatY=(SEAT+.055+body2.lift)/S,standY=LH;
    hips.position.y=lerp(standY,seatY,sit)+Math.abs(Math.cos(st.walk))*walk*.018+body2.up/S;hips.position.z=lerp(0,-.06/S,sit);
    legs.forEach((l,i)=>{const s=i?1:-1;l.hip.rotation.x=lerp(sw*s,-1.5,sit);l.hip.rotation.z=lerp(0,s*.06,sit);l.knee.rotation.x=lerp(Math.max(0,-sw*s)*1.3,1.5-(S<.8?.25+.18*Math.sin(t*2.2+i*2):0),sit);
      if(body2.ride){l.hip.rotation.x=lerp(l.hip.rotation.x,-1.02,ride);l.hip.rotation.z=lerp(l.hip.rotation.z,s*.86,ride);l.knee.rotation.x=lerp(l.knee.rotation.x,.92,ride);l.knee.rotation.z=-s*.62*ride}else l.knee.rotation.z=0});
    const br=Math.sin(t*1.4+S*9)*.004;body.scale.set(1+br,1,1+br*2);body.rotation.x=lerp(.02,o.pose==='read'?.06:-.03,sit)+desk*.17+st.sleep*.05;
    const read=o.pose==='read'?1:0;
    arms.forEach((a,i)=>{const s=a.s,g=talk&&i===1?Math.max(0,Math.sin(t*2.3+S*5))*.35*talk:0;
      a.sh.rotation.x=lerp(-sw*s*.8,read?-.62:-.42-g*.5,Math.max(sit,read*.7));a.sh.rotation.z=lerp(s*.09,read?s*-.04:s*.10,sit);
      a.el.rotation.x=lerp(-.18,read?-1.15:-1.02-g,Math.max(sit,read*.7));a.el.rotation.z=lerp(0,-s*(read?.42:.48),sit)});
    if(desk>0)arms.forEach((a,i)=>{const w=i?0:Math.sin(t*7.3)*.02+Math.sin(t*3.1)*.03;a.sh.rotation.x=lerp(a.sh.rotation.x,-.62+w*.4,desk);a.sh.rotation.z=lerp(a.sh.rotation.z,a.s*.16,desk);a.el.rotation.x=lerp(a.el.rotation.x,-1.02+w,desk);a.el.rotation.z=lerp(a.el.rotation.z,-a.s*.62+w,desk)});
    if(ride>0)arms.forEach((a,i)=>{const w=Math.sin(t*1.7+i)*.03;a.sh.rotation.x=lerp(a.sh.rotation.x,-.80+w,ride);a.sh.rotation.z=lerp(a.sh.rotation.z,a.s*.06,ride);a.el.rotation.x=lerp(a.el.rotation.x,-.62,ride);a.el.rotation.z=lerp(a.el.rotation.z,-a.s*.22,ride)});
    if(cane){cane.position.set(lerp(.27,.10,sit),0,lerp(.12,.44,sit));if(!sit){arms[1].sh.rotation.x=-.42;arms[1].el.rotation.x=-.45}}
    only.forEach(e=>e.visible=e.userData.sitOnly?sit>.6:sit<.5);
    prop.visible=true;blob.position.set(0,.012,sit*.34);blob.scale.set(1,1+sit*.25,1);lap.visible=sit>.6&&!body2.ride;lap.position.set(0,SEAT/S+.004,0);
    /* head */
    let ty=0,tp=read&&sit>.5?.34:.03;if(target&&!st.sleepHold){wv.copy(target);head.parent.worldToLocal(wv);wv.sub(head.position);ty=clamp(Math.atan2(wv.x,wv.z),-1.15,1.15);tp=clamp(-Math.atan2(wv.y-.11,Math.hypot(wv.x,wv.z)),-.5,.5)}else if(body2.yaw!=null){ty=body2.yaw;tp=desk>.5&&Math.abs(ty)<.4?.36:body2.pitch}else if(!read)ty=Math.sin(t*.23+S*40)*.35*(1-st.sleep);
    if(st.sleep>.5){tp=.42+Math.sin(t*1.1)*.02;ty=.18}
    const k=1-Math.exp(-dt*5);st.yaw+=(ty-st.yaw)*k;st.pitch+=(tp-st.pitch)*k;head.rotation.set(st.pitch+(talk?Math.sin(t*5.1)*.018*talk:0),st.yaw*.85,st.sleep*.14);
    eyes.forEach(e=>{e.p.position.x=clamp(st.yaw*.15,-1,1)*.004;st.blink>0||0});
    st.blink-=dt;const bl=st.blink<0?1:0;if(st.blink<-.12)st.blink=1.8+Math.random()*3.5;const shut=Math.max(bl,st.sleep>.5?1:0);eyes.forEach(e=>{e.lid.rotation.x=lerp(o.lid==null?-.62:o.lid,.95,shut);e.g.scale.y=lerp(1,.5,shut)});
    const mt=talk?(.25+.75*Math.abs(Math.sin(t*13+Math.sin(t*7)*2)))*talk:0;st.mouth+=(mt-st.mouth)*Math.min(1,dt*22);mo.visible=st.mouth>.06;mo.scale.y=.12+st.mouth*.55;smile.visible=st.mouth<=.06;
    browG.position.y=st.mouth*.004;if(led)led.scale.y=.25+st.mouth*1.6}
  const face=[mo,smile,browG,...eyes.map(e=>e.lid)];let near=true;
  if(o.ghost)haunt(root);
  return{root,pose,st,head,look:body2,H:S,/* the joints, for emotes.js */bones:{hips,body,head,arms,legs,mo,smile,browG,eyes},headY:sit=>(lerp(LH,(SEAT+.055+body2.lift)/S,sit)+.565+.13*hs)*S,detail(n){if(n===near)return;near=n;face.forEach(e=>{if(!n)e.layers.disable(0);else e.layers.enable(0)})}}}
/* joins the parts of each limb into one mesh with the colours stored in it, so a person costs about 20 draw calls and not 60 */
function fuse(root,vm,keep){const groups=[];root.traverse(o=>{if(o.isGroup)groups.push(o)});groups.forEach(g=>{const ms=g.children.filter(e=>e.isMesh&&!keep.includes(e)&&!e.userData.standOnly&&!e.userData.sitOnly&&e.material.isMeshStandardMaterial&&!e.material.map&&!e.material.side);if(!ms.length)return;
  const gs=ms.map(e=>{e.updateMatrix();const q=e.geometry.index?e.geometry.toNonIndexed():e.geometry.clone();q.applyMatrix4(e.matrix);return[q,e.material.color,e.material.userData.k||0]}),n=gs.reduce((a,[q])=>a+q.attributes.position.count,0),p=new Float32Array(n*3),nr=new Float32Array(n*3),cl=new Float32Array(n*3),kd=new Float32Array(n);let i=0;
  gs.forEach(([q,c,kk])=>{kd.fill(kk,i,i+q.attributes.position.count);const k=q.attributes.position.count;p.set(q.attributes.position.array,i*3);nr.set(q.attributes.normal.array,i*3);for(let j=0;j<k;j++)cl.set([c.r,c.g,c.b],(i+j)*3);i+=k;q.dispose()});
  const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('normal',new T.BufferAttribute(nr,3));b.setAttribute('color',new T.BufferAttribute(cl,3));b.setAttribute('aT',new T.BufferAttribute(kd,1));ms.forEach(e=>{g.remove(e);e.geometry.dispose()});g.add(new T.Mesh(b,vm))})}
/* the stationmaster */
function cat(vm){const root=new T.Group(),b=new T.Group(),head=new T.Group(),tail=new T.Group(),or=K(M('#d98a3d',.85),2),wh=K(M('#f6efe2',.85),2),nv=M('#16213a',.6),gd=M('#e6bf56',.3),k=M('#1a1412',.3);root.add(b);
  const add=(p,g,m,x,y,z,sx,sy,sz)=>{const e=new T.Mesh(g,m);e.position.set(x,y,z);if(sx)e.scale.set(sx,sy,sz);p.add(e);return e},S=(r)=>new T.SphereGeometry(r,24,18);
  add(b,S(.14),or,0,.13,-.03,1,1,1.05);add(b,S(.10),or,0,.27,.03,.95,1.2,.9);add(b,S(.075),wh,0,.24,.08,.9,1.2,.7);[-1,1].forEach(s=>{add(b,new T.CapsuleGeometry(.027,.17,6,12),or,s*.05,.12,.12);add(b,S(.034),wh,s*.05,.025,.135,1,.75,1.2);add(b,S(.07),or,s*.10,.07,.02,.8,1,1.3)});
  add(b,new T.TorusGeometry(.072,.012,8,20),nv,0,.345,.04).rotation.x=Math.PI/2+.2;add(b,S(.017),gd,0,.325,.115);
  head.position.set(0,.40,.05);b.add(head);add(head,S(.105),or,0,.03,0,1.08,.92,.95);add(head,S(.05),wh,0,-.005,.075,1.15,.75,.7);[-1,1].forEach(s=>{const e=add(head,new T.ConeGeometry(.042,.075,4),or,s*.066,.125,-.005);e.rotation.z=-s*.25;add(head,S(.0175),k,s*.041,.042,.086,.85,1.15,.5);add(head,S(.0045),wh,s*.041+.005,.05,.0945);for(let i=-1;i<2;i++){const w=add(head,new T.CylinderGeometry(.0011,.0011,.09,4),wh,s*.085,-.004+i*.012,.083);w.rotation.z=Math.PI/2+s*i*.18}});add(head,S(.0085),M('#d9707a',.5),0,.015,.111);
  add(head,new T.CylinderGeometry(.062,.052,.036,24),nv,0,.135,.005);add(head,new T.CylinderGeometry(.051,.051,.018,24),k,0,.112,.007);const v=add(head,new T.CylinderGeometry(.048,.054,.006,20,1,false,-1.15,2.3),k,0,.104,.025);v.rotation.x=.2;add(head,S(.009),gd,0,.126,.060);
  tail.position.set(0,.06,-.15);b.add(tail);for(let i=0;i<9;i++)add(tail,S(.026-.001*i),i>6?wh:or,.012*i*i*.35,.012*i,-.02+.006*i-.03*Math.sin(i*.5));
  fuse(root,vm,[]);b.position.y=SEAT;const under=shade(.46,.46,.55);under.position.y=SEAT+.003;root.add(under);const st={yaw:0,pitch:0,sleep:0},wv=new T.Vector3();
  return{root,st,head,H:.3,headY:()=>.90,detail(){},pose(dt,t,sit,walk,talk,target){let ty=Math.sin(t*.4)*.4,tp=0;if(target){wv.copy(target);b.worldToLocal(wv);wv.sub(head.position);ty=clamp(Math.atan2(wv.x,wv.z),-1.2,1.2);tp=clamp(-Math.atan2(wv.y,Math.hypot(wv.x,wv.z)),-.7,.4)}const k=1-Math.exp(-dt*4);st.yaw+=(ty-st.yaw)*k;st.pitch+=(tp-st.pitch)*k;head.rotation.set(st.pitch,st.yaw,talk?Math.sin(t*3)*.05:0);tail.rotation.y=Math.sin(t*1.3)*.45;tail.rotation.z=Math.sin(t*.9)*.2;b.scale.y=1+Math.sin(t*1.8)*.008}}}
/* a ghost is see-through, and glows a little */
function haunt(root){const m=new Map();root.traverse(e=>{if(!e.isMesh||e.material.isMeshBasicMaterial)return;if(!m.has(e.material)){const a=e.material,q=a.clone();q.onBeforeCompile=a.onBeforeCompile;q.customProgramCacheKey=a.customProgramCacheKey;q.transparent=true;q.opacity=.5;q.emissive=C('#2f8f78');q.emissiveIntensity=.7;m.set(a,q)}e.material=m.get(e.material)})}
return{person,wears:true}};/* wears: person() can dress a rider from wardrobe.js */
window.P12Passengers.v=58;/* see metro.js */
})();
