import { THREE, G, TAU, add, group, mat, gloss, metal, cloth, glow, snowMat, instances, spring, rng, canvasTex } from './kit.js';

export default function disco() {
  const g = new THREE.Group(), R = rng(21), jump = spring(0.6);
  const neon = ['#ff3f93', '#ffe14d', '#5ef0c8', '#7a5cff', '#ff8a3c'];
  // Light-up dance floor
  add(g, G.cyl(2.4, 2.48, 0.26, 8), gloss('#1a0838'), 0, 0.13, 0, { r: [0, Math.PI / 8, 0] });
  const tiles = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (Math.hypot(i, j) < 4.75) tiles.push({ p: [i * 0.44, 0.275, j * 0.44], c: neon[(i * 2 + j + 40) % 5], i, j });
  const floor = instances(g, G.box(0.4, 0.06, 0.4, 0.03), new THREE.MeshBasicMaterial(), tiles, { cast: false, receive: false });
  add(g, G.torus(2.36, 0.03, TAU, 8), glow('#ff3f93', 2.2), 0, 0.26, 0, { r: [Math.PI / 2, 0, Math.PI / 8] });

  // Snowman
  const sm = group(g, 0, 0.3, 0.1), snow = snowMat({ color: '#dcd6ec' }), coal = gloss('#1b1426');
  add(sm, G.sphere(0.82, 48, 32), snow, 0, 0.7, 0, { s: [1, 0.92, 1] });
  const torso = group(sm, 0, 1.25, 0); add(torso, G.sphere(0.6, 48, 32), snow, 0, 0.4, 0);
  for (const y of [0.22, 0.44, 0.64]) add(torso, G.sphere(0.055), coal, 0, y, 0.58 - Math.abs(y - 0.42) * 0.35);
  const head = group(torso, 0, 1.12, 0); add(head, G.sphere(0.46, 48, 32), snow, 0, 0.16, 0);
  add(head, G.cone(0.075, 0.42, 20), mat('#ff8a3c'), 0, 0.13, 0.62, { r: [Math.PI / 2, 0, 0] });
  // Star shades
  const lens = gloss('#ff3f93', { roughness: 0.08, metalness: 0.4 });
  for (const q of [-1, 1]) { const l = add(head, new THREE.ExtrudeGeometry(star(0.2, 0.115), { depth: 0.04, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 3 }), lens, q * 0.2, 0.27, 0.4); l.rotation.y = q * 0.32; }
  add(head, G.box(0.14, 0.04, 0.04, 0.015), lens, 0, 0.28, 0.46);
  add(head, G.torus(0.15, 0.02, Math.PI * 0.8, 24), coal, 0, 0.06, 0.45, { r: [0.35, 0, Math.PI * 1.1] });
  const mouth = add(head, G.sphere(0.09, 20, 14), mat('#5a1030'), 0, -0.08, 0.385, { s: [1.2, 0.01, 0.4] });
  // Headphones and scarf
  const hp = gloss('#5ef0c8'); add(head, G.torus(0.5, 0.045, Math.PI, 40), hp, 0, 0.2, 0);
  for (const q of [-1, 1]) { add(head, G.cyl(0.17, 0.17, 0.13, 28), hp, q * 0.48, 0.17, 0, { r: [0, 0, Math.PI / 2] }); add(head, G.torus(0.13, 0.045, TAU, 24), coal, q * 0.42, 0.17, 0, { r: [0, Math.PI / 2, 0] }); }
  const sc = cloth('#ffe14d'); add(torso, G.torus(0.42, 0.11, TAU, 40), sc, 0, 0.86, 0, { r: [Math.PI / 2, 0, 0], s: [1, 1, 0.9] }); const tail = group(torso, 0.26, 0.82, 0.44); add(tail, G.box(0.2, 0.58, 0.08, 0.04), sc, 0, -0.28, 0.1, { r: [-0.3, 0, 0] });
  // Stick arms with mittens
  const arm = (q) => { const a = group(torso, q * 0.5, 0.55, 0); add(a, G.tube([[0, 0, 0], [q * 0.28, 0.1, 0.04], [q * 0.55, 0.32, 0.06]], 0.035, 24), mat('#6b3d22')); const m = group(a, q * 0.6, 0.4, 0.06); add(m, G.sphere(0.13), cloth('#ff3f93'), 0, 0.03, 0, { s: [1, 1.15, 0.7] }); add(m, G.sphere(0.06), cloth('#ff3f93'), -q * 0.11, 0, 0.02); return a; };
  const al = arm(-1), ar = arm(1);

  // Speakers
  const cones = [];
  for (const q of [-1, 1]) { const s = group(g, q * 1.6, 0.3, -0.75); s.rotation.y = -q * 0.45; add(s, G.box(0.78, 1.5, 0.6, 0.06), gloss('#2b0f5c'), 0, 0.75, 0); for (const [y, r] of [[0.46, 0.27], [1.06, 0.19]]) { add(s, G.torus(r, 0.035, TAU, 36), glow(q < 0 ? '#5ef0c8' : '#ffe14d', 1.8), 0, y, 0.31); const c = add(s, G.cone(r * 0.95, 0.16, 32), mat('#150627'), 0, y, 0.27, { r: [-Math.PI / 2, 0, 0] }); cones.push(add(s, G.sphere(r * 0.4), metal('#d9c7ff'), 0, y, 0.3)); c.castShadow = false; } }
  // Giant records leaning at the front corners
  const rec = canvasTex(256, 256, (c) => { c.fillStyle = '#17101f'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(255,255,255,.13)'; for (let r = 50; r < 124; r += 6) { c.beginPath(); c.arc(128, 128, r, 0, TAU); c.stroke(); } c.fillStyle = '#ff3f93'; c.beginPath(); c.arc(128, 128, 44, 0, TAU); c.fill(); c.fillStyle = '#ffe14d'; c.fillRect(120, 88, 16, 34); });
  const discs = [-1, 1].map((q) => { const m = gloss('#ffffff', { map: rec }); return add(g, new THREE.CylinderGeometry(0.42, 0.42, 0.03, 48), [gloss('#17101f'), m, m], q * 1.45, 0.75 + 0, 0.95, { r: [Math.PI / 2 - 0.25, 0, 0], cast: true, receive: true }); });

  // Mirror ball
  const mb = group(g, 0, 4.35, -0.35), facets = []; for (let i = 1; i < 15; i++) { const ph = (i / 15) * Math.PI, n = Math.round(26 * Math.sin(ph)); for (let j = 0; j < n; j++) { const th = (j / n) * TAU, o = new THREE.Object3D(); o.position.setFromSphericalCoords(0.5, ph, th); o.lookAt(0, 0, 0); facets.push({ p: o.position.toArray(), q: o.quaternion.clone(), c: ['#ffffff', '#e8dcff', '#ffd9ef', '#d9fff5'][(i * 3 + j) % 4] }); } }
  add(mb, G.sphere(0.485), mat('#3a2a55')); instances(mb, new THREE.BoxGeometry(0.098, 0.092, 0.02), metal('#ffffff', { roughness: 0.06, envMapIntensity: 2.2 }), facets); add(mb, G.cyl(0.012, 0.012, 3, 8), metal('#cbb8ff'), 0, 2, 0);

  // Light beams
  const beamM = (c) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, k: { value: 0.3 } },
    vertexShader: 'varying float h; varying vec3 n; varying vec3 v; void main(){ h=uv.y; vec4 p=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-p.xyz; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'uniform vec3 c; uniform float k; varying float h; varying vec3 n; varying vec3 v; void main(){ float e=pow(abs(dot(normalize(n),normalize(v))),1.6); gl_FragColor=vec4(c*k*e*h*h,1.); }' });
  const beams = neon.slice(0, 4).map((c, i) => { const p = group(g, 0, 4.35, -0.35), cg = new THREE.ConeGeometry(0.75, 4.6, 40, 1, true); cg.translate(0, -2.3, 0); const m = new THREE.Mesh(cg, beamM(c)); m.renderOrder = 5; p.add(m); p.userData.o = (i / 4) * TAU; return p; });
  const spots = ['#ff3f93', '#5ef0c8'].map((c, i) => { const l = new THREE.PointLight(c, 5, 6, 1.5); l.position.set(i ? 1.9 : -1.9, 2.3, 1.4); g.add(l); return l; });

  // Spots of light sliding round the room
  const dots = instances(g, new THREE.CircleGeometry(0.07, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), Array.from({ length: 70 }, () => { const a = R() * TAU, y = 0.4 + R() * 5, o = new THREE.Object3D(); o.position.set(Math.cos(a) * 4, y, Math.sin(a) * 4); o.lookAt(0, y, 0); return { p: o.position.toArray(), q: o.quaternion.clone(), s: 0.45 + R() * 0.7, c: neon[(R() * 5) | 0] }; }), { cast: false, receive: false });

  const C = new THREE.Color();
  return {
    group: g, size: [5.2, 5.2], target: 2.4,
    poke: () => jump.kick(),
    update(t, dt, s) {
      const k = jump.step(dt), b = s.playing ? s.beat : t * 1.7, sw = Math.sin(b * Math.PI), step = Math.floor(b);
      tiles.forEach((q, i) => { const on = (q.i * 3 + q.j * 5 + step * 2 + 60) % 4; C.set(neon[(q.i * 2 + q.j + step + 45) % 5]).multiplyScalar(on === 0 ? 1.35 + s.pulse * 0.7 : on === 1 ? 0.75 : 0.34); floor.setColorAt(i, C); }); floor.instanceColor.needsUpdate = true;
      sm.rotation.y = sw * 0.16 + k * k * TAU * 2; sm.position.y = 0.3 + Math.abs(Math.sin(k * 9.4)) * k * 1.0; sm.scale.set(1 + s.pulse * 0.03, 1 - s.pulse * 0.045, 1 + s.pulse * 0.03);
      torso.rotation.z = sw * 0.11; head.rotation.z = -sw * 0.16; head.rotation.x = s.pulse * 0.12;
      al.rotation.z = sw * 0.5 - 0.1 - k; ar.rotation.z = sw * 0.5 + 0.1 + k; tail.rotation.z = -sw * 0.3;
      mouth.scale.y = 0.01 + s.voice * 1.3;
      cones.forEach((c) => c.scale.setScalar(1 + s.pulse * 0.28)); discs.forEach((d) => d.rotateY(dt * 3));
      mb.rotation.y = t * 0.6; dots.rotation.y = -t * 0.25;
      beams.forEach((p, i) => { const q = p.userData.o + t * 0.5; p.rotation.set(Math.cos(q) * 0.55, 0, Math.sin(q) * 0.55); p.children[0].material.uniforms.k.value = 0.09 + s.pulse * 0.12 + k * 0.15; });
      spots.forEach((l, i) => { l.intensity = 4 + (step % 2 === i ? s.pulse * 9 : 0); });
    },
  };
}
function star(R, r) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + Math.PI / 2, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; }
