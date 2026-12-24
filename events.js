/* Platform 12: city events. Every half hour something happens in the street, for everybody at the same moment: a snowstorm, a lantern
   festival, fireworks or a power cut.

   Nobody is asked when. when(ms) works out every event from the clock alone, and what happens inside one (each rocket, each gust, where the dragon
   is) follows from the event's number and the seconds since it began, so all riders see the same thing without a server or a database rule.
   What a rider does themselves (snowballs, their own rockets, lanterns and torch) stays on their own screen.

   Speed: the light, snow and darkness of an event are part of the city's shaders all the time (EV in city.js). What an event adds is a few instanced
   meshes that move on the graphics card. They are made one at a time in the minute before it starts, and their shaders are built in the background,
   so nothing stops when it begins. If frames get slow anyway, less() takes detail away before the picture gets blurrier.
   Limits that stay: no more than about two flashes a second and never the whole picture, no flashes, dragon or moving camera with reduced motion. */
(function(){
'use strict';
const VER=38,SLOT=1800,LEN=480,PREP=50,TAU=Math.PI*2;
const LIST=[
  {id:'snow',n:'Snowstorm',jp:'吹雪',c:'#a9d8ff',on:'Snow is burying the city',tip:'Click anywhere to throw a snowball. Aim for the snowman.',tap:'Tap anywhere to throw a snowball. Aim for the snowman.'},
  {id:'fest',n:'Lantern festival',jp:'灯籠祭り',c:'#ff9a4a',on:'A dragon is flying over the street',tip:'Move the mouse through the lanterns, and click to let one of your own go.',tap:'Tap the sky to let a lantern go.'},
  {id:'fire',n:'Fireworks',jp:'花火大会',c:'#ff6fa8',on:'Fireworks over the city',tip:'Click the sky to launch your own rocket.',tap:'Tap the sky to launch your own rocket.'},
  {id:'dark',n:'Blackout',jp:'大停電',c:'#8ea2ff',on:'The power is out and the stars are back',tip:'Your mouse is a torch. Look up for shooting stars.',tap:'Drag to move your torch. Look up for shooting stars.'}];
/* a number from 0 to 1 that is the same for everybody */
const hash=(a,b=0)=>{let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x7f4a7c15,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return((h^h>>>15)>>>0)/4294967296};
/* all four come round once in every two hours, in a new order each time, and never the same one twice in a row */
function bag(c){const l=[0,1,2,3];for(let i=3;i>0;i--){const j=Math.floor(hash(c,i)*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l}
function order(c){const l=bag(c);if(l[0]===bag(c-1)[3])[l[0],l[1]]=[l[1],l[0]];return l}
/* midnight in India at New Year is always fireworks, and longer */
function newYear(n){const d=new Date(n*SLOT*1000+198e5);return d.getUTCMonth()===0&&d.getUTCDate()===1&&d.getUTCHours()===0&&d.getUTCMinutes()===0}
function slot(n){const ny=newYear(n),e=LIST[ny?2:order(Math.floor(n/4))[(n%4+4)%4]];return{no:n,e,at:n*SLOT*1000,len:ny?900:LEN,ny}}
/* {e, no, at, len, t: seconds since it began (below 0 before), on} for the event that is on, or else the next one */
function when(ms){let s=slot(Math.floor(ms/1000/SLOT));let t=(ms-s.at)/1000;if(t>=s.len){s=slot(s.no+1);t=(ms-s.at)/1000}return{...s,t,on:t>=0}}
const next=(ms,k)=>{const w=when(ms);return Array.from({length:k},(_,i)=>i?slot(w.no+i):w)};

window.P12Events={LIST,SLOT,LEN,when,next,slot,attach:o=>attach(o)};
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
/* strength of the wind, 0 to 1, the same for everybody */
const gust=t=>cl(.42+.30*Math.sin(t*.23)+.22*Math.sin(t*.61+1.3)+.16*Math.sin(t*1.37+.4),0,1);

/* ================= the show ================= */
/* o: {T, sc, cam, C (from city.js), R: () => renderer or null, high: () => bool, reduce, audio: () => AudioContext or null, vol: () => 0..1} */
function attach(o){
const{T,sc,cam,C,reduce}=o,EV=C.EV,{uT,uN,uTint}=C,V=(x,y,z)=>new T.Vector3(x,y,z),U={uT,uN,uTint,...EV};
const O=new T.Object3D(),v1=V(),v2=V(),v3=V(),q1=new T.Quaternion();
let cur=null,detail=1,watch=false,wk=0,ptr={x:0,y:0,on:false},prev=0;
const made={},group=new T.Group(),NF=C.flakes.geometry.instanceCount;sc.add(group);
const add=(m,layer)=>{m.frustumCulled=false;m.userData.dyn=true;m.visible=false;if(layer)m.layers.set(1);group.add(m);return m};
const inst=(verts,index,n,attrs)=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(index);for(const k in attrs)g.setAttribute(k,new T.InstancedBufferAttribute(attrs[k][0],attrs[k][1]));g.instanceCount=n;return g};
const QUAD=[-1,-1,0,1,-1,0,1,1,0,-1,1,0],QI=[0,1,2,0,2,3];
const BILL='vec3 cr=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),cu=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);';

/* ---------- sound: everything is made here, there are no files ---------- */
const snd=(()=>{let ac=null,out=null,noise=null,wind=null,ring=[];
  const get=()=>{const a=o.audio();if(!a||a.state==='closed')return null;if(a!==ac){ac=a;out=a.createGain();const lim=a.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=8;lim.attack.value=.003;lim.release.value=.25;out.connect(lim).connect(a.destination);wind=null;
      noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    out.gain.value=o.vol();return o.vol()>0?a:null};
  function burst(t,{f=400,q=.7,type='lowpass',a=.01,d=.6,v=.3,to=0,pan=0}){const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain(),p=ac.createStereoPanner?ac.createStereoPanner():null;s.buffer=noise;fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);if(to)fl.frequency.exponentialRampToValueAtTime(to,t+d);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);s.connect(fl).connect(g);if(p){p.pan.value=cl(pan,-1,1);g.connect(p).connect(out)}else g.connect(out);s.start(t,Math.random()*1.5);s.stop(t+a+d+.05)}
  function tone(t,{f=440,to=0,d=.5,v=.1,type='sine',a=.008,vib=0}){const s=ac.createOscillator(),g=ac.createGain();s.type=type;s.frequency.setValueAtTime(f,t);if(to)s.frequency.exponentialRampToValueAtTime(to,t+d);if(vib){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=5.3;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(vib,t+d*.6);l.connect(lg).connect(s.detune);l.start(t);l.stop(t+d+.1)}
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);s.connect(g).connect(out);s.start(t);s.stop(t+a+d+.05)}
  return{get,
    /* sound is slower than light, so a burst is heard a moment after it is seen */
    boom(x,dist,big){if(!get())return;const t=ac.currentTime+cl(dist/343,0,1.2),k=big*cl(110/dist,.35,1.2),p=x/60;tone(t,{f:78,to:34,d:.7,v:.55*k});burst(t,{f:620,to:90,d:1.1,v:.50*k,pan:p});burst(t+.09,{f:260,to:60,d:1.9,v:.18*k,pan:-p})},
    crackle(x,dist){if(!get())return;const t=ac.currentTime+cl(dist/343,0,1.2);for(let i=0;i<22;i++)burst(t+.5+Math.random()*1.1,{f:3200+Math.random()*3000,type:'bandpass',q:2,a:.001,d:.018,v:.05+Math.random()*.06,pan:x/60+(Math.random()-.5)*.5})},
    rise(x,d){if(!get())return;const t=ac.currentTime;tone(t,{f:620,to:1750,d,v:.016,a:.1,vib:40});burst(t,{f:900,to:2600,type:'bandpass',q:3,a:.08,d,v:.03,pan:x/60})},
    wind(k){if(!get()){if(wind)wind.g.gain.value=0;return}if(!wind){if(k<=0)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;f.type='bandpass';f.Q.value=1.6;f2.type='lowpass';f2.frequency.value=1500;g.gain.value=0;s.connect(f).connect(f2).connect(g).connect(out);s.start();wind={f,g}}
      wind.g.gain.setTargetAtTime(k*.55,ac.currentTime,.5);wind.f.frequency.setTargetAtTime(240+k*620,ac.currentTime,.7)},
    puff(v=1){if(!get())return;const t=ac.currentTime;burst(t,{f:1500,to:300,d:.13,v:.22*v});tone(t,{f:150,to:70,d:.08,v:.16*v})},
    throw_(){if(!get())return;burst(ac.currentTime,{f:700,to:1600,type:'bandpass',q:1.2,a:.04,d:.14,v:.07})},
    taiko(t,v,hi){if(!get())return;t=Math.max(t,ac.currentTime);tone(t,{f:hi?170:98,to:hi?120:52,d:hi?.22:.55,v:v*(hi?.22:.42)});burst(t,{f:hi?1400:420,d:.07,v:v*.16})},
    flute(t,f,d,v){if(!get())return;tone(t,{f,d,v:.035*v,type:'triangle',a:.05,vib:22});tone(t,{f:f*2,d:d*.8,v:.008*v,a:.06,vib:22})},
    whoosh(k=1){if(!get())return;burst(ac.currentTime,{f:220,to:760,type:'bandpass',q:.9,a:1.1,d:1.6,v:.30*k})},
    clunk(k){if(!get())return;const t=ac.currentTime;tone(t,{f:64,to:38,d:.35,v:.34*k});burst(t,{f:900,to:160,d:.12,v:.22*k});tone(t+.01,{f:100,to:42,d:.9,v:.05*k,type:'sawtooth'})},
    down(){if(!get())return;const t=ac.currentTime;[220,331].forEach(f=>tone(t,{f,to:f/9,d:3.4,v:.05,type:'sawtooth',a:.05}))},
    up(){if(!get())return;const t=ac.currentTime;[55,82].forEach(f=>tone(t,{f,to:f*2,d:2.4,v:.05,type:'sawtooth',a:.8}))},
    chime(){if(!get())return;const t=ac.currentTime+.02;[659,988,1319].forEach((f,i)=>tone(t+i*.12,{f,d:.9,v:.03,type:'triangle'}))},
    ctx:()=>ac}})();

/* ---------- 1. fireworks ----------
   Every spark is a ribbon whose shader works out where the spark was at five moments just past, from the real path of a small
   burning thing: thrown out fast, braked by the air, then pulled down at a steady speed. Nothing is moved by the processor. */
const SH=16,OWN=2; /* rockets in the air at once; the last two places are for the rider's own */
function mkFire(){const N=o.high()?320:150,SEG=5,n=SH*N,p=[],id=[];for(let i=0;i<=SEG;i++){p.push(-1,i/SEG,0,1,i/SEG,0);if(i<SEG){const b=i*2;id.push(b,b+1,b+2,b+1,b+3,b+2)}}
  const D=new Float32Array(n*4),K=new Float32Array(n*3);for(let s=0;s<SH;s++)for(let i=0;i<N;i++){const j=s*N+i,y=1-2*(i+.5)/N,a=i*2.399963,r=Math.sqrt(1-y*y);D.set([Math.cos(a)*r,y,Math.sin(a)*r,hash(i,s+90)],j*4);K.set([s,i/N,hash(i,s+7)],j*3)}
  const g=inst(p,id,n,{iD:[D,4],iK:[K,3]}),A=()=>Array.from({length:SH},()=>new T.Vector4(0,-99,0,-99)),u={uP:{value:A()},uA:{value:A()},uB:{value:A()},uZ:{value:A()},uPic:{value:pictures()},uN};
  const PATH=`
  /* kind: 0 round, 1 willow, 2 palm, 3 ring with a heart of another colour, 4 crackling, 5 picture, 6 splits a second time */
  vec3 dirOf(int k,float f,float r,vec4 d,float sd,out float sp,out float dg){vec3 v=d.xyz;sp=1.;dg=1.55;
    if(k==0)sp=.94+.10*r;else if(k==1){sp=.62+.40*r;dg=1.15;}
    else if(k==2){float b=floor(f*11.);float a=b*2.39996+sd,y=1.-1.55*(b+.5)/11.;v=normalize(vec3(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y))+(d.xyz)*.085);sp=.55+.55*fract(f*11.);dg=1.25;}
    else if(k==3){if(f<.56){float a=f/.56*6.28318;v=vec3(cos(a),0.,sin(a));float c=cos(sd),s=sin(sd);v=vec3(v.x,v.y*.5+v.z*.86,v.z*.5);v=vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);sp=1.05;}else sp=.46;}
    else if(k==4)sp=.70+.35*r;
    else if(k==5){vec4 t=texture2D(uPic,vec2((f*${N}.+.5)/256.,(sd+.5)/4.));v=vec3(t.xy*2.-1.,(r-.5)*.05);sp=1.05;dg=2.0;}
    else if(k==6){sp=.60+.1*r;}
    return v;}
  vec3 fly(vec3 v,float sz,float dg,float t){float e=(1.-exp(-dg*t))/dg;return v*sz*dg*e+vec3(.35*t,-(t/dg-e/dg)*7.2,0.);}
  vec3 at(int k,vec4 P,vec4 Z,vec3 v,float sp,float dg,float t){
    if(k==6){vec3 gd=normalize(floor(v*1.6+.5)+vec3(.013,.021,.017));float t1=.80;vec3 a=P.xyz+fly(gd,Z.x*.78,1.55,min(t,t1));if(t>t1)a+=fly(v,Z.x*.42,2.3,t-t1)+vec3(0.,-3.*(t-t1),0.);return a;}
    return P.xyz+fly(v*sp,Z.x,dg,t);}`;
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:u,vertexShader:`attribute vec4 iD;attribute vec3 iK;uniform vec4 uP[${SH}],uA[${SH}],uB[${SH}],uZ[${SH}];uniform sampler2D uPic;varying vec3 vC;varying float vX;`+PATH+`
  void main(){int s=int(iK.x+.5);vec4 P=uP[s],A=uA[s],B=uB[s],Z=uZ[s];int k=int(Z.y+.5);float t=P.w,f=iK.y,r=iK.z;gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0.);vX=position.x;
   float life=Z.w*(.78+.30*iD.w);if(t<-1.5||t>life)return;vec3 q0,q1;float br;vec3 col;float w=1.;float u=position.y;
   if(t<0.){/* the way up: a bright head that sheds sparks, which fall behind and go out */
     if(f>.34)return;float ts=-1.5+1.5*f/.34;float age=t-ts;if(age<0.||age>.55)return;float h=1.+ts/1.5;h=1.-(1.-h)*(1.-h);vec3 lo=vec3(P.x*.90,6.,P.z);vec3 b=mix(lo,P.xyz,h);b+=vec3((r-.5)*3.*age,-age*age*9.,(iD.w-.5)*3.*age);b.x+=sin(ts*9.+Z.z)*.35;
     q0=b;q1=b-vec3(0.,.9+2.2*(1.-h),0.);col=mix(vec3(1.,.62,.28),A.rgb,.25);br=1.7*(1.-age/.55);w=.55;vec3 pp=mix(q0,q1,u);vec4 c0=viewMatrix*vec4(pp,1.);c0.x+=position.x*max(.10,-c0.z*.0011)*w;gl_Position=projectionMatrix*c0;vC=col*br*(1.-u);return;}
   float sp,dg;vec3 v=dirOf(k,f,r,iD,Z.z,sp,dg);if(k==5&&f*${N}.>${Math.min(N,200)}.)return;
   float tr=k==1?.95:k==2?.60:k==5?.16:k==6?.40:.50;tr*=min(1.,t*3.);float ta=max(t-u*tr,0.),tb=max(ta-.03,0.);q0=at(k,P,Z,v,sp,dg,ta);q1=at(k,P,Z,v,sp,dg,tb+(ta<.03?.0:0.));
   vec4 c0=viewMatrix*vec4(q0,1.),c1=viewMatrix*vec4(q1+vec3(0.,.001,0.),1.);vec2 d=c0.xy/-c0.z-c1.xy/-c1.z;float dl=length(d);vec2 nr=dl>1e-6?vec2(-d.y,d.x)/dl:vec2(1.,0.);
   float g=t/life;col=mix(A.rgb,B.rgb,smoothstep(.22,.55,k==3?(f<.56?0.:1.):k==1?0.:g));col=mix(vec3(1.,.93,.80),col*col*(1.+.25*col),smoothstep(.0,.16,t));
   br=(1.-smoothstep(.62,1.,g))*mix(7.5,4.6,smoothstep(0.,.40,t));
   float tw=.5+.5*sin(uP[s].w*(26.+20.*r)+r*90.);if(k==4){float z=smoothstep(.42,.55,g);br*=mix(1.,3.2*step(.72,tw),z);col=mix(col,vec3(1.,.95,.82),z);}else br*=mix(1.,.45+.8*tw,smoothstep(.45,.8,g));
   if(k==1){col=mix(col,vec3(1.,.50,.16),.55*u);br*=.75;}w=(k==2?1.7:1.)*(1.-.75*u);
   c0.xy+=nr*position.x*max(.15,-c0.z*.00150)*w;gl_Position=projectionMatrix*c0;vC=col*br*pow(1.-u,1.5)*B.w;}`,
  fragmentShader:'varying vec3 vC;varying float vX;void main(){float a=1.-abs(vX);gl_FragColor=vec4(vC*(a*a*1.6+.15*a),1.);}'});
  const mesh=add(new T.Mesh(g,m));mesh.renderOrder=3;
  /* smoke that drifts away, lit by its own burst */
  const S=new Float32Array(SH*2);for(let i=0;i<SH*2;i++)S[i]=i;const sm=add(new T.Mesh(inst(QUAD,QI,SH*2,{iS:[S,1]}),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...u,uT},vertexShader:`attribute float iS;uniform vec4 uP[${SH}],uA[${SH}],uZ[${SH}];varying vec2 vQ;varying vec4 vC;void main(){int s=int(mod(iS,${SH}.)+.5);vec4 P=uP[s];float t=P.w,b=step(${SH}.-.5,iS);gl_Position=vec4(2.,2.,2.,1.);if(t<.12||t>5.)return;float R=uZ[s].x*(.30+.26*sqrt(t));vec3 c=P.xyz+vec3(1.3*t+(b-.5)*R,-1.1*t+(b-.5)*R*.5,-3.);`+BILL+`vQ=position.xy;vC=vec4(uA[s].rgb*(.030+.30*exp(-t*2.6))+.006,.20*smoothstep(.1,.6,t)*(1.-smoothstep(1.8,5.,t)));vC.a+=b*.0001;gl_Position=projectionMatrix*viewMatrix*vec4(c+(cr*position.x+cu*position.y)*R,1.);}`,
    fragmentShader:'uniform sampler2D uN;uniform float uT;varying vec2 vQ;varying vec4 vC;void main(){float r=dot(vQ,vQ);if(r>1.)discard;float n=texture2D(uN,vQ*.17+vC.rg*.02+uT*.004).r;gl_FragColor=vec4(vC.rgb,vC.a*(1.-r)*smoothstep(.25,.75,n));}'})));sm.renderOrder=2;
  /* the rest of the city, seen only from up on the roof */
  const nb=760,I=new Float32Array(nb*4),J=new Float32Array(nb*2);let k=0;for(let i=0;k<nb&&i<9000;i++){const x=(hash(i,1)-.5)*620,z=60-hash(i,2)*430;if(Math.abs(x)<27&&z>-262)continue;const far=Math.hypot(x,z);if(far>400)continue;const ce=hash(i,3);I.set([x,z,6+hash(i,4)*7,Math.hypot(x,z-30)<150?7+hash(i,5)*20:ce>.955?56+hash(i,5)*56:ce>.80?26+hash(i,5)*24:8+hash(i,5)*20],k*4);J.set([6+hash(i,6)*8,hash(i,7)],k*2);k++}
  const bx=new T.BoxGeometry(2,1,2),bg=new T.InstancedBufferGeometry();bg.setAttribute('position',bx.attributes.position);bg.setAttribute('normal',bx.attributes.normal);bg.setIndex(bx.index);bg.setAttribute('iB',new T.InstancedBufferAttribute(I,4));bg.setAttribute('iE',new T.InstancedBufferAttribute(J,2));bg.instanceCount=k;
  const town=add(new T.Mesh(bg,new T.ShaderMaterial({uniforms:U,vertexShader:'attribute vec4 iB;attribute vec2 iE;varying vec3 vWP,vN;flat varying vec2 vS;void main(){vWP=vec3(iB.x+position.x*iB.z,(position.y+.5)*iB.w,iB.y+position.z*iE.x);vN=normal;vS=vec2(iE.y,iB.w);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}',
    fragmentShader:'varying vec3 vWP,vN;flat varying vec2 vS;'+C.STREET+`void main(){vec3 c=vec3(.014,.015,.018)*(.7+vS.x);vec2 q=vec2(abs(vN.x)>.5?vWP.z:vWP.x,vWP.y);
     if(abs(vN.y)<.5){vec2 t=q/vec2(1.9,3.1);vec2 w=fwidth(t);vec2 id=floor(t),f=fract(t);float h=h21(id+vS.x*91.),on=step(.66+.2*vS.x,h);float wn=smoothstep(.12-w.x,.12+w.x,f.x)*(1.-smoothstep(.86-w.x,.86+w.x,f.x))*smoothstep(.25-w.y,.25+w.y,f.y)*(1.-smoothstep(.85-w.y,.85+w.y,f.y));float fd=clamp(1.6-max(w.x,w.y)*1.8,0.,1.);
       vec3 tn=h>.93?vec3(.72,.88,1.):h>.80?vec3(1.,.86,.62):vec3(1.,.66,.34);c+=tn*mix(.075,on*wn*(.10+.34*fract(h*37.)),fd)*step(q.y,vS.y-1.);c+=vec3(.9,.45,.18)*.20*exp(-q.y*.13);}
     else{float e=texture2D(uN,vWP.xz*.09).r;c*=.6+.8*e;}
     c+=(.05+.05*vS.x)*uFw*(.25+.75*max(dot(vN,uFd),0.));if(vS.y>68.&&vWP.y>vS.y-1.&&abs(fract(q.x/7.)-.5)<.07)c+=vec3(1.,.05,.03)*(.55+.45*sin(uT*1.4+vS.x*40.))*1.5;gl_FragColor=vec4(haze(c,vWP),1.);}`})));town.renderOrder=-1;
  /* streets between those buildings: a dark floor with lines of traffic light */
  const fl=add(new T.Mesh(new T.PlaneGeometry(900,900),new T.ShaderMaterial({uniforms:U,vertexShader:'varying vec3 vWP;void main(){vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}',fragmentShader:'varying vec3 vWP;'+C.STREET+'void main(){vec2 q=vWP.xz;vec2 l=abs(fract(q/vec2(38.,46.))-.5);float a=exp(-pow((.5-l.x)*38.,2.)*.05)+exp(-pow((.5-l.y)*46.,2.)*.05);vec3 c=vec3(.012)+vec3(1.,.58,.26)*a*.075*(.6+.8*texture2D(uN,q*.02).r);gl_FragColor=vec4(haze(c,vWP),1.);}'})));fl.rotation.x=-Math.PI/2;fl.position.y=-.4;
  return{list:[mesh,sm,town,fl],u,mesh,sm,town,fl,free:0,own:0,on:Array(SH).fill(null)}}
