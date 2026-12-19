import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { THREE, G, TAU, add, group, gloss, mat, ease, clamp, lerp, instances, canvasTex, disposeTree, rng, extrude, starShape } from './scenes/kit.js';
import { softDot } from './scenes/globe.js';
import { sceneById } from './themes.js';
import { ready } from './fonts.js';
import tree from './scenes/tree.js';
import globe from './scenes/globe.js';
import ginger from './scenes/ginger.js';
import sleigh from './scenes/sleigh.js';
import disco from './scenes/disco.js';
import penguins from './scenes/penguins.js';
import garden from './scenes/garden.js';

const BUILD = { tree, globe, ginger, sleigh, disco, penguins, garden };
const BOX = { w: 2.5, h: 2.1 };
const OPEN_TIME = 2.7;

function wrapTex({ kind, base, mark }) {
  return canvasTex(512, 512, (c, w) => {
    c.fillStyle = base; c.fillRect(0, 0, w, w); c.fillStyle = c.strokeStyle = mark; c.lineCap = c.lineJoin = 'round';
    const cells = (n, fn) => { const s = w / n; for (let i = -1; i <= n; i++) for (let j = 0; j <= n; j++) fn((i + (j % 2 ? 1 : 0.5)) * s, (j + 0.5) * s, s, i + j); };
    const star = (x, y, R, r, n = 5) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU - Math.PI / 2, q = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); };
    if (kind === 'stars') cells(4, (x, y, s, k) => (k % 2 ? star(x, y, s * 0.3, s * 0.13) : star(x, y, s * 0.17, s * 0.06, 4)));
    if (kind === 'dots') cells(5, (x, y, s) => { c.beginPath(); c.arc(x, y, s * 0.2, 0, TAU); c.fill(); });
    if (kind === 'stripes') for (let i = -8; i < 8; i++) { c.beginPath(); const a = i * 64 * 2; c.moveTo(a, 0); c.lineTo(a + 52, 0); c.lineTo(a + 52 + w, w); c.lineTo(a + w, w); c.fill(); }
    if (kind === 'zigzag') { c.lineWidth = 24; for (let y = -32; y < w + 64; y += 85.33) { c.beginPath(); for (let i = -1; i <= 9; i++) c.lineTo(i * 64, y + (i % 2 ? 42 : 0)); c.stroke(); } }
    if (kind === 'scallops') { c.lineWidth = 9; for (let j = 0; j < 9; j++) for (let i = -1; i < 7; i++) for (const r of [40, 24, 8]) { const x = i * 85.33 + (j % 2 ? 42.6 : 0), y = j * 64; c.beginPath(); c.arc(x, y, r, 0, Math.PI); c.stroke(); } }
    if (kind === 'flakes') cells(3, (x, y, s, k) => { c.lineWidth = 6; const r = s * (k % 2 ? 0.34 : 0.22); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); for (const q of [-0.5, 0.5]) { const m = r * 0.6; c.moveTo(x + Math.cos(a) * m, y + Math.sin(a) * m); c.lineTo(x + Math.cos(a) * m + Math.cos(a + q * 1.6) * r * 0.3, y + Math.sin(a) * m + Math.sin(a + q * 1.6) * r * 0.3); } c.stroke(); } });
  });
}

// Undo Neutral tone mapping for flat backdrops, so the 3D sky matches the page colours.
function unmap(c) {
  const v = Math.max(c.r, c.g, c.b), p = Math.min(v, 0.9), k = p > 0.76 ? (0.0576 / (1 - p) + 0.52) / v : p / v, lo = Math.min(c.r, c.g, c.b) * k;
  return c.multiplyScalar(k).addScalar(lo >= 0.04 ? 0.04 : Math.max(0, Math.sqrt(lo / 6.25) - lo));
}

