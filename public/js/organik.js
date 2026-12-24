// Organik gövde üretici: yumuşak birleşen kapsüllerden (SDF) kemikli, pürüzsüz ağ çıkarır.
import * as THREE from 'three';

const F = (p, q, x, y, z) => { // tek parçanın işaretli uzaklığı
  const { a, b, ra, rb, s } = p; let px = x - a[0], py = y - a[1], pz = z - a[2];
  if (s) { px /= s[0]; py /= s[1]; pz /= s[2]; return (Math.sqrt(px * px + py * py + pz * pz) - ra) * Math.min(s[0], s[1], s[2]); }
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)));
  px -= bx * t; py -= by * t; pz -= bz * t; return Math.sqrt(px * px + py * py + pz * pz) - (ra + (rb - ra) * t);
};

/* kemikler: {ad: [ust, [x,y,z]]}, parcalar: [{k, a, b, ra, rb, s, renk, y(umuşaklık), oy(oyma)}] */
export function orgut({ kemikler, parcalar, adim = .03, boya }) {
  const dolu = parcalar.filter(p => !p.oy).sort((a, b) => (a.son || 0) - (b.son || 0)), ilk = dolu.filter(p => !p.son), sonra = dolu.filter(p => p.son), oyuk = parcalar.filter(p => p.oy); parcalar.forEach(p => { p.b ??= p.a; p.rb ??= p.ra; p.c = new THREE.Color(p.renk ?? '#888'); p.y ??= .05; });
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const p of dolu) for (const [q, r] of [[p.a, p.ra], [p.b, p.rb]]) for (let i = 0; i < 3; i++) { const e = r * (p.s ? p.s[i] : 1) + adim * 3; mn[i] = Math.min(mn[i], q[i] - e); mx[i] = Math.max(mx[i], q[i] + e); }
  const kat = (l, d, x, y, z) => { for (const p of l) { const e = F(p, 0, x, y, z), k = p.y; if (e - d > k) continue; if (d - e > k) d = e; else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } } return d; }, alan = (x, y, z) => { let d = kat(ilk, 1e3, x, y, z); for (const p of oyuk) { const e = -F(p, 0, x, y, z), k = p.y; const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k * .25; } return sonra.length ? kat(sonra, d, x, y, z) : d; };
  const N = [0, 1, 2].map(i => Math.ceil((mx[i] - mn[i]) / adim) + 1), [nx, ny, nz] = N, G = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) G[id(i, j, k)] = alan(mn[0] + i * adim, mn[1] + j * adim, mn[2] + k * adim);
  const nokta = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], KS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], KE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { // surface nets
    const v = KS.map(c => G[id(i + c[0], j + c[1], k + c[2])]); let m = 0; v.forEach((q, n) => { if (q < 0) m |= 1 << n; }); if (!m || m === 255) continue; let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of KE) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); x += KS[a][0] + (KS[b][0] - KS[a][0]) * t; y += KS[a][1] + (KS[b][1] - KS[a][1]) * t; z += KS[a][2] + (KS[b][2] - KS[a][2]) * t; n++; }
    nokta[id(i, j, k)] = P.length / 3; P.push(mn[0] + (i + x / n) * adim, mn[1] + (j + y / n) * adim, mn[2] + (k + z / n) * adim);
  }
  const yuz = (a, b, c, d, t) => t ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = G[id(i, j, k)] < 0;
    if (s !== G[id(i + 1, j, k)] < 0) yuz(nokta[id(i, j - 1, k - 1)], nokta[id(i, j, k - 1)], nokta[id(i, j, k)], nokta[id(i, j - 1, k)], s);
    if (s !== G[id(i, j + 1, k)] < 0) yuz(nokta[id(i - 1, j, k - 1)], nokta[id(i - 1, j, k)], nokta[id(i, j, k)], nokta[id(i, j, k - 1)], s);
    if (s !== G[id(i, j, k + 1)] < 0) yuz(nokta[id(i - 1, j - 1, k)], nokta[id(i, j - 1, k)], nokta[id(i, j, k)], nokta[id(i - 1, j, k)], s); }
  const adlar = Object.keys(kemikler), n = P.length / 3, no = new Float32Array(n * 3), re = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), e = adim * .7, c = new THREE.Color(), B = adlar.length, AG = new Float32Array(n * B), MW = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let a = alan(x + e, y, z) - alan(x - e, y, z), b = alan(x, y + e, z) - alan(x, y - e, z), d = alan(x, y, z + e) - alan(x, y, z - e); const l = Math.hypot(a, b, d) || 1; a /= l; b /= l; d /= l; no.set([a, b, d], i * 3);
    const W = {}; let tw = 0, enk = null, enq = 0, mw = 0, ey = 1e9, tk = null; c.setRGB(0, 0, 0); const us = sonra.length && Math.min(...sonra.map(p => F(p, 0, x, y, z))) < adim * .8; for (const p of dolu) { const q = F(p, 0, x, y, z); W[p.k] = Math.max(W[p.k] || 0, 1 / (Math.max(q, 0) + .014) ** 3.4); if (q < ey) { ey = q; tk = p.tek ? p.k : null; } if (!!p.son !== !!us) continue; const v = (.012 / (Math.abs(q) + .012)) ** (p.keskin || 6); tw += v; if (p.mont) mw += v * p.mont; c.r += p.c.r * v; c.g += p.c.g * v; c.b += p.c.b * v; }
    c.multiplyScalar(1 / tw); mw /= tw; if (!us) for (const p of oyuk) { const q = Math.abs(F(p, 0, x, y, z)); if (p.renk && q < adim * 2.1) { enk = p.c; enq = q; } } if (enk) { const q = 1 - Math.min(1, Math.max(0, (enq / adim - .5) / 1.6)); c.lerp(enk, q); mw *= 1 - q; }
    let oc = 1; for (let s = 1; s <= 4; s++) { const h = .035 * s; oc -= Math.max(0, h - alan(x + a * h, y + b * h, z + d * h)) * 1.6 / s; } oc = Math.max(.3, Math.min(1, oc)); c.multiplyScalar(oc); MW[i] = mw * oc; if (boya) boya(c, x, y, z, a, b, d); re.set([c.r, c.g, c.b], i * 3);
    let t = 0; if (tk) AG[i * B + adlar.indexOf(tk)] = 1; else { for (const k in W) t += W[k]; for (const k in W) AG[i * B + adlar.indexOf(k)] = W[k] / t; } }
  // Ağırlıkları komşular arasında yumuşat: eklemlerde kumaş yırtılmasın
  const top = new Float32Array(n * B), say = new Uint16Array(n); for (let it = 0; it < 5; it++) { top.fill(0); say.fill(0); for (let q = 0; q < I.length; q += 3) for (let e = 0; e < 3; e++) { const a = I[q + e], b = I[q + (e + 1) % 3]; for (let k = 0; k < B; k++) { top[a * B + k] += AG[b * B + k]; top[b * B + k] += AG[a * B + k]; } say[a]++; say[b]++; } for (let i = 0; i < n; i++) if (say[i]) for (let k = 0; k < B; k++) AG[i * B + k] = AG[i * B + k] * .4 + top[i * B + k] / say[i] * .6; }
  for (let i = 0; i < n; i++) { const l = []; for (let k = 0; k < B; k++) l.push([AG[i * B + k], k]); l.sort((a, b) => b[0] - a[0]); const t = l[0][0] + (l[1]?.[0] || 0) + (l[2]?.[0] || 0) + (l[3]?.[0] || 0); for (let j = 0; j < 4 && l[j]; j++) { si[i * 4 + j] = l[j][1]; sw[i * 4 + j] = l[j][0] / t; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('color', new THREE.BufferAttribute(re, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('ham', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return { g, MW, kemikler, adlar };
}

// Kemik iskeletiyle canlı örnek; geometri paylaşılır
export function canlandir({ g, kemikler, adlar }, mat) {
  const K = {}, l = adlar.map(a => { const b = new THREE.Bone(); b.name = a; K[a] = b; return b; }), kok = new THREE.Group();
  for (const a of adlar) { const [ust, p] = kemikler[a]; if (ust) { const q = kemikler[ust][1]; K[a].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); K[ust].add(K[a]); } else K[a].position.set(...p); K[a].userData.y0 = K[a].position.clone(); }
  const m = new THREE.SkinnedMesh(g, mat); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.1); for (const a of adlar) if (!kemikler[a][0]) m.add(K[a]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(l)); kok.add(m); return { kok, m, K };
}

// Yüzey dokusu geometriyle birlikte hareket eder: kumaş, deri veya kürk
export function dokuMat({ tur = 'kumas', ...o }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, ...o }), h = {
    kumas: 'float yk(vec3 p){float a=n3(p*vec3(7.,3.2,7.)+3.),b=n3(p*vec3(15.,6.,15.)+a*3.),c=n3(p*vec3(9.,40.,9.)+b*2.);float kv=1.-abs(n3(p*vec3(6.,13.,6.)+a*2.5)*2.-1.);return (a*.9+b*.45+pow(kv,3.)*.2+c*.16*smoothstep(.35,.7,a)+n3(p*380.)*.022);}',
    deri: 'float yk(vec3 p){return n3(p*14.)*.4+abs(n3(p*vec3(34.,17.,34.))-.5)*.5+n3(p*90.)*.13;}',
    kurk: 'float yk(vec3 p){return n3(p*vec3(150.,110.,40.))*.4+n3(p*vec3(46.,40.,16.))*.4+n3(p*9.)*.35;}' }[tur], g = { kumas: .017, deri: .013, kurk: .006 }[tur];
  m.onBeforeCompile = s => { s.vertexShader = 'attribute vec3 ham;varying vec3 vH;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=ham;');
    s.fragmentShader = `varying vec3 vH;float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}${h}\n` + s.fragmentShader
      .replace('#include <normal_fragment_maps>', `float y0=yk(vH);vec2 dy=vec2(yk(vH+dFdx(vH)),yk(vH+dFdy(vH)))-y0;dy=clamp(dy*${g},-.02,.02);${tur === 'kumas' ? 'dy*=1.-.95*smoothstep(1.595,1.615,vH.y)*smoothstep(1.675,1.655,vH.y)*smoothstep(-.05,-.08,vH.z);' : ''}vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gd=sign(dt)*(dy.x*r1+dy.y*r2);float sol=smoothstep(14.,5.,length(vViewPosition));normal=normalize(abs(dt)*normal-gd*sol);`)
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb*=${tur === 'kurk' ? '.5+yk(vH)*.95' : tur === 'kumas' ? '.6+yk(vH)*.34' : '.82+yk(vH)*.42'};`); }; m.customProgramCacheKey = () => 'doku' + tur; return m;
}

// Kabuk kürk: aynı iskelete bağlı, dışa doğru itilen ve incelen katmanlar
export function kurkGiydir(c, kat, boy) {
  for (let i = 1; i <= kat; i++) { const q = i / kat, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
    m.onBeforeCompile = s => { s.vertexShader = 'attribute vec3 ham;varying vec3 vH;\n' + s.vertexShader.replace('#include <begin_vertex>', `float bk=mix(.35,1.,smoothstep(.3,.62,ham.y))*mix(1.,.25,smoothstep(-.6,-.72,ham.z));vec3 transformed=position+(normal+vec3(0.,-.35,.55)*${q.toFixed(3)})*${(boy * q).toFixed(4)}*bk;vH=ham;`);
      s.fragmentShader = 'varying vec3 vH;float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nvec3 kp=vH*230.;vec3 ki=floor(kp);float kh=h3(ki);if(kh<${(q * .93).toFixed(3)}||length(fract(kp)-.5)>${(.72 - q * .34).toFixed(3)})discard;diffuseColor.rgb*=${(.45 + q * .85).toFixed(3)}*(.7+kh*.5);`); };
    m.customProgramCacheKey = () => 'kurk' + i + '/' + kat; const k = new THREE.SkinnedMesh(c.m.geometry, m); k.boundingSphere = c.m.boundingSphere; k.receiveShadow = true; k.bind(c.m.skeleton, c.m.bindMatrix); c.m.parent.add(k); }
}
