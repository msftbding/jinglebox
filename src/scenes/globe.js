import { THREE, G, TAU, add, group, mat, gloss, metal, glow, snowMat, miniTree, spring, rng, extrude, instances } from './kit.js';

export function cottage(parent, x, y, z, ry, s, wall, roof, winK = 2.2) {
  const g = group(parent, x, y, z); g.rotation.y = ry; g.scale.setScalar(s);
  const sh = new THREE.Shape(); sh.moveTo(-0.4, 0); sh.lineTo(0.4, 0); sh.lineTo(0.4, 0.5); sh.lineTo(0, 0.95); sh.lineTo(-0.4, 0.5); sh.closePath();
  add(g, extrude(sh, 0.9, 0.015), mat(wall), 0, 0, 0);
  for (const q of [-1, 1]) {
    add(g, G.box(0.72, 0.06, 1.12, 0.02), mat(roof), q * 0.24, 0.76, 0, { r: [0, 0, -q * 0.845] });
    add(g, G.box(0.66, 0.1, 1.16, 0.05), snowMat(), q * 0.23, 0.835, 0, { r: [0, 0, -q * 0.845] });
  }
  add(g, G.box(0.14, 0.42, 0.14, 0.02), mat('#8d4a3a'), 0.24, 0.98, -0.22);
  add(g, G.box(0.18, 0.07, 0.18, 0.03), snowMat(), 0.24, 1.2, -0.22);
  add(g, G.box(0.19, 0.32, 0.04, 0.02), mat('#6b2a1d'), 0, 0.16, 0.47);
  const w = glow('#ffc45e', winK);
  for (const [a, b] of [[-0.24, 0.3], [0.24, 0.3], [0, 0.6]]) add(g, G.box(0.14, 0.15, 0.02, 0.01), w, a, b, 0.472);
  for (const q of [-1, 1]) for (const zz of [-0.22, 0.2]) add(g, G.box(0.02, 0.16, 0.15, 0.008), w, q * 0.42, 0.28, zz);
  return g;
}

