import { MOCKS } from './gallery.js';
import { THREE, G, TAU, add, group, mat, metal, cloth, bulbs, spring, canvasTex, rng, lerp, ease, starShape, extrude, gift, miniTree } from './kit.js';

// A child's oil-pastel garden, shown five ways. Nothing is redrawn in any of them: every flower and stroke is
// cut out of the drawing by its colour, and each look only decides how those marks are hung, lit and moved.
const INK = { blush: '#f7cbd8', lemon: '#ece66f', red: '#ee4a3d', blue: '#2a93d6', cream: '#ecead2', olive: '#93a13c', teal: '#0c5a4a', gold: '#d8a83a' };
const PW = 3.42, PH = 3.17, CY = 1.8; // the painted area in scene units, and the height of its centre
const FESTIVE = [INK.blush, INK.lemon, INK.red, INK.blue, INK.cream];

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const paint = (map, o = {}) => mat('#ffffff', { map, roughness: 0.95, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.22, ...o });

// The dabbed green of the drawing, for the ground the picture stands on
const meadow = () => canvasTex(512, 512, (c, w, h) => {
  const R = rng(11); c.fillStyle = '#0b5647'; c.fillRect(0, 0, w, h);
  const greens = ['#0a4a3f', '#0e6b52', '#0f7d57', '#17a04f', '#0a3f3a', '#128a63', '#0d6a5c'];
  for (let i = 0; i < 300; i++) { const x = R() * w, y = R() * h, r = 12 + R() * 40; c.globalAlpha = 0.35 + R() * 0.45; c.fillStyle = greens[(R() * greens.length) | 0]; c.beginPath(); c.ellipse(x, y, r, r * (0.6 + R() * 0.5), R() * TAU, 0, TAU); c.fill(); }
  c.globalAlpha = 0.5; for (let i = 0; i < 5000; i++) { c.fillStyle = R() < 0.5 ? '#7fd9b4' : '#083a33'; c.fillRect(R() * w, R() * h, 1.6, 1.6); }
});
const mound = (g) => {
  add(g, G.cyl(2.45, 2.2, 0.36, 56), mat(INK.teal, { roughness: 1 }), 0, 0.18, 0, { s: [1, 1, 0.7] });
  add(g, G.cyl(2.38, 2.45, 0.1, 56), mat('#ffffff', { map: meadow(), roughness: 1 }), 0, 0.4, 0, { s: [1, 1, 0.7] });
};
// A string of Christmas lights sagging between two points
const swag = (parent, x0, x1, y, z, n = 19) => {
  const pts = Array.from({ length: n }, (_, i) => { const f = i / (n - 1); return [lerp(x0, x1, f), y - Math.sin(f * Math.PI) * 0.2 - Math.abs(Math.sin(f * Math.PI * 3)) * 0.1, z]; });
  add(parent, G.tube(pts, 0.012, 80), mat('#0a3a31'), 0, 0, 0, { cast: false });
  return bulbs(parent, pts.map(([x, yy, zz]) => [x, yy - 0.05, zz + 0.02]), FESTIVE, 0.05);
};

// Find the pastel marks: anything that isn't the green ground. Works at half size, which also smooths the edges.
function findMarks(img) {
  const W = img.width, H = img.height, w = W >> 1, h = H >> 1, n = w * h;
  const small = canvas(w, h), sx = small.getContext('2d', { willReadFrequently: true }); sx.drawImage(img, 0, 0, w, h);
  const px = sx.getImageData(0, 0, w, h).data; let m = new Uint8Array(n); const stem = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b), v = hi / 255, s = hi ? (hi - lo) / hi : 0, d = hi - lo || 1;
    let hue = hi === r ? ((g - b) / d) * 60 : hi === g ? 120 + ((b - r) / d) * 60 : 240 + ((r - g) / d) * 60; if (hue < 0) hue += 360;
    const pale = v > 0.72 && s < 0.3 && !(hue > 95 && hue < 205 && s > 0.12), warm = (hue < 84 || hue > 290) && s > 0.25 && v > 0.45, blue = hue > 193 && hue < 240 && s > 0.5 && v > 0.55;
    if (pale || warm || blue) m[i] = 1;
    if (hue > 55 && hue < 84 && s > 0.4 && v < 0.78) stem[i] = 1;
  }
  const pass = (keep) => { const o = new Uint8Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; o[i] = keep(m[i - w - 1] + m[i - w] + m[i - w + 1] + m[i - 1] + m[i] + m[i + 1] + m[i + w - 1] + m[i + w] + m[i + w + 1]); } m = o; };
  pass((k) => k >= 5); pass((k) => k >= 5); pass((k) => k >= 1); // drop specks, then grow a little to keep the soft pastel edge
  // Each connected mark becomes one cut-out
  const label = new Int32Array(n), stack = new Int32Array(n), marks = [];
  for (let i0 = 0; i0 < n; i0++) {
    if (!m[i0] || label[i0]) continue;
    const id = marks.length + 1, c = { id, x0: w, x1: 0, y0: h, y1: 0, area: 0, stem: 0 }; let top = 0; stack[top++] = i0; label[i0] = id;
    while (top) {
      const i = stack[--top], x = i % w, y = (i / w) | 0; c.area++; c.stem += stem[i]; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (m[j] && !label[j]) { label[j] = id; stack[top++] = j; } }
    }
    marks.push(c);
  }
  return { w, h, label, marks };
}

