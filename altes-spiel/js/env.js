'use strict';
/* Himmel, Sonne, Meer, Wolken und Tageszeiten */

const Env = (() => {
  const TIMES = {
    tag: { dir: [.46, .7, .4], sun: '#fff0d6', si: 1.5, sky: '#cfe4ff', gnd: '#8c8f62', hi: .74, zen: '#2478d4', hor: '#bfe1f2', glow: '#fff3d0', fog: [230, 1900], exp: 1, deep: '#0c5f8a', shal: '#43c4c0', cloud: '#ffffff', cs: '#aebfd2', night: 0, disc: [.9991, .9995], sc: '#fffbe8', berg: '#6f93bd', schnee: '#ffffff' },
    abend: { dir: [-.74, .27, .5], sun: '#ffac5e', si: 1.75, sky: '#b7b2e4', gnd: '#8a6547', hi: .66, zen: '#3b63b8', hor: '#ffcb96', glow: '#ffd68a', fog: [190, 1700], exp: 1.04, deep: '#275a80', shal: '#79b4ae', cloud: '#ffd9b8', cs: '#a884a8', night: .4, disc: [.9966, .9969], sc: '#ff4a26', berg: '#94617c', schnee: '#ffd9cb' },
    nacht: { dir: [.36, .6, -.52], sun: '#a9c0ff', si: .55, sky: '#5068a6', gnd: '#2a3348', hi: .72, zen: '#050b20', hor: '#1f3460', glow: '#34528e', fog: [130, 1500], exp: 1.2, deep: '#081c36', shal: '#14465c', cloud: '#33436a', cs: '#141d38', night: 1, disc: [.9985, .9988], sc: '#eef3ff', berg: '#1a2b52', schnee: '#7f95c8' }
  };
  if (KARTE.miami) { // Miami: kräftiges Türkis am Tag, rosa-violetter Abend, warme Nacht
    Object.assign(TIMES.tag, { zen: '#1c7fe0', hor: '#c4ecf5', deep: '#0a6e9c', shal: '#3fd6cb', si: 1.6, fog: [280, 2500] });
    Object.assign(TIMES.abend, { sun: '#ff9d6e', sky: '#d3a8e6', gnd: '#8a5560', zen: '#4a4fb0', hor: '#ff9fb0', glow: '#ffc37a', fog: [220, 2100], deep: '#3a5590', shal: '#c78fb4', cloud: '#ffb6c4', cs: '#a773b4', sc: '#ffd25a', disc: [.9966, .9971] });
    Object.assign(TIMES.nacht, { zen: '#080a24', hor: '#33305f', glow: '#5a3f86', fog: [150, 1900], gnd: '#33304a', deep: '#0a1c3a', shal: '#1b4f6a' });
  }
  /* so grau wird der Himmel im Regen */
  const GRAU = {
    tag: { sun: '#dde5ec', sky: '#c2cdd8', gnd: '#77786a', zen: '#6f7c88', hor: '#a3aeb7', deep: '#2f5663', shal: '#5b8382', cloud: '#87919b', cs: '#6b747e', berg: '#98a4ae', schnee: '#a9b4bc', night: .3 },
    abend: { sun: '#d8b8a8', sky: '#a7a3c0', gnd: '#6d5a55', zen: '#50566c', hor: '#998a93', deep: '#2f4558', shal: '#5f7a80', cloud: '#7a7284', cs: '#5c566a', berg: '#8d8089', schnee: '#998a93', night: .55 },
    nacht: { sun: '#8fa2d0', sky: '#46557f', gnd: '#252c3a', zen: '#070b17', hor: '#182032', deep: '#07141f', shal: '#0f2f3c', cloud: '#1c2436', cs: '#10151f', berg: '#161d2e', schnee: '#1c2436', night: 1 }
  };
  const uT = { value: 0 }, dir = new THREE.Vector3();
  const V = () => new THREE.Color();
  const su = { zen: { value: V() }, hor: { value: V() }, glow: { value: V() }, sunc: { value: V() }, sd: { value: dir }, night: { value: 0 }, disc: { value: new THREE.Vector2(.9991, .9995) }, berg: { value: V() }, schnee: { value: V() }, wolk: { value: 0 }, t: uT };
  let scene, ren, sun, hemi, sky, water, clouds, pm, envT, S = 95, cur = '', cloudMat, wu, nassK = 0, expo = 1;
  const onSet = [];

  function init(sc, r, shadowSize) {
    scene = sc; ren = r; pm = new THREE.PMREMGenerator(r);
    hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(hemi);
    sun = new THREE.DirectionalLight(0xffffff, 1); scene.add(sun, sun.target); shadow(shadowSize);
    scene.fog = new THREE.Fog(0xffffff, 200, 1500);
    const sm = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: su,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 zen,hor,glow,sunc,sd;uniform float night,wolk,t;uniform vec2 disc;
      float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(-.02,.6,y),.7));
        float s=max(dot(n,sd),0.);c+=glow*(pow(s,5.)*.16+pow(s,60.)*.3)*(1.-wolk);c=mix(c,sunc,smoothstep(disc.x,disc.y,s)*(1.-smoothstep(.1,.7,wolk)));
        if(wolk>.01){vec2 q=n.xz/(max(n.y,0.)+.2)*1.5+t*.012;float f=wn(q)*.5+wn(q*2.3+4.)*.3+wn(q*5.1-t*.02)*.2;c*=mix(1.,.62+.8*f,wolk*smoothstep(.06,.36,y));}
        if(night>.5){vec3 q=n*170.;vec3 g=floor(q);float h=fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5);vec3 f=fract(q)-.5;c+=step(.996,h)*smoothstep(.02,.35,n.y)*smoothstep(.34,.05,length(f))*(.4+.6*fract(h*977.))*smoothstep(.5,.95,night)*(1.-smoothstep(0.,.5,wolk));}
        gl_FragColor=vec4(c,1.);
        #include <encodings_fragment>
      }`
    });
    sky = new THREE.Mesh(new THREE.SphereGeometry(3400, 32, 20), sm); sky.renderOrder = -5; sky.frustumCulled = false; scene.add(sky);
    makeWater(); makeClouds(); if (!KARTE.miami) makeFuji();
  }
  function shadow(size) {
    sun.castShadow = size > 0; if (!size) return;
    const s = sun.shadow; if (s.map) { s.map.dispose(); s.map = null; }
    s.mapSize.set(size, size); s.bias = -.0005; s.normalBias = .05;
    Object.assign(s.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: 520 }); s.camera.updateProjectionMatrix();
  }

  function makeWater() {
    const N = World.N, d = new Uint8Array(N * N); for (let k = 0; k < N * N; k++) d[k] = clamp((World.H[k] + 12) / 16 * 255, 0, 255);
    const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    wu = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { deep: { value: V() }, shal: { value: V() }, skyc: { value: V() }, sunc: { value: V() }, night: { value: 0 } }]);
    wu.hm = { value: t }; wu.t = uT; wu.sd = su.sd;
    const m = new THREE.ShaderMaterial({
      fog: true, uniforms: wu,
      vertexShader: `varying vec3 w;
      #include <fog_pars_vertex>
      void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 mvPosition=viewMatrix*p;gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
      fragmentShader: `varying vec3 w;uniform sampler2D hm;uniform float t,night;uniform vec3 deep,shal,skyc,sunc,sd;
      #include <common>
      #include <fog_pars_fragment>
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      vec2 wv(vec2 p,vec2 d,float f,float s){return d*cos(dot(p,d)*f+t*s);}
      void main(){
        vec2 uv=(w.xz+${World.HALF}.)/${2 * World.HALF}.;float ins=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
        float dep=mix(12.,12.-texture2D(hm,uv*(${World.N - 1}./${World.N}.)+.5/${World.N}.).r*16.,ins);
        vec3 v=cameraPosition-w;float dist=length(v);v/=dist;
        vec2 p=w.xz+2.5*sin(w.zx*.11+t*.25);
        vec2 g=wv(p,vec2(.8,.6),.32,1.)*.5+wv(p,vec2(-.51,.86),.57,1.4)*.45+wv(p,vec2(.2,-.98),1.05,2.)*.35+wv(p,vec2(-.93,-.37),1.9,2.7)*.25;
        float fd=1./(1.+dist*.006);vec3 n=normalize(vec3(g.x*.13*fd,1.,g.y*.13*fd));
        float fr=pow(1.-max(dot(n,v),0.),4.);
        vec3 c=mix(shal,deep,smoothstep(.2,9.,dep));c*=.86+.28*vn(w.xz*.05+t*.12);
        c=mix(c,skyc,.08+.62*fr);
        vec3 r=reflect(-v,n);c+=sunc*(pow(max(dot(r,sd),0.),220.)*1.5+pow(max(dot(r,sd),0.),24.)*.1);
        float nz=vn(w.xz*.45+vec2(t*.35,-t*.22)),sh=dep+.32*sin(t*.8+vn(w.xz*.07)*7.)+(nz-.5)*.7;
        float foam=smoothstep(.62,.12,sh)*(.55+.45*nz)*ins;${KARTE.miami ? 'float su=smoothstep(-1030.,-1080.,w.x)*step(-1490.,w.x)*(1.-smoothstep(1.,2.2,dep));c=mix(c,vec3(.13,.17,.085)*(1.-night*.8)+skyc*fr*.35,su*.86);foam*=1.-su;' : ''}c=mix(c,vec3(.95,.98,1.)*(1.-night*.75),foam*.85);
        gl_FragColor=vec4(c,1.);
        #include <encodings_fragment>
        #include <fog_fragment>
      }`
    });
    const g = new THREE.PlaneGeometry(9000, 9000); g.rotateX(-Math.PI / 2);
    water = new THREE.Mesh(g, m); water.matrixAutoUpdate = false; scene.add(water);
  }

  /* Der Fuji: weit draußen hinter dem Meer, der Fuß verschwindet im Dunst */
  function makeFuji() {
    const n = 96, m = 22, H = 345, R = 1120, r0 = 52, P = [], ix = [], h = [], wo = [2715, -1330];
    for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) {
      const a = i / n * TAU, t = Math.pow(j / m, 1.5), r = lerp(r0, R, t), q = Math.pow(1 - t, 2.15), rib = Math.sin(a * 11 + 1.3) * .5 + Math.sin(a * 19) * .3 + Math.sin(a * 31 + 2) * .2, y = H * q * (1 + rib * .035 * Math.sin(Math.min(1, t * 5) * Math.PI)) + (j ? 0 : 5 * Math.sin(a * 3 + 1) + 3 * Math.sin(a * 7));
      P.push(Math.cos(a) * r, y - 2, Math.sin(a) * r); h.push(y / H); if (j < m) { const o = j * n + i, p = j * n + (i + 1) % n; ix.push(o, p, p + n, o, p + n, o + n); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('hh', new THREE.Float32BufferAttribute(h, 1)); g.setIndex(ix); g.computeVertexNormals();
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: su, side: THREE.DoubleSide,
      vertexShader: 'attribute float hh;varying float y;varying vec3 n,w,l;void main(){y=hh;n=normal;l=position;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying float y;varying vec3 n,w,l;uniform vec3 zen,hor,glow,sd,berg,schnee;uniform float wolk;
      void main(){vec3 d=normalize(w-cameraPosition);vec3 sky=mix(hor,zen,pow(smoothstep(-.02,.6,max(d.y,0.)),.7));float s=max(dot(d,sd),0.);sky+=glow*(pow(s,5.)*.16+pow(s,60.)*.3)*(1.-wolk);
        float a=atan(l.z,l.x),z=sin(a*13.)*.5+sin(a*29.+1.)*.32+sin(a*53.+2.)*.18,k=smoothstep(-.012,.012,y-.5-.085*z);
        float li=dot(normalize(n),sd)*.5+.5;vec3 c=mix(berg,schnee,k)*mix(.62,1.1,li);
        gl_FragColor=vec4(mix(sky,c,smoothstep(.015,.4,y)*mix(.88,.97,k)*(1.-wolk*.94)),1.);
        #include <encodings_fragment>
      }`
    })); o.position.set(wo[0], 0, wo[1]); o.frustumCulled = false; o.renderOrder = -4; scene.add(o);
  }

  function makeClouds() {
    const r = rng(77), g = new THREE.IcosahedronGeometry(1, 2), n = 34, per = 7, d = new THREE.Object3D();
    cloudMat = new THREE.MeshLambertMaterial({ fog: false, emissive: 0xffffff, emissiveIntensity: .35 });
    clouds = new THREE.InstancedMesh(g, cloudMat, n * per); clouds.frustumCulled = false; let k = 0;
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, R = 500 + r() * 2300, y = 300 + r() * 260, s = 40 + r() * 60, w = r() * TAU;
      for (let j = 0; j < per; j++) {
        const o = (j / (per - 1) - .5) * 2, q = s * (1 - Math.abs(o) * .55) * (.75 + r() * .5);
        d.position.set(Math.cos(a) * R + Math.cos(w) * o * s * 1.9 + (r() - .5) * s * .6, y + (1 - o * o) * s * .25 + (r() - .5) * s * .2, Math.sin(a) * R + Math.sin(w) * o * s * 1.9 + (r() - .5) * s * .6);
        d.scale.set(q, q * .56, q); d.rotation.set(0, r() * TAU, 0); d.updateMatrix(); clouds.setMatrixAt(k++, d.matrix);
      }
    }
    scene.add(clouds);
  }

  /* Tageslauf: wie viel Tag, Abend und Nacht gerade im Bild steckt (h = Uhrzeit 0 bis 24). Morgens gelten die Abendfarben rückwärts */
  const LAUF = [[0, 0, 0, 1], [4.4, 0, 0, 1], [5.7, 0, .55, .45], [6.7, .15, .85, 0], [8.6, 1, 0, 0], [15.4, 1, 0, 0], [17.8, 0, 1, 0], [18.6, 0, .9, .1], [19.2, 0, .5, .5], [20.4, 0, 0, 1], [24, 0, 0, 1]];
  const SONNE = [[5.4, .88, -.09, .3], [6.7, .82, .22, .38], [8.8, .66, .5, .42], [10.8, .46, .7, .4], [13.2, 0, .84, .48], [15.6, -.44, .64, .52], [17.8, -.74, .27, .5], [19.2, -.86, -.09, .42]];
  const MOND = [[19.2, .84, -.09, -.24], [20.8, .64, .34, -.42], [24, .36, .6, -.52], [27, -.24, .56, -.58], [29.4, -.78, -.09, -.5]];
  const W = [1, 0, 0], licht = new THREE.Vector3(), ziel = new THREE.Vector3(), c0 = V(), c1 = V(), c2 = V(), NAM = ['tag', 'abend', 'nacht'], FARB = {};
  let hell = 1, nachts = false, lauf = false, spH = -9; // hell: 0, solange Sonne oder Mond gerade am Horizont wechseln
  const weg = (L, h) => { let i = 0; while (i < L.length - 2 && h > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1); return [i, t]; };
  function bahn(L, h) { // weiche Kurve durch die Punkte
    const [i, t] = weg(L, h), p = L[Math.max(0, i - 1)], a = L[i], b = L[i + 1], q = L[Math.min(L.length - 1, i + 2)], k = n => .5 * (2 * a[n] + (b[n] - p[n]) * t + (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n]) * t * t + (3 * a[n] - p[n] - 3 * b[n] + q[n]) * t * t * t);
    return dir.set(k(1), k(2), k(3)).normalize();
  }
  const fest = hex => FARB[hex] || (FARB[hex] = new THREE.Color(hex));
  const farbe = (o, t, a, n) => { const T = fest(t), A = fest(a), N = fest(n); return o.setRGB(T.r * W[0] + A.r * W[1] + N.r * W[2], T.g * W[0] + A.g * W[1] + N.g * W[2], T.b * W[0] + A.b * W[1] + N.b * W[2]); };
  const aus = (o, Q, k) => farbe(o, Q.tag[k], Q.abend[k], Q.nacht[k]), zahl = (k, j) => { let s = 0; for (let i = 0; i < 3; i++) { const v = TIMES[NAM[i]][k]; s += W[i] * (j == null ? v : v[j]); } return s; };
  /* aktuelle Farben: Tageszeit, vom Regen eingetrübt */
  const mix = k => aus(c0, TIMES, k).lerp(aus(c1, GRAU, k), nassK);
  function farben() {
    const k = nassK, N = zahl('night'), night = lerp(N, GRAU.tag.night * W[0] + GRAU.abend.night * W[1] + GRAU.nacht.night * W[2], k);
    sun.color.copy(mix('sun')); sun.intensity = zahl('si') * lerp(1, .3, k) * hell; hemi.color.copy(mix('sky')); hemi.groundColor.copy(mix('gnd')); hemi.intensity = zahl('hi') * lerp(1, .92, k) * (1 + .22 * (1 - hell));
    su.zen.value.copy(mix('zen')); su.hor.value.copy(mix('hor')); aus(su.glow.value, TIMES, 'glow').multiplyScalar(lauf ? smooth(-.09, .08, dir.y) : 1); aus(su.sunc.value, TIMES, 'sc'); su.disc.value.set(zahl('disc', 0), zahl('disc', 1)); su.berg.value.copy(mix('berg')); su.schnee.value.copy(mix('schnee')); su.night.value = N; su.wolk.value = k;
    scene.fog.color.copy(su.hor.value); scene.fog.near = lerp(zahl('fog', 0), 35, k); scene.fog.far = zahl('fog', 1) * lerp(1, .42, k); ren.toneMappingExposure = expo = zahl('exp');
    wu.deep.value.copy(mix('deep')); wu.shal.value.copy(mix('shal')); wu.skyc.value.copy(su.hor.value).lerp(su.zen.value, .35); aus(wu.sunc.value, TIMES, 'sun').multiplyScalar(lerp(1, .35, W[2]) * (1 - k * .95) * hell); wu.night.value = N;
    cloudMat.color.copy(mix('cloud')); cloudMat.emissive.copy(mix('cs')); cloudMat.emissiveIntensity = lerp(.62, .5, W[2]); clouds.visible = k < .8;
    api.night = night; api.name = cur; for (const f of onSet) f(night, cur);
  }
  function set(name) { cur = TIMES[name] ? name : 'tag'; lauf = false; hell = 1; NAM.forEach((n, i) => { W[i] = n === cur ? 1 : 0; }); dir.set(...TIMES[cur].dir).normalize(); licht.copy(dir); farben(); spiegel(); }
  /* Uhrzeit setzen: beim Fahren in jedem Bild ein Stückchen weiter. sofort = gesprungen, dann stimmt auch gleich die Spiegelung */
  function uhrzeit(h, sofort) {
    h = ((h % 24) + 24) % 24; lauf = true; const [i, t] = weg(LAUF, h), e = t * t * (3 - 2 * t); for (let j = 0; j < 3; j++) W[j] = lerp(LAUF[i][j + 1], LAUF[i + 1][j + 1], e);
    nachts = h < 5.4 || h >= 19.2; bahn(nachts ? MOND : SONNE, nachts && h < 12 ? h + 24 : h); cur = NAM[W.indexOf(Math.max(...W))]; hell = smooth(.0, .2, dir.y);
    // Die Schatten wandern in winzigen Schritten, sonst flimmern ihre Ränder. Ganz flach fällt das Licht nie ein
    ziel.copy(dir); ziel.y = Math.max(ziel.y, .16); ziel.normalize(); if (sofort || licht.dot(ziel) < .99998) licht.copy(ziel);
    farben(); let d = Math.abs(h - spH); d = Math.min(d, 24 - d); if (sofort || d > (h > 8.8 && h < 15.2 || h > 20.6 || h < 4.2 ? 3 : .3)) { spH = h; spiegel(); }
  }
  /* Regen: k = 0 trocken bis 1 Dauerregen. Die Spiegelungen im Lack werden erst am Ende neu gerechnet */
  function regen(k, fertig) { nassK = k; if (!cur) return; farben(); if (fertig) spiegel(); }
  let sz; // kleine Szene für die Spiegelungen im Autolack: einmal gebaut, danach nur umgefärbt
  function spiegel() {
    if (!sz) {
      const es = new THREE.Scene(), M = () => new THREE.MeshBasicMaterial(), gm = M(), dk = M(), wt = M(), gr = new THREE.Mesh(new THREE.CircleGeometry(49, 32), gm);
      gr.rotation.x = -Math.PI / 2; gr.position.y = -3; es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), sky.material), gr);
      // Umrisse am Horizont und helle Wolken, damit der Lack etwas zu spiegeln hat
      const rr = rng(6), bx = new THREE.BoxGeometry(1, 1, 1), sp = new THREE.SphereGeometry(1, 12, 8);
      for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, m = new THREE.Mesh(bx, dk), h = 3 + rr() * 9; m.position.set(Math.cos(a) * 42, h / 2 - 3.5, Math.sin(a) * 42); m.scale.set(5 + rr() * 5, h, 5 + rr() * 5); es.add(m); }
      for (let i = 0; i < 11; i++) { const a = rr() * TAU, e = .35 + rr() * .9, m = new THREE.Mesh(sp, wt); m.position.set(Math.cos(a) * Math.cos(e) * 40, Math.sin(e) * 40, Math.sin(a) * Math.cos(e) * 40); m.scale.set(8 + rr() * 9, 1.6 + rr() * 2, 4 + rr() * 5); m.lookAt(0, 0, 0); es.add(m); }
      sz = { es, gm, dk, wt };
    }
    aus(sz.gm.color, TIMES, 'gnd').multiplyScalar(lerp(.55, .4, W[2]) * (1 - nassK * .55)); aus(sz.dk.color, TIMES, 'gnd').multiplyScalar(.22); sz.wt.color.copy(mix('cloud')).multiplyScalar(lerp(1.5, .7, W[2]));
    const neu = pm.fromScene(sz.es, .008); if (envT) envT.dispose(); envT = neu; scene.environment = envT.texture;
  }

  const ax = new THREE.Vector3(), ay = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function update(dt, focus, cam) {
    uT.value += dt; sky.position.copy(cam.position); water.position.set(cam.position.x, 0, cam.position.z); water.updateMatrix(); water.updateMatrixWorld(true); // das Meer reicht immer bis zum Horizont
    clouds.rotation.y += dt * .0016;
    if (!sun.castShadow) { sun.position.copy(focus).addScaledVector(licht, 200); sun.target.position.copy(focus); return; }
    // Schattenausschnitt auf Pixelraster einrasten, sonst flimmert es beim Fahren
    ax.crossVectors(up, licht).normalize(); ay.crossVectors(licht, ax); const px = 2 * S / sun.shadow.mapSize.x, a = focus.dot(ax), b = focus.dot(ay);
    sun.target.position.copy(focus).addScaledVector(ax, Math.round(a / px) * px - a).addScaledVector(ay, Math.round(b / px) * px - b);
    sun.position.copy(sun.target.position).addScaledVector(licht, 260);
  }
  const api = { init, set, uhrzeit, farbe, regen, blitz(v) { ren.toneMappingExposure = expo * (1 + v * (api.night > .8 ? 2.2 : .8)); }, su, update, shadow, onSet, uT, TIMES, night: 0, name: '', get water() { return water; }, get dir() { return dir; }, get licht() { return licht; } };
  return api;
})();
