import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE, RoundedBoxGeometry };

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  out: (t) => 1 - Math.pow(1 - clamp(t), 4),
  inOut: (t) => ((t = clamp(t)) < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  bounce: (t) => {
    t = clamp(t); const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};
export function rng(seed = 1) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Materials. `glow` goes above 1.0 on purpose so only lights bloom.
// Phones skip the lacquer and velvet layers: those shaders take a slow graphics chip much longer to prepare.
const phone = Math.min(innerWidth, innerHeight) < 600, Rich = phone ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial;
const rich = (o) => { if (phone) for (const k of ['clearcoat', 'clearcoatRoughness', 'sheen', 'sheenRoughness', 'sheenColor']) delete o[k]; return new Rich(o); };
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0, ...o });
export const gloss = (color, o = {}) => rich({ color, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.18, ...o });
export const metal = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.95, ...o });
export const cloth = (color, o = {}) => rich({ color, roughness: 0.95, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.5), ...o });
export const snowMat = (o = {}) => rich({ color: '#dfe7f5', roughness: 0.9, sheen: 0.25, sheenColor: new THREE.Color('#9fbcff'), ...o });
export const glow = (color, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });

export function add(parent, geo, material, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  if (o.r) m.rotation.set(...o.r);
  if (o.s !== undefined) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
  m.castShadow = o.cast ?? !material.isMeshBasicMaterial;
  m.receiveShadow = o.receive ?? !material.isMeshBasicMaterial;
  parent.add(m);
  return m;
}
export function group(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; }

export const G = {
  sphere: (r, w = 32, h = 20) => new THREE.SphereGeometry(r, w, h),
  cyl: (a, b, h, n = 40) => new THREE.CylinderGeometry(a, b, h, n),
  cone: (r, h, n = 32) => new THREE.ConeGeometry(r, h, n),
  box: (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)),
  torus: (R, r, a = TAU, n = 64) => new THREE.TorusGeometry(R, r, 14, n, a),
  cap: (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20),
  tube: (pts, r, n = 60) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 12),
};

export function starShape(R, r, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU + Math.PI / 2, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  s.closePath();
  return s;
}
export const extrude = (shape, depth, bevel = 0.04) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20 });
  g.translate(0, 0, -depth / 2);
  return g;
};

export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  return t;
}
export const stripeTex = (a, b, rx = 1, ry = 6) => canvasTex(128, 128, (c) => {
  c.fillStyle = a; c.fillRect(0, 0, 128, 128); c.fillStyle = b;
  for (const o of [-128, 0, 128]) { c.beginPath(); c.moveTo(o, 0); c.lineTo(o + 64, 0); c.lineTo(o + 192, 128); c.lineTo(o + 128, 128); c.fill(); }
}, { repeat: [rx, ry] });

const D = new THREE.Object3D(), C = new THREE.Color();
export function instances(parent, geo, material, list, o = {}) {
  const m = new THREE.InstancedMesh(geo, material, list.length);
  list.forEach((p, i) => {
    D.position.set(...p.p); D.rotation.set(...(p.r || [0, 0, 0]));
    if (p.q) D.quaternion.copy(p.q);
    Array.isArray(p.s) ? D.scale.set(...p.s) : D.scale.setScalar(p.s ?? 1);
    D.updateMatrix(); m.setMatrixAt(i, D.matrix);
    if (p.c) m.setColorAt(i, C.set(p.c).multiplyScalar(p.k ?? 1));
  });
  m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true;
  parent.add(m);
  return m;
}
// Twinkling bulbs; call .twinkle(t, pulse) each frame.
export function bulbs(parent, points, colors, r = 0.045) {
  const m = instances(parent, G.sphere(r, 12, 8), new THREE.MeshBasicMaterial(), points.map((p, i) => ({ p, c: colors[i % colors.length] })), { cast: false, receive: false });
  m.twinkle = (t, pulse = 0) => {
    for (let i = 0; i < points.length; i++) m.setColorAt(i, C.set(colors[i % colors.length]).multiplyScalar(0.7 + 1.9 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.9), 2) + pulse * 1.2));
    m.instanceColor.needsUpdate = true;
  };
  m.twinkle(0);
  return m;
}
export function gift(parent, w, h, d, base, ribbon, x, y, z, ry = 0) {
  const g = group(parent, x, y, z); g.rotation.y = ry;
  const rm = gloss(ribbon);
  add(g, G.box(w, h, d, 0.03), mat(base, { roughness: 0.45 }), 0, h / 2, 0);
  add(g, G.box(w * 1.02, h * 1.015, d * 0.18, 0.01), rm, 0, h / 2, 0);
  add(g, G.box(w * 0.18, h * 1.015, d * 1.02, 0.01), rm, 0, h / 2, 0);
  for (const s of [-1, 1]) add(g, G.torus(w * 0.16, w * 0.05, TAU, 24), rm, s * w * 0.15, h + w * 0.1, 0, { r: [0, 0.3 * s, s * 0.5], s: [1, 0.7, 1] });
  return g;
}
export function miniTree(parent, x, y, z, s = 1, color = '#1d6b4f', snowy = true) {
  const g = group(parent, x, y, z); g.scale.setScalar(s);
  add(g, G.cyl(0.07, 0.09, 0.25, 10), mat('#5b3420'), 0, 0.12, 0);
  const m = mat(color, { roughness: 0.8 }), sm = snowMat();
  [[0.42, 0.5, 0.42], [0.33, 0.45, 0.72], [0.22, 0.42, 1.0]].forEach(([r, h, yy]) => {
    add(g, G.cone(r, h, 14), m, 0, yy, 0);
    if (snowy) add(g, G.cone(r * 0.62, h * 0.6, 14), sm, 0, yy + h * 0.215, 0);
  });
  return g;
}
export const disposeTree = (root) => root.traverse((o) => {
  o.geometry?.dispose();
  for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
  if (o.isInstancedMesh) o.dispose();
});
// A value that jumps to 1 on kick() and settles back to 0.
export const spring = (rate = 1.5) => ({ v: 0, kick() { this.v = 1; }, step(dt) { this.v = Math.max(0, this.v - dt * rate); return this.v; } });