class GiftBox {
  constructor(theme) {
    const { w, h } = BOX, th = 0.07, W = theme.wrap;
    this.root = new THREE.Group();
    const tex = wrapTex(W), paper = gloss('#ffffff', { map: tex, roughness: 0.42, clearcoat: 0.45 }), lining = mat('#c9c2c2', { map: tex, roughness: 0.85 }), rib = gloss(W.ribbon, { roughness: 0.3 });
    const edge = mat(W.base), mats = [edge, edge, edge, edge, paper, lining]; // +z face is the outside
    this.walls = [0, 1, 2, 3].map((i) => {
      const y = group(this.root); y.rotation.y = (i * Math.PI) / 2; const hinge = group(y, 0, 0.04, w / 2);
      add(hinge, new THREE.BoxGeometry(w, h, th), mats, 0, h / 2, 0, { cast: true, receive: true });
      add(hinge, new THREE.BoxGeometry(0.34, h, 0.03), rib, 0, h / 2, th / 2 + 0.012);
      return hinge;
    });
    add(this.root, new THREE.BoxGeometry(w, 0.06, w), lining, 0, 0.03, 0);
    const lid = (this.lid = group(this.root, 0, h, 0)), lw = w + 0.2;
    add(lid, G.box(lw, 0.46, lw, 0.06), gloss(new THREE.Color(W.base).multiplyScalar(0.8), { roughness: 0.4, clearcoat: 0.5 }), 0, 0.1, 0);
    add(lid, G.box(0.36, 0.49, lw + 0.03, 0.02), rib, 0, 0.1, 0); add(lid, G.box(lw + 0.03, 0.49, 0.36, 0.02), rib, 0, 0.1, 0);
    const bow = group(lid, 0, 0.36, 0);
    for (let i = 0; i < 6; i++) { const p = group(bow); p.rotation.y = (i / 6) * TAU + 0.3; add(p, new THREE.TorusGeometry(0.3, 0.11, 12, 30), rib, 0.36, 0.16, 0, { r: [0, 0, 0.5], s: [1.15, 0.62, 1.5] }); }
    add(bow, G.sphere(0.2, 24, 18), rib, 0, 0.18, 0, { s: [1, 0.85, 1] });
    for (const q of [-1, 1]) add(bow, G.tube([[0, 0.1, 0], [q * 0.4, 0.12, 0.45], [q * 0.6, 0.03, 0.8], [q * 0.85, 0.04, 1.12]], 0.055, 30), rib, 0, 0, 0, { s: [1, 1, 1] });
    // Name tag hanging from the lid
    this.tag = group(lid, 0.02, -0.05, lw / 2 + 0.1); this.tag.rotation.z = -0.09;
    const s = new THREE.Shape(); const a = 0.86, b = 0.36; s.moveTo(-a, -b); s.lineTo(a - 0.1, -b); s.quadraticCurveTo(a, -b, a, -b + 0.1); s.lineTo(a, b - 0.1); s.quadraticCurveTo(a, b, a - 0.1, b); s.lineTo(-a, b); s.lineTo(-a - 0.26, 0.12); s.lineTo(-a - 0.26, -0.12); s.closePath();
    add(this.tag, extrude(s, 0.02, 0.012), mat('#efe6d8', { roughness: 0.9 }), 0, -0.5, 0);
    add(this.tag, G.torus(0.06, 0.018, TAU, 24), rib, -a - 0.1, -0.5, 0.03);
    this.face = add(this.tag, new THREE.PlaneGeometry(1.66, 0.66), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }), 0, -0.5, 0.03, { cast: false });
    this.theme = theme; this.setName('');
  }
  setName(name) { this.name = name; this.#write(name); ready(name).then(() => { if (this.name === name) this.#write(name); }); }
  #write(name) {
    const ink = this.theme.panelInk, text = name.trim() || 'For you';
    this.face.material.map?.dispose();
    this.face.material.map = canvasTex(830, 330, (c, w, h) => {
      c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; let size = 190, rows = [text];
      const font = () => { c.font = `${size}px Shrikhand, Lobster, Lalezar, "ZCOOL KuaiLe", "Baloo 2", "Baloo Da 2", "PingFang SC", serif`; }; const fit = () => { font(); while (Math.max(...rows.map((r) => c.measureText(r).width)) > w - 60 && size > 44) { size -= 4; font(); } }; fit();
      // Long names read better on two lines than very small on one
      const parts = text.split(/\s+/); if (size < 96 && parts.length > 1) { const splits = parts.slice(1).map((_, k) => [parts.slice(0, k + 1).join(' '), parts.slice(k + 1).join(' ')]), wide = (x) => Math.max(...x.map((r) => c.measureText(r).width)); rows = splits.sort((x, y) => wide(x) - wide(y))[0]; size = 128; fit(); }
      rows.forEach((r, k) => c.fillText(r, w / 2, h / 2 + size * 0.04 + (k - (rows.length - 1) / 2) * size * 1.02, w - 40));
    });
    this.face.material.needsUpdate = true;
  }
  // T is seconds since the tap; 0 is a closed present, OPEN_TIME is fully open
  pose(T, t, calm) {
    const idle = T <= 0 && !calm, j = idle ? Math.max(0, Math.sin(t * 1.15)) ** 12 : 0;
    const sq = T > 0 && T < 0.34 ? Math.sin((T / 0.34) * Math.PI) : 0;
    this.root.scale.set(1 + sq * 0.07, 1 - sq * 0.13, 1 + sq * 0.07);
    this.root.rotation.z = j * Math.sin(t * 38) * 0.035; this.root.position.y = j * Math.abs(Math.sin(t * 19)) * 0.1;
    const l = clamp((T - 0.3) / 1.25);
    this.lid.position.set(l * 1.6, BOX.h + ease.out(l) * 5.2 - l * l * 1.2 + (idle ? j * 0.06 : 0), -l * 3.2);
    this.lid.rotation.set(-l * 3.4, l * 2.4, l * 1.3); this.lid.scale.setScalar(Math.max(0.0001, 1 - ease.inOut((l - 0.55) / 0.45))); this.lid.visible = l < 1;
    this.tag.rotation.x = -T * 0.4 + (idle ? Math.sin(t * 1.7) * 0.04 : 0);
    this.walls.forEach((w, i) => { w.rotation.x = ease.bounce((T - 0.5 - (i % 2) * 0.12) / 0.95) * (Math.PI / 2); });
  }
}

