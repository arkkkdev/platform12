/* Platform 12: the big plush unicorn in every carriage of the study train. Riders can sit on it.
   P12Unicorn(T, std) gives {load(): a promise of the toy, add(parent, x, z, turn): puts one there, squish(i): the i-th one gives way under somebody, frame(dt)}.
   std makes the material (X.std in real.js), so the toy is lit like the bags and the riders around it.
   The shape is real/unicorn.bin, made by a script kept with the project: every colour is stored in its points, with the soft shade between
   the parts, so all of it is one draw call and there is no picture to download. Where it stands is TOY in train.js.
   When the .bin changes raise VER. When this file changes raise its ?v= in train.js. */
(function(){
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'')+'real/',VER='?v=1';
const unzip=async b=>{const h=new Uint8Array(b,0,2);if(h[0]!==31||h[1]!==139)return b;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
const get=o=>fetch(BASE+'unicorn.bin'+VER,o).then(r=>{if(!r.ok)throw new Error('unicorn');return r.arrayBuffer()}).then(unzip);
/* plush: short fur that catches the light at the edges. K: 0 plush, 1 the horn, 2 sewing thread */
const NOISE=`varying vec3 vO;varying float vK;
float fh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float fur(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1.,0.,0.)),f.x),mix(fh(i+vec3(0.,1.,0.)),fh(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(fh(i+vec3(0.,0.,1.)),fh(i+vec3(1.,0.,1.)),f.x),mix(fh(i+vec3(0.,1.,1.)),fh(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
float furA,furB,furK;`;
function plush(m){const f=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{if(f)f(s,r);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aK;varying vec3 vO;varying float vK;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vK=aK;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE)
    .replace('#include <color_fragment>',`#include <color_fragment>
{float px=length(fwidth(vO));furK=(1.-smoothstep(.2,.8,vK))*clamp(1.5-px*150.,0.,1.);furA=furB=.5;if(furK>.01){furA=fur(vO*vec3(150.,95.,150.));furB=fur(vO*vec3(48.,34.,48.)+7.);}
diffuseColor.rgb*=1.+furK*((furA-.5)*.42+(furB-.5)*.14);}`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vK>.5&&vK<1.5?.34:vK>1.5?.55:.95;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+furK*(vec3(furA,furB,furA*furB*2.)-.5)*.30);')
    .replace('#include <aomap_fragment>',`#include <aomap_fragment>
if(vK>.5&&vK<1.5)reflectedLight.indirectDiffuse+=diffuseColor.rgb*.55;
if(vK<.5){float e=1.-saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.10+.55*e*e*e);reflectedLight.indirectSpecular*=.25;reflectedLight.directSpecular*=.3;}`)};
  m.customProgramCacheKey=()=>'p12plush';return m}
function shape(T,b){const h=new DataView(b),n=h.getUint32(0,true),k=h.getUint32(4,true);let at=8;const take=(A,c)=>{const a=new A(b,at,c);at+=a.byteLength;return a};
  const P=take(Int16Array,n*4),N=take(Int8Array,n*4),C=take(Uint8Array,n*4),I=take(Uint16Array,k),p=new Float32Array(n*3),c=new Float32Array(n*3),kd=new Float32Array(n),nr=new Int8Array(n*4);nr.set(N);
  const lin=Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
  for(let i=0;i<n;i++){for(let j=0;j<3;j++){p[i*3+j]=P[i*4+j]/12000;c[i*3+j]=lin[C[i*4+j]]*C[i*4+3]/255}kd[i]=P[i*4+3]}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nr,4,true));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('aK',new T.BufferAttribute(kd,1));g.setIndex(new T.BufferAttribute(I.slice(),1));g.computeBoundingSphere();return g}
window.P12Unicorn=function(T,std){let geo=null,mat=null;const all=[];
  return{load:()=>get().catch(()=>get({cache:'reload'})).then(b=>{geo=shape(T,b);mat=plush(std('#ffffff',.95,0,{vertexColors:true}))}),
    add(parent,x,z,turn){const e=new T.Mesh(geo,mat);e.position.set(x,0,z);e.rotation.y=turn;parent.add(e);all.push({e,t:9});return e},
    /* it is stuffed: it sinks in a little and springs back */
    squish(i){if(all[i])all[i].t=0},
    frame(dt){for(const u of all){if(u.t>1.4)continue;u.t+=dt;const k=u.t>1.4?0:Math.exp(-u.t*3.6)*Math.cos(u.t*15)*.055;u.e.scale.set(1+k*.6,1-k,1+k*.5)}}}};
Object.assign(window.P12Unicorn,{plush,shape});
})();