export default function globe() {
  const g = new THREE.Group(), R = rng(3), shake = spring(0.28);
  const walnut = gloss('#6d2c1f', { roughness: 0.35 }), gold = metal('#f0b54a');
  const prof = [[0, 0], [1.75, 0], [1.78, 0.1], [1.62, 0.2], [1.5, 0.42], [1.44, 0.6], [1.5, 0.7], [1.42, 0.78], [0, 0.78]].map((p) => new THREE.Vector2(...p));
  add(g, new THREE.LatheGeometry(prof, 72), walnut);
  add(g, G.torus(1.48, 0.05, TAU, 96), gold, 0, 0.7, 0, { r: [Math.PI / 2, 0, 0] });
  add(g, G.torus(1.72, 0.04, TAU, 96), gold, 0, 0.1, 0, { r: [Math.PI / 2, 0, 0] });
  instances(g, G.sphere(0.05, 14, 10), gold, Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * TAU; return { p: [Math.cos(a) * 1.53, 0.4, Math.sin(a) * 1.53] }; }));

  const ball = group(g, 0, 2.42, 0), r = 1.92;
  // Village on a snowy mound that fills the bottom of the glass
  const hill = add(ball, new THREE.SphereGeometry(r * 0.985, 64, 24, 0, TAU, Math.PI * 0.66, Math.PI * 0.34), snowMat({ side: THREE.DoubleSide }));
  hill.castShadow = false;
  const gy = r * 0.985 * Math.cos(Math.PI * 0.66);
  add(ball, G.sphere(1.68, 48, 24), snowMat(), 0, gy - 0.02, 0, { s: [1, 0.16, 1], cast: false });
  const on = (x, z) => gy - 0.04 + 0.27 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / 2.82));
  const put = (x, z, ry, s, w, rf) => cottage(ball, x, on(x, z) - 0.03, z, ry, s, w, rf);
  put(-0.72, 0.25, 0.5, 0.82, '#e0574a', '#5a2a2a'); put(0.78, 0.2, -0.5, 0.76, '#f0c46c', '#7b2d2d'); put(0.1, -0.75, 0.1, 0.8, '#4a7fc9', '#24365e');
  // Church with a spire
  const ch = group(ball, -0.05, on(0, -0.1), -0.12);
  add(ch, G.box(0.42, 1.0, 0.42, 0.02), mat('#fff3df'), 0, 0.5, 0);
  add(ch, G.cone(0.4, 0.85, 4), mat('#b8323a'), 0, 1.41, 0, { r: [0, Math.PI / 4, 0] });
  add(ch, G.sphere(0.06), glow('#ffd77a', 3), 0, 1.87, 0);
  add(ch, G.cyl(0.1, 0.1, 0.03, 20), glow('#ffc45e', 2.2), 0, 0.72, 0.215, { r: [Math.PI / 2, 0, 0] });
  add(ch, G.box(0.16, 0.3, 0.03, 0.02), mat('#7b3a24'), 0, 0.17, 0.215);
  for (const [x, z, s] of [[-1.15, -0.35, 0.72], [1.12, -0.42, 0.8], [-0.62, -0.85, 0.9], [0.78, -0.82, 0.7], [0.38, 0.98, 0.5], [-0.3, 1.1, 0.42], [1.3, 0.3, 0.45]]) miniTree(ball, x, on(x, z) - 0.03, z, s);
  const lamp = new THREE.PointLight('#ffb655', 2, 4, 1.6); lamp.position.set(0, 0.35, 0.8); ball.add(lamp);

  // Snow swirling inside the glass
  const N = 520, P = new Float32Array(N * 3), V = [];
  for (let i = 0; i < N; i++) { const a = R() * TAU, u = R() * 2 - 1, q = 1.75 * Math.cbrt(R()); P.set([Math.cos(a) * Math.sqrt(1 - u * u) * q, u * q, Math.sin(a) * Math.sqrt(1 - u * u) * q], i * 3); V.push({ f: 0.12 + R() * 0.2, w: R() * TAU }); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const flakes = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.045, transparent: true, opacity: 0.95, depthWrite: false, map: softDot(), alphaTest: 0.02 }));
  flakes.frustumCulled = false; ball.add(flakes);

  const glass = add(ball, G.sphere(r, 64, 48), new THREE.MeshPhysicalMaterial({ color: '#cfe0ff', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.1, envMapIntensity: 1.2, clearcoat: 1, depthWrite: false }), 0, 0, 0, { cast: false, receive: false });
  glass.renderOrder = 3;
  const rim = add(ball, G.sphere(r * 1.004, 64, 48), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); n = normalMatrix*normal; v = -p.xyz; gl_Position = projectionMatrix*p; }',
    fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ vec3 N=normalize(n); float f = pow(1.-abs(dot(N,normalize(v))),2.6); float s = smoothstep(.955,.99,dot(N,normalize(vec3(-.55,.62,.6)))); gl_FragColor = vec4(vec3(.62,.78,1.)*f*.55 + s*.4, 1.); }',
  }), 0, 0, 0, { cast: false, receive: false });
  rim.renderOrder = 4;

  return {
    group: g, size: [4.6, 4.6], target: 2.1, lift: 0,
    poke: () => shake.kick(),
    update(t, dt, s) {
      const k = shake.step(dt), stir = k * k;
      ball.rotation.y = Math.sin(t * 0.12) * 0.25;
      g.rotation.z = Math.sin(t * 22) * 0.05 * Math.max(0, k * 3 - 2); this.lift = Math.abs(Math.sin(t * 14)) * 0.12 * Math.max(0, k * 3 - 2);
      for (let i = 0; i < N; i++) {
        let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const v = V[i], w = 0.25 + stir * 3.4;
        const c = Math.cos(w * dt), q = Math.sin(w * dt); [x, z] = [x * c - z * q, x * q + z * c];
        y += dt * (-v.f + stir * 2.6 * Math.sin(t * 2 + v.w)); x += Math.sin(t + v.w) * dt * 0.06;
        const d = Math.hypot(x, y, z);
        if (d > 1.82) { x *= 1.82 / d; y *= 1.82 / d; z *= 1.82 / d; }
        if (y < gy + 0.12) { const a = R() * TAU, m = R() * 1.0; y = 1.45 - m * 0.4; x = Math.cos(a) * m; z = Math.sin(a) * m; }
        P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
      }
      pg.attributes.position.needsUpdate = true;
      lamp.intensity = 1.6 + Math.sin(t * 5) * 0.15 + s.pulse * 1.2;
    },
  };
}
let dot;
export function softDot() {
  if (!dot) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, '#fff'); q.addColorStop(0.5, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64);
    dot = new THREE.CanvasTexture(c); dot.dispose = () => {}; // shared for the life of the page
  }
  return dot;
}
