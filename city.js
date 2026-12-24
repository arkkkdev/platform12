/* Platform 12: everything you can see in the street.
   window.P12City(THREE, ctx) builds the scenery and returns the handles the main scene needs.
   How it stays fast: static props are merged into one mesh, crowds, cars, rain and steam are
   instanced, and the street lighting is a formula in the shader instead of real-time lights. */
window.P12City = (T, ctx) => {
'use strict';
const { sc, cam, rnd, pick, cvs, tex, high } = ctx;
const V3 = (x, y, z) => new T.Vector3(x, y, z);
const uT = { value: 0 }, uRain = { value: 1 };
const TAU = Math.PI * 2;
/* What the city events (events.js) change. They sit in every shader from the start and are 0 on an ordinary night, so an event never makes the
   graphics card stop to build a new shader.
   uSnow: how much snow lies. uBlk: power cut, x = everything beyond this z is dark, y = on, z = how much of the city is dark. uFw, uFd: light of
   fireworks and where it comes from. uFest: paper lanterns. uClr: clear air. uStar: stars. uTorch: torch, direction and strength.
   uDr, uDc: one moving light, place and strength, and its colour. uWd: how far the wind has carried the flakes, and how hard it blows. */
const EV = { uSnow: { value: 0 }, uBlk: { value: V3(0, 0, 0) }, uFw: { value: V3(0, 0, 0) }, uFd: { value: V3(0, 1, 0) }, uFest: { value: 0 }, uClr: { value: 0 }, uStar: { value: 0 },
  uTorch: { value: new T.Vector4(0, 0, -1, 0) }, uDr: { value: new T.Vector4(0, 0, 0, 0) }, uDc: { value: V3(1, .5, .2) }, uWd: { value: V3(0, 0, 0) } };

/* ================= noise texture (tileable, 4 channels) ================= */
const uN = { value: (() => {
  const S = 256, out = new Uint8Array(S * S * 4);
  const layer = (cells, sx = 1, sy = 1) => { /* one octave of wrapped value noise */
    const cx = cells * sx, cy = cells * sy, g = new Float32Array(cx * cy); for (let i = 0; i < g.length; i++) g[i] = rnd();
    return (x, y) => { const fx = x / S * cx, fy = y / S * cy, ix = fx | 0, iy = fy | 0; let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const a = g[iy % cy * cx + ix % cx], b = g[iy % cy * cx + (ix + 1) % cx], c = g[(iy + 1) % cy * cx + ix % cx], d = g[(iy + 1) % cy * cx + (ix + 1) % cx];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v } };
  const f1 = [4, 8, 16, 32, 64].map(c => layer(c)), f2 = [3, 6, 12, 24].map(c => layer(c)), st = [[16, 1], [48, 2], [96, 3]].map(([a, b]) => layer(1, a, b)), gr = layer(128);
  const fbm = (L, x, y) => { let s = 0, a = .5, n = 0; for (const l of L) { s += l(x, y) * a; n += a; a *= .55 } return s / n };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4;
    out[i] = 255 * Math.min(1, Math.max(0, (fbm(f1, x, y) - .5) * 1.9 + .5)); out[i + 1] = 255 * (gr(x, y) * .55 + rnd() * .45);
    out[i + 2] = 255 * Math.min(1, Math.max(0, (fbm(st, x, y) - .5) * 1.8 + .5)); out[i + 3] = 255 * Math.min(1, Math.max(0, (fbm(f2, x, y) - .5) * 2.1 + .5)) }
  const t = new T.DataTexture(out, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t })() };

/* glow colour of the shops along the street: one row per side, z from -260 to 60 */
const uTint = { value: (() => { const W = 256, d = new Uint8Array(W * 8), P = [[1, .70, .40], [1, .70, .40], [.78, .92, 1], [.78, .92, 1], [1, .74, .48], [1, .32, .34], [.30, .78, 1]]; for (let s = 0; s < 2; s++) { let a = pick(P), b = pick(P), k = 0; for (let x = 0; x < W; x++) { if (++k > 7) { k = 0; a = b; b = pick(P) } const t = Math.min(1, Math.max(0, k / 3.5 - .5)); for (let c = 0; c < 3; c++) d[(s * W + x) * 4 + c] = 255 * (a[c] + (b[c] - a[c]) * t); d[(s * W + x) * 4 + 3] = 255 } }
  const t = new T.DataTexture(d, W, 2, T.RGBAFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t })() };

/* ================= shared street lighting ================= */
/* Lamps repeat every 24 m on each side, so the nearest one is found by rounding. Shop windows and the
   strip lights under the viaduct are treated as long tubes. */
const STREET = `
/* three only refreshes cameraPosition for some material types, so work it out from the view matrix, which is always current */
vec3 camP(){return -(viewMatrix[3].xyz*mat3(viewMatrix));}
#define cameraPosition camP()
uniform float uT; uniform sampler2D uN;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 shopPal(float h){return h<.5?vec3(1.,.70,.40):h<.74?vec3(.78,.92,1.):h<.88?vec3(1.,.30,.34):vec3(.30,.78,1.);}
uniform sampler2D uTint;vec3 shopTint(float z,float s){return textureLod(uTint,vec2((z+260.)/320.,s*.25+.5),0.).rgb;}
vec3 lampAt(vec3 P,float s){float z0=s>0.?-12.:0.;return vec3(s*4.,5.9,min(floor((P.z-z0)/24.+.5)*24.+z0,24.));}
const vec3 LAMP=vec3(1.,.80,.56);
uniform float uSnow,uFest,uClr,uStar;uniform vec3 uBlk,uFw,uFd,uDc,uWd;uniform vec4 uTorch,uDr;
float pw(float z){return 1.-uBlk.y*smoothstep(-6.,6.,uBlk.x-z);}
float snowOn(vec3 P,float up){float k=texture2D(uN,P.xz*.21).r*.6+texture2D(uN,P.xz*1.4+P.y*.3).g*.4;return smoothstep(0.,.16,up*.8+k*.3-1.1+uSnow*.62)*step(.001,uSnow);}
vec3 streetE(vec3 P,vec3 N){
  vec3 e=mix(vec3(.018,.015,.013),vec3(.020,.028,.042),N.y*.5+.5);float on=pw(P.z);e*=on+(1.-on)*vec3(.55,.75,1.25);
  for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 d=lampAt(P,s)-P;float r2=dot(d,d);vec3 l=d/sqrt(r2);
    e+=LAMP*on*(40.*max(dot(N,l),0.)*smoothstep(.22,.72,l.y)*smoothstep(12.,6.5,abs(d.z))/(r2+1.5));
    float xs=s>0.?8.5:-9.7,dx=max((xs-P.x)*s,0.);vec3 q=normalize(vec3(xs-P.x+s*.3,1.7-P.y,0.));
    float up=max(P.y-2.6,0.);float w=.5+.5*dot(N,q);
    e+=shopTint(P.z,s)*on*(.95*w*w/(1.+.30*dx*dx+.22*up*up));}
  vec2 u=vec2(-6.6-P.x,6.15-P.y);float r=dot(u,u);
  e+=vec3(.86,.95,1.)*on*(1.5*max(dot(N.xy,u)/sqrt(r+.001),0.)/(1.+.34*r)*step(P.y,6.2)*smoothstep(-75.,-35.,P.z));
  e+=uFw*(.22+.78*max(dot(N,uFd),0.));
  if(uFest>0.){vec2 d=vec2(6.2-P.y,mod(P.z+8.,8.)-4.);e+=uFest*vec3(1.,.40,.15)*(.62+.38*N.y*sign(d.x))*.62/(1.+.055*dot(d,d))*smoothstep(-105.,-70.,P.z);}
  if(uDr.w>0.){vec3 d=uDr.xyz-P;float q=dot(d,d);e+=uDr.w*uDc*(.35+.65*max(dot(N,d)/sqrt(q+.01),0.))/(1.+.05*q);}
  if(uTorch.w>0.){vec3 d=P-camP();float q=length(d);d/=q;float a=dot(d,uTorch.xyz);e+=uTorch.w*vec3(1.,.95,.86)*(smoothstep(.950,.992,a)+.10*smoothstep(.80,.99,a))*max(.12-dot(N,d),0.)*3.4/(1.+.010*q*q);}
  return e;}
vec3 hazeCol(float y){float g=exp(-max(y,0.)*.085);vec3 c=mix(vec3(.0125,.0185,.027),vec3(.098,.076,.062),g);c=mix(c,vec3(.0050,.0085,.0165)*(.6+g),uBlk.z);c+=uSnow*vec3(.030,.034,.040)+uFw*.022+uFest*vec3(.022,.007,.002)*g;return c;}
vec3 haze(vec3 c,vec3 P){float d=length(P-cameraPosition)*(1.-.55*uClr+.18*uSnow);float f=1.-exp(-d*d*9.0e-5-d*.0026);return mix(c,hazeCol(mix(P.y,cameraPosition.y,.25)),f);}
`;
const VERT_WP = `vec4 wp4=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4;
#endif
vWP=(modelMatrix*wp4).xyz;`;
/* The city as seen from the middle of the street, used for reflections in glass, paint and metal. */
const cubeRT = new T.WebGLCubeRenderTarget(high ? 192 : 96, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
const uEnv = { value: cubeRT.texture };
/* Give a three.js material the street light, haze and (optionally) its own surface shader. Lit surfaces are made with
   lit({ color, rough, metal, env }): one diffuse formula, one blurred reflection lookup and a highlight from the lamps, which costs
   far less per pixel than three's own physical material. */
let wetId = 0;
const lit = ({ rough = .7, metal = 0, env = 1, ...m } = {}) => { const o = new T.MeshLambertMaterial(m); o.userData.surf = [rough, metal, env]; return o };
function wet(m, o = {}) {
  const id = 'p12w' + (wetId++), sf = m.userData.surf; m.userData.keep = o.keep !== false; m.fog = false;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uT, uN, uEnv, uTint }, EV, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + (o.vdecl || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.vnormal || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vmain || ''))
      .replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT_WP);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;uniform samplerCube uEnv;\n' + STREET + (o.fdecl || ''))
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=haze(gl_FragColor.rgb,vWP);');
    if (sf) s.fragmentShader = s.fragmentShader
      .replace('#include <emissivemap_fragment>', `float roughnessFactor=${sf[0].toFixed(3)},metalnessFactor=${sf[1].toFixed(3)},uAO=1.,sk=1.;vec3 wN=inverseTransformDirection(normal,viewMatrix);\n` + (o.frag || '')
        + (o.own ? '' : 'totalEmissiveRadiance*=pw(vWP.z);') + (o.bare ? '' : `if(uSnow>0.){float sn=snowOn(vWP,wN.y)*sk*${(o.snow || 1).toFixed(2)};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.86),sn);roughnessFactor=mix(roughnessFactor,.95,sn);metalnessFactor*=1.-sn;uAO=mix(uAO,1.,sn);totalEmissiveRadiance*=1.-.9*sn;}`))
      .replace('#include <envmap_fragment>', `{vec3 n2=inverseTransformDirection(normal,viewMatrix),v2=normalize(cameraPosition-vWP);
        vec3 f0=mix(vec3(.04),diffuseColor.rgb,metalnessFactor);float g=1.-roughnessFactor,fr=pow(1.-max(dot(n2,v2),0.),5.);
        vec3 sp=textureLod(uEnv,reflect(-v2,n2),roughnessFactor*6.5).rgb*(.10+.90*pw(vWP.z))*(f0+(max(vec3(g),f0)-f0)*fr)*${sf[2].toFixed(3)};
        if(g>.3){float sh=mix(6.,420.,g*g);for(int i=0;i<2;i++){vec3 d=lampAt(vWP,i==0?1.:-1.)-vWP;vec3 h=normalize(normalize(d)+v2);sp+=LAMP*pw(vWP.z)*f0*(pow(max(dot(n2,h),0.),sh)*sh*.9*smoothstep(12.,6.5,abs(d.z))/(dot(d,d)*.12+1.));}}
        outgoingLight=totalEmissiveRadiance+(diffuseColor.rgb*(1.-metalnessFactor)*(streetE(vWP,n2)+textureLod(uEnv,n2,6.).rgb*.9*(.06+.94*pw(vWP.z)))+sp)*uAO;}`);
    else s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.frag || '') + (o.own ? '' : `diffuseColor.rgb*=mix(${(o.min || .012).toFixed(3)},1.,pw(vWP.z));`));
  };
  m.customProgramCacheKey = () => id; return m }

/* ================= merged props ================= */
/* s = [roughness, metalness, weathering 0..1, glow] */
class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.i = []; this.v = 0; this.m = new T.Matrix4(); this.o = new T.Object3D() }
  geo(g, mat, col, s) { const P = g.attributes.position, N = g.attributes.normal, c = new T.Color(col), a = V3(), nm = new T.Matrix3().getNormalMatrix(mat), b = this.v;
    for (let k = 0; k < P.count; k++) { a.fromBufferAttribute(P, k).applyMatrix4(mat); this.p.push(a.x, a.y, a.z); a.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); this.n.push(a.x, a.y, a.z); this.c.push(c.r, c.g, c.b); this.s.push(...s) }
    if (g.index) for (const k of g.index.array) this.i.push(b + k); else for (let k = 0; k < P.count; k++) this.i.push(b + k);
    this.v += P.count; return this }
  at(g, x, y, z, col, s, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { const o = this.o; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); return this.geo(g, o.matrix, col, s) }
  box(x, y, z, w, h, d, col, s, rx, ry, rz) { return this.at(BOX, x, y, z, col, s, rx, ry, rz, w, h, d) }
  cyl(x, y, z, r, h, col, s, rx, ry, rz) { return this.at(CYL, x, y, z, col, s, rx, ry, rz, r, h, r) }
  tube(pts, r, col, s, seg = 14, rad = 5) { const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, rad, false); this.geo(g, this.m, col, s); g.dispose(); return this }
  mesh(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(this.s, 4)); g.setIndex(this.i);
    const m = new T.Mesh(g, mat); m.userData.dyn = true; m.frustumCulled = false; m.renderOrder = -2; return m }
}
const BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 14), SPH = new T.SphereGeometry(1, 12, 8), LEAF = new T.SphereGeometry(1, 5, 4);
const propM = wet(lit({ vertexColors: true }), {
  vdecl: 'attribute vec4 aS;varying vec4 vS;', vmain: 'vS=aS;', fdecl: 'varying vec4 vS;',
  frag: `roughnessFactor=vS.x;metalnessFactor=vS.y;
  {vec3 an=abs(wN);vec2 q=an.x>an.y&&an.x>an.z?vWP.zy:an.y>an.z?vWP.xz:vWP.xy;
  vec4 a=texture2D(uN,q*.11),b=texture2D(uN,q*.9);float run=texture2D(uN,vec2(q.x*.22,q.y*.016)).b;
  float side=1.-an.y;float k=vS.z;
  diffuseColor.rgb*=mix(1.,(.52+.62*a.r)*(.80+.36*b.g)*mix(.72,.40+.55*run,side*.8),k);
  float seam=0.;if(k>.75){vec2 g=abs(fract(q/vec2(1.8,1.2))-.5);vec2 w=fwidth(q/vec2(1.8,1.2));seam=max(smoothstep(.492-w.x,.5,g.x),smoothstep(.488-w.y,.5,g.y))*clamp(1.-max(w.x,w.y)*7.,0.,1.);diffuseColor.rgb*=1.-.45*seam;}
  roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor-.30*smoothstep(.45,.8,run)*side-.35*(1.-side)*step(0.,wN.y),.08,1.),k);
  totalEmissiveRadiance+=diffuseColor.rgb*vS.w;if(vS.w>0.)diffuseColor.rgb*=0.;}` });
const CONC = [.86, 0, 1, 0], PAINT = [.42, .15, .35, 0], METAL = [.36, .8, .4, 0], PLAIN = [.7, 0, .5, 0], RUB = [.85, 0, .3, 0];
const GLOW = g => [1, 0, 0, g];

/* ================= wet ground ================= */
/* One mesh: road, kerbs and pavements. index.html feeds it the mirror image of the street. */
const groundGeo = (() => { const p = [], id = [], q = (x0, x1, z0, z1, h0, h1) => { const b = p.length / 3; p.push(x0, z0, h0, x1, z0, h1, x1, z1, h1, x0, z1, h0); id.push(b, b + 1, b + 2, b, b + 2, b + 3) };
  q(-30, -9.9, -130, 130, .12, .12); q(-9.9, -5.12, -130, 130, .12, .12); q(-5.12, -5, -130, 130, .12, 0); q(-5, 5, -130, 130, 0, 0); q(5, 5.12, -130, 130, 0, .12); q(5.12, 8.7, -130, 130, .12, .12); q(8.7, 30, -130, 130, .12, .12);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(id); return g })();
const markT = (() => { const [c, x] = cvs(256, 512); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 512); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 190px "IBM Plex Sans JP","Noto Sans JP",sans-serif';
  ['止', 'ま', 'れ'].forEach((ch, i) => x.fillText(ch, 128, 88 + i * 168)); return tex(c, false) })();
