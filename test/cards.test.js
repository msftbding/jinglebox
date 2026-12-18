import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fill, renameIn, words } from '../src/greetings.js';
import { LANGUAGES, TONES, spoken, say, startVoice, voicesFor, sample } from '../src/languages.js';
import { SCENES, TUNES, LIMITS } from '../src/themes.js';
import { validate, save, load, BadCard } from '../lib/cards.js';
import { CAST, synthesize, ssml, speaks, credentials, pickProvider } from '../lib/voices.js';
import { Budget, billable } from '../lib/budget.js';
import { Stats, ownerCheck, visitorIp } from '../lib/stats.js';
import { parse } from '../src/audio.js';

const good = { scene: 'tree', voice: 'emma', tune: 'jingle', to: 'Mia', from: 'Tom', message: 'Hello Mia' };
test('every carol fills its bars exactly, so loops stay in time', () => { for (const t of TUNES) { const s = parse(t.id); assert.equal(s.total, s.beats, t.id); for (const c of s.chordEvents) assert.ok(c.n, `${t.id} ${c.name}`); } });
test('scenes point at real tunes and voices', () => { for (const s of SCENES) { assert.ok(TUNES.some((t) => t.id === s.tune)); assert.ok(CAST.some((v) => v.id === s.voice)); } });
test('all ten languages have seven different greetings per tone that fit and use the name', () => { assert.equal(LANGUAGES.length, 10); for (const l of LANGUAGES) for (const { id } of TONES) { assert.equal(new Set(l.lines[id]).size, 7); for (const x of l.lines[id]) { assert.ok(x.includes('{to}'), x); assert.ok(fill(x, 'x'.repeat(LIMITS.name), l.id).length <= LIMITS.message, x); assert.ok(!fill(x, 'Mia', l.id).includes('{')); } } });
test('every language has the full set of card text', () => { const keys = Object.keys(LANGUAGES[0].ui); for (const l of LANGUAGES) { assert.deepEqual(Object.keys(l.ui), keys); for (const k of keys) { assert.doesNotMatch(say(l.id, k, { to: 'A', from: 'B' }), /[{}]/); assert.deepEqual(l.ui[k].match(/\{\w+\}/g), LANGUAGES[0].ui[k].match(/\{\w+\}/g), `${l.id} ${k}`); } assert.match(l.ui.credit, /Foundry Speech/); } });
test('names swap correctly in every script', () => { for (const l of LANGUAGES) for (const { id } of TONES) for (const x of l.lines[id]) { assert.equal(renameIn(fill(x, '', l.id), '', 'Zed', l.id), fill(x, 'Zed', l.id), x); } assert.equal(renameIn('亲爱的小明你好', '小明', 'Mia', 'zh'), '亲爱的Mia你好'); });
test('word splitting never loses text', () => { for (const l of LANGUAGES) assert.equal(words(l.lines.warm[0], l.id).join(''), l.lines.warm[0]); assert.ok(words(LANGUAGES[1].lines.warm[0], 'zh').length > 10); });
test('typed text cannot change the voice markup', () => { for (const v of [CAST[0], CAST.at(-1)]) { const x = ssml(v, 'en-US', '<break/> [whispering] "hi" & bye'); assert.doesNotMatch(x, /<break|\[|\]/); assert.match(x, /&amp; bye/); } });
test('every language has a female and a male voice, and voices stay in their language', () => { assert.equal(new Set(CAST.map((v) => v.id)).size, CAST.length); for (const l of LANGUAGES) for (const g of ['f', 'm']) assert.ok(CAST.some((v) => v.gender === g && speaks(v, l.id))); assert.throws(() => validate({ ...good, voice: 'marc' }), BadCard); assert.equal(validate({ ...good, voice: 'marc', lang: 'fr' }).voice, 'marc'); });
test('renaming swaps whole names only', () => { assert.equal(renameIn('Hi Al, also hello Al!', 'Al', 'Bo'), 'Hi Bo, also hello Bo!'); assert.equal(renameIn('My friend, hi', '', 'Mia'), 'Mia, hi'); assert.equal(renameIn('Hi A+B', 'A+B', '$&'), 'Hi $&'); });
test('validation rejects bad cards and trims input', () => { assert.throws(() => validate({ ...good, scene: '../x' }), BadCard); assert.throws(() => validate({ ...good, to: ' ' }), BadCard); assert.throws(() => validate(null), BadCard); assert.throws(() => validate({ ...good, lang: 'xx' }), BadCard); assert.equal(validate(good).lang, 'en'); assert.equal(validate({ ...good, to: ' Mia ' }).to, 'Mia'); assert.equal(validate({ ...good, message: 'a'.repeat(999) }).message.length, LIMITS.message); });
test('cards survive a round trip and bad ids are refused', async () => { const d = await mkdtemp(path.join(tmpdir(), 'cards-')); try { const id = await save(d, good); assert.equal((await load(d, id)).to, 'Mia'); assert.equal(await load(d, '../../etc/pw'), null); assert.equal(await load(d, 'AAAAAAAAAAAA'), null); } finally { await rm(d, { recursive: true }); } });
test('the sender is read out, and browser voices need no file', async () => { assert.match(spoken(good), /From Tom\.$/); assert.equal(await synthesize({ provider: 'browser', voice: 'emma', text: 'x' }), null); });
test('stats count visitors, voices and cards without keeping personal data', async () => {
  const d = await mkdtemp(path.join(tmpdir(), 'stats-')); let now = new Date(2026, 11, 20, 9); const s = new Stats(d, () => new Date(now)), phone = 'Mozilla/5.0 (iPhone) Mobile', card = { ...good, lang: 'en' };
  try {
    await s.visit('home', '1.2.3.4', phone); await s.visit('card', '1.2.3.4', phone); await s.visit('home', '5.6.7.8', 'Mozilla/5.0 (Macintosh)');
    await s.log({ e: 'pick', voice: 'emma' }); await s.card('listen', card); await s.card('made', card); await s.card('open', card); await s.card('open', { ...card, voice: 'priya' });
    const again = new Stats(d, () => new Date(now)); await again.visit('home', '1.2.3.4', phone); // a restart must not double count
    now = new Date(2026, 11, 21, 9); await s.visit('home', '1.2.3.4', phone);
    const r = await s.summary(7), emma = r.voices.find((v) => v.id === 'emma');
    assert.deepEqual(r.days.slice(-2).map((x) => x.visitors), [2, 1]); assert.equal(r.totals.visitors, 3); assert.deepEqual([emma.picked, emma.listened, emma.made, emma.opened], [1, 1, 1, 1]); assert.equal(r.voices.find((v) => v.id === 'priya').name, 'Priya'); assert.deepEqual(r.devices.map((x) => x.n), [2, 1]);
    const text = (await Promise.all(['2026-12-20', '2026-12-21'].map((x) => readFile(path.join(d, `${x}.jsonl`), 'utf8')))).join(''); for (const secret of ['1.2.3.4', 'Mia', 'Tom', 'Hello', 'iPhone']) assert.ok(!text.includes(secret), secret);
    const codes = text.split('\n').filter((l) => l.includes('phone')).map((l) => JSON.parse(l).who); assert.notEqual(codes[0], codes.at(-1)); // yesterday's code is useless today
  } finally { await rm(d, { recursive: true }); }
});
test('bots are ignored and the stats page is private online', () => {
  const s = new Stats('x'), auth = (p) => ({ headers: { authorization: `Basic ${Buffer.from(`me:${p}`).toString('base64')}` } }), none = { headers: {} };
  assert.ok(s.isBot('facebookexternalhit/1.1')); assert.ok(s.isBot('WhatsApp/2.23')); assert.ok(s.isBot(undefined)); assert.ok(!s.isBot('Mozilla/5.0 (iPhone) Safari/604.1'));
  assert.equal(ownerCheck(none, '', true), 'off'); assert.equal(ownerCheck(none, '', false), 'ok'); assert.equal(ownerCheck(none, 'pw', true), 'ask'); assert.equal(ownerCheck(auth('no'), 'pw', true), 'wrong'); assert.equal(ownerCheck(auth('pw'), 'pw', true), 'ok'); assert.equal(ownerCheck(auth('a:b'), 'a:b', true), 'ok');
});
test('spending is counted the way Azure bills it', () => {
  assert.equal(billable('<speak><voice name="x">Hi!</voice></speak>'), 3); assert.equal(billable('<voice name="x"><lang a="b">你好a</lang></voice>'), '<lang a="b"></lang>'.length + 5);
  const b = new Budget('/nowhere', {}); assert.equal(b.limit, 784); assert.ok(Math.abs(b.cost(CAST[0], 'a'.repeat(1e6)) - 172.5152) < 1e-6); assert.ok(b.cost(CAST.at(-1), 'aaa') > b.cost(CAST[0], 'aaa')); assert.ok(Math.abs(b.cost(CAST.find((v) => v.id === 'xiaoke'), 'a'.repeat(1e6)) - 117.624) < 1e-6);
  const worst = ssml(CAST.find((v) => v.id === 'emma'), 'zh-CN', '好'.repeat(LIMITS.message + LIMITS.name + 12)); assert.ok(billable(worst) <= 1200, String(billable(worst)));
});
test('the spending limit is never passed, survives restarts, and refunds refused requests', async () => {
  const d = await mkdtemp(path.join(tmpdir(), 'budget-')), real = globalThis.fetch, env = { SPEECH_KEY: 'k', SPEECH_REGION: 'r', VOICE_BUDGET_HKD: '2' }; let calls = 0, status = 200, delay = 0;
  globalThis.fetch = async () => { calls++; await new Promise((r) => setTimeout(r, delay)); return new Response(status === 200 ? Buffer.alloc(2000) : 'no', { status }); };
  const say1 = (budget, text) => synthesize({ provider: 'azure', voice: 'emma', lang: 'en', text, dir: path.join(d, 'audio'), env, budget });
  try {
    let b = new Budget(d, env); status = 400; await assert.rejects(say1(b, 'refused')); assert.equal(b.state.spent, 0); assert.equal(b.state.recordings, 0);
    status = 200; delay = 3; calls = 0; const all = await Promise.all(Array.from({ length: 90 }, (_, i) => say1(b, `${i} `.padEnd(420, 'x')))); // everyone at once
    const made = all.filter(Boolean).length; assert.equal(made, calls); assert.ok(made > 5 && made < 90, String(made)); assert.ok(b.state.spent <= 2, String(b.state.spent)); assert.ok(b.full); assert.equal(b.state.recordings, made);
    assert.equal((await readdir(path.join(d, 'audio'))).length, made); const first = all.findIndex(Boolean); assert.equal(await say1(b, `${first} `.padEnd(420, 'x')), all[first]); assert.equal(calls, made); // old recordings stay free
    b = new Budget(d, env); assert.ok(b.full); assert.equal(await say1(b, 'after restart'), null); assert.equal(calls, made); assert.ok(!new Budget(d, { VOICE_BUDGET_HKD: '3' }).full);
    await writeFile(path.join(d, 'spending.json'), 'garbage'); assert.ok(new Budget(d, env).full); // unreadable record means stop, not start over
    assert.ok(new Budget(path.join(d, 'new'), { VOICE_BUDGET_HKD: '0' }).full);
  } finally { globalThis.fetch = real; await rm(d, { recursive: true }); }
});
test('English starts with Paige in every scene, and every starting voice speaks its language', () => { for (const s of SCENES) { assert.equal(startVoice('en', s), 'paige'); for (const l of LANGUAGES) assert.ok(speaks(CAST.find((v) => v.id === startVoice(l.id, s)), l.id)); } });
test('visitor addresses lose the port Azure adds, and only the last hop is trusted', () => { assert.equal(visitorIp('9.9.9.9, 1.2.3.4:5678'), '1.2.3.4'); assert.equal(visitorIp('[2001:db8::1]:443'), '2001:db8::1'); assert.equal(visitorIp('2001:db8::1'), '2001:db8::1'); assert.equal(visitorIp('1.2.3.4'), '1.2.3.4'); assert.equal(visitorIp(undefined), ''); });
test('on Azure the site signs in as itself and reuses its pass', async () => {
  const real = globalThis.fetch, env = { SPEECH_REGION: 'r', SPEECH_RESOURCE_ID: '/res', IDENTITY_ENDPOINT: 'http://id/', IDENTITY_HEADER: 'h' }; let n = 0;
  globalThis.fetch = async (u, o) => { n++; assert.equal(o.headers['X-IDENTITY-HEADER'], 'h'); return Response.json({ access_token: `t${n}`, expires_on: String(Date.now() / 1000 + 3600) }); };
  try { assert.equal(pickProvider(env), 'azure'); assert.equal(pickProvider({ SPEECH_REGION: 'r' }), 'browser'); assert.equal((await credentials(env)).Authorization, 'Bearer aad#/res#t1'); await credentials(env); assert.equal(n, 1); await credentials(env, Date.now() + 3_500_000); assert.equal(n, 2); assert.deepEqual(await credentials({ SPEECH_KEY: 'k' }), { 'Ocp-Apim-Subscription-Key': 'k' }); } finally { globalThis.fetch = real; }
});
test('two copies of the site running side by side share one spending total', async () => {
  const d = await mkdtemp(path.join(tmpdir(), 'pair-')), m = ssml(CAST[0], 'en-US', 'x'.repeat(300));
  try { const a = new Budget(d, { VOICE_BUDGET_HKD: '2' }), b = new Budget(d, { VOICE_BUDGET_HKD: '2' }); a.take(CAST[0], m); b.take(CAST[0], m); a.take(CAST[0], m); assert.equal(b.report().recordings, 3); let n = 3; while (n < 500 && (n % 2 ? a : b).take(CAST[0], m)) n++; assert.ok(a.report().full && b.report().full); assert.ok(a.report().spent <= 2); assert.equal(a.report().recordings, n); } finally { await rm(d, { recursive: true }); }
});
test('the sample card is a greeting from the Foundry TTS team', () => { assert.match(spoken({ lang: 'en', ...sample('en') }), /From the Foundry TTS team\.$/); for (const l of LANGUAGES) { const c = { ...good, lang: l.id, ...sample(l.id) }; assert.equal(validate(c).message, c.message); assert.match(c.from, /Foundry TTS/); assert.doesNotMatch(c.message, /[{}]/); } });
test('Chinese offers the four HD Flash voices and starts with Xiaoke', () => { assert.deepEqual(CAST.filter((v) => v.lang === 'zh').map((v) => v.azure), ['Xiaoke', 'Xiaoqi', 'Yunyi', 'Yunxiao'].map((n) => `zh-CN-${n}:DragonHDFlashLatestNeural`)); for (const s of SCENES) assert.equal(startVoice('zh', s), 'xiaoke'); assert.doesNotMatch(ssml(CAST.find((v) => v.id === 'xiaoke'), 'zh-CN', '你好'), /<lang/); });
test('Chinese lists only its four voices, and other languages keep the shared ones', () => { const ids = (l, v = CAST) => voicesFor(l, v).map((x) => x.id); assert.deepEqual(ids('zh'), ['xiaoke', 'xiaoqi', 'yunyi', 'yunxiao']); assert.deepEqual(ids('en'), ['paige', 'emma', 'andrew', 'olivia', 'ethan']); assert.deepEqual(ids('ar'), ['emma', 'andrew', 'paige']); assert.deepEqual(ids('zh', CAST.filter((v) => !v.lang)), ['emma', 'andrew', 'paige']); });
