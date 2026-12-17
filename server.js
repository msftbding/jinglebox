import http from 'node:http';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { createReadStream, existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pickProvider, synthesize, credentials, CAST } from './lib/voices.js';
import { Stats, SHARES, ownerCheck, visitorIp } from './lib/stats.js';
import { Budget } from './lib/budget.js';
import { validate, save, load, BadCard } from './lib/cards.js';
import { language, say, spoken } from './src/languages.js';
import { sceneById } from './src/themes.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
if (existsSync(path.join(ROOT, '.env'))) process.loadEnvFile(path.join(ROOT, '.env'));
const env = process.env, PROD = env.NODE_ENV === 'production', PORT = +env.PORT || 5200;
const DATA = env.DATA_DIR || path.join(ROOT, 'data'), CARDS = path.join(DATA, 'cards'), AUDIO = path.join(DATA, 'audio'), DIST = path.join(ROOT, 'dist');
const provider = pickProvider(env), stats = new Stats(path.join(DATA, 'stats')), budget = new Budget(DATA, env);
// Once the spending limit is reached, the site carries on with the voices built into people's browsers
const speaking = () => (provider === 'azure' && budget.full ? 'browser' : provider);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp3': 'audio/mpeg' };
const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const json = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };

// Voices cost money and CPU, so each visitor gets a sensible allowance.
const hits = new Map(), WINDOW = 600_000, MAX = { voice: 40, event: 300, login: 10 };
const ipOf = (req) => (env.TRUST_PROXY && visitorIp(req.headers['x-forwarded-for'])) || req.socket.remoteAddress;
function allowed(req, what = 'voice', spend = true) { const key = `${what} ${ipOf(req)}`, now = Date.now(), h = (hits.get(key) || []).filter((t) => now - t < WINDOW); if (h.length >= MAX[what]) return false; if (spend) { h.push(now); hits.set(key, h); } return true; }
setInterval(() => { for (const [k, v] of hits) if (Date.now() - v.at(-1) > WINDOW) hits.delete(k); }, WINDOW).unref();

async function body(req) { let n = 0; const parts = []; for await (const c of req) { if ((n += c.length) > 8192) throw new BadCard('That card is too long.'); parts.push(c); } try { return JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw new BadCard('That request could not be read.'); } }
// Scripts and styles shrink to about a quarter. Each is compressed once, then kept in memory.
const packed = new Map(), br = promisify(brotliCompress), gz = promisify(gzip);
function pack(key, how, read) { const k = `${how} ${key}`; if (!packed.has(k)) packed.set(k, read().then((b) => (how === 'br' ? br(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }) : gz(b))).catch((e) => { packed.delete(k); throw e; })); return packed.get(k); }
async function file(res, f, cache, accepts = '') { try { const s = await stat(f); if (!s.isFile()) return false;
  if (/\.(js|css|svg)$/.test(f)) { const how = /\bbr\b/.test(accepts) ? 'br' : /\bgzip\b/.test(accepts) ? 'gzip' : ''; res.setHeader('Vary', 'Accept-Encoding'); if (how) { const b = await pack(`${f} ${s.mtimeMs}`, how, () => readFile(f)); res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)], 'Content-Encoding': how, 'Content-Length': b.length, 'Cache-Control': cache }); res.end(b); return true; } }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Content-Length': s.size, 'Cache-Control': cache }); createReadStream(f).pipe(res); return true; } catch { return false; } }