export class Stage {
  constructor(canvas, { onTapGift, calm } = {}) {
    this.canvas = canvas; this.onTapGift = onTapGift; this.calm = calm;
    this.sig = { beat: 0, pulse: 0, voice: 0, playing: false }; this.read = () => this.sig;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    this.small = Math.min(innerWidth, innerHeight) < 600;
    r.setPixelRatio(Math.min(devicePixelRatio, this.small ? 1.75 : 2));
    r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const s = (this.scene = new THREE.Scene());
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.42; pm.dispose();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 120);
    // The sky is painted straight onto the screen, so it fills the view however far back the camera moves
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
      vertexShader: 'varying float y; void main(){ y=position.y; gl_Position=vec4(position.xy,1.,1.); }',
      fragmentShader: 'uniform vec3 a; uniform vec3 b; varying float y; void main(){ float g=smoothstep(-.95,1.,y); vec3 c=mix(b,a,g); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(c+(n-.5)/255.*1.5,1.); }' }));
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false; s.add(this.sky);
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 0.75); s.add(this.hemi);
    const key = (this.key = new THREE.DirectionalLight('#fff1dd', 2.5)); key.position.set(4, 8.5, 6); key.castShadow = true; key.shadow.mapSize.setScalar(this.small ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -4, near: 1, far: 22 }); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; s.add(key);
    this.rim = new THREE.DirectionalLight('#fff', 0.9); this.rim.position.set(-5, 4, -6); s.add(this.rim);
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(16, 48), new THREE.ShadowMaterial({ opacity: 0.28 })); this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; s.add(this.floor);
    this.holder = group(s); this.#air(); this.#confetti();
    const c = (this.controls = new OrbitControls(this.camera, canvas)); Object.assign(c, { enableDamping: true, enablePan: false, enableZoom: false, minPolarAngle: 0.95, maxPolarAngle: 1.52, rotateSpeed: 0.7 }); c.addEventListener('start', () => { this.touched = performance.now(); });
    const comp = (this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })));
    comp.addPass(new RenderPass(s, this.camera)); this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.65, 1.0); comp.addPass(this.bloom); comp.addPass(new OutputPass());
    this.inset = { l: 0, r: 0, t: 0, b: 0 }; this.shown = { ...this.inset }; this.T = OPEN_TIME; this.t = 0; this.grow = 1; this.sizeNow = [5.2, 4.6]; this.ty = 2;
    this.#pointer(); this.resize(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement);
    this.fresh = 3; this.last = performance.now(); r.setAnimationLoop(() => this.#frame());
  }
  #air() {
    const R = rng(2), n = 260, p = new Float32Array(n * 3); this.airV = [];
    for (let i = 0; i < n; i++) { p.set([(R() - 0.5) * 18, R() * 11 - 1.5, (R() - 0.5) * 13 - 1], i * 3); this.airV.push([0.25 + R() * 0.45, R() * TAU]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.air = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.1, map: softDot(), transparent: true, depthWrite: false, color: '#ffffff' })); this.air.frustumCulled = false; this.scene.add(this.air);
  }
  #confetti() {
    const n = (this.cn = 170); this.conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.2), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.4, metalness: 0.2 }), n); this.conf.frustumCulled = false; this.conf.visible = false; this.scene.add(this.conf);
    this.cp = Array.from({ length: n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3() })); this.cLife = 0; this.o = new THREE.Object3D();
  }
  #burst() {
    if (this.calm) return; const cols = [this.theme.accent, this.theme.wrap.ribbon, this.theme.wrap.base, this.theme.wrap.mark, '#ffffff'], c = new THREE.Color();
    this.cp.forEach((q, i) => { const a = Math.random() * TAU, s = 0.6 + Math.random() * 2.6; q.p.set((Math.random() - 0.5) * 1.5, 1.8, (Math.random() - 0.5) * 1.5); q.v.set(Math.cos(a) * s, 5 + Math.random() * 5.5, Math.sin(a) * s); q.r.set(Math.random() * 6, Math.random() * 6, 0); q.w.set(Math.random() * 9, Math.random() * 9, Math.random() * 5); this.conf.setColorAt(i, c.set(cols[i % 5])); });
    this.conf.instanceColor.needsUpdate = true; this.conf.visible = true; this.cLife = 5;
  }
  #pointer() {
    let d = null; const ray = new THREE.Raycaster(), hit = (e) => { const b = this.canvas.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(v, this.camera); return ray.intersectObject(this.holder, true).length > 0; };
    this.canvas.addEventListener('pointerdown', (e) => { d = [e.clientX, e.clientY]; });
    this.canvas.addEventListener('pointerup', (e) => { if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 8) return; if (!hit(e)) return; if (this.T <= 0) this.onTapGift?.(); else if (this.T >= 2) { this.world?.poke(ray); this.onPoke?.(); } });
    this.canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) { const n = performance.now(); if (n - (this.hov || 0) > 90) { this.hov = n; this.canvas.style.cursor = hit(e) ? 'pointer' : 'grab'; } } });
  }
  setInset(i) { this.inset = { l: 0, r: 0, t: 0, b: 0, ...i }; if (!this.settled) { this.settled = true; this.shown = { ...this.inset }; this.snap = true; } }
  resize() { const b = this.canvas.parentElement.getBoundingClientRect(); this.w = Math.max(1, b.width); this.h = Math.max(1, b.height); this.renderer.setSize(this.w, this.h, false); this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(this.w, this.h); }
  show(id, { gift = false, name = '' } = {}) {
    const th = sceneById(id), first = !this.theme; this.theme = th;
    for (const c of [...this.holder.children]) { this.holder.remove(c); disposeTree(c); }
    this.box = new GiftBox(th); this.world = BUILD[id](); this.holder.add(this.box.root, this.world.group); this.box.setName(name);
    this.opening = false; this.T = gift ? 0 : OPEN_TIME; this.grow = gift || first || this.calm ? 1 : 0;
    unmap(this.sky.material.uniforms.a.value.set(th.top)); unmap(this.sky.material.uniforms.b.value.set(th.bottom));
    this.hemi.color.set(th.light ? '#ffffff' : new THREE.Color(th.ink)); this.hemi.groundColor.set(th.bottom); this.hemi.intensity = th.light ? 0.75 : 0.35;
    this.key.intensity = th.light ? 2.05 : 1.75; this.rim.color.set(th.accent); this.scene.environmentIntensity = th.light ? 0.34 : 0.3;
    this.floor.material.color.set(th.light ? th.panelInk : '#000'); this.floor.material.opacity = th.light ? 0.16 : 0.3;
    this.bloom.strength = th.bloom; this.bloom.threshold = th.light ? 1.35 : 1.15; this.air.material.opacity = th.light ? 0.95 : th.snow;
    this.conf.visible = false; this.cLife = 0; this.controls.minAzimuthAngle = -0.95; this.controls.maxAzimuthAngle = 0.95;
    this.snap = true;
  }
  setName(n) { this.box?.setName(n); }
  wrap() { this.T = 0; this.opening = false; this.snap = false; }
  open() { if (this.opening || this.T > 0) return; this.opening = true; this.T = 0.001; this.burstDone = false; }
  poke() { this.world?.poke(); }
  #frame() {
    const now = performance.now(); const real = Math.min(1.2, (now - this.last) / 1000), dt = Math.min(0.05, real); this.last = now; if (!this.world) return;
    this.#adapt(now); this.t += dt; const t = this.t;
    if (this.opening) { this.T += this.calm ? real * 2.5 : real; // real time, so slow devices stay in step with the voice
      if (!this.burstDone && this.T > 0.42) { this.burstDone = true; this.#burst(); } if (this.T >= OPEN_TIME) { this.T = OPEN_TIME; this.opening = false; } }
    this.box.pose(this.T, t, this.calm); this.grow = Math.min(1, this.grow + dt * 1.6);
    const wg = this.world.group, rise = this.T >= OPEN_TIME ? 1 : clamp((this.T - 0.55) / 1.25), k = this.T >= OPEN_TIME ? lerp(0.82, 1, ease.back(this.grow)) : Math.max(0.0001, this.calm ? ease.out(rise) : ease.back(rise));
    // Inside a closed present the scene is shrunk, not hidden: its lights and materials are then ready when the box opens
    wg.scale.setScalar(k);
    const sig = this.read(dt); this.world.update(t, dt, sig); wg.position.y = 0.13 + (1 - ease.out(rise)) * 0.4 + (this.world.lift || 0);
    if (this.T < OPEN_TIME) wg.rotation.y = (1 - ease.out(rise)) * -2.2; else wg.rotation.y = 0;
    // Drifting snow
    const p = this.air.geometry.attributes.position, a = p.array; for (let i = 0; i < this.airV.length; i++) { const [v, w] = this.airV[i]; a[i * 3 + 1] -= v * dt; a[i * 3] += Math.sin(t * 0.6 + w) * dt * 0.16; if (a[i * 3 + 1] < -1.5) a[i * 3 + 1] = 9.5; } p.needsUpdate = true;
    if (this.cLife > 0) { this.cLife -= dt; const o = this.o; this.cp.forEach((q, i) => { q.v.y -= 7.5 * dt; q.v.multiplyScalar(1 - 1.3 * dt); if (q.v.y < -1.5) q.v.y = -1.5; q.p.addScaledVector(q.v, dt); if (q.p.y < 0.08) { q.p.y = 0.08; q.w.multiplyScalar(0.8); } q.r.x += q.w.x * dt; q.r.y += q.w.y * dt; o.position.copy(q.p); o.rotation.copy(q.r); o.scale.setScalar(Math.min(1, this.cLife)); o.updateMatrix(); this.conf.setMatrixAt(i, o.matrix); }); this.conf.instanceMatrix.needsUpdate = true; if (this.cLife <= 0) this.conf.visible = false; }
    this.#frameCamera(dt, t); this.composer.render(); if (this.fresh && --this.fresh === 0) this.onDrawn?.();
  }
  // Trade sharpness for smoothness when a device cannot keep up
  #adapt(now) {
    if (document.hidden) { this.ft = 0; return; }
    if (!this.ft) { this.ft = now; this.fn = 0; return; }
    if (++this.fn < 50) return; const ms = (now - this.ft) / this.fn; this.ft = now; this.fn = 0; const pr = this.renderer.getPixelRatio();
    if (ms > 24 && ms < 250 && pr > 1) { this.renderer.setPixelRatio(Math.max(1, pr - 0.25)); this.resize(); }
  }
  #frameCamera(dt, t) {
    const q = this.snap ? 1 : 1 - Math.exp(-dt * 4.5), I = this.shown, closed = this.T < 0.6; for (const k in I) I[k] = lerp(I[k], this.inset[k], this.placed ? 1 - Math.exp(-dt * 5) : 1);
    const size = closed ? [3.1, 3.7] : this.world.size, ty = closed ? 1.45 : this.world.target; const slow = this.T < OPEN_TIME ? 1 - Math.exp(-dt * 2.6) : q; this.sizeNow = this.sizeNow.map((v, i) => lerp(v, size[i], slow)); this.ty = lerp(this.ty, ty, slow);
    const fw = Math.max(60, this.w - I.l - I.r), fh = Math.max(130, this.h - I.t - I.b), cam = this.camera, tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const d = Math.max(this.sizeNow[1] / (2 * tan * (fh / this.h)), this.sizeNow[0] / (2 * tan * (fw / this.h))) * 1.16 + 1.4;
    cam.aspect = this.w / this.h; cam.setViewOffset(this.w, this.h, -(I.l - I.r) / 2, -(I.t - I.b) / 2, this.w, this.h); cam.updateProjectionMatrix();
    const c = this.controls; c.target.set(0, this.ty, 0); if (!this.placed) { cam.position.set(0.3, this.ty + 1.9, 10); this.placed = true; }
    const off = cam.position.clone().sub(c.target), s = new THREE.Spherical().setFromVector3(off); if (!this.calm && performance.now() - (this.touched || -9e9) > 3500 && !this.fixed) { s.theta = lerp(s.theta, Math.sin(t * 0.22) * 0.32, 1 - Math.exp(-dt * 0.9)); s.phi = lerp(s.phi, 1.34, 1 - Math.exp(-dt * 0.9)); } if (this.fixed) { s.theta = 0.28; s.phi = 1.34; }
    s.radius = d; cam.position.copy(c.target).add(off.setFromSpherical(s)); c.update(); this.snap = false;
  }
}
