// Builds the static site into _site/ from content/ (edited by Ashley in Pages CMS) and src/.
// Photos are resized here, so Ashley can upload straight from her phone.
import { readFile, writeFile, mkdir, readdir, copyFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '_site');
const SITE_URL = (process.env.SITE_URL || '').replace(/\/?$/, '/');
const COLLECTIONS = ['candy-jade']; // Aurum and Aura are on the back burner
const TYPES = ['necklace', 'bracelet', 'set', 'wrap', 'earrings', 'other'];
const STATUSES = ['ready', 'made', 'sold'];

let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.warn('sharp not installed: photos are copied without resizing'); }

const warnings = [];
const readJson = async (p, fallback) => {
  try { return JSON.parse(await readFile(p, 'utf8')); }
  catch (e) { if (existsSync(p)) warnings.push(`Could not read ${path.relative(ROOT, p)}: ${e.message}`); return fallback; }
};
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'piece';

// ---------- photos ----------
const done = new Map();
async function processPhoto(ref) {
  const rel = str(ref).replace(/^\/+/, '').split('?')[0];
  if (!rel) return null;
  if (done.has(rel)) return done.get(rel);
  const srcPath = path.join(ROOT, rel);
  if (!srcPath.startsWith(ROOT + path.sep) || !existsSync(srcPath)) { warnings.push(`Photo not found: ${rel}`); done.set(rel, null); return null; }
  const base = rel.replace(/\.[^.]+$/, '');
  const out = { small: `${base}-600.jpg`, large: `${base}-1400.jpg` };
  await mkdir(path.join(OUT, path.dirname(rel)), { recursive: true });
  if (sharp) {
    try {
      for (const [key, size] of [['small', 600], ['large', 1400]]) {
        await sharp(srcPath).rotate().resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: key === 'small' ? 78 : 84, mozjpeg: true }).toFile(path.join(OUT, out[key]));
      }
    } catch (e) { warnings.push(`Could not resize ${rel}: ${e.message}`); done.set(rel, null); return null; }
  } else {
    out.small = out.large = rel;
    await copyFile(srcPath, path.join(OUT, rel));
  }
  done.set(rel, out);
  return out;
}

// ---------- content ----------
const settingsRaw = await readJson(path.join(ROOT, 'content/settings.json'), {});
const settings = {};
for (const k of ['email', 'venmo', 'instagram', 'tiktok', 'etsy', 'turnaround', 'story']) settings[k] = str(settingsRaw[k]);

const pieceDir = path.join(ROOT, 'content/pieces');
const files = existsSync(pieceDir) ? (await readdir(pieceDir)).filter((f) => f.endsWith('.json')).sort() : [];
const covers = {'celestial-bond':2,'electric-tide':2,'golden-hour':2,'woodland-fairy':2,'sugar-rush':2,'rainbow-in-bloom':3,'java-after-dark':4,'wildflower':2};
const pieces = [];
const used = new Set();
for (const f of files) {
  const raw = await readJson(path.join(pieceDir, f), null);
  if (!raw || typeof raw !== 'object') continue;
  if (raw.show === false) continue;
  const name = str(raw.name);
  if (!name) { warnings.push(`${f} has no name, so it was left off the site`); continue; }
  let slug = slugify(f.replace(/\.json$/, '')); while (used.has(slug)) slug += '-2'; used.add(slug);
  const priceNum = raw.price === '' || raw.price == null ? null : Number(raw.price);
  const photoRefs = Array.isArray(raw.photos) ? raw.photos : raw.photos ? [raw.photos] : [];
  const photos = (await Promise.all(photoRefs.map(processPhoto))).filter(Boolean);
  pieces.push({
    options: (raw.variants || []).map(v => [str(v.size), Number(v.price)]).filter(([size,price]) => size && Number.isFinite(price) && price>0),
    cover: Number(raw.cover || covers[Object.keys(covers).find(prefix=>slug.startsWith(prefix))] || 1)-1,
    returns: raw.returns === 'eligible' ? 'Eligible within 14 days of delivery' : raw.returns === 'excluded' ? 'Not eligible for return' : 'Ask Ashley before ordering',
    slug, name, fresh: raw.fresh === true,
    collection: COLLECTIONS.includes(raw.collection) ? raw.collection : '',
    type: TYPES.includes(raw.type) ? raw.type : 'other',
    etsy: /^https:\/\/(www\.)?etsy\.com\//.test(str(raw.etsy)) ? str(raw.etsy) : '',
    price: Number.isFinite(priceNum) && priceNum >= 0 ? Math.round(priceNum * 100) / 100 : null,
    status: STATUSES.includes(raw.status) ? raw.status : 'ready',
    sizes: str(raw.sizes), materials: str(raw.materials), description: str(raw.description),
    photos,
    // Optional interactive 3D view: drop src/3d/<piece-name>.html in the repo and the piece page gets a "3D" tile.
    model3d: existsSync(path.join(ROOT, 'src/3d', `${slug}.html`)) ? `3d/${slug}/` : '',
    order: Number.isFinite(Number(raw.order)) && raw.order !== '' && raw.order != null ? Number(raw.order) : 1e9,
  });
}
pieces.sort((a, b) => a.order - b.order || (a.status === 'sold') - (b.status === 'sold') || a.name.localeCompare(b.name));
pieces.forEach((p) => delete p.order);