// Cut-outs whose boxes overlap go on different sheets, so no cut-out carries a piece of its neighbour
function sheetsFor(marks) {
  const sheets = [], pad = 3, hit = (a, b) => a.x0 - pad <= b.x1 && b.x0 - pad <= a.x1 && a.y0 - pad <= b.y1 && b.y0 - pad <= a.y1;
  for (const c of [...marks].sort((a, b) => b.area - a.area)) { let s = sheets.find((list) => !list.some((o) => hit(c, o))); if (!s) { if (sheets.length < 8) sheets.push(s = []); else s = sheets[sheets.length - 1]; } s.push(c); c.sheet = sheets.indexOf(s); }
  return sheets;
}

// Everything the looks share: the untouched drawing, the green with the marks lifted out, the marks themselves
// as sheets of cut-outs, a height map of the pastel for relief, and the outline of every mark for leading.
function cutArt(img, R) {
  const W = img.width, H = img.height, { w, h, label, marks: all } = findMarks(img), marks = all.filter((c) => c.area >= 36), sheets = sheetsFor(marks);
  const of = new Int8Array(all.length + 1).fill(-1); for (const c of marks) of[c.id] = c.sheet;
  const mask = (keep, rgb = 0) => { const c = canvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h); for (let i = 0; i < w * h; i++) if (label[i] && keep(of[label[i]])) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = rgb; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); return c; };
  const bg = canvas(W, H), bx = bg.getContext('2d'), gone = mask((s) => s >= 0); bx.drawImage(img, 0, 0);
  bx.globalCompositeOperation = 'destination-out'; for (const [dx, dy] of [[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]]) bx.drawImage(gone, dx, dy, W, H);
  bx.globalCompositeOperation = 'destination-over';
  for (const k of [2, 4, 8, 16, 32, 64]) { const s = canvas(Math.ceil(W / k), Math.ceil(H / k)); s.getContext('2d').drawImage(bg, 0, 0, s.width, s.height); bx.drawImage(s, 0, 0, W, H); }
  bx.fillStyle = INK.teal; bx.fillRect(0, 0, W, H);
  const sheetTex = sheets.map((_, k) => { const c = canvas(W, H), x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(mask((s) => s === k), 0, 0, W, H); return texture(c); });
  // Height: the marks stand proud of the green, and the grain of the pastel roughens both
  const hc = canvas(w, h), hx = hc.getContext('2d'), soft = canvas(w >> 2, h >> 2), white = mask((s) => s >= 0, 255); soft.getContext('2d').drawImage(white, 0, 0, soft.width, soft.height);
  hx.fillStyle = '#3a3a3a'; hx.fillRect(0, 0, w, h); hx.globalAlpha = 0.6; hx.drawImage(soft, 0, 0, w, h); hx.globalAlpha = 0.55; hx.drawImage(white, 0, 0); hx.globalAlpha = 1;
  const grey = canvas(w, h), gx = grey.getContext('2d'); gx.fillStyle = '#808080'; gx.fillRect(0, 0, w, h); gx.globalCompositeOperation = 'luminosity'; gx.drawImage(img, 0, 0, w, h);
  hx.globalCompositeOperation = 'soft-light'; hx.drawImage(grey, 0, 0);
  const height = new THREE.CanvasTexture(hc);
  // Leading: a dark line wherever a mark meets the green
  const lc = canvas(W, H), lx = lc.getContext('2d'), ec = canvas(w, h), ex = ec.getContext('2d'), ed = ex.createImageData(w, h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, a = of[label[i]] >= 0 ? label[i] : 0; if (a && [i - 1, i + 1, i - w, i + w].some((j) => label[j] !== a)) { ed.data[i * 4] = 12; ed.data[i * 4 + 1] = 20; ed.data[i * 4 + 2] = 18; ed.data[i * 4 + 3] = 255; } }
  ex.putImageData(ed, 0, 0); lx.drawImage(ec, 0, 0, W, H);
  const ux = PW / w, uy = PH / h, pieces = marks.map((c) => {
    const x0 = Math.max(0, c.x0 - 2), x1 = Math.min(w, c.x1 + 3), y0 = Math.max(0, c.y0 - 2), y1 = Math.min(h, c.y1 + 3), geo = new THREE.PlaneGeometry((x1 - x0) * ux, (y1 - y0) * uy);
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([x0 / w, 1 - y0 / h, x1 / w, 1 - y0 / h, x0 / w, 1 - y1 / h, x1 / w, 1 - y1 / h], 2));
    const x = ((x0 + x1) / 2 / w - 0.5) * PW, y = (0.5 - (y0 + y1) / 2 / h) * PH, q = Math.hypot(x, y) || 1;
    return { geo, sheet: c.sheet, x, y, hh: (y1 - y0) * uy / 2, stroke: c.stem / c.area > 0.5, o: R() * TAU, rnd: R(), dx: x / q, dy: y / q, spin: R() < 0.5 ? -1 : 1, wait: R() * 0.7 };
  });
  return { full: texture(img), bg: texture(bg), sheetTex, height, lead: texture(lc), pieces };
}
const cutMats = (art, o = {}) => art.sheetTex.map((t) => paint(t, { alphaTest: 0.5, side: THREE.DoubleSide, ...o }));