/* the pictures rockets can draw: 12, a heart, a star and a train */
function pictures(){const d=new Uint8Array(256*4*4),c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d',{willReadFrequently:true});
  const draw=[()=>{x.font='700 74px "IBM Plex Sans",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('12',48,52)},
    ()=>{x.lineWidth=9;x.beginPath();for(let i=0;i<=60;i++){const t=i/60*TAU,X=48+2.45*16*Math.sin(t)**3,Y=44-2.45*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));i?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke()},
    ()=>{x.lineWidth=8;x.beginPath();for(let i=0;i<=10;i++){const a=i/10*TAU-Math.PI/2,r=i%2?19:43;x[i?'lineTo':'moveTo'](48+Math.cos(a)*r,50+Math.sin(a)*r)}x.stroke()},
    ()=>{x.lineWidth=6;x.beginPath();x.moveTo(24,74);x.lineTo(24,24);x.quadraticCurveTo(24,12,48,12);x.quadraticCurveTo(72,12,72,24);x.lineTo(72,74);x.closePath();x.stroke();x.strokeRect(34,26,28,20);x.fillRect(31,57,9,8);x.fillRect(56,57,9,8);x.beginPath();x.moveTo(30,78);x.lineTo(20,90);x.moveTo(66,78);x.lineTo(76,90);x.stroke()}];
  const NP=Math.min(o.high()?320:150,200);
  draw.forEach((f,r)=>{x.fillStyle='#000';x.fillRect(0,0,96,96);x.fillStyle=x.strokeStyle='#fff';f();const a=x.getImageData(0,0,96,96).data,pt=[];for(let i=0;i<96*96;i++)if(a[i*4]>127)pt.push([i%96,i/96|0]);
    /* spread them out evenly: each new point is the one farthest from those already taken */
    const far=new Float32Array(pt.length).fill(1e9);let b=0;for(let k=0;k<NP;k++){const[X,Y]=pt[b]||[48,48];d.set([X/96*255,(1-Y/96)*255,0,255],(r*256+k)*4);let m=-1;for(let i=0;i<pt.length;i++){const e=(pt[i][0]-X)**2+(pt[i][1]-Y)**2;if(e<far[i])far[i]=e;if(far[i]>m){m=far[i];b=i}}}});
  const t=new T.DataTexture(d,256,4,T.RGBAFormat);t.needsUpdate=true;return t}