const GROUND_SHADER = { uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 } },
  vertexShader: `uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vWP;void main(){vUv=textureMatrix*vec4(position,1.);vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse,uMk;uniform float uRain;varying vec4 vUv;varying vec3 vWP;` + STREET + `
  float bx(float v,float a,float b,float w){return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v));}
  /* expanding rings where drops land */
  vec2 rings(vec2 p,float sc,float sd){p*=sc;vec2 c=floor(p),f=fract(p)-.5;float h=h21(c+sd),t=uT*(1.1+h*.5)+h*17.;float k=floor(t);t-=k;vec2 o=vec2(h21(c+k*1.7+sd),h21(c.yx+k*2.3+sd))*.5-.25;vec2 d=f-o;float r=length(d)+1e-4;
    float w=(r-t*.36)*34.;return d/r*(sin(w)*exp(-w*w*.09)*(1.-t)*(1.-t)*step(r,.48));}
  void main(){vec3 P=vWP;vec2 q=P.xz;float ax=abs(q.x),dist=length(P-cameraPosition);bool walk=ax>5.12,curb=!walk&&ax>5.;vec2 fw=fwidth(q)+1e-4;
   vec4 big=texture2D(uN,q*.031),mid=texture2D(uN,q*.13+.37),fin=texture2D(uN,q*1.9);
   vec3 alb;float rough,pud;vec2 n=vec2(0.);
   if(walk){vec2 ts=vec2(.40,.40);vec2 t=q/ts;vec2 c=floor(t),f=abs(fract(t)-.5);vec2 w=fw/ts;float j=max(smoothstep(.476-w.x,.49+w.x,f.x),smoothstep(.476-w.y,.49+w.y,f.y));j*=clamp(1.3-max(w.x,w.y)*2.2,0.,1.);
     float v=h21(c);alb=mix(vec3(.105,.10,.095),vec3(.15,.145,.14),v)*(.7+.5*mid.r)*(.8+.35*fin.g);
     float ty=bx(ax,6.42,6.72,fw.x);if(ty>0.){vec2 d=fract(q/.06)-.5;float dot_=smoothstep(.36,.2,length(d))*clamp(1.-max(fw.x,fw.y)*22.,0.,1.);alb=mix(alb,vec3(.42,.27,.045)*(.75+.35*mid.r)*(1.+.5*dot_),ty);}
     alb*=1.-.6*j;n+=(vec2(h21(c+3.),h21(c+9.))-.5)*.035;pud=smoothstep(.50,.68,big.a*.6+mid.r*.5);rough=mix(.36,.03,pud);rough+=j*.2;}
   else if(curb){alb=vec3(.2,.195,.185)*(.6+.5*mid.r);rough=.4;pud=0.;float s=smoothstep(.03,.0,abs(fract(q.y/1.2)-.5)*1.2);alb*=1.-.5*s;}
   else{float gr=mix(fin.g,.5,clamp(fw.x*14.,0.,1.));alb=vec3(.021,.022,.024)*(.55+.9*gr)*(.75+.5*mid.r);
     vec2 pc=floor(q/vec2(3.3,7.7)+.3);float ph=h21(pc);vec2 pf=fract(q/vec2(3.3,7.7)+.3);float patch_=step(.72,ph)*bx(pf.x,.12,.86,.004+fw.x*.3)*bx(pf.y,.1,.8,.002+fw.y*.13);alb*=1.-.35*patch_;
     float rut=exp(-pow(abs(abs(q.x+1.7)-1.5)-.72,2.)*9.);alb*=1.-.18*rut;
     float crk=smoothstep(.022,.0,abs(texture2D(uN,q*.047+.2).r-.5))*smoothstep(.45,.7,big.a);alb*=1.-.55*crk*clamp(1.-fw.y*8.,0.,1.);
     float worn=smoothstep(.12,.5,fin.g*.6+mid.r*.55);
     float pnt=bx(q.x,-1.77,-1.63,fw.x)*bx(fract((q.y+4.)/9.),0.,.5,fw.y/9.);pnt=max(pnt,bx(q.x,1.30,1.44,fw.x));pnt=max(pnt,bx(q.x,-4.72,-4.60,fw.x));
     float cw=bx(q.y,-36.4,-31.8,fw.y);pnt*=1.-bx(q.y,-39.,-29.4,fw.y);pnt=max(pnt,cw*bx(fract(q.x/1.),0.,.5,fw.x)*step(ax,4.6));pnt=max(pnt,bx(q.y,-38.7,-38.3,fw.y)*bx(q.x,-1.6,1.3,fw.x));
     pnt=max(pnt,bx(q.y,-29.8,-29.4,fw.y)*bx(q.x,-4.6,-1.8,fw.x));
     vec2 m1=vec2((q.x+4.35)/2.3,(-q.y-19.)/7.);if(m1.x>0.&&m1.x<1.&&m1.y>0.&&m1.y<1.)pnt=max(pnt,texture2D(uMk,m1).r);
     pnt*=worn;alb=mix(alb,vec3(.27,.27,.26)*(.6+.5*mid.r),pnt*.85);
     vec2 mh=q-vec2(-.4,floor(q.y/17.+.5)*17.-3.);float mr=length(mh);if(mr<.36){vec2 g=abs(fract(mh*14.)-.5);alb=vec3(.05,.048,.045)*(.6+.9*step(.25,max(g.x,g.y)))*(mr>.32?.4:1.);}
     float gut=smoothstep(4.4,4.95,ax);
     pud=smoothstep(.40,.60,big.r*.50+big.a*.32+mid.r*.12+rut*.09+gut*.16+patch_*.05-pnt*.03);rough=mix(.30,.02,pud);rough-=pnt*.08;
     n+=(fin.rg-.5)*.16*(1.-pud)*clamp(1.-fw.y*5.,0.,1.);}
   /* snow: thinnest where wheels and feet have been, and slushy in the tyre tracks */
   float sn=0.;vec3 sc=vec3(0.);if(uSnow>0.){float wb=(mid.a-.5)*.16+(big.r-.5)*.30;float wr=0.;vec2 gn=vec2(0.);
     float fd=clamp(1.6-fw.y*6.,0.,1.);
     if(!walk){for(int i=0;i<2;i++){float dx=abs(q.x+wb-(i==0?-3.2:-.2));float a=abs(dx-.76);wr=max(wr,smoothstep(.26,.10,a));gn.x+=smoothstep(.30,.20,a)*smoothstep(.08,.18,a)*sign(dx-.76)*sign(q.x+wb-(i==0?-3.2:-.2))*.5;wr=max(wr,.34*smoothstep(1.0,.5,dx));}
       wr*=.86+.3*fin.g;}
     else{for(int i=0;i<2;i++){vec2 g=(q+float(i)*vec2(.21,.37))/vec2(.40,.62);vec2 id=floor(g);float h=h21(id+float(i)*17.);vec2 f=(fract(g)-.5)*vec2(.40,.62)+vec2(h-.5,h21(id.yx)-.5)*vec2(.18,.24);float a=(h-.5)*.5;f=mat2(cos(a),sin(a),-sin(a),cos(a))*f;float ft=length(f*vec2(19.,7.4)+vec2(0.,.28*sin(f.y*20.)));float ex=step(.45,h21(id+4.+float(i)));wr=max(wr,ex*smoothstep(1.15,.75,ft)*.62*fd);gn+=ex*smoothstep(1.7,1.1,ft)*smoothstep(.7,1.1,ft)*normalize(f+1e-4)*.55*fd;}
       wr=max(wr,.42*smoothstep(1.3,.2,abs(ax-6.5+wb*2.)));}
     if(curb)wr=.1;
     sn=smoothstep(.22,.46,uSnow*1.18-wr*.86-(mid.r*.55+fin.g*.25)*.42+.10*uSnow);
     vec2 e=vec2(.05,0.);float h0=texture2D(uN,q*.33).r,h1=texture2D(uN,(q+e.xy)*.33).r,h2=texture2D(uN,(q+e.yx)*.33).r;gn+=vec2(h0-h1,h0-h2)*2.4+(fin.rg-.5)*.30*fd;
     vec3 sN=normalize(vec3(gn.x,1.,gn.y));vec3 sV=normalize(cameraPosition-P);
     float gl=h21(floor(q*70.)+floor(sV.xz*46.));vec3 al=mix(vec3(.80,.86,.95),vec3(.36,.35,.35),clamp(wr*1.25-.1,0.,.85));
     sc=al*streetE(P,sN)*1.05+al*vec3(.010,.014,.022);sc+=streetE(P,vec3(0.,1.,0.))*step(.9965,gl)*3.5*clamp(1.-dist*.06,0.,1.)*(1.-wr);}
   float near=clamp(1.4-dist*.045,0.,1.)*uRain;
   if(near>0.&&!curb){vec2 r=rings(q,2.6,1.)+rings(q+.31,4.1,5.);n+=r*(.07+.30*pud)*near;}
   n+=(texture2D(uN,q*.35+uT*vec2(.018,.026)).ra-.5)*.022*pud;
   vec3 V=normalize(cameraPosition-P);vec3 N=normalize(vec3(n.x,1.,n.y));float cs=max(dot(N,V),0.);float F=.022+.978*pow(1.-cs,5.);
   F=mix(F*.95+.085,min(F*1.3+.085,1.),pud);
   vec3 E=streetE(P,vec3(0.,1.,0.));
#ifdef FAKE
   E=mix(vec3(dot(E,vec3(.33))),E,.6);
#endif
vec3 c=alb*(1.-.45*(1.-pud*.4))*E*1.5;
   vec3 rf=vec3(0.);
   if(sn<.98){
#ifdef FAKE
   /* no mirror on low graphics: follow the ray to the shopfronts and lamps by formula */
   vec3 D=reflect(-V,N);float s=D.x>0.?1.:-1.;float xs=s>0.?8.6:-9.8;float t=(xs-P.x)/(abs(D.x)<.02?.02*s:D.x);vec3 H=P+D*t;float blur=1.+rough*6.;
   rf=hazeCol(8.+dist*.1)*1.2;float shop=exp(-pow(abs(H.y-1.6)/(1.7*blur*.6),2.));float bay=.6+.4*sin(H.z*2.1+sin(H.z*.7)*2.);{vec3 tn=shopTint(H.z,s);rf+=pw(H.z)*mix(vec3(dot(tn,vec3(.33))),tn,.55)*shop*bay*.55*exp(-t*.02);}
   float sg=h11(floor(H.z/2.3)+s*40.);rf+=pw(H.z)*shopPal(fract(sg*7.3))*step(.62,sg)*exp(-pow((fract(H.z/2.3)-.5)*3.4,2.))*bx(H.y,3.5,8.,1.5*blur)*1.6*exp(-t*.014);
   for(int i=0;i<2;i++){vec3 L=lampAt(P,i==0?1.:-1.);for(int k=0;k<3;k++){vec3 d=L-vec3(0.,0.,24.*float(k))-P;float dl=length(d);d/=dl;float hx=(d.x/-d.z-D.x/-D.z);float vy=d.y-D.y;rf+=LAMP*pw(L.z)*1.5*exp(-hx*hx*1500./blur-vy*vy*60./blur)*step(d.z,-.2)*exp(-dl*.02);}}
#else
   /* rough wet asphalt smears reflections toward the viewer */
   vec2 uv=vUv.xy/vUv.w;uv+=n*vec2(.10,.16)*mix(.35,1.,pud);float sp=mix(.004,.085,clamp(rough*2.8,0.,1.))*clamp(14./(dist+6.),.25,1.);float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;float ws=0.;float lod=mix(0.,1.7,clamp(rough*3.,0.,1.));
   for(int i=0;i<7;i++){float k=(float(i)-3.+jit)/3.;float w=exp(-k*k*1.7);vec2 u=uv+vec2(k*sp*.06*sin(float(i)*2.4),k*sp);rf+=min(texture2D(tDiffuse,clamp(u,.002,.998),lod).rgb,vec3(9.))*w;ws+=w;}
   rf/=ws;
#endif
   }
   c+=rf*F*mix(1.5,1.15,pud);c=mix(c,sc,sn);
   gl_FragColor=vec4(haze(c,P),1.);}` };
const groundUniforms = { uT, uN, uTint, uRain, ...EV, uMk: { value: markT } };
/* Reflector clones its shader's uniforms, so the shared ones are attached afterwards. */
function wireGround(mesh) { Object.assign(mesh.material.uniforms, groundUniforms); mesh.userData.dyn = true; mesh.renderOrder = 1; return mesh }
const lowGround = wireGround(new T.Mesh(groundGeo, new T.ShaderMaterial({ defines: { FAKE: 1 }, uniforms: { textureMatrix: { value: new T.Matrix4() }, tDiffuse: { value: null } }, vertexShader: GROUND_SHADER.vertexShader, fragmentShader: GROUND_SHADER.fragmentShader })));
lowGround.rotation.x = -Math.PI / 2; lowGround.position.set(0, -.002, -90); sc.add(lowGround);

