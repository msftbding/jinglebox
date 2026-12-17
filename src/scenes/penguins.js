import { THREE, G, TAU, add, group, mat, gloss, cloth, glow, snowMat, bulbs, spring, canvasTex, rng } from './kit.js';

function penguin(parent, x, z, s, o) {
  const p = group(parent, x, 0.5, z); p.scale.setScalar(s); p.rotation.y = -x * 0.22;
  const b = group(p), black = gloss('#16263d', { roughness: 0.5, clearcoat: 0.35 }), white = mat('#f0ece4', { roughness: 0.8 }), orange = gloss('#ff8a1f');
  const body = [[0, 0], [0.3, 0.02], [0.45, 0.2], [0.5, 0.48], [0.45, 0.8], [0.37, 1.05], [0.345, 1.25], [0.29, 1.45], [0.16, 1.58], [0, 1.62]].map((q) => new THREE.Vector2(...q));
  const lathe = new THREE.LatheGeometry(new THREE.SplineCurve(body).getPoints(40).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), 48);
  add(b, lathe, black);
  add(b, G.sphere(0.42, 36, 24), white, 0, 0.52, 0.13, { s: [0.93, 1.12, 0.96] });
  for (const q of [-1, 1]) {
    add(b, G.sphere(0.058, 18, 14), gloss('#0b1420'), q * 0.125, 1.285, 0.345, { cast: false }); add(b, G.sphere(0.019, 10, 8), glow('#ffffff', 1), q * 0.125 + 0.02, 1.312, 0.392);
    add(b, G.sphere(0.055), mat('#ff9fa0'), q * 0.2, 1.19, 0.33, { s: [1, 0.7, 0.4] });
    add(p, G.sphere(0.17, 24, 14), orange, q * 0.19, 0.04, 0.2, { s: [0.85, 0.3, 1.25] });
  }
  add(b, G.sphere(0.175, 40, 28), white, 0, 1.25, 0.2, { s: [1.72, 1.02, 1.02], cast: false });
  const top = add(b, G.cone(0.09, 0.22, 20), orange, 0, 1.19, 0.42, { r: [Math.PI / 2, 0, 0], s: [1.15, 1, 0.55] }), jaw = group(b, 0, 1.16, 0.33); add(jaw, G.cone(0.075, 0.17, 20), gloss('#e06a10'), 0, -0.01, 0.07, { r: [Math.PI / 2, 0, 0], s: [1.1, 1, 0.45] });
  const wing = (q) => { const w = group(b, q * 0.4, 0.98, 0); add(w, G.sphere(0.3, 24, 18), black, q * 0.04, -0.27, 0, { s: [0.28, 1.1, 0.62] }); return w; };
  const wl = wing(-1), wr = wing(1), sc = cloth(o.scarf);
  add(b, G.torus(0.36, 0.085, TAU, 40), sc, 0, 1.02, 0, { r: [Math.PI / 2, 0, 0], s: [1, 1, 1.05] }); const t = group(b, 0.2, 1.0, 0.36); add(t, G.box(0.17, 0.42, 0.07, 0.035), sc, 0, -0.2, 0.05, { r: [-0.12, 0, 0.1] }); add(t, G.box(0.18, 0.07, 0.08, 0.03), cloth(o.trim), 0.03, -0.34, 0.07, { r: [-0.12, 0, 0.1] });
  const hat = group(b, 0, 1.5, -0.04); hat.rotation.x = -0.12;
  if (o.hat === 'santa') { add(hat, G.torus(0.235, 0.065, TAU, 32), cloth('#fffaf2'), 0, 0.02, 0, { r: [Math.PI / 2, 0, 0] }); add(hat, G.cone(0.235, 0.5, 28), cloth('#e02338'), 0.05, 0.26, 0, { r: [0, 0, -0.22] }); add(hat, G.sphere(0.085), cloth('#fffaf2'), 0.115, 0.53, 0); }
  if (o.hat === 'bobble') { add(hat, new THREE.SphereGeometry(0.28, 32, 16, 0, TAU, 0, Math.PI / 2), cloth(o.scarf), 0, 0, 0); add(hat, G.torus(0.275, 0.055, TAU, 32), cloth(o.trim), 0, 0.01, 0, { r: [Math.PI / 2, 0, 0] }); add(hat, G.sphere(0.1), cloth(o.trim), 0, 0.32, 0); }
  if (o.hat === 'top') { add(hat, G.cyl(0.36, 0.36, 0.04, 36), mat('#21324a'), 0, 0.06, 0); add(hat, G.cyl(0.22, 0.2, 0.36, 36), mat('#21324a'), 0, 0.24, 0); add(hat, G.cyl(0.213, 0.21, 0.08, 36), gloss(o.scarf), 0, 0.12, 0); }
  if (o.hat === 'muffs') { add(hat, G.torus(0.33, 0.03, Math.PI, 32), gloss(o.trim), 0, -0.18, 0); for (const q of [-1, 1]) add(hat, G.sphere(0.115), cloth(o.scarf), q * 0.33, -0.19, 0, { s: [0.7, 1, 1] }); }
  return { p, b, wl, wr, jaw, top, t, base: s };
}

