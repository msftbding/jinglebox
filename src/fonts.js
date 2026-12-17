// One festive display face per script. Browsers only download the ones a card needs.
import '@fontsource/shrikhand/400.css';
import '@fontsource-variable/gabarito';
import './fonts.css';

let zh;
export async function ready(text) {
  if (/\p{Script=Han}/u.test(text)) await (zh ||= import('@fontsource/zcool-kuaile/400.css'));
  const load = ['Shrikhand', 'Lobster', 'Lalezar', 'ZCOOL KuaiLe', 'Baloo 2', 'Baloo Da 2'].map((f) => document.fonts.load(`40px "${f}"`, text).catch(() => {}));
  await Promise.race([Promise.all(load), new Promise((r) => setTimeout(r, 2500))]);
}