/* ================= sky ================= */
const sky = new T.Mesh(new T.SphereGeometry(420, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uT, uN, uTint, ...EV }, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 vD;' + STREET + `void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec2 p=d.xz/(y+.22);float a=texture2D(uN,p*.05+uT*.0006).r,b=texture2D(uN,p*.13-uT*.001).a;float c=smoothstep(.25,.85,a*.7+b*.35);
  vec3 col=mix(vec3(.013,.019,.028),vec3(.040,.040,.044),c*(1.-uClr))+vec3(.075,.055,.043)*exp(-y*5.5)*(.7+.5*c)*(1.-.8*uClr);
  col+=uSnow*vec3(.034,.034,.040)*(.6+.8*c)+uFw*.012*(.5+c);
  if(uStar>0.){col=mix(col,vec3(.0035,.0060,.0125)+vec3(.006,.010,.017)*exp(-y*3.),uStar);
    /* the Milky Way: a bright band with dark dust lanes, and stars that crowd together inside it */
    vec3 m=normalize(vec3(.80,.36,.30));float l=dot(d,m);vec3 a1=normalize(cross(m,vec3(0.,0.,1.))),a2=cross(m,a1);vec2 g=vec2(atan(dot(d,a1),dot(d,a2)),l);
    float n1=texture2D(uN,g*vec2(.55,.9)+.1).r,n2=texture2D(uN,g*vec2(1.7,2.6)).a,n3=texture2D(uN,g*vec2(4.7,6.1)).r;float bnd=exp(-l*l*22.);float dust=smoothstep(.30,.72,n1*.55+n2*.35+n3*.2+abs(l)*1.6);
    col+=uStar*(vec3(.060,.066,.090)*bnd*(.25+1.1*n1)*dust+vec3(.105,.060,.050)*exp(-l*l*90.)*n2*dust*.8);
    for(int i=0;i<2;i++){float sc=i==0?64.:130.;vec3 ad=abs(d);vec2 q=ad.y>max(ad.x,ad.z)?d.xz/ad.y:ad.x>ad.z?d.zy/ad.x+7.:d.xy/ad.z+13.;q*=sc;vec2 ce=floor(q),f=fract(q)-.5;float h=h21(ce+float(i)*31.);float th=i==0?.80:.70-.28*bnd;if(h>th){vec2 o=vec2(h21(ce+3.7),h21(ce+8.1))*.6-.3;float r=length(f-o);float k=(h-th)/(1.-th);float mag=.25+3.6*pow(k,7.);float tw=.78+.22*sin(uT*(2.+k*4.)+h*90.);
      vec3 sc3=mix(vec3(1.,.78,.58),vec3(.66,.80,1.),h21(ce+5.5));col+=uStar*sc3*mag*tw*smoothstep(i==0?.13:.20,.0,r)*(i==0?1.:.42)*smoothstep(.0,.16,y);}}
  }
  gl_FragColor=vec4(mix(col,hazeCol(6.),exp(-y*mix(16.,26.,uClr))),1.);}` }));
sky.position.set(0, 0, -90); sky.frustumCulled = false; sky.userData.dyn = true; sky.renderOrder = 2; sc.add(sky);

/* ================= facades ================= */
const ROOMS = high ? '' : '#define FLAT_ROOMS\n';
const facadeM = wet(lit(), {
  vdecl: 'attribute vec4 aS;flat varying vec4 vS;varying vec2 vF;', vmain: 'vS=aS;vF=uv;', fdecl: 'flat varying vec4 vS;varying vec2 vF;\n' + ROOMS + `
  float bx(float v,float a,float b,float w){return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v));}
  float rc(vec2 p,vec4 r,vec2 w){return bx(p.x,r.x,r.z,w.x)*bx(p.y,r.y,r.w,w.y);}
  /* trace the view ray into a box-shaped room behind the glass */
  vec3 room(vec2 p,vec3 rd,vec3 sz,float h,vec3 tint,float shop){
    vec2 r=vec2(abs(rd.x)<.001?.001:rd.x,abs(rd.y)<.001?.001:rd.y);
    float tx=(r.x>0.?sz.x-p.x:-p.x)/r.x,ty=(r.y>0.?sz.y-p.y:-p.y)/r.y,t=min(min(tx,ty),sz.z);vec3 q=vec3(p,0.)+rd*t;
    vec3 l=vec3(sz.x*.5,sz.y-.35,sz.z*.45)-q;float li=1.9/(1.+dot(l,l)*.42)+.16;vec3 wall=mix(vec3(.62,.56,.48),vec3(.55,.60,.62),h);vec3 c;
    if(t==sz.z||t==tx){float u=t==tx?q.z:q.x;c=wall;
      if(shop>.5){float sy=q.y/.42;vec2 id=vec2(floor(u/.13),floor(sy));float g=h21(id+h*90.),fy=fract(sy);float k1=h21(id+1.+h*9.),k2=h21(id+2.7);vec3 pr=k1<.35?vec3(.70,.66,.58):k1<.55?vec3(.55,.10,.07):k1<.70?vec3(.62,.42,.10):k1<.82?vec3(.10,.22,.42):k1<.92?vec3(.12,.30,.16):vec3(.08);pr=mix(vec3(dot(pr,vec3(.33))),pr,.7)*(.35+.6*k2);c=q.y<2.2?mix(vec3(.10),pr,step(.1,fy)*step(fy,.45+.45*g)*step(.08,fract(u/.13))):wall*1.15;li+=.35;}
      else{float k=floor(u/.9);float g=h21(vec2(k,h*77.));float top=.5+1.6*g;vec2 f=vec2(fract(u/.9),q.y);if(g>.35&&f.x>.08&&f.x<.92&&f.y<top)c=mix(vec3(.12,.08,.05),vec3(.36,.26,.17),h21(vec2(k+floor(f.y/.38)*7.,h)));else if(f.y>1.3&&f.y<1.95&&f.x>.25&&f.x<.75)c*=.45+.6*h21(vec2(k,h+4.));}}
    else if(r.y>0.){c=vec3(.7);vec2 f=shop>.5?abs(fract(q.xz/vec2(1.3,1.1))-.5):abs(vec2(q.x/sz.x,q.z/sz.z)-vec2(.5,.45));float pn=shop>.5?step(f.x,.36)*step(f.y,.10):smoothstep(.13,.08,length(f*vec2(1.,1.3)));c+=pn*5.5;}
    else c=vec3(.16,.125,.095)*(.8+.3*h21(floor(q.xz*4.)));
    return c*tint*li;}
  `,
  frag: `{vec2 q=vF;float sd=vS.x,W=vS.y,Ht=vS.z;int ty=int(vS.w+.5);vec2 fw=fwidth(q)*.75+1e-4;float px=max(fw.x,fw.y);
  vec3 V=normalize(vWP-cameraPosition);float nx=vWP.x>0.?-1.:1.;float into=max(-V.x*nx,.03);vec3 rd=vec3(V.z,V.y,into)/into;rd.xy=clamp(rd.xy,-14.,14.);
  vec4 a=texture2D(uN,q*.047+sd*3.),b=texture2D(uN,q*.71+sd);float run=texture2D(uN,vec2(q.x*.17+sd,q.y*.013)).b;
  float ph=h11(sd*91.);vec3 wall=ph<.24?vec3(.24,.225,.205):ph<.44?vec3(.145,.15,.16):ph<.60?vec3(.20,.115,.082):ph<.80?vec3(.30,.285,.255):vec3(.105,.125,.13);
  float tile=0.;if(ty==1||ty==3){vec2 ts=ty==1?vec2(.10,.10):vec2(.22,.065);vec2 t=q/ts;t.x+=ty==3?.5*mod(floor(t.y),2.):0.;vec2 f=abs(fract(t)-.5),w=fw/ts;float fd=clamp(1.4-max(w.x,w.y)*2.6,0.,1.);tile=max(smoothstep(.40-w.x,.47+w.x,f.x),smoothstep(.36-w.y,.46+w.y,f.y))*fd;wall*=mix(1.,.72+.5*h21(floor(t)+sd),fd*.8);wall*=1.-.42*tile;}
  wall*=.62*(.62+.55*a.r)*(.85+.3*b.g)*(.62+.5*run);roughnessFactor=mix(.72,.34,smoothstep(.45,.8,run));if(ty==1||ty==3)roughnessFactor*=.55+.4*tile;
  vec3 em=vec3(0.);float jit=0.,cdl=0.;bool g0=q.y<3.4;float gl=0.;vec3 alb=wall;
  if(!g0){float ch=3.2,y0=q.y-3.4,fl=floor(y0/ch);float nn=max(1.,floor(W/(ty==0?2.6:ty==1?1.7:ty==2?1.35:1.95)));float cw=W/nn;vec2 id=vec2(floor(q.x/cw),fl);vec2 p=vec2(q.x-id.x*cw,y0-fl*ch);
    vec4 r=ty==0?vec4(.32,.78,cw-.32,2.5):ty==1?vec4(.045,.9,cw-.045,2.55):ty==2?vec4(.035,.05,cw-.035,3.15):vec4(.3,.62,cw-.3,2.55);
    float dep=ty==2?.03:ty==1?.10:.20;float in0=rc(p,r,fw);vec2 p1=p+rd.xy*dep;float in1=rc(p1,r,fw);
    float h=h21(id+sd*57.);jit=(h-.5)*22.;cdl=step(.90,h21(id*3.1+sd*11.));float h2=h21(id*1.7+sd*31.+4.),h3=h21(id.yx+sd*13.+8.);
    float lit=(ty==1||ty==2)?step(.50,h21(vec2(floor(id.x/4.),fl)+sd*21.))*step(.14,h):step(.54,h);if(fl>=floor((Ht-3.4)/ch))in0=0.;
    /* sill, lintel and the stain that runs down from each window */
    float sill=rc(p,vec4(r.x-.07,r.y-.10,r.z+.07,r.y),fw);alb=mix(alb,alb*1.45+.02,sill*(ty==2?0.:1.));alb*=1.-.35*smoothstep(.75,0.,r.y-p.y)*step(p.y,r.y-.1)*step(r.x,p.x)*step(p.x,r.z)*(.4+b.r);
    vec3 jamb=wall*.55;float fr=1.-rc(p1,r+vec4(.05,.05,-.05,-.05),fw);float mul=bx(p1.x,cw*.5-.025,cw*.5+.025,fw.x)*step(1.6,cw+float(ty==0)*.5);fr=max(fr,mul);if(ty==3||ty==0)fr=max(fr,bx(p1.y,r.w-.52,r.w-.48,fw.y)*step(.5,h3));
    vec3 tint=h2<.52?vec3(1.,.70,.40):h2<.72?vec3(1.,.86,.66):h2<.93?vec3(.80,.93,1.):vec3(.42,.58,1.);if(ty==1||ty==2)tint=mix(vec3(.86,.96,1.),vec3(1.,.90,.74),step(.6,h11(fl+sd*5.)));
    vec3 rm=vec3(0.);if(lit*in0*in1>0.){
#ifdef FLAT_ROOMS
    rm=tint*(.25+.5*smoothstep(r.y,r.w,p1.y))*(.7+.5*h3);
#else
    rm=px>.22?tint*.48:room(p1,rd,vec3(cw,ch,3.2+2.*h3),h3,tint,0.);
#endif
    }
    /* curtains and blinds, lit from behind */
    float cov=(ty==1||ty==2)?0.:h3*1.25;float cx=abs(p1.x/cw-.5)*2.;float cur=step(1.-cov,cx);float fold=.72+.28*sin(p1.x*46.+sin(p1.y*2.+h*9.)*1.2)*clamp(1.-px*22.,0.,1.);vec3 cloth=mix(vec3(.95,.80,.62),vec3(.60,.66,.62),step(.5,h));rm=mix(rm,tint*cloth*fold*(.20+.22*smoothstep(r.y,r.w,p1.y)),cur);
    if(ty==1&&h2>.45){float bl=step(r.w-(r.w-r.y)*h3,p1.y);float sl=mix(.5,smoothstep(.2,.5,abs(fract(p1.y/.055)-.5)*2.),clamp(1.-px*24.,0.,1.));rm=mix(rm,tint*.42*(.35+.65*sl),bl*.92);}
    float bri=(.45+1.0*h*h)*(ty==2||ty==1?.40:.85);vec3 wc=rm*lit*bri;wc+=(1.-lit)*vec3(.004,.006,.008)*(1.+cur*3.);
    float g=in0*in1*(1.-fr);gl=g;em=wc*g;cdl*=g*(.55+.45*sin(uT*5.+h*50.)*sin(uT*3.3+h*20.))*exp(-length((p1-vec2(cw*.5,1.1))*vec2(1.,.8))*1.5);if(uSnow>0.){float sl=rc(p,vec4(r.x-.09,r.y-.02,r.z+.09,r.y+.10*uSnow*(.5+b.r)),fw)*(ty==2?0.:1.);in0*=1.-sl;in1*=1.-sl;em*=1.-sl;alb=mix(alb,vec3(.74,.79,.86),sl);}vec3 fc=ty==0?vec3(.20,.20,.195):vec3(.035,.036,.04);
    alb=mix(alb,mix(jamb,mix(fc,vec3(.006),g),in1),in0);uAO=mix(1.,mix(.55,.8,in1),in0);if(in0>.5&&in1<.5)em+=wall*tint*.35*lit*bri;
  }else{float nn=max(1.,floor(W/2.5));float cw=W/nn;float id=floor(q.x/cw);vec2 p=vec2(q.x-id*cw,q.y-.12);vec4 r=vec4(id==0.?.34:.05,.02,cw-(id==nn-1.?.34:.05),2.62);float in0=rc(p,r,fw);vec2 p1=p+rd.xy*.12;float in1=rc(p1,r,fw);
    float s=h11(sd*37.);float hb=h21(vec2(id,sd*71.));vec3 tint=s<.52?vec3(1.,.76,.48):s<.80?vec3(.90,.97,1.):vec3(1.,.60,.42);
    if(s>.40&&s<.50){float rib=.5+.5*sin(q.y*62.);float fd=clamp(1.-px*26.,0.,1.);alb=mix(alb,vec3(.23,.235,.23)*(.6+.5*a.r)*mix(.75,.55+.5*rib,fd),in0);roughnessFactor=.5;}
    else{vec3 rm;
#ifdef FLAT_ROOMS
      {float sy=(p1.y+rd.y*2.)/.42;vec2 i2=vec2(floor((p1.x+rd.x*2.)/.16)+id*31.,floor(sy));vec3 pr=mix(vec3(.62,.50,.36),vec3(.40,.16,.10),h21(i2+sd))*(.5+.8*h21(i2+2.7));rm=tint*mix(vec3(.5),pr,step(.15,fract(sy))*step(p1.y,2.1)*clamp(1.-px*7.,0.,.8));}
#else
      rm=px>.16?tint*.55:room(vec2(p1.x+id*cw,p1.y),rd,vec3(W,3.05,5.5),s,tint,s>.3?1.:0.);
#endif
      /* noren curtain on the small restaurants, posters on the glass of the others */
      if(s<.30){float cl=bx(p1.y,1.85,2.45,fw.y)*bx(p1.x,.25,cw-.25,fw.x);float slit=smoothstep(.0,.02,abs(fract((p1.x-.25)/((cw-.5)/4.))-.5)*-1.+.5);vec3 nc=hb<.5?vec3(.42,.035,.03):vec3(.035,.06,.20);rm=mix(rm,nc*(.55+.3*sin(p1.x*21.+uT*1.3))*tint*1.1,cl*slit);}
      else if(hb<.55){vec2 pp=(p1-vec2(.3+hb,.75))/vec2(.55,.78);if(pp.x>0.&&pp.x<1.&&pp.y>0.&&pp.y<1.){float ln=step(.5,fract(pp.y*9.))*step(.12,pp.x)*step(pp.x,.4+.5*h21(vec2(floor(pp.y*9.),hb)));rm=mix(vec3(.62,.6,.55),.7*vec3(h11(hb*9.),h11(hb*19.)*.5,h11(hb*5.)*.6),pp.y>.45?.85:ln*.8)*tint*.55;}}
      float fr=1.-rc(p1,r+vec4(.045,.09,-.045,-.05),fw);fr=max(fr,bx(p1.y,2.02,2.07,fw.y)*step(.3,s));fr=max(fr,bx(p1.x,cw*.5-.02,cw*.5+.02,fw.x)*step(hb,.5));
      float g=in0*in1*(1.-fr);gl=g*.8;em=rm*.78*g;alb=mix(alb,mix(wall*.5,mix(vec3(.05,.05,.052),vec3(.006),g),in1),in0);}
    alb*=mix(.55,1.,smoothstep(0.,.5,q.y));}
  diffuseColor.rgb=alb;roughnessFactor=mix(roughnessFactor,.06,gl);metalnessFactor=gl;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.11,.12),gl);
  if(gl>.4){vec2 wv=(texture2D(uN,q*.09+sd).ra-.5)*.03;normal=normalize(normal+(viewMatrix*vec4(0.,wv.y,wv.x,0.)).xyz);}
  float pj=pw(vWP.z+jit);totalEmissiveRadiance+=em*pj+(1.-pj)*cdl*vec3(1.,.42,.10)*.55;}`, own: true });

/* ================= sign atlas ================= */
const signM = wet(new T.MeshBasicMaterial({ toneMapped: false }), { keep: false, vdecl: 'attribute vec2 aB;varying vec2 vB;', vmain: 'vB=aB;', fdecl: 'varying vec2 vB;',
  frag: 'float fk=1.;if(vB.y>0.){float k=h11(floor(uT*11.)+vB.y*70.);fk=k<.10?.25:k<.16?.7:1.;}diffuseColor.rgb*=vB.x*fk;' });
function signAtlas(neon) {
  const N = Math.min(14, neon.length), [c, x] = cvs(1024, 2048), cells = [], F = '"IBM Plex Sans JP","Noto Sans JP","IBM Plex Sans",sans-serif';
  x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 2048); x.textAlign = 'center'; x.textBaseline = 'middle';
  const face = (X, Y, W, H, txt, col, st, vert) => { x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
    const bg = st === 0 ? '#e9e6da' : st === 1 ? col : '#08090b', fg = st === 0 ? (/^#f{3,6}$/i.test(col) ? '#b3202a' : col) : st === 1 ? (/^#(f{3,6}|ff[cd])/i.test(col) ? '#7a1016' : '#fffaf0') : col; x.fillStyle = bg; x.fillRect(X, Y, W, H);
    if (st < 2) { /* uneven backlight from the tubes inside */ const g = vert ? x.createLinearGradient(X, 0, X + W, 0) : x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(.3, 'rgba(0,0,0,0)'); g.addColorStop(.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); x.fillStyle = g; x.fillRect(X, Y, W, H); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(30,22,10,${rnd() * .13})`; x.fillRect(X + rnd() * W, Y + rnd() * H, 2 + rnd() * 4, 10 + rnd() * 70) } }
    const L = [...txt], big = vert ? Math.min(W * .74, (H - 30) / L.length * .92) : Math.min(H * .66, (W - 24) / L.length * .95); x.font = `${st === 2 ? 500 : 700} ${big | 0}px ${F}`;
    const put = (ch, px, py) => { if (st === 2) { x.shadowColor = col; x.shadowBlur = 22; x.strokeStyle = col; x.lineWidth = 7; x.lineJoin = 'round'; x.strokeText(ch, px, py); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeText(ch, px, py) } else { x.fillStyle = fg; x.fillText(ch, px, py) } };
    if (vert) L.forEach((ch, i) => put(ch, X + W / 2, Y + H * (i + .5) / L.length)); else put(txt, X + W / 2, Y + H * .52);
    x.strokeStyle = st === 2 ? col : 'rgba(0,0,0,.55)'; x.lineWidth = st === 2 ? 4 : 6; x.strokeRect(X + 5, Y + 5, W - 10, H - 10); x.restore() };
  for (let i = 0; i < 14; i++) { const [t, col] = neon[i % N], st = [0, 1, 2, 1, 0, 2, 1][i % 7], vx = i % 7 * 146, vy = (i / 7 | 0) * 480; face(vx + 2, vy + 2, 142, 476, t, col, st, true);
    const hx = i % 2 * 512, hy = 964 + (i / 2 | 0) * 154; face(hx + 2, hy + 2, 508, 150, t, col, [1, 0, 1, 2, 0, 1, 2][i % 7], false);
    cells.push({ dim: st === 0 ? .55 : 1, hdim: [1, 0, 1, 2, 0, 1, 2][i % 7] === 0 ? .6 : 1, v: [vx + 2, vy + 2, 142, 476], h: [hx + 2, hy + 2, 508, 150] }) }
  const t = tex(c); return { t, cells } }
class Signs {
  constructor(at) { this.at = at; this.p = []; this.u = []; this.b = []; this.i = [] }
  quad(c, r, d, cell, br, fl) { /* centre, right vector, up is y, size d */ const b = this.p.length / 3, [X, Y, W, H] = cell; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, e]) => { this.p.push(c.x + r.x * a * d[0] / 2, c.y + e * d[1] / 2, c.z + r.z * a * d[0] / 2); this.u.push((X + W * (a + 1) / 2) / 1024, 1 - (Y + H * (1 - e) / 2) / 2048); this.b.push(br, fl) }); this.i.push(b, b + 1, b + 2, b, b + 2, b + 3) }
  mesh() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('aB', new T.Float32BufferAttribute(this.b, 2)); g.setIndex(this.i); signM.map = this.at.t; signM.needsUpdate = true; const m = new T.Mesh(g, signM); m.userData.dyn = true; m.frustumCulled = false; return m } }

