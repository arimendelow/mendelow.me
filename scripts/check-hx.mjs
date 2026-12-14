// Checks the built home page against the decisions it carries. Run after the build:
//
//   node scripts/check-hx.mjs <built folder>
//
// Ouro UI leads the work, Ouro is a description and then every tool in it as one list, the family bar and footer
// carry the family's links in the family's order, every link and button is an Ouro HX component, nothing caps a
// line of text, every section reads top to bottom, and the favicon is unchanged.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'node-html-parser';

const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const dir = path.resolve(process.argv[2] ?? 'dist');
const doc = parse(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'));
const family = JSON.parse(read('src/family.json'));
const text = el => el.textContent.replace(/\s+/g, ' ').trim();
const hrefs = el => el.querySelectorAll('a[href]').map(a => a.getAttribute('href'));
const served = src => fs.existsSync(path.join(dir, decodeURIComponent(src.replace(/^\//, ''))));

// The producer's decision, 2026-11-08: Ouro UI is one of Ari's biggest things, so it leads Selected work, with its
// art and both halves named. Readiness matches ouroboros.bot (Ouro HX: Use today, Ari's ruling of 2026-10-30) and Ouro AX gets no mark.
const work = doc.querySelector('#work');
assert.ok(work, 'Missing the Selected work section');
assert.deepEqual(work.querySelectorAll('.cards > article').map(a => a.id), ['ouro-ui', 'agent-experience', 'ouro', 'spoonjoy'], 'Ouro UI leads Selected work');
const lead = doc.querySelector('#ouro-ui');
assert.equal(text(lead.querySelector('h3')), 'Ouro UI');
for (const href of ['https://ui.ouroboros.bot/', 'https://github.com/ourostack/ouro-ui']) assert.ok(hrefs(lead).includes(href), `Ouro UI links to ${href}`);
// Ari, 2026-11-09: not a giant photo but a live showcase of Ouro HX's components, an island that hydrates only when
// it scrolls into view, so the rest of the page ships no extra script. Its server HTML is the whole scene. Since
// 2026-12-14 ("this checkout.tsx thing would only ever make sense to a developer"), the showcase is "Live on this page":
// controls anyone gets at a glance, which change the page itself, beside Ouro's stage.
const island = lead.querySelector('astro-island[component-export="OuroShowcase"]');
assert.ok(island, 'The Ouro UI showcase is an island');
assert.equal(island.getAttribute('client'), 'visible', 'The showcase hydrates only when it scrolls into view');
assert.equal(lead.querySelectorAll('.card-media').length, 0, 'No banner photo in the Ouro UI entry');
// The one picture in the entry is Ouro himself, 56px square on his stage, for 1x and 2x screens.
const pictures = lead.querySelectorAll('img');
assert.deepEqual(pictures.map(img => [img.getAttribute('src'), img.getAttribute('width'), img.getAttribute('height')]), [['/assets/ouro-render-128.webp', '56', '56']], 'The only picture in the Ouro UI entry is Ouro, 56px, on his stage');
assert.ok(pictures[0].closest('.ouro-stage') && pictures[0].getAttribute('srcset')?.includes('/assets/ouro-render-256.webp 2x'), 'Ouro sits on his stage, sharp on a 2x screen');
for (const src of ['/assets/ouro-render-128.webp', '/assets/ouro-render-256.webp']) assert.ok(served(src), `${src} is served`);
for (const part of ['segmented-control', 'switch', 'slider', 'celebrate', 'button']) assert.ok(island.querySelector(`[data-ouro="${part}"]`), `The showcase plays with the real ${part}`);
assert.equal(text(lead.querySelector('[data-ouro="app-window"] [data-slot="title"]')), 'Live on this page', 'The window says what it is in words anyone reads, not a file name');
assert.doesNotMatch(text(lead), /\.tsx\b/, 'No file name in the Ouro UI entry');
const caption = lead.querySelector('figure figcaption');
assert.ok(caption && hrefs(caption).includes('https://ui.ouroboros.bot/docs/'), 'The showcase links to the live components');
// The family bar hydrates on load too (2026-12-06): FamilyBar fades whichever end of its row has links cut off only once
// its script runs, and that fade is the phone's cue that the row scrolls. It adds about 3 KB gzipped on the navigation's React.
assert.deepEqual(doc.querySelectorAll('astro-island').filter(i => i.getAttribute('client') !== 'visible').map(i => i.getAttribute('component-export')).sort(), ['SiteFamilyBar', 'SiteNav'], 'Only the family bar and the navigation hydrate on load');
// The launch copy (2026-11-23): Ouro UI is the whole kit, and the entry says why, in Ari's words: a lesson one app
// teaches reaches every app, and paying stays his.
assert.match(text(lead), /Ouro UI is my biggest bet, because it touches everything else I make\./);
assert.match(text(lead), /Through Ouro UI, not once in 32 runs\. Paying stayed mine\./);
assert.match(text(lead), /live Ouro HX component/);
assert.doesNotMatch(text(doc.querySelector('main')), /under construction/i, 'Ouro HX is no longer labelled under construction');
assert.doesNotMatch(text(doc.querySelector('main')), /\b(stable|production[- ]ready)\b/i, 'Nothing is called stable or production-ready');
assert.equal(doc.querySelectorAll('img').filter(img => /ouro[ -]?ax/i.test(`${img.getAttribute('src')} ${img.getAttribute('alt')}`)).length, 0, 'Ouro AX has no mark');
assert.equal(hrefs(doc).filter(href => /ouro-ax/.test(href)).length, 0);
console.log('PASS: Ouro UI leads Selected work with "Live on this page", a showcase that hydrates when seen, Ouro its only picture, both halves and its links, and readiness stays honest.');

// Ouro on the personal site: a description, then every tool in it as one list, each row linking to its own section
// on ouroboros.bot, or to the tool's own address where it has one (Desk, desk.ouroboros.bot, since 2026-12-08: one
// flagship Desk page). Ouro UI carries the same readiness as on ouroboros.bot.
const ownAddress = { Desk: 'https://desk.ouroboros.bot/' };
const list = doc.querySelector('#ouro #ouro-tools');
assert.ok(list, 'Missing the list of Ouro tools');
const rows = list.querySelectorAll('li').map(li => ({ href: li.querySelector('a[href]')?.getAttribute('href'), name: text(li.querySelector('a[href]')), summary: text(li).slice(text(li.querySelector('a[href]')).length).trim(), img: li.querySelector('img')?.getAttribute('src') }));
assert.deepEqual(rows.map(row => row.name), ['Ouroboros', 'Desk', 'Ouro MD', 'Ouro UI', 'm365crawl', 'Ouro Shepherd', 'Ouro Butler', 'Friends', 'The factory']);
for (const row of rows) {
  if (ownAddress[row.name]) assert.equal(row.href, ownAddress[row.name], `${row.name} links to its own address`);
  else assert.match(row.href, /^https:\/\/ouroboros\.bot\/#[a-z0-9-]+$/, `${row.name} links to its section on ouroboros.bot`);
  assert.ok(row.img && served(row.img), `${row.name} shows its art`);
}
const hx = rows.find(row => row.name === 'Ouro UI');
assert.equal(hx.href, 'https://ouroboros.bot/#ouro-ui');
assert.match(hx.summary, /^For every interface you build, ready to use today$/);
assert.equal(hx.img, '/assets/ouro-hx-render-128.webp');
const mdImg = list.querySelector('img[src="/assets/ouro-md-icon.png"]');
assert.ok(mdImg?.classList.contains('tool-mark-tile'), 'Ouro MD icon carries the app-icon tile class');
console.log('PASS: Ouro lists every tool with a link to its section, and Ouro UI is ready to use today.');

const spoonjoyImgs = doc.querySelectorAll('#spoonjoy .card-media img').map(img => img.getAttribute('src'));
assert.deepEqual(spoonjoyImgs, ['/assets/spoonjoy-recipe.webp', '/assets/spoonjoy-recipe-dark.webp'], 'Spoonjoy ships both light and dark captures');
for (const src of spoonjoyImgs) assert.ok(served(src), `${src} is served`);
// The supper scene has a dusk twin for the dark theme (scripts/grade-supper-night.py), so it needs no dark-art allowance.
const supper = doc.querySelector('#working-with-agents .story-art');
assert.deepEqual(supper.querySelectorAll('picture').map(p => p.getAttribute('class')), ['shot-day', 'shot-night'], 'The supper scene ships a day and a night picture');
for (const src of supper.querySelectorAll('img, source').flatMap(el => (el.getAttribute('srcset') ?? '').split(',').map(c => c.trim().split(/\s+/)[0]))) assert.ok(served(src), `${src} is served`);
assert.ok(!(supper.getAttribute('data-ouro-allow') ?? '').includes('dark-art'), 'The supper scene shows its dusk twin in the dark theme');
const footerBand = doc.querySelector('footer .footer-band');
assert.ok(footerBand && !footerBand.classList.contains('wrap') && footerBand.getAttribute('class')?.includes('ps-[max(var(--gutter)'), 'The footer tagline uses the shared page gutters');
console.log('PASS: Spoonjoy and the supper scene carry day and night pictures, and the footer tagline uses the shared page gutters.');

// The family: the same links in the same order at the top and the foot of the page, with this site marked current
// (aria-current="true"), and the site's own navigation under the family bar.
const anchors = doc.querySelectorAll('a[href]');
const familyHrefs = family.links.map(link => link.href);
const runs = [];
for (let i = 0; i + familyHrefs.length <= anchors.length; i++) {
  const run = anchors.slice(i, i + familyHrefs.length);
  if (run.every((a, j) => a.getAttribute('href') === familyHrefs[j])) runs.push({ at: i, run });
}
assert.equal(runs.length, 2, 'The family links appear twice, in the family order: the bar and the footer');
for (const { run } of runs) {
  assert.deepEqual(run.map(text), family.links.map(link => link.label));
  assert.deepEqual(run.map(a => a.getAttribute('aria-current') ?? null), family.links.map(link => (link.id === 'ari' ? 'true' : null)), 'Ari Mendelow is the current site');
}
const navbar = doc.querySelector('[data-ouro="navbar"]');
assert.ok(navbar, 'Missing the site navigation');
const navLinks = navbar.querySelectorAll('nav a[href]').map(a => [text(a), a.getAttribute('href')]);
assert.deepEqual(navLinks, [['Agents', '/#working-with-agents'], ['Work', '/#work'], ['About', '/#about'], ['Earlier', '/#earlier'], ['Contact', '/#contact']]);
assert.ok(anchors.indexOf(runs[0].run[0]) < anchors.indexOf(navbar.querySelector('a[href]')), 'The family bar sits above the site navigation');
assert.ok(doc.querySelector('footer')?.querySelectorAll('a[href]').some(a => a === runs[1].run[0]), 'The family footer is the page footer');
// The same landmarks on every family site: the bar "Sites", the footer "All sites", the site's own nav "Primary".
assert.deepEqual(doc.querySelectorAll('nav[aria-label]').map(nav => nav.getAttribute('aria-label')), ['Sites', 'Primary', 'All sites'], 'Landmark names are Sites, Primary and All sites');
// The bar shows at every width, a phone's too (a wrapper on the navbar's surface, no desktop-only rule), and the phone
// menu lists only the site's own sections, repeating no family link. The menu mounts in the browser, so its source is
// checked here and its rendering in the CI screenshots.
assert.ok(runs[0].run[0].closest('.family-bar-wrap'), 'The family bar sits in .family-bar-wrap');
assert.doesNotMatch(read('src/styles/site.css'), /\.family-bar-wrap \{[^}]*display: none/, 'The family bar never hides on a phone');
const siteNav = read('src/components/SiteNav.tsx');
assert.match(siteNav, /menu=\{<PhoneMenu \/>\}/, 'The phone menu is the site menu');
assert.doesNotMatch(siteNav, /family\.(links|json)/, 'The phone menu repeats no family link; the bar carries them');
assert.doesNotMatch(siteNav, /<nav\b/, 'The phone menu adds no landmark of its own');
// One name, one place: the footer's own GitHub link is Ari's, and says so.
const footerLinks = doc.querySelector('footer').querySelectorAll('a[href]').map(a => [text(a), a.getAttribute('href')]);
assert.deepEqual(footerLinks.filter(([label]) => /github/i.test(label)), [['GitHub (ourostack)', 'https://github.com/ourostack'], ['My GitHub', 'https://github.com/arimendelow']], 'The footer names its two GitHub links apart');
console.log("PASS: the family bar and footer carry the family links in order, with Ari Mendelow current, above the site navigation, with the same landmark names as the family's other sites.");

// Every link and button is an Ouro HX component. The one exception is the wordmark in the navbar's brand slot,
// the site's own content there, as on ui.ouroboros.bot.
const isOuro = el => Object.keys(el.attributes).some(name => name.startsWith('data-ouro'));
const handmade = doc.querySelectorAll('a[href], button').filter(el => !isOuro(el) && el.getAttribute('data-site-brand') === undefined);
assert.deepEqual(handmade.map(el => el.toString().slice(0, 120)), [], 'Every link and button is an Ouro HX component');
console.log('PASS: every link and button is an Ouro HX component.');

// Pictures end on hard edges: no inline style fades one. The theme picker's swatches are two hard-edged halves, not a fade.
assert.equal(doc.querySelectorAll('[style]').filter(el => el.getAttribute('data-theme') === undefined && /mask|gradient/i.test(el.getAttribute('style'))).length, 0, 'No inline style fades a picture');

// The favicon is unchanged.
assert.ok(doc.querySelector('head link[rel="icon"][href="/favicon.ico"]'), 'The page links /favicon.ico');
assert.ok(served('/favicon.ico'), '/favicon.ico is served');
console.log('PASS: /favicon.ico is linked and served.');

// Ari, 2026-10-20: text flows to the full width of its column. Nothing caps a line length; the only width limit is
// the page container (.wrap). Our own stylesheets and our own markup, not Ouro HX's internals.
const ownCss = fs.readdirSync(new URL('src/styles/', root)).filter(f => f.endsWith('.css')).map(f => read(`src/styles/${f}`)).join('\n');
const caps = [...ownCss.matchAll(/^[^@\n]*\{[^}]*max-width:\s*[\d.]+(?:ch|rem|em|px)\b[^}]*\}/gm)].map(([rule]) => rule.trim());
assert.deepEqual(caps, [], 'No text has its own max-width');
const ownMarkup = [...fs.readdirSync(new URL('src/components/', root)).filter(f => /\.(tsx|astro)$/.test(f)).map(f => `src/components/${f}`), ...fs.readdirSync(new URL('src/pages/', root)).map(f => `src/pages/${f}`), ...fs.readdirSync(new URL('src/layouts/', root)).map(f => `src/layouts/${f}`)];
const capClasses = ownMarkup.flatMap(file => [...read(file).matchAll(/\bmax-w-[\w[\]().-]+/g)].map(([cls]) => `${file}: ${cls}`));
assert.deepEqual(capClasses, [], 'No text has its own max-width class');
console.log('PASS: no text has its own max-width.');

// The family has no italics (ouroboros.bot's first rule).
assert.doesNotMatch(ownCss, /font-style:\s*italic/, 'No italics');

// Ari, 2026-10-20: every section reads top to bottom. Only copy beside its own pictures (the Spoonjoy card, the RAPID
// story, the supper scene beside its story's intro, each Earlier entry and each Spoonjoy era with a screen) may use
// the split columns.
const splitRules = [...ownCss.matchAll(/([^{}]*)\{[^{}]*grid-template-columns:\s*var\(--split-cols(?:-wide)?\)[^{}]*\}/g)].map(([, selector]) => selector.trim());
const sideBySide = splitRules.filter(selector => !/^(\.(card-split|about-grid|story-head|earlier-item)|#spoonjoy-story \.beat:has\(\.beat-figure\))$/.test(selector));
assert.deepEqual(sideBySide, [], 'Only copy beside its own pictures sits in columns');
console.log('PASS: every section reads top to bottom, except copy beside its own pictures.');