// ---------- links: accept a handle or a pasted link ----------
function linkFor(kind, raw) {
  const v = str(raw);
  if (!v) return null;
  const isUrl = /^https?:\/\//i.test(v);
  let u = null;
  if (isUrl) { try { u = new URL(v); } catch { return null; } }
  const seg = u ? u.pathname.split('/').filter(Boolean) : [];
  if (kind === 'venmo') {
    const h = u ? (seg[0] === 'u' ? seg[1] : (seg[0] && seg[0] !== 'code' ? seg[0] : '')) : v.replace(/^@+/, '');
    return { url: h ? `https://venmo.com/u/${encodeURIComponent(h)}` : u.href, label: h ? `Venmo @${h}` : 'Pay with Venmo', handle: h || '' };
  }
  if (kind === 'instagram') {
    const h = u ? (seg[0] || '') : v.replace(/^@+/, '');
    return h ? { url: `https://www.instagram.com/${encodeURIComponent(h)}/`, label: `Instagram @${h}`, handle: h } : null;
  }
  if (kind === 'tiktok') {
    const h = u ? (seg[0] || '').replace(/^@/, '') : v.replace(/^@+/, '');
    return h ? { url: `https://www.tiktok.com/@${encodeURIComponent(h)}`, label: `TikTok @${h}`, handle: h } : null;
  }
  if (kind === 'etsy') return /^https:\/\/(www\.)?etsy\.com\//.test(v) ? { url: v, label: 'Shop on Etsy' } : null;
  return null;
}
settings.links = {};
for (const k of ['venmo', 'instagram', 'tiktok', 'etsy']) { const l = linkFor(k, settings[k]); if (l) settings.links[k] = l; }

// ---------- pages ----------
const template = await readFile(path.join(ROOT, 'src/index.html'), 'utf8');
const version = Date.now().toString(36);
const today = new Date().toISOString().slice(0, 10);
const ORIGIN = SITE_URL !== '/' ? SITE_URL : '';
const abs = (rel) => (ORIGIN ? ORIGIN + rel : rel);
const DEFAULT_DESC = 'Colorful, easy-to-wear gemstone jewelry with playful details and a little personality, designed and assembled by hand by Ashley in Utah.';
const STATUS_LABEL = { ready: 'Ready to ship', made: 'Made to order', sold: 'Sold out' };
const AVAIL = { ready: 'https://schema.org/InStock', made: 'https://schema.org/MadeToOrder', sold: 'https://schema.org/SoldOut' };
const TYPE_LABEL = { necklace: 'Necklace', bracelet: 'Bracelet', set: 'Bracelet set', wrap: 'Convertible wrap', earrings: 'Earrings', other: '' };
const priceText = (p) => (p.price == null ? '' : `$${Number.isInteger(p.price) ? p.price : p.price.toFixed(2)}`);
const eyebrow = (p) => [p.collection === 'candy-jade' ? 'Candy Jade' : '', TYPE_LABEL[p.type]].filter(Boolean).join(' · ');
const sameAs = ['etsy', 'instagram', 'tiktok'].map((k) => settings.links[k]?.url).filter(Boolean);
const STORE_ID = abs('#store'), PERSON_ID = abs('#ashley');