/* ================= buildings for one district ================= */
function district(group, neon) {
  const B = new Batch(), S = new Signs(signAtlas(neon)), fp = [], fn = [], fu = [], fs = [], fi = [];
  const quad = (x, z0, z1, h, side, s) => { const b = fp.length / 3, w = z1 - z0; [[z0, 0], [z1, 0], [z1, h], [z0, h]].forEach(([z, y]) => { fp.push(x, y, z); fn.push(-side, 0, 0); fu.push(z - z0, y); fs.push(...s) }); side > 0 ? fi.push(b, b + 1, b + 2, b, b + 2, b + 3) : fi.push(b, b + 2, b + 1, b, b + 3, b + 2) };
  const steel = [.45, .6, .5, 0], ACS = [.5, .1, .6, 0];
  const one = (side, z1, w, d, h) => { const x = side > 0 ? 8.6 : -9.8, z0 = z1 - w, zc = z1 - w / 2, type = [0, 0, 1, 2, 3, 3][Math.floor(rnd() * 6)], X = o => x - side * o;
    quad(x, z0, z1, h, side, [rnd(), w, h, type]);
    B.box(x + side * (d / 2 + .03), h / 2 + .25, zc, d, h + .5, w - .02, pick([0x4d4b47, 0x3c3e41, 0x565049, 0x34383b]), CONC);
    B.box(X(-.1), h + .3, zc, .5, .6, w, 0x55534e, CONC); /* parapet */
    if (z1 > -110) {
      const fl = Math.floor((h - 3.4) / 3.2);
      if (type === 0) for (let f = 0; f < fl; f++) { const y = 3.4 + f * 3.2; if (y > 26) break; B.box(X(.42), y + .06, zc, .85, .13, w - .3, 0x6a6862, CONC); /* balcony slab and railing */
        if (f % 5 === 3 && w > 7) B.box(X(.82), y + .62, zc, .05, 1.0, w - .3, 0x59636a, [.25, .2, .3, 0]); else { B.box(X(.82), y + 1.1, zc, .05, .05, w - .3, 0x8b8f92, steel); const n = Math.floor((w - .3) / (z1 > -45 ? .16 : .5)); for (let k = 0; k <= n; k++) B.box(X(.82), y + .6, z0 + .15 + k * (w - .3) / n, .018, .98, .018, 0x7d8184, steel) } }
      else if (type === 1) for (let f = 0; f <= fl; f++) B.box(X(.09), 3.4 + f * 3.2 + .3, zc, .18, .10, w, 0x6f6d68, CONC);
      else if (type === 3) for (let k = 0; k < 2; k++) B.box(X(.10), h / 2 + 1.7, k ? z0 + .16 : z1 - .16, .2, h - 3.4, .32, 0x4b3a32, CONC);
      const na = type === 2 ? 1 : 2 + Math.floor(rnd() * 5);
      for (let i = 0; i < na; i++) { const y = 3.95 + Math.floor(rnd() * Math.max(1, Math.min(fl, 6))) * 3.2, z = z0 + .8 + rnd() * (w - 1.6); /* air conditioner: case, fan, bracket, pipe */
        B.box(X(.24), y, z, .32, .62, .86, 0xb7b6ae, ACS); B.at(CYL, X(.405), y, z + .13, 0x15171a, RUB, 0, 0, Math.PI / 2, .24, .012, .24); for (let k = 0; k < 4; k++) B.box(X(.415), y - .18 + k * .12, z + .13, .006, .012, .48, 0x8d8f8c, steel);
        B.box(X(.22), y - .35, z, .42, .04, .7, 0x55585b, steel); B.cyl(X(.07), y - .8, z - .5, .025, 1.6, 0xa9a69c, PLAIN) }
      B.cyl(X(.09), h / 2 + 1.5, z0 + .12, .055, h - 3, 0x5d5c58, PLAIN); if (rnd() < .6) B.cyl(X(.09), h / 2 + 1.5, z1 - .3, .04, h - 3, 0x77736b, PLAIN);
      for (let k = 0; k < 2; k++) B.box(X(.10), 3.7 + rnd() * 1.4, z0 + .5 + rnd() * (w - 1), .16, .34, .26, 0x8f918d, PLAIN); /* meter boxes */
    }
    /* shop awning with a light strip under it */
    const awn = rnd() < .62; if (awn) { B.box(X(.52), 2.86, zc, 1.05, .05, w * .9, pick([0x5e1418, 0x173a5e, 0x1f4a2b, 0x3a3a3c, 0x6b4a1c]), [.6, 0, .5, 0], 0, 0, side * .2); B.box(X(1.0), 2.70, zc, .03, .16, w * .9, 0x2a2624, PLAIN); B.box(X(.35), 2.70, zc, .07, .04, w * .8, pick([0xffd9a0, 0xfff0d8, 0xd8ecff]), GLOW(3.2)) }
    /* fascia sign, then a ladder of projecting signs */
    const c0 = pick(S.at.cells), sw = Math.min(w * .86, 3.6), fz = zc + (rnd() - .5) * (w * .86 - sw); B.box(X(.10), 3.26, fz, .2, sw * .295 + .08, sw + .08, 0x1c1d20, METAL);
    S.quad(V3(X(.21), 3.26, fz), V3(0, 0, side), [sw, sw * .295], c0.h, (1.5 + rnd() * .7) * c0.hdim, 0);
    let last = null; const ns = z1 > -120 ? 1 + Math.floor(rnd() * 3) : 1; let y = 4.4 + rnd() * .8; const lim = Math.min(h - 1, side < 0 ? 40 : 17); if (side < 0 && z1 > -45) y = 12.5; /* keep clear of the trains */
    const sz = z0 + .8 + rnd() * (w - 1.6);
    for (let i = 0; i < ns; i++) { const cw = .72 + rnd() * .4, sh = cw * 3.35; if (y + sh > lim) break; const cx = X(.22 + cw / 2); B.box(cx, y + sh / 2, sz, cw + .07, sh + .07, .2, 0x191a1d, METAL); B.box(X(.12), y + sh * .8, sz, .26, .05, .05, 0x55585b, steel); B.box(X(.12), y + sh * .2, sz, .26, .05, .05, 0x55585b, steel);
      let ce = pick(S.at.cells); if (ce === last) ce = pick(S.at.cells); last = ce; const c = ce.v, br = (1.4 + rnd() * 1.0) * ce.dim, fk = rnd() < .1 ? rnd() + .01 : 0; S.quad(V3(cx, y + sh / 2, sz + .104), V3(1, 0, 0), [cw, sh], c, br, fk); S.quad(V3(cx, y + sh / 2, sz - .104), V3(-1, 0, 0), [cw, sh], c, br, fk); y += sh + .18 + rnd() * .3 }
    /* things left outside shops */
    if (z1 > -70 && z1 < 12) { const r = rnd(), pz = z0 + 1 + rnd() * (w - 2); if (side > 0 && !(z0 < 5 && z1 > -8)) { if (r < .4) plant(B, X(.35), pz); else if (r < .7) { const ce = pick(S.at.cells), c = ce.v; B.box(X(.4), .72, pz, .5, 1.12, .3, 0x202124, PLAIN); S.quad(V3(X(.4), .74, pz + .155), V3(1, 0, 0), [.44, 1.0], c, 1.1 * ce.dim, 0) } else bike(B, X(.45), pz, .1) } }
    return z0 - .3 };
  const row = (side, hmin, hr) => { let z = 34; while (z > -212) { const w = 5.5 + rnd() * 8.5; z = one(side, z, w, 8 + rnd() * 6, hmin + rnd() * hr) } };
  row(1, 10, 26); row(-1, 15, 28);
  /* the towers downtown, half lost in the rain */
  [[-17, -236, 78], [6, -250, 112], [24, -232, 62], [-38, -245, 96], [40, -258, 130]].forEach(([x, z, h]) => { B.box(x, h / 2, z, 17, h, 14, 0x23262a, CONC); for (let y = 6; y < h - 2; y += 3.4) for (let k = 0; k < 7; k++) if (rnd() < .4) B.box(x - 7.2 + k * 2.4, y, z + 7.02, 1.7, 1.2, .05, pick([0xffd9a6, 0xe8f2ff, 0xfff1d2]), GLOW(1.3 + rnd())); B.box(x, h + 1, z + 6, .7, .7, .7, 0xff2015, GLOW(9)) });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(fn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(fu, 2)); g.setAttribute('aS', new T.Float32BufferAttribute(fs, 4)); g.setIndex(fi);
  const f = new T.Mesh(g, facadeM); f.frustumCulled = false; f.userData.dyn = true; group.add(f, B.mesh(propM), S.mesh()) }
function plant(B, x, z) { B.at(CYL, x, .30, z, 0x5a3b2c, PLAIN, 0, 0, 0, .19, .36, .19); for (let i = 0; i < 26; i++) { const a = rnd() * TAU, r = rnd() * .22, y = .5 + rnd() * .75; B.at(LEAF, x + Math.cos(a) * r, y, z + Math.sin(a) * r, pick([0x1c3a1e, 0x274a26, 0x16301a]), [.35, 0, .2, 0], rnd() * 3, rnd() * 3, 0, .13, .018, .055) } }
const TOR = new T.TorusGeometry(.32, .017, 5, 22);
function bike(B, x, z, lean) { const c = pick([0x7f8386, 0x2a3f5c, 0x6a1c1c, 0x23282b]), m = [.3, .7, .2, 0], t = (a, b, r = .016) => B.tube([V3(x + a[1] * lean, a[1] + .12, z + a[0]), V3(x + b[1] * lean, b[1] + .12, z + b[0])], r, c, m, 1, 5);
  [-.52, .52].forEach(o => B.at(TOR, x + .33 * lean, .45, z + o, 0x0d0e0f, RUB, 0, Math.PI / 2, 0)); t([-.52, .33], [-.12, .30]); t([-.12, .30], [-.26, .78]); t([-.12, .30], [.36, .66]); t([-.22, .66], [.36, .72]); t([-.52, .33], [-.22, .66]); t([.52, .33], [.33, .92]);
  B.box(x + .85 * lean, .95, z - .28, .13, .06, .24, 0x111214, RUB); B.tube([V3(x - .26, 1.08, z + .22), V3(x + .08, 1.07, z + .33), V3(x + .42, 1.08, z + .22)], .014, 0x9a9da0, m, 6, 5); B.box(x + .09, .93, z + .56, .32, .22, .26, 0x3d4042, [.5, .5, .4, 0]) }

/* ================= smooth shapes: a small surface mesher ================= */
/* Meshes a signed distance function, then snaps every vertex and normal to the true surface. */
function mesher(f, lo, hi, h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let c = 0, x = 0, y = 0, z = 0; const b = at(i, j, k);
    const e = (o1, o2, ax, x0, y0, z0) => { const a = F[b + o1], d = F[b + o2]; if ((a < 0) === (d < 0)) return; const t = a / (a - d); c++; x += x0 + (ax === 0 ? t : 0); y += y0 + (ax === 1 ? t : 0); z += z0 + (ax === 2 ? t : 0) }, Y = nx, Z = nx * ny;
    e(0, 1, 0, 0, 0, 0); e(Y, Y + 1, 0, 0, 1, 0); e(Z, Z + 1, 0, 0, 0, 1); e(Y + Z, Y + Z + 1, 0, 0, 1, 1); e(0, Y, 1, 0, 0, 0); e(1, 1 + Y, 1, 1, 0, 0); e(Z, Z + Y, 1, 0, 0, 1); e(1 + Z, 1 + Z + Y, 1, 1, 0, 1); e(0, Z, 2, 0, 0, 0); e(1, 1 + Z, 2, 1, 0, 0); e(Y, Y + Z, 2, 0, 1, 0); e(1 + Y, 1 + Y + Z, 2, 1, 1, 0);
    if (c) { id[b] = P.length / 3; P.push(lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h) } }
  const q = (a, b, c, d, s) => { a = id[a]; b = id[b]; c = id[c]; d = id[d]; if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c) }, Y = nx, Z = nx * ny;
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const b = at(i, j, k), s = F[b] < 0; if (s !== F[b + 1] < 0) q(b - Y - Z, b - Z, b, b - Y, s); if (s !== F[b + Y] < 0) q(b - 1 - Z, b - 1, b, b - Z, s); if (s !== F[b + Z] < 0) q(b - 1 - Y, b - Y, b, b - 1, s) }
  const N = new Float32Array(P.length), e = h * .35; for (let v = 0; v < P.length; v += 3) { for (let r = 0; r < 2; r++) { const x = P[v], y = P[v + 1], z = P[v + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l; N[v] = a; N[v + 1] = b; N[v + 2] = c; const d = Math.max(-h * .5, Math.min(h * .5, f(x, y, z))); P[v] = x - a * d; P[v + 1] = y - b * d; P[v + 2] = z - c * d } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setIndex(I); return g }
const sEll = (x, y, z, a, b, c) => { const k = Math.hypot(x / a, y / b, z / c), m = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return m < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / m };
const sCone = (x, y, z, a, b, ra, rb) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t) };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25 }, smax = (a, b, k) => -smin(-a, -b, k);

/* ================= people ================= */
/* kind 0: long coat and umbrella, 1: hooded jacket and backpack, 2: short coat, long hair and umbrella */
function personGeo(kind, h) {
  const hem = [.50, .82, .74][kind], sh = [.175, .185, .155][kind], um = kind !== 1;
  const parts = (x, y, z) => { const ax = Math.abs(x);
    const head = Math.min(sEll(x, y - 1.60, z - .012, .072, .105, .088), sCone(x, y, z, [0, 1.42, -.01], [0, 1.54, 0], .052, .048));
    const hair = kind === 1 ? smax(sEll(x, y - 1.60, z + .012, .108, .135, .122), -sEll(x, y - 1.585, z - .10, .07, .095, .09), .03) : kind === 2 ? smin(smax(sEll(x, y - 1.625, z + .012, .088, .105, .100), z - .052 - (y - 1.64) * .5, .03), sEll(x, y - 1.48, z + .066, .082, .17, .042), .05) : smax(sEll(x, y - 1.632, z + .010, .082, .093, .098), Math.min(1.575 - y, 1) + (z > .03 ? .06 + (z - .03) * .6 : 0), .03);
    const t = Math.max(0, Math.min(1, (y - hem) / (1.38 - hem))), wx = kind === 0 ? .205 - .055 * t : .165 - .012 * t, wz = kind === 0 ? .160 - .055 * t : .115 - .008 * t;
    let coat = smax((Math.hypot(x / wx, z / wz) - 1) * wz, Math.max(hem - y, y - 1.36), .05); coat = smin(coat, sCone(ax, y, z, [.02, 1.39, 0], [sh, 1.355, 0], .072, .062), .09);
    if (kind !== 1) coat = Math.min(coat, smax(sCone(x, y, z, [0, 1.40, -.005], [0, 1.455, -.01], .082, .070), -(sCone(x, y, z, [0, 1.40, .01], [0, 1.6, .02], .055, .055)), .02));
    const L = sh + .012, armL = Math.min(sCone(x, y, z, [-L, 1.345, 0], [-L - .05, 1.10, -.015], .058, .046), sCone(x, y, z, [-L - .05, 1.10, -.015], [-L - .03, .87, .05], .046, .036));
    const armR = um ? Math.min(sCone(x, y, z, [L, 1.345, 0], [L + .05, 1.10, .02], .058, .048), sCone(x, y, z, [L + .05, 1.10, .02], [.13, 1.20, .235], .048, .036)) : Math.min(sCone(x, y, z, [L, 1.345, 0], [L + .05, 1.10, -.015], .058, .046), sCone(x, y, z, [L + .05, 1.10, -.015], [L + .03, .87, .05], .046, .036));
    const hand = Math.min(sEll(x + L + .028, y - .80, z - .062, .028, .055, .038), um ? sEll(x - .125, y - 1.21, z - .262, .034, .045, .036) : sEll(x - L - .028, y - .80, z - .062, .028, .055, .038));
    const leg = Math.min(sCone(ax, y, z, [.082, .86, 0], [.084, .47, .008], kind === 2 ? .078 : .088, kind === 2 ? .050 : .064), sCone(ax, y, z, [.084, .47, .008], [.084, .10, -.01], kind === 2 ? .050 : .064, kind === 2 ? .034 : .052));
    const shoe = smax(sEll(ax - .086, y - .045, z - .045, .046, .058, .135), .004 - y, .015);
    const bag = kind === 1 ? smax(Math.abs(x) - .135, smax(Math.abs(y - 1.17) - .20, Math.abs(z + .185) - .075, .08), .08) : kind === 0 ? smax(ax === x ? 9 : Math.abs(x + L + .055) - .035, smax(Math.abs(y - .60) - .13, Math.abs(z - .05) - .18, .04), .03) : sEll(x + L + .06, y - .93, z + .02, .05, .13, .14);
    return [coat, armL, armR, head, hand, hair, leg, shoe, bag] };
  const f = (x, y, z) => { const p = parts(x, y, z); return Math.min(smin(smin(p[0], p[1], .035), p[2], .035), p[3], p[4], p[5], p[6], p[7], p[8]) };
  const g = mesher(f, [-.36, -.04, -.32], [.36, 1.80, .38], h), P = g.attributes.position, A = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), p = parts(x, y, P.getZ(i)); let b = 0; p.forEach((d, k) => { if (d < p[b]) b = k });
    const role = [0, 0, 0, 1, 1, kind === 1 ? 0 : 2, kind === 2 ? 5 : 3, 4, 6][b]; let limb = b === 6 || b === 7 ? (x > 0 ? 1 : 2) : 0, w = 1;
    if (b === 1 || (b === 4 && x < 0) || (b === 8 && kind === 0)) { limb = 3; w = Math.min(1, Math.max(0, (1.36 - y) / .2)) } else if (!um && (b === 2 || (b === 4 && x > 0))) { limb = 4; w = Math.min(1, Math.max(0, (1.36 - y) / .2)) }
    A[i * 3] = role; A[i * 3 + 1] = limb; A[i * 3 + 2] = w }
  g.setAttribute('aP', new T.BufferAttribute(A, 3)); return g }