export default function penguins() {
  const g = new THREE.Group(), R = rng(9), hop = spring(0.55);
  const ice = mat('#9fd9e6', { flatShading: true, roughness: 0.3 }), sm = snowMat();
  // Chunky low-poly floe
  const fg = G.cyl(2.35, 1.95, 0.42, 13).toNonIndexed(), fp = fg.attributes.position; const key = new Map();
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), z = fp.getZ(i), q = Math.hypot(x, z); if (q < 0.1) continue; const a = Math.round(Math.atan2(z, x) * 100); if (!key.has(a)) key.set(a, 0.92 + R() * 0.13); const k = key.get(a); fp.setX(i, x * k); fp.setZ(i, z * k); } fg.computeVertexNormals();
  add(g, fg, ice, 0, 0.24, 0); add(g, G.cyl(2.12, 2.2, 0.12, 48), sm, 0, 0.47, 0, { s: [0.97, 1, 0.95] });
  for (const [x, z, s, r] of [[-2.15, -1.15, 0.9, 0.4], [2.2, -1.3, 1.15, 1.2], [-1.2, -2.05, 1.3, 2]]) { const c = add(g, new THREE.ConeGeometry(0.62, 1.5, 6), ice, x, 0.75 * s, z, { r: [0.06, r, 0.08], s }); c.receiveShadow = true; }

  // Igloo
  const blocks = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#f6fcff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a9d6e4'; c.lineWidth = 7; for (let r = 0; r < 6; r++) { const y = h * (r + 1) / 6; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let k = 0; k < 16; k++) { const x = (k + (r % 2) / 2) * w / 16; c.beginPath(); c.moveTo(x, y - h / 6); c.lineTo(x, y); c.stroke(); } } });
  const ig = group(g, 0.1, 0.5, -0.95); add(ig, new THREE.SphereGeometry(1.15, 48, 24, 0, TAU, 0, Math.PI / 2), mat('#ffffff', { map: blocks, roughness: 0.6 }), 0, 0, 0, { s: [1, 1.05, 0.9] });
  const ring = Array.from({ length: 26 }, (_, i) => { const a = (i / 25) * Math.PI; return [Math.cos(a) * 1.06, 0.15 + Math.sin(a) * 1.0, 0.42 + Math.sin(a) * 0.0]; });
  const lights = bulbs(ig, ring, ['#ff3b30', '#ffb800', '#12a36a', '#2b8cff'], 0.055);
  // Candy-striped pole with a sign
  const pole = group(g, 1.68, 0.5, 0.1); add(pole, G.cyl(0.05, 0.05, 1.7, 16), gloss('#ffffff', { map: canvasTex(64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#e02338'; c.fillRect(0, 0, 64, 30); }, { repeat: [1, 7] }) }), 0, 0.85, 0); add(pole, G.sphere(0.1), gloss('#f2541b'), 0, 1.75, 0);
  const sign = canvasTex(512, 160, (c) => { c.fillStyle = '#0c5c8a'; c.fillRect(0, 0, 512, 160); c.fillStyle = '#fff'; c.font = '84px Shrikhand, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('South Pole', 256, 84); });
  add(pole, G.box(0.98, 0.3, 0.06, 0.02), mat('#0c5c8a'), 0.06, 1.36, 0.06, { r: [0, -0.25, 0.04] }); const sp = add(pole, new THREE.PlaneGeometry(0.92, 0.28), mat('#fff', { map: sign }), 0.06, 1.36, 0.095, { cast: false }); sp.rotation.set(0, -0.25, 0.04); sp.position.x -= 0.009;

  const flock = [
    penguin(g, 0, 0.55, 1.12, { hat: 'santa', scarf: '#f2541b', trim: '#fff2df' }),
    penguin(g, -0.98, 0.72, 0.86, { hat: 'bobble', scarf: '#12a36a', trim: '#ffd23f' }),
    penguin(g, 0.98, 0.78, 0.8, { hat: 'muffs', scarf: '#e0387a', trim: '#0c5c8a' }),
    penguin(g, -0.42, 1.5, 0.5, { hat: 'top', scarf: '#ffb800', trim: '#e02338' }),
    penguin(g, 0.48, 1.52, 0.46, { hat: 'bobble', scarf: '#2b8cff', trim: '#ffffff' }),
  ];
  // Floating music notes
  const noteM = gloss('#f2541b'), notes = Array.from({ length: 6 }, (_, i) => { const n = group(g); add(n, G.sphere(0.075, 18, 12), noteM, 0, 0, 0, { s: [1.2, 0.85, 0.7], r: [0, 0, 0.4] }); add(n, G.cyl(0.014, 0.014, 0.32, 8), noteM, 0.075, 0.17, 0); add(n, G.box(0.14, 0.05, 0.025, 0.012), noteM, 0.135, 0.29, 0, { r: [0, 0, -0.5] }); n.userData = { x: (i - 2.5) * 0.5, o: i / 6 }; return n; });

  return {
    group: g, size: [5.0, 4.0], target: 1.5,
    poke: () => hop.kick(),
    update(t, dt, s) {
      const k = hop.step(dt); lights.twinkle(t, s.pulse * 0.3);
      flock.forEach((f, i) => {
        const w = (s.playing ? s.beat * Math.PI * 0.5 : t * 1.8) + (i % 2) * Math.PI, sing = s.voice > 0.02 ? s.voice * (i === 0 ? 1.3 : 0.5) : s.playing ? s.pulse * 0.55 : 0, d = Math.max(0, k - i * 0.06);
        f.b.rotation.z = Math.sin(w) * 0.085; f.p.position.y = 0.52 + Math.abs(Math.sin(d * 13)) * d * 0.75; f.b.rotation.y = d * d * TAU;
        f.b.scale.set(1, 1 + Math.sin(t * 2.2 + i) * 0.008 - s.pulse * 0.025, 1);
        f.jaw.rotation.x = 0.08 + sing * 0.85; f.top.rotation.x = Math.PI / 2 - sing * 0.22;
        f.wl.rotation.z = -0.16 - Math.abs(Math.sin(w)) * 0.2 - d * 1.7; f.wr.rotation.z = 0.16 + Math.abs(Math.sin(w)) * 0.2 + d * 1.7; f.t.rotation.z = Math.sin(w + 1) * 0.1;
      });
      notes.forEach((n) => { const f = (t * 0.16 + n.userData.o) % 1, v = s.playing ? 1 : 0; n.position.set(n.userData.x + Math.sin(t * 1.3 + n.userData.o * 9) * 0.18, 2.1 + f * 1.7, 0.6); n.rotation.z = Math.sin(t * 2 + n.userData.o * 5) * 0.25; n.scale.setScalar(Math.max(0.001, Math.sin(f * Math.PI) * v)); });
    },
  };
}
