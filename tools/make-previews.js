#!/usr/bin/env node
// Build the link-preview pages and images for sharing (WhatsApp, Messages, …).
//
//   node tools/make-previews.js
//
// For every case in the packs listed in index.html it writes:
//   c/<case-id>/index.html      English preview page, forwards to  index.html#<case-id>
//   de/c/<case-id>/index.html   German preview page,  forwards to  index.html#de-<case-id>
//   de/index.html               German preview for the game itself, forwards to index.html#de
//   previews/<lang>-<id>.png    1200×630 preview images (and previews/en.png, previews/de.png)
//
// Images need a headless browser: `npm i -D playwright` once (it downloads Chromium).
// Without it, the pages are still written and use og-image.png.
// Run it again after adding or changing cases. Set BASE if the site moves.

const fs = require('fs');
const path = require('path');
const BASE = (process.env.BASE || 'https://tbwiss.github.io/floordoku/').replace(/\/?$/, '/');
const ROOT = path.resolve(__dirname, '..');

// --- load the packs exactly as index.html does
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
global.window = {};
for (const m of html.matchAll(/<script src="(packs\/[^"]+\.js)"><\/script>/g)) require(path.join(ROOT, m[1]));
const packs = (window.FLOORDOKU_PACKS || []).filter(p => p && p.cases && p.cases.length);
const cases = packs.flatMap(p => p.cases.map(c => ({ ...c, pack: p })));
const ids = cases.map(c => c.id);
const dup = ids.find((id, i) => ids.indexOf(id) !== i);
if (dup) { console.error(`Case id "${dup}" is used twice. Case ids must be unique across all packs.`); process.exit(1); }
for (const id of ids) if (!/^[a-z0-9-]+$/.test(id) || /^(en|de|poster)(-|$)/.test(id)) { console.error(`Case id "${id}" must use only a-z, 0-9 and "-", and not start with en, de or poster.`); process.exit(1); }

const tr = (o, l) => o == null ? '' : typeof o === 'string' ? o : (o[l] ?? o.en ?? '');
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const DIFF = { de: { Easy: 'Leicht', Medium: 'Mittel', Hard: 'Schwer' } };
const TXT = {
  en: { name: 'Floordoku: room for murder', desc: 'Rebuild the burned house and find who was alone with the victim. A murder-mystery logic puzzle for your phone, in English and German.', kind: 'A murder-mystery logic puzzle', open: 'Open in Floordoku', locale: 'en_US' },
  de: { name: 'Floordoku: Raum für Mord', desc: 'Bau das abgebrannte Haus wieder auf und finde heraus, wer mit dem Opfer allein war. Ein Mord-Logikrätsel fürs Handy, auf Deutsch und Englisch.', kind: 'Ein Mord-Logikrätsel', open: 'In Floordoku öffnen', locale: 'de_DE' },
};

function page({ lang, url, target, title, desc, image, alt }) {
  const imgUrl = BASE + image;
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(BASE + url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Floordoku">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(BASE + url)}">
<meta property="og:image" content="${esc(imgUrl)}">
<meta property="og:image:secure_url" content="${esc(imgUrl)}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta property="og:locale" content="${TXT[lang].locale}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(imgUrl)}">
<meta http-equiv="refresh" content="0; url=${esc(target)}">
<script>location.replace(${JSON.stringify(target)})</script>
</head>
<body style="font:17px/1.5 system-ui,sans-serif;padding:24px"><p><a href="${esc(target)}">${esc(TXT[lang].open)}</a></p></body>
</html>
`;
}

function write(rel, content) {
  const f = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
}

async function images(jobs) {
  let pw;
  try { pw = require('playwright'); } catch (e) { try { pw = require('playwright-core'); } catch (e2) { return false; } }
  const browser = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  const pg = await ctx.newPage();
  const file = 'file://' + path.join(ROOT, 'index.html');
  for (const j of jobs) {
    await pg.goto('about:blank');
    await pg.goto(`${file}#poster-${j.lang}${j.id ? '-' + j.id : ''}`);
    await pg.waitForTimeout(300);
    fs.mkdirSync(path.join(ROOT, 'previews'), { recursive: true });
    await pg.screenshot({ path: path.join(ROOT, j.image) });
  }
  await browser.close();
  return true;
}

(async () => {
  const jobs = [{ lang: 'en', image: 'previews/en.png' }, { lang: 'de', image: 'previews/de.png' }];
  for (const c of cases) for (const lang of ['en', 'de']) jobs.push({ lang, id: c.id, image: `previews/${lang}-${c.id}.png` });
  const made = await images(jobs);
  if (!made) console.log('No playwright found: skipped images (pages use og-image.png). Install once with: npm i -D playwright');
  const img = rel => fs.existsSync(path.join(ROOT, rel)) ? rel : 'og-image.png';

  write('de/index.html', page({ lang: 'de', url: 'de/', target: '../#de', title: TXT.de.name, desc: TXT.de.desc, image: img('previews/de.png'), alt: TXT.de.name }));
  for (const c of cases) {
    for (const lang of ['en', 'de']) {
      const t = tr(c.title, lang), diff = lang === 'de' ? (DIFF.de[c.diff] || c.diff) : c.diff;
      const desc = `${tr(c.blurb, lang)} ${TXT[lang].kind} · ${diff} · ${c.n}×${c.n}.`;
      const url = (lang === 'de' ? 'de/' : '') + `c/${c.id}/`;
      const target = (lang === 'de' ? '../../../#de-' : '../../#') + c.id;
      write(url + 'index.html', page({ lang, url, target, title: `${t} · Floordoku`, desc, image: img(`previews/${lang}-${c.id}.png`), alt: `${t}: ${TXT[lang].kind}` }));
    }
  }
  console.log(`Wrote preview pages for ${cases.length} cases in English and German${made ? ', with images' : ''}.`);
  console.log(`Share links look like ${BASE}c/${cases[0].id}/ and ${BASE}de/c/${cases[0].id}/`);
})().catch(e => { console.error(e); process.exit(1); });
