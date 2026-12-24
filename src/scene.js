import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Roll, PECANS, HALF_HEIGHT, RADIUS, noise } from './roll.js';
import { FLAVOURS, MIXED, DRINKS, CREAM } from './data.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const C = (c) => new THREE.Color(c);

/* ---------- small procedural textures ---------- */
function noiseTexture(size, freq, octaves, contrast = 1) {
  const d = new Uint8Array(size * size * 4);
  const wrapN = (x, y, f) => { // blend copies so the tile has no seam
    const u = x / size, v = y / size, a = noise(u * f, v * f), b = noise((u - 1) * f, v * f), c = noise(u * f, (v - 1) * f), e = noise((u - 1) * f, (v - 1) * f);
    const su = smooth(0.7, 1, u), sv = smooth(0.7, 1, v);
    return lerp(lerp(a, b, su), lerp(c, e, su), sv);
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let n = 0, amp = 0.5, f = freq, tot = 0;
    for (let o = 0; o < octaves; o++) { n += wrapN(x, y, f) * amp; tot += amp; amp *= 0.55; f *= 2.1; }
    const v = clamp((n / tot - 0.5) * contrast + 0.5) * 255, k = (y * size + x) * 4;
    d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

function swirlTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = 'rgb(190 190 190)'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgb(255 255 255)'; g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i < 260; i++) { const a = i * 0.075, r = 6 + i * 0.36; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); }
  g.lineWidth = 13; g.filter = 'blur(2px)'; g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function environment(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; void main(){ vec3 a=vec3(.30,.25,.21), b=vec3(.80,.78,.76); gl_FragColor=vec4(mix(a,b,smoothstep(-.35,.9,p.y)),1.); }',
  })));
  const panel = (w, h, x, y, z, k, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(9, 3, -6, 9, -8, 9, '#fff3e2'); panel(3, 8, 11, 5, -3, 6, '#ffe2bd'); panel(7, 2, 2, 8, 9, 2.6, '#ffffff'); panel(3, 6, -12, 3, 4, 2.4, '#cfeef0');
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}

/* ---------- a roll with its own finish ---------- */
class Finished {
  constructor(shape, mats, pecanMesh) {
    this.group = new THREE.Group();
    const frost = mats.frost.clone(), fill = mats.fill.clone();
    this.frostMat = frost; this.fillMat = fill;
    const mk = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.group.add(o); return o; };
    this.dough = mk(shape.dough.geometry, mats.dough);
    this.fill = mk(shape.fill.geometry, fill);
    this.frosting = mk(shape.frosting.geometry, frost);
    this.syrup = mk(shape.drizzle, mats.syrup);
    this.pecans = mk(pecanMesh, mats.pecan);
  }
  finish(id) {
    const f = FLAVOURS[id]; this.frostMat.color.set(f.frost); this.frostMat.emissive.set(f.frost); this.fillMat.color.set(f.fill);
    this.syrup.visible = f.syrup; this.pecans.visible = f.pecans;
  }
}

export class Bakery {
  constructor(canvas, { lite = false } = {}) {
    this.lite = lite;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.98;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2);
    this.scene = new THREE.Scene(); this.scene.environment = environment(r); this.scene.environmentIntensity = 0.62;
    this.camera = new THREE.PerspectiveCamera(26, 1, 0.1, 80);