function cardHtml(p, base) {
  const cover = p.photos[p.cover] || p.photos[0];
  const img = cover
    ? `<img src="${esc(base + cover.small)}" alt="" width="600" height="600" loading="lazy" decoding="async">`
    : `<span class="initial" aria-hidden="true">${esc(p.name.charAt(0))}</span>`;
  const chip = p.status !== 'ready' ? `<span class="chip">${STATUS_LABEL[p.status]}</span>` : '';
  return `<div class="card"><a class="card-open" href="${esc(base)}pieces/${p.slug}/"><span class="card-img photo-box">${img}</span><span class="card-text"><span class="card-col">${esc(eyebrow(p))}</span><h3 class="card-name">${esc(p.name)}</h3><span class="card-price"><span>${p.price == null ? 'Ask for price' : priceText(p)}</span>${chip}</span></span></a></div>`;
}

const ICON3D = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4z"/><path d="M4 7.4l8 4.6 8-4.6M12 12v9.2"/></svg>';
function pieceHtml(p, base) {
  const main = p.photos[0] ? `<img src="${esc(base + p.photos[0].large)}" alt="${esc(p.name)}" width="1400" height="1400" fetchpriority="high">` : '';
  const tile3d = p.model3d ? `<button type="button" class="pd-thumb pd-thumb-3d" aria-label="View ${esc(p.name)} in 3D" aria-current="false" data-3d="${esc(base + p.model3d)}">${ICON3D}<span>3D</span></button>` : '';
  const thumbs = p.photos.length > 1 || tile3d ? `<div class="pd-thumbs">${p.photos.map((ph, i) =>
    `<button type="button" class="pd-thumb" aria-label="Photo ${i + 1} of ${p.photos.length}" aria-current="${i === 0}" data-large="${esc(base + ph.large)}" data-alt="${esc(`${p.name}, photo ${i + 1}`)}"><img src="${esc(base + ph.small)}" alt="" width="600" height="600" loading="lazy"></button>`).join('')}${tile3d}</div>` : '';
  const facts = [p.materials && ['Materials', p.materials], p.sizes && ['Sizes', p.sizes], ['Availability', STATUS_LABEL[p.status]], ['Returns',p.returns]]
    .filter(Boolean).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
  const email = settings.email;
  const ask = [
    `<a class="btn btn-dark" data-piece-mail href="${email ? 'mailto:' + esc(email) : '#contact'}">${p.status === 'sold' ? 'Ask for one like it' : 'Email Ashley to order'}</a>`,
    p.etsy && p.status !== 'sold' ? `<a class="btn btn-ghost" href="${esc(p.etsy)}" target="_blank" rel="noopener">Buy on Etsy</a>` : '',
    email ? `<p>Or write to ${esc(email)}.</p><button type="button" class="btn-text" data-copy-email>Copy email address</button>` : '',
    `<p>Ashley replies personally to confirm size and shipping.${settings.links.venmo ? ' Payment is by Venmo once you have agreed on the details.' : ''}</p>`,
  ].join('');
  return `<section id="piece-page" class="wrap" aria-labelledby="piece-title">
<nav class="crumbs" aria-label="Breadcrumb"><a href="${esc(base)}">Made in the Mood</a> <span aria-hidden="true">/</span> <a href="${esc(base)}#shop">Shop</a> <span aria-hidden="true">/</span> <span aria-current="page">${esc(p.name)}</span></nav>
<article class="pd">
<div style="min-width:0"><div class="pd-main photo-box">${main}</div>${thumbs}</div>
<div class="pd-info">
<p class="eyebrow">${esc(eyebrow(p))}</p>
<h1 id="piece-title">${esc(p.name)}</h1>
<div class="pd-price"><span>${p.price == null ? 'Ask for price' : priceText(p)}</span><span class="chip${p.status === 'ready' ? ' chip-ok' : ''}">${STATUS_LABEL[p.status]}</span></div>
${p.description ? `<p class="pd-desc">${esc(p.description)}</p>` : ''}
<dl class="facts">${facts}</dl><button class="fitLink" data-info="ship">Shipping &amp; Returns</button>
<div class="pd-ask">${ask}</div>
</div>
</article>
</section>`;
}

