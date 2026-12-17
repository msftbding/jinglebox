import { THREE, G, TAU, add, group, mat, gloss, metal, cloth, glow, instances, bulbs, gift, extrude, starShape, spring, rng, RoundedBoxGeometry } from './kit.js';

export default function tree() {
  const g = new THREE.Group(), R = rng(7), poke = spring(0.45);
  const gold = metal('#f2b441');
  add(g, G.cyl(2.35, 2.45, 0.28, 72), cloth('#7c1023'), 0, 0.14, 0);
  add(g, G.torus(2.38, 0.06, TAU, 96), gold, 0, 0.27, 0, { r: [Math.PI / 2, 0, 0] });

  // Track
  const rail = metal('#c9d2dc');
  for (const r of [1.8, 2.04]) add(g, G.torus(r, 0.022, TAU, 96), rail, 0, 0.335, 0, { r: [Math.PI / 2, 0, 0] });
  instances(g, new RoundedBoxGeometry(0.42, 0.04, 0.09, 2, 0.01), mat('#6b3d22'), Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * TAU; return { p: [Math.cos(a) * 1.92, 0.3, Math.sin(a) * 1.92], r: [0, -a, 0] }; }));

  // Tree: thousands of drooping needle tufts laid over stacked skirts
  const t = group(g, 0, 0.28, 0);
  add(t, G.cyl(0.16, 0.22, 0.6, 14), mat('#5a331d'), 0, 0.3, 0);
  add(t, G.cone(0.95, 3.0, 24), mat('#0b3d2b'), 0, 1.95, 0);
  const H = 3.25, skirt = (h) => { const k = h * 6, f = k - Math.floor(k); return (1 - h) * 1.28 * (1.12 - 0.3 * f) + 0.05; };
  const up = new THREE.Vector3(0, 1, 0), greens = ['#0f5f3f', '#15774c', '#1c8a57', '#0c4e36', '#2a9c62'], tufts = [];
  for (let i = 0; i < 2600; i++) {
    const h = 1 - Math.sqrt(1 - R() * 0.995), a = R() * TAU, r = skirt(h) * (0.86 + R() * 0.14);
    const dir = new THREE.Vector3(Math.cos(a), -0.45 - R() * 0.35, Math.sin(a)).normalize();
    tufts.push({ p: [Math.cos(a) * r * 0.86, 0.5 + h * H, Math.sin(a) * r * 0.86], q: new THREE.Quaternion().setFromUnitVectors(up, dir), s: [1, 0.75 + R() * 0.6, 1], c: greens[(R() * 5) | 0] });
  }
  instances(t, new THREE.ConeGeometry(0.052, 0.34, 5), mat('#ffffff', { roughness: 0.75 }), tufts);

  const balls = [], cols = ['#e8b03a', '#d81f3a', '#ff8fa3', '#fff0d8', '#b3122b'];
  for (let i = 0; i < 64; i++) { const h = 0.02 + (i / 64) * 0.86, a = i * 2.399, r = skirt(h) + 0.02; balls.push({ p: [Math.cos(a) * r, 0.44 + h * H, Math.sin(a) * r], s: 0.8 + R() * 0.55 - h * 0.35, c: cols[i % 5] }); }
  const orn = instances(t, G.sphere(0.105, 24, 16), metal('#ffffff', { roughness: 0.16, metalness: 0.75 }), balls);
  const pts = Array.from({ length: 130 }, (_, i) => { const h = i / 130, a = h * TAU * 7, r = skirt(h * 0.95) + 0.05; return [Math.cos(a) * r, 0.5 + h * 0.95 * H, Math.sin(a) * r]; });
  const lights = bulbs(t, pts, ['#ffd27a', '#ffb347', '#fff0c9'], 0.032);

  const star = group(t, 0, 0.5 + H + 0.26, 0);
  add(star, extrude(starShape(0.34, 0.15), 0.08, 0.04), new THREE.MeshStandardMaterial({ color: '#ffcf4a', metalness: 0.5, roughness: 0.25, emissive: '#ffb52e', emissiveIntensity: 1.1 }), 0, 0, 0);
  const lamp = new THREE.PointLight('#ffc56b', 6, 5, 1.6); star.add(lamp);

  gift(g, 0.5, 0.42, 0.5, '#f7e3c4', '#d81f3a', 0.85, 0.28, 0.95, 0.5);
  gift(g, 0.42, 0.6, 0.42, '#0f6b4c', '#ffd36b', -0.95, 0.28, 0.85, -0.4);
  gift(g, 0.62, 0.3, 0.4, '#d81f3a', '#fff0d8', -0.15, 0.28, 1.35, 0.15);
  gift(g, 0.45, 0.45, 0.45, '#ff8fa3', '#7c1023', -0.4, 0.28, -1.25, 0.8);
  gift(g, 0.5, 0.35, 0.5, '#ffd36b', '#0f6b4c', 1.15, 0.28, -0.75, 0.3);

  // Train
  const black = gloss('#1c2b3a'), red = gloss('#d81f3a'), wheelG = new THREE.CylinderGeometry(0.085, 0.085, 0.05, 20);
  const car = () => { const c = group(g); for (const x of [-0.14, 0.14]) for (const z of [-0.12, 0.12]) add(c, wheelG, gold, x, 0.09, z, { r: [Math.PI / 2, 0, 0] }); return c; };
  const loco = car();
  add(loco, G.box(0.5, 0.08, 0.24, 0.02), black, 0, 0.16, 0);
  add(loco, G.cyl(0.11, 0.11, 0.32, 24), red, 0.08, 0.3, 0, { r: [0, 0, Math.PI / 2] });
  add(loco, G.box(0.18, 0.28, 0.24, 0.03), red, -0.15, 0.33, 0);
  add(loco, G.box(0.24, 0.04, 0.3, 0.015), gold, -0.15, 0.49, 0);
  add(loco, G.cyl(0.055, 0.035, 0.16, 16), black, 0.16, 0.46, 0);
  add(loco, G.sphere(0.045), glow('#ffe9a8', 3), 0.26, 0.3, 0);
  const cars = [loco];
  for (const [c, r] of [['#0f6b4c', '#ffd36b'], ['#2f6fd0', '#fff0d8'], ['#ffc94d', '#d81f3a']]) {
    const w = car(); add(w, G.box(0.42, 0.18, 0.26, 0.03), gloss(c), 0, 0.22, 0); gift(w, 0.2, 0.17, 0.18, r, c, 0, 0.28, 0); cars.push(w);
  }
  const puffs = Array.from({ length: 7 }, () => add(g, G.sphere(0.09, 14, 10), mat('#ffffff', { transparent: true, opacity: 0.7, roughness: 1 }), 0, 0, 0, { cast: false }));

  let a = 0.9;
  return {
    group: g, size: [5.2, 4.9], target: 2.15,
    poke: () => poke.kick(),
    update(t0, dt, s) {
      const k = poke.step(dt);
      a += dt * (0.42 + k * 2.6);
      cars.forEach((c, i) => { const q = a - i * 0.285; c.position.set(Math.cos(q) * 1.92, 0.33, -Math.sin(q) * 1.92); c.rotation.y = q + Math.PI / 2; });
      puffs.forEach((p, i) => { const f = (t0 * 0.7 + i / 7) % 1, q = a + 0.08 - f * 0.38; p.position.set(Math.cos(q) * 1.92, 0.9 + f * 0.75, -Math.sin(q) * 1.92); p.scale.setScalar(0.35 + f * 1.4); p.material.opacity = 0.65 * (1 - f); });
      lights.twinkle(t0 * (1 + k * 2), s.pulse * 0.5 + k);
      star.rotation.y = t0 * 0.7 + k * k * 9; star.scale.setScalar(1 + s.pulse * 0.1 + k * 0.35);
      lamp.intensity = 5 + s.pulse * 4 + k * 22;
      orn.rotation.y = Math.sin(t0 * 0.6) * 0.015 + k * k * 0.6 * Math.sin(k * 18);
      t.rotation.z = Math.sin(t0 * 26) * 0.02 * k;
    },
  };
}
