import { THREE, G, TAU, add, group, mat, gloss, metal, cloth, glow, snowMat, miniTree, gift, extrude, spring, rng, canvasTex } from './kit.js';
import { cottage, softDot } from './globe.js';

function reindeer(parent, x, z, lead) {
  const r = group(parent, x, 0, z), fur = mat('#8c5230', { roughness: 0.9 }), dark = mat('#4d2a18'), cream = mat('#f1dcc0');
  add(r, G.cap(0.15, 0.34), fur, 0, 0, 0, { r: [0, 0, Math.PI / 2] }); add(r, G.sphere(0.135), cream, 0.16, -0.045, 0);
  const neck = group(r, 0.25, 0.08, 0); neck.rotation.z = -0.5; add(neck, G.cap(0.075, 0.2), fur, 0, 0.12, 0);
  const head = group(r, 0.42, 0.36, 0);
  add(head, G.sphere(0.125), fur, 0, 0, 0, { s: [1.15, 1, 0.95] }); add(head, G.sphere(0.085), cream, 0.12, -0.035, 0);
  add(head, G.sphere(lead ? 0.055 : 0.035), lead ? glow('#ff2a2a', 3.2) : dark, 0.2, -0.01, 0);
  for (const q of [-1, 1]) {
    add(head, G.sphere(0.02, 12, 8), gloss('#1a0d08'), 0.075, 0.04, q * 0.088); add(head, G.sphere(0.05), fur, -0.06, 0.07, q * 0.13, { s: [0.6, 0.6, 1.3] });
    add(head, G.tube([[-0.02, 0.09, q * 0.05], [-0.05, 0.22, q * 0.12], [-0.02, 0.36, q * 0.17]], 0.017, 16), cream); add(head, G.tube([[-0.05, 0.22, q * 0.12], [0.06, 0.29, q * 0.16]], 0.014, 8), cream); add(head, G.tube([[-0.035, 0.3, q * 0.15], [-0.12, 0.36, q * 0.2]], 0.013, 8), cream);
  }
  add(r, G.sphere(0.05), cream, -0.33, 0.07, 0);
  add(r, G.torus(0.158, 0.02, TAU, 24), gloss('#d32f3a'), 0.12, 0, 0, { r: [0, Math.PI / 2, 0] }); add(r, G.sphere(0.032), metal('#f2b441'), 0.12, -0.165, 0);
  r.legs = [[0.2, 0.08], [0.2, -0.08], [-0.2, 0.08], [-0.2, -0.08]].map(([a, b]) => { const l = group(r, a, -0.08, b); add(l, G.cyl(0.035, 0.026, 0.3, 10), fur, 0, -0.14, 0); add(l, G.cyl(0.032, 0.036, 0.06, 10), dark, 0, -0.3, 0); return l; });
  return r;
}