const storeLd = {
  '@type': ['OnlineStore', 'Organization'], '@id': STORE_ID, name: 'Made in the Mood', alternateName: 'Made in the Mood Jewelry',
  url: abs(''), logo: abs('media/site/logo.jpg'), image: abs('media/site/banner.jpg'), slogan: 'Choose your mood',
  description: DEFAULT_DESC, ...(settings.email ? { email: settings.email } : {}),
  founder: { '@id': PERSON_ID }, address: { '@type': 'PostalAddress', addressRegion: 'UT', addressCountry: 'US' },
  ...(sameAs.length ? { sameAs } : {}),
};
const personLd = { '@type': 'Person', '@id': PERSON_ID, name: 'Ashley', jobTitle: 'Jewelry designer and maker', worksFor: { '@id': STORE_ID }, ...(settings.links.instagram ? { sameAs: [settings.links.instagram.url] } : {}) };
const productLd = (p) => ({
  '@type': 'Product', '@id': abs(`pieces/${p.slug}/#product`), name: p.name, url: abs(`pieces/${p.slug}/`), sku: p.slug,
  image: p.photos.map((ph) => abs(ph.large)), description: p.description || undefined,
  brand: { '@type': 'Brand', name: 'Made in the Mood' }, category: TYPE_LABEL[p.type] || 'Jewelry', material: p.materials || undefined,
  ...(p.price != null ? { offers: { '@type': 'Offer', price: p.price.toFixed(2), priceCurrency: 'USD', availability: AVAIL[p.status], url: abs(`pieces/${p.slug}/`), seller: { '@id': STORE_ID } } } : {}),
});
const ld = (graph) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;

// Only curated shop photographs have transparent cutouts. The CMS controls visibility and pricing.
const art = [
  ['sunflower-skies-three-bracelet-set','sunflower'],
  ['daisy-daydream-gemstone-convertible-wrap','daisy'],
  ['celestial-bond-gemstone-bracelet-set','celestial']
];
const features = art.flatMap(([slug,key]) => {
  const p = pieces.find(item => item.slug === slug && item.status !== 'sold');
  return p ? [{p,key}] : [];
});
function showcase() {
  if (!features.length) return '<div class="wrap fallback"><h1>Choose your mood.</h1><a class="btn btn-dark" href="#shop">Shop all jewelry ↓</a></div>';
  const slides = features.map(({p,key},i) => {
    const words = p.name.split(/\s+/);
    const name = words.slice(0,2).map(w=>`<span><b>${esc(w)}</b></span>`).join('');
    const price = p.price == null ? 'Ask for price' : (p.sizes.includes('$')?'From ':'') + priceText(p);
    return `<article class="look" data-mood="${key}" ${i?'hidden':''}>
      <div class="jewel">
        <div class="sky-name" aria-hidden="true">${name}</div>
        <div class="cast"></div>
        <div class="hang"><div class="drift"><img src="media/${key}.webp" alt="${esc(p.name)}" fetchpriority="${i?'low':'high'}"><i></i></div></div>
      </div>
      <div class="selection"><div>${esc(p.name)}</div><small>${STATUS_LABEL[p.status]} &nbsp; · &nbsp; ${price}</small>
      <a href="pieces/${p.slug}/">View piece &nbsp; →</a></div>
    </article>`;
  }).join('');
  return `<section id="showcase" aria-label="Featured jewelry">
    <h1>Choose your mood</h1>
    <div class="looks">${slides}</div>
    <div class="looks-nav" hidden>
      <button aria-label="Previous piece">←</button>
      ${features.map(({p,key},i)=>`<button aria-label="${esc(p.name)}" aria-pressed="${!i}"><img alt="" src="media/${key}.webp"></button>`).join('')}
      <button aria-label="Next piece">→</button>
    </div>
    <div class="look-foot"><a href="#shop">Shop all jewelry ↓</a><button hidden id="motion">Pause motion</button></div>
  </section>`;
}

