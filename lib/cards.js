import { randomInt } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SCENES, TUNES, LIMITS } from '../src/themes.js';
import { LANGUAGES } from '../src/languages.js';
import { CAST, speaks } from './voices.js';

const clean = (v, n) => (typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim() : '').slice(0, n);
export class BadCard extends Error {}
export function validate(b) {
  const card = { lang: b?.lang ?? 'en', scene: b?.scene, voice: b?.voice, tune: b?.tune, to: clean(b?.to, LIMITS.name), from: clean(b?.from, LIMITS.name), message: clean(b?.message, LIMITS.message) };
  if (!SCENES.some((s) => s.id === card.scene)) throw new BadCard('Pick one of the scenes.');
  if (!LANGUAGES.some((l) => l.id === card.lang)) throw new BadCard('Pick one of the languages.');
  if (!TUNES.some((s) => s.id === card.tune)) throw new BadCard('Pick one of the tunes.');
  if (!CAST.some((s) => s.id === card.voice)) throw new BadCard('Pick one of the voices.');
  if (!speaks(CAST.find((v) => v.id === card.voice), card.lang)) throw new BadCard('That voice does not speak the language of this card. Pick another voice.');
  if (!card.to) throw new BadCard('Add the name of the person this card is for.');
  if (!card.message) throw new BadCard('Write a greeting for the card.');
  return card;
}
// Letters and digits only: chat apps drop a trailing dash or underscore from links
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', ID = /^[A-Za-z0-9_-]{12}$/;
const newId = () => Array.from({ length: 12 }, () => ABC[randomInt(ABC.length)]).join('');
export async function save(dir, card) { await mkdir(dir, { recursive: true }); const id = newId(); await writeFile(path.join(dir, `${id}.json`), JSON.stringify({ ...card, at: new Date().toISOString() }), { flag: 'wx' }); return id; }
export async function load(dir, id) { if (!ID.test(id)) return null; try { return JSON.parse(await readFile(path.join(dir, `${id}.json`), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } }
