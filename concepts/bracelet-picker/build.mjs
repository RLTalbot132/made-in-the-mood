// Inlines the images, font, logo and themes into template.html and writes index.html.
// Run: node concepts/bracelet-picker/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const at = (p) => new URL(p, import.meta.url);
const b64 = (p) => readFileSync(at(p)).toString('base64');
const { order, start, keys, themes } = JSON.parse(readFileSync(at('themes.json'), 'utf8'));
const images = (dir) => JSON.stringify(Object.fromEntries(order.map((k) => [k, `data:image/webp;base64,${b64(`${dir}/${k}.webp`)}`])));
const parts = {
  __FONT__: b64('font.woff2'),
  __PROPS__: keys.map((k, i) => `@property --${k}{syntax:'<color>';inherits:true;initial-value:${themes[start][i]}}`).join('\n'),
  __TRANS__: keys.map((k) => `--${k} 1.1s cubic-bezier(.45,0,.25,1)`).join(','),
  __LOGO__: `data:image/png;base64,${b64('logo-mask.png')}`,
  __IMG__: images('img'),
  __TH__: images('thumb'),
  __GLINTS__: readFileSync(at('glints.json'), 'utf8'),
  __THEMES__: JSON.stringify(themes),
  __KEYS__: JSON.stringify(keys),
};
let html = readFileSync(at('template.html'), 'utf8');
for (const [k, v] of Object.entries(parts)) html = html.replaceAll(k, () => v);
writeFileSync(at('index.html'), html);
console.log(`index.html ${Math.round(html.length / 1024)} KB`);