const COL=[[1,.16,.10],[1,.50,.10],[1,.66,.24],[.25,1,.35],[.20,.62,1],[.45,.30,1],[1,.28,.72],[.30,1,.92],[1,.94,.82]];
/* the order of the show, the same for everybody */
function script(ev){const L=[],end=ev.len-14,fin=end-46,h=(i,k)=>hash(ev.no*131+i,k);let t=5,i=0;
  const put=(t,x,y,z,k,a,b,size,life,sd=0)=>L.push({t,p:[x,y,z],k,a:COL[a],b:COL[b],size,life,sd});
  if(ev.ny)for(let j=0;j<3;j++)put(2+j*1.1,(j-1)*30,84,-150,5,j===1?2:4,j===1?2:4,24,3.6,0);
  while(t<fin){const r=h(i,1),z=-112-h(i,2)*34,y=i%3===0?62+h(i,3)*20:80+h(i,3)*36,x=i%3===0?(h(i,4)-.5)*8:(h(i,4)<.5?-1:1)*(16+h(i,4)*62),a=Math.floor(h(i,5)*9),b=Math.floor(h(i,6)*9);
    if(i%9===5)put(t,(h(i,4)-.5)*10,78,-150,5,Math.floor(h(i,5)*8),2,21,3.5,Math.floor(h(i,7)*4));
    else if(r<.30)put(t,x,y,z,0,a,b,24+h(i,8)*10,2.9);else if(r<.46){put(t,x,y+8,z,1,2,2,25,5)}else if(r<.60)put(t,x,y,z,3,a,b,26,3,h(i,9)*3);
    else if(r<.72)put(t,x,y,z,4,a,8,24,3.3);else if(r<.84)put(t,x,y,z,6,a,b,30,3.2);else if(r<.92)put(t,x,y,z,2,a,a,30,3.2,h(i,9)*6);
    else{put(t,-34,72,-150,0,a,b,22,2.8);put(t,34,72,-150,0,a,b,22,2.8)}
    t+=.62+h(i,10)*1.0;i++}
  /* the last 46 seconds: closer and closer, then gold from one side of the sky to the other */
  for(let j=0;t<end-9;j++,i++){const x=Math.sin(j*1.7)*52,k=[0,6,3,4,0,2][j%6];put(t,x,72+h(i,3)*42,-118-h(i,2)*34,k,j%8,(j+3)%9,25+h(i,8)*8,2.7,h(i,9)*3);t+=.5}
  for(let j=0;j<7;j++)put(end-8+j*.55,(j%2?1:-1)*Math.ceil(j/2)*21,100+(j%3)*7,-130,1,2,2,31,5.6);
  return L.sort((a,b)=>a.t-b.t)}
