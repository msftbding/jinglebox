import { createElement as lucide, Volume2, VolumeX, Play, Square, Copy, Check, Share2, MessageCircle, Mail, QrCode, Shuffle, ArrowLeft, Gift, RotateCcw, Music, LoaderCircle } from 'lucide';
import { SCENES, TUNES, LIMITS, sceneById } from './themes.js';
import { LANGUAGES, TONES, language, say, spoken, startVoice, voicesFor, sample } from './languages.js';
import { line, fill, renameIn, words } from './greetings.js';
import { ready } from './fonts.js';
import { Sound } from './audio.js';

const app = document.getElementById('app'), $ = (s, r = app) => r.querySelector(s), $$ = (s, r = app) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, side = matchMedia('(max-height: 500px) and (min-width: 600px)'), wide = matchMedia('(min-width: 900px), (max-height: 500px) and (min-width: 600px)');
const sound = new Sound(), icon = (n) => { const e = lucide(n); e.setAttribute('aria-hidden', 'true'); return e.outerHTML; };
const st = { lang: 'en', scene: 'tree', to: '', from: '', tone: 'warm', line: 0, message: '', edited: false, voice: 'paige', tune: 'tannenbaum', music: true, picked: {} };
st.message = fill(line('en', 'warm', 0), '');
// Keep the card being written if the page is reloaded or left by accident (this tab only)
const keep = { get: (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} } };
{ const old = keep.get('jb-draft'); if (old && LANGUAGES.some((l) => l.id === old.lang) && TONES.some((t) => t.id === old.tone) && typeof old.message === 'string') for (const k in st) if (typeof old[k] === typeof st[k]) st[k] = old[k]; }
const freshVoice = () => { if (!st.picked.voice) st.voice = startVoice(st.lang, sceneById(st.scene)); }; freshVoice();
const save = () => keep.set('jb-draft', st);
addEventListener('pagehide', save);
let stage = null, broken = false, last = null, view = '', voices = [], provider = 'browser', current = null, token = 0;

