import { createHash, randomUUID } from 'node:crypto';
import { access, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { language } from '../src/languages.js';

// Emma, Andrew and Paige are Azure HD voices that speak every language in src/languages.js.
// Diya is an Azure HD voice offered only for Hindi. The Chinese voices are Azure HD Flash voices.
// The MAI-Voice-2 voices each serve one language (`lang`) and read with a cheerful style.
// `web` only shapes the browser's own voice, used when Azure is not set up.
const F = { pitch: 1.1, rate: 1 }, M = { pitch: 0.8, rate: 0.95 };
const mai = (lang, locale, name, gender, note, style = 'happy') => ({ id: name.toLowerCase(), name, gender, lang, note, azure: `${locale}-${name}:MAI-Voice-2`, locale, style, web: gender === 'f' ? F : M });
const flash = (name, gender, note) => ({ id: name.toLowerCase(), name, gender, lang: 'zh', note, azure: `zh-CN-${name}:DragonHDFlashLatestNeural`, locale: 'zh-CN', web: gender === 'f' ? F : M });
export const CAST = [
  { id: 'emma', name: 'Emma', gender: 'f', note: 'Cheerful and light-hearted, like a friend dropping by', azure: 'en-US-Emma:DragonHDLatestNeural', web: F },
  { id: 'andrew', name: 'Andrew', gender: 'm', note: 'Warm, confident and relaxed', azure: 'en-US-Andrew:DragonHDLatestNeural', web: M },
  { id: 'paige', name: 'Paige', gender: 'f', note: 'Clear and friendly, with an easy, natural flow', azure: 'en-US-Paige:DragonHDV3Neural', web: F },
  mai('en', 'en-US', 'Olivia', 'f', 'Bright and upbeat, with an American accent'),
  mai('en', 'en-US', 'Ethan', 'm', 'Deep and full of drama, with an American accent'),
  flash('Xiaoke', 'f', 'Clear and friendly, native Mandarin'),
  flash('Xiaoqi', 'f', 'High and lively, native Mandarin'),
  flash('Yunyi', 'm', 'Gentle and friendly, native Mandarin'),
  flash('Yunxiao', 'm', 'Casual and expressive, native Mandarin'),
  { id: 'diya', name: 'Diya', gender: 'f', lang: 'hi', note: 'Bright and expressive, with an Indian accent', azure: 'en-IN-Diya:DragonHDLatestNeural', web: F },
  mai('hi', 'hi-IN', 'Arjun', 'm', 'Animated storyteller, native Hindi'),
  mai('es', 'es-ES', 'Marta', 'f', 'High and sunny, with an accent from Spain', 'friendlycheerful'),
  mai('es', 'es-MX', 'Alejo', 'm', 'Light and youthful, with a Mexican accent'),
  mai('fr', 'fr-FR', 'Soleil', 'f', 'Soft and even, native French'),
  mai('fr', 'fr-FR', 'Marc', 'm', 'Deep and playful, native French'),
  mai('pt', 'pt-BR', 'Luana', 'f', 'Gentle and bright, with a Brazilian accent'),
  mai('pt', 'pt-BR', 'Pedro', 'm', 'Lively and excitable, with a Brazilian accent'),
  mai('ru', 'ru-RU', 'Masha', 'f', 'Low and cosy, native Russian', 'friendlycheerful'),
  mai('ru', 'ru-RU', 'Lev', 'm', 'Deep and steady, native Russian', 'friendlycheerful'),
];
export const speaks = (voice, lang) => !voice.lang || voice.lang === lang;
const xml = (s) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);
export const pickProvider = (env) => (env.SPEECH_REGION && (env.SPEECH_KEY || (env.SPEECH_RESOURCE_ID && env.IDENTITY_ENDPOINT)) ? 'azure' : 'browser');
// With a key, use it. On Azure there is no key: the site signs in as itself and gets a pass that lasts a few hours.
let pass = null;
export async function credentials(env, now = Date.now()) {
  if (env.SPEECH_KEY) return { 'Ocp-Apim-Subscription-Key': env.SPEECH_KEY };
  if (!pass || pass.until < now) {
    const r = await fetch(`${env.IDENTITY_ENDPOINT}?resource=${encodeURIComponent('https://cognitiveservices.azure.com')}&api-version=2019-08-01`, { headers: { 'X-IDENTITY-HEADER': env.IDENTITY_HEADER }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Refused(`Azure sign-in answered ${r.status}`); const t = await r.json(); pass = { token: t.access_token, until: t.expires_on * 1000 - 300_000 };
  }
  return { Authorization: `Bearer aad#${env.SPEECH_RESOURCE_ID}#${pass.token}` };
}
// HD voices take their emotion from the words; MAI voices are given a style.
// Square brackets can act as style commands, so they are removed from what people type.
export function ssml(voice, locale, text) {
  const safe = xml(text.replace(/[[\]]/g, ' '));
  const body = voice.style ? `<mstts:express-as style="${voice.style}">${safe}</mstts:express-as>` : voice.locale === locale ? safe : `<lang xml:lang="${locale}">${safe}</lang>`; // a native voice needs no language tag, and tags are billed
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="http://www.w3.org/2001/mstts" xml:lang="${voice.locale || 'en-US'}"><voice name="${voice.azure}">${body}</voice></speak>`;
}

class Refused extends Error {} // Azure turned the request down, so it is not billed
async function azure(markup, file, env) {
  for (let go = 0; ; go++) {
    const r = await fetch(`https://${env.SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST', signal: AbortSignal.timeout(45000), body: markup,
      headers: { ...(await credentials(env)), 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3', 'User-Agent': 'christmas-cards' },
    });
    if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b.length < 1000) throw new Error('Azure Speech returned no audio'); return writeFile(file, b); }
    await r.body?.cancel();
    if (go === 2 || (r.status !== 429 && r.status < 500)) throw new Refused(`Azure Speech answered ${r.status}`);
    await new Promise((ok) => setTimeout(ok, 700 * 2 ** go));
  }
}

const busy = new Map();
// Resolves to the recording's id, or null when the receiver's browser should speak instead
export function synthesize({ provider, voice, lang, text, dir, env, budget }) {
  const c = CAST.find((v) => v.id === voice); if (!c || provider !== 'azure') return Promise.resolve(null);
  const { locale } = language(lang), id = createHash('sha256').update(JSON.stringify([c.azure, locale, text, ...(c.style ? [c.style] : [])])).digest('hex').slice(0, 32), file = path.join(dir, `${id}.mp3`);
  if (!busy.has(id)) busy.set(id, (async () => {
    try { await access(file); return id; } catch {}
    const markup = ssml(c, locale, text), receipt = budget.take(c, markup); if (!receipt) return null;
    await mkdir(dir, { recursive: true }); const tmp = `${file}.${randomUUID()}.tmp`;
    try { await azure(markup, tmp, env); await rename(tmp, file); } catch (e) { if (e instanceof Refused) budget.refund(receipt); await rm(tmp, { force: true }); throw e; }
    return id;
  })().finally(() => busy.delete(id)));
  return busy.get(id);
}
