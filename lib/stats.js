// Usage counts for the site owner. One small line per event, one file per day.
// Never stored: names, messages, card links, IP addresses, cookies.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CAST } from './voices.js';
import { LANGUAGES } from '../src/languages.js';
import { SCENES, TUNES } from '../src/themes.js';

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|headless|curl|wget|python|node/i, PHONE = /mobi|iphone|android/i, TABLET = /ipad|tablet/i;
export const SHARES = { copy: 'Copied the link', native: 'Share menu', whatsapp: 'WhatsApp', email: 'Email', qr: 'QR code' };
const DEVICES = { phone: 'Phone', tablet: 'Tablet', computer: 'Computer' };
const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export class Stats {
  constructor(dir, now = () => new Date()) { this.dir = dir; this.now = now; }
  isBot(ua = '') { return !ua || BOT.test(ua); }
  // Visitors are told apart by a scrambled code that only works for one day.
  // Its secret is replaced every day, so nobody can be followed or looked up afterwards.
  async #code(ip, ua) {
    const day = dayOf(this.now());
    if (this.salt?.day !== day) this.salt = this.#salt(day);
    const { salt } = await this.salt.value;
    return createHash('sha256').update(`${salt}|${ip}|${ua}`).digest('base64url').slice(0, 10);
  }
  #salt(day) {
    const file = path.join(this.dir, 'today.json');
    return { day, value: (async () => {
      try { const s = JSON.parse(await readFile(file, 'utf8')); if (s.day === day) return s; } catch {}
      const s = { day, salt: randomBytes(24).toString('hex') }; await mkdir(this.dir, { recursive: true }); await writeFile(file, JSON.stringify(s), { mode: 0o600 }); return s;
    })() };
  }
  // Counting must never break the site, so problems are logged and ignored.
  async log(event) {
    try { await mkdir(this.dir, { recursive: true }); await appendFile(path.join(this.dir, `${dayOf(this.now())}.jsonl`), `${JSON.stringify(event)}\n`); } catch (e) { console.error('Stats not saved:', e.message); }
  }
  async visit(page, ip, ua) {
    try { await this.log({ e: 'visit', page, device: TABLET.test(ua) ? 'tablet' : PHONE.test(ua) ? 'phone' : 'computer', who: await this.#code(ip, ua) }); } catch (e) { console.error('Stats not saved:', e.message); }
  }
  card(e, c, more) { return this.log({ e, voice: c.voice, lang: c.lang || 'en', scene: c.scene, tune: c.tune, ...more }); }

  async summary(days) {
    const list = [], voices = new Map(CAST.map((v) => [v.id, { id: v.id, name: v.name, lang: v.lang ? LANGUAGES.find((l) => l.id === v.lang).name : 'All languages', picked: 0, listened: 0, made: 0, opened: 0 }]));
    const tally = { languages: {}, scenes: {}, tunes: {}, shares: {}, devices: {}, arrivals: { home: 0, card: 0 } }, up = (o, k) => { if (k) o[k] = (o[k] || 0) + 1; };
    const voice = (id) => { if (!voices.has(id)) voices.set(id, { id, name: title(String(id)), lang: 'No longer offered', picked: 0, listened: 0, made: 0, opened: 0 }); return voices.get(id); };
    for (let i = days - 1; i >= 0; i--) {
      const d = this.now(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); const day = dayOf(d), row = { day, visitors: 0, made: 0, opened: 0, listened: 0 }, seen = new Map();
      let text = ''; try { text = await readFile(path.join(this.dir, `${day}.jsonl`), 'utf8'); } catch {}
      for (const line of text.split('\n')) {
        if (!line) continue; let x; try { x = JSON.parse(line); } catch { continue; }
        if (x.e === 'visit') { if (!seen.has(x.who)) { seen.set(x.who, new Set()); up(tally.devices, x.device); } seen.get(x.who).add(x.page); }
        if (x.e === 'pick') voice(x.voice).picked++;
        if (x.e === 'listen') { voice(x.voice).listened++; row.listened++; }
        if (x.e === 'made') { voice(x.voice).made++; row.made++; up(tally.languages, x.lang); up(tally.scenes, x.scene); up(tally.tunes, x.tune); }
        if (x.e === 'open') { voice(x.voice).opened++; row.opened++; }
        if (x.e === 'share') up(tally.shares, x.how);
      }
      row.visitors = seen.size; for (const pages of seen.values()) for (const p of pages) up(tally.arrivals, p); list.push(row);
    }
    const named = (o, names) => Object.entries(o).map(([k, n]) => ({ name: names[k] || k, n })).sort((a, b) => b.n - a.n), map = (l) => Object.fromEntries(l.map((x) => [x.id, x.name]));
    return {
      days: list, zone: Intl.DateTimeFormat().resolvedOptions().timeZone, totals: list.reduce((t, r) => { for (const k of ['visitors', 'made', 'opened', 'listened']) t[k] += r[k]; return t; }, { visitors: 0, made: 0, opened: 0, listened: 0 }),
      voices: [...voices.values()].sort((a, b) => b.made - a.made || b.opened - a.opened || b.listened - a.listened || b.picked - a.picked),
      languages: named(tally.languages, map(LANGUAGES)), scenes: named(tally.scenes, map(SCENES)), tunes: named(tally.tunes, map(TUNES)), shares: named(tally.shares, SHARES), devices: named(tally.devices, DEVICES),
      arrivals: [{ name: 'Came to the card maker', n: tally.arrivals.home }, { name: 'Came to open a card', n: tally.arrivals.card }],
    };
  }
}

// The stats page is for the owner. On your own computer it just opens; online it needs a password.
export function ownerCheck(req, password, prod) {
  if (!password) return prod ? 'off' : 'ok';
  const [kind, value] = (req.headers.authorization || '').split(' '); if (kind !== 'Basic' || !value) return 'ask';
  const given = Buffer.from(value, 'base64').toString('utf8').split(':').slice(1).join(':'), h = (s) => createHash('sha256').update(s).digest();
  return timingSafeEqual(h(given), h(password)) ? 'ok' : 'wrong';
}

// The last address is the one the hosting service saw itself. Azure adds a port that changes with every connection.
export function visitorIp(forwarded) { const a = forwarded?.split(',').pop().trim() || ''; return a.match(/^\[(.+)\](?::\d+)?$/)?.[1] || a.match(/^([\d.]+):\d+$/)?.[1] || a; }
