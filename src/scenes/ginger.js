import { THREE, G, TAU, add, group, mat, gloss, glow, instances, bulbs, stripeTex, canvasTex, extrude, spring, rng } from './kit.js';

export default function ginger() {
  const g = new THREE.Group(), R = rng(11), hop = spring(0.6);
  const cookie = mat('#b5652b', { roughness: 0.85 }), icing = gloss('#f1e8ea', { roughness: 0.4, clearcoat: 0.5 }), pink = gloss('#ff6f96');
  const sweets = ['#e8213f', '#ffd23f', '#27b07a', '#ff7fb0', '#4aa8ff', '#ff8a3c'];

  // Cake base with dripping icing
  add(g, G.cyl(2.3, 2.3, 0.5, 72), pink, 0, 0.25, 0);
  add(g, G.cyl(2.36, 2.36, 0.16, 72), icing, 0, 0.52, 0);
  const drips = Array.from({ length: 46 }, (_, i) => { const a = (i / 46) * TAU, l = 0.6 + R() * 1.3; return { p: [Math.cos(a) * 2.31, 0.5 - l * 0.09, Math.sin(a) * 2.31], s: [1, l, 1] }; });
  instances(g, G.sphere(0.155, 18, 14), icing, drips);
  instances(g, G.sphere(0.1, 18, 12), gloss('#ffffff'), Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TAU; return { p: [Math.cos(a) * 2.16, 0.64, Math.sin(a) * 2.16], s: [1, 0.85, 1], c: sweets[i % 6] }; }));

  // House
  const h = group(g, 0, 0.6, -0.35);
  const sh = new THREE.Shape(); sh.moveTo(-0.95, 0); sh.lineTo(0.95, 0); sh.lineTo(0.95, 1.1); sh.lineTo(0, 2.15); sh.lineTo(-0.95, 1.1); sh.closePath();
  add(h, extrude(sh, 1.6, 0.04), cookie);
  const ang = Math.atan2(1.05, 0.95);
  for (const q of [-1, 1]) {
    const slab = group(h, q * 0.6, 1.62, 0); slab.rotation.z = -q * ang;
    add(slab, G.box(1.72, 0.12, 2.0, 0.05), icing);
    const gums = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) gums.push({ p: [-0.66 + i * 0.33, 0.1, -0.78 + j * 0.31 + (i % 2) * 0.0], s: [1, 0.8, 1], c: sweets[(i + j * 2 + (q > 0 ? 3 : 0)) % 6] });
    instances(slab, G.sphere(0.092, 18, 12), gloss('#ffffff', { roughness: 0.2 }), gums);
    instances(slab, G.sphere(0.1, 16, 12), icing, Array.from({ length: 11 }, (_, i) => ({ p: [q * 0.86, -0.06 - (i % 2) * 0.04, -0.95 + i * 0.19], s: [0.8, 1.1 + (i % 3) * 0.3, 1] })));
  }
  instances(h, G.sphere(0.115, 18, 12), gloss('#e8213f'), Array.from({ length: 9 }, (_, i) => ({ p: [0, 2.28, -0.9 + i * 0.225], c: i % 2 ? '#ffffff' : '#e8213f' })));
  // Icing piping along the gable
  for (const q of [-1, 1]) instances(h, G.sphere(0.07, 14, 10), icing, Array.from({ length: 12 }, (_, i) => ({ p: [q * (0.98 - i * 0.083), 1.02 + i * 0.092, 0.87] })));
  // Door, round window, side windows
  const door = new THREE.Shape(); door.moveTo(-0.24, 0); door.lineTo(0.24, 0); door.lineTo(0.24, 0.5); door.absarc(0, 0.5, 0.24, 0, Math.PI); door.closePath();
  add(h, extrude(door, 0.06, 0.04), icing, 0, 0, 0.86); add(h, extrude(door, 0.06, 0.005), gloss('#27b07a'), 0, 0, 0.9, { s: [0.88, 0.94, 1.4] });
  add(h, G.sphere(0.035), gloss('#ffd23f'), 0.13, 0.36, 0.98);
  const win = glow('#ffd56e', 1.25);
  const pane = (p, x, y, z, ry = 0) => { const w = group(p, x, y, z); w.rotation.y = ry; add(w, G.box(0.4, 0.4, 0.05, 0.05), icing); add(w, G.box(0.3, 0.3, 0.07, 0.03), win); add(w, G.box(0.31, 0.035, 0.09, 0.01), icing); add(w, G.box(0.035, 0.31, 0.09, 0.01), icing); };
  pane(h, -0.6, 0.62, 0.86); pane(h, 0.6, 0.62, 0.86); pane(h, 1.0, 0.6, -0.1, Math.PI / 2); pane(h, -1.0, 0.6, -0.1, -Math.PI / 2);
  const heart = new THREE.Shape(); heart.moveTo(0, -0.16); heart.bezierCurveTo(-0.3, 0.06, -0.16, 0.26, 0, 0.12); heart.bezierCurveTo(0.16, 0.26, 0.3, 0.06, 0, -0.16);
  add(h, extrude(heart, 0.05, 0.03), gloss('#e8213f'), 0, 1.4, 0.88, { s: 1.15 });
  const ch = group(h, 0.55, 2.0, -0.4); add(ch, G.box(0.34, 0.8, 0.34, 0.04), mat('#8f4a1f'), 0, 0, 0); add(ch, G.box(0.44, 0.14, 0.44, 0.06), icing, 0, 0.42, 0);

  // Candy canes
  const cane = (x, z, s, ry) => {
    const c = group(g, x, 0.58, z); c.scale.setScalar(s); c.rotation.y = ry;
    const pts = [[0, 0, 0], [0, 0.4, 0], [0, 0.85, 0], [0, 1.2, 0], [0.05, 1.38, 0], [0.2, 1.48, 0], [0.36, 1.4, 0], [0.42, 1.2, 0]];
    add(c, G.tube(pts, 0.085, 80), gloss('#ffffff', { map: stripeTex('#ffffff', '#e0213f', 9, 1) }));
    return c;
  };
  cane(-1.35, 0.75, 1.05, 0.25); cane(1.35, 0.75, 1.05, Math.PI - 0.25);

  // Lollipop trees
  const swirl = (a, b) => canvasTex(256, 256, (c) => { c.fillStyle = a; c.fillRect(0, 0, 256, 256); c.fillStyle = b; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(128, 128); for (let r = 0; r < 190; r += 4) { const q = (i / 6) * TAU + r * 0.016; c.lineTo(128 + Math.cos(q) * r, 128 + Math.sin(q) * r); } for (let r = 190; r >= 0; r -= 4) { const q = (i / 6 + 1 / 12) * TAU + r * 0.016; c.lineTo(128 + Math.cos(q) * r, 128 + Math.sin(q) * r); } c.fill(); } });
  const pops = [[-1.75, -0.35, 1.75, '#ff6f96', '#fff'], [1.78, -0.3, 1.45, '#27b07a', '#fff'], [-1.2, -1.45, 1.3, '#ffd23f', '#fff'], [1.2, -1.45, 1.6, '#4aa8ff', '#fff']].map(([x, z, H, a, b]) => {
    const p = group(g, x, 0.58, z); add(p, G.cyl(0.035, 0.035, H, 12), icing, 0, H / 2, 0);
    const disc = group(p, 0, H + 0.2, 0), m = gloss('#ffffff', { map: swirl(a, b) });
    add(disc, new THREE.CylinderGeometry(0.36, 0.36, 0.14, 40), [gloss(a), m, m], 0, 0, 0, { r: [Math.PI / 2, 0, 0], cast: true, receive: true });
    return disc;
  });

  // Peppermint path
  for (let i = 0; i < 3; i++) { const m = gloss('#fff', { map: swirl('#ffffff', '#e0213f') }); add(g, new THREE.CylinderGeometry(0.22, 0.22, 0.08, 32), [icing, m, m], Math.sin(i * 1.3) * 0.12, 0.63, 0.85 + i * 0.47, { cast: true, receive: true }); }

  // Gingerbread pals
  const pal = (x, z, s, bow) => {
    const p = group(g, x, 0.62, z), b = group(p); p.scale.setScalar(s);
    const flat = [1, 1, 0.42], o = mat('#c67534', { roughness: 0.82 });
    add(b, G.sphere(0.27), o, 0, 0.98, 0, { s: flat }); add(b, G.cap(0.2, 0.26), o, 0, 0.5, 0, { s: flat });
    const limb = (x0, y0, rz) => { const l = group(b, x0, y0, 0); l.rotation.z = rz; add(l, G.cap(0.1, 0.24), o, 0, -0.17, 0, { s: [1, 1, 0.8] }); add(l, G.torus(0.085, 0.022, TAU, 20), icing, 0, -0.27, 0, { r: [Math.PI / 2, 0, 0] }); return l; };
    const al = limb(-0.17, 0.64, -1.0), ar = limb(0.17, 0.64, 1.0); limb(-0.1, 0.33, -0.18); limb(0.1, 0.33, 0.18);
    const eye = gloss('#3a1a10'); add(b, G.sphere(0.035), eye, -0.09, 1.03, 0.105); add(b, G.sphere(0.035), eye, 0.09, 1.03, 0.105);
    const mouth = add(b, G.torus(0.09, 0.018, Math.PI, 20), icing, 0, 0.94, 0.112, { r: [0, 0, Math.PI] });
    for (const [q, c] of [[0.66, '#e8213f'], [0.5, '#27b07a']]) add(b, G.sphere(0.04), gloss(c), 0, q, 0.09);
    for (const q of [-1, 1]) add(b, G.cone(0.075, 0.14, 16), gloss(bow), q * 0.08, 0.755, 0.1, { r: [0, 0, q * Math.PI / 2] });
    return { p, b, al, ar, mouth };
  };
  const pals = [pal(-0.78, 1.35, 1, '#e8213f'), pal(0.82, 1.4, 0.82, '#4aa8ff')];
  const lights = bulbs(h, Array.from({ length: 17 }, (_, i) => { const q = i / 16, x = -0.95 + q * 1.9; return [x, 1.03 - Math.abs(Math.sin(q * Math.PI * 4)) * 0.1, 0.92]; }), sweets, 0.04);

  return {
    group: g, size: [5.2, 4.2], target: 1.65,
    poke: () => hop.kick(),
    update(t, dt, s) {
      const k = hop.step(dt);
      lights.twinkle(t, s.pulse * 0.3);
      pops.forEach((p, i) => { p.rotation.y = Math.sin(t * 0.8 + i) * 0.5 + k * k * 10; });
      pals.forEach((q, i) => {
        const w = t * 3.1 + i * 1.7;
        q.b.rotation.z = Math.sin(w) * 0.09; q.b.position.y = Math.abs(Math.sin(w)) * 0.05 + s.pulse * 0.07 + Math.abs(Math.sin(k * 12)) * k * 0.7;
        q.b.rotation.y = k * k * TAU * 2; q.al.rotation.z = -1.0 - Math.sin(w) * 0.35 - k; q.ar.rotation.z = 1.5 + Math.sin(t * 6 + i) * 0.45 + k;
        q.mouth.scale.y = 0.7 + s.voice * 1.6;
      });
    },
  };
}
