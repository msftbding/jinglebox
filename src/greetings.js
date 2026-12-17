import { language } from './languages.js';

export const line = (lang, tone, n) => { const l = language(lang).lines[tone]; return l[n % l.length]; };
const who = (to, lang) => to.trim() || language(lang).friend;
export const fill = (text, to, lang = 'en') => text.replaceAll('{to}', () => who(to, lang)).replace(/^./u, (c) => c.toUpperCase());
// When someone edits a greeting and then changes the name, swap only the name.
// Chinese runs words together, so Chinese characters never count as part of a neighbouring word.
export function renameIn(text, from, to, lang = 'en') {
  const a = who(from, lang), esc = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), letter = '(?!\\p{Script=Han})[\\p{L}\\p{N}\\p{M}]';
  return text.replace(new RegExp(`(?<!${letter})${esc}(?!${letter})`, 'giu'), () => who(to, lang));
}
// Words to light up as they are spoken. Chinese has no spaces, so the browser finds the words.
export function words(text, lang) {
  if (lang !== 'zh' || !globalThis.Intl?.Segmenter) return text.split(/(\s+)/).filter(Boolean);
  const out = []; for (const { segment: s, isWordLike } of new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)) if (isWordLike || !out.length || /^\s/.test(s)) out.push(s); else out[out.length - 1] += s;
  return out;
}