    const key = (this.key = new THREE.DirectionalLight('#fff0db', 2.5));
    key.position.set(-3.6, 6.4, 2.2); key.castShadow = true;
    key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.radius = 5; key.shadow.normalBias = 0.025; key.shadow.bias = -0.0004;
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 18 });
    const rim = (this.rim = new THREE.DirectionalLight('#ffd9a8', 1.3)); rim.position.set(4, 2.6, -4.5);
    this.ember = new THREE.PointLight('#ff8f45', 0, 9, 1.6); this.ember.position.set(-1.7, 0.5, 1.5);
    this.ember2 = new THREE.PointLight('#ff7a2a', 0, 9, 1.6); this.ember2.position.set(1.9, 0.5, -0.9);
    this.scene.add(key, rim, this.ember, this.ember2);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), (this.shadowMat = new THREE.ShadowMaterial({ color: '#04122e', opacity: 0.34 })));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);

    this.materials();
    this.buildMain(); this.buildGrains(); this.buildPour(); this.buildOven(); this.buildSteam(); this.buildSizes(); this.buildCups(); this.buildBox();
    this.flavour = 'classic'; this.syrupAt = 0; this.pecanAt = 0; this.spin = 0.6; this.spinV = 0; this.time = 0; this.last = {};
    this.resize();
  }

  materials() {
    const fine = noiseTexture(256, 9, 4, 1.6), broad = noiseTexture(256, 5, 3, 1.2);
    this.coverTex = noiseTexture(256, 34, 3, 2.3);
    const P = (o) => new THREE.MeshPhysicalMaterial({ shadowSide: THREE.DoubleSide, ...o });
    this.mats = {
      dough: P({ vertexColors: true, roughness: 0.62, bumpMap: fine, bumpScale: 2.4, clearcoat: 0.2, clearcoatRoughness: 0.5, sheen: 0.35, sheenRoughness: 0.6, sheenColor: C('#ffcf94') }),
      fill: P({ vertexColors: true, color: C('#4e1a06'), roughness: 0.38, bumpMap: this.coverTex, bumpScale: 2.6, clearcoat: 0.55, clearcoatRoughness: 0.35 }),
      frost: P({ vertexColors: true, color: C(CREAM), emissive: C(CREAM), emissiveIntensity: 0.1, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.16, bumpMap: broad, bumpScale: 0.8 }),
      syrup: P({ color: C('#3a1408'), roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
      pecan: P({ color: C('#7a3a14'), roughness: 0.52, clearcoat: 0.3, clearcoatRoughness: 0.4, bumpMap: fine, bumpScale: 2 }),
    };
  }

  buildMain() {
    const q = this.lite ? { segs: 380, prof: 18, phi: 128, v: 44, tube: 700, radial: 6, pecan: 9 } : { segs: 560, prof: 26, phi: 220, v: 64, tube: 1100, radial: 8, pecan: 14 };
    this.shape = new Roll(q);
    this.main = new THREE.Group(); this.tip = new THREE.Group(); this.main.add(this.tip); this.scene.add(this.main);
    const f = (this.hero = new Finished(this.shape, this.mats, this.shape.pecan));
    f.group.remove(f.pecans);
    f.pecans = new THREE.InstancedMesh(this.shape.pecan, this.mats.pecan, PECANS.length);
    f.pecans.castShadow = f.pecans.receiveShadow = true; f.pecans.frustumCulled = false; f.group.add(f.pecans);
    f.finish('classic');
    f.fillMat.alphaMap = this.coverTex; f.fillMat.alphaTest = 0.001;
    this.tip.add(f.group);
    const low = new Roll({ segs: 300, prof: 14, phi: 100, v: 34, tube: 520, radial: 5, pecan: 7 });
    this.low = low; this.lowPecans = low.mergedPecans();
  }

  buildGrains() {
    const n = this.lite ? 900 : 2200, p = new Float32Array(n * 3), s = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 8.6; p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = (Math.random() - 0.5) * 0.62; s[i * 2] = Math.random(); s[i * 2 + 1] = 0.45 + Math.random() * 0.8; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 2));
    this.grainMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, amount: { value: 0 }, px: { value: 1 } },
      vertexShader: `attribute vec2 seed; uniform float t,amount,px; varying float a; varying float k;
        void main(){ float f=fract(position.y+t*(.32+seed.y*.22)); vec3 p=vec3(position.x+sin(f*5.+seed.x*30.)*.05, mix(3.1,.1,f*f), position.z*(1.+(1.-f)*.6));
        vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=px*seed.y*46./-m.z; a=step(seed.x,amount)*smoothstep(0.,.12,f)*smoothstep(1.,.96,f); k=seed.x; }`,
      fragmentShader: `varying float a; varying float k; void main(){ vec2 q=gl_PointCoord-.5; if(a<.02||dot(q,q)>.25) discard; vec3 c=mix(vec3(.30,.10,.03),vec3(.62,.27,.09),fract(k*7.)); gl_FragColor=vec4(c*(1.15-length(q)),a); }`,
    });
    this.grains = new THREE.Points(g, this.grainMat); this.grains.frustumCulled = false; this.main.add(this.grains);
  }

  buildPour() {
    const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pts.push(new THREE.Vector2(0.075 + 0.05 * Math.pow(t, 3) + 0.2 * Math.pow(1 - t, 14), t * 4)); }
    this.pour = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), this.mats.frost.clone()); this.pour.material.vertexColors = false; this.pour.castShadow = true; this.scene.add(this.pour);
  }

  buildOven() {
    this.oven = new THREE.Group(); this.rodMat = new THREE.MeshBasicMaterial({ color: '#ff7a24', transparent: true, opacity: 0, toneMapped: false });
    // the heating element is a coil, the same curve as the roll
    const pts = []; for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2 * 2, r = 1.36 + 0.075 * a / Math.PI; pts.push(new THREE.Vector3(Math.cos(a) * r, 0.03, Math.sin(a) * r)); }
    this.oven.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 360, 0.03, 8), this.rodMat));
    this.scene.add(this.oven);
  }

  buildSteam() {
    this.steamMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, amount: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.); m.xy+=position.xy; gl_Position=projectionMatrix*m; }',
      fragmentShader: `varying vec2 u; uniform float t,amount;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+3.1;a*=.5;}return v;}
        void main(){ vec2 p=u; float w=fbm(vec2(p.x*2.,p.y*1.6-t*.16)); p.x+=(w-.5)*.34*p.y; float s=fbm(vec2(p.x*5.5,p.y*1.7-t*.22)); s=smoothstep(.5,.86,s);
        float m=smoothstep(.5,.12,abs(p.x-.5))*smoothstep(0.,.22,p.y)*smoothstep(1.,.35,p.y); gl_FragColor=vec4(1.,.97,.93,s*m*amount*.55); }`,
    });
    this.steam = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.8), this.steamMat); this.steam.renderOrder = 5; this.steam.frustumCulled = false; this.scene.add(this.steam);
  }

  small(id, scale) { const f = new Finished(this.low, this.mats, this.lowPecans); f.finish(id); f.group.rotation.x = -Math.PI / 2; const g = new THREE.Group(); f.group.position.y = HALF_HEIGHT * 0.93; g.add(f.group); g.scale.setScalar(scale); g.userData = { f, scale }; return g; }

  buildSizes() {
    this.sizes = new THREE.Group(); this.scene.add(this.sizes);
    this.mini = this.small('classic', 0.66); this.sizes.add(this.mini);
    this.bites = [];
    for (let i = 0; i < 4; i++) { const b = this.small('classic', 0.36); b.rotation.y = i * 1.7 + 0.4; this.bites.push(b); this.sizes.add(b); }
  }

  buildCups() {
    const P = (o) => new THREE.MeshPhysicalMaterial(o), V = (x, y) => new THREE.Vector2(x, y);
    this.cups = new THREE.Group(); this.scene.add(this.cups);
    const add = (g, geo, m, y = 0) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const paper = P({ color: '#fdf6ea', roughness: 0.6, side: THREE.DoubleSide }), sleeve = P({ color: '#2fa9a7', roughness: 0.75, bumpMap: this.coverTex, bumpScale: 0.6 });
    const hot = (this.hot = new THREE.Group());
    add(hot, new THREE.LatheGeometry([V(0, 0.03), V(0.37, 0.03), V(0.38, 0), V(0.4, 0.02), V(0.56, 1.42), V(0.6, 1.44), V(0.6, 1.5), V(0.555, 1.49), V(0.4, 0.1)], 64), paper);
    add(hot, new THREE.LatheGeometry([V(0.448, 0.42), V(0.462, 0.42), V(0.535, 1.04), V(0.521, 1.05)], 64), sleeve);
    this.coffeeMat = P({ color: '#b5794a', map: swirlTexture(), roughness: 0.28, clearcoat: 0.4 });
    const top = add(hot, new THREE.CircleGeometry(0.545, 48), this.coffeeMat, 1.36); top.rotation.x = -Math.PI / 2; top.castShadow = false; this.coffeeTop = top;

    const cold = (this.cold = new THREE.Group());
    const clear = P({ color: '#ffffff', transparent: true, opacity: 0.2, roughness: 0.06, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
    const shell = add(cold, new THREE.LatheGeometry([V(0, 0.02), V(0.36, 0.02), V(0.39, 0.05), V(0.57, 1.68), V(0.61, 1.7), V(0.61, 1.75), V(0.565, 1.75)], 64), clear); shell.castShadow = false; shell.renderOrder = 3;
    this.icedMat = P({ color: '#d6a066', roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.15, bumpMap: this.coverTex, bumpScale: 1.2 });
    add(cold, new THREE.LatheGeometry([V(0, 0.05), V(0.34, 0.05), V(0.37, 0.08), V(0.53, 1.6), V(0.48, 1.66), V(0, 1.68)], 64), this.icedMat);
    const coil = (r0, h0, turns, thick, lift) => { const pts = []; const n = 120; for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * Math.PI * 2, r = r0 * Math.pow(1 - t, 0.8); pts.push(new THREE.Vector3(Math.cos(a) * r, h0 + t * 0.62 + lift, Math.sin(a) * r)); } return new THREE.CatmullRomCurve3(pts); };
    const cream = new THREE.TubeGeometry(coil(0.34, 1.76, 3.2, 0, 0), 220, 0.17, 14);
    { const p = cream.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3(), cu = cream.parameters.path; for (let i = 0; i <= 220; i++) { cu.getPointAt(i / 220, c); const k = lerp(1.08, 0.1, Math.pow(i / 220, 2.2)); for (let j = 0; j <= 14; j++) { const id = i * 15 + j; v.fromBufferAttribute(p, id).sub(c).multiplyScalar(k * (1 + 0.12 * Math.cos((j / 14) * Math.PI * 10))).add(c); p.setXYZ(id, v.x, v.y, v.z); } } cream.computeVertexNormals(); }
    add(cold, cream, P({ color: '#fff6e6', roughness: 0.5, emissive: '#fff0da', emissiveIntensity: 0.08 }));
    this.sauceMat = P({ color: '#a85d17', roughness: 0.18, clearcoat: 1 });
    { const pts = []; for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * 15 + 1, r = lerp(0.47, 0.17, t) * (1 + 0.07 * Math.sin(i * 1.1)); pts.push(new THREE.Vector3(Math.cos(a) * r, 1.9 + t * 0.4 + 0.03 * Math.sin(i * 1.3), Math.sin(a) * r)); } add(cold, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 300, 0.019, 6), this.sauceMat); }
    const straw = add(cold, new THREE.CylinderGeometry(0.05, 0.05, 2.1, 20), P({ color: '#2fa9a7', roughness: 0.4 }), 1.75); straw.position.x = 0.27; straw.position.z = -0.12; straw.rotation.z = -0.2;
    this.cups.add(hot, cold);
    this.hotColor = C('#b5794a'); this.coldColor = C('#d6a066'); this.sauceColor = C('#a85d17'); this.hotKick = 0; this.coldKick = 0;
  }
  drink(id, snap) { const d = DRINKS[id]; if (d.cup === 'hot') { this.hotColor.set(d.color); this.hotKick = snap ? 0 : 1; } else { this.coldColor.set(d.color); this.sauceColor.set(d.sauce); this.coldKick = snap ? 0 : 1; } this.kick(); }

  buildBox() {
    this.box = new THREE.Group(); this.scene.add(this.box); this.tray = new THREE.Group(); this.box.add(this.tray); this.slots = [];
    for (let i = 0; i < 6; i++) { const s = this.small('classic', 0.5); s.userData.t = 0; this.slots.push(s); this.box.add(s); }
    this.boxOut = new THREE.MeshPhysicalMaterial({ color: '#0a2f6b', roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 });
    this.boxIn = new THREE.MeshPhysicalMaterial({ color: '#fdf3e2', roughness: 0.75 });
    this.lidAt = this.lidTo = 1;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; this.labelTex = new THREE.CanvasTexture(c); this.labelTex.colorSpace = THREE.SRGBColorSpace; this.labelTex.anisotropy = 4;
    this.labelMat = new THREE.MeshStandardMaterial({ map: this.labelTex, transparent: true, roughness: 0.6 });
    this.setBox(4, 'mixed', true);
  }
  /* write on the top of the lid */
  setLabel(text) {
    const c = this.labelTex.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
    let size = 260; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = CREAM;
    do { size -= 8; g.font = `400 ${size}px Lalezar, sans-serif`; } while (size > 60 && g.measureText(text).width > 940);
    g.fillText(text, 512, 270); this.labelTex.needsUpdate = true; this.kick();
  }
  /* flavour: one id, 'mixed', or a list of ids to lay out in order */
  setBox(n, flavour, snap) {
    const [cols, rows] = { 2: [2, 1], 4: [2, 2], 6: [3, 2] }[n], cell = 1.24, w = cols * cell + 0.12, d = rows * cell + 0.12, h = 0.5, t = 0.05;
    if (this.boxN !== n) {
      this.tray.children.slice().forEach((c) => { c.geometry?.dispose(); this.tray.remove(c); });
      if (this.lid) this.lid.children.forEach((c) => c.geometry.dispose());
      const wall = (a, b, c, x, y, z, m, p = this.tray) => { const o = new THREE.Mesh(new RoundedBoxGeometry(a, b, c, 2, 0.018), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); };
      wall(w + t * 2, t, d + t * 2, 0, t / 2, 0, this.boxIn);
      for (const s of [-1, 1]) { wall(t, h, d + t * 2, s * (w / 2 + t / 2), h / 2, 0, this.boxOut); wall(t * 0.4, h - 0.04, d, s * (w / 2 - 0.006), h / 2, 0, this.boxIn); wall(w + t * 2, h, t, 0, h / 2, s * (d / 2 + t / 2), this.boxOut); wall(w, h - 0.04, t * 0.4, 0, h / 2, s * (d / 2 - 0.006), this.boxIn); }
      const lid = (this.lid = new THREE.Group()); lid.position.set(0, h, -d / 2 - t); this.tray.add(lid);
      wall(w + t * 2, t * 0.7, d + t * 2, 0, 0, d / 2 + t, this.boxOut, lid); wall(w, t * 0.3, d, 0, -t * 0.45, d / 2 + t, this.boxIn, lid);
      const label = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.86, d * 1.6), Math.min(w * 0.43, d * 0.8)), this.labelMat); label.rotation.x = -Math.PI / 2; label.position.set(0, t * 0.35 + 0.004, d / 2 + t); label.receiveShadow = true; lid.add(label);
      this.boxScale = { 2: 1.12, 4: 1, 6: 0.86 }[n];
    }
    const mix = Array.isArray(flavour) ? flavour : flavour === 'mixed' ? MIXED[n] : Array(n).fill(flavour);
    this.slots.forEach((s, i) => {
      const next = mix[i], on = i < n && !!next;
      s.userData.on = on; if (!on) { s.userData.t = 0; s.userData.id = null; s.visible = false; return; }
      s.userData.home = [((i % cols) - (cols - 1) / 2) * cell, (Math.floor(i / cols) - (rows - 1) / 2) * cell];
      if (s.userData.id !== next || this.boxN !== n) { s.userData.t = snap ? 1 : -i * 0.09; s.userData.id = next; s.userData.f.finish(next); }
      s.rotation.y = i * 1.9;
    });
    this.boxN = n; this.kick();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight; this.w = w; this.h = h; this.portrait = w / h < 0.9;
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.grainMat.uniforms.px.value = (h * this.dpr) / 900; this.kick();
  }
  kick() { this.awake = 1.5; }
  project(x, y = 0, z = 0) { const v = new THREE.Vector3(x, y, z).project(this.camera); return [(v.x * 0.5 + 0.5) * this.w, (-v.y * 0.5 + 0.5) * this.h]; }

  /* s: the interpolated scroll state, dt: seconds since the last frame, still: reduced motion */
  frame(s, dt, still) {
    this.time += still ? 0 : dt; const T = this.time, L = this.last;
    const S = clamp(s.S), bake = clamp(s.bake);
    const key = `${S.toFixed(4)}|${bake.toFixed(4)}`; if (key !== L.key) { this.shape.update(S, bake); L.key = key; }
    const frost = clamp(s.frost), fk = frost.toFixed(3); if (fk !== L.frost) { if (frost > 0.004) this.shape.frosting.update(frost); L.frost = fk; }
    const h = this.hero, fl = FLAVOURS[this.flavour];
    h.frosting.visible = frost > 0.004;
    const k = still ? 1e3 : 5;
    h.frostMat.color.lerp(C(fl.frost), 1 - Math.exp(-k * dt)); h.frostMat.emissive.copy(h.frostMat.color); h.fillMat.color.lerp(C(fl.fill), 1 - Math.exp(-k * dt));
    h.fill.visible = s.cover > 0.005; h.fillMat.alphaTest = clamp(1.02 - s.cover * 1.02, 0.001, 1);
    this.syrupAt = still ? +fl.syrup : clamp(this.syrupAt + (fl.syrup ? dt / 1.1 : -dt / 0.35)); this.pecanAt = still ? +fl.pecans : clamp(this.pecanAt + (fl.pecans ? dt / 1.2 : -dt / 0.35));
    h.syrup.visible = this.syrupAt > 0 && frost > 0.98; { const c = this.shape.drizzle.index.count; this.shape.drizzle.setDrawRange(0, Math.floor((c / 6) * smooth(0, 1, this.syrupAt)) * 6); }
    h.pecans.visible = this.pecanAt > 0 && frost > 0.98;
    if (h.pecans.visible && L.pecanAt !== this.pecanAt) {
      const m = new THREE.Matrix4(), v = new THREE.Vector3(), sc = new THREE.Vector3();
      PECANS.forEach((n, i) => { const t = fl.pecans ? clamp((this.pecanAt - n.d * 0.55) / 0.45) : this.pecanAt; const y = fl.pecans ? (1 - t * t) * 2.4 : 0; const b = fl.pecans && t >= 1 ? 1 : t; v.copy(n.p); v.z += y; sc.setScalar(n.s * (fl.pecans ? Math.min(1, b * 4) : t)); h.pecans.setMatrixAt(i, m.compose(v, n.q, sc)); });
      h.pecans.instanceMatrix.needsUpdate = true; L.pecanAt = this.pecanAt;
    }

    // the roll stands up from lying on its side
    this.spinV = damp(this.spinV, 0, 2.4, dt); this.spin += this.spinV * dt + (still ? 0 : s.idle * dt * 0.22);
    const a = s.stand * Math.PI * 0.5, big = this.shape.oy + 0.1 * lerp(1, 1.4, bake);
    const way = this.rtl ? -1 : 1; // Arabic reads from the right, so the sheet unrolls that way too
    this.main.scale.set(s.size * way, s.size, s.size); this.main.rotation.y = lerp(s.yaw * way, 0, s.stand);
    this.tip.rotation.x = -a; h.group.rotation.z = this.spin * smooth(0.6, 1, s.stand);
    this.main.position.set(s.rx, 0, s.rz); this.tip.position.y = (big * Math.cos(a) + HALF_HEIGHT * 0.94 * Math.sin(a));
    this.main.visible = s.size > 0.01;

    this.grainMat.uniforms.t.value = T; this.grainMat.uniforms.amount.value = s.rain; this.grains.visible = s.rain > 0.01;
    this.rodMat.opacity = s.oven; this.oven.position.set(s.rx, 0, s.rz); this.oven.visible = s.oven > 0.01;
    const flick = still ? 1 : 1 + 0.06 * Math.sin(T * 5.1) + 0.04 * Math.sin(T * 8.7);
    this.ember.intensity = 5 * s.oven * flick; this.ember2.intensity = 9 * s.oven * flick; this.key.intensity = lerp(2.5, 1.7, s.oven); this.scene.environmentIntensity = lerp(0.62, 0.36, s.oven);
    const pr = smooth(0, 0.08, frost) * (1 - smooth(0.5, 0.66, frost)) * (s.pour > 0.5 ? 1 : 0); this.pour.visible = pr > 0.01;
    if (this.pour.visible) { const y0 = HALF_HEIGHT * 2.05; const out = smooth(0.5, 0.66, frost); this.pour.scale.set(1 - out * 0.7, 1, 1 - out * 0.7); this.pour.position.set(s.rx + Math.cos(frost * 22) * 0.24 * smooth(0.05, 0.3, frost), lerp(4.2, y0, smooth(0, 0.08, frost)) + out * 3.2, Math.sin(frost * 22) * 0.24 * smooth(0.05, 0.3, frost)); }
    this.steamMat.uniforms.t.value = T; this.steamMat.uniforms.amount.value = s.steam; this.steam.visible = s.steam > 0.01 && s.size > 0.01; this.steam.position.set(s.rx, (HALF_HEIGHT * 2 + 1.05) * s.size, s.rz);

    // sizes
    this.sizes.visible = s.sizes > 0.005;
    // side by side on a wide screen, one under the other on a phone
    const m = this.portrait, side = this.rtl ? 0.74 : -0.74;
    this.spots = m ? [[s.rx, s.rz], [side, 0.45], [side, 3]] : [[s.rx, s.rz], [0.72, 0], [2.6, 0]];
    if (this.sizes.visible) {
      const pop = (d) => { const t = clamp((s.sizes - d) / 0.55); return t * (1 + 0.55 * Math.sin(t * Math.PI) * (1 - t)); };
      this.mini.position.set(this.spots[1][0], 0, this.spots[1][1]); this.mini.scale.setScalar(0.66 * pop(0.1) + 1e-4); this.mini.rotation.y = this.spin;
      this.bites.forEach((b, i) => { b.position.set(this.spots[2][0] + ((i % 2) - 0.5) * 0.96, 0, this.spots[2][1] + (Math.floor(i / 2) - 0.5) * 0.96); b.scale.setScalar(0.36 * pop(0.2 + i * 0.07) + 1e-4); });
    }
    // drinks
    this.cups.visible = s.cups > 0.005;
    if (this.cups.visible) {
      const c = 1 - Math.pow(1 - s.cups, 3); this.cups.position.set(s.cx ?? 0, 0, 0);
      this.hotKick = damp(this.hotKick, 0, 3, dt); this.coldKick = damp(this.coldKick, 0, 3, dt);
      const hop = (q) => (still ? 0 : Math.abs(Math.sin(q * Math.PI * 1.5)) * q * 0.34);
      this.hot.position.set(-0.05, hop(this.hotKick) + (1 - c) * 5, 0.75); this.cold.position.set(1.35, hop(this.coldKick) + (1 - smooth(0.15, 1, s.cups)) * 6, -0.35);
      this.hot.rotation.y = still ? 0 : -this.hotKick * 2.2; this.cold.rotation.y = still ? 0 : this.coldKick * 2.2;
      const q = 1 - Math.exp(-(still ? 1e3 : 6) * dt); this.coffeeMat.color.lerp(this.hotColor, q); this.icedMat.color.lerp(this.coldColor, q); this.sauceMat.color.lerp(this.sauceColor, q); if (!still) this.coffeeTop.rotation.z += dt * 0.15;
    }
    // box
    this.box.visible = s.box > 0.005;
    if (this.box.visible) {
      this.lidAt = still ? this.lidTo : clamp(this.lidAt + Math.sign(this.lidTo - this.lidAt) * Math.min(Math.abs(this.lidTo - this.lidAt), dt / 1.1)); this.lid.rotation.x = -1.95 * smooth(0, 1, this.lidAt);
      const b = 1 - Math.pow(1 - s.box, 3); this.box.position.set((1 - b) * 9, 0, 0.3); this.box.scale.setScalar(this.boxScale); this.box.rotation.y = -0.42 + (1 - b) * 0.9 + (still ? 0 : Math.sin(T * 0.35) * 0.03) + this.boxTurn();
      for (const q of this.slots) { const u = q.userData; if (!u.on) continue; if (s.box > 0.6) u.t = still ? 1 : Math.min(1, u.t + dt / 0.55); const t = clamp(u.t); q.visible = t > 0 && this.lidAt > 0.12; const e = t * t; const sq = t >= 1 ? 1 : 1; q.position.set(u.home[0], 0.05 + (1 - e) * 3.4, u.home[1]); q.scale.setScalar(0.5 * sq); }
    }

    // camera
    const cam = this.camera, P = s.pitch, D = s.dist * (this.portrait ? s.mob : 1);
    cam.position.set(0, s.ty + Math.sin(P) * D, Math.cos(P) * D); cam.lookAt(0, s.ty, 0);
    const sx = this.portrait ? s.mx : s.sx * (this.rtl ? -1 : 1), sy = this.portrait ? s.my : s.sy;
    cam.setViewOffset(this.w, this.h, -sx * this.w, -sy * this.h, this.w, this.h);
    this.renderer.render(this.scene, cam);
  }
  boxTurn() { return this.spinV * 0.05; }
}
export { RADIUS };
