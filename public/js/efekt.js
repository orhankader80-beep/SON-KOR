// Görüntü hattı: HDR sahne -> ortam gölgesi (SSAO) -> hacimsel ışık/sis -> ışıma -> sinema rengi
import * as THREE from 'three';
import { UnrealBloomPass } from '../lib/eklenti/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from '../lib/eklenti/postprocessing/Pass.js';

const TV = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const ORTAK = `varying vec2 u;uniform sampler2D tD;uniform mat4 pTers,vTers;
vec3 gozKonum(vec2 q){float d=texture2D(tD,q).r;vec4 p=pTers*vec4(vec3(q,d)*2.-1.,1.);return p.xyz/p.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;

export const KADEME = [
  { ad: 'Hızlı', oran: .75, msaa: 0, ao: 0, hacim: 6, golge: 1024, atesGolge: 0, cim: 7000, isima: 1 },
  { ad: 'Dengeli', oran: 1, msaa: 0, ao: 0, hacim: 8, golge: 1024, atesGolge: 0, cim: 12000, isima: 1 },
  { ad: 'Yüksek', oran: 1.25, msaa: 2, ao: 7, hacim: 10, golge: 2048, atesGolge: 512, cim: 17000, isima: 1 },
  { ad: 'Sinematik', oran: 2, msaa: 4, ao: 14, hacim: 20, golge: 4096, atesGolge: 1024, cim: 52000, isima: 1 },
];

export class Efekt {
  constructor(cizer, kademe) {
    this.c = cizer; this.k = kademe; this.olcek = 1;
    const hf = { type: THREE.HalfFloatType, depthBuffer: false };
    this.sahneRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: kademe.msaa });
    this.sahneRT.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.bilesikRT = new THREE.WebGLRenderTarget(4, 4, hf);
    this.aoRT = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.hacimRT = new THREE.WebGLRenderTarget(4, 4, hf);
    const D = { value: this.sahneRT.depthTexture }, pT = { value: new THREE.Matrix4() }, vT = { value: new THREE.Matrix4() };
    this.ortak = { tD: D, pTers: pT, vTers: vT };
    this.boy = { value: new THREE.Vector2() };
    this.ao = new FullScreenQuad(new THREE.ShaderMaterial({
      vertexShader: TV, uniforms: { ...this.ortak, pr: { value: new THREE.Matrix4() } }, defines: { N: Math.max(1, kademe.ao) },
      fragmentShader: `${ORTAK}uniform mat4 pr;void main(){vec3 p=gozKonum(u);if(-p.z>70.){gl_FragColor=vec4(1.);return;}
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));float a=ign(gl_FragCoord.xy)*6.283,o=0.;float R=mix(.35,1.1,clamp(-p.z/20.,0.,1.));
      for(int i=0;i<N;i++){float k=(float(i)+.5)/float(N);float b=a+float(i)*2.39996;vec3 s=vec3(cos(b),sin(b),0.)*sqrt(k)*R;s=s-n*min(0.,dot(s,n))+n*R*.35*(1.-k);
      vec3 q=p+s;vec4 e=pr*vec4(q,1.);vec2 w=e.xy/e.w*.5+.5;float z=gozKonum(w).z;float f=z-q.z;o+=step(.025,f)*smoothstep(R*2.2,R*.4,f);}
      gl_FragColor=vec4(vec3(1.-o/float(N)),1.);}` }));
    this.hacim = new FullScreenQuad(new THREE.ShaderMaterial({
      vertexShader: TV, defines: { N: kademe.hacim },
      uniforms: { ...this.ortak, goz: { value: new THREE.Vector3() }, t: { value: 0 }, sis: { value: 0 }, sisRenk: { value: new THREE.Color() }, ates: { value: new THREE.Vector4() }, atesRenk: { value: new THREE.Color(1, .42, .12) },
        fK: { value: new THREE.Vector3() }, fY: { value: new THREE.Vector3(0, 0, -1) }, fG: { value: 0 }, lamba: { value: [0, 1].map(() => new THREE.Vector4()) } },
      fragmentShader: `${ORTAK}uniform vec3 goz,sisRenk,atesRenk,fK,fY;uniform float t,sis,fG;uniform vec4 ates,lamba[2];
      float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float g3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec3 v=gozKonum(u);vec3 w=(vTers*vec4(v,1.)).xyz;vec3 d=w-goz;float L=min(length(d),42.);d=normalize(d);
      float ds=L/float(N),x=ds*ign(gl_FragCoord.xy+floor(mod(t*60.,8.))*5.588),T=1.;vec3 s=vec3(0.);
      for(int i=0;i<N;i++){vec3 p=goz+d*x;float n=g3(p*vec3(.32,.75,.32)+vec3(t*.12,-t*.05,t*.07));
      float yer=exp(-max(p.y+.3,0.)*.75);float r=.006+sis*(.012+yer*.085)*smoothstep(.22,.8,n);
      vec3 l=sisRenk;float da=length(p-ates.xyz);l+=atesRenk*ates.w/(1.+da*da*.55);
      for(int j=0;j<2;j++){float m=length(p-lamba[j].xyz);l+=atesRenk*lamba[j].w/(1.+m*m*1.3);}
      vec3 q=p-fK;float m=length(q);float c=dot(q/max(m,.01),fY);l+=vec3(1.,.93,.78)*fG*smoothstep(.93,.992,c)*smoothstep(.15,.7,m)/(1.+m*m*.035);
      float e=exp(-r*ds);s+=T*(1.-e)*l;T*=e;x+=ds;}
      gl_FragColor=vec4(s,T);}` }));
    this.birlestir = new FullScreenQuad(new THREE.ShaderMaterial({
      vertexShader: TV, uniforms: { tS: { value: this.sahneRT.texture }, tA: { value: this.aoRT.texture }, tH: { value: this.hacimRT.texture }, px: { value: new THREE.Vector2() }, aoG: { value: kademe.ao ? 1 : 0 }, isi: { value: new THREE.Vector3() }, t: { value: 0 } },
      fragmentShader: `varying vec2 u;uniform sampler2D tS,tA,tH;uniform vec2 px;uniform float aoG,t;uniform vec3 isi;
      void main(){vec2 q=u;float y=smoothstep(isi.z,0.,length((u-isi.xy)*vec2(1.,.55)))*step(.001,isi.z);q+=vec2(sin(u.y*210.-t*9.)+sin(u.y*97.-t*13.),cos(u.x*160.+t*7.))*.0009*y;
      vec4 c=texture2D(tS,q);float a=0.;vec4 h=vec4(0.);for(int i=0;i<4;i++){vec2 o=(vec2(float(i-(i/2)*2),float(i/2))*2.-1.)*px;a+=texture2D(tA,u+o*2.).r;h+=texture2D(tH,u+o*1.5);}
      a=mix(1.,a*.25,aoG*.85);h*=.25;gl_FragColor=vec4(min(c.rgb,vec3(40.))*a*h.a+h.rgb,1.);}` }));
    this.isima = new UnrealBloomPass(new THREE.Vector2(256, 256), .42, .75, .95);
    this.son = new FullScreenQuad(new THREE.ShaderMaterial({
      vertexShader: TV, uniforms: { tS: { value: this.bilesikRT.texture }, px: { value: new THREE.Vector2() }, t: { value: 0 }, poz: { value: 1 }, yara: { value: 0 }, soluk: { value: 0 }, ruh: { value: 0 }, fx: { value: kademe.msaa > 2 ? 0 : 1 } },
      fragmentShader: `varying vec2 u;uniform sampler2D tS;uniform vec2 px;uniform float t,poz,yara,soluk,ruh,fx;
      vec3 aces(vec3 x){x*=poz;const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(B*x,0.,1.);}
      vec3 al(vec2 q){return aces(texture2D(tS,q).rgb);} float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
      void main(){vec2 m=u-.5;float r2=dot(m,m);vec3 c=al(u);
      if(fx>.5){float a=lm(al(u+px*vec2(-1,-1))),b=lm(al(u+px*vec2(1,-1))),e=lm(al(u+px*vec2(-1,1))),f=lm(al(u+px)),o=lm(c);float mn=min(o,min(min(a,b),min(e,f))),mx=max(o,max(max(a,b),max(e,f)));
      vec2 d=vec2(-((a+b)-(e+f)),(a+e)-(b+f));float k=1./(min(abs(d.x),abs(d.y))+max((a+b+e+f)*.03125,.0078));d=clamp(d*k,-8.,8.)*px;vec3 A=.5*(al(u+d*(1./3.-.5))+al(u+d*(2./3.-.5)));vec3 B=A*.5+.25*(al(u-d*.5)+al(u+d*.5));float l=lm(B);if(mx-mn>.03)c=(l<mn||l>mx)?A:B;}
      vec2 s=m*r2*(.012+yara*.03);c.r=mix(c.r,al(u-s).r,.9);c.b=mix(c.b,al(u+s).b,.9);
      float g=lm(c);c*=mix(vec3(.95,1.,1.06),vec3(1.035,1.,.95),smoothstep(0.,.5,g));c=mix(vec3(g),c,.97-soluk*.8);c=mix(c,vec3(g)*vec3(1.25,.72,.42)+c*.25,ruh*.75);
      c*=1.-r2*(.72+yara*1.6);c=mix(c,vec3(.35,.0,.01)*(g+.25),yara*smoothstep(.08,.5,r2)*.9);
      c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);c+=(fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.02;gl_FragColor=vec4(c,1.);}` }));
  }
  boyutla(w, h) {
    this.w = w; this.h = h; const o = Math.min(devicePixelRatio, this.k.oran) * this.olcek, a = Math.max(8, Math.round(w * o)), b = Math.max(8, Math.round(h * o)), ya = Math.ceil(a / 2), yb = Math.ceil(b / 2);
    this.c.setPixelRatio(1); this.c.setSize(a, b, false);
    this.sahneRT.setSize(a, b); this.bilesikRT.setSize(a, b); this.aoRT.setSize(ya, yb); this.hacimRT.setSize(ya, yb); this.isima.setSize(a, b);
    this.birlestir.material.uniforms.px.value.set(1 / a, 1 / b); this.son.material.uniforms.px.value.set(1 / a, 1 / b); this.coz = [a, b];
  }
  ciz(sahne, kam, t) {
    const c = this.c, U = this.hacim.material.uniforms;
    c.setRenderTarget(this.sahneRT); c.clear(); c.render(sahne, kam);
    this.ortak.pTers.value.copy(kam.projectionMatrixInverse); this.ortak.vTers.value.copy(kam.matrixWorld); U.goz.value.setFromMatrixPosition(kam.matrixWorld); U.t.value = t % 1000;
    if (this.k.ao && !this.aoKapali) { this.ao.material.uniforms.pr.value.copy(kam.projectionMatrix); c.setRenderTarget(this.aoRT); this.ao.render(c); }
    this.birlestir.material.uniforms.aoG.value = this.k.ao && !this.aoKapali ? 1 : 0;
    c.setRenderTarget(this.hacimRT); this.hacim.render(c);
    this.birlestir.material.uniforms.t.value = t % 1000; c.setRenderTarget(this.bilesikRT); this.birlestir.render(c);
    const oc = c.autoClear; c.autoClear = false; this.isima.render(c, null, this.bilesikRT, 0, false); c.autoClear = oc;
    this.son.material.uniforms.t.value = t % 100; c.setRenderTarget(null); this.son.render(c);
  }
}
