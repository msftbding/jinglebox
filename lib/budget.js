// A hard limit on what voice recordings may cost in total. It never resets by itself.
// Every recording is paid for here before Azure is asked to make it, so the limit cannot be overshot.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// HK$ per million characters, pay-as-you-go, East US 2, from Azure's public price list on 16 December 2026.
// Azure lists no price for MAI-Voice there, so it is counted at a cautious rate, over twice the HD price.
// HD Flash voices are billed at the standard neural price.
export const PRICES = { hd: 172.5152, flash: 117.624, mai: 376.3968 };
// The dearest card possible: a full message in Chinese, where each character counts twice, plus names and markup
const ONE_CARD = (1200 * PRICES.mai) / 1e6;

// Azure bills every character between the <voice> tags, markup included, and Chinese characters twice.
export function billable(markup) { const text = /<voice[^>]*>([\s\S]*)<\/voice>/.exec(markup)?.[1] ?? markup; return [...text].length + (text.match(/\p{Script=Han}/gu)?.length || 0); }
const amount = (value, fallback, name) => { if (value === undefined || value === '') return fallback; const n = Number(value); if (Number.isFinite(n) && n >= 0) return n; console.warn(`${name} is not a number, so ${fallback} is used.`); return fallback; };

export class Budget {
  constructor(dir, env = {}) {
    this.file = path.join(dir, 'spending.json'); this.limit = amount(env.VOICE_BUDGET_HKD, 784, 'VOICE_BUDGET_HKD'); // about US$100
    this.prices = { hd: amount(env.VOICE_PRICE_HD_HKD, PRICES.hd, 'VOICE_PRICE_HD_HKD'), flash: amount(env.VOICE_PRICE_FLASH_HKD, PRICES.flash, 'VOICE_PRICE_FLASH_HKD'), mai: amount(env.VOICE_PRICE_MAI_HKD, PRICES.mai, 'VOICE_PRICE_MAI_HKD') };
    this.state = { spent: 0, recordings: 0, characters: 0, since: new Date().toLocaleDateString('sv') }; this.broken = false;
    this.#load();
  }
  // Read before every decision: during an update, hosting services run the old and new copies side by side for a moment
  #load() {
    if (!existsSync(this.file)) return;
    try { const s = JSON.parse(readFileSync(this.file, 'utf8')); if (!Number.isFinite(s.spent) || s.spent < 0) throw new Error('no amount'); Object.assign(this.state, s); this.broken = false; } catch (e) { if (!this.broken) console.error(`Voice spending record cannot be read (${e.message}). Recordings stay off until ${this.file} is repaired.`); this.broken = true; }
  }
  cost(voice, markup) { const kind = voice.azure.includes('MAI-') ? 'mai' : voice.azure.includes('HDFlash') ? 'flash' : 'hd'; return (billable(markup) * this.prices[kind]) / 1e6; }
  // True once there may not be enough left for one more card, which is when the site switches to browser voices
  get full() { return this.broken || this.state.spent + ONE_CARD > this.limit; }
  #save(next) { mkdirSync(path.dirname(this.file), { recursive: true }); const tmp = `${this.file}.tmp`; writeFileSync(tmp, JSON.stringify(next)); renameSync(tmp, this.file); this.state = next; }
  // Returns a receipt, or null when there is no money left. If the record cannot be saved, nothing is bought.
  take(voice, markup) {
    this.#load();
    const cost = this.cost(voice, markup), s = this.state; if (this.full || s.spent + cost > this.limit) return null;
    const before = s.spent / this.limit, chars = billable(markup); this.#save({ ...s, spent: s.spent + cost, recordings: s.recordings + 1, characters: s.characters + chars });
    const now = this.state.spent / this.limit; for (const mark of [0.5, 0.8]) if (before < mark && now >= mark) console.warn(`Voice spending has passed ${mark * 100}% of HK$${this.limit}.`);
    if (this.full) console.warn(`Voice spending has reached the HK$${this.limit} limit. Cards now use browser voices.`);
    return { cost, chars };
  }
  // Azure only bills requests it completed, so a refused one is given back
  refund(r) { this.#load(); if (this.broken) return; const s = this.state; this.#save({ ...s, spent: Math.max(0, s.spent - r.cost), recordings: Math.max(0, s.recordings - 1), characters: Math.max(0, s.characters - r.chars) }); }
  report() { this.#load(); const { spent, recordings, since } = this.state; return { spent, recordings, since, limit: this.limit, full: this.full, broken: this.broken }; }
}
