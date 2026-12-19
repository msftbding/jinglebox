import { THREE, G, TAU, add, group, mat, metal, gloss, cloth, snowMat, stripeTex, miniTree, instances, bulbs, canvasTex, rng, lerp, ease, starShape, extrude, gift } from './kit.js';

// Six quick mock-ups of ways to show a set of twelve paintings. Open one with ?look=advent, salon, room, tree,
// stamps or studio. A tap moves on to the next painting in every one of them.
const ASPECT = [1.389, 1.565, 0.664, 1.499, 0.689, 1.506, 1.508, 1.522, 1.466, 1.31, 0.712, 3.067], N = ASPECT.length;
const GOLD = '#d8a83a', RED = '#a31c2a', FIR = '#1d6b4f', FESTIVE = ['#f7cbd8', '#ece66f', '#ee4a3d', '#2a93d6', '#ecead2'];
const loader = new THREE.TextureLoader();
const art = (i, small, then) => { const n = String(i + 1).padStart(2, '0'), t = loader.load(`/scenes/art/${small ? `small/${n}.webp` : `${n}.jpg`}`, then); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// The same picture, cropped from its centre to fill a shape of another proportion
const cover = (i, want) => { const t = art(i), a = ASPECT[i]; if (a > want) { t.repeat.x = want / a; t.offset.x = (1 - t.repeat.x) / 2; } else { t.repeat.y = a / want; t.offset.y = (1 - t.repeat.y) / 2; } return t; };
const shown = (map, o = {}) => mat('#ffffff', { map, roughness: 0.9, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.25, ...o });
// The largest size of picture i that fits a box
const fit = (i, w, h) => (ASPECT[i] > w / h ? [w, w / ASPECT[i]] : [h * ASPECT[i], h]);
// A picture in a plain gilt frame, hung with its centre at the group's origin
function framed(parent, i, w, h, x, y, z, bw = 0.07) {
  const f = group(parent, x, y, z), gilt = metal(GOLD, { roughness: 0.35 });
  add(f, G.box(w + bw * 2, h + bw * 2, 0.06, 0.015), gilt, 0, 0, 0); add(f, new THREE.PlaneGeometry(w, h), shown(art(i)), 0, 0, 0.035, { cast: false });
  return f;
}
const floor = (g, w, d, color = '#8a5a34', z = 0.4) => add(g, G.box(w, 0.3, d, 0.03), mat(color, { roughness: 0.6 }), 0, 0.15, z);
const label = (text, size = 150, ink = '#fff6df', font = 'Shrikhand, Georgia, serif') => canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = ink; c.font = `${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + size * 0.06); });

/* ---------- 1. Advent wall: twelve numbered doors, one painting behind each ---------- */
function advent(g, R) {
  floor(g, 6.6, 3, '#e9eef5'); const W = 6.0, H = 4.9, cw = 1.3, ch = 1.25, gx = 0.14, gy = 0.2, wall = group(g, 0, 0.3, -0.9), doors = [];
  add(wall, G.box(W, H, 0.3, 0.03), cloth(RED), 0, H / 2, 0);
  add(wall, G.box(W + 0.3, 0.26, 0.5, 0.1), mat('#ffffff', { roughness: 1 }), 0, H + 0.08, 0.05); // snow on the roof
  const lights = bulbs(wall, Array.from({ length: 25 }, (_, i) => [lerp(-W / 2 + 0.1, W / 2 - 0.1, i / 24), H - 0.16 - Math.abs(Math.sin((i / 24) * Math.PI * 4)) * 0.12, 0.17]), FESTIVE, 0.05);
  for (let i = 0; i < N; i++) {
    const col = i % 4, row = (i / 4) | 0, x = (col - 1.5) * (cw + gx), y = H - 0.75 - row * (ch + gy) - ch / 2, [pw, ph] = fit(i, cw - 0.1, ch - 0.1);
    add(wall, G.box(cw, ch, 0.04, 0.01), mat('#123d33'), x, y, 0.14); add(wall, new THREE.PlaneGeometry(pw, ph), shown(art(i)), x, y, 0.165, { cast: false });
    // The door hinges on its left edge
    const hinge = group(wall, x - cw / 2, y, 0.2); add(hinge, G.box(cw, ch, 0.05, 0.015), mat(i % 2 ? '#1f6a50' : '#f3ead6', { roughness: 0.7 }), cw / 2, 0, 0);
    add(hinge, new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: label(String(i + 1), 150, i % 2 ? '#fff6df' : RED), transparent: true }), cw / 2, 0, 0.03, { cast: false });
    add(hinge, G.sphere(0.04, 12, 8), metal(GOLD), cw - 0.12, 0, 0.05); doors.push({ hinge, open: 0 });
  }
  let cur = 3; gift(g, 0.5, 0.36, 0.42, FIR, GOLD, 2.3, 0.3, 0.9, 0.35); gift(g, 0.34, 0.26, 0.3, '#f7cbd8', '#ee4a3d', -2.4, 0.3, 1.0, -0.3);
  return {
    size: [6.6, 5.6], target: 2.8, next() { cur = cur >= N ? 0 : cur + 1; },
    update(t, s, k, dt) { lights.twinkle(t, s.pulse * 0.4 + k); doors.forEach((d, i) => { d.open = lerp(d.open, i < cur ? 1 : 0, 1 - Math.exp(-dt * 5)); d.hinge.rotation.y = -d.open * 2.1; }); },
  };
}

/* ---------- 2. Salon hang: all twelve crowded on a red gallery wall; a tap brings the next one forward ---------- */
function salon(g, R) {
  floor(g, 7.4, 3.2); const W = 7.0, H = 5.2, wall = group(g, 0, 0.3, -1.0), frames = [];
  add(wall, G.box(W, H, 0.24, 0.02), mat('#7c1d2a', { roughness: 0.95 }), 0, H / 2, 0); add(wall, G.box(W, 0.7, 0.3, 0.02), mat('#4a2a17', { roughness: 0.55 }), 0, 0.35, 0);
  add(wall, G.box(W + 0.16, 0.16, 0.46, 0.03), mat('#f1ead9'), 0, H - 0.08, 0.04);
  // Three rows, each scaled so its pictures fill the width of the wall
  const rows = [[0, 2, 1, 4, 3], [5, 10, 6, 7], [8, 11, 9]], gap = 0.2, top = H - 0.4; let y = top;
  for (const row of rows) {
    const h = Math.min(1.42, (W - 0.7 - gap * (row.length - 1) - row.length * 0.14) / row.reduce((a, i) => a + ASPECT[i], 0)), total = row.reduce((a, i) => a + ASPECT[i] * h + 0.14, 0) + gap * (row.length - 1); let x = -total / 2; y -= h / 2 + 0.07;
    for (const i of row) { const w = ASPECT[i] * h; frames[i] = { f: framed(wall, i, w, h, x + w / 2 + 0.07, y, 0.15), x: x + w / 2 + 0.07, y, big: Math.min(3.6 / h, 5.4 / w), p: 0 }; x += w + 0.14 + gap; }
    y -= h / 2 + 0.07 + 0.16;
  }
  const posts = [-2.6, -0.9, 0.9, 2.6], rope = cloth(RED), brass = metal(GOLD);
  for (const x of posts) { add(g, G.cyl(0.16, 0.19, 0.04, 24), brass, x, 0.32, 1.2); add(g, G.cyl(0.022, 0.022, 0.7, 12), brass, x, 0.65, 1.2); add(g, G.sphere(0.05, 14, 10), brass, x, 1.03, 1.2); }
  for (let i = 0; i < 3; i++) add(g, G.tube(Array.from({ length: 9 }, (_, j) => [lerp(posts[i], posts[i + 1], j / 8), 0.95 - Math.sin((j / 8) * Math.PI) * 0.2, 1.2]), 0.028, 40), rope);
  let cur = -1;
  return {
    size: [7.4, 5.8], target: 2.9, next() { cur = cur >= N - 1 ? -1 : cur + 1; },
    update(t, s, k, dt) { frames.forEach((o, i) => { o.p = lerp(o.p, i === cur ? 1 : 0, 1 - Math.exp(-dt * 5)); const e = ease.inOut(o.p); o.f.position.set(lerp(o.x, 0, e), lerp(o.y, 2.75, e), 0.15 + e * 1.3 + Math.sin(e * Math.PI) * 0.4); o.f.scale.setScalar(lerp(1, o.big, e)); }); },
  };
}

/* ---------- 3. Immersive room: one painting thrown across the walls and floor, dissolving into the next ---------- */
function room(g, R) {
  const W = 6.4, H = 3.8, D = 3.4, a = W / H, layers = [0, 1].map((n) => {
    const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: n ? 0 : 1, depthWrite: false }), dim = new THREE.MeshBasicMaterial({ transparent: true, opacity: n ? 0 : 1, depthWrite: false, color: '#9a9a9a' });
    add(g, new THREE.PlaneGeometry(W, H), m, 0, H / 2 + 0.02, -D / 2 + n * 0.004);
    for (const q of [-1, 1]) add(g, new THREE.PlaneGeometry(D, H), m, q * (W / 2 - n * 0.004), H / 2 + 0.02, 0, { r: [0, -q * Math.PI / 2, 0] });
    add(g, new THREE.PlaneGeometry(W, D), dim, 0, 0.02 + n * 0.004, 0, { r: [-Math.PI / 2, 0, 0] });
    return [m, dim];
  });
  add(g, G.box(W + 0.2, 0.04, D + 0.2, 0.01), mat('#111'), 0, 0, 0);
  // Two visitors, for scale
  const dark = mat('#15181c', { roughness: 0.9 }); for (const [x, z, sc] of [[-0.9, 0.9, 1], [-0.45, 1.0, 0.62], [1.5, 0.5, 0.95]]) { const p = group(g, x, 0.02, z); p.scale.setScalar(sc); add(p, G.cap(0.16, 0.6), dark, 0, 0.62, 0); add(p, G.sphere(0.13, 16, 12), dark, 0, 1.22, 0); }
  const maps = Array.from({ length: N }, (_, i) => cover(i, a)); let cur = 0, fade = 1, since = 0;
  for (const m of layers[0]) m.map = maps[0];
  return {
    size: [6.8, 4.4], target: 2.0, next() { cur = (cur + 1) % N; for (const m of layers[1]) { m.map = maps[cur]; m.needsUpdate = true; } fade = 0; since = 0; },
    update(t, s, k, dt) {
      since += dt; if (since > 4.5) this.next();
      if (fade < 1) { fade = Math.min(1, fade + dt / 1.2); for (const m of layers[1]) m.opacity = fade; if (fade === 1) { for (const [i, m] of layers[0].entries()) { m.map = layers[1][i].map; m.needsUpdate = true; } for (const m of layers[1]) m.opacity = 0; } }
      // The picture drifts slowly, as the projections do
      const map = layers[0][0].map; if (map) map.offset.x += Math.sin(t * 0.2) * 0.00004;
    },
  };
}

/* ---------- 4. Bauble tree: a turning tree of glass baubles that each open into a whole painting ---------- */
// Where to look in each picture for the round peek: [across, down, zoom]
const FOCUS = [[0.5, 0.45, 1], [0.47, 0.42, 1.25], [0.5, 0.4, 1.3], [0.5, 0.5, 1], [0.42, 0.3, 1.5], [0.55, 0.52, 1.05], [0.4, 0.42, 1.35], [0.5, 0.55, 1], [0.48, 0.62, 1.15], [0.6, 0.45, 1.25], [0.52, 0.5, 1.2]];
const peek = (i) => { const t = art(i, true), a = ASPECT[i], [fx, fy, z] = FOCUS[i], su = (a > 1 ? 1 / a : 1) / z, sv = (a > 1 ? 1 : a) / z; t.repeat.set(su, sv); t.offset.set(Math.min(1 - su, Math.max(0, fx - su / 2)), Math.min(1 - sv, Math.max(0, 1 - fy - sv / 2))); return t; };
// Loose things that fall in front of an opened painting: petals, autumn leaves, snow
const DRIFT = { 0: '#f7b6c8', 7: '#f08a24', 8: '#f2a13a', 9: '#ffffff', 10: '#f08a24' };
function tree(g, R) {
  // Dressed the way professional stylists build a tree: ribbon first, then sprays, then ornaments in three sizes
  // grouped in clusters, a statement topper with cascading ribbon, and a collar and skirt to finish the foot.
  const WINE = '#7a1526', CHAMP = '#e3cf9c', DEEP = '#0f4d3a', CZ = -0.3, gilt = metal(GOLD, { roughness: 0.3 }), velvet = cloth(WINE), balls = [], picks = [], V = new THREE.Vector3(), D = new THREE.Object3D(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  // A round wine-red plinth with a gilt edge, and a champagne velvet skirt
  add(g, G.cyl(3.25, 3.35, 0.3, 64), mat('#5e0f1d', { roughness: 0.85 }), 0, 0.15, 0, { s: [1, 1, 0.82] }); add(g, G.torus(3.27, 0.045, TAU, 96), gilt, 0, 0.3, 0, { r: [Math.PI / 2, 0, 0], s: [1, 0.82, 1] });
  add(g, G.cyl(2.0, 2.2, 0.06, 48), cloth(CHAMP), 0, 0.33, CZ, { s: [1, 1, 0.9] }); add(g, G.torus(2.18, 0.03, TAU, 64), gilt, 0, 0.335, CZ, { r: [Math.PI / 2, 0, 0], s: [1, 0.9, 1] });
  const tr = group(g, 0, 0.3, CZ), edge = (y) => 1.85 * (1 - (y - 0.55) / 4.55); // how far the branches reach at a given height
  // A fluted gilt collar hides the trunk
  add(tr, G.cyl(0.62, 0.5, 0.5, 28), gilt, 0, 0.25, 0); add(tr, G.torus(0.63, 0.04, TAU, 40), gilt, 0, 0.5, 0, { r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 14; i++) add(tr, G.cyl(0.03, 0.025, 0.46, 8), metal('#a8791f', { roughness: 0.4 }), Math.sin(i / 14 * TAU) * 0.57, 0.25, Math.cos(i / 14 * TAU) * 0.57);
  // Eight overlapping tiers in two greens give a fuller outline than a plain cone
  for (let i = 0; i < 8; i++) { const u = i / 7, y = 0.55 + u * 3.75; add(tr, G.cone(lerp(1.85, 0.42, u), lerp(1.15, 0.95, u), 28), mat(i % 2 ? '#1a5f45' : '#236b4c', { roughness: 0.9 }), 0, y + lerp(1.15, 0.95, u) / 2, 0); }
  const lights = bulbs(tr, Array.from({ length: 110 }, (_, i) => { const u = i / 109, y = 0.7 + u * 4.0; return [Math.cos(i * 2.4) * (edge(y) + 0.02), y, Math.sin(i * 2.4) * (edge(y) + 0.02)]; }), ['#ffe2a6', '#fff3d6', '#ffd58a'], 0.028);
  // Ribbon: the long whale picture winds up the tree as a wide printed ribbon
  const turns = 2.2, seg = 160, pos = [], uv = [], idx = [], band = 0.56, ribbon = art(11, true); ribbon.wrapS = THREE.RepeatWrapping; ribbon.repeat.x = 8;
  for (let j = 0; j <= seg; j++) { const u = j / seg, th = u * TAU * turns, y = 1.05 + u * 2.5 + Math.sin(u * TAU * turns * 2) * 0.05, r = edge(y + 0.25) + 0.09; pos.push(Math.sin(th) * r, y, Math.cos(th) * r, Math.sin(th) * (r - 0.1), y + band, Math.cos(th) * (r - 0.1)); uv.push(u, 0, u, 1); if (j < seg) idx.push(j * 2, j * 2 + 2, j * 2 + 1, j * 2 + 1, j * 2 + 2, j * 2 + 3); }
  const strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); strip.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); strip.setIndex(idx); strip.computeVertexNormals();
  const garland = add(tr, strip, shown(ribbon, { side: THREE.DoubleSide }), 0, 0, 0, { cast: false }); garland.userData.i = 11; picks.push(garland);
  // Topper: a gold star over a velvet bow whose tails run down the tree
  add(tr, extrude(starShape(0.34, 0.15), 0.09, 0.02), metal('#f1c64f', { roughness: 0.22, emissive: '#b07a00', emissiveIntensity: 0.9 }), 0, 5.42, 0);
  for (let i = 0; i < 6; i++) add(tr, G.sphere(0.2, 16, 12), velvet, Math.sin(i / 6 * TAU) * 0.2, 4.98, Math.cos(i / 6 * TAU) * 0.2, { s: [1, 0.55, 0.5], r: [0, i / 6 * TAU, 0.5] });
  for (let i = 0; i < 6; i++) { const a0 = i / 6 * TAU + 0.3, P = [], I = [], n = 30, len = 1.5 + (i % 2) * 0.9; for (let j = 0; j <= n; j++) { const u = j / n, y = 4.95 - u * len, th = a0 + Math.sin(u * 5 + i) * 0.16, r = Math.max(0.08, edge(y)) + 0.05, w = 0.075 / r; P.push(Math.sin(th - w) * r, y, Math.cos(th - w) * r, Math.sin(th + w) * r, y, Math.cos(th + w) * r); if (j < n) I.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); } const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tail.setIndex(I); tail.computeVertexNormals(); add(tr, tail, cloth(WINE, { side: THREE.DoubleSide }), 0, 0, 0, { cast: false }); }
  // Sprays: gold stems reaching up and out, thickest near the top, each tipped with a bead; and sprigs of red berries
  const stems = [], beads = [], berries = [];
  for (let i = 0; i < 34; i++) { const top = i < 12, y = top ? 4.2 + R() * 0.7 : 1.2 + R() * 2.9, an = i * 2.4 + R(), r = Math.max(0.1, edge(y)) * 0.85, dir = new THREE.Vector3(Math.sin(an) * (top ? 0.55 : 0.8), top ? 0.85 : 0.6, Math.cos(an) * (top ? 0.55 : 0.8)).normalize(), len = top ? 0.62 : 0.42, base = new THREE.Vector3(Math.sin(an) * r, y, Math.cos(an) * r); stems.push({ p: base.clone().addScaledVector(dir, len / 2).toArray(), q: new THREE.Quaternion().setFromUnitVectors(UP, dir), s: [1, len, 1] }); beads.push({ p: base.clone().addScaledVector(dir, len).toArray(), s: 1 }); }
  instances(tr, G.cyl(0.007, 0.01, 1, 6), gilt, stems, { cast: false }); instances(tr, G.sphere(0.03, 10, 8), gilt, beads, { cast: false });
  for (let i = 0; i < 16; i++) { const y = 1.0 + R() * 3.2, an = i * 1.9 + R(), r = edge(y) + 0.03; for (let k = 0; k < 5; k++) berries.push({ p: [Math.sin(an) * r + (R() - 0.5) * 0.12, y + (R() - 0.5) * 0.12, Math.cos(an) * r + (R() - 0.5) * 0.12], s: 0.7 + R() * 0.6 }); }
  instances(tr, G.sphere(0.03, 10, 8), gloss('#c5202c'), berries, { cast: false });
  // Ornaments in three sizes, hung in clusters of large, medium and small, in wine, gold, champagne and deep green
  const tones = [WINE, '#e0b548', CHAMP, DEEP, '#c5202c', '#e0b548'], orn = [];
  for (let i = 0; i < 26; i++) { const y = 0.85 + ((i * 0.618) % 1) * 3.5, an = i * 2.4 + 0.6, r = edge(y) * 0.97; [[0.125, 0, 0], [0.085, 0.16, -0.1], [0.058, -0.12, -0.14]].forEach(([sz, da, dy], k) => orn.push({ p: [Math.sin(an + da / r) * r, y + dy, Math.cos(an + da / r) * r], s: sz / 0.1, c: tones[(i + k * 2) % tones.length] })); }
  for (let i = 0; i < 40; i++) { const y = 0.7 + R() * 3.9, an = i * 2.4 + R() * 2, r = edge(y) + 0.02; orn.push({ p: [Math.sin(an) * r, y, Math.cos(an) * r], s: 0.5, c: tones[i % 3] }); }
  instances(tr, G.sphere(0.1, 18, 14), gloss('#ffffff', { roughness: 0.2 }), orn);
  // Eleven glass baubles with a painting inside, on the branch tips of four tiers, all the way round
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1, depthWrite: false });
  [[0.82, 4, 0.37], [1.7, 3, 0.34], [2.55, 2, 0.31], [3.35, 2, 0.28]].forEach(([y, n, rad], tier) => { for (let j = 0; j < n; j++) {
    const i = balls.length, an = (j / n) * TAU + tier * 0.9, r = edge(y) + rad * 0.6, b = group(tr, Math.sin(an) * r, y, Math.cos(an) * r); b.rotation.y = an;
    // The picture inside always turns to face whoever is looking, so a bauble never shows edge-on
    const disc = add(b, new THREE.CircleGeometry(rad * 0.9, 40), shown(peek(i), { roughness: 0.3 }), 0, 0, 0, { cast: false }), ball = add(b, G.sphere(rad, 28, 20), glass, 0, 0, 0, { cast: false }); ball.userData.i = i; picks.push(ball);
    add(disc, G.torus(rad * 0.92, 0.022, TAU, 40), gilt, 0, 0, 0, { cast: false }); disc.onBeforeRender = (r2, sc, cam) => { b.getWorldQuaternion(Q).invert(); disc.quaternion.copy(Q.multiply(cam.quaternion)); disc.updateMatrixWorld(); };
    add(b, G.cyl(0.06, 0.06, 0.09, 12), gilt, 0, rad + 0.03, 0); add(b, G.torus(0.04, 0.008, TAU, 12), gilt, 0, rad + 0.1, 0);
    balls.push({ b, an, o: R() * TAU, s: 1 });
  } });
  // The opened painting: a gilt frame that grows out of the chosen bauble
  const open = group(g, 0, 2.3, 2.3), frame = add(open, G.box(1, 1, 0.07, 0.02), gilt, 0, 0, 0), canvas = add(open, new THREE.PlaneGeometry(1, 1), mat('#ffffff'), 0, 0, 0.04, { cast: false }), rest = new THREE.Vector3(0, 2.3, 2.3); open.visible = false;
  const NP = 46, bits = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 8), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NP), fall = Array.from({ length: NP }, () => ({ x: R(), y: R(), z: R(), v: 0.5 + R(), o: R() * TAU })); open.add(bits);
  // Show the small copy at once and swap in the full drawing when it has arrived
  const paintOn = (i) => { const was = canvas.material, now = (canvas.material = shown(art(i, true))); was.map?.dispose(); was.dispose(); const full = art(i, false, () => { if (canvas.material !== now) return full.dispose(); now.map.dispose(); now.map = now.emissiveMap = full; }); };
  let size = [1, 1]; const load = (i) => { size = fit(i, i === 11 ? 4.6 : 3.5, 2.5); frame.scale.set(size[0] + 0.24, size[1] + 0.24, 1); canvas.scale.set(size[0], size[1], 1); paintOn(i); bits.visible = i in DRIFT; if (bits.visible) bits.material.color.set(DRIFT[i]); };
  // At the foot: a nutcracker standing guard on each side, presents wrapped to match, brass lanterns, and a row of lights behind
  const nutcracker = (x, z, ry) => { const n = group(g, x, 0.3, z); n.rotation.y = ry; const red = gloss('#b3202a'), blue = gloss('#1f3f73'), skin = mat('#f0c8a0'), black = gloss('#16161a');
    add(n, G.box(0.34, 0.07, 0.3, 0.02), gilt, 0, 0.035, 0); for (const q of [-1, 1]) { add(n, G.cyl(0.06, 0.07, 0.14, 12), black, q * 0.075, 0.14, 0); add(n, G.cyl(0.055, 0.055, 0.34, 12), blue, q * 0.075, 0.38, 0); add(n, G.cap(0.045, 0.3), red, q * 0.2, 0.74, 0); add(n, G.sphere(0.05, 10, 8), skin, q * 0.2, 0.53, 0); add(n, G.box(0.11, 0.05, 0.13, 0.015), gilt, q * 0.19, 0.93, 0); }
    add(n, G.cyl(0.15, 0.13, 0.42, 16), red, 0, 0.76, 0); add(n, G.cyl(0.155, 0.155, 0.05, 16), black, 0, 0.58, 0); for (let k = 0; k < 3; k++) add(n, G.sphere(0.022, 8, 6), gilt, 0, 0.66 + k * 0.1, 0.145);
    add(n, G.cyl(0.115, 0.115, 0.24, 16), skin, 0, 1.09, 0); add(n, G.box(0.16, 0.1, 0.06, 0.02), mat('#f4f1ea'), 0, 1.0, 0.1); for (const q of [-1, 1]) add(n, G.sphere(0.02, 8, 6), black, q * 0.045, 1.13, 0.11); add(n, G.box(0.15, 0.03, 0.03, 0.01), black, 0, 1.07, 0.115);
    add(n, G.cyl(0.125, 0.125, 0.3, 16), black, 0, 1.36, 0); add(n, G.cyl(0.13, 0.13, 0.05, 16), gilt, 0, 1.24, 0); add(n, G.sphere(0.04, 10, 8), gilt, 0, 1.53, 0); add(n, G.cyl(0.012, 0.012, 1.25, 8), gilt, 0.3, 0.63, 0.05); add(n, G.cone(0.035, 0.1, 8), gilt, 0.3, 1.3, 0.05); };
  nutcracker(-2.5, 0.75, 0.35); nutcracker(2.5, 0.75, -0.35);
  for (const [x, z, sc] of [[-2.45, -1.55, 1.0], [2.5, -1.5, 0.85], [-1.6, -2.0, 0.7], [1.55, -2.05, 0.75]]) miniTree(g, x, 0.3, z, sc, '#1a5f45', false);
  const posts = [-2.95, -1.6, 0, 1.6, 2.95].map((x) => [x, 0.3, -2.25 + Math.abs(x) * 0.28]), string = [];
  posts.forEach(([x, y, z], i) => { add(g, G.cyl(0.025, 0.03, 1.0, 10), gilt, x, y + 0.5, z); add(g, G.sphere(0.055, 12, 10), gilt, x, y + 1.03, z); if (i) for (let j = 1; j < 6; j++) { const u = j / 6, a0 = posts[i - 1]; string.push([lerp(a0[0], x, u), y + 1.0 - Math.sin(u * Math.PI) * 0.22, lerp(a0[2], z, u)]); } });
  const fence = bulbs(g, string, ['#ffe2a6', '#ffd58a'], 0.045);
  const lamps = [[-1.85, 1.75], [1.9, 1.7]].map(([x, z]) => { const l = group(g, x, 0.3, z); add(l, G.box(0.2, 0.04, 0.2, 0.01), gilt, 0, 0.02, 0); add(l, G.box(0.16, 0.26, 0.16, 0.01), new THREE.MeshPhysicalMaterial({ color: '#ffe9b8', transparent: true, opacity: 0.35, roughness: 0.1 }), 0, 0.17, 0, { cast: false }); add(l, G.cone(0.15, 0.1, 4), gilt, 0, 0.35, 0, { r: [0, Math.PI / 4, 0] }); add(l, G.torus(0.05, 0.008, TAU, 12), gilt, 0, 0.44, 0); return [x, 0.46, z]; });
  const glowing = bulbs(g, lamps, ['#ffd58a'], 0.05);
  [[0.62, 0.42, 0.5, WINE, GOLD, -1.45, 1.0, 0.4], [0.42, 0.3, 0.36, CHAMP, WINE, 1.5, 0.95, -0.3], [0.34, 0.52, 0.34, DEEP, GOLD, 1.05, 1.35, 0.2], [0.3, 0.24, 0.3, CHAMP, GOLD, -0.95, 1.45, -0.2], [0.46, 0.3, 0.3, DEEP, CHAMP, -1.9, 0.2, 0.9], [0.28, 0.28, 0.28, WINE, CHAMP, 1.95, 0.25, 0.5], [0.24, 0.2, 0.24, GOLD, WINE, 0.55, 1.6, 0.7], [0.36, 0.22, 0.26, WINE, GOLD, -0.4, 1.7, -0.5]].forEach(([w, h, d, c, rb, x, z, ry]) => gift(g, w, h, d, c, rb, x, 0.3, z, ry));
  let cur = -1, showing = -1, p = 0, turn = 0, order = -1;
  return {
    size: [6.9, 6.2], target: 3.1,
    // A tap on a bauble or the garland opens that one; a tap anywhere else closes what is open, or opens the next in turn
    next(ray) { const hit = ray?.intersectObjects(picks, false)[0]?.object.userData.i; if (hit !== undefined && hit !== cur) cur = hit; else if (cur >= 0 && ray) cur = -1; else { order = (order + 1) % N; cur = order; } },
    update(t, s, k, dt) {
      lights.twinkle(t, s.pulse * 0.5 + k); fence.twinkle(t * 0.8, s.pulse * 0.4 + k); glowing.twinkle(t * 2.3, s.pulse * 0.3);
      // Close what is open before opening the next
      if (showing !== cur) { p = Math.max(0, p - dt * 4); if (p === 0) { showing = cur; if (cur >= 0) load(cur); } } else if (cur >= 0) p = Math.min(1, p + dt * 1.6);
      // The tree turns slowly on its own, and turns the chosen bauble to the front while it is open
      const want = showing >= 0 && showing < 11 ? -balls[showing].an : null;
      if (want === null) turn += dt * 0.22; else { let d = (want - turn) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; turn += d * (1 - Math.exp(-dt * 4)); }
      tr.rotation.y = turn;
      balls.forEach((o, i) => { o.s = lerp(o.s, i === showing && p > 0.05 ? 0.35 : 1, 1 - Math.exp(-dt * 8)); o.b.scale.setScalar(o.s * (1 + s.pulse * 0.05)); o.b.rotation.z = Math.sin(t * 1.3 + o.o) * 0.07; });
      open.visible = p > 0.01; if (!open.visible) return;
      const e = ease.inOut(p); if (showing < 11) balls[showing].b.getWorldPosition(V); else tr.getWorldPosition(V).add({ x: 0, y: 2.3, z: 1.2 }); g.worldToLocal(V);
      open.position.lerpVectors(V, rest, e); open.scale.setScalar(lerp(0.12, 1, e));
      // Each opened painting has a little life of its own: the pumpkin car bounces along, the plane banks, the rest breathe
      open.rotation.z = showing === 6 ? Math.sin(t * 0.9) * 0.05 * e : showing === 1 ? Math.sin(t * 9) * 0.006 * e : 0; open.position.y += (showing === 1 ? Math.abs(Math.sin(t * 6)) * 0.05 : Math.sin(t * 1.2) * 0.03) * e;
      if (bits.visible) { fall.forEach((f, i) => { const y = 1 - ((f.y + t * 0.12 * f.v) % 1); D.position.set((f.x - 0.5) * (size[0] + 0.8) + Math.sin(t * 1.4 * f.v + f.o) * 0.15, (y - 0.5) * (size[1] + 0.6), 0.1 + f.z * 0.5); D.rotation.set(t * f.v + f.o, t * 0.7 + f.o, f.o); D.scale.setScalar(0.6 + f.z * 0.8); D.updateMatrix(); bits.setMatrixAt(i, D.matrix); }); bits.instanceMatrix.needsUpdate = true; }
    },
  };
}

/* ---------- 5. Stamps: a sheet of twelve Christmas stamps, and an envelope that wears one ---------- */
const perforated = () => canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#fbf8ef'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i <= 12; i++) for (const [x, y] of [[i * w / 12, 0], [i * w / 12, h], [0, i * h / 12], [w, i * h / 12]]) { c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); } });
function stamps(g, R) {
  floor(g, 6.6, 3.4, '#7b4a2b', 0.5); const sw = 1.15, sh = 1.3, paper = perforated(), sheet = group(g, 0, 0.3, -1.0), list = []; sheet.rotation.x = -0.12;
  add(sheet, G.box(sw * 4 + 0.5, sh * 3 + 0.5, 0.05, 0.01), mat('#f3ecd9', { roughness: 0.9 }), 0, 2.45, -0.04);
  const stamp = (parent, i, x, y, z) => { const st = group(parent, x, y, z), [pw, ph] = fit(i, sw - 0.26, sh - 0.42); add(st, new THREE.PlaneGeometry(sw, sh), mat('#ffffff', { map: paper, alphaTest: 0.5, roughness: 0.9 }), 0, 0, 0); const pic = add(st, new THREE.PlaneGeometry(pw, ph), shown(art(i)), 0, 0.08, 0.006, { cast: false }); add(st, new THREE.PlaneGeometry(0.9, 0.17), new THREE.MeshBasicMaterial({ map: caption, transparent: true }), 0, -sh / 2 + 0.2, 0.006, { cast: false }); return { st, pic }; };
  const caption = canvasTex(512, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = RED; c.font = '600 54px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CHRISTMAS  2026', w / 2, h / 2); });
  for (let i = 0; i < N; i++) list.push({ ...stamp(sheet, i, ((i % 4) - 1.5) * sw, 2.45 + (1 - ((i / 4) | 0)) * sh, 0), o: i });
  // The envelope lies in front with one stamp in its corner and a wavy postmark
  const env = group(g, 0.3, 0.33, 1.15); env.rotation.set(-1.25, 0, 0.06);
  add(env, G.box(3.6, 2.2, 0.04, 0.01), mat('#f6f1e6', { roughness: 0.9 }), 0, 0, 0);
  for (const [y, w] of [[0.05, 1.5], [-0.2, 1.2], [-0.45, 1.35]]) add(env, G.box(w, 0.035, 0.005, 0.001), mat('#3a4a5a'), -0.5, y, 0.025, { cast: false });
  for (let i = 0; i < 4; i++) add(env, G.tube(Array.from({ length: 12 }, (_, j) => [0.35 + j * 0.07, 0.75 - i * 0.09 + Math.sin(j * 1.1) * 0.025, 0.026]), 0.007, 24), mat('#3a4a5a'), 0, 0, 0, { cast: false });
  const worn = stamp(env, 0, 1.25, 0.48, 0.026); worn.st.scale.setScalar(0.62); const mats = Array.from({ length: N }, (_, i) => ({ m: shown(art(i)), s: fit(i, sw - 0.26, sh - 0.42) }));
  let cur = 0, hop = 0;
  return {
    size: [6.4, 5.2], target: 2.45, next() { cur = (cur + 1) % N; hop = 1; worn.pic.material = mats[cur].m; worn.pic.geometry = new THREE.PlaneGeometry(...mats[cur].s); },
    update(t, s, k, dt) { hop = Math.max(0, hop - dt * 2); list.forEach((o, i) => { const on = i === cur; o.st.position.z = lerp(o.st.position.z, on ? 0.22 : 0, 1 - Math.exp(-dt * 6)); o.st.rotation.z = on ? Math.sin(t * 3) * 0.05 : 0; }); worn.st.scale.setScalar(0.62 * (1 + Math.sin(hop * Math.PI) * 0.3)); },
  };
}

/* ---------- 6. The studio: the newest painting on the easel, the rest taped to the wall and stacked about ---------- */
function studio(g, R) {
  floor(g, 6.8, 3.6, '#b98a55', 0.5); const wall = group(g, 0, 0.3, -1.1), wood = mat('#8a5a34', { roughness: 0.8 }), tape = mat('#e9dfb8', { roughness: 0.9 });
  add(wall, G.box(6.6, 4.9, 0.2, 0.02), mat('#efe7d8', { roughness: 0.95 }), 0, 2.45, 0);
  // Eight pictures taped up a little crooked
  const spots = [[-2.55, 3.85], [-0.95, 4.0], [0.85, 3.9], [2.5, 3.95], [-2.6, 2.35], [2.6, 2.45], [-2.5, 0.95], [2.55, 1.0]], pinned = [];
  spots.forEach(([x, y], n) => { const i = n + 1, [w, h] = fit(i, 1.35, 1.2), p = group(wall, x, y, 0.11); p.rotation.z = (R() - 0.5) * 0.14; const pic = add(p, new THREE.PlaneGeometry(w, h), shown(art(i)), 0, 0, 0.004, { cast: false }); add(p, G.box(w + 0.08, h + 0.08, 0.006, 0.002), mat('#fbf8ef'), 0, 0, 0); add(p, G.box(0.3, 0.09, 0.004, 0.001), tape, 0, h / 2 + 0.03, 0.008, { r: [0, 0, 0.1] }); pinned.push({ p, pic, i, box: [1.35, 1.2] }); });
  // The easel, with the picture being worked on
  const ez = group(g, 0, 0.3, 0.1); ez.rotation.x = -0.1; add(ez, G.box(2.9, 0.09, 0.24, 0.03), wood, 0, 1.0, 0.06);
  for (const q of [-1, 1]) add(ez, G.cyl(0.05, 0.05, 4.2, 10), wood, q * 0.95, 2.05, -0.06, { r: [0, 0, q * -0.07] });
  add(ez, G.cyl(0.05, 0.05, 3.9, 10), wood, 0, 1.85, -0.7, { r: [0.36, 0, 0] });
  const board = add(ez, G.box(2.7, 2.0, 0.04, 0.01), mat('#fbf8ef'), 0, 2.1, 0.0), big = add(ez, new THREE.PlaneGeometry(1, 1), shown(art(0)), 0, 2.1, 0.03, { cast: false });
  const setBig = (i) => { const [w, h] = fit(i, 2.55, 1.85); big.geometry = new THREE.PlaneGeometry(w, h); big.material = shown(art(i)); }; setBig(0);
  // Two more leaning against the wall, a stool, paint pots and a jar of brushes
  for (const [i, x, rz] of [[9, -1.5, 0.05], [10, 1.55, -0.04]]) { const [w, h] = fit(i, 1.2, 1.2), p = group(g, x, 0.3 + h / 2, -0.75); p.rotation.set(-0.22, 0, rz); add(p, G.box(w + 0.08, h + 0.08, 0.02, 0.005), mat('#fbf8ef'), 0, 0, 0); add(p, new THREE.PlaneGeometry(w, h), shown(art(i)), 0, 0, 0.012, { cast: false }); }
  const st = group(g, 2.3, 0.3, 1.0); add(st, G.cyl(0.36, 0.36, 0.07, 24), wood, 0, 0.72, 0); for (let i = 0; i < 3; i++) add(st, G.cyl(0.03, 0.03, 0.72, 8), wood, Math.cos(i * 2.1) * 0.24, 0.36, Math.sin(i * 2.1) * 0.24, { r: [Math.sin(i * 2.1) * 0.12, 0, -Math.cos(i * 2.1) * 0.12] });
  ['#ee4a3d', '#ece66f', '#2a93d6', '#17a04f', '#f7cbd8'].forEach((c, i) => { add(st, G.cyl(0.08, 0.07, 0.13, 16), mat('#f3f3f3'), Math.cos(i * 1.26) * 0.2, 0.82, Math.sin(i * 1.26) * 0.2); add(st, G.cyl(0.07, 0.07, 0.02, 16), mat(c, { roughness: 0.3 }), Math.cos(i * 1.26) * 0.2, 0.89, Math.sin(i * 1.26) * 0.2); });
  const jar = group(g, -2.4, 0.3, 1.1); add(jar, G.cyl(0.14, 0.12, 0.3, 20), mat('#9ec7d6', { roughness: 0.2, transparent: true, opacity: 0.7 }), 0, 0.15, 0); ['#ee4a3d', '#2a93d6', '#ece66f', '#17a04f'].forEach((c, i) => { add(jar, G.cyl(0.012, 0.012, 0.6, 6), wood, (i - 1.5) * 0.05, 0.4, 0, { r: [0, 0, (i - 1.5) * 0.12] }); add(jar, G.sphere(0.03, 8, 6), mat(c), (i - 1.5) * 0.05 - Math.sin((i - 1.5) * 0.12) * 0.3, 0.7, 0, { s: [1, 1.7, 1] }); });
  const lights = bulbs(wall, Array.from({ length: 23 }, (_, i) => [lerp(-3.2, 3.2, i / 22), 4.78 - Math.abs(Math.sin((i / 22) * Math.PI * 3)) * 0.16, 0.13]), FESTIVE, 0.045);
  let cur = 0, hop = 0, onEasel = 0;
  return {
    size: [6.9, 5.4], target: 2.7,
    // The picture on the easel swaps places with the next one taped to the wall
    next() { const slot = pinned[cur % pinned.length], was = slot.i, [w, h] = fit(onEasel, ...slot.box); slot.pic.geometry = new THREE.PlaneGeometry(w, h); slot.pic.material = shown(art(onEasel)); slot.i = onEasel; onEasel = was; setBig(was); cur++; hop = 1; },
    update(t, s, k, dt) { lights.twinkle(t, s.pulse * 0.4 + k); hop = Math.max(0, hop - dt * 2.2); big.scale.setScalar(1 + Math.sin(hop * Math.PI) * 0.08); board.scale.setScalar(1 + Math.sin(hop * Math.PI) * 0.03); },
  };
}

export const MOCKS = { advent, salon, room, tree, stamps, studio };