/* ---------- 1. Cut-outs: the marks float off the page, after Matisse's paper cut-outs ---------- */
function cutout(g, R) {
  mound(g);
  const sheet = group(g, 0, 0.5, -0.55), cuts = []; sheet.rotation.x = -0.1; sheet.scale.setScalar(1.18);
  add(sheet, G.box(3.75, 3.5, 0.05, 0.02), mat('#f6f1e6', { roughness: 0.95 }), 0, CY - 0.02, 0);
  const ground = add(sheet, new THREE.PlaneGeometry(PW, PH), mat(INK.teal, { roughness: 0.95 }), 0, CY, 0.03, { cast: false });
  const wood = mat('#8a5a34', { roughness: 0.8 });
  add(sheet, G.box(3.95, 0.09, 0.22, 0.03), wood, 0, 0.0, 0.05);
  for (const q of [-1, 1]) add(sheet, G.cyl(0.045, 0.045, 3.9, 10), wood, q * 1.2, 1.75, -0.08, { r: [0, 0, q * -0.06] });
  add(sheet, G.cyl(0.045, 0.045, 3.6, 10), wood, 0, 1.55, -0.62, { r: [0.34, 0, 0] });
  const lights = swag(sheet, -1.84, 1.84, 3.56, 0.07);
  const sparks = bulbs(g, Array.from({ length: 14 }, () => [(R() * 2 - 1) * 2.4, 0.9 + R() * 3.4, 0.3 + R() * 1.2]), ['#fff3b0', INK.blush], 0.022);
  return {
    size: [5.5, 5.4], target: 2.5,
    ready(art) {
      ground.material = paint(art.bg); const mats = cutMats(art);
      // Olive strokes stay close to the paper, flowers come further forward
      for (const p of art.pieces) cuts.push({ ...p, m: add(sheet, p.geo, mats[p.sheet], p.x, CY + p.y, 0.035), z: p.stroke ? 0.07 + p.rnd * 0.16 : 0.3 + p.rnd * 0.8 });
    },
    update(t, s, k, age) {
      const beat = s.playing ? s.beat * Math.PI * 0.5 : t * 1.3; lights.twinkle(t, s.pulse * 0.4 + k); sparks.twinkle(t * 0.7, s.pulse * 0.3);
      for (const c of cuts) {
        // Lift off the page once, then sway; a tap scatters everything and lets it settle back
        const up = ease.back((age - c.wait) / 1.1), d = Math.max(0, k - c.wait * 0.25), far = c.stroke ? 0.3 : 1, bob = Math.sin(beat + c.o) * 0.035 * far;
        c.m.position.set(c.x + c.dx * d * 0.55 * far, CY + c.y + bob + c.dy * d * 0.45 * far, 0.035 + c.z * up + d * 0.7 * far);
        c.m.rotation.z = Math.sin(t * 0.8 + c.o) * 0.05 * far + d * d * TAU * c.spin * far;
        c.m.scale.setScalar(1 + (s.pulse * 0.06 + s.voice * 0.05 + Math.sin(d * Math.PI) * 0.25) * far);
      }
    },
  };
}

/* ---------- 2. Panorama: the drawing bends round you like Monet's Water Lilies rooms ---------- */
function panorama(g, R) {
  const Rr = 3.0, A = 1.3, wide = Rr * A, tall = wide * PH / PW, k0 = wide / PW, zc = Rr - 1.15, y0 = 0.62, cuts = [];
  const at = (a, r, y) => [r * Math.sin(a), y, zc - r * Math.cos(a)];
  const bend = (a0, a1, ya, yb, r, n = 48) => { const geo = new THREE.PlaneGeometry(1, 1, n, 1), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(lerp(a0, a1, uv.getX(i)), r, lerp(ya, yb, uv.getY(i)))); geo.computeVertexNormals(); return geo; };
  // A pale oval floor and a white curved wall, as in the museum
  add(g, G.cyl(2.75, 2.6, 0.3, 64), mat('#e9e4d8', { roughness: 0.9 }), 0, 0.15, 0.1, { s: [1, 1, 0.78] });
  const room = group(g, 0, 0.3, 0);
  add(room, bend(-A / 2 - 0.2, A / 2 + 0.2, 0, y0 + tall + 0.42, Rr + 0.05), mat('#f4efe4', { roughness: 0.95, side: THREE.DoubleSide }));
  const wall = add(room, bend(-A / 2, A / 2, y0, y0 + tall, Rr), mat(INK.teal, { roughness: 0.95 }), 0, 0, 0, { cast: false });
  for (const [ya, yb] of [[y0 - 0.05, y0], [y0 + tall, y0 + tall + 0.05]]) add(room, bend(-A / 2 - 0.012, A / 2 + 0.012, ya, yb, Rr - 0.02), metal(INK.gold, { roughness: 0.4 }));
  const n = 21, lights = bulbs(room, Array.from({ length: n }, (_, i) => { const f = i / (n - 1); return at(lerp(-A / 2 - 0.16, A / 2 + 0.16, f), Rr - 0.06, y0 + tall + 0.3 - Math.abs(Math.sin(f * Math.PI * 4)) * 0.1); }), FESTIVE, 0.05);
  return {
    size: [5.4, 5.3], target: 2.55,
    ready(art) {
      wall.material = paint(art.bg, { side: THREE.DoubleSide }); const mats = cutMats(art);
      for (const p of art.pieces) { const m = add(room, p.geo, mats[p.sheet]); m.scale.setScalar(k0); cuts.push({ ...p, m, a: (p.x / PW) * A, yy: y0 + tall / 2 + p.y * k0, z: p.stroke ? 0.08 + p.rnd * 0.2 : 0.35 + p.rnd * 1.25 }); }
    },
    update(t, s, k, age) {
      const beat = s.playing ? s.beat * Math.PI * 0.5 : t * 1.1; lights.twinkle(t, s.pulse * 0.4 + k);
      for (const c of cuts) {
        // The flowers drift like lilies on slow water; a tap sends them once round the room
        const up = ease.out((age - c.wait) / 1.6), far = c.stroke ? 0.25 : 1, d = Math.max(0, k - c.wait * 0.2), a = c.a + Math.sin(t * 0.35 + c.o) * 0.02 * far + ease.inOut(d) * 0.5 * c.spin * far * (1 - d) * 4;
        c.m.position.set(...at(a, Rr - 0.03 - c.z * up - Math.sin(d * Math.PI) * 0.4 * far, c.yy + Math.sin(beat + c.o) * 0.03 * far)); c.m.rotation.y = -a;
        c.m.scale.setScalar(k0 * (1 + (s.pulse * 0.05 + s.voice * 0.05) * far));
      }
    },
  };
}