let show=null,showNo=-1;const lit=[0,0,0];
function fire(f,ev,t,dt,k){if(showNo!==ev.no||!show){show=script(ev);showNo=ev.no;f.on.fill(null);f.free=0;for(f.next=0;f.next<show.length&&show[f.next].t<t-.4;f.next++);}
  while(f.next<show.length&&show[f.next].t-1.5<=t){const s=show[f.next++];const i=f.free;f.free=(i+1)%(SH-OWN);f.on[i]={...s};if(t-s.t<-.6)snd.rise(s.p[0],1.3)}
  let r=0,g=0,b=0,w=0;const d=v1.set(0,0,0);
  for(let i=0;i<SH;i++){const s=f.on[i],P=f.u.uP.value[i];if(!s){P.w=-99;continue}const a=t-s.t;if(a>s.life+1){f.on[i]=null;P.w=-99;continue}
    P.set(...s.p,a);f.u.uA.value[i].set(...s.a,1);f.u.uB.value[i].set(...s.b,1);f.u.uZ.value[i].set(s.size*1.5,s.k,s.sd,s.life);
    if(a>=0&&!s.said){s.said=true;v2.set(...s.p);const D=v2.distanceTo(cam.position);if(a<.5){snd.boom(s.p[0]-cam.position.x,D,s.size/28);if(s.k===4)snd.crackle(s.p[0],D)}}
    if(a>0){const e=Math.exp(-a*1.7)*s.size/26*(s.k===1?.8:1);r+=s.a[0]*e;g+=s.a[1]*e;b+=s.a[2]*e;w+=e;d.x+=s.p[0]*e;d.y+=s.p[1]*e;d.z+=(s.p[2]+40)*e}}
  /* the light on the street swells and fades instead of flashing, however many burst together */
  const q=1-Math.exp(-dt*4.5),lim=reduce?.05:.42/Math.max(1,w);lit[0]+=(r*lim-lit[0])*q;lit[1]+=(g*lim-lit[1])*q;lit[2]+=(b*lim-lit[2])*q;EV.uFw.value.set(lit[0],lit[1],lit[2]);if(w>.02)EV.uFd.value.lerp(d.normalize(),q).normalize();
  EV.uClr.value=k;EV.uStar.value=k*.16;const hi=cam.position.y>14;f.town.visible=f.fl.visible=hi;f.mesh.visible=true;f.sm.visible=detail>.45}

/* ---------- 2. lantern festival ---------- */
/* the dragon's way through the air, u = metres flown. It has to stay right of the railway, left of the signs and above the wires */
const DRL=36,PATHG=`vec3 dp(float u){return vec3(1.9+2.9*sin(u*.118)+.5*sin(u*.31),12.6+1.15*sin(u*.171+1.)+.45*sin(u*.39),-205.+u);}
  mat3 dframe(float u){vec3 f=normalize(dp(u+.35)-dp(u-.35));vec3 r=normalize(cross(vec3(0.,1.,0.),f));return mat3(r,cross(f,r),f);}`;
const dp=u=>v3.set(1.9+2.9*Math.sin(u*.118)+.5*Math.sin(u*.31),12.6+1.15*Math.sin(u*.171+1)+.45*Math.sin(u*.39),-205+u);
function mkFest(){const f={list:[]},hi=o.high();
  /* strings of paper lanterns: chains of points that keep their distance, moved by gravity, wind, trains, the dragon and the mouse */
  const Z=[8,0,-8,-16,-24,-32,-40,-52,-66],ST=9;f.st=Z.map((z,s)=>{const p=[];for(let i=0;i<=ST;i++){const k=i/ST,x=-4.35+k*12.7,y=7.1-Math.sin(k*Math.PI)*1.15+(s%2?.25:0);p.push({x,y,z,ox:x,oy:y,oz:z,fix:i===0||i===ST})}return{z,p,len:Math.hypot(12.7/ST,.36)*1.035}});
  const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,512,128);x.fillStyle='#000';x.font='900 84px "IBM Plex Sans JP","Noto Sans JP",sans-serif';x.textAlign='center';x.textBaseline='middle';['祭','十','灯','二'].forEach((ch,i)=>x.fillText(ch,64+i*128,68));const kan=new T.CanvasTexture(c);window.P12GL.keep(kan);
  const pr=[[.10,-.34],[.115,-.34],[.115,-.30],[.20,-.26],[.265,-.15],[.285,0],[.265,.15],[.20,.26],[.115,.30],[.115,.34],[.0,.34]].map(a=>new T.Vector2(a[0],a[1])),lg=new T.LatheGeometry(pr,hi?14:9);
  const NL=f.st.length*(ST-1),lm=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,uK:{value:kan},uOn:f.uOn={value:0}},vertexShader:'attribute float iC;varying vec3 vO,vWP,vN;varying float vC;void main(){vO=position;vC=iC;vN=mat3(instanceMatrix)*normal;vec4 p=instanceMatrix*vec4(position,1.);vWP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:'uniform sampler2D uK;uniform float uOn;varying vec3 vO,vWP,vN;varying float vC;'+C.STREET+`void main(){float cap=step(.295,abs(vO.y));float a=atan(vO.x,vO.z);float rib=.5+.5*cos(vO.y*78.);vec3 pc=vC<.62?vec3(1.,.085,.02):vC<.8?vec3(1.,.42,.12):vec3(1.,.20,.04);
      float gl=(.62+.5*exp(-pow((vO.y+.06)*5.,2.)))*(.80+.20*rib)*(.93+.07*sin(uT*9.+vC*70.)*sin(uT*5.3+vC*31.));vec3 v=normalize(cameraPosition-vWP);gl*=.34+.80*pow(abs(dot(normalize(vN),v)),1.4);
      vec2 k=vec2(a/1.05+.5,vO.y/.44+.5);float in0=step(0.,k.x)*step(k.x,1.)*step(0.,k.y)*step(k.y,1.);float ink=1.-texture2D(uK,vec2((k.x+floor(fract(vC*37.)*4.))*.25,k.y)).r;gl*=1.-.86*ink*in0;
      vec3 c=mix(pc*gl*1.02*uOn+pc*.05*streetE(vWP,vec3(0.,0.,1.)),vec3(.012)+streetE(vWP,vec3(0.,1.,0.))*.03,cap);gl_FragColor=vec4(haze(c,vWP),1.);}`});
  const ic=new Float32Array(NL);for(let i=0;i<NL;i++)ic[i]=hash(i,55);lg.setAttribute('iC',new T.InstancedBufferAttribute(ic,1));f.lan=add(new T.InstancedMesh(lg,lm,NL));f.lan.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const rp=new Float32Array(f.st.length*ST*6),rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rp,3).setUsage(T.DynamicDrawUsage));f.rope=add(new T.LineSegments(rg,new T.LineBasicMaterial({color:0x1a100a})),true);
  /* lanterns that fly: warm air carries them up while the wind takes them along */
  const NS=hi?380:150,own=8,A=new Float32Array((NS+own)*4);for(let i=0;i<NS;i++)A.set([(hash(i,61)*13)-5.2,hash(i,62)*68,-6-hash(i,63)*150,hash(i,64)],i*4);for(let i=0;i<own;i++)A.set([0,-999,0,hash(i,65)],(NS+i)*4);
  const sg=new T.CylinderGeometry(.30,.21,.68,8,3,true),ig=new T.InstancedBufferGeometry();['position','normal'].forEach(k=>ig.setAttribute(k,sg.attributes[k]));ig.setIndex(sg.index);ig.setAttribute('iA',f.iA=new T.InstancedBufferAttribute(A,4));ig.instanceCount=NS+own;f.NS=NS;f.ownN=0;
  f.fly=add(new T.Mesh(ig,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,uE:f.uE={value:0},uOn:f.uOn},vertexShader:'attribute vec4 iA;uniform float uE,uOn;varying vec3 vWP;varying float vY,vF,vR;uniform float uT;'+`void main(){float own=step(9000.,iA.y);float t=own>.5?uE-(iA.y-10000.):mod(uE+iA.y,68.);gl_Position=vec4(2.,2.,2.,1.);if(t<0.||t>68.||uE<iA.w*24.-own*99.)return;float ph=iA.w*50.;
      float y=(own>.5?0.:1.2)+t*(.75+.25*iA.w)+t*t*.006;vec3 c=vec3(iA.x+sin(t*.22+ph)*.9*min(1.,t*.1)+t*t*.0016,y,iA.z+cos(t*.19+ph)*.7);if(own>.5){c.y+=iA.w*3.+1.;}float a=sin(t*.7+ph)*.16,b=cos(t*.55+ph)*.13;vec3 p=position*(own>.5?.75:1.)*smoothstep(0.,1.5,t+own*1.);p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;p.zy=mat2(cos(b),sin(b),-sin(b),cos(b))*p.zy;
      vWP=c+p;vY=position.y/.68+.5;vF=smoothstep(68.,54.,t);vR=iA.w;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
    fragmentShader:'uniform float uOn;varying vec3 vWP;varying float vY,vF,vR;'+C.STREET+'void main(){float fk=.88+.12*sin(uT*8.+vR*90.)*sin(uT*4.7+vR*40.);vec3 c=mix(vec3(1.,.72,.30)*2.3,vec3(1.,.26,.06)*.55,smoothstep(0.,.85,vY));gl_FragColor=vec4(haze(c*fk*vF*uOn,mix(vWP,cameraPosition,.45)),1.);}'})));
  /* the dragon: a paper body on ribs with a light inside. The shader bends one straight tube along the path, so it costs nothing to move */
  const RI=hi?16:10,LN=hi?190:110,P=[],E=[],I=[];for(let i=0;i<=LN;i++)for(let j=0;j<=RI;j++){const a=j/RI*TAU;P.push(Math.cos(a),Math.sin(a),i/LN);E.push(0)}
  for(let i=0;i<LN;i++)for(let j=0;j<RI;j++){const a=i*(RI+1)+j,b=a+RI+1;I.push(a,a+1,b,a+1,b+1,b)}
  /* spines on the back, a pair of trailing fins, four legs with claws of ribbon */
  let b=P.length/3;const tri=(q,e)=>{q.forEach(a=>{P.push(...a);E.push(e)});I.push(b,b+1,b+2);b+=3};for(let i=0;i<72;i++){const s=(i+.5)/74+.012;tri([[-.0,.92,s-.008],[0,.92,s+.008],[0,1.75-.3*(i%2),s+.016]],1)}
  [.20,.24,.56,.60].forEach((s,k)=>[-1,1].forEach(d=>{for(let i=0;i<5;i++)tri([[d*.75,-.45,s-.012+i*.005],[d*.75,-.45,s+.002+i*.005],[d*(1.9+.25*i),-1.5-.28*Math.abs(i-2),s+.02+i*.009]],2)}));for(let i=0;i<9;i++){const a=(i-4)*.33;tri([[0,.1,.985],[0,-.1,.985],[Math.sin(a)*3.4,Math.cos(a)*2.4,1.075-.012*Math.abs(i-4)]],3)}
  const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(P,3));bg.setAttribute('aE',new T.Float32BufferAttribute(E,1));bg.setIndex(I);f.uD={value:-999};
  const DU={...U,uD:f.uD,uOn:f.uOn};
  f.body=add(new T.Mesh(bg,new T.ShaderMaterial({side:T.DoubleSide,uniforms:DU,vertexShader:'attribute float aE;uniform float uD,uT;varying vec3 vP,vWP,vN;varying float vE;'+PATHG+`void main(){float s=position.z;float u=uD-1.1-s*${DRL}.;float r=.62*smoothstep(-.03,.10,s)*(1.-.86*smoothstep(.45,1.,s))+.05;r*=1.+.05*cos(s*${(DRL/.55).toFixed(1)}*6.28318);mat3 m=dframe(u);vec2 q=position.xy;if(aE>.5)q.x+=(aE>2.5?.5:.18)*sin(uT*7.-s*60.+position.y*2.)*(aE<1.5?.5:1.);if(aE>1.5)r=max(r,.34);
      vN=m*vec3(position.xy,0.);vWP=dp(u)+m*vec3(q*r,0.);vP=position;vE=aE;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);if(uD<0.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:'uniform float uOn;varying vec3 vP,vWP,vN;varying float vE;'+C.STREET+`void main(){vec3 c;if(vE>.5){c=vE<1.5?mix(vec3(1.,.55,.10),vec3(1.,.12,.03),clamp(vP.y-.8,0.,1.))*.8:vec3(1.,.36,.05)*.75;}
      else{float a=atan(vP.x,vP.y);vec2 g=vec2(a*2.546,vP.z*${(DRL/.36).toFixed(1)});g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g);float sc=length(vec2(f.x-.5,(1.-f.y)*.85));float ed=smoothstep(.50,.42,sc);float h=h21(floor(g));float bl=smoothstep(-.35,-.62,vP.y);
        vec3 red=mix(vec3(.80,.018,.008),vec3(.95,.06,.012),h),gold=vec3(1.,.38,.045);c=mix(gold*.95,red*(.40+.55*(1.-sc)),ed);float rb=.5+.5*cos(vP.z*${(DRL/.55).toFixed(1)}*6.28318);c*=.72+.45*rb;
        vec3 by=vec3(1.,.50,.13)*(.20+.62*smoothstep(.1,.95,fract(vP.z*${(DRL/.36).toFixed(1)})));c=mix(c,by*1.2,bl);float run=fract(vP.z*3.-uT*.55);c*=1.+1.4*exp(-pow((run-.5)*7.,2.));vec3 v=normalize(cameraPosition-vWP);c*=.16+.74*pow(abs(dot(normalize(vN),v)),1.3);}
      gl_FragColor=vec4(haze(c*uOn,mix(vWP,cameraPosition,.3)),1.);}`})));f.body.frustumCulled=false;
  f.head=add(new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({side:T.DoubleSide,uniforms:DU,vertexShader:'attribute float aP;uniform float uD,uT;varying vec3 vO,vN,vWP;varying float vR;'+PATHG+`void main(){mat3 m=dframe(uD);vec3 p=position;float jaw=.10+.10*sin(uT*1.9);if(aP>2.5&&aP<3.5){float k=jaw*smoothstep(-.1,.5,p.z);p.y-=k*(p.z+.2);}
      if(aP>5.5){float k=max(0.,length(position-vec3(0.,.1,.2))-.5);p.x+=sin(uT*4.5-k*3.+position.y*2.)*.16*k;p.y+=cos(uT*3.8-k*2.6)*.13*k;}float nod=.10*sin(uT*1.3);p.yz=mat2(cos(nod),sin(nod),-sin(nod),cos(nod))*p.yz;p*=1.32;vO=position;vN=m*normal;vWP=dp(uD)+m*p;vR=aP;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);if(uD<0.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:'uniform float uOn;varying vec3 vO,vN,vWP;varying float vR;'+C.STREET+`void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vWP);float f=abs(dot(n,v));vec3 red=vec3(.85,.022,.008),gold=vec3(1.,.40,.05),c;int r=int(vR+.5);
      if(r==0||r==3){vec2 g=vec2(vO.x*9.+vO.y*3.,vO.z*9.);g.x+=.5*mod(floor(g.y),2.);vec2 q=fract(g)-.5;float ed=smoothstep(.52,.36,length(q));c=mix(gold*.95,red*.95,ed);if(r==3||vO.y<-.12)c=mix(c,vec3(1.,.44,.10),.45);if(r==3&&n.y>.3||r==0&&n.y<-.5&&vO.z>.1)c=vec3(.42,.02,.02);}
      else if(r==1)c=gold*1.05;else if(r==2)c=mix(vec3(1.,.90,.62),gold,clamp(-vO.z*1.2,0.,1.))*1.15;else if(r==4)c=vec3(1.,.95,.82)*1.25;else if(r==5){float p=length(vec2(vO.y-.300,vO.z-.335));c=p<.040?vec3(.02):vec3(.55,1.,.35)*2.6;}else c=mix(vec3(1.,.16,.02),vec3(1.,.50,.08),fract(vO.y*7.))*.85;
      c*=.18+.80*f;c+=gold*.35*pow(1.-f,3.);gl_FragColor=vec4(haze(c*uOn,mix(vWP,cameraPosition,.3)),1.);}`})));
  f.head.geometry.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,0,0,0,0,0],3));f.ready=false;
  fetch('events/dragon.bin?v='+VER).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{f.head.geometry=headFile(b);f.ready=true}).catch(()=>{delete made.fest});
  f.list=[f.lan,f.rope,f.fly,f.body,f.head];return f}
