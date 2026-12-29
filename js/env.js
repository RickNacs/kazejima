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
  const uT = { value: 0 }, dir = new THREE.Vector3();
  const V = () => new THREE.Color();
  const su = { zen: { value: V() }, hor: { value: V() }, glow: { value: V() }, sunc: { value: V() }, sd: { value: dir }, night: { value: 0 }, disc: { value: new THREE.Vector2(.9991, .9995) }, berg: { value: V() }, schnee: { value: V() } };
  let scene, ren, sun, hemi, sky, water, clouds, pm, envT, S = 95, cur = '', cloudMat, wu;
  const onSet = [];

  function init(sc, r, shadowSize) {
    scene = sc; ren = r; pm = new THREE.PMREMGenerator(r);
    hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(hemi);
    sun = new THREE.DirectionalLight(0xffffff, 1); scene.add(sun, sun.target); shadow(shadowSize);
    scene.fog = new THREE.Fog(0xffffff, 200, 1500);
    const sm = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: su,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 zen,hor,glow,sunc,sd;uniform float night;uniform vec2 disc;
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(-.02,.6,y),.7));
        float s=max(dot(n,sd),0.);c+=glow*(pow(s,5.)*.16+pow(s,60.)*.3);c=mix(c,sunc,smoothstep(disc.x,disc.y,s));
        if(night>.8){vec3 q=n*170.;vec3 g=floor(q);float h=fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5);vec3 f=fract(q)-.5;c+=step(.996,h)*smoothstep(.02,.35,n.y)*smoothstep(.34,.05,length(f))*(.4+.6*fract(h*977.));}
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
      fragmentShader: `varying float y;varying vec3 n,w,l;uniform vec3 zen,hor,glow,sd,berg,schnee;uniform float night;
      void main(){vec3 d=normalize(w-cameraPosition);vec3 sky=mix(hor,zen,pow(smoothstep(-.02,.6,max(d.y,0.)),.7));float s=max(dot(d,sd),0.);sky+=glow*(pow(s,5.)*.16+pow(s,60.)*.3);
        float a=atan(l.z,l.x),z=sin(a*13.)*.5+sin(a*29.+1.)*.32+sin(a*53.+2.)*.18,k=smoothstep(-.012,.012,y-.5-.085*z);
        float li=dot(normalize(n),sd)*.5+.5;vec3 c=mix(berg,schnee,k)*mix(.62,1.1,li);
        gl_FragColor=vec4(mix(sky,c,smoothstep(.015,.4,y)*mix(.88,.97,k)),1.);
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

  function set(name) {
    const T = TIMES[name] || TIMES.tag; cur = name; dir.set(...T.dir).normalize();
    sun.color.set(T.sun); sun.intensity = T.si; hemi.color.set(T.sky); hemi.groundColor.set(T.gnd); hemi.intensity = T.hi;
    su.zen.value.set(T.zen); su.hor.value.set(T.hor); su.glow.value.set(T.glow); su.sunc.value.set(T.sc); su.disc.value.set(...T.disc); su.berg.value.set(T.berg); su.schnee.value.set(T.schnee); su.night.value = T.night;
    scene.fog.color.set(T.hor); scene.fog.near = T.fog[0]; scene.fog.far = T.fog[1]; ren.toneMappingExposure = T.exp;
    wu.deep.value.set(T.deep); wu.shal.value.set(T.shal); wu.skyc.value.copy(su.hor.value).lerp(su.zen.value, .35); wu.sunc.value.set(T.sun).multiplyScalar(name === 'nacht' ? .35 : 1); wu.night.value = T.night;
    cloudMat.color.set(T.cloud); cloudMat.emissive.set(T.cs); cloudMat.emissiveIntensity = name === 'nacht' ? .5 : .62;
    // Spiegelungen im Autolack
    const es = new THREE.Scene(), d2 = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), sky.material), gr = new THREE.Mesh(new THREE.CircleGeometry(49, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(T.gnd).multiplyScalar(name === 'nacht' ? .4 : .55) }));
    gr.rotation.x = -Math.PI / 2; gr.position.y = -3; es.add(d2, gr);
    // Umrisse am Horizont und helle Wolken, damit der Lack etwas zu spiegeln hat
    const rr = rng(6), dk = new THREE.MeshBasicMaterial({ color: new THREE.Color(T.gnd).multiplyScalar(.22) }), wt = new THREE.MeshBasicMaterial({ color: new THREE.Color(T.cloud).multiplyScalar(name === 'nacht' ? .7 : 1.5) }), bx = new THREE.BoxGeometry(1, 1, 1), sp = new THREE.SphereGeometry(1, 12, 8);
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, m = new THREE.Mesh(bx, dk), h = 3 + rr() * 9; m.position.set(Math.cos(a) * 42, h / 2 - 3.5, Math.sin(a) * 42); m.scale.set(5 + rr() * 5, h, 5 + rr() * 5); es.add(m); }
    for (let i = 0; i < 11; i++) { const a = rr() * TAU, e = .35 + rr() * .9, m = new THREE.Mesh(sp, wt); m.position.set(Math.cos(a) * Math.cos(e) * 40, Math.sin(e) * 40, Math.sin(a) * Math.cos(e) * 40); m.scale.set(8 + rr() * 9, 1.6 + rr() * 2, 4 + rr() * 5); m.lookAt(0, 0, 0); es.add(m); }
    if (envT) envT.dispose(); envT = pm.fromScene(es, .008); dk.dispose(); wt.dispose(); bx.dispose(); sp.dispose(); scene.environment = envT.texture;
    api.night = T.night; api.name = name; for (const f of onSet) f(T.night, name);
  }

  const ax = new THREE.Vector3(), ay = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function update(dt, focus, cam) {
    uT.value += dt; sky.position.copy(cam.position); water.position.set(cam.position.x, 0, cam.position.z); water.updateMatrix(); water.updateMatrixWorld(true); // das Meer reicht immer bis zum Horizont
    clouds.rotation.y += dt * .0016;
    if (!sun.castShadow) { sun.position.copy(focus).addScaledVector(dir, 200); sun.target.position.copy(focus); return; }
    // Schattenausschnitt auf Pixelraster einrasten, sonst flimmert es beim Fahren
    ax.crossVectors(up, dir).normalize(); ay.crossVectors(dir, ax); const px = 2 * S / sun.shadow.mapSize.x, a = focus.dot(ax), b = focus.dot(ay);
    sun.target.position.copy(focus).addScaledVector(ax, Math.round(a / px) * px - a).addScaledVector(ay, Math.round(b / px) * px - b);
    sun.position.copy(sun.target.position).addScaledVector(dir, 260);
  }
  const api = { init, set, update, shadow, onSet, uT, TIMES, night: 0, name: '', get water() { return water; }, get dir() { return dir; } };
  return api;
})();