/* ---------- 3. Gilded: thick paint in a gold frame with drifting gold leaf, after Klimt's flower gardens ---------- */
function gilded(g, R) {
  mound(g);
  const f = group(g, 0, 0.52, -0.5), gold = metal(INK.gold, { roughness: 0.32 }), deep = metal('#a8791f', { roughness: 0.45 }), bw = 0.34; f.rotation.x = -0.09; f.scale.setScalar(1.08);
  add(f, G.box(PW + bw * 2, bw, 0.2, 0.05), gold, 0, CY + PH / 2 + bw / 2, 0); add(f, G.box(PW + bw * 2, bw, 0.2, 0.05), gold, 0, CY - PH / 2 - bw / 2, 0);
  for (const q of [-1, 1]) add(f, G.box(bw, PH + 0.02, 0.2, 0.05), gold, q * (PW / 2 + bw / 2), CY, 0);
  add(f, G.box(PW + 0.1, PH + 0.1, 0.06, 0.01), deep, 0, CY, -0.03);
  // Beading round the frame and a boss on each corner
  const beads = []; for (let i = 0; i <= 26; i++) { const x = lerp(-PW / 2 - 0.1, PW / 2 + 0.1, i / 26), y = lerp(-PH / 2 - 0.1, PH / 2 + 0.1, i / 26); beads.push([x, CY + PH / 2 + bw / 2, 0.1], [x, CY - PH / 2 - bw / 2, 0.1], [-PW / 2 - bw / 2, CY + y, 0.1], [PW / 2 + bw / 2, CY + y, 0.1]); }
  const bead = new THREE.InstancedMesh(G.sphere(0.045, 12, 8), deep, beads.length), D = new THREE.Object3D(); beads.forEach((p, i) => { D.position.set(...p); D.updateMatrix(); bead.setMatrixAt(i, D.matrix); }); bead.castShadow = true; f.add(bead);
  for (const qx of [-1, 1]) for (const qy of [-1, 1]) add(f, G.sphere(0.17, 20, 14), gold, qx * (PW / 2 + bw / 2), CY + qy * (PH / 2 + bw / 2), 0.08, { s: [1, 1, 0.55] });
  const picture = add(f, new THREE.PlaneGeometry(PW, PH, 220, 204), mat(INK.teal), 0, CY, 0.04, { cast: false });
  const brass = metal('#b98b2e', { roughness: 0.4 });
  add(f, G.box(PW + 1.1, 0.09, 0.26, 0.03), brass, 0, CY - PH / 2 - bw - 0.05, 0.03);
  for (const q of [-1, 1]) add(f, G.cyl(0.04, 0.04, 4.6, 10), brass, q * 1.25, 1.95, -0.16, { r: [0, 0, q * -0.05] });
  add(f, G.cyl(0.04, 0.04, 4.0, 10), brass, 0, 1.7, -0.75, { r: [0.36, 0, 0] });
  const lights = swag(f, -PW / 2 - bw, PW / 2 + bw, CY + PH / 2 + bw + 0.16, 0.14);
  // Gold leaf, loose in the air in front of the picture
  const N = 80, leaf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.07), metal('#f1c64f', { roughness: 0.22, side: THREE.DoubleSide, emissive: '#7a5200', emissiveIntensity: 0.5 }), N); leaf.castShadow = true; g.add(leaf);
  const fl = Array.from({ length: N }, () => ({ x: (R() * 2 - 1) * 2.6, y: 0.7 + R() * 4.3, z: 0.1 + R() * 1.5, o: R() * TAU, v: 0.5 + R(), s: 0.5 + R() * 0.9 }));
  return {
    size: [5.6, 5.8], target: 2.6,
    ready(art) { picture.material = paint(art.full, { roughness: 0.5, displacementMap: art.height, displacementScale: 0.14, bumpMap: art.height, bumpScale: 1.5, emissiveIntensity: 0.16 }); },
    update(t, s, k, age) {
      lights.twinkle(t, s.pulse * 0.4 + k);
      // The paint swells with the music, and a tap throws the gold leaf up
      if (picture.material.displacementMap) picture.material.displacementScale = 0.14 * ease.out(age / 1.8) * (1 + s.pulse * 0.25 + s.voice * 0.2 + k * 0.5);
      fl.forEach((p, i) => {
        const y = ((p.y + t * 0.08 * p.v + k * k * 1.6 * p.v) % 4.4) + 0.6; D.position.set(p.x + Math.sin(t * 0.5 * p.v + p.o) * 0.18 * (1 + k * 2), y, p.z + Math.cos(t * 0.4 + p.o) * 0.1 + k * 0.5 * p.v);
        D.rotation.set(t * p.v * (0.8 + k * 5) + p.o, t * 0.7 * p.v + p.o, p.o); D.scale.setScalar(p.s * (1 + s.pulse * 0.3)); D.updateMatrix(); leaf.setMatrixAt(i, D.matrix);
      });
      leaf.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---------- 4. Toy theatre: the flowers as scenery flats behind a red curtain, like a Victorian paper theatre ---------- */
function theatre(g, R) {
  const st = group(g, 0, 0.0, -0.2), red = cloth('#b3202a'), gold = metal(INK.gold, { roughness: 0.35 }), wood = mat('#6b3f22', { roughness: 0.7 }), dark = mat('#07332c', { roughness: 1, side: THREE.DoubleSide }), cuts = [];
  const OW = PW, B = 0.62, zF = 0.95, zB = -1.05, cy = B + PH / 2; // the opening is exactly the size of the drawing
  add(st, G.box(OW + 1.5, B - 0.02, 2.9, 0.04), wood, 0, B / 2 - 0.01, -0.05);
  add(st, G.box(OW + 1.56, 0.1, 2.96, 0.03), gold, 0, B - 0.05, -0.05);
  // The box: backdrop, wings and roof
  const back = add(st, new THREE.PlaneGeometry(OW * 1.24, PH * 1.14), mat(INK.teal), 0, cy + 0.08, zB, { cast: false });
  for (const q of [-1, 1]) add(st, new THREE.PlaneGeometry(zF - zB, PH + 0.5), dark, q * (OW / 2 + 0.36), cy + 0.1, (zF + zB) / 2, { r: [0, -q * Math.PI / 2, 0] });
  add(st, new THREE.PlaneGeometry(OW + 0.74, zF - zB), dark, 0, B + PH + 0.34, (zF + zB) / 2, { r: [Math.PI / 2, 0, 0] });
  // The proscenium: columns, a beam, and curtains gathered to the sides
  for (const q of [-1, 1]) { add(st, G.box(0.36, PH + 0.3, 0.2, 0.04), mat('#f3ead6', { roughness: 0.6 }), q * (OW / 2 + 0.42), cy + 0.05, zF); add(st, G.box(0.46, 0.14, 0.26, 0.03), gold, q * (OW / 2 + 0.42), B + 0.07, zF); add(st, G.box(0.46, 0.14, 0.26, 0.03), gold, q * (OW / 2 + 0.42), B + PH + 0.2, zF); }
  add(st, G.box(OW + 1.5, 0.52, 0.24, 0.05), red, 0, B + PH + 0.53, zF); add(st, G.box(OW + 1.56, 0.08, 0.3, 0.03), gold, 0, B + PH + 0.82, zF);
  for (let i = 0; i < 7; i++) add(st, G.cyl(0.3, 0.3, 0.1, 24), red, lerp(-OW / 2 - 0.02, OW / 2 + 0.02, i / 6), B + PH + 0.3, zF - 0.02, { r: [Math.PI / 2, 0, 0], s: [1, 1, 0.75] });
  for (const q of [-1, 1]) for (let i = 0; i < 3; i++) add(st, G.cap(0.085, PH - 0.05), red, q * (OW / 2 + 0.18 - i * 0.02 + (i % 2) * 0.1), cy + 0.02, zF - 0.14 - i * 0.07);
  add(st, extrude(starShape(0.3, 0.13), 0.08, 0.02), metal('#f1c64f', { roughness: 0.25, emissive: '#7a5200', emissiveIntensity: 0.6 }), 0, B + PH + 1.12, zF);
  const foot = bulbs(st, Array.from({ length: 13 }, (_, i) => [lerp(-OW / 2 + 0.1, OW / 2 - 0.1, i / 12), B + 0.05, zF + 0.22]), FESTIVE, 0.055);
  // Five grooves for the scenery: what is lower in the drawing stands nearer the audience
  const lanes = [-0.78, -0.42, -0.06, 0.3, 0.62].map((z) => group(st, 0, 0, z));
  return {
    size: [5.6, 5.6], target: 2.45,
    ready(art) {
      back.material = paint(art.bg); const mats = cutMats(art);
      for (const p of art.pieces) { const lane = p.stroke ? 0 : Math.min(4, 1 + Math.floor((0.5 - p.y / PH) * 4 + (p.rnd - 0.5) * 0.9 + 0.05)), holder = group(lanes[Math.max(0, lane)], p.x, cy + p.y - p.hh, (p.rnd - 0.5) * 0.14); add(holder, p.geo, mats[p.sheet], 0, p.hh, 0); cuts.push({ ...p, holder, lane }); }
    },
    update(t, s, k, age) {
      const beat = s.playing ? s.beat * Math.PI * 0.5 : t * 1.2; foot.twinkle(t, s.pulse * 0.5 + k);
      // Each groove slides in from its own wing, rocks to the music, and runs off and back on a tap
      lanes.forEach((l, i) => { const side = i % 2 ? 1 : -1, come = 1 - ease.out((age - i * 0.22) / 1.3), off = Math.sin(Math.min(1, k * 1.15) * Math.PI); l.position.x = side * (come * 4.2 + off * 0.9) + Math.sin(beat * 0.5 + i * 1.3) * 0.05; });
      for (const c of cuts) { c.holder.rotation.z = Math.sin(beat + c.o) * (c.stroke ? 0.02 : 0.07) * (1 + s.pulse); c.holder.scale.setScalar(1 + (s.voice * 0.06 + s.pulse * 0.04) * (c.stroke ? 0 : 1)); }
    },
  };
}

/* ---------- 5. Museum: the drawing hung as a masterpiece in a red gallery, dressed for Christmas ---------- */
const parquet = () => canvasTex(512, 512, (c, w, h) => {
  const R = rng(5), tones = ['#a8743f', '#b07b45', '#a26e3a', '#b5814a', '#9c6936']; c.fillStyle = '#7a4d27'; c.fillRect(0, 0, w, h);
  // Herringbone: short oak blocks laid in zigzag rows
  const L = 64, B = 16; for (let row = -2; row < h / B + 4; row++) for (let col = -1; col < w / L + 2; col++) for (const q of [0, 1]) {
    c.save(); c.translate(col * L * 1.4142 + (q ? L * 0.7071 : 0), row * B * 1.4142 * 2 + (q ? 0 : 0)); c.rotate(q ? -Math.PI / 4 : Math.PI / 4); c.fillStyle = tones[(R() * tones.length) | 0]; c.fillRect(q ? -L : 0, 0, L - 1.5, B - 1.5); c.restore();
  }
}, { repeat: [1.6, 1.1] });
const damask = () => canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#7c1d2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a2533';
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 64 + (j % 2 ? 32 : 0), y = j * 64 + 32; c.beginPath(); c.moveTo(x, y - 26); c.quadraticCurveTo(x + 20, y, x, y + 26); c.quadraticCurveTo(x - 20, y, x, y - 26); c.fill(); c.beginPath(); c.arc(x, y - 30, 4, 0, TAU); c.fill(); }
}, { repeat: [5, 4] });
function view(g, R) {
  const trim = mat('#f1ead9', { roughness: 0.6 }), gilt = metal(INK.gold, { roughness: 0.32 }), deep = metal('#a8791f', { roughness: 0.45 }), oak = mat('#4a2a17', { roughness: 0.55 }), velvet = cloth('#a31c2a'), D = new THREE.Object3D(), cuts = [];
  const F = 0.3, W = 6.0, H = 6.4, T = 0.24, zf = T / 2, DADO = 0.78, bw = 0.42, fc = 1.12 + bw + PH / 2;
  add(g, G.box(W + 0.3, F, 3.6, 0.03), mat('#ffffff', { map: parquet(), roughness: 0.4 }), 0, F / 2, 0.5);
  const w = group(g, 0, F, -1.15);
  // The gallery wall: red damask over dark oak panelling, with a cream and gilt cornice
  add(w, G.box(W, H - DADO, T, 0.01), mat('#ffffff', { map: damask(), roughness: 0.95 }), 0, DADO + (H - DADO) / 2, 0);
  add(w, G.box(W, DADO, T + 0.06, 0.01), oak, 0, DADO / 2, 0); add(w, G.box(W + 0.04, 0.07, T + 0.14, 0.02), oak, 0, DADO, 0); add(w, G.box(W + 0.04, 0.2, T + 0.1, 0.02), oak, 0, 0.1, 0);
  for (let i = 0; i < 6; i++) add(w, G.box(0.78, 0.36, 0.03, 0.01), mat('#5a341d', { roughness: 0.5 }), lerp(-W / 2 + 0.55, W / 2 - 0.55, i / 5), 0.47, zf + 0.035);
  add(w, G.box(W + 0.16, 0.16, T + 0.24, 0.03), trim, 0, H - 0.08, 0.04); add(w, G.box(W + 0.06, 0.05, T + 0.12, 0.01), gilt, 0, H - 0.2, 0.02);
  const dent = new THREE.InstancedMesh(G.box(0.07, 0.07, 0.06, 0.008), trim, 48); for (let i = 0; i < 48; i++) { D.position.set(lerp(-W / 2 + 0.06, W / 2 - 0.06, i / 47), H - 0.28, zf + 0.04); D.updateMatrix(); dent.setMatrixAt(i, D.matrix); } w.add(dent);
  // The frame, after the French gilt frames that garden pictures by Monet hang in: a beaded sight edge, a flat
  // frieze, a hollow rising to a carved leaf band, and an ogee falling away to the wall, with leafy corners and centres
  const f = group(w, 0, fc, zf + 0.02), sy = PH / PW, prof = [[0, 0.02], [0, 0.07], [0.02, 0.09], [0.04, 0.07], [0.05, 0.06], [0.13, 0.085], [0.15, 0.1], [0.175, 0.125], [0.2, 0.165], [0.22, 0.2], [0.24, 0.235], [0.265, 0.252], [0.29, 0.252], [0.315, 0.235], [0.335, 0.2], [0.355, 0.16], [0.38, 0.13], [0.405, 0.105], [0.42, 0.08], [0.42, 0]];
  const ring = new THREE.LatheGeometry(prof.map(([d, hh]) => new THREE.Vector2((PW / 2 + d) * Math.SQRT2, hh)), 4, Math.PI / 4).toNonIndexed(); ring.computeVertexNormals();
  const aged = metal('#c99a35', { roughness: 0.38, side: THREE.DoubleSide }), moulding = add(f, ring, aged, 0, 0, 0, { r: [Math.PI / 2, 0, 0] }); moulding.scale.set(1, 1, sy);
  const leaves = [], lx = PW / 2 + 0.278, ly = PH / 2 + 0.278 * sy, leaf = (x, y, z, rz, sx = 1, k = 1) => leaves.push({ p: [x, y, z], r: [0, 0, rz], s: [0.085 * sx * k, 0.036 * k, 0.03 * k] });
  // The leaf band runs out from the middle of each side towards the corners
  for (let i = 0; i < 20; i++) { const u = (i + 0.5) / 20, t = (u - 0.5) * 2, dir = t < 0 ? Math.PI : 0, tilt = (i % 2 ? 0.45 : -0.45) * (t < 0 ? -1 : 1); for (const q of [-1, 1]) { leaf(t * (lx - 0.16), q * ly, 0.255, dir + tilt * q); leaf(q * lx, t * (ly - 0.16), 0.255, Math.PI / 2 + dir + tilt * -q); } }
  // Corners: a fan of five leaves over the mitre; centres: a small shell between two scrolls
  for (const qx of [-1, 1]) for (const qy of [-1, 1]) { const a0 = Math.atan2(qy, qx); for (const da of [-0.9, -0.45, 0, 0.45, 0.9]) leaf(qx * (lx - 0.02) - Math.cos(a0 + da) * 0.04, qy * (ly - 0.02) - Math.sin(a0 + da) * 0.04, 0.27 - Math.abs(da) * 0.03, a0 + da, 1.9 - Math.abs(da) * 0.5, 1.35); }
  for (const q of [-1, 1]) { for (const da of [-0.7, 0, 0.7]) { leaf(Math.sin(da) * 0.1, q * (ly + Math.cos(da) * 0.03), 0.275, q * Math.PI / 2 - da * q, 1.3, 1.2); leaf(q * (lx + Math.cos(da) * 0.03), Math.sin(da) * 0.1, 0.275, (q > 0 ? 0 : Math.PI) + da * q, 1.3, 1.2); } for (const e of [-1, 1]) { leaf(e * 0.3, q * ly, 0.27, e > 0 ? 0.25 * q : Math.PI - 0.25 * q, 1.7, 1.1); leaf(q * lx, e * 0.3, 0.27, Math.PI / 2 * e + 0.25 * -q * e, 1.7, 1.1); } }
  const carve = new THREE.InstancedMesh(G.sphere(1, 10, 8), aged, leaves.length); leaves.forEach((o, i) => { D.position.set(...o.p); D.rotation.set(...o.r); D.scale.set(...o.s); D.updateMatrix(); carve.setMatrixAt(i, D.matrix); }); carve.castShadow = true; f.add(carve);
  add(f, G.box(PW + 0.1, PH + 0.1, 0.04, 0.01), deep, 0, 0, 0.0);
  const picture = add(f, new THREE.PlaneGeometry(PW, PH, 220, 204), mat(INK.teal), 0, 0, 0.04, { cast: false });
  // A brass picture light over the frame, and a small brass plate beside it
  for (const q of [-1, 1]) add(f, G.cyl(0.014, 0.014, 0.5, 8), gilt, q * 0.5, PH / 2 + bw + 0.22, 0.3, { r: [0.9, 0, 0] });
  add(f, G.cyl(0.055, 0.055, 1.9, 16), gilt, 0, PH / 2 + bw + 0.36, 0.5, { r: [0, 0, Math.PI / 2] });
  const lampGlow = add(f, G.box(1.7, 0.02, 0.06, 0.005), new THREE.MeshBasicMaterial({ color: '#fff1c8' }), 0, PH / 2 + bw + 0.31, 0.5);
  const spot = new THREE.SpotLight('#ffe9c4', 0, 9, 0.62, 0.7, 1.2); spot.position.set(0, PH / 2 + 1.5, 2.6); spot.target = picture; f.add(spot);
  add(w, G.box(0.34, 0.2, 0.02, 0.005), gilt, PW / 2 + bw + 0.5, fc - PH / 2 + 0.2, zf + 0.012);
  // Brass posts and a velvet rope keep visitors at a polite distance
  const posts = [-2.35, -0.8, 0.8, 2.35], pz = 0.95, ph = 0.72;
  for (const x of posts) { add(g, G.cyl(0.16, 0.19, 0.04, 24), gilt, x, F + 0.02, pz); add(g, G.cyl(0.022, 0.022, ph, 12), gilt, x, F + ph / 2, pz); add(g, G.sphere(0.05, 14, 10), gilt, x, F + ph + 0.03, pz); }
  for (let i = 0; i < 3; i++) { const a = posts[i], b = posts[i + 1]; add(g, G.tube(Array.from({ length: 9 }, (_, j) => { const u = j / 8; return [lerp(a, b, u), F + ph - 0.05 - Math.sin(u * Math.PI) * 0.2, pz]; }), 0.028, 40), velvet); }
  // Christmas at the museum: an evergreen garland with red bows and lights, a tree and presents
  const fir = mat('#1c5a39', { roughness: 1 }), firs = [], bow = (parent, x, y, z, k = 1) => { const b = group(parent, x, y, z); b.scale.setScalar(k); for (const q of [-1, 1]) { add(b, G.sphere(0.09, 14, 10), velvet, q * 0.09, 0.01, 0, { s: [1, 0.62, 0.45], r: [0, 0, q * 0.3] }); add(b, G.box(0.06, 0.2, 0.02, 0.01), velvet, q * 0.05, -0.12, 0, { r: [0, 0, q * 0.3] }); } add(b, G.sphere(0.04, 10, 8), velvet, 0, 0, 0.02); };
  const gy = (u) => H - 0.42 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.24, gx = W / 2 - 0.12;
  for (let i = 0; i < 190; i++) { const u = R(); firs.push({ p: [lerp(-gx, gx, u) + (R() - 0.5) * 0.05, gy(u) + (R() - 0.5) * 0.12, zf + 0.1 + (R() - 0.5) * 0.08], s: 0.7 + R() * 0.7 }); }
  for (const u of [0, 1 / 3, 2 / 3, 1]) bow(w, lerp(-gx, gx, u), gy(u) + 0.02, zf + 0.2, 1.1);
  const tuft = new THREE.InstancedMesh(G.sphere(0.07, 8, 6), fir, firs.length); firs.forEach((o, i) => { D.position.set(...o.p); D.scale.setScalar(o.s); D.updateMatrix(); tuft.setMatrixAt(i, D.matrix); }); tuft.castShadow = true; w.add(tuft);
  const lights = bulbs(w, Array.from({ length: 31 }, (_, i) => { const u = i / 30; return [lerp(-gx, gx, u), gy(u) - 0.05, zf + 0.19]; }), FESTIVE, 0.045);
  for (const x of [posts[0], posts[3]]) bow(g, x, F + ph - 0.08, pz + 0.04, 0.8);
  const tg = group(g, -W / 2 + 0.55, F, 0.15); tg.scale.setScalar(1.45); miniTree(tg, 0, 0, 0, 1, '#1d6b4f', false);
  const tl = bulbs(tg, Array.from({ length: 30 }, (_, i) => { const u = i / 29, an = i * 2.4, r = 0.4 - u * 0.34; return [Math.cos(an) * r, 0.3 + u * 0.86, Math.sin(an) * r]; }), [...FESTIVE, INK.gold], 0.026);
  add(tg, extrude(starShape(0.11, 0.048), 0.03, 0.008), metal('#f1c64f', { roughness: 0.25, emissive: '#b07a00', emissiveIntensity: 0.9 }), 0, 1.3, 0);
  gift(g, 0.34, 0.26, 0.3, INK.cream, INK.red, -W / 2 + 1.25, F, 0.25, 0.4); gift(g, 0.4, 0.3, 0.34, '#0b5c49', INK.gold, W / 2 - 0.6, F, 0.05, -0.3); gift(g, 0.26, 0.22, 0.26, INK.blush, INK.red, W / 2 - 1.05, F, 0.3, 0.5);
  return {
    size: [6.5, 6.8], target: 3.4,
    ready(art) {
      picture.material = paint(art.full, { roughness: 0.5, displacementMap: art.height, displacementScale: 0, bumpMap: art.height, bumpScale: 1.5, emissiveIntensity: 0.14 });
      // The flowers also exist as loose cut-outs, hidden until a tap lets them out of the frame
      const mats = cutMats(art); for (const p of art.pieces) if (!p.stroke) { const m = add(f, p.geo, mats[p.sheet], p.x, p.y, 0.2); m.visible = false; cuts.push({ ...p, m }); }
    },
    update(t, s, k, age) {
      lights.twinkle(t, s.pulse * 0.4 + k); tl.twinkle(t, s.pulse * 0.6 + k);
      const on = ease.out(age / 2); spot.intensity = on * (11 + s.pulse * 3); lampGlow.material.color.set('#fff1c8').multiplyScalar(0.3 + on * (1.1 + s.pulse * 0.3));
      // Thick paint that swells with the music; a tap sends the blossoms flying out of the picture and back
      if (picture.material.displacementMap) picture.material.displacementScale = 0.13 * on * (1 + s.pulse * 0.25 + s.voice * 0.2);
      for (const c of cuts) { const d = Math.max(0, k - c.wait * 0.2), fly = Math.sin(Math.min(1, d * 1.15) * Math.PI); c.m.visible = d > 0.01; if (!c.m.visible) continue; c.m.position.set(c.x + c.dx * fly * 0.9 + Math.sin(t * 2 + c.o) * 0.05 * fly, c.y + c.dy * fly * 0.6 + fly * 0.25, 0.2 + fly * (0.5 + c.rnd * 1.3)); c.m.rotation.z = fly * c.spin * (0.6 + c.rnd); c.m.scale.setScalar(1 + fly * 0.35); }
    },
  };
}

export const LOOKS = { cutout, panorama, gilded, theatre, view };

export default function garden() {
  const g = new THREE.Group(), R = rng(21), hop = spring(0.55), pick = typeof location === 'undefined' ? '' : new URLSearchParams(location.search).get('look');
  // The scene is the picture tree; the other looks stay reachable with ?look= for comparison
  if (MOCKS[pick] || !LOOKS[pick]) { const v = (MOCKS[pick] || MOCKS.tree)(g, R); return { group: g, size: v.size, target: v.target, poke: (ray) => { hop.kick(); v.next(ray); }, update(t, dt, s) { v.update(t, s, hop.step(dt), dt); } }; }
  const v = (LOOKS[pick] || view)(g, R), img = new Image(); let born = -1, art = false;
  img.onload = () => { v.ready(cutArt(img, R)); art = true; };
  img.src = '/scenes/garden-art.jpg';
  return {
    group: g, size: v.size, target: v.target,
    poke: () => hop.kick(),
    update(t, dt, s) { if (art && born < 0) born = t; v.update(t, s, hop.step(dt), art ? t - born : -1); },
  };
}