/* The dragon's head takes half a second to work out, so it was done once and kept in events/dragon.bin (window.P12Events.head makes it again) */
function headFile(b){const h=new Uint32Array(b,0,2),n=h[0],m=h[1],q=new Int16Array(b,8,n*3),P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=q[i]/16000;const o1=8+n*6+(n*6%4),I=new Uint16Array(b,o1,m),o2=o1+m*2,N=new Int8Array(b,o2,n*3),A=new Uint8Array(b,o2+n*3,n);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3,true));g.setAttribute('aP',new T.BufferAttribute(A,1));g.setIndex(new T.BufferAttribute(I,1));return g}
window.P12Events.head=()=>{const g=headGeo(true),P=g.attributes.position.array,N=g.attributes.normal.array,A=g.attributes.aP.array,I=g.index.array,n=A.length,o1=8+n*6+(n*6%4),b=new ArrayBuffer(o1+I.length*2+n*4);new Uint32Array(b,0,2).set([n,I.length]);new Int16Array(b,8,n*3).set(Array.from(P,x=>Math.round(x*16000)));new Uint16Array(b,o1,I.length).set(I);new Int8Array(b,o1+I.length*2,n*3).set(Array.from(N,x=>Math.round(x*127)));new Uint8Array(b,o1+I.length*2+n*3,n).set(A);return b};
function headGeo(hi){const{mesher,sEll,sCone,smin,smax}=C,parts=(x,y,z)=>{const ax=Math.abs(x);
    let sk=sEll(x,y-.10,z+.05,.40,.36,.52);sk=smin(sk,sEll(x,y-.02,z-.55,.26,.19,.46),.16);sk=smin(sk,sEll(ax-.13,y-.13,z-.93,.095,.085,.10),.07);sk=smin(sk,sEll(ax-.22,y-.40,z-.27,.13,.075,.17),.08);sk=smax(sk,-sEll(ax-.31,y-.29,z-.36,.11,.095,.10),.03);sk=smax(sk,-(y+.115+Math.max(0,.1-z)*.7),.05);
    const br=Math.min(sCone(ax,y,z,[.17,.47,.40],[.42,.62,.02],.055,.02),sEll(x,y-.36,z-.62,.06,.07,.16));
    const ho=Math.min(sCone(ax,y,z,[.20,.40,.0],[.34,.78,-.38],.085,.060),sCone(ax,y,z,[.34,.78,-.38],[.30,1.12,-.86],.060,.016),sCone(ax,y,z,[.335,.76,-.35],[.56,.98,-.42],.045,.012));
    let jw=sEll(x,y+.24,z-.34,.235,.095,.56);jw=smax(jw,y+.20,.03);
    const te=Math.min(sCone(ax,y,z,[.165,-.09,.80],[.170,-.27,.83],.036,.006),sCone(ax,y,z,[.20,-.09,.62],[.205,-.20,.63],.026,.006),sCone(ax,y,z,[.215,-.09,.45],[.215,-.19,.46],.026,.006),sCone(ax,y,z,[.15,-.22,.74],[.155,-.08,.76],.030,.006),sCone(ax,y,z,[.195,-.22,.54],[.195,-.12,.55],.024,.006));
    const ey=sEll(ax-.275,y-.295,z-.335,.080,.080,.080);
    let mn=9;for(let i=0;i<7;i++){const a=-.9+i*.42,c=Math.cos(a),s=Math.sin(a);mn=Math.min(mn,sCone(ax,y,z,[.26*c+.04,.10+.30*s,-.28],[.72*c+.10,.12+.74*s,-.92-.12*(i%2)],.075,.012))}
    mn=Math.min(mn,sCone(ax,y,z,[.16,.05,.98],[.62,.16,1.02],.026,.018),sCone(ax,y,z,[.62,.16,1.02],[1.06,-.12,.62],.018,.011),sCone(ax,y,z,[1.06,-.12,.62],[1.28,-.36,.02],.011,.007),sCone(x,y,z,[0,-.31,.72],[0,-.66,.60],.055,.010));
    return[sk,br,ho,jw,te,ey,mn]};
  const f=(x,y,z)=>Math.min(...parts(x,y,z)),g=mesher(f,[-1.36,-.76,-1.14],[1.36,1.22,1.14],hi?.036:.056),P=g.attributes.position,A=new Float32Array(P.count);for(let i=0;i<P.count;i++){const p=parts(P.getX(i),P.getY(i),P.getZ(i));let b=0;p.forEach((d,k)=>{if(d<p[b])b=k});A[i]=b}g.setAttribute('aP',new T.BufferAttribute(A,1));return g}