function page({ base, rel, title, desc, ogImage, open, graph, body }) {
  const data = JSON.stringify({ base, open: open || null, settings, pieces, lookbook, review }).replace(/</g, '\\u003c');
  const og = abs(ogImage || 'media/site/banner.jpg');
  const vars = {
    SHOWCASE: open ? '' : showcase(), TONE: open ? '' : features[0]?.key || '',
    TITLE: esc(title), DESC: esc(desc), OG_IMAGE: esc(og), BASE: base, VERSION: version, CATALOG: data,
    CANONICAL: esc(ORIGIN ? abs(rel) : './'), JSONLD: ld(graph), SHOP_CARDS: pieces.map((p) => cardHtml(p, base)).join(''),
    PIECE_SECTION: body || '', BODY_CLASS: open ? 'is-piece' : '',
  };
  let html = template.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));

  return html;
}

// Image order is fixed by the two wrist photographs. Keep missing slots empty.
const wristPieces = [
 ['sunflower-skies-three-bracelet-set','Sunflower Skies','Three-bracelet set'],
 ['celestial-bond-gemstone-bracelet-set','Celestial Bond','Two-bracelet set'],
 ['daisy-daydream-gemstone-convertible-wrap','Daisy Daydream','Convertible wrap']
].map(([slug,title,label],index)=>{
 const p=pieces.find(row=>row.slug===slug);
 if (!p || !p.photos.length || p.status==='sold' || p.price==null) return null;
 p.tryIndex=index;
 const {name,price,status,sizes}=p;
 const {small,large}=p.photos[p.cover]||p.photos[0];
 const variants=p.options.length?p.options:Array.from(sizes.matchAll(/([\d.]+) in \(\$([\d.]+)\)/g),m=>[m[1]+' in',+m[2]]);
 const choices=variants.length?variants:[[sizes.split(';')[0]||'One size',price]];
 const description=label+(choices.length===1?' · '+choices[0][0]:'');
 return {slug,title,name,price,status,small,large,choices,description};
});
const tryOut=path.join(OUT,'try-on');
await mkdir(tryOut,{recursive:true});
for(const f of ['try.js','angle.webp','wrist.webp'])await copyFile(path.join(ROOT,'src/try-on',f),path.join(tryOut,f));
const tryTemplate=await readFile(path.join(ROOT,'src/try-on/index.html'),'utf8');
await writeFile(path.join(tryOut,'index.html'),tryTemplate.replace('{{URL}}',esc(abs('try-on/'))).replace('{{VERSION}}',version)
 .replace('{{CATALOG}}',()=>JSON.stringify(wristPieces).replace(/</g,'\\u003c')));

// Keep studio source archived outside the storefront output.
const lookbook = await readJson(path.join(ROOT,'content/stacks.json'), {});
for (const look of lookbook.looks || []) {
  const image = await processPhoto(look.photo);
  if (!image || !look.name || !look.pieces?.length) throw Error('Incomplete Mood Stack: ' + look.name);
  look.photo = image.large;
  for (const id of look.pieces) {
    const piece = pieces.find(p => p.slug === id && p.type === 'bracelet');
    if (!piece || piece.price == null) throw Error('Check bracelet and price: ' + id);
  }
}
const review = process.env.STACK_REVIEW === '1' && existsSync(path.join(ROOT,'.review.webp'));
if(review) await copyFile(path.join(ROOT,'.review.webp'),path.join(OUT,'review.webp'));
await mkdir(path.join(OUT,'media'), { recursive:true });
const fontDir = path.join(ROOT,'node_modules/@fontsource-variable/manrope');
await copyFile(path.join(fontDir,'files/manrope-latin-wght-normal.woff2'),path.join(OUT,'manrope.woff2'));
await copyFile(path.join(fontDir,'LICENSE'),path.join(OUT,'manrope-LICENSE.txt'));
for (const {key} of features) {
  await copyFile(path.join(ROOT,'concepts/bracelet-picker/img',key+'.webp'),path.join(OUT,'media',key+'.webp'));
}
await writeFile(path.join(OUT, 'index.html'), page({
  base: '', rel: '', title: 'Made in the Mood | Handmade Gemstone Jewelry from Utah', desc: DEFAULT_DESC,
  graph: [storeLd, personLd, { '@type': 'WebSite', '@id': abs('#website'), url: abs(''), name: 'Made in the Mood', publisher: { '@id': STORE_ID } },
    { '@type': 'ItemList', name: 'Pieces', itemListElement: pieces.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`pieces/${p.slug}/`), name: p.name })) }],
}));
for (const p of pieces) {
  const dir = path.join(OUT, 'pieces', p.slug);
  await mkdir(dir, { recursive: true });
  const desc = [priceText(p), (p.description || DEFAULT_DESC).replace(/\s+/g, ' ')].filter(Boolean).join(' · ').slice(0, 300);
  await writeFile(path.join(dir, 'index.html'), page({
    base: '../../', rel: `pieces/${p.slug}/`, title: `${p.name} | Made in the Mood`, desc, ogImage: p.photos[0]?.large, open: p.slug,
    body: pieceHtml(p, '../../'),
    graph: [productLd(p), storeLd, { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Made in the Mood', item: abs('') },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: abs('#shop') },
      { '@type': 'ListItem', position: 3, name: p.name, item: abs(`pieces/${p.slug}/`) }] }],
  }));
}

