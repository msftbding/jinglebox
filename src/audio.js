// Every carol here is in the public domain and is played note by note in the browser.
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => { const m = /^([A-G])(#|b)?(\d)$/.exec(s); return 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const CH = { C: [0, 4, 7], F: [5, 9, 12], G: [7, 11, 14], Am: [9, 12, 16], Dm: [2, 5, 9], Em: [4, 7, 11], E: [4, 8, 11], D: [2, 6, 9], G7: [7, 11, 17] };
// "E5:1" is a note and its length in beats; "-" is a rest. Chords are one per bar, or two halves joined with "/".
const jingle = { notes: 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4', chords: 'C C C C F C D G C C C C F C G7 C' };
const SONGS = {
  jingle: { ...jingle, bpm: 176, bar: 4, style: 'sleigh' },
  disco: { ...jingle, bpm: 122, bar: 4, style: 'disco' },
  wish: { bpm: 150, bar: 3, style: 'box', pickup: 1, notes: 'G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 G4:1 C5:1 C5:1 C5:1 B4:2 B4:1 C5:1 B4:1 A4:1 G4:2 D5:1 E5:1 D5:1 C5:1 G5:1 G4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2', chords: 'C F D G E Am Dm/G C C G Am G C C Dm/G C' },
  halls: { bpm: 158, bar: 4, style: 'choir', notes: 'G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2 G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2 D5:1.5 E5:.5 F5:1 D5:1 E5:1.5 F5:.5 G5:1 D5:1 E5:.5 F#5:.5 G5:1 A5:.5 B5:.5 C6:1 B5:1 A5:1 G5:2 G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 E5:1 D5:1 C5:2', chords: 'C C G/C G/C C C G/C G/C G C/G C/D D/G C C F/C G/C' },
  tannenbaum: { bpm: 104, bar: 3, style: 'box', pickup: 0.5, notes: 'G4:.5 C5:.75 C5:.25 C5:1.5 D5:.5 E5:.75 E5:.25 E5:1.5 E5:.5 D5:.5 E5:.5 F5:1 B4:1 D5:1 C5:1 -:.5 G4:.5 C5:.75 C5:.25 C5:1.5 D5:.5 E5:.75 E5:.25 E5:1.5 E5:.5 D5:.5 E5:.5 F5:1 B4:1 D5:1 C5:1 -:.5 G5:.5 G5:.5 E5:.5 A5:1.5 G5:.5 G5:.5 F5:.5 F5:1.5 F5:.5 F5:.5 D5:.5 G5:1.5 F5:.5 F5:.5 E5:.5 E5:1.5 G4:.5 C5:.75 C5:.25 C5:1.5 D5:.5 E5:.75 E5:.25 E5:1.5 E5:.5 D5:.5 E5:.5 F5:1 B4:1 D5:1 C5:1.5', chords: 'C Am Dm/G C C Am Dm/G C C Dm G7 C C Am Dm/G C' },
  silent: { bpm: 84, bar: 3, style: 'soft', notes: 'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:.5 D4:1 C4:3 -:3', chords: 'C C C C G G C C F F C C F F C C G G7 C C C G7 C C' },
};
export function parse(id) {
  const s = SONGS[id], ev = []; let b = 0;
  for (const n of s.notes.split(' ')) { const [p, d] = n.split(':'), len = +d; if (p !== '-') ev.push({ b, len, m: midi(p) }); b += len; }
  const chords = []; s.chords.split(' ').forEach((c, i) => { const h = c.split('/'), at = (s.pickup || 0) + i * s.bar; h.forEach((x, k) => chords.push({ b: at + (k && (s.bar === 3 ? 2 : 2)), len: h.length > 1 ? (k ? s.bar - 2 : 2) : s.bar, n: CH[x], name: x })); });
  // A pickup shares its bar with the shortened last bar, so loops stay in time
  return { ...s, events: ev, chordEvents: chords, beats: chords.length ? s.chords.split(' ').length * s.bar : b, total: b };
}

export class Sound {
  constructor() { this.voiceLevel = 0; this.pulse = 0; this.beat = 0; this.playing = false; this.muted = false; }
  unlock() {
    // On iPhones this lets the card be heard even when the ring switch is on silent, like a video would be
    try { navigator.audioSession.type = 'playback'; } catch {}
    if (!this.ctx) {
      const c = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
      this.out = c.createGain(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; this.out.connect(comp).connect(c.destination);
      this.music = c.createGain(); this.music.gain.value = 0.0001; this.music.connect(this.out);
      this.rev = c.createConvolver(); const L = c.sampleRate * 2.2, ir = c.createBuffer(2, L, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3.2; } this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.34; this.rev.connect(rg).connect(this.music);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.an = c.createAnalyser(); this.an.fftSize = 512; this.an.connect(this.out); this.buf = new Uint8Array(512);
    }
    this.ctx.resume?.(); return this.ctx;
  }
  setMuted(m) { this.muted = m; if (this.out) this.out.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.03); if (m) globalThis.speechSynthesis?.cancel?.(); }
  #tone(t, f, len, { type = 'sine', g = 0.2, a = 0.005, d = len, lp, wet = 0.4, det = 0 }) {
    const c = this.ctx, o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det;
    e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    let n = o; if (lp) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(lp, t); q.frequency.exponentialRampToValueAtTime(Math.max(200, lp * 0.3), t + d); o.connect(q); n = q; }
    n.connect(e); e.connect(this.music); if (wet) { const w = c.createGain(); w.gain.value = wet; e.connect(w).connect(this.rev); } o.start(t); o.stop(t + a + d + 0.05);
  }
  #hiss(t, d, g, f, type = 'highpass', wet = 0.1) { const c = this.ctx, s = c.createBufferSource(), q = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.noise; q.type = type; q.frequency.value = f; q.Q.value = 1.2; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(q).connect(e).connect(this.music); if (wet) e.connect(this.rev); s.start(t, Math.random() * 0.5, d + 0.05); }
  #bell(t, m, g = 0.2, d = 1.6) { const f = hz(m); this.#tone(t, f, 0, { g, d, wet: 0.7 }); this.#tone(t, f * 3.01, 0, { g: g * 0.28, d: d * 0.45, wet: 0.5 }); this.#tone(t, f * 6.2, 0, { g: g * 0.1, d: d * 0.16, wet: 0.3 }); }
  #kick(t) { const c = this.ctx, o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11); e.gain.setValueAtTime(0.6, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(e).connect(this.music); o.start(t); o.stop(t + 0.32); }
  #schedule(song, base, from, to) {
    const sp = 60 / song.bpm, T = (b) => base + b * sp, st = song.style, inR = (b) => b >= from && b < to;
    for (const e of song.events) if (inR(e.b)) {
      const t = T(e.b), L = e.len * sp;
      if (st === 'disco') { this.#tone(t, hz(e.m), L, { type: 'sawtooth', g: 0.1, d: L * 0.95, lp: 3600, wet: 0.35 }); this.#tone(t, hz(e.m), L, { type: 'square', g: 0.05, d: L * 0.8, lp: 2400, det: 9 }); this.#bell(t, e.m + 12, 0.05, 0.5); }
      else if (st === 'choir') { for (const [iv, g] of [[0, 0.13], [-12, 0.07]]) { this.#tone(t, hz(e.m + iv), L, { type: 'triangle', g, a: 0.04, d: L * 1.15, wet: 0.8, det: -5 }); this.#tone(t, hz(e.m + iv), L, { type: 'sine', g, a: 0.05, d: L * 1.2, wet: 0.8, det: 6 }); } this.#bell(t, e.m + 12, 0.045, 0.7); }
      else if (st === 'soft') { this.#bell(t, e.m + 12, 0.15, 2.6); this.#tone(t, hz(e.m), L, { type: 'triangle', g: 0.09, a: 0.07, d: L * 1.3, wet: 0.8 }); }
      else { this.#bell(t, e.m + (st === 'box' ? 12 : 0), 0.2, st === 'box' ? 1.9 : 1.1); if (st === 'sleigh') this.#bell(t, e.m + 12, 0.07, 0.7); }
    }
    for (const c of song.chordEvents) if (inR(c.b)) {
      const t = T(c.b), L = c.len * sp, pad = st === 'soft' || st === 'choir' ? 0.035 : 0.017;
      for (const n of c.n) this.#tone(t, hz(48 + n), L, { type: 'sawtooth', g: pad, a: L * 0.25, d: L * 0.95, lp: 900, wet: 0.5 });
      for (let k = 0; k < c.len; k++) {
        const q = T(c.b + k);
        if (st === 'disco') { for (const h of [0, 0.5]) this.#tone(q + h * sp, hz(36 + c.n[0] + (h ? 12 : 0)), 0.2, { type: 'sawtooth', g: 0.2, d: 0.2, lp: 700, wet: 0 }); for (const n of c.n) this.#tone(q + 0.5 * sp, hz(60 + n), 0.1, { type: 'sawtooth', g: 0.035, d: 0.13, lp: 3200, wet: 0.3 }); }
        else if (k === 0) this.#tone(q, hz(36 + c.n[0]), L, { type: 'triangle', g: 0.2, d: Math.min(L, 1.1), lp: 900, wet: 0.1 });
        else for (const n of c.n.slice(1)) this.#tone(q, hz(60 + n), 0.3, { type: 'triangle', g: st === 'soft' ? 0.03 : 0.05, d: 0.4, wet: 0.4 });
      }
    }
    for (let b = Math.ceil(from * 2) / 2; b < to; b += 0.5) { const t = T(b), whole = b % 1 === 0, r = b - (song.pickup || 0);
      if (st === 'disco') { if (whole) this.#kick(t); else this.#hiss(t, 0.09, 0.11, 8000); if (whole && b % 2 === 1) this.#hiss(t, 0.16, 0.2, 1800, 'bandpass', 0.4); }
      else if (st === 'sleigh' && b >= 0) this.#hiss(t, whole ? 0.12 : 0.06, whole ? 0.085 : 0.04, 6800, 'bandpass');
      else if (st === 'box' && whole && r >= 0 && r % 3 === 0) this.#hiss(t, 0.1, 0.03, 7000, 'bandpass');
      else if (st === 'choir' && whole) this.#hiss(t, 0.1, b % 2 ? 0.055 : 0.03, 6800, 'bandpass'); }
  }
  play(id, volume = 0.75) {
    this.unlock(); this.stop(0.05); const song = parse(id), c = this.ctx, start = c.currentTime + 0.12, sp = 60 / song.bpm; this.vol = volume;
    this.music.gain.cancelScheduledValues(c.currentTime); this.music.gain.setTargetAtTime(volume, c.currentTime, 0.06);
    const run = (this.run = { song, start, next: 0, sp }); this.playing = true;
    const pump = () => { if (this.run !== run) return; const until = (c.currentTime + 0.5 - start) / sp; while (run.next < until) { const loop = Math.floor(run.next / song.beats), a = run.next - loop * song.beats, b = Math.min(song.beats, a + 1); this.#schedule(song, start + loop * song.beats * sp, a, b); run.next = loop * song.beats + b; } };
    pump(); run.timer = setInterval(pump, 120);
  }
  stop(fade = 0.5) { if (!this.run) return; clearInterval(this.run.timer); this.run = null; this.playing = false; this.music.gain.cancelScheduledValues(this.ctx.currentTime); this.music.gain.setTargetAtTime(0.0001, this.ctx.currentTime, fade / 3); }
  #duck(on) { this.music?.gain.setTargetAtTime(on ? (this.vol || 0.75) * 0.26 : this.vol || 0.75, this.ctx.currentTime, on ? 0.12 : 0.5); }
  chime() { if (!this.ctx) return; const t = this.ctx.currentTime; if (!this.run) this.music.gain.setTargetAtTime(0.6, t, 0.01); [84, 88, 91, 96].forEach((m, i) => this.#bell(t + i * 0.055, m, 0.09, 0.9)); }
  whoosh() { const t = this.ctx.currentTime + 0.05; this.#hiss(t + 0.22, 0.9, 0.22, 900, 'bandpass', 0.6); [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => this.#bell(t + 0.35 + i * 0.05, m, 0.1, 1.2)); }
  // Plays saved speech, or falls back to the browser's own voice. onProgress gets 0..1.
  async speak({ url, text, hint = {} }, onProgress = () => {}) {
    this.hush(); this.unlock(); const tok = (this.tok = {}); let ok = false;
    if (url) try {
      const r = await fetch(url); if (!r.ok) throw new Error('Voice file missing'); const buf = await this.ctx.decodeAudioData(await r.arrayBuffer()); if (this.tok !== tok) return; const s = (this.src = this.ctx.createBufferSource()); s.buffer = buf; s.connect(this.an); this.#duck(true); const t0 = this.ctx.currentTime; s.start(); ok = true;
      await new Promise((res) => { this.done = res; s.onended = res; const tick = () => { if (this.tok !== tok) return res(); onProgress(Math.min(1, (this.ctx.currentTime - t0) / buf.duration)); if (this.src === s) requestAnimationFrame(tick); }; tick(); });
    } catch (e) { console.warn(e); }
    if (!ok && this.tok === tok) {
      const est = Math.max(3, text.length / 14); this.#duck(true); const t0 = performance.now(); let ended = false; this.fake = true;
      if (globalThis.speechSynthesis && !this.muted) { const u = new SpeechSynthesisUtterance(text); Object.assign(u, { rate: hint.rate || 1, pitch: hint.pitch || 1, lang: hint.lang || 'en-US' }); u.onend = () => { ended = true; }; speechSynthesis.cancel(); speechSynthesis.speak(u); }
      await new Promise((res) => { const tick = () => { if (this.tok !== tok) return res(); const p = (performance.now() - t0) / 1000 / est; onProgress(Math.min(ended ? 1 : 0.99, p)); if (ended || p > 1.6) return res(); requestAnimationFrame(tick); }; tick(); });
      this.fake = false;
    }
    if (this.tok === tok) { onProgress(1); this.src = null; this.tok = null; this.#duck(false); return true; }
  }
  hush() { this.tok = null; this.fake = false; try { this.src?.stop(); } catch {} this.src = null; globalThis.speechSynthesis?.cancel?.(); if (this.run) this.#duck(false); this.done?.(); }
  read(dt = 0.016) {
    let lv = 0; if (this.src) { this.an.getByteTimeDomainData(this.buf); let s = 0; for (const v of this.buf) s += ((v - 128) / 128) ** 2; lv = Math.min(1, Math.sqrt(s / 512) * 5.5); } else if (this.fake) lv = Math.max(0, Math.sin(performance.now() / 70)) * 0.6;
    this.voiceLevel += (lv - this.voiceLevel) * Math.min(1, dt * 22);
    if (this.run) { this.beat = Math.max(0, (this.ctx.currentTime - this.run.start) / this.run.sp) * (this.run.song.bpm > 135 ? 0.5 : 1); this.pulse = Math.exp(-(this.beat % 1) * 4.5); } else this.pulse *= 0.9;
    return { beat: this.beat, pulse: this.pulse, voice: this.voiceLevel, playing: this.playing };
  }
}