const DEVERY=58,DSPEED=11.5;/* seconds between two flights, metres a second */
let beat=-1,acc=0,trainWas=0;
function fest(f,ev,t,dt,k){f.uOn.value=k;f.uE.value=t;EV.uFest.value=k*.9;EV.uClr.value=k*.75;
  const D=t-14,n=Math.floor(D/DEVERY),u=(D-n*DEVERY)*DSPEED,dr=f.ready&&!reduce&&D>0&&n*DEVERY+14+24<ev.len-10&&u<250+DRL?u:-999;f.uD.value=dr;f.body.visible=f.head.visible=dr>0;f.dr=dr;
  if(dr>0){const p=dp(Math.min(dr-6,250));EV.uDr.value.set(p.x,p.y-1,p.z,1.7*k*ss(0,20,dr)*(1-ss(225,250,dr)));EV.uDc.value.set(1,.36,.10);if(dr>140&&f.w!==n){f.w=n;snd.whoosh()}}else EV.uDr.value.w=0;
  /* the chains, in fixed steps so they swing the same at any frame rate */
  const h=1/60;acc=Math.min(acc+dt,h*3);const g=gust(t),fz=o.train(),tv=Math.min(1,Math.abs(fz-trainWas)/Math.max(dt,.001)/22);trainWas=fz;
  const ray=ptr.on&&o.free()?o.ray(ptr.x,ptr.y):null;
  while(acc>=h){acc-=h;for(const s of f.st){const P=s.p,near=dr>0?Math.exp(-((s.z-(-205+dr))**2)*.018):0;let ax=(g-.35)*1.5+tv*2.2*Math.exp(-((fz-s.z)**2)*.0004)*Math.sin(t*9+s.z),az=(g-.4)*2.1+Math.sin(t*1.1+s.z*.4)*.7+near*13;
      let hx=0,hy=0,hit=false;if(ray&&ray.d.z<-.05){const m=(s.z-ray.o.z)/ray.d.z;if(m>1&&m<48){hx=ray.o.x+ray.d.x*m;hy=ray.o.y+ray.d.y*m;hit=hy>3&&hy<9}}
      for(const p of P){if(p.fix)continue;const vx=(p.x-p.ox)*.992,vy=(p.y-p.oy)*.992,vz=(p.z-p.oz)*.992;p.ox=p.x;p.oy=p.y;p.oz=p.z;p.x+=vx+ax*h*h;p.y+=vy-9.8*h*h;p.z+=vz+az*h*h;
        if(hit){const dx=p.x-hx,dy=p.y-.45-hy,r=dx*dx+dy*dy;if(r<.55){const w=(1-r/.55);p.x+=dx*w*.05+(ptr.vx||0)*w*.10;p.y+=dy*w*.03;p.z-=w*.022}}}
      for(let q=0;q<5;q++)for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=Math.sqrt(x*x+y*y+z*z)||1;if(l<=s.len)continue;const e=(l-s.len)/l,wa=a.fix?0:b.fix?1:.5,wb=b.fix?0:a.fix?1:.5;a.x+=x*e*wa;a.y+=y*e*wa;a.z+=z*e*wa;b.x-=x*e*wb;b.y-=y*e*wb;b.z-=z*e*wb}}}
  let j=0,r=0;const rp=f.rope.geometry.attributes.position.array,up=k;for(const s of f.st){const P=s.p;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];rp[r++]=a.x;rp[r++]=a.y;rp[r++]=a.z;rp[r++]=b.x;rp[r++]=b.y;rp[r++]=b.z;
      if(i){O.position.set(a.x,a.y-.42,a.z);const vx=(a.x-a.ox)*60,vz=(a.z-a.oz)*60;O.rotation.set(cl(-vz*.16-(a.z-s.z)*.35,-1,1),hash(j,56)*TAU+Math.sin(t*.5+j)*.35,cl(vx*.16,-1,1));O.scale.setScalar(up);O.updateMatrix();f.lan.setMatrixAt(j++,O.matrix)}}}
  C.flakes.geometry.instanceCount=NF*(detail>.45?.22:.12)|0;f.lan.instanceMatrix.needsUpdate=f.rope.geometry.attributes.position.needsUpdate=true;f.lan.visible=f.rope.visible=f.fly.visible=true;f.fly.geometry.instanceCount=detail>.45?f.NS+8:0;if(detail<=.45)f.fly.visible=false;
  /* drums and flute, in phrases with rests between them, on one beat for everybody */
  const B=.30,i0=Math.floor(t/B);if(i0!==beat&&k>.3){beat=i0;const a=snd.get();if(a){const bar=Math.floor(i0/16),ph=bar%10,s=i0%16,at=a.currentTime+Math.max(0,(i0+1)*B-t);
      if(ph<6){const pt='x..xx.x.x.xxx.h.'[s],p2='x..x..h.x.hhx.hh'[s],c=ph%2?p2:pt;if(c==='x')snd.taiko(at,s?.75:1,false);else if(c==='h')snd.taiko(at,.6,true)}
      if(ph>1&&ph<8&&s%2===0){const sc=[587.3,622.3,784,880,932.3,1174.7],q=hash((bar%4)*8+s,71);if(q>.42)snd.flute(at,sc[Math.floor(hash((bar%4)*8+s,72)*6)],q>.8?.95:.5,1)}}}}
function letGo(f,ray){const a=f.iA,i=f.NS+f.ownN++%8,d=ray.d.z<-.05?cl(16/-ray.d.z,8,22):14;a.array.set([cl(ray.o.x+ray.d.x*d,-3.4,7),10000+cur.t,ray.o.z+ray.d.z*d,cl((ray.o.y+ray.d.y*d-1)/3,0,3)],i*4);a.needsUpdate=true;snd.chime()}

/* ---------- 3. snowstorm: snowballs, powder and a snowman ---------- */
function mkSnow(){const f={},NB=14,BP=o.high()?34:20;f.balls=[];
  const sm=C.wet(C.lit({color:0xdfe8f2,rough:.95}),{bare:true,frag:'diffuseColor.rgb*=.86+.2*texture2D(uN,vWP.xy*1.7).g;'});sm.userData.dyn=true;const g=new T.SphereGeometry(1,hi()?26:16,hi()?18:11);function hi(){return o.high()}
  {const P=g.attributes.position;for(let i=0;i<P.count;i++){v1.fromBufferAttribute(P,i);const k=1+.018*Math.sin(v1.x*7+v1.y*5)*Math.sin(v1.z*6)+.012*Math.sin(v1.y*13+v1.z*9);P.setXYZ(i,v1.x*k,v1.y*k,v1.z*k)}g.computeVertexNormals()}
  f.ball=add(new T.InstancedMesh(g,sm,NB+3));f.ball.instanceMatrix.setUsage(T.DynamicDrawUsage);f.NB=NB;
  /* bucket, carrot, coal and scarf ride on the balls they belong to */
  const B=o.batch(),bk=[.45,.3,.4,0],co=[.8,0,0,0];B.at(new T.CylinderGeometry(.62,.80,1.0,18),0,1.22,-.12,0x9c1d1a,bk,-.14);B.at(new T.CylinderGeometry(.92,.92,.07,18),0,.76,-.06,0x8a1815,bk,-.14);B.at(new T.ConeGeometry(.15,.95,10),0,-.02,1.36,0xd8641a,[.6,0,.3,0],Math.PI/2);
  [-.33,.33].forEach(x=>B.at(new T.SphereGeometry(.12,8,6),x,.30,.88,0x0a0a0b,co));for(let i=0;i<5;i++){const a=(i-2)*.24;B.at(new T.SphereGeometry(.07,6,5),Math.sin(a)*.62,-.34-.10*Math.cos(a*3),.82,0x0a0a0b,co)}
  f.hat=add(B.mesh(C.propM));f.hat.renderOrder=0;const S=o.batch();S.at(new T.TorusGeometry(.70,.17,8,24),0,.86,0,0x1f5c9e,[.95,0,.5,0],Math.PI/2);S.box(.42,.30,.86,.30,1.0,.13,0x1f5c9e,[.95,0,.5,0],-.35,0,-.12);[-.15,.12].forEach(y=>S.at(new T.SphereGeometry(.09,6,5),0,y,1.0,0x0a0a0b,co));[-1,1].forEach(d=>S.tube([V(d*.85,.25,0),V(d*1.45,.62,.1),V(d*2.0,1.05,.16)],.055,0x2c1c10,[.9,0,.6,0],6,5));f.scarf=add(S.mesh(C.propM));f.scarf.renderOrder=0;
  f.man=null;f.down=0;
  /* powder: every burst is a handful of grains thrown up from where it hit */
  const NQ=10,D=new Float32Array(NQ*BP*4),K=new Float32Array(NQ*BP);for(let i=0;i<NQ*BP;i++){const a=hash(i,81)*TAU,y=hash(i,82),r=Math.sqrt(1-y*y);D.set([Math.cos(a)*r,y,Math.sin(a)*r,hash(i,83)],i*4);K[i]=Math.floor(i/BP)}
  f.uH={value:Array.from({length:NQ},()=>new T.Vector4(0,0,0,-99))};f.uG={value:Array.from({length:NQ},()=>new T.Vector4(0,1,0,1))};f.hq=0;f.NQ=NQ;
  f.pow=add(new T.Mesh(inst(QUAD,QI,NQ*BP,{iD:[D,4],iK:[K,1]}),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,uH:f.uH,uG:f.uG},vertexShader:`attribute vec4 iD;attribute float iK;uniform vec4 uH[${NQ}],uG[${NQ}];varying vec2 vQ;varying vec3 vL;varying float vA;`+C.STREET+`void main(){int k=int(iK+.5);vec4 H=uH[k],G=uG[k];float t=H.w;gl_Position=vec4(2.,2.,2.,1.);if(t<0.||t>1.5)return;vec3 d=normalize(iD.xyz*.9+G.xyz*.9+vec3(0.,.25,0.));float sm=step(.62,iD.w);float dg=mix(1.6,5.,sm);vec3 p=H.xyz+d*(1.3+3.2*iD.w)*G.w*(1.-exp(-dg*t))/dg;p.y-=mix(4.6,.35,sm)*t*t;p.y=max(p.y,.02);
      float s=mix(.030+.03*iD.w,.10+.34*sqrt(t),sm)*(.6+.5*G.w);`+BILL+`vQ=position.xy;vA=mix(.95,.34,sm)*(1.-smoothstep(.5,1.5,t));vL=streetE(p,normalize(vec3(0.,1.,.4)))*.8+.03;gl_Position=projectionMatrix*viewMatrix*vec4(p+(cr*position.x+cu*position.y)*s,1.);}`,
    fragmentShader:'varying vec2 vQ;varying vec3 vL;varying float vA;void main(){float r=dot(vQ,vQ);if(r>1.)discard;gl_FragColor=vec4(vL*vec3(.93,.97,1.),vA*(1.-r));}'})),true);f.pow.renderOrder=6;
  /* what stays on the wall */
  const NM=18;f.NM=NM;f.mn=0;f.marks=add(new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:U,vertexShader:'varying vec2 vQ;varying vec3 vWP;varying float vS;void main(){vQ=position.xy*2.;vec4 p=instanceMatrix*vec4(position,1.);vWP=p.xyz;vS=instanceMatrix[3].z*3.1+instanceMatrix[3].y*7.;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'varying vec2 vQ;varying vec3 vWP;varying float vS;'+C.STREET+'void main(){float a=atan(vQ.y,vQ.x),r=length(vQ);float e=.42+.20*sin(a*5.+vS)+.13*sin(a*11.+vS*2.)+.25*texture2D(uN,vQ*.2+vS).g;float k=smoothstep(e,e-.12,r);if(k<.01)discard;float n=texture2D(uN,vQ*.7+vS).g;gl_FragColor=vec4(haze(vec3(.74,.79,.86)*(streetE(vWP,vec3(0.,.5,.86))*1.1+.02)*(.75+.4*n),vWP),k*.95);}'}),NM));f.marks.renderOrder=1;O.scale.setScalar(0);O.updateMatrix();for(let i=0;i<NM;i++)f.marks.setMatrixAt(i,O.matrix);
  f.list=[f.ball,f.hat,f.scarf,f.pow,f.marks];return f}
