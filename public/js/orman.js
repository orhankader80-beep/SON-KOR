// Orman, gökyüzü, ateş, hava. Kaplamalar ve modeller Poly Haven (CC0).
import * as THREE from 'three';
import { GLTFLoader } from '../lib/eklenti/loaders/GLTFLoader.js';
import { Efekt, KADEME } from './efekt.js';

export const kis = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const yum = (a, b, t) => { t = kis((t - a) / (b - a)); return t * t * (3 - 2 * t); };
export const kar = (a, b, t) => a + (b - a) * t;
export const yakin = (a, b, hiz, dt) => a + (b - a) * (1 - Math.exp(-hiz * dt));
export function yukseklik(x, z) {
  return yum(13, 38, Math.hypot(x, z)) * (1.5 * Math.sin(x * .055 + 1.3) * Math.cos(z * .048 - .7) + .7 * Math.sin(x * .11 + z * .087) + .25 * Math.sin(z * .23 - x * .19));
}
const YUK = `float yuks(vec2 p){return smoothstep(13.,38.,length(p))*(1.5*sin(p.x*.055+1.3)*cos(p.y*.048-.7)+.7*sin(p.x*.11+p.y*.087)+.25*sin(p.y*.23-p.x*.19));}\n`;
export const GUR = `float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*gr(p);p=p*2.03+7.1;a*=.5;}return v;}\n`;
export function rastgele(t) {
  return () => { t |= 0; t = t + 0x6D2B79F5 | 0; let r = Math.imul(t ^ t >>> 15, 1 | t); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; };
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Parçaları tek geometride birleştirir; UV'yi dünya ölçeğinde kutu izdüşümüyle üretir
export function birlestir(parcalar, uvOlcek = .5) {
  const ko = [], no = [], re = [], uv = [], c = new THREE.Color();
  for (const { g, renk = '#fff', p = [0, 0, 0], d = [0, 0, 0], o = [1, 1, 1], uvK, donuk } of parcalar) {
    const h = g.index ? g.toNonIndexed() : g.clone(), yerel = h.attributes.position.clone(), yn = h.attributes.normal.clone(), eski = h.attributes.uv;
    h.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...d)), V(...o)));
    c.set(renk); const kx = (p[0] * 1.7 + p[1] * 3.1 + p[2] * 2.3) % 7;
    for (let i = 0; i < yerel.count; i++) {
      ko.push(h.attributes.position.getX(i), h.attributes.position.getY(i), h.attributes.position.getZ(i));
      no.push(h.attributes.normal.getX(i), h.attributes.normal.getY(i), h.attributes.normal.getZ(i)); re.push(c.r, c.g, c.b);
      if (uvK && eski) { uv.push(eski.getX(i) * uvK[0], eski.getY(i) * uvK[1]); continue; }
      const x = yerel.getX(i), y = yerel.getY(i), z = yerel.getZ(i), ax = Math.abs(yn.getX(i)), ay = Math.abs(yn.getY(i)), az = Math.abs(yn.getZ(i));
      let a, b; if (ax > ay && ax > az) [a, b] = [z, y]; else if (ay > az) [a, b] = [x, z]; else [a, b] = [x, y];
      if (donuk) [a, b] = [b, a]; uv.push(a * uvOlcek + kx, b * uvOlcek + kx * .37);
    }
  }
  const s = new THREE.BufferGeometry();
  s.setAttribute('position', new THREE.Float32BufferAttribute(ko, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3));
  s.setAttribute('color', new THREE.Float32BufferAttribute(re, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return s;
}
export const kutu = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const sil = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);

export function parilti(renk, boy) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 10; i++) d.addColorStop(i / 10, `rgba(255,255,255,${((1 - i / 10) ** 2.6).toFixed(3)})`);
  g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: renk, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  s.scale.setScalar(boy); return s;
}

// Noktalardan geçen, ucu incelen organik dal
export function dalTup(nok, kal, uc = .15, bol = 14, kes = 8) {
  const eg = new THREE.CatmullRomCurve3(nok.map(p => p.isVector3 ? p : V(...p))), g = new THREE.TubeGeometry(eg, bol, 1, kes), ps = g.attributes.position;
  for (let i = 0; i < ps.count; i++) { const t = Math.floor(i / (kes + 1)) / bol, m = eg.getPointAt(Math.min(1, t)), k = kal * kar(1, uc, t) * (1 + .16 * Math.sin(i * 1.9) + .1 * Math.sin(t * 23)); ps.setXYZ(i, m.x + (ps.getX(i) - m.x) * k, m.y + (ps.getY(i) - m.y) * k, m.z + (ps.getZ(i) - m.z) * k); } g.computeVertexNormals(); return g;
}
// Kuru ağaç: dallanan tüpler. Budak da bu geometriyi giyer.
function kuruAgac(tohum) {
  const r = rastgele(tohum), p = [];
  const dal = (a, yon, uz, kal, der) => {
    const n = der === 0 ? 7 : 4, nok = [a.clone()], y = yon.clone();
    for (let i = 0; i < n; i++) { y.add(V((r() - .5) * .42, (r() - .35) * .2, (r() - .5) * .42)).normalize(); nok.push(nok[i].clone().addScaledVector(y, uz / n)); }
    const eg = new THREE.CatmullRomCurve3(nok), kes = der === 0 ? 9 : der === 1 ? 6 : 4, g = new THREE.TubeGeometry(eg, n * 2, 1, kes), ps = g.attributes.position;
    for (let i = 0; i < ps.count; i++) { const t = Math.floor(i / (kes + 1)) / (n * 2), m = eg.getPointAt(Math.min(1, t)), k = kal * (1 - t * .86) * (der === 0 && t < .12 ? 1 + (.12 - t) * 5 : 1) * (1 + .12 * Math.sin(i * 2.7)); ps.setXYZ(i, m.x + (ps.getX(i) - m.x) * k, m.y + (ps.getY(i) - m.y) * k, m.z + (ps.getZ(i) - m.z) * k); }
    g.computeVertexNormals(); p.push({ g, uvK: [2, uz / 1.6], renk: der ? '#a09488' : '#8d8278' });
    if (der < 2) { const s = der === 0 ? 8 : 3; for (let i = 0; i < s; i++) { const t = der === 0 ? .36 + i * .078 : .35 + i * .22, b = i * 2.4 + r(); dal(eg.getPointAt(t), V(Math.sin(b), .35 + r() * .5, Math.cos(b)).normalize(), uz * (der === 0 ? .36 - i * .018 : .5), kal * (1 - t * .8) * .52, der + 1); } }
  };
  dal(V(0, -.3, 0), V(0, 1, 0), 7.6, .23, 0); return birlestir(p);
}