/* ---------- shared ---------- */
function theme(id) {
  const t = sceneById(id), r = document.documentElement.style;
  for (const k of ['top', 'bottom', 'ink', 'accent', 'onAccent', 'panel', 'panelInk']) r.setProperty(`--${k}`, t[k]);
  document.querySelector('meta[name=theme-color]').content = t.top; document.documentElement.classList.toggle('light', t.light);
}
// The page is usable before the 3D arrives; the latest scene appears as soon as it does
function showScene(id, opts) { theme(id); last = [id, opts]; if (stage) stage.show(id, opts); if (!drawn) showStill(id, !!opts?.gift); }
// A still picture of the scene stands in until the 3D has drawn itself, or for good where 3D is unavailable
const poster = (id, gift) => `/scenes/still/${id}${gift ? '-gift' : ''}.webp`, img = document.getElementById('still'); img.fetchPriority = 'high'; let drawn = false, stillRoom = null, paint; const painted = new Promise((r) => { paint = r; });
function showStill(id, gift) { stillRoom = gift ? [3.1, 3.7] : sceneById(id).room; img.src = poster(id, gift); img.hidden = false; placeStill(); img.decode().catch(() => {}).then(() => requestAnimationFrame(() => requestAnimationFrame(paint))); }
// Same sums as the camera in stage.js; the pictures were taken square with 14% of space on every side
let gap = { l: 0, r: 0, t: 0, b: 0 };
function placeStill() {
  if (drawn || !stillRoom) return; const H = innerHeight, w = Math.max(60, innerWidth - gap.l - gap.r), h = Math.max(130, H - gap.t - gap.b), far = (x, y) => (Math.max(stillRoom[1] / y, stillRoom[0] / x) / (2 * Math.tan(Math.PI / 12))) * 1.16 + 1.4;
  const e = (H * far(0.72, 0.72)) / far(w / H, h / H); Object.assign(img.style, { width: `${e}px`, height: `${e}px`, left: `${gap.l + w / 2 - e / 2}px`, top: `${gap.t + h / 2 - e / 2}px` });
}
// Anonymous counts for the site owner; see lib/stats.js for what is and isn't kept
const quiet = (() => { try { return localStorage.getItem('jb-quiet') === '1'; } catch { return false; } })();
const track = (e, more) => { if (!quiet) fetch('/api/event', { method: 'POST', keepalive: true, body: JSON.stringify({ e, ...more }) }).catch(() => {}); };
let toastT; function toast(msg, action, run) { const t = document.getElementById('toast'); t.textContent = msg; if (action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action; b.onclick = () => { t.classList.remove('on'); run(); }; t.append(b); } t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), action ? 9000 : 4200); }
async function api(path, data) {
  let r; try { r = await fetch(path, data && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); } catch { throw new Error('You seem to be offline. Check your connection and try again.'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong. Try again in a moment.'), { status: r.status }); return j;
}
const payload = () => ({ lang: st.lang, scene: st.scene, to: st.to.trim() || language(st.lang).friend, from: st.from.trim(), message: st.message.trim(), voice: st.voice, tune: st.tune });
const bauble = (s) => `<button class="bauble" type="button" data-scene="${s.id}" aria-pressed="${s.id === st.scene}"><span class="ball"><img fetchpriority="low" src="/scenes/${s.id}-ball.jpg" alt="" width="160" height="160"></span><span class="label">${s.name}</span></button>`;
const shelf = () => `<div class="shelf" role="group" aria-label="Choose a 3D scene">${SCENES.map(bauble).join('')}</div>`;
const muteBtn = (l) => `<button class="round" id="mute" type="button" aria-label="${say(l, sound.muted ? 'on' : 'off')}">${icon(sound.muted ? VolumeX : Volume2)}</button>`;
const brand = `<a class="brand" href="/">Jinglebox</a>`, credit = () => (provider === 'azure' ? '<span class="credit">Powered by Foundry Speech</span>' : '');
const hint = (c) => ({ ...c.web, lang: language(c.lang).locale });

function inset() {
  const W = innerWidth, H = innerHeight, box = (s) => $(s)?.getBoundingClientRect();
  if (view === 'home') { const h = box('.hero'), s = box('.shelf'); setInset(wide.matches ? { l: h.right - 10, r: 24, t: 40, b: H - s.top + 6 } : { t: 64, b: H - h.top + 4 }); }
  if (view === 'studio' || view === 'done') { const p = box('.panel'), s = box('.shelf'); setInset(wide.matches ? { r: W - p.left, t: 70, b: s ? H - s.top + 4 : 30 } : { t: 58, b: H - p.top }); }
  if (view === 'card') { const c = box('.caption'), h = box('.forwho'); setInset(side.matches ? { r: W - c.left, t: 56, b: 18 } : { t: h && !h.hidden ? Math.max(66, h.bottom) : 70, b: H - (c?.top ?? H) + 34 }); }
}
function setInset(i) { gap = { l: 0, r: 0, t: 0, b: 0, ...i }; stage?.setInset(i); placeStill(); }
let first = true;
function mount(name, html) { save(); view = name; document.body.dataset.view = name; app.innerHTML = html; if (!first) $('[data-focus]')?.focus({ preventScroll: true }); first = false; if (stage) stage.fixed = false; $('#mute')?.addEventListener('click', (e) => { sound.unlock(); sound.setMuted(!sound.muted); const b = e.currentTarget; b.innerHTML = icon(sound.muted ? VolumeX : Volume2); b.setAttribute('aria-label', say(current?.lang, sound.muted ? 'on' : 'off')); }); requestAnimationFrame(inset); }
function wireShelf() {
  $$('.bauble').forEach((b) => b.addEventListener('focus', () => b.scrollIntoView({ block: 'nearest', inline: 'nearest' })));
  $$('.bauble').forEach((b) => b.addEventListener('click', () => {
    if (st.scene === b.dataset.scene) return stage?.poke();
    st.scene = b.dataset.scene; const s = sceneById(st.scene); $$('.bauble').forEach((x) => x.setAttribute('aria-pressed', x === b)); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' });
    showScene(st.scene);
    if (!st.picked.voice) { freshVoice(); const r = $(`input[name=voice][value=${st.voice}]`); if (r) r.checked = true; }
    if (!st.picked.tune) { st.tune = s.tune; const r = $(`input[name=tune][value=${s.tune}]`); if (r) r.checked = true; if (sound.playing) sound.play(st.tune, 0.5); }
    if (sound.ctx && st.music) sound.chime();
  }));
}

/* ---------- moving between screens ---------- */
// Each screen is a step in the browser's history, so Back goes back a screen instead of leaving the site
function go(v, draw) { history.pushState({ v }, ''); draw(); }
addEventListener('popstate', (e) => restore(e.state?.v));
function restore(v) { if (/^\/c\//.test(location.pathname)) return; const d = keep.get('jb-done'); if (v === 'done' && d) done(d.made, d.card, true); else if (v === 'studio' || v === 'done') studio(); else home(); }

/* ---------- home ---------- */
function home() {
  token++; sound.stop(); sound.hush(); showScene(st.scene);
  mount('home', `<header>${brand}${credit()}</header>
  <div class="hero"><h1 tabindex="-1" data-focus>Give them a Christmas they can open</h1><p>Pick a 3D scene, add their name and have your greeting read aloud in any of ten languages. <span>They tap the present, and it all springs to life.</span></p>
  <div class="row"><button class="btn main" id="make" type="button">Make a card</button><button class="btn" id="sample" type="button">${icon(Gift)}Open a sample</button></div></div>${shelf()}`);
  wireShelf(); $('#make').onclick = () => go('studio', studio); $('#sample').onclick = () => go('preview', () => preview({ ...payload(), ...sample(st.lang) }, home, 'Back'));
}

/* ---------- studio ---------- */
function studio(focus) {
  token++; sound.hush(); showScene(st.scene); if (voices.length && !voices.some((v) => v.id === st.voice)) st.voice = voices[0].id;
  mount('studio', `<header>${brand}<button class="round" id="music" type="button"></button></header><h1 class="sr" tabindex="-1" data-focus>Make a card</h1>${shelf()}
  <form class="panel" novalidate>
    <div class="scroll">
      <fieldset class="names"><legend class="sr">Names</legend>
        <label for="to">Who is it for?<input id="to" name="to" maxlength="${LIMITS.name}" autocomplete="off" placeholder="Grandma Rose" aria-describedby="to-err"></label>
        <label for="from">Who is it from?<input id="from" name="from" maxlength="${LIMITS.name}" autocomplete="off" placeholder="Your name"></label>
        <p class="err" id="to-err" hidden></p>
      </fieldset>
      <fieldset><legend>Language</legend>
        <div class="chips">${LANGUAGES.map((l) => `<label class="chip"><input type="radio" name="lang" value="${l.id}" ${l.id === st.lang ? 'checked' : ''}><span lang="${l.locale}">${l.name}</span></label>`).join('')}</div>
      </fieldset>
      <fieldset><legend>Greeting</legend>
        <div class="chips">${TONES.map((g) => `<label class="chip"><input type="radio" name="tone" value="${g.id}" ${g.id === st.tone ? 'checked' : ''}><span>${g.name}</span></label>`).join('')}</div>
        <label class="sr" for="message">Your greeting</label><textarea id="message" rows="6" maxlength="${LIMITS.message}" aria-describedby="count msg-err"></textarea>
        <div class="under"><button class="text" type="button" id="another">${icon(Shuffle)}Another one</button><span id="count"></span></div><p class="err" id="msg-err" hidden></p>
      </fieldset>
      <fieldset><legend>Who reads it aloud?</legend>
        <div class="cast"></div>
        <button class="btn small" type="button" id="hear">${icon(Play)}<span>Hear the greeting</span></button>
        ${provider === 'azure' ? '<p class="credit">Voices powered by Foundry Speech</p>' : ''}
      </fieldset>
      <fieldset><legend>Music</legend>
        <div class="chips">${TUNES.map((t) => `<label class="chip"><input type="radio" name="tune" value="${t.id}" ${t.id === st.tune ? 'checked' : ''}><span>${t.name}</span></label>`).join('')}</div>
        <button class="btn small" type="button" id="tunes">${icon(Music)}<span>Play the tune</span></button>
      </fieldset>
    </div>
    <div class="foot"><button class="btn" type="button" id="preview">Preview</button><button class="btn main" type="submit" id="wrap">${icon(Gift)}<span>Wrap it up</span></button></div>
  </form>`);
  wireShelf();
  const to = $('#to'), from = $('#from'), msg = $('#message'), count = () => { $('#count').textContent = `${msg.value.length} of ${LIMITS.message}`; };
  to.value = st.to; from.value = st.from; msg.value = st.message; count(); if (focus) to.focus({ preventScroll: true });
  const pick = () => fill(line(st.lang, st.tone, st.line), st.to, st.lang), script = () => { const l = language(st.lang); msg.lang = l.locale; msg.dir = l.rtl ? 'rtl' : 'ltr'; }, use = (was) => {
    const mine = st.edited && st.message.trim() && { ...was, message: st.message };
    st.message = pick(); st.edited = false; msg.value = st.message; count(); fail('#msg-err', msg);
    if (mine) toast('Your own message was replaced.', 'Undo', () => { if (!msg.isConnected) return; Object.assign(st, mine, { edited: true }); msg.value = st.message; count(); $$('[name=tone]').forEach((r) => { r.checked = r.value === st.tone; }); msg.focus(); });
  };
  to.oninput = () => { const old = st.to; st.to = to.value; if (st.edited) st.message = renameIn(st.message, old, st.to, st.lang).slice(0, LIMITS.message); else st.message = pick(); msg.value = st.message; count(); fail('#to-err', to); };
  from.oninput = () => { st.from = from.value; };
  msg.oninput = () => { st.message = msg.value; st.edited = true; count(); fail('#msg-err', msg); };
  script(); $$('[name=lang]').forEach((r) => (r.onchange = () => { const old = st.lang; st.lang = r.value; freshVoice(); script(); cast(); if (hearing) stopHear(); if (st.edited) { if (!st.to.trim()) st.message = msg.value = renameIn(st.message, language(old).friend, language(st.lang).friend, st.lang); toast('Your own words were kept. Pick a greeting to swap in a ready-made one.'); } else use(); }));
  $$('[name=tone]').forEach((r) => (r.onchange = () => { const was = { tone: st.tone, line: st.line }; st.tone = r.value; st.line = 0; use(was); })); $('#another').onclick = () => { const was = { tone: st.tone, line: st.line }; st.line++; use(was); };
  // Show the voices that speak this language. If the chosen one doesn't, move to its closest match.
  const cast = () => {
    const own = language(st.lang).voice, can = voicesFor(st.lang, voices), was = voices.find((v) => v.id === st.voice);
    if (was && !can.includes(was)) st.voice = (can.find((v) => v.id === own && v.gender === was.gender) || can.find((v) => v.lang && v.gender === was.gender) || can.find((v) => v.gender === was.gender)).id;
    $('.cast').innerHTML = can.map((v) => `<label class="voice"><input type="radio" name="voice" value="${v.id}" ${v.id === st.voice ? 'checked' : ''}><span><b>${v.name}</b>${v.note}</span></label>`).join('');
    $$('[name=voice]').forEach((r) => (r.onchange = () => { st.voice = r.value; st.picked.voice = true; track('pick', { voice: r.value }); if (hearing) stopHear(); }));
  }; cast();
  $$('[name=tune]').forEach((r) => (r.onchange = () => { st.tune = r.value; st.picked.tune = true; music(true); }));
  // The chosen tune plays while the card is being made, until someone turns it off
  const tuneBtn = () => { const a = $('#tunes'), b = $('#music'), on = sound.playing; a.innerHTML = `${icon(on ? Square : Music)}<span>${on ? 'Stop the tune' : 'Play the tune'}</span>`; b.innerHTML = icon(on ? Volume2 : VolumeX); b.setAttribute('aria-label', on ? 'Turn music off' : 'Turn music on'); };
  const music = (on) => { st.music = on; if (on) sound.play(st.tune, 0.5); else sound.stop(); tuneBtn(); };
  $('#tunes').onclick = $('#music').onclick = () => music(!sound.playing);
  if (sound.muted) { sound.setMuted(false); st.music = false; }
  if (!st.music) sound.stop(); else if (navigator.userActivation?.hasBeenActive ?? sound.ctx) music(true);
  else { // After a reload, browsers allow sound only once the page has been touched
    const my = token, first = (e) => { for (const t of ['pointerup', 'keydown']) removeEventListener(t, first, true); if (my === token && st.music && !sound.playing && !e.target.closest?.('#tunes, #music, .chip')) music(true); };
    for (const t of ['pointerup', 'keydown']) addEventListener(t, first, true);
  }
  tuneBtn();
  let hearing = false; const hear = $('#hear'), label = (i, t, spin) => { hear.innerHTML = `${icon(i)}<span>${t}</span>`; hear.classList.toggle('spin', !!spin); };
  const stopHear = () => { hearing = false; sound.hush(); label(Play, 'Hear the greeting'); };
  hear.onclick = async () => {
    if (hearing) return stopHear(); if (!st.message.trim()) return fail('#msg-err', msg, 'Write a greeting first, then you can hear it.');
    const me = (hearing = {}); sound.unlock(); label(LoaderCircle, 'Recording the voice', true);
    try { const p = payload(), r = await api('/api/voice', { ...p, quiet, use: 'hear' }); if (hearing !== me) return; label(Square, 'Stop'); await sound.speak({ url: r.audio, text: spoken(p), hint: hint({ ...p, web: voices.find((v) => v.id === p.voice)?.web }) }); } catch (e) { toast(e.message); }
    if (hearing === me && hear.isConnected) { hearing = false; label(Play, 'Hear the greeting'); }
  };
  $('#preview').onclick = () => { if (!st.message.trim()) return fail('#msg-err', msg, 'Write a greeting first, then you can preview it.'); go('preview', () => preview(payload(), studio, 'Back to editing')); };
  $('form').onsubmit = async (e) => {
    e.preventDefault(); if (!st.to.trim()) return fail('#to-err', to, 'Add their name, so it can go on the gift tag.'); if (!st.message.trim()) return fail('#msg-err', msg, 'Write a greeting, or pick one above.');
    const b = $('#wrap'); if (b.disabled) return; b.disabled = true; b.classList.add('spin'); b.innerHTML = `${icon(LoaderCircle)}<span>Wrapping</span>`; const my = token, p = payload();
    try { const r = await api('/api/cards', { ...p, quiet }); if (my === token) { keep.set('jb-done', { made: r, card: p }); go('done', () => done(r, p)); } } catch (x) { toast(x.message); if (b.isConnected) { b.disabled = false; b.classList.remove('spin'); b.innerHTML = `${icon(Gift)}<span>Wrap it up</span>`; } }
  };
}
function fail(sel, input, msg = '') { const e = $(sel); if (!e) return; e.textContent = msg; e.hidden = !msg; input.toggleAttribute('aria-invalid', !!msg); if (msg) { input.setAttribute('aria-invalid', 'true'); input.focus(); } }

/* ---------- wrapped and ready to share ---------- */
async function done({ id, voiced }, card, again) {
  token++; sound.stop(); sound.hush(); const url = `${location.origin}/c/${id}`, local = /^(localhost|127\.|\[::1\]|.*\.localhost$)/.test(location.hostname), text = say(card.lang, 'share', card), subject = say(card.lang, 'subject', card);
  if (again || !stage) showScene(card.scene, { gift: true, name: card.to }); else { stage.setName(card.to); stage.wrap(); }
  mount('done', `<header>${brand}</header><section class="panel" aria-labelledby="ready"><div class="scroll">
    <h1 id="ready" tabindex="-1"></h1><p>Send this link. Only people who have it can open the card.</p>
    <div class="link"><input id="url" readonly aria-label="Card link"><div class="pair">${navigator.share ? `<button class="btn main" id="native" type="button">${icon(Share2)}Share</button>` : ''}<button class="btn ${navigator.share ? '' : 'main'}" id="copy" type="button">${icon(Copy)}<span>Copy link</span></button></div></div>
    <div class="share"><a class="btn" id="wa" target="_blank" rel="noopener">${icon(MessageCircle)}WhatsApp</a><a class="btn" id="mail">${icon(Mail)}Email</a><button class="btn" id="qr" type="button" aria-expanded="false">${icon(QrCode)}QR code</button></div>
    <div id="qrbox" hidden></div>
    ${local ? '<p class="note">The site is running on this computer, so the link only opens here for now. Once it is online, links will work for everyone.</p>' : ''}
    ${voiced ? '' : '<p class="note">The voice could not be recorded, so the browser will read this card aloud instead.</p>'}
    </div><div class="foot"><button class="btn" id="again" type="button">Make another</button><button class="btn" id="try" type="button">${icon(Gift)}Open it yourself</button></div></section>`);
  $('#ready').textContent = `${card.to}’s card is wrapped`; $('#ready').classList.toggle('long', card.to.length > 18); $('#ready').focus({ preventScroll: true }); $('#url').value = url; $('#url').onfocus = (e) => e.target.select(); if (sound.ctx) sound.chime();
  $('#wa').href = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`; $('#mail').href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`;
  for (const [id, how] of [['copy', 'copy'], ['native', 'native'], ['wa', 'whatsapp'], ['mail', 'email']]) $(`#${id}`)?.addEventListener('click', () => track('share', { how }));
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(url); } catch { $('#url').select(); document.execCommand('copy'); } const b = $('#copy'); b.innerHTML = `${icon(Check)}<span>Copied</span>`; setTimeout(() => b.isConnected && (b.innerHTML = `${icon(Copy)}<span>Copy link</span>`), 2200); };
  $('#native')?.addEventListener('click', () => navigator.share({ title: subject, text, url }).catch(() => {}));
  $('#qr').onclick = async (e) => { const b = $('#qrbox'), open = b.hidden; b.hidden = !open; e.currentTarget.setAttribute('aria-expanded', open); if (open) track('share', { how: 'qr' }); if (open && !b.innerHTML) { const { default: Q } = await import('qrcode'); b.innerHTML = await Q.toString(url, { type: 'svg', margin: 1, color: { dark: sceneById(card.scene).panelInk, light: '#ffffff' } }); b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'QR code for the card link'); } if (open) b.scrollIntoView({ block: 'nearest' }); };
  $('#again').onclick = () => { st.message = st.edited ? renameIn(st.message, st.to, '', st.lang) : fill(line(st.lang, st.tone, st.line), '', st.lang); st.to = ''; go('studio', () => studio(true)); }; $('#try').onclick = () => location.assign(url);
}

/* ---------- opening a card ---------- */
const PAUSE = /[.!?,;:。！？，、；：।؟،؛]/g;
async function preview(card, back, label) {
  token++; const my = token; sound.unlock(); sound.stop(); sound.hush(); const ready = api('/api/voice', { ...card, quiet, use: back === home ? 'sample' : 'preview' }).then((r) => r.audio).catch(() => null);
  present({ ...card, by: provider, spoken: spoken(card), web: voices.find((v) => v.id === card.voice)?.web }, ready, { back, label, my });
}
function present(card, audio, { back, label } = {}) {
  current = card; const L = language(card.lang), t = (k) => say(card.lang, k, card); ready(card.to + t('hello') + card.from); showScene(card.scene, { gift: true, name: card.to });
  mount('card', `<header>${back ? `<button class="btn small" id="back" type="button">${icon(ArrowLeft)}${label}</button>` : brand}${muteBtn(card.lang)}</header>
  <div class="forwho"><h1 tabindex="-1" data-focus></h1></div>
  <div class="caption" lang="${L.locale}" dir="${L.rtl ? 'rtl' : 'ltr'}"><button class="btn main big" id="open" type="button">${icon(Gift)}${t('open')}</button><div class="words" tabindex="0" hidden><p class="msg"></p><p class="sign"></p></div><div class="row after" hidden><button class="btn" id="replay" type="button">${icon(RotateCcw)}${t('again')}</button>${back ? '' : `<a class="btn main" href="/?lang=${L.id}">${t('make')}</a>`}</div>${card.by === 'azure' ? `<p class="credit after" hidden>${t('credit')}</p>` : ''}</div>`);
  Object.assign($('.forwho h1'), { textContent: t('hello'), lang: L.locale, dir: L.rtl ? 'rtl' : 'ltr' }); $('.forwho h1').classList.toggle('long', card.to.length > 18); const my = ++token;
  if (back) $('#back').onclick = () => { token++; sound.stop(); sound.hush(); history.state?.v === 'preview' ? history.back() : back(); };
  const open = async () => {
    const b = $('#open'); if (my !== token || !b || b.hidden || b.disabled) return; sound.unlock(); sound.setMuted(sound.muted);
    if (!drawn && !broken) { b.disabled = true; b.classList.add('spin'); b.firstElementChild.outerHTML = icon(LoaderCircle); await loading; if (my !== token) return; }
    b.hidden = true; if (!stage) showStill(card.scene, false); if (card.id && !card.counted) { card.counted = true; track('open', { card: card.id }); } $('.forwho').hidden = true;
    const list = words(card.message, card.lang), m = $('.msg'); m.textContent = ''; const spans = []; let n = 0; const total = card.spoken.replace(/\s+/g, ' ').length + (card.spoken.match(PAUSE)?.length || 0) * 5;
    for (const w of list) { if (/^\s*$/.test(w)) { m.append(w); n++; continue; } const s = document.createElement('span'); s.textContent = w; s.dataset.at = n / total; n += w.length + (w.match(PAUSE)?.length || 0) * 5; spans.push(s); m.append(s); }
    const sign = $('.sign'); sign.textContent = card.from ? t('from') : ''; $('.words').hidden = false; $('.words').lang = L.locale; inset(); $('.words').focus({ preventScroll: true });
    // Long greetings scroll along with the voice, unless the reader takes over
    const box = $('.words'); let hands = false; for (const e of ['pointerdown', 'wheel', 'keydown']) box.addEventListener(e, () => { hands = true; }, { passive: true });
    const edge = () => box.classList.toggle('more', box.scrollHeight - box.scrollTop - box.clientHeight > 12), follow = (to) => { if (!hands && box.scrollHeight > box.clientHeight + 4) box.scrollTo({ top: to, behavior: calm ? 'auto' : 'smooth' }); edge(); }; box.addEventListener('scroll', edge); edge(); let lit = -1;
    stage?.open(); sound.whoosh(); sound.play(card.tune, 0.8);
    await new Promise((r) => setTimeout(r, calm ? 1600 : 3400)); const url = await audio; if (my !== token) return;
    await sound.speak({ url, text: card.spoken, hint: hint(card) }, (p) => { if (my !== token) return; let k = -1; spans.forEach((s, i) => { const on = p >= +s.dataset.at - 0.005; s.classList.toggle('on', on); if (on) k = i; }); sign.classList.toggle('on', p > 0.96); if (p > 0.96) follow(box.scrollHeight); else if (k !== lit && k >= 0) { lit = k; follow(spans[k].offsetTop - box.clientHeight * 0.45); } });
    if (my !== token) return; $$('.after').forEach((e) => { e.hidden = false; }); inset(); follow(box.scrollHeight);
  };
  $('#open').onclick = open; if (stage) stage.onTapGift = open;
  $('#replay').onclick = () => { sound.stop(0.2); sound.hush(); present(card, audio, { back, label }); };
}
async function receive(id) {
  let card; try { card = { ...(await api(`/api/cards/${id}`)), id }; } catch (e) {
    const L = LANGUAGES.find((l) => (navigator.languages || []).some((n) => n.toLowerCase().startsWith(l.id))) || LANGUAGES[0], gone = e.status === 404; ready(L.ui.gone); showScene('penguins', { gift: true, name: '?' });
    mount('home', `<header>${brand}</header><div class="hero" ${gone ? `lang="${L.locale}" dir="${L.rtl ? 'rtl' : 'ltr'}"` : ''}><h1></h1><p></p><div class="row">${gone ? `<a class="btn main" href="/?lang=${L.id}">${L.ui.make}</a>` : '<button class="btn main" id="retry" type="button">Try again</button>'}</div></div><div class="shelf"></div>`);
    $('.hero h1').textContent = gone ? L.ui.gone : 'This present is stuck'; $('.hero p').textContent = gone ? L.ui.help : e.message; $('#retry')?.addEventListener('click', () => location.reload()); return;
  }
  st.scene = card.scene; present(card, Promise.resolve(card.audio));
}

/* ---------- start ---------- */
const q = new URLSearchParams(location.search), shot = import.meta.env.DEV && q.get('shot');
theme(shot || (q.has('lang') ? 'tree' : st.scene));
// A receiver who taps "Make your own card" starts in the language they were just reading
if (!st.edited && LANGUAGES.some((l) => l.id === q.get('lang'))) { st.lang = q.get('lang'); freshVoice(); st.message = fill(line(st.lang, st.tone, st.line), st.to, st.lang); }
const still = () => { broken = true; document.getElementById('scene').hidden = true; if (last) showScene(...last); };
if (!shot && !/^\/c\//.test(location.pathname)) Object.assign(new Image(), { fetchPriority: 'high', src: poster(st.scene) });
const loading = import('./stage.js').then(async ({ Stage }) => {
  // Starting the 3D keeps a phone busy for a while, so let the still picture reach the screen first
  if (!shot) await Promise.race([painted, new Promise((r) => setTimeout(r, 1500))]);
  const canvas = document.getElementById('scene'); stage = new Stage(canvas, { calm: calm || !!shot }); stage.read = (dt) => sound.read(dt); stage.onPoke = () => sound.ctx && st.music && sound.chime();
  if (last) { stage.show(...last); if (view === 'card') stage.onTapGift = () => $('#open')?.click(); inset(); } const done = new Promise((r) => { stage.onDrawn = r; }).then(() => { drawn = true; canvas.classList.add('ready'); img.classList.add('gone'); setTimeout(() => { img.hidden = true; }, 900); });
  if (import.meta.env.DEV) Object.assign(window, { jb: { stage, sound, st } });
  if (last) await done;
}).catch((e) => { console.warn('3D is unavailable, showing pictures instead.', e); stage = null; still(); });
addEventListener('resize', () => requestAnimationFrame(inset)); document.fonts.ready.then(() => requestAnimationFrame(inset));
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); if (sound.ctx) document.hidden ? sound.ctx.suspend() : sound.ctx.resume(); });
if (shot) { document.body.dataset.view = 'shot'; await loading; stage.show(shot, { gift: q.has('gift'), name: 'Olivia' }); stage.fixed = true; } else {
  const id = /^\/c\/([\w-]+)/.exec(location.pathname)?.[1], v = api('/api/voices').then((r) => { voices = r.voices; provider = r.provider; }).catch(() => {});
  track('visit', { page: id ? 'card' : 'home' });
  await Promise.race([document.fonts.load('40px Shrikhand'), new Promise((r) => setTimeout(r, 900))]).catch(() => {});
  if (id) receive(id); else { await v; if (q.has('lang')) history.replaceState(null, '', '/'); restore(history.state?.v); }
}