const MAN=[4.05,2.6],MR=[.46,.33,.235];
function manUp(f){let y=.02;f.man=MR.map((r,i)=>{y+=i?r*.80:r*.90;const m={p:V(MAN[0],y,MAN[1]),v:V(),q:new T.Quaternion().setFromEuler(new T.Euler(0,.22,0)),w:V(),r};y+=r*.84;return m});f.still=true;f.down=0}
function puff(f,p,n,k=1){const i=f.hq++%f.NQ;f.uH.value[i].set(p.x,p.y,p.z,0);f.uG.value[i].set(n.x,n.y,n.z,k);snd.puff(k)}
function mark(f,p,n,s){O.position.copy(p).addScaledVector(n,.03);O.scale.set(s,s,1);v1.copy(O.position).add(n);O.up.set(0,1,0);O.lookAt(v1);O.rotateZ(Math.random()*6);O.updateMatrix();f.marks.setMatrixAt(f.mn++%f.NM,O.matrix);f.marks.instanceMatrix.needsUpdate=true}
const NX=[V(-1,0,0),V(1,0,0),V(0,1,0),V(0,-1,0),V(0,0,1)];
/* does the ball at p touch something? returns the way out, and whether snow can stay there */
function touch(p){if(p.x>8.45&&p.y<16)return[NX[0],true];if(p.x<-9.65)return[NX[1],true];const ax=Math.abs(p.x);if(p.y<(ax>5.1?.16:.05))return[NX[2],false];if(p.x<-3.9&&p.x>-9.3&&p.y>5.75&&p.y<6.3)return[NX[3],true];
  if(p.y<1.5)for(const c of C.cars)if(Math.abs(p.x-c.x)<.9&&Math.abs(p.z-c.z)<2.2&&p.y<1.42)return[p.y>1.1?NX[2]:NX[4],false];if(Math.hypot(p.x-5.22,p.z-6)<.2||Math.hypot(p.x-5.28,p.z-12)<.12)return[NX[4],false];return null}
function snow(f,ev,t,dt,k){const lay=k*ss(0,95,t)*(1-.0);EV.uSnow.value=Math.max(lay,k*.02);C.flakes.geometry.instanceCount=NX_(detail);const g=gust(t);EV.uWd.value.y=k*(.25+.75*g);EV.uWd.value.x+=dt*k*(.8+5.2*g*g);snd.wind(k*(.30+.70*g*g));
  for(let i=0;i<f.NQ;i++){const h=f.uH.value[i];if(h.w>=0)h.w=h.w>1.5?-99:h.w+dt}
  if(!f.man)manUp(f);const gr=ss(35,100,t)*k;
  /* snowballs: thrown, pulled down, pushed a little by the wind */
  const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;let j=0;
  for(const b of f.balls){for(let s=0;s<n&&b.on;s++){b.v.y-=9.8*h;b.v.x+=(g-.3)*1.2*h;b.v.multiplyScalar(1-.10*h);b.p.addScaledVector(b.v,h);
      if(gr>.6&&!f.gone)for(let i=0;i<3;i++){const m=f.man[i];if(b.p.distanceTo(m.p)<m.r+.07){b.on=false;v2.copy(b.p).sub(m.p).normalize();puff(f,b.p,v2,.8);f.still=false;f.down=f.down||t;
          for(let q=0;q<3;q++){const w=f.man[q],e=q===i?1:q>i?.30:.05;w.v.addScaledVector(b.v,.30*e*(.33/w.r));w.v.y+=(q>=i?1.5:.1)*e;w.w.set(b.v.z*.35,0,-b.v.x*.35).multiplyScalar(e)}break}}
      if(!b.on)break;const c=touch(b.p);if(c){b.on=false;puff(f,b.p,c[0],1);if(c[1])mark(f,b.p,c[0],.42+Math.random()*.3)}else if(b.p.z<-120||b.p.y<-1)b.on=false}
    if(b.on&&j<f.NB){O.position.copy(b.p);O.rotation.set(0,0,0);O.scale.setScalar(.075);O.updateMatrix();f.ball.setMatrixAt(j++,O.matrix)}}
  f.balls=f.balls.filter(b=>b.on);
  /* the snowman: three heavy balls that fall, bounce, roll and push each other */
  if(!f.still){for(let s=0;s<n;s++){for(const m of f.man){m.v.y-=9.8*h;m.p.addScaledVector(m.v,h);const fl=m.r*.94;if(m.p.y<fl){if(m.v.y<-1.6)puff(f,v2.copy(m.p).setY(.05),NX[2],.6);m.p.y=fl;m.v.y*=-.22;const fr=Math.exp(-h*1.25);m.v.x*=fr;m.v.z*=fr;m.w.set(m.v.z/m.r,0,-m.v.x/m.r)}
        if(m.p.x>4.98-m.r&&m.p.y<m.r+.2){m.p.x=4.98-m.r;m.v.x*=-.3}const l=m.w.length();if(l>.01){q1.setFromAxisAngle(v2.copy(m.w).divideScalar(l),l*h);m.q.premultiply(q1)}}
      for(let a=0;a<3;a++)for(let b=a+1;b<3;b++){const A=f.man[a],B=f.man[b],d=v2.copy(B.p).sub(A.p),l=d.length()||1,mn=(A.r+B.r)*.84;if(l<mn){d.divideScalar(l);const ma=A.r**3,mb=B.r**3,e=mn-l;A.p.addScaledVector(d,-e*mb/(ma+mb));B.p.addScaledVector(d,e*ma/(ma+mb));const rv=(B.v.x-A.v.x)*d.x+(B.v.y-A.v.y)*d.y+(B.v.z-A.v.z)*d.z;if(rv<0){const J=-1.15*rv/(1/ma+1/mb);A.v.addScaledVector(d,-J/ma);B.v.addScaledVector(d,J/mb)}}}}
    if(t-f.down>9){if(!f.gone){f.man.forEach(m=>puff(f,m.p,NX[2],1));f.gone=t}if(t-f.gone>5){f.gone=0;f.born=t;manUp(f)}}}
  const sc=f.gone?0:gr*(f.born?ss(0,2,t-f.born):1);f.man.forEach((m,i)=>{O.position.copy(m.p);if(f.still)O.position.y*=sc;O.quaternion.copy(m.q);O.scale.setScalar(m.r*sc);O.updateMatrix();f.ball.setMatrixAt(j++,O.matrix);const x=i===2?f.hat:i===1?f.scarf:null;if(x){x.position.copy(O.position);x.quaternion.copy(m.q);x.scale.setScalar(Math.max(1e-4,m.r*sc));x.visible=sc>.02}});
  f.ball.count=j;f.ball.instanceMatrix.needsUpdate=true;f.ball.visible=f.pow.visible=f.marks.visible=true}
const NX_=d=>C.flakes.geometry.attributes.iS.count*d|0;
let thrown=0;
function toss(f,ray){const n=performance.now();if(n-thrown<170||f.balls.length>=f.NB)return;thrown=n;const b={p:ray.o.clone().addScaledVector(ray.d,.9),v:ray.d.clone().multiplyScalar(25),on:true};b.p.y-=.22;b.v.y+=1.7;f.balls.push(b);snd.throw_()}