function camAgaci(tur, az) { // az: uzak görünüm için sade hali
  const r = rastgele(21 + tur), H = tur ? 11.5 : 8.6, hb = tur ? 3.1 : 1.1, Lm = tur ? 2.5 : 2.7, kat = Math.round((tur ? 19 : 19) * (az ? .6 : 1));
  const govde = birlestir([{ g: sil(.03, tur ? .26 : .24, H, az ? 5 : 9), p: [0, H / 2 - .35, 0], uvK: [2, H / 1.7], renk: '#b9aca0' }, ...(az ? [] : [{ g: sil(.24, .46, .55, 9), p: [0, .0, 0], uvK: [2, .4], renk: '#a89a8c' }])]);
  const ko = [], no = [], uv = [], re = [];
  for (let i = 0; i < kat; i++) {
    const t = i / (kat - 1), y = kar(hb, H - .55, t ** .93), L = Lm * (1 - t) ** .78 * (.88 + r() * .24) + .42, n = az ? 5 : t > .85 ? 5 : 8, b0 = r() * 6.3;
    for (let j = 0; j < n; j++) {
      const a = b0 + j / n * 6.283 + (r() - .5) * .5, l = L * (.82 + r() * .3), w = l * (az ? .66 : .46), e = kar(-.34, .62, t) + (r() - .5) * .16, sark = kar(.42, .12, t), at = r() < .5 ? 0 : .5, rol = (r() - .5) * .9 + (!az && j % 2 ? .75 : 0), m = az ? 1 : 3;
      const dx = Math.sin(a), dz = Math.cos(a), sx = dz, sz = -dx, sat = [];
      for (let k = 0; k <= m; k++) { const q = k / m, u = q * l, yy = y + Math.sin(e) * u - sark * q * q * l * .55, dd = Math.cos(e) * u; for (const s of [-1, 1]) sat.push([dx * dd + sx * s * w * .5, yy + s * w * .5 * Math.sin(rol), dz * dd + sz * s * w * .5, at + (s > 0 ? .5 : 0), q, q]); }
      for (let k = 0; k < m; k++) for (const v of [0, 1, 2, 2, 1, 3]) { const s = sat[k * 2 + v]; ko.push(s[0], s[1], s[2]); uv.push(kis(s[3], .004, .996), kis(s[4], .01, .99)); const nn = V(s[0] * .8, .55 + (s[1] - y) * .3, s[2] * .8).normalize(); no.push(nn.x, nn.y, nn.z); const g = kar(.3, 1.25, s[5]) * kar(.8, 1.2, t); re.push(g * .62, g * .66, g * .62); }
    }
  }
  const y = new THREE.BufferGeometry(); y.setAttribute('position', new THREE.Float32BufferAttribute(ko, 3)); y.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); y.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); y.setAttribute('color', new THREE.Float32BufferAttribute(re, 3));
  return [govde, y];
}

// Uzaklaştıkça iğnelerin erimesini/topaklanmasını önleyen, kaplama oranı korunmuş mip zinciri
function kapsamaMip(doku, esik) {
  const im = doku.image, W = im.width, H = im.height, oku = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); return g.getImageData(0, 0, w, h); };
  const oran = (d, k) => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] * k > esik * 255) n++; return n / (d.length / 4); }, a = oku(W, H), hedef = oran(a.data, 1), mip = [im]; let R = 0, G = 0, B = 0, N = 0; for (let i = 0; i < a.data.length; i += 4) if (a.data[i + 3] > 200) { R += a.data[i]; G += a.data[i + 1]; B += a.data[i + 2]; N++; }
  for (let w = W >> 1, h = H >> 1; ; w = Math.max(1, w >> 1), h = Math.max(1, h >> 1)) { const d = oku(w, h), q = d.data; let lo = .3, hi = 6; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; oran(q, m) < hedef ? lo = m : hi = m; } for (let i = 0; i < q.length; i += 4) { if (q[i + 3] < 8) { q[i] = R / N; q[i + 1] = G / N; q[i + 2] = B / N; } q[i + 3] = Math.min(255, q[i + 3] * hi); } mip.push(d); if (w === 1 && h === 1) break; }
  doku.mipmaps = mip; doku.generateMipmaps = false; doku.wrapS = doku.wrapT = THREE.ClampToEdgeWrapping; doku.needsUpdate = true;
}

function kayaGeo(tohum, det = 4) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, r = rastgele(tohum), dz = [...Array(9)].map(() => [V(r() - .5, r() - .5, r() - .5).normalize(), .55 + r() * .35]), v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let k = 1; for (const [n, d] of dz) { const q = v.dot(n); if (q > d) k = Math.min(k, d / q); } k *= 1 + .035 * Math.sin(v.x * 9 + v.y * 7) + .03 * Math.sin(v.z * 13 - v.y * 5); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return birlestir([{ g }], .7);
}