let vite;
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'no-referrer');
  try {
    const { pathname } = new URL(req.url, 'http://x');
    if (pathname === '/api/voices') return json(res, 200, { provider: speaking(), voices: CAST.filter((v) => speaking() === 'azure' || !v.lang).map(({ id, name, note, web, lang, gender }) => ({ id, name, note, web, lang, gender })) });
    if (pathname === '/api/voice' && req.method === 'POST') {
      const raw = await body(req), b = validate(raw); if (!allowed(req)) return json(res, 429, { error: 'That is a lot of voices. Wait a few minutes, then try again.' });
      const id = await synthesize({ provider, voice: b.voice, lang: b.lang, text: spoken(b), dir: AUDIO, env, budget }); if (!raw.quiet && ['hear', 'preview'].includes(raw.use)) stats.card('listen', b, { use: raw.use }); return json(res, 200, { audio: id && `/audio/${id}.mp3` });
    }
    if (pathname === '/api/cards' && req.method === 'POST') {
      const raw = await body(req), card = validate(raw); if (!allowed(req)) return json(res, 429, { error: 'That is a lot of cards. Wait a few minutes, then try again.' });
      let audio = null; try { audio = await synthesize({ provider, voice: card.voice, lang: card.lang, text: spoken(card), dir: AUDIO, env, budget }); } catch (e) { console.error('Voice failed:', e.message); }
      const id = await save(CARDS, { ...card, audio, by: audio ? provider : null }); if (!raw.quiet) stats.card('made', card);
      return json(res, 201, { id, voiced: !!audio || provider === 'browser' });
    }
    if (pathname === '/api/event' && req.method === 'POST') {
      const b = await body(req), ua = req.headers['user-agent'];
      if (b && !stats.isBot(ua) && allowed(req, 'event')) {
        if (b.e === 'visit' && ['home', 'card'].includes(b.page)) await stats.visit(b.page, ipOf(req), ua);
        if (b.e === 'pick' && CAST.some((v) => v.id === b.voice)) await stats.log({ e: 'pick', voice: b.voice });
        if (b.e === 'share' && Object.hasOwn(SHARES, b.how)) await stats.log({ e: 'share', how: b.how });
        if (b.e === 'open') { const c = await load(CARDS, String(b.card)); if (c) await stats.card('open', c); }
      }
      res.writeHead(204); return res.end();
    }
    if (pathname === '/stats' || pathname === '/api/stats') {
      const ok = allowed(req, 'login', false) ? ownerCheck(req, env.STATS_PASSWORD, PROD) : 'wait';
      if (ok === 'off') return json(res, 404, { error: 'Not found.' });
      if (ok === 'wait') return json(res, 429, { error: 'Too many wrong passwords. Wait ten minutes, then try again.' });
      if (ok !== 'ok') { if (ok === 'wrong') allowed(req, 'login'); res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Jinglebox stats", charset="UTF-8"', 'Content-Type': TYPES['.html'] }); return res.end('The stats page needs your password. Refresh to try again.'); }
      if (pathname === '/stats') { res.writeHead(200, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' }); return res.end(await readFile(path.join(ROOT, 'lib', 'stats.html'))); }
      const days = +new URL(req.url, 'http://x').searchParams.get('days'); return json(res, 200, { ...(await stats.summary([7, 30, 90].includes(days) ? days : 30)), money: provider === 'azure' ? budget.report() : null });
    }
    let m = /^\/api\/cards\/([\w-]+)$/.exec(pathname);
    if (m) { const c = await load(CARDS, m[1]); if (!c) return json(res, 404, { error: 'This card could not be found.' }); const { at, audio, ...pub } = c; return json(res, 200, { ...pub, spoken: spoken(c), audio: audio && `/audio/${audio}.mp3`, web: CAST.find((v) => v.id === c.voice)?.web }); }
    m = /^\/audio\/([0-9a-f]{32})\.mp3$/.exec(pathname);
    if (m) { if (await file(res, path.join(AUDIO, `${m[1]}.mp3`), 'public, max-age=31536000, immutable')) return; return json(res, 404, { error: 'Voice not found.' }); }
    if (pathname.startsWith('/api/')) return json(res, 404, { error: 'Not found.' });

    const cardId = /^\/c\/([\w-]+)\/?$/.exec(pathname)?.[1];
    if (pathname === '/' || cardId) {
      const card = cardId ? await load(CARDS, cardId) : null, origin = env.PUBLIC_URL?.replace(/\/$/, '') || `${req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http'}://${req.headers.host}`;
      const title = card ? say(card.lang, 'title', card) : 'Jinglebox: Christmas cards that pop open', desc = card ? say(card.lang, 'desc', { from: card.from || say(card.lang, 'someone') }) : 'Pick a 3D scene, add a name and choose who reads it aloud.';
      let html = await readFile(path.join(PROD ? DIST : ROOT, 'index.html'), 'utf8'); if (card) html = html.replace('<html lang="en">', `<html lang="${language(card.lang).locale}">`); if (vite) html = await vite.transformIndexHtml(req.url, html);
      const img = `${origin}/scenes/${card ? sceneById(card.scene).id : 'tree'}.jpg`;
      html = html.replace('<!--meta-->', () => `<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(origin + pathname)}"><meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">${cardId ? '<meta name="robots" content="noindex">' : ''}`);
      res.writeHead(cardId && !card ? 404 : 200, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-cache' }); return res.end(html);
    }
    if (/^\/(data|lib|server\.js|\.)/.test(decodeURIComponent(pathname).replace(/^\/@fs.*?christmas-cards/, ''))) return json(res, 404, { error: 'Not found.' });
    if (vite) return vite.middlewares(req, res, () => json(res, 404, { error: 'Not found.' }));
    const f = path.join(DIST, path.normalize(decodeURIComponent(pathname)));
    if (f.startsWith(DIST + path.sep) && (await file(res, f, pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600', req.headers['accept-encoding']))) return;
    json(res, 404, { error: 'Not found.' });
  } catch (e) {
    if (e instanceof BadCard) return json(res, 400, { error: e.message });
    console.error(e); if (!res.headersSent) json(res, pathnameIsVoice(req) ? 502 : 500, { error: pathnameIsVoice(req) ? 'The voice could not be recorded. Try again, or pick another voice.' : 'Something went wrong on our side. Try again in a moment.' }); else res.end();
  }
});
const pathnameIsVoice = (req) => req.url.startsWith('/api/voice');
if (!PROD) vite = await (await import('vite')).createServer({ root: ROOT, appType: 'custom', server: { middlewareMode: true, hmr: { server }, fs: { deny: ['.env', '.env.*', '**/data/**', '**/.git/**'] } } });
// Sign in to the voice service ahead of time, so the first visitor does not wait for it
if (provider === 'azure') credentials(env).catch((e) => console.error('Voice sign-in:', e.message));
// In development only this computer can connect; in production everyone can
server.listen(PORT, PROD ? undefined : 'localhost', () => console.log(`Jinglebox on http://localhost:${PORT} (voices: ${speaking()}${provider === 'azure' ? `, HK$${budget.state.spent.toFixed(2)} of HK$${budget.limit} spent` : ''})`));