/* ---------- 4. blackout: shooting stars and the way the power goes ---------- */
function mkDark(){const N=7,S=new Float32Array(N);for(let i=0;i<N;i++)S[i]=i;const f={u:{value:Array.from({length:N},()=>new T.Vector4(0,0,0,-9))},N};
  f.met=add(new T.Mesh(inst(QUAD,QI,N,{iS:[S,1]}),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{uM:f.u},vertexShader:`attribute float iS;uniform vec4 uM[${N}];varying vec2 vQ;varying float vB;void main(){vec4 m=uM[int(iS+.5)];gl_Position=vec4(2.,2.,2.,1.);if(m.w<0.||m.w>1.)return;float s=m.z;vec3 d=normalize(vec3(cos(s),-.42,.28*sin(s*3.)));vec3 h=vec3(m.x,m.y,-250.)+d*m.w*95.;vec3 p=h-d*(position.y*.5+.5)*(34.*smoothstep(0.,.35,m.w));vec4 a=viewMatrix*vec4(p,1.),b=viewMatrix*vec4(p+d,1.);vec2 n=normalize(b.xy/b.z-a.xy/a.z);a.xy+=vec2(-n.y,n.x)*position.x*.42;vQ=position.xy;vB=sin(m.w*3.1416);gl_Position=projectionMatrix*a;}`,
    fragmentShader:'varying vec2 vQ;varying float vB;void main(){float u=vQ.y*.5+.5;float a=1.-abs(vQ.x);gl_FragColor=vec4(mix(vec3(1.,.98,.92),vec3(.35,.75,1.),u)*a*a*pow(1.-u,2.2)*vB*3.2,1.);}'})));f.met.renderOrder=3;f.list=[f.met];return f}
/* z beyond which the city is dark. The power fails block by block from far away towards the rider, and comes back from near to far */
const BLK=[-262,-190,-142,-110,-84,-60,-38,-18,2,50],GO=9,STEP=.62;
function dark(f,ev,t,dt,k){const B=EV.uBlk.value,out=ev.len-13;let z=BLK[0],i=0;
  const seq=(a,back)=>{const s=cl((t-a)/STEP,0,BLK.length-1),n=Math.floor(s),u=ss(0,.45,s-n),x=BLK[n]+(BLK[Math.min(n+1,BLK.length-1)]-BLK[n])*u;return[x,n]};
  if(t<GO)z=BLK[0];else if(t<out){[z,i]=seq(GO)}else{const s=cl((t-out)/STEP,0,BLK.length-1),n=Math.floor(s),u=ss(0,.45,s-n),r=BLK.length-1-n;z=BLK[r]+(BLK[Math.max(0,r-1)]-BLK[r])*u;i=r}
  B.set(z,t>GO&&t<ev.len-3?1:0,ss(-150,30,z));if(f.i!==i){if(f.i!==undefined&&t>GO-.5&&Math.abs(f.i-i)===1)snd.clunk(.35+.65*ss(-262,20,z));if(i===BLK.length-1&&t<out&&t<GO+12)snd.down();if(t>out&&i===BLK.length-2)snd.up();f.i=i}
  const st=ss(GO+7,GO+17,t)*(1-ss(out-1,out+3,t));EV.uStar.value=st;EV.uClr.value=st;
  const tq=EV.uTorch.value,ray=o.ray(ptr.x,ptr.y),w=o.free()?st*.95:0;v1.set(tq.x,tq.y,tq.z);v1.lerp(ray.d,1-Math.exp(-dt*11)).normalize();tq.set(v1.x,v1.y,v1.z,w);
  for(let m=0;m<f.N;m++){const P=9+m*2.3,q=t/P+m*.37,n=Math.floor(q),a=(q-n)*P/1.15,big=n%3===0;f.u.value[m].set((hash(n*7+m,31)-.5)*(m%2?250:60),105+hash(n*7+m,32)*110,hash(n*7+m,33)<.5?.3:2.8,st>.6&&a<1&&(big||m<4)?a:-9)}
  f.met.visible=st>.6}

/* ---------- running it ---------- */
const MK={snow:mkSnow,fest:mkFest,fire:mkFire,dark:mkDark},RUN={snow,fest,fire,dark};
/* Built early and in pieces. Asking the driver to build a shader without waiting for its answer lets it work on it in the background. */
function make(id){if(made[id])return made[id];const f=made[id]=MK[id]();if(id==='snow'||id==='fest')f.list.push(C.flakes);f.todo=[...f.list,...f.list];return f}
/* Each mesh gets two turns: first its shader is ordered, and some seconds later it is drawn once where nobody sees it, which puts it on the card. */
const tiny=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:o.high()?2:0}),side=new T.Scene();
function warm(f){const R=o.R();if(!R||!f.todo.length)return;const draw=f.todo.length<=f.list.length,m=f.todo.shift(),was=R.debug.checkShaderErrors,old=R.getRenderTarget(),mask=m.layers.mask,home=m.parent;R.debug.checkShaderErrors=false;
  try{side.add(m);m.visible=true;if(draw){m.layers.mask=cam.layers.mask;R.setRenderTarget(tiny);R.render(side,cam)}else R.compile(side,cam)}catch(e){}finally{R.setRenderTarget(old);m.layers.mask=mask;m.visible=false;home.add(m);R.debug.checkShaderErrors=was}}
function calm(){EV.uSnow.value=EV.uFest.value=EV.uClr.value=EV.uStar.value=0;EV.uBlk.value.set(-300,0,0);EV.uFw.value.set(0,0,0);EV.uDr.value.w=EV.uTorch.value.w=0;EV.uWd.value.y=0;group.children.forEach(c=>{c.visible=false});snd.wind(0);lit.fill(0);show=null;detail=1;C.flakes.geometry.instanceCount=NF;if(made.snow){made.snow.man=null;made.snow.born=made.snow.gone=0;made.snow.balls=[]}}
let warmT=0;
/* ev: what when() says, or null when events are off. Called once a frame, before the picture is drawn */
function frame(ev,dt,now){const on=ev&&ev.on;
  if(ev&&!on&&ev.t>-PREP&&now-warmT>900){warmT=now;const f=make(ev.e.id);if(!f.was)f.was=1;else warm(f)}
  if(cur&&(!on||cur.no!==ev.no||cur.e!==ev.e)){calm();cur=null}
  if(on){if(!cur){calm();make(ev.e.id)}cur=ev;const f=make(ev.e.id),k=ss(0,ev.e.id==='snow'?18:10,ev.t)*(1-ss(ev.len-12,ev.len-1,ev.t));RUN[ev.e.id](f,ev,ev.t,dt,k);cur.k=k}
  const tk=watch&&cur?1:0;wk=reduce?tk:cl(wk+(tk?dt/2.6:-dt/1.6),0,1);ptr.vx=0;
  return cur}
/* where the camera stands while somebody is watching. pos and look are changed in place */
function camera(pos,look,t){if(wk<=0||!last)return;const k=wk*wk*(3-2*wk),m=reduce?0:1,e=last;let p,l;
  if(e==='fire'){p=[3.2+Math.sin(t*.05)*2.4*m,38+Math.sin(t*.07)*1.2*m,30];l=[0,76+Math.sin(t*.06)*2*m,-110]}
  else if(e==='fest'){const d=made.fest&&made.fest.dr>0?made.fest.dr:0,w=ss(20,70,d)*(1-ss(172,204,d)),q=dp(cl(d,0,190));p=[1.7+Math.sin(t*.09)*.8*m,4.1+Math.sin(t*.13)*.25*m,15.5];l=[1.2+(q.x-1.2)*.55*w,8.4+(q.y-8.6)*.75*w,-24+(Math.min(q.z,-8)+24)*.35*w];if(!m)l=[1.2,8.4,-24]}
  else if(e==='dark'){p=[1.2+Math.sin(t*.06)*.6*m,1.7,14];l=[.2+Math.sin(t*.05)*2.5*m,15.5+Math.sin(t*.041)*2.4*m,-30]}
  else{p=[1.6+Math.sin(t*.07)*.7*m,1.55+Math.sin(t*.11)*.06*m,11.5];l=[.4+Math.sin(t*.05)*1.2*m,2.9,-20];if(cam.aspect<1){p[0]+=.8;l[0]+=3}}
  pos.lerp(v1.set(...p),k);look.lerp(v2.set(...l),k)}
let last=null;
return{LIST,frame(ev,dt,now){const c=frame(ev,dt,now);if(c)last=c.e.id;else if(wk<=0)last=null;return c},camera,get on(){return cur},get watching(){return watch&&!!cur},get far(){return wk},
  watch(v){watch=!!v},pointer(x,y){ptr.vx=x-ptr.x;ptr.x=x;ptr.y=y;ptr.on=true},
  /* the graphics were taken away and given back: build the shaders again before they are needed */
  redo(){for(const k in made)made[k].todo=[...made[k].list,...made[k].list]},
  click(x,y){if(!cur)return false;const r=o.ray(x,y),f=made[cur.e.id],id=cur.e.id;if(id==='snow'){if(cur.t<12)return false;toss(f,r);return true}if(id==='fest'){letGo(f,r);return true}
    if(id==='fire'){if(r.d.y<.02||r.d.z>-.2)return false;const n=performance.now();if(n-(f.lastOwn||0)<900)return true;f.lastOwn=n;const m=(-150-r.o.z)/r.d.z,i=SH-OWN+f.own++%OWN,c=Math.floor(Math.random()*8),k=[0,0,3,4,6,2,5,1][Math.floor(Math.random()*8)];f.on[i]={t:cur.t+1.5,p:[r.o.x+r.d.x*m,cl(r.o.y+r.d.y*m,34,125),-150],k,a:COL[k===1?2:c],b:COL[(c+3)%9],size:22,life:k===1?5:3,sd:k===5?Math.floor(Math.random()*4):Math.random()*3};snd.rise(0,1.3);return true}
    return false},
  /* frames are slow: drop the extras first. false when there is nothing left to drop */
  less(){if(!cur||detail<=.4)return false;detail-=.3;const g=made[cur.e.id];return true},
  quiet(){snd.wind(0)},made,make,warm}}
})();
