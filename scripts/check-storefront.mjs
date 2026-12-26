// Run after the site build. Verify the preview without contacting the shop.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const site = new URL('../_site/', import.meta.url);
const read = url => readFileSync(url,'utf8');
const home = read(new URL('index.html',site));
const {pieces} = JSON.parse(home.match(/window\.MITM=(.*);<\/script>/)[1]);
const header = home.split('<header')[1].split('</header>')[0];
const slides = [...header.matchAll(/<article class="look".*?<\/article>/gs)];
assert.equal(slides.length,pieces.filter(p=>['celestial-bond-gemstone-bracelet-set','sunflower-skies-three-bracelet-set','daisy-daydream-gemstone-convertible-wrap'].includes(p.slug)&&p.status!=='sold').length);
for(const [slide] of slides){
  const p = pieces.find(p=>slide.includes('href="pieces/'+p.slug+'/"'));
  assert(p && p.status!=='sold');
  if(p.price!=null) assert(slide.includes('$'+p.price));
}
for(const p of pieces) {
  const page = read(new URL('pieces/'+p.slug+'/index.html',site));
  assert(page.includes('id="piece-page"') && page.includes('data-piece-mail'));
  assert(!page.includes('id="showcase"'));
  for(const photo of p.photos) for(const size of ['small','large']) assert(existsSync(new URL(photo[size],site)));
  if(p.model3d) assert(existsSync(new URL(p.model3d+'index.html',site)));
}
for(const rel of ['index.html',...pieces.map(p=>'pieces/'+p.slug+'/index.html')]) {
  const page = new URL(rel,site);
  for(const [,link] of read(page).matchAll(/(?:src|href)="([^"]+)"/g)){
    if(/^(?:[a-z]+:|#|\/\/)/i.test(link))continue;
    const target = new URL(link,page);
    if(target.pathname.endsWith('/'))target.pathname+='index.html';
    assert(existsSync(fileURLToPath(target)),rel+' → '+link);
  }
}
console.log('Verified '+pieces.length+' products, '+slides.length+' features and local page assets.');

assert(home.includes('id="stacks"') && !home.includes('href="studio/'));
assert(!read(new URL('sitemap.xml',site)).includes('/studio/'));
assert(!existsSync(new URL('studio/index.html',site)));