// ---------- crawler files ----------
const urls = [abs(''), abs('try-on/'), ...pieces.map((p) => abs(`pieces/${p.slug}/`))];
await writeFile(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot'];
await writeFile(path.join(OUT, 'robots.txt'), `# Made in the Mood welcomes search engines and AI assistants.\n${AI_BOTS.map((b) => `User-agent: ${b}\nAllow: /`).join('\n\n')}\n\nUser-agent: *\nAllow: /\n\nSitemap: ${abs('sitemap.xml')}\n`);
const md = (s) => String(s).replace(/\s+/g, ' ').trim();
await writeFile(path.join(OUT, 'llms.txt'), [
  '# Made in the Mood', '',
  `> ${DEFAULT_DESC}`, '',
  'Made in the Mood is a small jewelry studio run by Ashley in Utah. She makes playful, easy-to-wear pieces and bold statement designs from gemstones, pearls, Czech glass and handmade beads. Customers order by email and pay by Venmo, or buy through her Etsy shop. Custom designs are welcome.', '',
  '## Mood Stacks', '', `[Shop bracelet stacks](${abs('#stacks')}) and ask Ashley about individual pieces.`, '',
  '## Pieces', '',
  ...pieces.map((p) => `- [${p.name}](${abs(`pieces/${p.slug}/`)}): ${[TYPE_LABEL[p.type], priceText(p), STATUS_LABEL[p.status]].filter(Boolean).join(', ')}. ${md(p.description).slice(0, 180)}${md(p.description).length > 180 ? '…' : ''}`),
  '', '## Ordering', '',
  `- Email: ${settings.email || 'see the website'}`,
  ...(settings.turnaround ? [`- Typical turnaround: ${settings.turnaround.trim()}`] : []),
  ...['etsy', 'instagram', 'tiktok'].filter((k) => settings.links[k]).map((k) => `- ${settings.links[k].label}: ${settings.links[k].url}`),
  '',
].join('\n'));
const indexNowKey = existsSync(path.join(ROOT, 'indexnow-key.txt')) ? str(await readFile(path.join(ROOT, 'indexnow-key.txt'), 'utf8')) : '';
if (/^[a-f0-9]{32}$/.test(indexNowKey)) await writeFile(path.join(OUT, `${indexNowKey}.txt`), indexNowKey);

for (const p of pieces) {
  if (!p.model3d) continue;
  await mkdir(path.join(OUT, '3d', p.slug), { recursive: true });
  await copyFile(path.join(ROOT, 'src/3d', `${p.slug}.html`), path.join(OUT, '3d', p.slug, 'index.html'));
}
for (const f of ['style.css', 'app.js', 'stacks.css', 'stacks.js']) await copyFile(path.join(ROOT, 'src', f), path.join(OUT, f));
await mkdir(path.join(OUT, 'media/site'), { recursive: true });
for (const f of await readdir(path.join(ROOT, 'media/site'))) {
  if ((await stat(path.join(ROOT, 'media/site', f))).isFile()) await copyFile(path.join(ROOT, 'media/site', f), path.join(OUT, 'media/site', f));
}
await writeFile(path.join(OUT, '.nojekyll'), '');

console.log(`Built ${pieces.length} piece${pieces.length === 1 ? '' : 's'} and ${done.size} photo${done.size === 1 ? '' : 's'}.`);
if (warnings.length) { console.log('Warnings:'); for (const w of warnings) console.log(' - ' + w); }