const personM = wet(lit({ env: .35 }), {
  vdecl: `attribute vec3 aP;attribute vec4 iC,iL;varying vec4 vC;varying vec4 vL;varying float vR;varying vec3 vO;uniform float uT;
   vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
   void limb(inout vec3 p,inout vec3 n){float w=uT*iL.w+iC.w;float s=aP.y<1.5?1.:-1.;if(aP.y<.5)return;if(aP.y<2.5){float a=-s*sin(w)*.46,k=max(0.,s*cos(w))*.85+.06;vec3 h=vec3(0.,.86,0.);if(p.y<.56){vec3 kn=vec3(0.,.47,0.);float q=k*smoothstep(.56,.40,p.y);p=rx(p-kn,q)+kn;n=rx(n,q);}p=rx(p-h,a)+h;n=rx(n,a);}
     else{float a=(aP.y<3.5?1.:-1.)*-sin(w)*.38*aP.z;vec3 h=vec3(0.,1.35,0.);p=rx(p-h,a)+h;n=rx(n,a);}}`,
  vnormal: 'vec3 pp=position;limb(pp,objectNormal);', vmain: 'transformed=pp;transformed.y+=abs(cos(uT*iL.w+iC.w))*.028-.014;vC=iC;vL=iL;vR=aP.x;vO=position;',
  fdecl: 'varying vec4 vC,vL;varying float vR;varying vec3 vO;',
  frag: `{float r=vR;vec3 c=vC.rgb;float g=.8+.4*texture2D(uN,vO.xy*3.+vC.w).g;
  if(r<.5){c*=g;float fr=smoothstep(.006,.0,abs(vO.x+.012))*step(0.,vO.z)*step(vO.y,1.38);c*=1.-.5*fr;c*=.82+.25*texture2D(uN,vec2(vO.x*1.2+vC.w,vO.y*.25)).b;roughnessFactor=mix(.92,.62,smoothstep(1.25,1.45,vO.y));}
  else if(r<1.5){c=mix(vec3(.50,.30,.205),vec3(.60,.40,.29),fract(vC.w*7.));roughnessFactor=.7;c*=1.-.65*smoothstep(.010,.002,abs(vO.y-1.612))*smoothstep(.022,.010,abs(abs(vO.x)-.030))*step(.05,vO.z);c=mix(c,vec3(.42,.17,.14),smoothstep(.005,.001,abs(vO.y-1.553))*smoothstep(.020,.012,abs(vO.x))*step(.05,vO.z)*.6);if(fract(vC.w*13.)<.6&&vO.z>.02){float mk=smoothstep(1.592,1.586,vO.y-abs(vO.x)*.10)*smoothstep(1.515,1.525,vO.y);c=mix(c,vec3(.62,.64,.66)*(.9+.1*sin(vO.y*700.)),mk);}}
  else if(r<2.5){c=mix(vec3(.012,.010,.009),vec3(.075,.040,.022),step(.72,fract(vC.w*3.1)));c*=.6+.9*texture2D(uN,vec2(vO.x*9.,vO.y*.8)).b;roughnessFactor=.66;}
  else if(r<3.5){c=vL.rgb*g;roughnessFactor=.75;}else if(r<4.5){c=vec3(.018,.015,.014);roughnessFactor=.25;}
  else if(r<5.5){c=fract(vC.w*5.)<.5?vec3(.014,.013,.014):vL.rgb*g;roughnessFactor=.7;}else{c=fract(vC.w*11.)<.6?vec3(.02,.021,.024):vec3(.10,.065,.035);roughnessFactor=.7;}
  float dc=length(vWP.xz-cameraPosition.xz);if(dc<6.2&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(4.6,6.2,dc))discard;
  {vec2 fq=vec2(atan(vO.x,vO.z)*.55+vC.w,vO.y*.55);vec2 fo=vec2(texture2D(uN,fq*vec2(.9,.45)).r-texture2D(uN,(fq+vec2(.012,0.))*vec2(.9,.45)).r,texture2D(uN,fq*.8).a-texture2D(uN,fq*.8+vec2(0.,.012)).a);if(r<.5||(r>2.5&&r<3.5))normal=normalize(normal+vec3(fo*5.5,0.));}
  diffuseColor.rgb=c*.8;uAO=mix(.45,1.,smoothstep(0.,1.1,vO.y));
  /* in a power cut about half of them light the way with their phones */
  if(uBlk.z>0.&&fract(vC.w*17.)<.55){float dk=1.-pw(vWP.z);if(r>.5&&r<1.5&&vO.y<1.4)totalEmissiveRadiance+=dk*vec3(.55,.72,1.)*.9*smoothstep(.02,.10,vO.z);else totalEmissiveRadiance+=dk*c*vec3(.62,.78,1.)*.16*smoothstep(.0,.12,vO.z)*smoothstep(.75,1.15,vO.y);}}`, own: true, bare: true });
/* umbrella: eight panels sagging between ribs */
const umbG = (() => { const p = [], id = [], RI = 6, SG = 32, R0 = .56; for (let r = 0; r <= RI; r++) for (let s = 0; s <= SG; s++) { const a = s / SG * TAU, u = r / RI, rib = Math.abs(Math.cos(a * 4)), rr = R0 * u * (1 - .075 * (1 - rib) * u), y = .25 * Math.cos(u * 1.35) - .055 - .020 * (1 - rib) * u; p.push(Math.cos(a) * rr, y, Math.sin(a) * rr) }
  for (let r = 0; r < RI; r++) for (let s = 0; s < SG; s++) { const a = r * (SG + 1) + s, b = a + SG + 1; id.push(a, a + 1, b, a + 1, b + 1, b) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g })();
const umbM = wet(lit({ side: T.DoubleSide, transparent: true, rough: .22 }), { vdecl: 'varying vec3 vO;', vmain: 'vO=position;', fdecl: 'varying vec3 vO;',
  frag: `{float dc=length(vWP.xz-cameraPosition.xz);if(dc<6.2&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(4.6,6.2,dc))discard;float a=atan(vO.z,vO.x)*8./6.28318;float rb=abs(fract(a)-.5);float r=length(vO.xz);float rib=smoothstep(.5-.010/(r+.03),.5,rb);bool clr=diffuseColor.r>.55;diffuseColor.a=clr?mix(.34,.9,max(rib,smoothstep(.535,.55,r))):.97;diffuseColor.rgb*=clr?vec3(.75):vec3(1.-.4*rib);if(!clr)totalEmissiveRadiance+=diffuseColor.rgb*streetE(vWP,-wN)*.35;if(uSnow>0.){float sn=smoothstep(.30,.75,uSnow+texture2D(uN,vO.xz*.9).r*.4-r*.75);diffuseColor.a=mix(diffuseColor.a,1.,sn);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.86),sn);}}`, own: true, bare: true });
const shaftG = (() => { const B = new Batch(); B.cyl(0, -.32, 0, .006, .98, 0xffffff, METAL); B.cyl(0, -.80, 0, .014, .12, 0xffffff, METAL); return B.mesh(propM).geometry })();
const NP = high ? 130 : 64, KIN = high ? .031 : .036, KFAR = high ? .068 : .072;
const pGeos = []; for (let k = 0; k < 3; k++) for (let l = 0; l < 2; l++) { const g = personGeo(k, l ? KFAR : KIN), m = new T.InstancedMesh(g, personM, l ? NP : 20); g.setAttribute('iC', new T.InstancedBufferAttribute(new Float32Array((l ? NP : 20) * 4), 4)); g.setAttribute('iL', new T.InstancedBufferAttribute(new Float32Array((l ? NP : 20) * 4), 4)); pGeos.push(m) }
const uMesh = new T.InstancedMesh(umbG, umbM, NP), sMesh = new T.InstancedMesh(shaftG, propM, NP); uMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(NP * 3), 3);
const folk = [], COATS = [0x14171b, 0x1d222a, 0x2b2b2e, 0x3a2f22, 0x1b2433, 0x3d342b, 0x101114, 0x232c39, 0x554a3d, 0x321a1d], LEGS = [0x0e1014, 0x161c29, 0x23262b, 0x3b3a36], UMB = [0xf0f4f6, 0x101215, 0x15223a, 0x5c1016, 0xf0f4f6, 0x0c0d10, 0xf0f4f6, 0x24382d];
for (let i = 0; i < NP; i++) { const L = i && rnd() < .5, k = !i ? 0 : [0, 0, 1, 2, 2][Math.floor(rnd() * 5)], c = new T.Color(i ? pick(COATS) : 0x15181d), l = new T.Color(pick(LEGS)), v = i ? .95 + rnd() * .55 : .9;
  folk.push({ k, x: !i ? 2.6 : L ? (rnd() < .45 ? -5.6 - rnd() * .3 : -7.7 - rnd() * 1.4) : 5.5 + rnd() * 2, z: i ? 22 - rnd() * 112 : -2, far: rnd() < .8, dir: !i ? -1 : rnd() < .5 ? 1 : -1, v, w: v * 4.3, ph: rnd() * TAU, s: (k === 2 ? .92 : .97) + rnd() * .09, c, l, u: new T.Color(i ? pick(UMB) : 0x0d0f12), t: (rnd() - .5) * .2, L: !!L }) }
/* contact shadows under feet, wheels and car floors */
const shadeM = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 vQ;varying float vK;void main(){vQ=position.xy*2.;vK=length(instanceMatrix[1].xyz)>1.8?1.:0.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vQ;varying float vK;void main(){vec2 q=abs(vQ);float a=vK>.5?(1.-smoothstep(.62,1.,q.x))*(1.-smoothstep(.80,1.,q.y))*.88:pow(max(0.,1.-dot(vQ,vQ)),1.6)*.62;gl_FragColor=vec4(0.,0.,0.,a);}' });
const NC = 7, PARK = [[3.98, -11.5, Math.PI, 1], [3.98, -19.5, Math.PI, 1], [4.0, -52, Math.PI, 0]], shade = new T.InstancedMesh(new T.PlaneGeometry(1, 1), shadeM, NP + NC + PARK.length);
const O = new T.Object3D(); [...pGeos, uMesh, sMesh, shade].forEach(m => { m.frustumCulled = false; m.userData.dyn = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); sc.add(m) });
function crowd(dt) { let nu = 0; const cnt = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < NP; i++) { const p = folk[i]; p.z += p.dir * p.v * dt; const a = i ? (!p.L && p.far ? -13 : 24) : 6, b = i ? -90 : -60; if (p.z > a) { if (a < 0) { p.dir = -1; p.z = a } else p.z = b } if (p.z < b) { if (a < 0) { p.dir = 1; p.z = b } else p.z = a }
    /* squeeze past the station entrance and vending machines, then spread out again */
    let x = p.x; if (i && !p.L) { const k = Math.min(1, Math.max(0, (-6 - p.z) / 6)); x = 5.62 + (p.x - 5.5) * .06 + (p.x - 5.62) * k * k * (3 - 2 * k) }
    const y = i ? .12 : 0, dc = Math.hypot(x - cam.position.x, p.z - cam.position.z); if (dc < 4.6) { O.position.set(0, -9, 0); O.scale.setScalar(0); O.updateMatrix(); shade.setMatrixAt(NC + PARK.length + i, O.matrix); continue }
    let l = dc < 11 && cnt[p.k * 2] < 20 ? 0 : 1; const mi = p.k * 2 + l, m = pGeos[mi], n = cnt[mi]++;
    O.position.set(x, y, p.z); O.rotation.set(0, p.dir > 0 ? 0 : Math.PI, 0); O.scale.setScalar(p.s); O.updateMatrix(); m.setMatrixAt(n, O.matrix);
    const c = m.geometry.attributes.iC.array, q = m.geometry.attributes.iL.array, j = n * 4; c[j] = p.c.r; c[j + 1] = p.c.g; c[j + 2] = p.c.b; c[j + 3] = p.ph; q[j] = p.l.r; q[j + 1] = p.l.g; q[j + 2] = p.l.b; q[j + 3] = p.w;
    if (p.k !== 1) { O.translateX(.125 * p.s); O.translateY(2.03 * p.s); O.translateZ(.22 * p.s); O.rotation.z = p.t; O.rotation.x = .07; O.updateMatrix(); uMesh.setMatrixAt(nu, O.matrix); sMesh.setMatrixAt(nu, O.matrix); uMesh.instanceColor.setXYZ(nu, p.u.r, p.u.g, p.u.b); nu++ }
    O.position.set(x, y + .012, p.z); O.rotation.set(-Math.PI / 2, 0, 0); O.scale.set(.75, .75, 1); O.updateMatrix(); shade.setMatrixAt(NC + PARK.length + i, O.matrix) }
  pGeos.forEach((m, i) => { m.count = cnt[i]; m.visible = cnt[i] > 0; m.instanceMatrix.needsUpdate = m.geometry.attributes.iC.needsUpdate = m.geometry.attributes.iL.needsUpdate = true });
  uMesh.count = sMesh.count = nu; uMesh.instanceMatrix.needsUpdate = sMesh.instanceMatrix.needsUpdate = uMesh.instanceColor.needsUpdate = shade.instanceMatrix.needsUpdate = true }

/* ================= cars ================= */
const polySD = P => (x, y) => { let d = 1e9, s = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1], wx = x - P[i][0], wy = y - P[i][1], t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))), bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by); const a = y >= P[i][1], b = y < P[j][1], c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s } return s * Math.sqrt(d) };
/* kind 0: sedan, 1: the tall cab */
const CARS = [{ b: [[2.20, .22], [2.27, .50], [2.10, .74], [1.02, .93], [-1.50, .98], [-2.18, .93], [-2.26, .62], [-2.18, .26]], g: [[1.06, .88], [.28, 1.38], [-.35, 1.45], [-1.05, 1.40], [-1.86, .92]], w: .87, top: 1.45, wb: 1.36 },
  { b: [[2.12, .22], [2.18, .52], [2.04, .84], [1.42, 1.00], [-1.70, 1.04], [-2.14, 1.00], [-2.18, .60], [-2.12, .26]], g: [[1.50, .96], [.72, 1.62], [0, 1.74], [-1.50, 1.70], [-2.02, 1.02]], w: .85, top: 1.74, wb: 1.36 }];
function carGeo(K) { const b = polySD(K.b), g = polySD(K.g); const f = (x, y, z) => { const ax = Math.abs(x), e = Math.min(1, Math.abs(z) / 2.25), wb = K.w - .13 * e * e * e * e - .10 * Math.max(0, .45 - y) - .06 * Math.max(0, y - .72);
    let d = smax(b(z, y), ax - wb, .16); const wg = K.w - .075 - .36 * Math.max(0, y - .92); d = smin(d, smax(g(z, y), ax - wg, .13), .035);
    const wh = Math.min(Math.hypot(z - K.wb, y - .33), Math.hypot(z + K.wb, y - .33)); return smax(d, -Math.max(wh - .375, .58 - ax), .03) };
  return mesher(f, [-.98, .10, -2.38], [.98, K.top + .1, 2.38], high ? .080 : .095) }
const carM = K => wet(lit({ metal: .35, rough: .2, env: 2 }), { vdecl: 'varying vec3 vO,vON;attribute float iT;varying float vT;', vmain: 'vO=position;vON=normal;vT=iT;', fdecl: 'varying vec3 vO,vON;varying float vT;\nfloat bx(float v,float a,float b,float w){return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v));}',
  frag: `{vec3 o=vO;float ax=abs(o.x);float w=max(fwidth(o.y),max(fwidth(o.z),fwidth(o.x)))*.7+.002;float top=${K.top.toFixed(2)};float belt=${(K.top > 1.6 ? 1.09 : .995).toFixed(3)};
  float side=step(.55,abs(vON.x));float up=step(.86,vON.y);float gl=0.;float slF=${K.top > 1.6 ? '(1.36-(o.y-1.0)*1.05)' : '(.90-(o.y-.92)*1.55)'},slR=${K.top > 1.6 ? '(-1.86+(o.y-1.02)*.45)' : '(-1.62+(o.y-.95)*1.50)'};
  if(side>.5)gl=bx(o.y,belt,top-.13,w)*bx(o.z,slR,slF,w)*(1.-bx(o.z,-.34,-.24,w))*(1.-${K.top > 1.6 ? 'bx(o.z,-1.32,-1.24,w)' : '0.'});
  else if(up<.5&&o.y>belt-.03)gl=bx(o.y,belt,top-.07,w)*(1.-smoothstep(.70-(o.y-.95)*.34-w,.70-(o.y-.95)*.34+w,ax))*step(.12,abs(vON.z));
  float gap=0.;if(side>.5&&o.y>.3){gap=max(max(bx(o.z,-.298,-.284,w),bx(o.z,.86,.874,w)),bx(o.z,-1.26,-1.246,w))*step(o.y,belt);gap=max(gap,bx(o.y,.335,.35,w)*step(abs(o.z),1.));float hd=bx(o.y,.84,.87,w)*(bx(o.z,-.20,-.02,w)+bx(o.z,-1.20,-1.02,w));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5),hd*.7);}
  if(vON.y>.6&&o.z>1.)gap=max(gap,bx(ax,.66,.674,w));
  diffuseColor.rgb*=1.-.85*gap;
  if(o.y<.27){diffuseColor.rgb=vec3(.012);metalnessFactor=0.;roughnessFactor=.6;}
  /* front and rear faces */
  if(o.z>1.75){float hl=bx(ax,.44,.80,w)*bx(o.y,.585+(ax-.44)*.10,.715+(ax-.44)*.06,w);float gr=bx(ax,-1.,.40,w)*bx(o.y,.56,.67,w)+bx(ax,-1.,.55,w)*bx(o.y,.30,.42,w);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.01)+.12*step(.5,fract(o.y*38.)),gr);float pl=bx(ax,-1.,.165,w)*bx(o.y,.44,.545,w);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6),pl);
    float core=smoothstep(.075,.0,length(vec2((ax-.60)*.8,o.y-.655)));totalEmissiveRadiance+=vec3(1.,.95,.86)*hl*(.35+core*9.+smoothstep(.02,.0,abs(o.y-.60-(ax-.44)*.1))*2.2)*vT;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05),hl);gl=max(gl*(1.-hl),0.);}
  if(o.z<-1.85){float tl=bx(ax,.46,.80,w)*bx(o.y,.68,.86,w);float bar=max(bx(o.y,.75,.79,w),bx(ax,.72,.76,w));totalEmissiveRadiance+=vec3(1.,.035,.02)*tl*(.45+2.6*bar)*(.55+.45*vT);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.004,.004),tl);float pl=bx(ax,-1.,.165,w)*bx(o.y,.60,.71,w);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6),pl);totalEmissiveRadiance+=vec3(.25)*pl;}
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.14,.15),gl);roughnessFactor=mix(roughnessFactor,.06,gl);metalnessFactor=mix(metalnessFactor,1.,gl);
  /* beads of water */
  if(gl<.5&&o.y>.4){float bd=texture2D(uN,o.xz*2.7+o.y*1.9).g;roughnessFactor+=.10*smoothstep(.7,.9,bd);}
  uAO=smoothstep(.0,.45,o.y);sk=1.-gl;}`, own: true, snow: .8 });