export class Orman {
  static async yukle(tuval, kademeNo, ilerleme) {
    const s = new Orman(), top = { n: 0, b: 0 }; const say = p => { top.n++; return p.then(v => { ilerleme(++top.b / top.n); return v; }); };
    const TL = new THREE.TextureLoader(), GL = new GLTFLoader(); s.t = {}; s.m = {};
    const doku = (ad, renkli) => say(TL.loadAsync(`varlik/${ad}.webp`)).then(d => { d.wrapS = d.wrapT = THREE.RepeatWrapping; d.anisotropy = kademeNo > 1 ? 8 : 4; if (renkli) d.colorSpace = THREE.SRGBColorSpace; s.t[ad] = d; });
    await Promise.all([...['yosun', 'yaprak', 'toprak', 'kabuk', 'tahta', 'kaya'].flatMap(a => [doku(a + '_d', 1), doku(a + '_n'), doku(a + '_a')]), doku('cam', 1), doku('yaprakcik', 1),
      ...['egrelti', 'balta', 'fener', 'ocak', 'sandik', 'lamba'].map(a => say(GL.loadAsync(`varlik/${a}.gltf`)).then(g => { s.m[a] = g.scene; g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.envMapIntensity = 1; if (o.material.transparent) { o.castShadow = false; } } }); }))]);
    s.baslat(tuval, kademeNo); return s;
  }

  baslat(tuval, no) {
    this.kNo = no; const k = this.k = { ...KADEME[no] };
    const r = this.cizer = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
    this.s = new THREE.Scene(); this.s.fog = new THREE.FogExp2(0, .02);
    this.kamera = new THREE.PerspectiveCamera(74, 1, .06, 420); this.kamera.rotation.order = 'YXZ'; this.s.add(this.kamera);
    this.ef = new Efekt(r, k);
    this.u = { t: { value: 0 }, p: { value: new THREE.Vector2() }, ruzgar: { value: 1 }, islak: { value: 0 } };
    this.hemi = new THREE.HemisphereLight(); this.s.add(this.hemi);
    const g = this.gokI = new THREE.DirectionalLight(); g.castShadow = true; g.shadow.mapSize.setScalar(k.golge); Object.assign(g.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 170 }); g.shadow.bias = -.0006; g.shadow.normalBias = .06; g.shadow.radius = 2.2; g.shadow.autoUpdate = false; this.s.add(g, g.target);
    this.lambaI = [0, 1].map(() => { const l = new THREE.PointLight(0xff9a4c, 0, 17, 1.7); this.s.add(l); return l; });
    this.isikKaynak = [];
    const kn = (a, o = {}) => new THREE.MeshStandardMaterial({ map: this.t[a + '_d'], normalMap: this.t[a + '_n'], roughnessMap: this.t[a + '_a'], aoMap: null, vertexColors: true, metalness: 0, roughness: 1, ...o });
    this.mat = { kabuk: kn('kabuk'), tahta: kn('tahta'), kaya: kn('kaya'), komur: kn('kaya', { map: null, color: '#141416', roughness: .42 }), duz: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }) };
    this.mat.kaya.normalScale.setScalar(1.4);
    this.yaprakMat(); this.gok(); this.sisDuvari(); this.yagmur(); this.ates(); this.ortamIsik();
    this.gece = 0; this.firtina = 0; this.sonG = 0; this.simsek = 0; this.duvarR = 41; this.guc = 1; this.kare = 0; this.boyutla();
  }
  boyutla() { if (!innerWidth || !innerHeight) return; this.ef.boyutla(innerWidth, innerHeight); this.kamera.aspect = innerWidth / innerHeight; this.kamera.updateProjectionMatrix(); }

  ortamIsik() { // metal ve ıslak yüzeylerin yansıtacağı sade bir ortam
    const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;void main(){float y=normalize(v).y;vec3 c=mix(vec3(.16,.2,.17),vec3(.62,.75,.82),smoothstep(-.15,.7,y));c+=vec3(1.4,1.1,.8)*smoothstep(.9,1.,dot(normalize(v),normalize(vec3(.5,.7,.4))));gl_FragColor=vec4(c,1.);}' })));
    const p = new THREE.PMREMGenerator(this.cizer); this.s.environment = p.fromScene(s, .03).texture; p.dispose();
  }

  yaprakMat() {
    kapsamaMip(this.t.cam, .38); kapsamaMip(this.t.yaprakcik, .4);
    // Güneş/ay yaprağın arkasındayken ışığın içinden süzülmesi
    const mipB = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\ndiffuseColor*=texture2D(map,vMapUv,-1.25);\n#endif'); }; const gecir = '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\nreflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*(pow(saturate(dot(-normalize(vViewPosition),directionalLights[0].direction)),5.)*.3+.035);\n#endif\n'; this.gecir = gecir;
    const salin = (m, sert) => { m.onBeforeCompile = s => { s.uniforms.uT = this.u.t; s.uniforms.uR = this.u.ruzgar; s.vertexShader = 'uniform float uT,uR;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float fz=instanceMatrix[3][0]*.13+instanceMatrix[3][2]*.17;float sl=max(position.y-1.,0.);transformed.x+=(sin(uT*.9+fz)+.5*sin(uT*2.1+fz*2.))*sl*sl*.0016*uR;transformed.z+=cos(uT*.8+fz)*sl*sl*.0012*uR;
      ${sert ? '' : 'float uc=length(position.xz);transformed.y+=sin(uT*2.6+fz*3.+position.x*2.+position.z*2.)*uc*.022*uR;transformed.x+=cos(uT*3.1+position.y*3.+fz)*uc*.012*uR;'}
      #endif`); if (!sert) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', gecir).replace('#include <normal_fragment_begin>', 'float faceDirection=gl_FrontFacing?1.:-1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.88,.42,uI);').replace('void main() {', 'uniform float uI;\nvoid main() {'); if (!sert) { s.uniforms.uI = this.u.islak; mipB(s); } }; return m; };
    this.mat.ibre = salin(new THREE.MeshStandardMaterial({ map: this.t.cam, vertexColors: true, alphaTest: .38, side: THREE.DoubleSide, roughness: .85, alphaToCoverage: this.k.msaa > 0, shadowSide: THREE.DoubleSide }));
    this.mat.govde = salin(this.mat.kabuk.clone(), true);
    this.mat.yaprak = new THREE.MeshStandardMaterial({ map: this.t.yaprakcik, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .5, alphaToCoverage: this.k.msaa > 0 }); this.mat.yaprak.onBeforeCompile = s => { mipB(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', gecir).replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  }

  gok() {
    this.gu = { ust: { value: new THREE.Color() }, alt: { value: new THREE.Color() }, gece: { value: 0 }, son: { value: 0 }, t: this.u.t, yon: { value: V(0, 1, 0) }, bulut: { value: 0 }, parlak: { value: 1 } };
    const m = this.kubbe = new THREE.Mesh(new THREE.SphereGeometry(380, 48, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.gu,
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 ust,alt,yon;uniform float gece,son,t,bulut,parlak;${GUR}
      void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(alt,ust,pow(y,.5));vec2 q=d.xz/(y+.22);float acik=gece*(1.-bulut)*smoothstep(.02,.3,y);
      for(int k=0;k<2;k++){vec2 w=q*(k==0?55.:120.);vec2 g=floor(w);float s=hs(g+float(k)*9.);vec2 f=fract(w)-.5-(vec2(hs(g+3.),hs(g+5.))-.5)*.6;c+=mix(vec3(.7,.82,1.),vec3(1.,.86,.7),hs(g+1.))*step(k==0?.982:.965,s)*smoothstep(.13,.0,length(f))*(.5+.5*sin(t*2.3+s*900.))*acik*(k==0?1.6:.6);}
      float sy=fbm(vec2(q.x*.9+q.y*.6,q.y*.3)*2.);c+=vec3(.10,.11,.17)*smoothstep(.45,.8,sy)*acik;
      float a=fbm(vec2(q.x*1.5+t*.018,q.y*.45-t*.03));float ser=smoothstep(.46,.72,a)*smoothstep(.08,.3,y)*smoothstep(.9,.4,y)*(.55+.45*gr(vec2(q.x*14.+t*.3,1.)));c+=mix(vec3(.03,.34,.22),vec3(.75,.035,.04),son)*ser*gece*(son*1.3+.28)*(1.-bulut*.7);
      float ay=dot(d,yon);vec3 dl=d-yon*ay;float kr=fbm(dl.xz*70.+3.);c+=mix(vec3(1.,.8,.5),vec3(.86,.93,1.),gece)*(smoothstep(.99935,.99955,ay)*mix(9.,2.2*(.55+kr*.7),gece)+pow(max(ay,0.),420.)*.55+pow(max(ay,0.),24.)*.09)*(1.-bulut*.93);
      float b=fbm(q*1.1+vec2(t*.012,t*.004)),b2=fbm(q*1.1+vec2(t*.012,t*.004)+yon.xz*.12);float ka=smoothstep(.42-bulut*.35,.85-bulut*.3,b)*smoothstep(0.,.22,y);vec3 br=alt*(1.05+max(0.,b-b2)*5.)*mix(1.15,.75,gece);c=mix(c,br,ka*(.62+bulut*.3));gl_FragColor=vec4(c*parlak,1.);}` }));
    m.frustumCulled = false; m.renderOrder = -10; this.s.add(m);
  }

  sisDuvari() {
    this.duvar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 40, 128, 1, true), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, uniforms: { t: this.u.t, gece: this.gu.gece, sr: { value: this.s.fog.color } },
      vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: `varying vec2 u;varying vec3 w;uniform float t,gece;uniform vec3 sr;${GUR}
      void main(){float a=atan(w.x,w.z);float R=length(w.xz);vec2 q=vec2(sin(a)*R,cos(a)*R)*.07;q+=vec2(w.y*.11,-w.y*.05);vec2 b=vec2(fbm(q+vec2(t*.03,-t*.02)),fbm(q+5.-vec2(t*.025,t*.03)));float n=fbm(q*1.1+b*1.5+vec2(0.,w.y*.05));float k=smoothstep(.95,.12,u.y+(n-.5)*.75);
      vec3 c=sr*mix(.72,.35,gece)*(.62+n*.6);gl_FragColor=vec4(c,k*smoothstep(.0,.5,n+.18)*.97);}` }));
    this.duvar.position.y = 16; this.duvar.renderOrder = 5; this.s.add(this.duvar);
  }

  yagmur() {
    const n = [900, 1800, 3200, 5200][this.kNo], a = new Float32Array(n * 6), uc = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = Math.random() * 30, y = Math.random() * 18, z = Math.random() * 30; a.set([x, y, z, x, y, z], i * 6); uc[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('uc', new THREE.BufferAttribute(uc, 1));
    this.ygu = { t: this.u.t, k: { value: V() }, g: { value: 0 }, r: { value: new THREE.Color() } };
    this.damla = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: this.ygu, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float uc;uniform float t;uniform vec3 k;varying float a;varying float f;void main(){vec3 p=position;p.y-=t*21.;p.x+=t*2.;p=mod(p-k+vec3(15.,9.,15.),vec3(30.,18.,30.))-vec3(15.,9.,15.)+k;p.y+=uc*.6;p.x-=uc*.06;a=uc;f=1./(1.+dot(p.xz,p.xz)*.02);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: 'uniform float g;uniform vec3 r;varying float a,f;void main(){gl_FragColor=vec4((r+vec3(1.4,.6,.2)*f)*.3*g*(1.-a*.75),1.);}' }));
    this.damla.frustumCulled = false; this.s.add(this.damla);
  }

  ates() {
    const g = this.ocak = new THREE.Group(); this.s.add(g); const r = rastgele(3);
    const tas = this.m.ocak.clone(); tas.scale.set(1.65, 1.5, 1.65); tas.position.y = .12; tas.traverse(o => o.isMesh && (o.castShadow = false)); g.add(tas);
    const od = []; for (let i = 0; i < 7; i++) { const a = i * .9; od.push({ g: sil(.075, .1, 1.3, 9), renk: i % 2 ? '#3a2c24' : '#6b5546', uvK: [1.4, 1], p: [Math.sin(a) * .3, .42, Math.cos(a) * .3], d: [Math.cos(a) * .95, 0, -Math.sin(a) * .95] }); }
    const ok = new THREE.Mesh(birlestir(od), this.mat.kabuk); ok.receiveShadow = true; g.add(ok);
    const ot = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; ot.push({ g: sil(.25, .27, 2, 14), renk: '#c9b8a6', uvK: [2, 1.2], p: [Math.sin(a) * 3.15, .22, Math.cos(a) * 3.15], d: [Math.PI / 2, 0, a + Math.PI / 2] }); }
    const om = new THREE.Mesh(birlestir(ot), this.mat.kabuk); om.castShadow = om.receiveShadow = true; g.add(om);
    this.kor = new THREE.Mesh(new THREE.CircleGeometry(.72, 24).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: this.u.t, g: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t,g;${GUR}void main(){float n=fbm(u*9.+t*.08);float k=smoothstep(.5,.1,length(u-.5));gl_FragColor=vec4(vec3(3.4,.62,.08)*pow(n*1.5,3.)*k*(g+.06),1.);}` })); this.kor.position.y = .3; g.add(this.kor);
    this.au = { t: this.u.t, g: { value: 1 }, k: { value: 0 } };
    this.alevler = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.3).translate(0, 1.6, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, uniforms: { ...this.au, k: { value: i * 7.3 } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform float t,g,k;${GUR}
      void main(){vec2 p=vec2((u.x-.5)*2.,u.y);float T=t*1.25+k;vec2 w=vec2(fbm(vec2(p.x*2.2+k,p.y*1.9-T*1.7)),fbm(vec2(p.x*2.4+4.,p.y*2.2-T*2.1)));p.x+=(w.x-.5)*1.05*p.y;float n=fbm(vec2(p.x*4.2+k,p.y*2.6-T*3.2)+w*1.2);
      float ge=mix(.58,.02,pow(p.y,.72));float f=smoothstep(ge,ge*.05,abs(p.x))*smoothstep(.02,.16,p.y);f*=smoothstep(.12,.78,n+(1.-p.y)*.62-.18);f*=smoothstep(1.,.55,p.y);
      vec3 c=mix(vec3(1.4,.12,.01),vec3(4.2,1.25,.18),smoothstep(.12,.6,f));c=mix(c,vec3(7.,4.2,1.7),smoothstep(.6,1.,f)*(1.-p.y*.8));c+=vec3(.05,.14,.6)*smoothstep(.14,.02,p.y)*f;gl_FragColor=vec4(c*f*g*.62,1.);}` })); m.renderOrder = 6; g.add(m); return m; });
    this.hale = parilti(0xff7a2a, 9); this.hale.position.y = 1.3; g.add(this.hale);
    const l = this.atesI = new THREE.PointLight(0xffa566, 100, 50, 1.55); l.position.y = 1.55; if (this.k.atesGolge) { l.castShadow = true; l.shadow.mapSize.setScalar(this.k.atesGolge); l.shadow.camera.near = .55; l.shadow.camera.far = 34; l.shadow.bias = -.004; l.shadow.normalBias = .05; l.shadow.radius = 3; l.shadow.autoUpdate = false; } g.add(l);
    const n = 130, k = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) k[i] = Math.random(); const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.BufferAttribute(k, 3));
    this.ku = { t: this.u.t, g: { value: 1 }, patla: { value: 0 }, h: { value: 900 } };
    const kv = new THREE.Points(kg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: this.ku,
      vertexShader: 'uniform float t,patla,h;varying float a;void main(){float s=fract(position.x+t*(.1+position.y*.17));float q=position.z*6.28+t*.8;vec3 p=vec3(sin(q)*(.2+s*1.3)+sin(t*1.7+position.y*30.)*s*.7,.5+s*(5.+patla*3.5),cos(q)*(.2+s*1.3)+cos(t*1.3+position.x*30.)*s*.7);a=pow(1.-s,1.4)*(.55+.45*sin(t*23.+position.z*40.));vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=min(26.,h*(.022+patla*.02)*(1.-s*.6)/-v.z);gl_Position=projectionMatrix*v;}',
      fragmentShader: 'uniform float g;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(6.,1.9,.35)*smoothstep(.5,.0,d)*a*g,1.);}' })); kv.frustumCulled = false; g.add(kv);
    this.duman = [...Array(12)].map((_, i) => { const s = parilti(0x8a7f78, 1); s.material.blending = THREE.NormalBlending; s.userData.f = i / 12; g.add(s); return s; });
    this.halka = new THREE.Mesh(new THREE.RingGeometry(.988, 1, 160).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.halka.position.y = .1; g.add(this.halka);
  }

  zemin(D) {
    const g = new THREE.PlaneGeometry(380, 380, 220, 220).rotateX(-Math.PI / 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, yukseklik(a.getX(i), a.getZ(i))); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ roughness: 1 }), T = this.t;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { d1: { value: T.yosun_d }, d2: { value: T.yaprak_d }, d3: { value: T.toprak_d }, n1: { value: T.yosun_n }, n2: { value: T.yaprak_n }, uI: this.u.islak, uT: this.u.t });
      s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      s.fragmentShader = `varying vec3 vW;uniform sampler2D d1,d2,d3,n1,n2;uniform float uI,uT;${GUR}vec4 zW;float zSu;\n` + s.fragmentShader
        .replace('#include <map_fragment>', `vec2 w=vW.xz;float r=length(w),b1=fbm(w*.09+3.),b2=fbm(w*.45);vec2 e=mat2(.8,-.6,.6,.8)*w;
        vec3 c1=mix(texture2D(d1,w*.32).rgb,texture2D(d1,e*.11).rgb,.4),c2=mix(texture2D(d2,w*.42).rgb,texture2D(d2,e*.15).rgb,.35),c3=texture2D(d3,w*.34).rgb;
        float kY=smoothstep(.44,.6,b1+(dot(c2,vec3(.33))-.2)*.5+(b2-.5)*.35),kT=smoothstep(10.5,5.5,r+(b2-.5)*7.+(dot(c1,vec3(.33))-.25)*5.);
        c1*=vec3(.42,.46,.33);c2*=vec3(.7,.64,.57);vec3 zc=mix(mix(c1,c2,kY),c3*.62,kT);zc*=mix(.62,1.12,b2);zc=mix(zc,vec3(.02,.016,.014),smoothstep(1.9,.7,r)*.85);
        zSu=uI*smoothstep(.56,.42,fbm(w*.33+11.))*smoothstep(2.5,5.,r);zW=vec4(kY,kT,b2,0.);zc*=mix(1.,.5,uI*.75);zc=mix(zc,zc*.35,zSu);diffuseColor.rgb*=zc;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.96,.5,uI),.06,zSu);')
        .replace('#include <normal_fragment_maps>', `vec3 na=mix(texture2D(n1,w*.32).xyz,texture2D(n2,w*.42).xyz,max(zW.x,zW.y))*2.-1.;na.xy*=mix(1.1,.06,zSu);if(zSu>.01){vec2 k=floor(w*1.6);vec2 f=fract(w*1.6)-.5;float ph=fract(uT*1.3+hs(k));float dd=length(f);na.xy+=f/max(dd,.01)*sin((dd-ph*.55)*42.)*smoothstep(.12,0.,abs(dd-ph*.55))*(1.-ph)*.5*zSu;}
        vec3 wn=inverseTransformDirection(normal,viewMatrix);normal=normalize((viewMatrix*vec4(normalize(wn+vec3(na.x,0.,-na.y)),0.)).xyz);`);
    };
    const z = new THREE.Mesh(g, m); z.receiveShadow = true; D.add(z);
  }

  kur(d) {
    if (this.dunya) { this.s.remove(this.dunya); this.dunya.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); }
    const D = this.dunya = new THREE.Group(); this.s.add(D); this.d = d; const r = rastgele(d.tohum), gl = m => { m.castShadow = m.receiveShadow = true; return m; };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    this.zemin(D); this.agaclar(d, D); this.cimen(D); this.egreltiler(d, D);
    const gr = [0, 1, 2].map(i => []); d.kaya.forEach((k, i) => gr[i % 3].push(k));
    gr.forEach((l, i) => { const m = gl(new THREE.InstancedMesh(kayaGeo(40 + i, this.kNo > 1 ? 5 : 4), this.mat.kaya, l.length)); l.forEach(([x, z, b], j) => m.setMatrixAt(j, M.compose(V(x, yukseklik(x, z) + b * .08, z), Q.setFromEuler(E.set(r() * .4, r() * 6, r() * .4)), V(b, b * .75, b)))); m.computeBoundingSphere(); D.add(m); });
    this.nesne = { cali: [], sandik: [], komur: [] }; const [cy, cd, cm] = this.caliGeo(), meyve = new THREE.MeshStandardMaterial({ color: '#8a0d18', roughness: .18, emissive: '#1c0104' });
    const yer = (o, x, z) => { o.position.set(x, yukseklik(x, z), z); o.rotation.y = r() * 6.3; D.add(o); return o; };
    for (const [x, z] of d.cali) { const g = new THREE.Group(), m = gl(new THREE.Mesh(cm, meyve)); m.name = 'dolu'; g.add(gl(new THREE.Mesh(cy, this.mat.yaprak)), gl(new THREE.Mesh(cd, this.mat.kabuk)), m); this.nesne.cali.push(yer(g, x, z)); }
    for (const [x, z] of d.sandik) { const g = this.m.sandik.clone(), k = g.getObjectByName('wooden_crate_02_lid'); g.userData.kapak = k; g.scale.setScalar(.95); this.nesne.sandik.push(yer(g, x, z)); }
    const kg = [0, 1].map(i => { const p = []; for (let j = 0; j < (i ? 3 : 9); j++) p.push({ g: kayaGeo(60 + j, 1), o: Array(3).fill(.16 + r() * .2), p: [(r() - .5) * .95, .1 + r() * .22, (r() - .5) * .95], d: [r() * 6, r() * 6, 0] }); return birlestir(p); });
    for (const [x, z] of d.komur) { const m = gl(new THREE.Mesh(kg[0], this.mat.komur)); m.userData.geo = kg; this.nesne.komur.push(yer(m, x, z)); }
    const kb = this.kulubeGeo(); for (const [x, z, y] of d.kulube) { const g = new THREE.Group(); g.add(gl(new THREE.Mesh(kb, this.mat.tahta))); g.position.set(x, yukseklik(x, z), z); g.rotation.y = y * Math.PI / 2; D.add(g); }
    // tezgâh
    const T = birlestir([...[-.36, 0, .36].map(z => ({ g: kutu(2.3, .09, .34), p: [0, .95, z], renk: '#e0cdb8', donuk: 1 })), ...[[-1, -.42], [1, -.42], [-1, .42], [1, .42]].map(([x, z]) => ({ g: kutu(.12, .95, .12), p: [x, .47, z], renk: '#a59482' })), { g: kutu(2, .1, .1), p: [0, .3, -.42], renk: '#a59482', donuk: 1 }]);
    const tz = new THREE.Group(); tz.add(gl(new THREE.Mesh(T, this.mat.tahta))); const bl = this.m.balta.clone(); bl.rotation.set(Math.PI / 2, 0, 1.2); bl.position.set(-.35, 1.03, .1); bl.scale.setScalar(1.1); const sn = this.m.sandik.clone(); sn.scale.setScalar(.8); sn.rotation.y = Math.PI / 2; sn.position.set(.3, 0, 0); const lb = this.m.lamba.clone(); lb.position.set(.85, 1, -.15); lb.scale.setScalar(1.05); tz.add(bl, sn, lb); tz.position.set(5.2, 0, -5.2); tz.rotation.y = -Math.PI / 4; D.add(tz);
    this.isikKaynak = [{ x: 4.5, y: 1.3, z: -4.6, g: .55, sabit: true }];
    const cp = []; for (let i = 0; i < 96; i++) { const b = i / 96 * 6.283; if (i % 24 < 2) continue; const x = Math.sin(b) * 15.6, z = Math.cos(b) * 15.6, h = 1.7 + r() * .4; cp.push({ g: new THREE.ConeGeometry(.1, .35, 8), renk: '#ffe6c4', uvK: [1, .2], p: [x, yukseklik(x, z) + h + .02, z] }, { g: sil(.1, .13, h + .3, 8), uvK: [1.2, 1.2], p: [x, yukseklik(x, z) + h / 2 - .2, z], d: [(r() - .5) * .05, 0, (r() - .5) * .05] }); } this.cit = gl(new THREE.Mesh(birlestir(cp), this.mat.kabuk)); this.cit.visible = false; D.add(this.cit);
  }

  caliGeo() { // önce dallar büyür, yapraklar ve meyveler dallara tutunur
    const r = rastgele(8), ko = [], no = [], uv = [], re = [], dal = [], mey = [], ince = this.kNo > 1 ? 1 : 0;
    const yaprak = (c, yon) => { const b = .021 + r() * .021, Q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(yon.x + (r() - .5) * 1.5, yon.y * .4 + (r() - .3) * .9, yon.z + (r() - .5) * 1.5).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * 6.3)), R = Math.hypot(c.x, c.z), g = kar(.3, 1.05, kis(R / .6) * .5 + kis(c.y) * .5) * (.65 + r() * .55), sr = r() ** 5, m = V(c.x, .35 + c.y * .4, c.z).normalize();
      for (const [x, y] of [[-1, 0], [1, 0], [-1, 2.5], [-1, 2.5], [1, 0], [1, 2.5]]) { const v = V(x * b, y * b, 0).applyQuaternion(Q).add(c); ko.push(v.x, v.y, v.z); uv.push((x + 1) / 2, y / 2.5); no.push(m.x, m.y, m.z); re.push(g * kar(.34, .8, sr), g * kar(.5, .55, sr), g * .27); } };
    for (let i = 0; i < 15; i++) { const a = i * 2.4 + r() * .5, e = .25 + r() * .75, L = .75 + r() * .4, y = V(Math.sin(a) * e, 1, Math.cos(a) * e).normalize(), eg = new THREE.CatmullRomCurve3([V(Math.sin(a) * .06, -.05, Math.cos(a) * .06), V(0, 0, 0).addScaledVector(y, L * .5).add(V((r() - .5) * .1, .04, (r() - .5) * .1)), V(0, 0, 0).addScaledVector(y, L).add(V(Math.sin(a) * .12, -.12 * e, Math.cos(a) * .12))]); dal.push({ g: new THREE.TubeGeometry(eg, 8, .0075, 5), uvK: [2, 1], renk: '#8a7a6a' });
      for (let j = 0; j < 7 + ince * 3; j++) { const t = .22 + j / (7 + ince * 3) * .78, k = eg.getPointAt(Math.min(1, t)), b = j * 2.4 + a, q = V(Math.sin(b), .35 + r() * .5, Math.cos(b)).normalize(), l = (.13 + r() * .13) * (1.25 - t * .6), son = k.clone().addScaledVector(q, l); dal.push({ g: new THREE.TubeGeometry(new THREE.LineCurve3(k, son), 1, .0032, 4), renk: '#6e6154' }); for (let n = 0; n < 6 + ince * 2; n++) yaprak(k.clone().lerp(son, .2 + n / 8).add(V((r() - .5) * .04, (r() - .5) * .04, (r() - .5) * .04)), q); if (r() < .24) for (let n = 0; n < 6; n++) mey.push({ g: new THREE.SphereGeometry(.0125 + r() * .004, 8, 6), p: [son.x + (r() - .5) * .05, son.y - .02 - r() * .06, son.z + (r() - .5) * .05] }); } }
    const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', ko, 3], ['normal', no, 3], ['uv', uv, 2], ['color', re, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); return [g, birlestir(dal), birlestir(mey)];
  }

  kulubeGeo() {
    const r = rastgele(77), p = [], renk = () => ['#8c7f72', '#a39484', '#77695d', '#94867a'][Math.floor(r() * 4)], j = k => (r() - .5) * k;
    const duvar = (x0, x1, z, dik, bos) => { for (let i = 0; i < 12; i++) { const y = -.35 + i * .29; let a = x0, b = x1; const par = []; if (bos && y > bos[2] && y < bos[3]) { par.push([a, bos[0]], [bos[1], b]); } else par.push([a, b]); for (const [q, w] of par) { if (r() < .06) continue; const u = w - q; p.push({ g: kutu(u, .275, .07), renk: renk(), donuk: 1, p: dik ? [z + j(.03), y, (q + w) / 2] : [(q + w) / 2, y, z + j(.03)], d: dik ? [0, Math.PI / 2, j(.025)] : [0, 0, j(.025)] }); } } };
    duvar(-3, 3, -2.5, 0); duvar(-2.5, 2.5, -3, 1); duvar(-2.5, 2.5, 3, 1, [-.8, .8, 1.0, 2.0]); duvar(-3, 3, 2.5, 0, [-.8, .8, -1, 2.25]);
    for (const [x, z] of [[-3, -2.5], [3, -2.5], [-3, 2.5], [3, 2.5], [-.8, 2.5], [.8, 2.5]]) p.push({ g: kutu(.17, 3.7, .17), p: [x, 1.3, z], renk: '#6d6056' });
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const z = -2.9 + i * .58; if (s > 0 && i > 6 && r() < .75) continue; for (let k = 0; k < 2; k++) p.push({ g: kutu(1.95, .05, .56), renk: k ? '#5d544c' : '#6b6158', donuk: 1, p: [s * (.86 + k * 1.72), 4.1 - k * .92, z], d: [j(.04), j(.03), -s * .5] }); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) p.push({ g: kutu(.1, .13, 4.1), renk: '#4f463f', p: [s * 1.75, 3.52, -2.4 + i * 1.2], d: [0, Math.PI / 2, 0] }); 
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) p.push({ g: kutu(.8, .05, .28), renk: renk(), p: [s * 2.4 + j(.4), .03, -2 + i * .6], d: [0, j(.3), 0], donuk: 1 });
    p.push({ g: kutu(1.4, .07, .5), renk: '#7d6f62', p: [-2.2, .9, -.3], d: [0, Math.PI / 2, 0], donuk: 1 }, { g: kutu(2.6, .08, .22), renk: '#6b6158', p: [1.4, .55, 1.2], d: [0, .6, .42], donuk: 1 }); return birlestir(p, .42);
  }

  agaclar(d, D) {
    this.geoA = this.geoA || [0, 1].map(i => ({ y: camAgaci(i), u: camAgaci(i, true) })).concat([{ y: [kuruAgac(5)] }]); this.kuru = this.geoA[2].y[0];
    const kume = new Map(), r = rastgele(d.tohum + 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color();
    d.agac.forEach((a, i) => { const k = `${Math.floor(a[0] / 32)},${Math.floor(a[1] / 32)},${a[3]}`; if (!kume.has(k)) kume.set(k, []); kume.get(k).push(i); });
    this.agacYer = []; this.hucre = [];
    for (const [k, l] of kume) {
      const [hx, hz, tur] = k.split(',').map(Number), G = this.geoA[tur], mk = (g, mt) => { const m = new THREE.InstancedMesh(g, mt, l.length); m.castShadow = m.receiveShadow = true; return m; };
      const ym = G.y.map((g, i) => mk(g, i ? this.mat.ibre : this.mat.govde)), um = (G.u || G.y).map((g, i) => mk(g, i ? this.mat.ibre : this.mat.govde)), hep = [...ym, ...um];
      l.forEach((i, j) => { const [x, z, b] = d.agac[i]; M.compose(V(x, yukseklik(x, z) - .05, z), Q.setFromEuler(new THREE.Euler((r() - .5) * .07, r() * 6.283, (r() - .5) * .07)), V(b * .92, b * (.88 + r() * .28), b * .92)); const t = .78 + r() * .4; c.setRGB(t * (.92 + r() * .2), t, t * (.85 + r() * .15)); hep.forEach(m => { m.setMatrixAt(j, M); m.setColorAt(j, c); }); this.agacYer[i] = { hep, j, mat: M.clone(), tur }; });
      hep.forEach(m => { m.computeBoundingSphere(); D.add(m); }); this.hucre.push({ ym, um, x: hx * 32 + 16, z: hz * 32 + 16 });
    }
    this.kutuk = new THREE.InstancedMesh(birlestir([{ g: sil(.25, .36, .55, 12), uvK: [2, .4], p: [0, .15, 0], renk: '#b9aca0' }]), this.mat.kabuk, d.agac.length); const ust = document.createElement('canvas'); ust.width = ust.height = 128; { const g = ust.getContext('2d'); g.fillStyle = '#c69a62'; g.fillRect(0, 0, 128, 128); for (let i = 1; i < 16; i++) { g.strokeStyle = `rgba(92,58,28,${.25 + (i % 3) * .15})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(64 + i * .4, 64, i * 4, i * 3.85, .3, 0, 7); g.stroke(); } }
    this.kesit = this.kesit || new THREE.MeshStandardMaterial({ map: Object.assign(new THREE.CanvasTexture(ust), { colorSpace: THREE.SRGBColorSpace }), roughness: .75 });
    this.kutukU = new THREE.InstancedMesh(new THREE.CircleGeometry(.25, 14).rotateX(-Math.PI / 2).translate(0, .43, 0), this.kesit, d.agac.length); M.makeScale(0, 0, 0);
    for (const m of [this.kutuk, this.kutukU]) { m.frustumCulled = false; m.receiveShadow = true; for (let i = 0; i < d.agac.length; i++) m.setMatrixAt(i, M); D.add(m); } this.dusen = []; this.kesik = new Set();
  }
  agacKes(i, yon) {
    if (this.kesik.has(i)) return; this.kesik.add(i); const y = this.agacYer[i], [x, z, b] = this.d.agac[i], S = new THREE.Matrix4().makeScale(0, 0, 0);
    y.hep.forEach(m => { m.setMatrixAt(y.j, S); m.instanceMatrix.needsUpdate = true; }); const K = new THREE.Matrix4().compose(V(x, yukseklik(x, z), z), new THREE.Quaternion(), V(b, 1, b)); for (const m of [this.kutuk, this.kutukU]) { m.setMatrixAt(i, K); m.instanceMatrix.needsUpdate = true; }
    if (yon === undefined) return; const g = new THREE.Group(), p = V(), q = new THREE.Quaternion(), s = V(); y.mat.decompose(p, q, s); g.position.copy(p); this.geoA[y.tur].y.forEach((ge, k) => { const m = new THREE.Mesh(ge, k ? this.mat.ibre : this.mat.govde); m.quaternion.copy(q); m.scale.copy(s); m.castShadow = m.receiveShadow = true; g.add(m); }); this.dunya.add(g); this.dusen.push({ g, t: 0, eks: V(Math.cos(yon), 0, -Math.sin(yon)) });
  }
  agacDik(i) { if (!this.kesik.delete(i)) return; const y = this.agacYer[i], S = new THREE.Matrix4().makeScale(0, 0, 0); y.hep.forEach(m => { m.setMatrixAt(y.j, y.mat); m.instanceMatrix.needsUpdate = true; }); for (const m of [this.kutuk, this.kutukU]) { m.setMatrixAt(i, S); m.instanceMatrix.needsUpdate = true; } }
  bosalt(tur, i, bos) { const o = this.nesne[tur]?.[i]; if (!o) return; o.bos = bos; if (tur === 'cali') o.getObjectByName('dolu').visible = !bos; else if (tur === 'komur') o.geometry = o.userData.geo[bos ? 1 : 0]; else o.userData.hedef = bos ? 1.9 : 0; }

  egreltiler(d, D) {
    const me = []; this.m.egrelti.traverse(o => o.isMesh && me.push(o)); const s = me.sort((a, b) => a.geometry.index.count - b.geometry.index.count).slice(0, 2); const mt = s[0].material; mt.alphaTest = .4; mt.side = THREE.DoubleSide; mt.alphaToCoverage = this.k.msaa > 0; mt.color.set('#b9cba4'); mt.metalness = 0; mt.metalnessMap = null; mt.roughnessMap = null; mt.roughness = .75; mt.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', this.gecir); };
    const r = rastgele(d.tohum + 9), kume = new Map(), n = [500, 800, 1300, 1900][this.kNo]; for (let i = 0; i < n; i++) { const a = r() * 6.283, R = Math.sqrt(r()) * 150; if (R < 11) continue; const x = Math.sin(a) * R, z = Math.cos(a) * R, k = `${Math.floor(x / 24)},${Math.floor(z / 24)},${i % 2}`; if (!kume.has(k)) kume.set(k, []); kume.get(k).push([x, z]); }
    this.egr = []; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(); for (const [k, l] of kume) { const [hx, hz, t] = k.split(',').map(Number), m = new THREE.InstancedMesh(s[t].geometry, mt, l.length); l.forEach(([x, z], j) => { const b = 1.2 + r() * 1.3; m.setMatrixAt(j, M.compose(V(x, yukseklik(x, z) - .02, z), Q.setFromEuler(new THREE.Euler(0, r() * 6.3, 0)), V(b, b, b))); }); m.receiveShadow = true; m.computeBoundingSphere(); D.add(m); this.egr.push({ m, x: hx * 24 + 12, z: hz * 24 + 12 }); }
  }

  cimen(D) {
    const g = new THREE.InstancedBufferGeometry(), b = [], nn = [], re = [];
    for (let i = 0; i < 8; i++) { const a = i * 2.4 + .3, x = Math.sin(a) * (.03 + i * .017), z = Math.cos(a) * (.03 + i * .017), h = .17 + (i * 5 % 8) * .034, w = .0032 + (i % 3) * .0011, ex = Math.cos(a) * w, ez = -Math.sin(a) * w, m = [x + Math.sin(a) * .05, h * .6, z + Math.cos(a) * .05], u = [x + Math.sin(a) * .16, h, z + Math.cos(a) * .16]; const A = [x - ex, 0, z - ez], B = [x + ex, 0, z + ez], C = [m[0] - ex * .75, m[1], m[2] - ez * .75], E = [m[0] + ex * .75, m[1], m[2] + ez * .75]; for (const v of [A, B, C, C, B, E, C, E, u]) { b.push(...v); nn.push(Math.sin(a) * .35, 1, Math.cos(a) * .35); const t = v[1] / h; re.push(kar(.015, .1, t), kar(.02, .112, t), kar(.01, .044, t)); } }
    for (const [k, v] of [['position', b], ['normal', nn], ['color', re]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
    const n = this.k.cim, o = new Float32Array(n * 4), S = 44; for (let i = 0; i < n; i++) o.set([Math.random() * S, Math.random() * S, .5 + Math.random(), Math.random()], i * 4); g.setAttribute('ofs', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .72 });
    m.onBeforeCompile = s => { s.uniforms.uP = this.u.p; s.uniforms.uT = this.u.t; s.uniforms.uR = this.u.ruzgar; s.vertexShader = `attribute vec4 ofs;uniform vec2 uP;uniform float uT,uR;${YUK}${GUR}\n` + s.vertexShader
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb*=mix(vec3(.75,.85,.7),vec3(1.7,1.35,.8),ofs.w*ofs.w)*(.7+.6*fract(ofs.x*7.3));')
      .replace('#include <begin_vertex>', `vec2 w=mod(ofs.xy-uP+22.,44.)-22.+uP;float yg=smoothstep(.3,.62,gr(w*.16)+ofs.w*.18);float bz=ofs.z*yg*smoothstep(22.,14.,distance(w,uP))*smoothstep(6.5,12.,length(w));float ac=ofs.x*9.;mat2 dn=mat2(cos(ac),sin(ac),-sin(ac),cos(ac));
      vec3 transformed=position*bz*1.25;transformed.xz=dn*transformed.xz;float rz=gr(w*.18-uT*.55)*2.-1.;transformed.xz+=vec2(rz+sin(uT*3.+ofs.x*40.)*.25,rz*.6)*.34*uR*position.y*position.y*bz*2.;vec2 kc=w-uP;float kd=length(kc);transformed.xz+=kc/max(kd,.1)*smoothstep(.75,.1,kd)*.3*step(.05,position.y);transformed+=vec3(w.x,yuks(w)-.02,w.y);`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=normalize(vec3(objectNormal.x*.5,1.,objectNormal.z*.5));');
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', this.gecir).replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
    this.cim = new THREE.Mesh(g, m); this.cim.frustumCulled = false; this.cim.receiveShadow = true; D.add(this.cim);
  }

  // h: {gece, firtina, son, erisim, yakit, seviye, ates_r, fener:{k,y,g}}
  guncelle(dt, t, h, kp) {
    this.kare++; this.u.t.value = t; this.u.p.value.set(kp.x, kp.z); const cam = this.kamera.position;
    this.gece = yakin(this.gece, h.gece, .9, dt); this.firtina = yakin(this.firtina, h.firtina ? 1 : 0, .7, dt); this.sonG = yakin(this.sonG, h.son ? 1 : 0, .8, dt); this.u.islak.value = yakin(this.u.islak.value, h.firtina ? 1 : .12, h.firtina ? .12 : .04, dt);
    const n = this.gece, f = this.firtina, aks = Math.max(0, 1 - Math.abs(n - .42) * 2.5), C = (a, b, c, k = .8) => new THREE.Color(a).lerp(new THREE.Color(b), n).lerp(new THREE.Color(c), aks * k);
    const alt = C('#a3b0aa', '#0b1626', '#d98a55'), ust = C('#4f7c94', '#02050d', '#2c3a63'); alt.lerp(new THREE.Color(n > .5 ? '#0a0d13' : '#5f6d70'), f * .7).lerp(new THREE.Color('#2e0508'), this.sonG * n * .75);
    this.simsek = Math.max(0, this.simsek - dt * 3); const sm = this.simsek * (Math.sin(t * 55) > -.3 ? 1 : .25); alt.lerp(new THREE.Color('#b9c9ea'), sm * .6);
    Object.assign(this.gu.gece, { value: n }); this.gu.alt.value.copy(alt); this.gu.ust.value.copy(ust); this.gu.son.value = this.sonG; this.gu.bulut.value = f;
    this.s.fog.color.copy(alt).multiplyScalar(kar(.78, .62, n)); this.s.fog.density = kar(.0135, .026, n) + f * .006; const gorus = 2.5 / this.s.fog.density;
    this.hemi.color.copy(C('#d6e8ea', '#4c6ea8', '#e8a888')); this.hemi.groundColor.copy(C('#4c4a34', '#10151c', '#4a3428')); this.hemi.intensity = kar(2.3, .6, n) * (1 - f * .25) + sm * 7; this.s.environmentIntensity = kar(.8, .1, n) + sm * .8; if (this.elMat) for (const m of this.elMat) m.envMapIntensity = kar(1.6, .32, n) + sm;
    const G = this.gokI; G.color.copy(C('#ffedd0', '#8fb2ee', '#ff8440')); G.intensity = kar(5.2, 1.15, n) * (1 - f * .82) * (1 - aks * .35);
    const yon = V(kar(.5, -.45, yum(.55, .95, n)), kar(.8, .7, n) - aks * .62, .45).normalize(); this.gu.yon.value.copy(yon); const ax = Math.round(kp.x / 3) * 3, az = Math.round(kp.z / 3) * 3; G.target.position.set(ax, 0, az); G.position.set(ax + yon.x * 85, yon.y * 85, az + yon.z * 85);
    G.shadow.needsUpdate = this.kNo > 2 || this.kare % 2 === 0; this.kubbe.position.copy(cam); this.u.ruzgar.value = 1 + f * 2.4; this.ygu.k.value.copy(cam); this.ygu.g.value = f; this.ygu.r.value.copy(alt).multiplyScalar(1.6).addScalar(.05 + sm); this.damla.visible = f > .02;
    this.duvarR = yakin(this.duvarR, h.erisim + 3.5, .8, dt); this.duvar.scale.set(this.duvarR, 1, this.duvarR); this.duvar.visible = h.erisim < 150;
    for (const c of this.hucre || []) { const u = Math.hypot(c.x - cam.x, c.z - cam.z), g = u < gorus + 24, y = u < [26, 30, 36, 60][this.kNo]; c.ym.forEach(m => m.visible = g && y); c.um.forEach(m => { m.visible = g && !y; m.castShadow = false; }); }
    for (const c of this.egr || []) c.m.visible = Math.hypot(c.x - cam.x, c.z - cam.z) < 48;
    for (const o of this.nesne?.sandik || []) { const k = o.userData.kapak; if (k && o.userData.hedef !== undefined) k.rotation.z = yakin(k.rotation.z, o.userData.hedef, 5, dt); }
    // ateş
    this.guc = yakin(this.guc, h.yakit > 0 ? .3 + .7 * h.yakit / 100 : 0, 3, dt); this.ku.patla.value *= Math.exp(-dt * 2.5); const pt = this.ku.patla.value, g = this.guc, boy = g * (.6 + h.seviye * .15) + pt * .22, tit = .86 + .09 * Math.sin(t * 11) + .06 * Math.sin(t * 23.7) + .06 * Math.sin(t * 5.3);
    const kyon = Math.atan2(cam.x, cam.z); this.alevler.forEach((m, i) => { const b = boy * [1, .78, .62][i]; m.scale.set(b, b * (.94 + .1 * Math.sin(t * 6 + i * 2)), 1); m.rotation.y = kyon; m.position.set([0, -.22, .25][i] * Math.cos(kyon), .22, -[0, -.22, .25][i] * Math.sin(kyon)); }); this.au.g.value = kis(g * 3); this.alevler.forEach(m => m.material.uniforms.g.value = this.au.g.value);
    this.hale.scale.setScalar(8 * boy); this.hale.material.opacity = .3 * g * tit * (.3 + .7 * n); this.ku.g.value = kis(g * 2); this.ku.h.value = innerHeight; this.kor.material.uniforms.g.value = g;
    const ag = (36 + h.seviye * 15 + pt * 45) * g * tit * (.45 + .55 * n); this.atesI.intensity = ag; this.atesI.position.set(Math.sin(t * 9) * .09, 1.5 + Math.sin(t * 13) * .06, Math.cos(t * 7.7) * .09);
    if (this.atesI.castShadow) this.atesI.shadow.needsUpdate = this.kare % 3 === 0 && Math.hypot(cam.x, cam.z) < 48 && g > .02;
    this.halka.scale.setScalar(Math.max(.01, h.ates_r)); this.halka.material.opacity = h.yakit > 0 ? .012 + .045 * n : 0;
    this.duman.forEach(s => { const q = (s.userData.f + t * .055) % 1; s.position.set(Math.sin(q * 5 + s.userData.f * 9) * q * 1.4 + q * 1.8, 2 + q * 8, Math.cos(q * 4 + s.userData.f * 7) * q); s.scale.setScalar(.9 + q * 4.6); s.material.opacity = .13 * Math.sin(q * 3.14) * kis(g + .15); s.material.color.setRGB(...[.42, .38, .36].map((c, i) => c * kar(.75, .1, n) + [1.3, .5, .16][i] * (1 - q) ** 3 * .5)); });
    // en yakın iki lamba gerçek ışık verir
    const ly = [...this.isikKaynak].map(l => [Math.hypot(l.x - cam.x, l.z - cam.z), l]).filter(a => a[0] < 45).sort((a, b) => a[0] - b[0]), U = this.ef.hacim.material.uniforms;
    this.lambaI.forEach((l, i) => { const k = ly[i]?.[1]; if (k) l.position.set(k.x, k.y, k.z); const gg = k ? k.g * (.9 + .1 * Math.sin(t * 9 + i * 3)) * (.3 + .7 * n) : 0; l.intensity = 34 * gg; U.lamba.value[i].set(l.position.x, l.position.y, l.position.z, gg * .55); });
    // hacimsel sis girdileri
    U.sis.value = kar(.32, .8, n) + f * .45; U.sisRenk.value.copy(alt).multiplyScalar(kar(.55, .55, n)); U.ates.value.set(0, 1.5, 0, ag * .036 * kar(.3, 1, n)); U.fK.value.copy(h.fener.k); U.fY.value.copy(h.fener.y); U.fG.value = h.fener.g * kar(.15, .85, n);
    const S = this.ef.son.material.uniforms; S.poz.value = kar(1.12, 1.75, n); const e = V(0, 2.1, 0).project(this.kamera); this.ef.birlestir.material.uniforms.isi.value.set(e.x * .5 + .5, e.y * .5 + .5, e.z < 1 ? kis(1.5 / Math.max(1, cam.length()), 0, .35) * kis(g * 2) : 0);
    for (const y of [...this.dusen || []]) { y.t += dt; y.g.quaternion.setFromAxisAngle(y.eks, Math.min(1, (y.t / 1.35) ** 2.5) * 1.5 - (y.t > 1.35 ? Math.sin((y.t - 1.35) * 14) * Math.exp(-(y.t - 1.35) * 5) * .06 : 0)); if (y.t > 3.5) y.g.position.y -= dt * .9; if (y.t > 6.5) { this.dunya.remove(y.g); this.dusen.splice(this.dusen.indexOf(y), 1); } }
    this.uyarla(dt);
  }
  // Kare hızı düşerse önce çözünürlük, sonra pahalı efektler kısılır; rahatlayınca geri açılır.
  // Kısmak işe yaramıyorsa (ekran ya da tarayıcı hızı kilitliyorsa) kalite geri verilir.
  uyarla(dt) {
    if (this.otoKapali || document.hidden || dt >= .1) return; this.ort = yakin(this.ort ?? dt, dt, 1.6, dt); this.bek = (this.bek ?? 4) - dt; if (this.bek > 0) return; const e = this.ef, ayarla = (o, ao) => { e.aoKapali = ao; if (o !== e.olcek) { e.olcek = o; e.boyutla(innerWidth, innerHeight); } };
    if (this.dene) { const d = this.dene; this.dene = null; if (this.ort > d.ort * .95) { this.bosa = (this.bosa || 0) + 1; if (this.bosa >= 2) { ayarla(1, false); this.bosa = 0; this.bek = 45; return; } } else this.bosa = 0; }
    const o = e.olcek; if (this.ort > 1 / 36) { this.dene = { ort: this.ort }; if (o > .72) ayarla(Math.max(.7, o - .15), e.aoKapali); else if (!e.aoKapali) ayarla(o, true); else if (o > .5) ayarla(o - .1, true); else { this.dene = null; this.bek = 10; return; } this.bek = 2.6; }
    else if (this.ort < 1 / 57 && o < 1) { ayarla(Math.min(1, o + .06), e.aoKapali); this.bek = 7; }
  }
  ciz(t) { this.cizer.info.reset(); this.ef.ciz(this.s, this.kamera, t); }
}
