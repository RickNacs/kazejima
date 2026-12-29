'use strict';
/* Wetter: Regen, nasse Straßen mit Pfützen und Spiegelungen, Gewitter. nass sagt der Fahrphysik, wie rutschig es ist. */
const Wetter = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, BOX = [38, 24, 38], N = 5600;
  const U = { uNass: { value: 0 }, uFall: { value: 0 }, uBild: { value: null }, uPV: { value: new THREE.Matrix4() }, uSpieg: { value: 0 } };
  let wahl = 'sonne', regen = 0, nass = 0, soll = 0, uhr = 100, blitz = 0, blitzT = 22, tropfen = null, ru, bild = null, melden = null;
  const r = (a, b) => a + Math.random() * (b - a), alt = new THREE.Vector3(), vel = new THREE.Vector3(2.2, -13, 1.1), camV = new THREE.Vector3(), t0 = new THREE.Vector3();

  /* ---------- nasse Fahrbahn: dunkler, Pfützen, Ringe von den Tropfen. Gespiegelt wird das vorige Bild ---------- */
  const KOPF = `varying vec3 vOrt;uniform float uNass,uFall,uSpieg,uZeit;uniform sampler2D uBild;uniform mat4 uPV;uniform vec3 uHor,uZen;
  float nh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
  float nv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nh(i),nh(i+vec2(1,0)),f.x),mix(nh(i+vec2(0,1)),nh(i+vec2(1,1)),f.x),f.y);}
  vec2 ring(vec2 p,float o){vec2 c=floor(p);float h=nh(c+o),t=uZeit*(1.1+.5*h)+h*9.,k=floor(t);t=fract(t);vec2 m=vec2(nh(c+k*1.7+o),nh(c.yx+k*2.3+o))*.5+.25,d=fract(p)-m;float l=length(d),e=l-t*.42;return d/max(l,.01)*sin(e*46.)*smoothstep(.09,.0,abs(e))*(1.-t);}
  `;
  const NASS = `#include <envmap_fragment>
  if(uNass>.01){
    vec3 gn=normalize(inverseTransformDirection(normal,viewMatrix));if(gn.y>.5){
    vec3 V=-(viewMatrix[3].xyz*mat3(viewMatrix))-vOrt;float dist=length(V);V/=dist;vec2 q=vOrt.xz;
    float feld=nv(q*.17)*.62+nv(q*.53+7.)*.28+nv(q*1.9)*.1,pf=smoothstep(.8-.21*uNass,.85-.21*uNass,feld)*smoothstep(.93,.985,gn.y)*uNass;
    #ifdef WIESE
    float tief=nv(q*.23+40.)*.6+nv(q*.71+3.)*.4;pf=smoothstep(.66,.76,tief)*smoothstep(.965,.995,gn.y)*uNass*(1.-smoothstep(50.,64.,vOrt.y));float rand=smoothstep(.5,.72,tief)*smoothstep(.95,.99,gn.y)*uNass*(1.-smoothstep(50.,64.,vOrt.y));
    #endif
    vec2 rau=(vec2(nv(q*7.),nv(q*7.+31.))-.5)*mix(.05,.006,pf)*smoothstep(55.,8.,dist);
    if(uFall>.02&&dist<42.){vec2 g=ring(q*1.7,0.)+ring(q*2.9+5.,3.);rau+=g*uFall*mix(.035,.13,pf)*smoothstep(42.,14.,dist);}
    vec3 n=normalize(gn+vec3(rau.x,0.,rau.y)),R=reflect(-V,n);R.y=abs(R.y)+.01;
    float fr=.03+.97*pow(1.-clamp(dot(n,V),0.,1.),4.),st=uNass*mix(.62,1.,pf)*(fr+.03);
    vec3 s=mix(uHor,uZen,pow(smoothstep(-.02,.6,R.y),.7));
    if(uSpieg>.5&&dist<170.){
      vec3 a=vec3(0.);float w=0.,t=20.+dist*1.35,lod=mix(2.8,1.2,pf)-smoothstep(30.,120.,dist);
      for(int i=0;i<9;i++){vec3 r=vec3(R.x,R.y*(.8+.34*float(i))+.01,R.z);float g=1.-abs(float(i)-1.)*mix(.12,.34,pf);if(g<=0.)continue;vec4 c=uPV*vec4(vOrt+r*t,1.);if(c.w<.1)continue;vec2 u=c.xy/c.w*.5+.5;vec2 e=smoothstep(vec2(0.),vec2(.08),u)*smoothstep(vec2(0.),vec2(.08),1.-u);float k=e.x*e.y;vec3 f=texture2DLodEXT(uBild,clamp(u,.004,.996),lod).rgb;f=pow(f,vec3(2.2));f*=1.+3.6*smoothstep(.1,.6,max(f.r,max(f.g,f.b)));f=min(f,vec3(1.7));a+=mix(s,f,k)*g;w+=g;}
      if(w>0.)s=mix(s,a/w,smoothstep(170.,110.,dist));
    }
    #ifdef WIESE
    st=uNass*mix(.16,.85,pf)*(fr+.02);float hl=dot(outgoingLight,vec3(.3,.5,.2));outgoingLight=mix(outgoingLight,hl*vec3(1.15,.8,.5),rand*.72)*(1.-uNass*mix(.3,.5,pf));
    #else
    outgoingLight*=1.-uNass*mix(.4,.55,pf);
    #endif
    outgoingLight=mix(outgoingLight,s,clamp(st,0.,.8));
  }}`;
  function nasse(mat, wiese) { // wiese = Rasen und Sand: matter als Asphalt, dafür Matschpfützen
    if (wiese) mat.defines = { WIESE: 1 };
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uZeit: Env.uT, uHor: Env.su.hor, uZen: Env.su.zen });
      s.vertexShader = 'varying vec3 vOrt;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvOrt=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + KOPF).replace('#include <envmap_fragment>', NASS);
    };
    mat.customProgramCacheKey = () => 'nass'; return mat;
  }

  /* ---------- fallender Regen: ein Kasten voller Tropfen, der mit der Kamera mitwandert ---------- */
  function init(scene) {
    const P = new Float32Array(N * 12), E = new Float32Array(N * 12), ix = new Uint32Array(N * 6), z = rng(41);
    for (let i = 0; i < N; i++) { const p = [z(), z(), z()], w = z(); for (let k = 0; k < 4; k++) { P.set(p, i * 12 + k * 3); E.set([k % 2 ? 1 : -1, k >> 1, w], i * 12 + k * 3); } ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('ecke', new THREE.BufferAttribute(E, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    ru = { ca: { value: new THREE.Vector3() }, off: { value: new THREE.Vector3() }, rel: { value: new THREE.Vector3(0, -1, 0) }, menge: { value: 0 }, farbe: { value: new THREE.Color() }, px: { value: new THREE.Vector2(1, 1) } };
    tropfen = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: ru,
      vertexShader: `attribute vec3 ecke;uniform vec3 ca,off,rel;uniform float menge;uniform vec2 px;varying float a;varying float q;
      void main(){vec3 B=vec3(${BOX.map(v => v.toFixed(1)).join()});vec3 p=mod(position*B+off-ca,B)-B*.5+ca;q=ecke.x;
        vec4 A=projectionMatrix*viewMatrix*vec4(p,1.),E=projectionMatrix*viewMatrix*vec4(p+rel,1.);
        if(ecke.z>menge||A.w<.5||E.w<.5){gl_Position=vec4(2.,2.,2.,1.);a=0.;return;}
        vec2 d=(E.xy/E.w-A.xy/A.w)*px;d/=max(length(d),.001);vec4 o=mix(A,E,ecke.y);float w=max(1.1,.011*projectionMatrix[1][1]*px.y*.5/o.w);
        o.xy+=vec2(-d.y,d.x)*ecke.x*w/px*o.w;gl_Position=o;a=smoothstep(.6,2.5,A.w)*smoothstep(19.,9.,A.w)*mix(.25,1.,ecke.y);}`,
      fragmentShader: 'uniform vec3 farbe;varying float a;varying float q;void main(){gl_FragColor=vec4(farbe,a*.42*(1.-q*q*.6));\n#include <encodings_fragment>\n}' }));
    tropfen.frustumCulled = false; tropfen.renderOrder = 6; tropfen.visible = false; scene.add(tropfen);
    Env.onSet.push(() => Env.farbe(ru.farbe.value, '#e3ecf4', '#d9ccd8', '#8fa0c8'));
  }

  function setze(v, sofort) { wahl = v; if (v === 'wechsel') uhr = regen > .5 ? r(70, 130) : r(60, 150); soll = v === 'regen' ? 1 : v === 'sonne' ? 0 : soll; if (sofort) { regen = nass = soll; anwenden(true); } }
  function anwenden(fertig) { U.uNass.value = nass; U.uFall.value = regen; Env.regen(regen, fertig); }
  /* fest = im Rennen bleibt das Wetter, wie es ist */
  function update(dt, cam, h, fest) {
    if (wahl === 'wechsel' && !fest && (uhr -= dt) <= 0) { soll = soll ? 0 : 1; uhr = soll ? r(80, 150) : r(150, 260); if (melden) melden(!!soll); }
    if (regen !== soll) { regen = soll > regen ? Math.min(soll, regen + dt / 5) : Math.max(soll, regen - dt / 7); anwenden(regen === soll); }
    const n = nass; nass = clamp(nass + dt * (regen > .15 ? regen / 6 : -1 / 28), 0, 1); if (n !== nass) U.uNass.value = nass;
    // Gewitter: ab und zu ein Blitz, der Donner kommt etwas später
    if (regen > .9 && (blitzT -= dt) <= 0) { blitzT = r(24, 60); const weit = r(.4, 2.6); if (!calm) blitz = 1.15 - weit * .25; if (typeof Snd !== 'undefined') Snd.donner(weit); }
    if (blitz > 0) { blitz = blitz * Math.exp(-5.5 * dt); if (blitz < .01) blitz = 0; Env.blitz(blitz); }
    if (!tropfen) return; tropfen.visible = regen > .01; const p = cam.position; if (dt > 0) { camV.subVectors(p, alt).divideScalar(dt); if (camV.length() > 140) camV.set(0, 0, 0); } alt.copy(p); if (!tropfen.visible) return;
    const o = ru.off.value; o.addScaledVector(vel, dt); ['x', 'y', 'z'].forEach((k, i) => o[k] = (o[k] % BOX[i] + BOX[i]) % BOX[i]);
    ru.ca.value.copy(p); ru.menge.value = regen; t0.subVectors(vel, camV); const l = t0.length(); ru.rel.value.copy(t0).multiplyScalar(Math.min(l * .035, 1.5) / l); ru.px.value.set(h * cam.aspect, h);
  }
  /* nach dem Zeichnen: das Bild für die Spiegelungen im nächsten Bild merken */
  const gr = new THREE.Vector2(), ecke = new THREE.Vector2(); let klein, kS, kC, kM;
  function merke(ren, cam, an) {
    if (nass < .02 || !an) { U.uSpieg.value = 0; return; } ren.getDrawingBufferSize(gr);
    if (!bild || bild.image.width !== gr.x || bild.image.height !== gr.y) { if (bild) bild.dispose(); bild = new THREE.FramebufferTexture(gr.x, gr.y, THREE.RGBAFormat); bild.magFilter = bild.minFilter = THREE.LinearFilter; }
    if (!klein) { // verkleinertes, weiches Bild für die Spiegelungen
      klein = new THREE.WebGLRenderTarget(512, 256, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false }); U.uBild.value = klein.texture; kS = new THREE.Scene(); kC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      kM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { b: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D b;void main(){vec2 e=vec2(.0005,.001);vec3 c=texture2D(b,u+e).rgb+texture2D(b,u-e).rgb+texture2D(b,u+vec2(e.x,-e.y)).rgb+texture2D(b,u+vec2(-e.x,e.y)).rgb;gl_FragColor=vec4(c*.25,1.);}' }); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), kM); q.frustumCulled = false; kS.add(q);
    }
    ren.copyFramebufferToTexture(ecke, bild); kM.uniforms.b.value = bild; const sh = ren.shadowMap.autoUpdate; ren.shadowMap.autoUpdate = false; ren.setRenderTarget(klein); ren.render(kS, kC); ren.setRenderTarget(null); ren.shadowMap.autoUpdate = sh; U.uPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uSpieg.value = 1;
  }
  return { nasse, init, setze, update, merke, set melden(f) { melden = f; }, get wahl() { return wahl; }, get regen() { return regen; }, get nass() { return nass; }, get grip() { return 1 - .38 * nass; }, U };
})();