const PAINTS = [0xa9adb2, 0x101216, 0x16233c, 0x4a0a10, 0x5d6267, 0xb4b4af], CABS = [0x0d1420, 0x0a1f15, 0x0d1420, 0x7a5606];
const cars = []; for (let i = 0; i < NC; i++) { const taxi = rnd() < .45, lane = i % 2; cars.push({ k: taxi ? 1 : 0, taxi, x: lane ? -.2 : -3.2, dir: lane ? 1 : -1, z: 40 - (i + rnd() * .6) * 98 / NC, v: lane ? 8.5 : 7.4, col: pick(taxi ? CABS : PAINTS), on: 1 }) }
PARK.forEach(([x, z, ry, t]) => cars.push({ k: t, taxi: !!t, x, dir: ry ? -1 : 1, z, v: 0, col: pick(t ? CABS : PAINTS), on: .35 }));
const carMs = CARS.map((K, k) => { const own = cars.filter(c => c.k === k), g = carGeo(K), m = new T.InstancedMesh(g, carM(K), Math.max(1, own.length)); g.setAttribute('iT', new T.InstancedBufferAttribute(new Float32Array(own.length).map((_, i) => own[i].on), 1)); own.forEach((c, i) => { c.i = i; c.m = m; m.setColorAt(i, new T.Color(c.col)) }); m.count = own.length; return m });
const wheelG = (() => { const B = new Batch(), q = Math.PI / 2; B.at(new T.LatheGeometry([[.20, -.10], [.29, -.105], [.325, -.08], [.33, 0], [.325, .08], [.29, .105], [.20, .10]].map(([a, b]) => new T.Vector2(a, b)), 15), 0, 0, 0, 0x0b0b0c, RUB, 0, 0, q); B.at(CYL, 0, 0, 0, 0x1b1c1e, METAL, 0, 0, q, .205, .12, .205); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; [-.075, .075].forEach(o => B.box(o, Math.cos(a) * .115, Math.sin(a) * .115, .02, .20, .038, 0xb4b8bc, [.28, .9, .1, 0], a, 0, 0)) } B.at(CYL, 0, 0, 0, 0xb4b8bc, [.28, .9, .1, 0], 0, 0, q, .05, .18, .05); return B.mesh(propM).geometry })();
const extraG = (() => { const B = new Batch(); [-1, 1].forEach(s => { B.at(SPH, s * .93, 1.0, .72, 0x0c0d0f, PAINT, 0, 0, 0, .10, .07, .055); B.box(s * .85, .97, .73, .1, .03, .04, 0x0c0d0f, PAINT) }); return B.mesh(propM).geometry })();
const cabSignG = (() => { const B = new Batch(); B.box(0, .06, 0, .42, .15, .16, 0xffc45a, GLOW(2.4)); B.box(0, -.03, 0, .30, .05, .2, 0x101113, PLAIN); return B.mesh(propM).geometry })();
const wheels = new T.InstancedMesh(wheelG, propM, cars.length * 4), mirrors = new T.InstancedMesh(extraG, propM, cars.length), cabSigns = new T.InstancedMesh(cabSignG, propM, Math.max(1, cars.filter(c => c.taxi).length));
/* pool of headlight on the wet road */
const poolM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'varying vec2 vQ;void main(){vQ=position.xy;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vQ;void main(){float t=vQ.y+.5;float w=.13+.34*t;float a=0.;for(int i=0;i<2;i++){float x=(vQ.x+(i==0?.13:-.13))/w;a+=exp(-x*x*3.5);}gl_FragColor=vec4(vec3(1.,.93,.82)*a*.085*smoothstep(0.,.10,t)*pow(1.-t,1.6),1.);}' });
const pools = new T.InstancedMesh(new T.PlaneGeometry(1, 1), poolM, NC);
[...carMs, wheels, mirrors, cabSigns, pools].forEach(m => { m.frustumCulled = false; m.userData.dyn = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); sc.add(m) });
function drive(dt) { let tx = 0; cars.forEach((c, i) => { c.z += c.dir * c.v * dt; if (c.z > 42) c.z = -62; if (c.z < -62) c.z = 42;
    O.position.set(c.x, 0, c.z); O.rotation.set(0, c.dir > 0 ? 0 : Math.PI, 0); O.scale.setScalar(1); O.updateMatrix(); c.m.setMatrixAt(c.i, O.matrix); mirrors.setMatrixAt(i, O.matrix); const base = O.matrix.clone();
    if (c.taxi) { O.position.set(c.x, CARS[c.k].top + .03, c.z); O.updateMatrix(); cabSigns.setMatrixAt(tx++, O.matrix) }
    const wb = CARS[c.k].wb; [[-.76, wb], [.76, wb], [-.76, -wb], [.76, -wb]].forEach(([x, z], k) => { O.position.set(x, .33, z); O.rotation.set(c.z * c.dir / .33, 0, 0); O.updateMatrix(); wheels.setMatrixAt(i * 4 + k, O.matrix.premultiply(base)) });
    O.position.set(c.x, .012, c.z); O.rotation.set(-Math.PI / 2, 0, 0); O.scale.set(2.15, 4.9, 1); O.updateMatrix(); shade.setMatrixAt(i, O.matrix);
    if (i < NC) { O.position.set(c.x, .016, c.z + c.dir * 7.4); O.rotation.set(-Math.PI / 2, 0, c.dir > 0 ? Math.PI : 0); O.scale.set(6.5, 11, 1); O.updateMatrix(); pools.setMatrixAt(i, O.matrix) } });
  [...carMs, wheels, mirrors, cabSigns, pools].forEach(m => m.instanceMatrix.needsUpdate = true) }

/* ================= rain ================= */
/* Every streak is a thin quad moved in the vertex shader. Streaks near a lamp or shop catch its light. */
const NR = high ? 7000 : 2800, rainG = new T.InstancedBufferGeometry(); rainG.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); rainG.setIndex([0, 1, 2, 0, 2, 3]);
{ const s = new Float32Array(NR * 4); for (let i = 0; i < s.length; i++) s[i] = rnd(); rainG.setAttribute('iS', new T.InstancedBufferAttribute(s, 4)); rainG.instanceCount = NR }
const rain = new T.Mesh(rainG, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT, uN, uTint, ...EV }, vertexShader: 'attribute vec4 iS;varying vec3 vL;varying vec2 vQ;varying float vA;' + STREET + `
  void main(){float deep=pow(iS.z,1.35);vec3 box=vec3(mix(9.,44.,deep),17.,0.);float sp=8.5+iS.w*2.5;vec3 c=cameraPosition;float z=c.z-.9-deep*46.;
   float cy=iS.y*box.y-uT*sp;float y0=c.y-box.y*.42;float y=y0+mod(cy-y0,box.y);float cyc=floor((cy-y0)/box.y);
   float x=c.x+(fract(iS.x+cyc*.618)-.5)*box.x;vec3 vel=normalize(vec3(.085+.03*sin(uT*.4+iS.x*3.),-1.,.03));float len=.20+.16*iS.w;
   vec3 p=vec3(x,y,z);vec3 to=normalize(p-c);vec3 sd=normalize(cross(vel,to));float d=length(p-c);float px=d*projectionMatrix[1][1]*.0;float wd=max(.0013,d*.00050);
   vec3 vWP=p-vel*len*position.y+sd*wd*position.x;vQ=position.xy;vA=(.35+.65*smoothstep(1.,9.,d))*smoothstep(.7,2.,d);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);if(vWP.y<0.)gl_Position=vec4(2.,2.,2.,1.);
   vec3 l=vec3(.050,.058,.066);for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 d=lampAt(vWP,s)-vWP;float r2=dot(d,d);l+=LAMP*pw(vWP.z)*(9.*smoothstep(-.2,.7,d.y/sqrt(r2))*smoothstep(12.,5.,abs(d.z))/(r2+4.));float dx=(s>0.?8.5:-9.7)-vWP.x;l+=shopTint(vWP.z,s)*.20/(1.+.12*dx*dx+.05*max(vWP.y-2.5,0.)*max(vWP.y-2.5,0.));}vL=l;}`,
  fragmentShader: `varying vec3 vL;varying vec2 vQ;varying float vA;void main(){float a=sin(vQ.y*3.1416);a*=1.-abs(vQ.x)*.8;gl_FragColor=vec4(vL*2.4,a*vA*.55);}` })); rain.frustumCulled = false; rain.userData.dyn = true; rain.renderOrder = 6; sc.add(rain);
/* snow and cherry blossom (streak rewards): slow billboards that sway, lit like the rain. Hidden unless the rider picked one. */
const NF = high ? 4200 : 2200, NFX = high ? 5800 : 2800, flakeKind = { value: 0 }, flG = new T.InstancedBufferGeometry(); flG.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); flG.setIndex([0, 1, 2, 0, 2, 3]);
{ const s = new Float32Array(NFX * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); flG.setAttribute('iS', new T.InstancedBufferAttribute(s, 4)); flG.instanceCount = NF }
const flakes = new T.Mesh(flG, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT, uN, uTint, uK: flakeKind, ...EV }, vertexShader: 'attribute vec4 iS;uniform float uK;varying vec3 vL;varying vec2 vQ;varying float vA,vR;' + STREET + `
  void main(){float deep=pow(iS.z,1.3);vec3 box=vec3(mix(9.,44.,deep),17.,0.);float sp=mix(.9+iS.w*.8,.6+iS.w*.6,uK);vec3 c=cameraPosition;float z=c.z-1.6-deep*42.;
   float cy=iS.y*box.y-uT*sp;float y0=c.y-box.y*.42;float y=y0+mod(cy-y0,box.y);float cyc=floor((cy-y0)/box.y);float ph=iS.x*40.+iS.w*9.;
   float gu=uWd.y;float x=c.x+(fract(iS.x+cyc*.618+uWd.x*(.8+.4*iS.w)/box.x)-.5)*box.x+sin(uT*(.5+iS.w*.5)+ph)*mix(.25,.7,uK);vec3 p=vec3(x,y,z+cos(uT*.4+ph)*.3);
   /* the wind rolls over the street in eddies, so neighbouring flakes swirl together */
   p.xy+=gu*vec2(sin(p.y*.9+uT*1.7+z*.31),.6*sin(p.x*.8-uT*2.1+z*.23))*.55;float d=length(p-c);
   float s=max(mix(.024+.030*iS.w,.050+.034*iS.w,uK),d*mix(.0018,.0024,uSnow));float a=ph+uT*(.4+iS.w)*uK;vec2 q=position.xy;q.y*=mix(1.,.35+.65*abs(cos(uT*(.9+iS.w)+ph)),uK);q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
   vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec3 vWP=p+(r*q.x+u*q.y)*s;
   vQ=position.xy;vR=iS.w;vA=smoothstep(mix(1.,1.6,uSnow),mix(2.6,5.5,uSnow),d)*(1.-.4*deep*(1.-uSnow));gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);if(p.y<0.)gl_Position=vec4(2.,2.,2.,1.);
   vec3 l=vec3(.20,.22,.25);for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 d=lampAt(p,s)-p;float r2=dot(d,d);l+=LAMP*pw(p.z)*(3.*smoothstep(-.2,.7,d.y/sqrt(r2))*smoothstep(12.,5.,abs(d.z))/(r2+4.));float dx=(s>0.?8.5:-9.7)-p.x;l+=shopTint(p.z,s)*.20/(1.+.12*dx*dx+.05*max(p.y-2.5,0.)*max(p.y-2.5,0.));}vL=min(l,vec3(1.1));}`,
  fragmentShader: `uniform float uK;varying vec3 vL;varying vec2 vQ;varying float vA,vR;void main(){float snow=smoothstep(1.,.25,length(vQ));
   float e=length(vec2(vQ.x*(1.45-.35*vQ.y),vQ.y));float petal=smoothstep(1.,.86,e)*smoothstep(.05,.16,length(vec2(vQ.x*1.1,vQ.y-.98)));
   vec3 pk=mix(vec3(1.,.42,.60),vec3(1.,.72,.82),vR)*(.8+.2*smoothstep(-1.,.6,vQ.y));gl_FragColor=vec4(vL*mix(vec3(1.),pk*1.5,uK),mix(snow*.85,petal*.95,uK)*vA);}` })); flakes.frustumCulled = false; flakes.visible = false; flakes.userData.dyn = true; flakes.renderOrder = 6; sc.add(flakes);
/* splashes: a small crown and droplets where drops hit the ground */
const NS = high ? 520 : 200, splG = new T.InstancedBufferGeometry(); splG.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); splG.setIndex([0, 1, 2, 0, 2, 3]);
{ const s = new Float32Array(NS * 4); for (let i = 0; i < s.length; i++) s[i] = rnd(); splG.setAttribute('iS', new T.InstancedBufferAttribute(s, 4)); splG.instanceCount = NS }
const splash = new T.Mesh(splG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT, uN, uTint, ...EV }, vertexShader: STREET + `attribute vec4 iS;varying vec2 vQ;varying float vK;varying vec3 vL;float hh(float p){return fract(sin(p*91.7)*4375.5);}
  void main(){float t=uT*(2.2+iS.w)+iS.x*9.,k=floor(t);vK=t-k;float a=hh(k+iS.y*77.),b=hh(k*1.3+iS.z*51.);vec3 c=cameraPosition;float x=-8.5+a*17.,z=c.z-2.-b*b*26.;float y=abs(x)>5.1?.13:.01;float s=(.022+.034*iS.w)*(.5+vK);vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vec3 vWP=vec3(x,y,z)+r*position.x*s+vec3(0.,position.y*s*1.5,0.);vL=streetE(vWP,vec3(0.,1.,0.))*.62+.02;vQ=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
  fragmentShader: 'varying vec2 vQ;varying float vK;varying vec3 vL;' + `void main(){float x=vQ.x,y=vQ.y,h=4.*vK*(1.-vK);float a=0.;for(int i=0;i<3;i++){float u=(float(i)-1.)*(.35+.4*vK);vec2 d=vec2(x-u*(.4+.6*y),(y-h*(.62-.2*abs(u)))*.45);a+=smoothstep(.17,.0,length(d))*.7;}a+=smoothstep(.22,.0,y)*(1.-smoothstep(.0,.35+vK*.6,abs(x)))*.6;gl_FragColor=vec4(vL,min(a,1.)*(1.-vK)*.42);}` })); splash.frustumCulled = false; splash.userData.dyn = true; splash.renderOrder = 5; sc.add(splash);

/* ================= steam and lamp haze ================= */
const vents = [[1.9, -9], [-1.0, -27], [7.7, -14.2]], NV = high ? 30 : 15, stG = new T.InstancedBufferGeometry(); stG.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); stG.setIndex([0, 1, 2, 0, 2, 3]);
{ const s = new Float32Array(NV * 4); for (let i = 0; i < NV; i++) { const v = vents[i % 3]; s.set([v[0], v[1], i / NV * 5, rnd()], i * 4) } stG.setAttribute('iS', new T.InstancedBufferAttribute(s, 4)); stG.instanceCount = NV }
const steam = new T.Mesh(stG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT, uN, uTint, ...EV }, vertexShader: `attribute vec4 iS;varying vec2 vQ;varying vec4 vK;varying vec3 vWP;uniform float uT;void main(){float k=mod(uT+iS.z,5.)/5.;vec3 c=vec3(iS.x+sin(uT*.9+iS.w*6.)*.35*k+k*k*.8,.1+k*3.3,iS.y+cos(uT*.7+iS.w*9.)*.25*k);float s=.28+k*1.5;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vWP=c+(r*position.x+u*position.y)*s;vQ=position.xy;vK=vec4(k,iS.w,0.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
  fragmentShader: 'varying vec2 vQ;varying vec4 vK;varying vec3 vWP;' + STREET + `void main(){float r=dot(vQ,vQ);float n=texture2D(uN,vQ*.16+vK.y*3.+vec2(0.,-uT*.03)).r;float a=max(0.,1.-r)*smoothstep(.28,.85,n+.25*(1.-r));gl_FragColor=vec4(haze(streetE(vWP,vec3(0.,.4,.9))*.55+.02,vWP),a*(1.-vK.x)*min(1.,vK.x*7.)*.34);}` })); steam.frustumCulled = false; steam.userData.dyn = true; steam.renderOrder = 4; sc.add(steam);
const coneM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT, uN, uTint, ...EV }, vertexShader: 'varying vec3 vN,vWP;varying float vY;void main(){vec4 p=instanceMatrix*vec4(position,1.);vWP=p.xyz;vN=normal;vY=uv.y;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec3 vN,vWP;varying float vY;' + STREET + `void main(){vec3 v=normalize(cameraPosition-vWP);float f=abs(dot(normalize(vN),v));float n=texture2D(uN,vec2(vWP.x*.12+uT*.02,vWP.y*.1+uT*.5)).r;gl_FragColor=vec4(LAMP*pw(vWP.z)*pow(f,3.4)*pow(vY,1.6)*smoothstep(1.,.86,vY)*(.6+.7*n)*.085*exp(-length(cameraPosition-vWP)*.012),1.);}` });
const LZ = []; for (let z = 24; z > -200; z -= 24) LZ.push([-1, z], [1, z - 12]);
const CZ = LZ.filter(l => l[1] > -90), cones = new T.InstancedMesh(new T.ConeGeometry(2.7, 5.8, 32, 1, true), coneM, CZ.length); CZ.forEach(([s, z], i) => { O.position.set(s * 4, 3.0, z); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); cones.setMatrixAt(i, O.matrix) }); cones.frustumCulled = false; cones.userData.dyn = true; cones.renderOrder = 3; sc.add(cones);
function puff() {}

/* ================= permanent street furniture ================= */
const B = new Batch(), POLE = [.42, .55, .45, 0];
LZ.forEach(([s, z]) => { const x = s * 5.28; B.at(new T.CylinderGeometry(.055, .095, 6, 12), x, 3.1, z, 0x3a3e41, POLE); B.cyl(x, .32, z, .14, .5, 0x34383b, POLE); B.tube([V3(x, 6.0, z), V3(x - s * .25, 6.28, z), V3(x - s * 1.0, 6.26, z)], .036, 0x3a3e41, POLE, 10, 7); B.box(x - s * 1.25, 6.10, z, .72, .085, .24, 0x4a4e52, POLE); B.box(x - s * 1.27, 6.05, z, .56, .02, .17, 0xffd9a8, GLOW(10)) });
/* utility poles, transformers and too many wires */
const PZ = []; for (let z = 25; z > -200; z -= 19) PZ.push(z);
PZ.forEach((z, i) => { B.at(new T.CylinderGeometry(.10, .16, 10.6, 14), 5.22, 5.3, z, 0x6e6d69, CONC); B.box(5.22, 9.6, z, 1.7, .09, .09, 0x4d5052, POLE); B.box(5.22, 8.7, z, 1.3, .08, .08, 0x4d5052, POLE); [-.7, 0, .7].forEach(o => B.cyl(5.22 + o, 9.72, z, .035, .16, 0xc9c6bd, [.2, 0, .1, 0]));
  if (i % 2) { B.cyl(5.62, 7.7, z, .24, .74, 0x84888a, [.45, .3, .7, 0]); for (let k = 0; k < 8; k++) B.box(5.62 + Math.cos(k * .785) * .25, 7.7, z + Math.sin(k * .785) * .25, .02, .56, .02, 0x74787a, POLE); B.box(5.4, 8.1, z, .4, .05, .05, 0x4d5052, POLE) }
  B.box(5.22, 5.9, z + .16, .26, .4, .16, 0x9a9b96, PLAIN); B.cyl(5.36, 4.6, z, .02, 7, 0x24262a, RUB); for (let k = 0; k < 6; k++) B.box(5.22, 2.2 + k * .5, z, .5, .02, .02, 0x4d5052, POLE);
  for (let k = 0; k < 4; k++) B.box(5.22, .34 + k * .24, z, .325, .12, .325, k % 2 ? 0x111214 : 0x9c7410, [.6, 0, .6, 0], 0, .4 * k, 0) });