export default function sleigh() {
  const g = new THREE.Group(), R = rng(5), loop = spring(0.42);
  // Snowy hill and village
  add(g, G.cyl(2.35, 2.45, 0.3, 64), gloss('#7a1f2b'), 0, 0.15, 0); add(g, G.sphere(2.32, 64, 24), snowMat({ color: '#c4dde6' }), 0, 0.28, 0, { s: [1, 0.2, 1] });
  const on = (x, z) => 0.28 + 0.464 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / 5.38)) - 0.05;
  [[-1.2, 0.65, 0.5, 0.85, '#d9584a', '#4c2230'], [-0.25, 0.95, 0.1, 0.78, '#f0c46c', '#6d2a2d'], [0.8, 0.85, -0.35, 0.9, '#5aa38f', '#1e3d47'], [1.5, 0.05, -0.8, 0.75, '#f2e3cc', '#8e2e33'], [-1.55, -0.35, 0.9, 0.72, '#6f8fd0', '#27335c'], [0.15, -0.35, 0.2, 1.15, '#c74a3c', '#35202b']]
    .forEach(([x, z, r, s, w, f]) => cottage(g, x, on(x, z), z, r, s, w, f));
  for (const [x, z, s] of [[-0.75, 0.15, 0.9], [0.95, -0.1, 0.8], [-1.0, -1.1, 1.1], [0.95, -1.05, 1.2], [-0.2, -1.5, 1], [1.85, 0.75, 0.5], [-1.95, 0.4, 0.55], [0.3, 1.65, 0.5], [-0.75, 1.6, 0.45]]) miniTree(g, x, on(x, z), z, s, '#14594d');

  // Moon
  const moonTex = canvasTex(512, 256, (c) => { c.fillStyle = '#fff3cf'; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(222,190,130,${0.16 + R() * 0.22})`; c.beginPath(); c.arc(R() * 512, 30 + R() * 196, 5 + R() * 24, 0, TAU); c.fill(); } });
  add(g, G.sphere(1.45, 64, 40), new THREE.MeshBasicMaterial({ map: moonTex, color: new THREE.Color(1.0, 0.97, 0.88) }), 0.5, 3.3, -4.6, { s: 1.18 });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (c) => { const q = c.createRadialGradient(128, 128, 0, 128, 128, 128); for (let i = 0; i <= 10; i++) q.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 2})`); c.fillStyle = q; c.fillRect(0, 0, 256, 256); }), color: '#ffe6a6', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.set(0.5, 3.3, -5); halo.scale.setScalar(9); g.add(halo);

  const cloudM = mat('#b9d6d8', { roughness: 1 });
  const clouds = [[-1.75, 3.35, -1.1, 0.9], [1.95, 2.35, -1.2, 0.75], [-1.5, 1.95, -1.7, 0.6]].map(([x, y, z, s]) => { const c = group(g, x, y, z); c.scale.setScalar(s); for (const [a, b, r] of [[0, 0, 0.36], [0.38, -0.05, 0.27], [-0.38, -0.06, 0.25], [0.66, -0.12, 0.16], [-0.62, -0.13, 0.15], [0.12, 0.14, 0.26]]) add(c, G.sphere(r, 24, 16), cloudM, a, b, 0, { s: [1, 0.8, 0.75], cast: false }); return c; });

  // Flying team: everything faces +x and orbits the village
  const orbit = group(g, 0, 2.35, 0), team = group(orbit); team.scale.setScalar(0.92);
  const gold = metal('#f2b441'), red = gloss('#cf1f34');
  const sl = group(team, -0.95, 0, 0);
  const side = new THREE.Shape(); side.moveTo(-0.5, 0.5); side.bezierCurveTo(-0.62, 0.1, -0.45, -0.12, -0.1, -0.12); side.lineTo(0.28, -0.12); side.bezierCurveTo(0.55, -0.1, 0.5, 0.2, 0.66, 0.34); side.bezierCurveTo(0.45, 0.34, 0.36, 0.14, 0.16, 0.12); side.bezierCurveTo(-0.14, 0.1, -0.16, 0.42, -0.5, 0.5);
  add(sl, extrude(side, 0.46, 0.03), red);
  for (const q of [-1, 1]) { add(sl, G.tube([[-0.6, -0.26, q * 0.22], [0, -0.27, q * 0.22], [0.5, -0.25, q * 0.22], [0.72, -0.08, q * 0.22], [0.62, 0.02, q * 0.22]], 0.024, 40), gold); for (const x of [-0.25, 0.25]) add(sl, G.cyl(0.016, 0.016, 0.17, 8), gold, x, -0.19, q * 0.22); }
  // Santa
  const sa = group(sl, 0.06, 0.16, 0), suit = cloth('#e02338'), white = cloth('#fffaf2'), skin = mat('#f3bd98');
  add(sa, G.sphere(0.2), suit, 0, 0.13, 0, { s: [1, 1.1, 1] }); add(sa, G.torus(0.185, 0.03, TAU, 24), mat('#2a1a1a'), 0, 0.09, 0, { r: [Math.PI / 2, 0, 0] });
  const hd = group(sa, 0.03, 0.42, 0); add(hd, G.sphere(0.125), skin); add(hd, G.sphere(0.125), white, 0.045, -0.07, 0, { s: [0.9, 1, 1.05] }); add(hd, G.sphere(0.028), mat('#e88f78'), 0.13, 0.005, 0);
  for (const q of [-1, 1]) add(hd, G.sphere(0.016), gloss('#1a0d08'), 0.112, 0.04, q * 0.045);
  add(hd, G.torus(0.112, 0.034, TAU, 24), white, -0.01, 0.075, 0, { r: [Math.PI / 2, 0, 0] }); add(hd, G.cone(0.115, 0.24, 20), suit, -0.045, 0.19, 0, { r: [0, 0, 0.4] }); add(hd, G.sphere(0.045), white, -0.11, 0.3, 0);
  const arm = group(sa, 0.02, 0.24, 0.17); add(arm, G.cap(0.055, 0.16), suit, 0, 0.1, 0); add(arm, G.sphere(0.06), white, 0, 0.22, 0); add(arm, G.sphere(0.055), mat('#1f6b4c'), 0, 0.28, 0);
  add(sl, G.sphere(0.27), cloth('#7a4a24'), -0.27, 0.33, 0, { s: [0.95, 1.1, 0.85] }); gift(sl, 0.17, 0.17, 0.17, '#2f8f6b', '#ffe08a', -0.3, 0.56, 0.08, 0.4); gift(sl, 0.14, 0.2, 0.14, '#ffe08a', '#d32f3a', -0.2, 0.55, -0.1, 0.9);
  const deer = [reindeer(team, 0.25, 0.18), reindeer(team, 0.25, -0.18), reindeer(team, 1.1, 0, true)];
  for (const q of [-1, 1]) add(team, G.tube([[-0.35, 0.2, q * 0.12], [0.35, 0.08, q * 0.26], [1.15, 0.08, q * 0.13]], 0.01, 30), mat('#5a2418'));

  // Sparkle trail
  const N = 130, P = new Float32Array(N * 3).fill(-99), life = new Float32Array(N); let head = 0;
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const trail = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.085, map: softDot(), color: new THREE.Color('#ffd977').multiplyScalar(2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); trail.frustumCulled = false; g.add(trail);
  const drops = [];
  let a = 2.2, acc = 0; const v = new THREE.Vector3();
  return {
    group: g, size: [5.6, 5.0], target: 2.2,
    poke() { if (loop.v < 0.1) loop.kick(); for (let i = 0; i < 5; i++) { const q = gift(g, 0.2, 0.2, 0.2, ['#d32f3a', '#2f8f6b', '#ffe08a', '#5aa3d8', '#ff9fb4'][i], '#fff6e6', 0, -9, 0); drops.push({ q, wait: 0.35 + i * 0.22, vy: 0, life: 7 }); } },
    update(t, dt, s) {
      const k = loop.step(dt), p = 1 - k;
      a -= dt * 0.42; const r = 1.95;
      orbit.rotation.y = -a; team.position.set(0, Math.sin(t * 1.4) * 0.12 + 0.28, r); team.rotation.set(Math.sin(t * 0.9) * 0.05, 0, Math.sin(t * 1.4 + 1) * 0.09 + (k > 0 ? (p * p * (3 - 2 * p)) * TAU : 0));
      if (k > 0) { team.position.y += Math.sin(p * Math.PI) * 0.9; }
      deer.forEach((d, i) => { d.position.y = Math.sin(t * 5 + i * 1.4) * 0.05; d.legs.forEach((l, j) => { l.rotation.z = Math.sin(t * 9 + i + (j > 1 ? 2.4 : 0)) * 0.65; }); });
      arm.rotation.x = 0.3 + Math.sin(t * 6) * 0.3; hd.rotation.z = -s.voice * 0.35; sa.position.y = 0.16 + s.voice * 0.05;
      clouds.forEach((c, i) => { c.position.x += Math.sin(t * 0.3 + i * 2) * dt * 0.05; });
      acc += dt;
      while (acc > 0.022) { acc -= 0.022; sl.getWorldPosition(v); g.worldToLocal(v); P[head * 3] = v.x + (R() - 0.5) * 0.3; P[head * 3 + 1] = v.y - 0.15 + (R() - 0.5) * 0.25; P[head * 3 + 2] = v.z + (R() - 0.5) * 0.3; life[head] = 1; head = (head + 1) % N; }
      for (let i = 0; i < N; i++) { P[i * 3 + 1] -= dt * 0.22; life[i] -= dt * 0.35; if (life[i] <= 0) P[i * 3 + 1] = -99; }
      pg.attributes.position.needsUpdate = true;
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]; d.wait -= dt; if (d.wait > 0) continue;
        if (d.q.position.y < -5) { sl.getWorldPosition(v); g.worldToLocal(v); d.q.position.copy(v); d.r = R() * 3; }
        const floor = on(d.q.position.x * 0.9, d.q.position.z * 0.9) + 0.02;
        d.vy -= dt * 2.6; d.q.position.y += d.vy * dt; d.q.rotation.y += dt * d.r;
        if (d.q.position.y < floor) { d.q.position.y = floor; d.vy = Math.abs(d.vy) > 0.5 ? -d.vy * 0.35 : 0; d.r *= 0.5; }
        if ((d.life -= dt) < 0.4) d.q.scale.setScalar(Math.max(0.001, d.life / 0.4));
        if (d.life <= 0) { g.remove(d.q); d.q.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); drops.splice(i, 1); }
      }
    },
  };
}