for (let i = 0; i < PZ.length - 1; i++) { const w = (x0, y0, x1, y1, sag, r) => B.tube([V3(x0, y0, PZ[i]), V3((x0 + x1) / 2, (y0 + y1) / 2 - sag, (PZ[i] + PZ[i + 1]) / 2), V3(x1, y1, PZ[i + 1])], r, 0x090a0b, RUB, 10, 4);
  w(4.52, 9.8, 4.52, 9.8, .5, .013); w(5.22, 9.8, 5.22, 9.8, .56, .013); w(5.92, 9.8, 5.92, 9.8, .47, .013); w(4.7, 8.74, 4.7, 8.74, .62, .012); w(5.7, 8.74, 5.7, 8.74, .55, .012); w(5.3, 7.3, 5.3, 7.3, .7, .028); w(5.12, 6.9, 5.12, 6.9, .8, .02);
  if (PZ[i] > -80) for (let k = 0; k < 2; k++) { const z = PZ[i] - 2 - rnd() * 10; B.tube([V3(5.25, 7.2, PZ[i]), V3(6.9, 6.2, (PZ[i] + z) / 2), V3(8.6, 6.4 + rnd() * 3, z)], .012, 0x090a0b, RUB, 8, 4) } }
/* traffic signals at the crossing */
[[5.05, -1], [-4.95, 1]].forEach(([x, s]) => { const z = -30.6; B.cyl(x, 2.75, z, .075, 5.5, 0x8d918f, POLE); B.box(x + s * 1.35, 5.42, z, 2.8, .08, .08, 0x8d918f, POLE); B.box(x + s * 2.1, 5.30, z, 1.28, .42, .22, 0x17191b, PLAIN); [[-.4, 0x0a2a1c, 0], [0, 0x2a1e06, 0], [.4, 0xff2412, 7]].forEach(([o, c, g]) => { B.at(CYL, x + s * 2.1 + o, 5.30, z + .115, c, g ? GLOW(g) : [.2, 0, 0, 0], Math.PI / 2, 0, 0, .135, .03, .135); B.at(new T.CylinderGeometry(.155, .155, .2, 14, 1, true, Math.PI / 2, Math.PI), x + s * 2.1 + o, 5.30, z + .2, 0x17191b, PLAIN, Math.PI / 2, 0, 0) });
  B.box(x, 2.7, z + .2, .3, .56, .2, 0x17191b, PLAIN); B.box(x, 2.83, z + .305, .2, .2, .01, 0xff2a18, GLOW(3)) });
/* guard rails, with a gap at the crossing and the station */
for (const s of [1, -1]) for (let z = 24; z > -110; z -= 3) { if ((z < -27 && z > -41) || (s > 0 && z < 6 && z > -6)) continue; const x = s * 5.2; if (PZ.some(p => Math.abs(p - z) < .4) || LZ.some(l => l[0] === s && Math.abs(l[1] - z) < .1)) { } else B.cyl(x, .5, z, .035, .78, 0xb9bab4, [.4, .3, .6, 0]); [.5, .84].forEach(y => B.at(CYL, x, y, z - 1.5, 0xc4c5bf, [.36, .3, .6, 0], Math.PI / 2, 0, 0, .026, 3, .026)) }
/* road works cones and bins */
[[4.6, -26], [4.6, -27.2], [4.3, -28.3]].forEach(([x, z]) => { B.at(new T.CylinderGeometry(.03, .16, .66, 14), x, .37, z, 0xc2330c, [.5, 0, .4, 0]); B.at(new T.CylinderGeometry(.085, .108, .12, 14), x, .42, z, 0xd8d8d2, [.4, 0, .3, 0]); B.box(x, .025, z, .38, .05, .38, 0x9c2a0c, RUB) });
bike(B, 7.9, -9.6, .1); bike(B, 7.9, -10.3, -.05); bike(B, 7.9, -11.1, .08); bike(B, 7.95, -11.7, .12); plant(B, 8.15, -8.4); plant(B, 8.2, -12.6);

/* ---------- station entrance ---------- */
const ent = new T.Group(); ent.position.set(7.1, .12, 1); sc.add(ent); const EX = 7.1, EY = .12, EZ = 1, FR = [.3, .75, .35, 0];
B.box(EX, EY + 2.78, EZ, 2.9, .12, 5.1, 0x2b2f33, FR); B.box(EX, EY + 2.70, EZ, 2.7, .04, 4.9, 0xc9ccca, PLAIN); for (let z = -2; z <= 2; z += 1) B.box(EX, EY + 2.67, EZ + z, 2.1, .025, .12, 0xeaf3ff, GLOW(5));
[[-1.38, -2.45], [1.38, -2.45], [-1.38, 2.45], [1.38, 2.45], [-1.38, 0], [1.38, 0]].forEach(([x, z]) => B.box(EX + x, EY + 1.37, EZ + z, .09, 2.75, .09, 0x2b2f33, FR));
[-1.38, 1.38].forEach(x => { B.box(EX + x, EY + .42, EZ - (x < 0 ? .0 : 0), .10, .84, 4.9, 0x8f928f, CONC); B.box(EX + x, EY + 1.02, EZ, .05, .05, 4.9, 0xb7babd, METAL) });
for (let i = 0; i < 9; i++) { B.box(EX, EY - .07 - i * .17, EZ + 1.9 - i * .32, 2.6, .15, .34, 0x8d8b86, CONC); B.box(EX, EY + .008 - i * .17, EZ + 2.05 - i * .32, 2.6, .012, .05, 0xb98a18, PLAIN) }
B.box(EX, EY + 1.2, EZ - 2.4, 2.7, 2.6, .06, 0xb9bfc0, [.18, 0, .9, 0]); B.box(EX - .2, EY + 1.55, EZ - 2.36, 1.5, .95, .02, 0xf2f0e6, GLOW(.9)); B.box(EX - .2, EY + 1.9, EZ - 2.345, 1.5, .12, .02, 0x1d62b8, GLOW(1)); [[.25, 0x2a9d4f], [.05, 0xd2502c], [-.15, 0x2f6fd0]].forEach(([y, c]) => B.box(EX - .2, EY + 1.5 + y, EZ - 2.345, 1.25, .025, .02, c, GLOW(1)));
const glassM = wet(lit({ color: 0x0c1113, rough: .05, transparent: true, opacity: .2, env: 1.6, side: T.DoubleSide }));
[-1.38, 1.38].forEach(x => { const g = new T.Mesh(new T.PlaneGeometry(4.8, 1.85), glassM); g.position.set(x, 1.78, 0); g.rotation.y = Math.PI / 2; ent.add(g) });
const [nC, nX] = cvs(1024, 256), nameT = tex(nC);
function drawName(jp, en, c) { nX.fillStyle = '#f1f2ee'; nX.fillRect(0, 0, 1024, 256); nX.fillStyle = c; nX.fillRect(0, 0, 1024, 20); nX.fillStyle = '#101216'; nX.font = '700 104px "IBM Plex Sans JP",sans-serif'; nX.textAlign = 'center'; nX.textBaseline = 'alphabetic'; nX.fillText(jp, 512, 130, 980); nX.font = '500 46px "IBM Plex Sans",sans-serif'; nX.fillStyle = '#30353b'; nX.fillText(en, 512, 210, 980); nameT.needsUpdate = true }
const nameP = new T.Mesh(new T.PlaneGeometry(2.6, .65), wet(new T.MeshBasicMaterial({ map: nameT, toneMapped: false }))); nameP.material.color.setScalar(.85); nameP.position.set(0, 3.2, 2.56); ent.add(nameP); B.box(EX, EY + 3.2, EZ + 2.47, 2.72, .77, .16, 0x26292c, FR);
const [cC, cX] = cvs(256, 256), cubeT = tex(cC);
function drawCube(l, c) { cX.fillStyle = c; cX.fillRect(0, 0, 256, 256); const g = cX.createRadialGradient(128, 128, 40, 128, 128, 190); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); cX.fillStyle = g; cX.fillRect(0, 0, 256, 256); cX.fillStyle = '#fff'; cX.font = '700 ' + (String(l).length > 1 ? 112 : 150) + 'px "IBM Plex Sans",sans-serif'; cX.textAlign = 'center'; cX.textBaseline = 'middle'; cX.fillText(l, 128, 138); cX.strokeStyle = 'rgba(255,255,255,.9)'; cX.lineWidth = 10; cX.strokeRect(22, 22, 212, 212); cubeT.needsUpdate = true }
const cubeM = wet(new T.MeshBasicMaterial({ map: cubeT, toneMapped: false }), { own: true }); cubeM.color.setScalar(1.35);
const cube = new T.Mesh(new T.BoxGeometry(.86, .86, .86), cubeM); cube.position.set(-.9, 4.32, 2.2); cube.userData.dyn = true; ent.add(cube); B.cyl(EX - .9, EY + 3.4, EZ + 2.2, .045, 1.1, 0x2b2f33, FR);
/* ---------- vending machines ---------- */
const vendHits = [];
function vending(x, z, col) { const [c, v] = cvs(512, 1024), LAB = ['#c4262b', '#1f56b8', '#d9a514', '#1a7d49', '#e2e0d6', '#5a2f9e', '#d9692a', '#22252a', '#7fb8d8']; v.fillStyle = '#dfe3e4'; v.fillRect(0, 0, 512, 1024); v.fillStyle = col; v.fillRect(0, 0, 512, 96); v.fillStyle = '#fff'; v.font = '700 50px "IBM Plex Sans JP",sans-serif'; v.textBaseline = 'middle'; v.fillText('つめたい  COLD', 30, 50);
  for (let r = 0; r < 4; r++) { const y = 116 + r * 158; v.fillStyle = '#f7fbff'; v.fillRect(20, y, 472, 128); v.fillStyle = '#b9c2c6'; v.fillRect(20, y + 116, 472, 12);
    for (let k = 0; k < 9; k++) { const X = 28 + k * 51.5, lc = pick(LAB), can = rnd() < .45, h = can ? 74 : 104, Y = y + 116 - h, g = v.createLinearGradient(X, 0, X + 36, 0); v.fillStyle = lc; v.beginPath(); if (can) v.rect(X, Y, 36, h); else { v.moveTo(X, Y + h); v.lineTo(X, Y + 32); v.quadraticCurveTo(X + 2, Y + 20, X + 12, Y + 14); v.lineTo(X + 12, Y); v.lineTo(X + 24, Y); v.lineTo(X + 24, Y + 14); v.quadraticCurveTo(X + 34, Y + 20, X + 36, Y + 32); v.lineTo(X + 36, Y + h) } v.fill(); v.fillStyle = 'rgba(255,255,255,.8)'; v.fillRect(X, Y + h * .52, 36, h * .2); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(.25, 'rgba(255,255,255,.4)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); v.fillStyle = g; v.fillRect(X, Y + 10, 36, h - 10);
      v.fillStyle = '#16181a'; v.fillRect(X, y + 130, 36, 16); v.fillStyle = '#7be0ff'; v.font = '600 13px "IBM Plex Mono",monospace'; v.fillText('130', X + 6, y + 139) } }
  v.fillStyle = '#2a2d30'; v.fillRect(0, 752, 512, 272); v.fillStyle = '#0b0c0d'; v.fillRect(50, 860, 300, 104); v.fillStyle = '#50565a'; v.fillRect(56, 866, 288, 12); v.fillStyle = '#0d1012'; v.fillRect(384, 772, 96, 60); v.fillStyle = '#ff5a3a'; v.font = '600 34px "IBM Plex Mono",monospace'; v.fillText('130', 398, 804); v.fillStyle = '#8f9599'; v.fillRect(400, 850, 64, 12); v.fillRect(410, 884, 44, 60);
  const fm = wet(new T.MeshBasicMaterial({ map: tex(c), toneMapped: false })); fm.color.setScalar(1.05); const fr = new T.Mesh(new T.PlaneGeometry(1.0, 1.84), fm); fr.position.set(x - .431, 1.06, z); fr.rotation.y = -Math.PI / 2; sc.add(fr); fr.userData.egg = 'vend'; fr.userData.dyn = true;
  const hit = new T.Mesh(new T.BoxGeometry(.85, 1.85, 1.05)); hit.position.set(x, 1.04, z); hit.visible = false; hit.userData.egg = 'vend'; hit.userData.dyn = true; hit.updateMatrixWorld(); sc.add(hit); vendHits.push(fr, hit); B.box(x, 1.05, z, .85, 1.88, 1.06, col, [.3, .2, .3, 0]); B.box(x, .15, z, .7, .1, .95, 0x101113, RUB) }
vending(7.6, -5.2, '#a81c20'); vending(7.6, -6.35, '#1c4f9e'); B.box(7.6, .55, -7.15, .5, .86, .4, 0x3c5a48, PLAIN); [-.09, .09].forEach(o => B.at(CYL, 7.34, .78, -7.15 + o, 0x050505, RUB, 0, 0, Math.PI / 2, .055, .03, .055));

/* ---------- the station cat (secret) ---------- */
const cat = new T.Group(); cat.position.set(5.55, .12, -3.6); cat.rotation.y = -Math.PI / 2; sc.add(cat); const eggHits = [];
{ const f = (x, y, z) => { const ax = Math.abs(x); let d = sCone(x, y, z, [0, .10, -.04], [0, .30, .05], .105, .068); d = smin(d, sEll(ax - .065, y - .075, z + .02, .05, .075, .10), .04); d = smin(d, sEll(x, y - .405, z - .095, .064, .056, .062), .045); d = smin(d, sEll(x, y - .390, z - .15, .030, .022, .026), .025); d = smin(d, sCone(ax, y, z, [.040, .435, .085], [.052, .492, .075], .024, .004), .02); d = smin(d, sCone(ax, y, z, [.038, .24, .085], [.036, .02, .115], .032, .020), .03); return smax(d, .002 - y, .01) };
  const m = new T.Mesh(mesher(f, [-.17, -.02, -.22], [.17, .54, .22], .012), wet(lit({ color: 0x0b0b0c, rough: .55 }), { fdecl: '', frag: 'diffuseColor.rgb*=.6+.8*texture2D(uN,vWP.zy*vec2(9.,2.)).b;' })); m.userData.dyn = true; cat.add(m) }
const eyeM = new T.MeshBasicMaterial({ color: 0x9dff6a }); eyeM.color.multiplyScalar(1.6); [-.026, .026].forEach(x => { const e = new T.Mesh(new T.SphereGeometry(.0095, 10, 8), eyeM); e.position.set(x, .415, .148); e.scale.set(1, 1.1, .6); e.userData.dyn = true; cat.add(e) });
const tail = new T.Group(); tail.position.set(0, .05, -.13); tail.userData.dyn = true; { const t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V3(0, 0, 0), V3(.05, -.01, -.12), V3(.14, .0, -.18), V3(.22, .05, -.15)]), 18, .02, 7), wet(lit({ color: 0x0b0b0c, rough: .6 }))); t.userData.dyn = true; tail.add(t) } cat.add(tail);
{ const h = new T.Mesh(new T.BoxGeometry(.5, .65, .6)); h.position.y = .3; h.visible = false; h.userData.egg = 'cat'; h.userData.dyn = true; cat.add(h); eggHits.push(h) } cube.userData.egg = 'cube'; eggHits.push(cube);

/* ================= viaduct ================= */
const VY = 7.4;
function viaduct(TRK, TL, at, sideN) {
  const ex = (x0, x1, y0, y1, col, s, st = 150) => { const p = [], id = [], n = [], q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e + 1) % 4], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny), o = p.length / 3; for (let i = 0; i <= st; i++) { const [c, t] = at(i / st * TL), sd = sideN(t); [a, b].forEach(k => { p.push(c.x + sd.x * k[0], c.y + k[1], c.z + sd.z * k[0]); n.push(sd.x * nx / l, ny / l, sd.z * nx / l) }) } for (let i = 0; i < st; i++) { const k = o + i * 2; id.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } }
    /* orientation depends on the travel direction, so test one face and flip if needed */
    const v = i => V3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), fN = v(id[1]).sub(v(id[0])).cross(v(id[2]).sub(v(id[0]))); if (fN.dot(V3(n[0], n[1], n[2])) < 0) for (let i = 0; i < id.length; i += 3) [id[i], id[i + 1]] = [id[i + 1], id[i]];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(id); B.geo(g, B.m, col, s) };
  const K = 0x74736e; ex(-2.6, 2.6, -.35, 0, K, CONC); [-1.75, 0, 1.75].forEach(o => ex(o - .28, o + .28, -1.15, -.35, 0x6a6964, CONC)); [-2.6, 2.42].forEach(o => ex(o, o + .18, 0, .62, 0x7b7a74, CONC)); [-2.66, 2.60].forEach(o => ex(o, o + .06, -.35, -.20, 0x595853, CONC));
  [-2.51, 2.51].forEach(o => { ex(o - .025, o + .025, 1.12, 1.17, 0x9aa0a4, METAL); ex(o - .015, o + .015, .86, .89, 0x9aa0a4, METAL) }); [-.72, .72].forEach(o => ex(o - .035, o + .035, .05, .19, 0x8a7a6a, [.3, .9, .2, 0])); [2.72, -2.72].forEach(o => ex(o - .06, o + .06, -.62, -.50, 0x4b4e50, POLE)); ex(-.012, .012, 5.15, 5.17, 0x1a1412, METAL); ex(-.012, .012, 5.85, 5.87, 0x1a1412, METAL);
  let k = 0; for (let d = 6; d < TL - 20; d += 3, k++) { const [p, t] = at(d); if (p.z > 45 || p.z < -230) continue; const a = Math.atan2(t.x, t.z), n = sideN(t), X = o => p.x + n.x * o, Z = o => p.z + n.z * o;
    [2.51, -2.51].forEach(o => B.box(X(o), VY + .88, Z(o), .045, .54, .045, 0x9aa0a4, METAL)); B.box(p.x, VY + .03, p.z, 2.3, .08, .26, 0x5d5a54, CONC, 0, a, 0); B.box(p.x, VY - .75, p.z, 4.6, .5, .16, 0x62615c, CONC, 0, a, 0);
    if (k % 4 === 0) { /* pier with chamfered head */ B.at(new T.CylinderGeometry(.62, .66, VY - 1.9, 20), p.x, (VY - 1.9) / 2, p.z, 0x7a7974, CONC); B.box(p.x, VY - 1.42, p.z, 4.5, .54, 1.25, 0x75746f, CONC, 0, a, 0); B.box(p.x, VY - 1.8, p.z, 2.9, .3, 1.1, 0x75746f, CONC, 0, a, 0); for (let q = 0; q < 6; q++) B.cyl(p.x, .28 + q * .2, p.z, .672, .1, q % 2 ? 0x14150f : 0xa87d10, [.6, 0, .7, 0]); B.cyl(p.x + .7, 3, p.z, .05, 5.6, 0x8a8a84, PLAIN) }
    if (k % 3 === 1) [-1.0, 1.0].forEach(o => { B.box(X(o), VY - 1.2, Z(o), .16, .08, 1.35, 0x3f4244, POLE, 0, a, 0); B.box(X(o), VY - 1.25, Z(o), .09, .03, 1.25, 0xe4f2ff, GLOW(5.5), 0, a, 0) });
    if (k % 7 === 2) { B.cyl(X(2.35), VY + 3.1, Z(2.35), .075, 6.2, 0x5c6166, POLE); B.box(X(1.1), VY + 5.95, Z(1.1), 2.7, .07, .07, 0x5c6166, POLE, 0, a, 0); B.box(X(1.2), VY + 5.35, Z(1.2), 2.4, .045, .045, 0x5c6166, POLE, 0, a, .12); B.cyl(X(.3), VY + 5.75, Z(.3), .05, .25, 0x8a4a34, [.25, 0, .2, 0]) } } }

/* ================= train ================= */
const stripe = { value: new T.Color('#2a9d4f') }, livery = { value: 0 }, CL = 19.5; /* livery 1 paints the whole body in the stripe colour (streak rewards) */
/* Doors, windows, seats and passengers are all worked out per pixel from the position on the car body. */
const trainM = wet(lit({ metal: .85, rough: .32, env: 1.35 }), { uniforms: { uStripe: stripe, uLiv: livery }, vdecl: 'varying vec3 vO,vON;', vmain: 'vO=position;vON=normal;', fdecl: `varying vec3 vO,vON;uniform vec3 uStripe;uniform float uLiv;
  float bx(float v,float a,float b,float w){return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v));}float rr(vec2 p,vec2 b,float r,float w){vec2 q=abs(p)-b+r;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;return 1.-smoothstep(-w,w,d);}
  vec3 cabin(vec3 o,vec3 d){vec3 r=vec3(abs(d.x)<.002?.002:d.x,abs(d.y)<.002?.002:d.y,abs(d.z)<.002?.002:d.z);float tx=((r.x>0.?1.36:-1.36)-o.x)/r.x,ty=((r.y>0.?2.55:.30)-o.y)/r.y;float t=min(tx,ty);vec3 h=o+d*t;vec3 c;
    if(t==tx){float wz=abs(mod(h.z,5.)-2.5);c=vec3(.78,.76,.70);if(h.y>1.15&&h.y<2.05)c=wz<1.7?vec3(.015,.02,.026):c;else if(h.y<.98&&h.y>.55&&wz<1.75)c=vec3(.05,.13,.30);if(h.y>2.1)c=mix(vec3(.9),vec3(h21(floor(h.zz*2.2)),.55,h21(floor(h.zz*2.2)+4.)),.55);}
    else if(r.y>0.){c=vec3(.82);float s=abs(abs(h.x)-.62);c+=smoothstep(.10,.07,s)*3.6;}else c=vec3(.20,.19,.18);
    /* passengers: two rows of silhouettes between the viewer and the far wall */
    for(int i=0;i<2;i++){float px=(i==0?.45:-.55)*sign(d.x)*-1.;float tp=(px-o.x)/r.x;if(tp>0.&&tp<t){vec3 p=o+d*tp;float cz=floor(p.z/.62);float k=h21(vec2(cz,float(i)*7.+3.));if(k<.62){float u=(fract(p.z/.62)-.5)*.62+(k-.3)*.14;float hh=1.60+.18*fract(k*17.);float hd=length(vec2(u,(p.y-hh)*.82))-.092;float bd=max(abs(u)-.205+smoothstep(hh-.30,hh-.12,p.y)*.13,p.y-hh+.12);if(min(hd,bd)<0.){vec3 cl=hd<0.?(p.y>hh+.01?vec3(.02,.016,.014):vec3(.44,.29,.21)):mix(vec3(.03,.034,.045),vec3(.24,.20,.17),fract(k*31.));c=cl*1.05;t=tp;}}}}
    float st=(i_strap(o,d));return c*mix(1.,.55,st);}`.replace('vec3 cabin(', 'float i_strap(vec3 o,vec3 d){float t=((d.x>0.?.75:-.75)-o.x)/(abs(d.x)<.002?.002:d.x);if(t<0.)return 0.;vec3 p=o+d*t;float u=(fract(p.z/.42)-.5)*.42;float a=step(abs(u),.010)*step(1.95,p.y)*step(p.y,2.3);float r=abs(length(vec2(u,p.y-1.88))-.055);return max(a,step(r,.012));}\n  vec3 cabin('),
  frag: `{vec3 o=vO;float w=max(fwidth(o.y),fwidth(o.z))*.7+.0015;float side=step(.8,abs(vON.x));vec3 Vw=normalize(vWP-cameraPosition);
  diffuseColor.rgb=vec3(.60,.62,.64);float br=texture2D(uN,vec2(o.z*.02,o.y*2.6)).g;diffuseColor.rgb=mix(diffuseColor.rgb,uStripe,uLiv*.8);diffuseColor.rgb*=.90+.14*br;roughnessFactor=.26+.14*br;
  if(side>.5){vec3 ld;{vec3 ax=normalize(cross(vec3(0.,1.,0.),wN));float s=sign(vO.x);ld=vec3(dot(Vw,wN)*s,Vw.y,dot(Vw,ax)*s);}
    float dz=mod(o.z,5.)-2.5;float dr=bx(abs(dz),-1.,.665,w)*bx(o.y,.02,2.12,w);float sm=max(bx(abs(dz),.655,.685,w)*bx(o.y,.0,2.14,w),bx(abs(dz),-1.,.012,w)*bx(o.y,.02,2.12,w));sm=max(sm,bx(o.y,2.10,2.135,w)*step(abs(dz),.68));
    float dw=rr(vec2(abs(dz)-.335,o.y-1.50),vec2(.225,.42),.07,w);float zz=mod(o.z+2.5,5.)-2.5;float wn=rr(vec2(abs(zz)-.76,o.y-1.55),vec2(.70,.44),.07,w);float wf=rr(vec2(zz,o.y-1.55),vec2(1.52,.50),.10,w);float g=max(dw,wn);
    float edge=step(abs(o.z-${(CL / 2).toFixed(2)}),${(CL / 2 - .35).toFixed(2)});g*=edge;wf*=edge;dr*=edge;sm*=edge;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),wf);float band=max(bx(o.y,.52,.80,w)*(1.-dr*.0),bx(o.y,2.26,2.40,w));diffuseColor.rgb=mix(diffuseColor.rgb,uStripe*.85,band);metalnessFactor=mix(metalnessFactor,.1,max(band,wf));
    float rib=.5+.5*sin(o.y*150.);diffuseColor.rgb*=1.-.22*rib*step(o.y,.48)*clamp(1.-w*60.,0.,1.);diffuseColor.rgb*=1.-.8*sm;
    float num=bx(o.z,1.05,1.75,w)*bx(o.y,.90,1.02,w)*step(.35,fract(o.z*9.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),num);
    vec3 cb=w>.12?vec3(.62,.58,.50):cabin(vec3(o.x*.94,o.y,o.z),ld);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008),g);metalnessFactor*=1.-g;roughnessFactor=mix(roughnessFactor,.04,g);totalEmissiveRadiance+=cb*vec3(1.,.95,.86)*g*.82;
    uAO=smoothstep(-.25,.25,o.y);diffuseColor.rgb*=.55+.45*smoothstep(-.2,.6,o.y+.35*texture2D(uN,vec2(o.z*.1,.3)).r);}
  else if(vON.y>.5){diffuseColor.rgb=vec3(.20,.205,.21);roughnessFactor=.35;metalnessFactor=.4;}}`, own: true });
const noseM = wet(lit({ metal: .5, rough: .28, env: 1.35 }), { uniforms: { uStripe: stripe }, vdecl: 'varying vec3 vO,vON;', vmain: 'vO=position;vON=normal;', fdecl: `varying vec3 vO,vON;uniform vec3 uStripe;float rr(vec2 p,vec2 b,float r,float w){vec2 q=abs(p)-b+r;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;return 1.-smoothstep(-w,w,d);}`,
  frag: `{vec2 p=vO.xy;float w=max(fwidth(p.x),fwidth(p.y))*.7+.0015;diffuseColor.rgb=vec3(.60,.62,.64);if(vON.z>.35){float scr=rr(p-vec2(0.,1.83),vec2(1.24,.98),.22,w);float gls=max(rr(vec2(abs(p.x)-.80,p.y-1.72),vec2(.40,.60),.08,w),rr(p-vec2(0.,1.72),vec2(.30,.60),.06,w));
   diffuseColor.rgb=mix(uStripe*.85,vec3(.014,.015,.017),scr);if(p.y<.18)diffuseColor.rgb=vec3(.42);metalnessFactor=.1;roughnessFactor=mix(.24,.05,scr);
   vec3 glow=vec3(.30,.27,.22)*smoothstep(1.2,2.4,p.y)*(.5+.5*smoothstep(.9,.1,abs(p.x)));glow+=vec3(.10,.30,.22)*smoothstep(.10,.0,length((p-vec2(-.78,1.22))*vec2(.5,1.6)));float drv=min(length((p-vec2(-.78,1.60))*vec2(1.,.85))-.11,max(abs(p.x+.78)-.23,p.y-1.44));glow*=1.-.92*step(drv,0.);totalEmissiveRadiance+=glow*gls;
   float wp=smoothstep(.012,.004,abs((p.x-.55)-(p.y-1.15)*.42))*step(1.15,p.y)*step(p.y,1.95);diffuseColor.rgb+=wp*.05;totalEmissiveRadiance*=1.-wp;
   float lp=rr(vec2(abs(p.x)-.93,p.y-.62),vec2(.29,.105),.05,w);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),lp);float a=smoothstep(.085,.05,length(vec2(abs(p.x)-.84,p.y-.62)))+smoothstep(.085,.05,length(vec2(abs(p.x)-1.03,p.y-.62)));totalEmissiveRadiance+=vec3(1.,.95,.86)*lp*(a*9.+.3);
   float gap=smoothstep(.010,.004,abs(abs(p.x)-.36))*step(.25,p.y)*step(p.y,2.5);diffuseColor.rgb*=1.-.8*gap;}}`, own: true });
const underM = propM;
function buildTrain(train, NCAR, gap) {
  const H = [[-1.38, -.2], [1.38, -.2], [1.45, .35], [1.46, 2.30]], prof = () => { const s = new T.Shape(); s.moveTo(-1.38, -.2); H.slice(1).forEach(p => s.lineTo(p[0], p[1])); s.quadraticCurveTo(1.44, 2.86, 1.02, 3.02); s.quadraticCurveTo(.5, 3.14, 0, 3.15); s.quadraticCurveTo(-.5, 3.14, -1.02, 3.02); s.quadraticCurveTo(-1.44, 2.86, -1.46, 2.30); s.lineTo(-1.45, .35); s.lineTo(-1.38, -.2); return s };
  const body = new T.ExtrudeGeometry(prof(), { depth: CL, bevelEnabled: false, curveSegments: 7 }), out = [];
  const U = new Batch(), M = [.6, .5, .8, 0], z0 = 0;
  U.box(0, -.30, CL / 2, 2.5, .22, CL - .3, 0x26292c, M); [[-3.4, 1.6], [-.8, 2.6], [2.6, 2.0]].forEach(([z, l]) => U.box(0, -.62, CL / 2 + z, 2.2, .5, l, 0x1b1d20, M)); [2.6, CL - 2.6].forEach(z => { U.box(0, -.55, z, 2.2, .22, 2.9, 0x202326, M); [-.95, .95].forEach(o => [-.72, .72].forEach(x => U.at(CYL, x, -.55, z + o, 0x4a4540, [.35, .9, .4, 0], 0, 0, Math.PI / 2, .40, .12, .40))) });
  U.box(0, 3.24, 5, 1.7, .26, 3.2, 0x8f9496, PAINT); U.box(0, 3.24, 14.5, 1.7, .26, 3.2, 0x8f9496, PAINT); for (let k = 0; k < 8; k++) [5, 14.5].forEach(z => U.box(0, 3.375, z - 1.2 + k * .34, 1.4, .01, .12, 0x222527, PLAIN)); [2.3, CL - 2.3].forEach(z => U.cyl(0, 3.2, z, .2, .1, 0x8f9496, PAINT));
  const Gp = new Batch(); Gp.box(0, 1.35, CL + gap / 2, 2.35, 2.75, gap + .1, 0x121416, RUB); for (let k = 0; k < 5; k++) Gp.box(0, 1.35, CL + .1 + k * .13, 2.5, 2.9, .035, 0x1d2022, RUB);
  const P = new Batch(), pc = 0x77706a; [-.55, .55].forEach(x => { P.tube([V3(x, 3.3, 9.0), V3(x * .8, 3.95, 9.75), V3(x * .7, 4.35, 9.1)], .022, pc, METAL, 8, 5) }); P.box(0, 4.37, 9.1, 1.7, .04, .28, 0x3c3530, METAL); P.box(0, 3.28, 9.3, 1.5, .1, 1.3, 0x5b5752, METAL);
  const uM = U.mesh(propM).geometry, gM = Gp.mesh(propM).geometry, pM = P.mesh(propM).geometry;
  for (let c = 0; c < NCAR; c++) { const g = new T.Group(); train.add(g); out.push(g); [[body, trainM], [uM, propM], ...(c ? [[gM, propM]] : []), ...(c % 2 ? [[pM, propM]] : [])].forEach(([a, m]) => { const o = new T.Mesh(a, m); o.position.z = -CL / 2; o.userData.dyn = true; g.add(o) }) }
  const cab = new T.Group(); out[0].add(cab); cab.position.z = CL / 2;
  const nose = new T.Mesh(new T.ExtrudeGeometry(prof(), { depth: .14, bevelEnabled: true, bevelThickness: .30, bevelSize: .17, bevelOffset: -.17, bevelSegments: 7, curveSegments: 10 }), noseM); nose.position.z = .02; nose.userData.dyn = true; cab.add(nose);
  const sk = new Batch(); sk.box(0, -.52, .18, 2.3, .6, .3, 0x3a3d40, M); sk.box(0, -.30, .5, .34, .24, .5, 0x1c1d1f, METAL); const skm = sk.mesh(propM); cab.add(skm); return { cars: out, cab } }

/* ================= the city reflected in glass and metal ================= */
const cubeCam = new T.CubeCamera(.3, 500, cubeRT); cubeCam.position.set(-.5, 2.2, -8); sc.add(cubeCam);
function capture(R, hide) { const was = [EV.uSnow.value, EV.uBlk.value.y, EV.uBlk.value.z, EV.uFest.value, EV.uFw.value.clone(), EV.uDr.value.w, EV.uTorch.value.w]; EV.uSnow.value = EV.uBlk.value.y = EV.uBlk.value.z = EV.uFest.value = EV.uDr.value.w = EV.uTorch.value.w = 0; EV.uFw.value.set(0, 0, 0); /* events come and go, this picture stays */
  const vis = hide.concat([rain, splash, flakes, steam, cones, ...pGeos, uMesh, sMesh, ...carMs, wheels, mirrors, cabSigns, pools, shade]).filter(o => o && o.visible); vis.forEach(o => o.visible = false); const lg = lowGround.visible; lowGround.visible = true; uEnv.value = null;
  try { cubeCam.update(R, sc) } finally { [EV.uSnow.value, EV.uBlk.value.y, EV.uBlk.value.z, EV.uFest.value, , EV.uDr.value.w, EV.uTorch.value.w] = was; EV.uFw.value.copy(was[4]); uEnv.value = cubeRT.texture; vis.forEach(o => o.visible = true); lowGround.visible = lg } }

function finish() { const m = B.mesh(propM); m.renderOrder = -3; sc.add(m) } /* call once the viaduct is in */
return { EV, STREET, batch: () => new Batch(), mesher, sEll, sCone, smin, smax, cars, uN, uTint, uT, uRain, wet, lit, propM, glassM, signM, facadeM, district, crowd, drive, puff, rain, splash, flakes, flakeKind, viaduct, buildTrain, stripe, livery, finish, capture, groundGeo, GROUND_SHADER, wireGround, lowGround, ent, cube, cubeM, drawCube, drawName, vendHits, eggHits, eyeM, tail, cat, noMirror: [steam, cones, pools, shade, sMesh, mirrors], parts: { people: [...pGeos, uMesh, sMesh], cars: [...carMs, wheels, mirrors, cabSigns], steam: [steam, cones, pools, shade], sky } };
};
