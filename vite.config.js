import { defineConfig, loadEnv } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { SITE } from './src/site/data.js';
import { allPages, render, meta, resolve, useTestData, footLinks, footContact, footSignup } from './src/site/views.js';

// Every page gets its own HTML file with its real content, title, description, link preview and structured data
// already written in (dist/shop.html, dist/transmissions/001.html, ...). GitHub Pages serves /shop from shop.html,
// so addresses have no #, work when reloaded or shared, and read correctly to search engines and link previews
// that don't run JavaScript. The sitemap is written from the same list of pages.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const abs = (p) => (/^https?:/.test(p) ? p : `${SITE.url}${p}`);
const pageUrl = (r) => abs(r.view === 'transmissions' ? '/transmissions/' : r.path);

function pageHtml(shell, route) {
  const m = meta(route);
  const url = pageUrl(route);
  const key = route.param ? `${route.view}:${route.param}` : route.view;
  const set = (html, re, val) => { if (!re.test(html)) throw new Error(`page template is missing ${re}`); return html.replace(re, val); };
  let h = shell;
  h = set(h, /<title>[^<]*<\/title>/, `<title>${esc(m.title)}</title>`);
  h = set(h, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(m.description)}">`);
  h = set(h, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(m.title)}">`);
  h = set(h, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(m.description)}">`);
  h = set(h, /<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(m.title)}">`);
  h = set(h, /<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(m.description)}">`);
  h = set(h, /<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${esc(abs(m.image))}">`);
  h = set(h, /<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${esc(abs(m.image))}">`);
  h = set(h, /<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${esc(m.imageAlt)}">`);
  if (m.image !== '/images/og.jpg') h = h.replace(/<meta property="og:image:width"[^>]*>\n<meta property="og:image:height"[^>]*>\n/, m.image === '/images/og-tee.jpg' ? '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n' : '');
  if (route.view === 'notfound') {
    h = h.replace(/<link rel="canonical"[^>]*>\n/, '').replace(/<meta property="og:url"[^>]*>\n/, '');
  } else {
    h = set(h, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
    h = set(h, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  }
  if (m.noindex) h = h.replace('</title>', '</title>\n<meta name="robots" content="noindex">');
  // the header is solid from first paint on every page but the homepage (where it sits over the hero until you scroll)
  if (route.view !== 'home') h = set(h, /<header class="top" id="top">/, '<header class="top solid" id="top">');
  if (m.jsonld) h = h.replace('</head>', `<script type="application/ld+json">${JSON.stringify(m.jsonld).replace(/</g, '\\u003c')}</script>\n</head>`);
  if (SITE.umamiId) h = h.replace('</head>', `<script defer src="https://cloud.umami.is/script.js" data-website-id="${esc(SITE.umamiId)}" data-domains="norstow.com"></script>\n</head>`);
  h = set(h, /<main id="main" tabindex="-1"><\/main>/, `<main id="main" tabindex="-1" data-view="${key}">${render(route)}</main>`);
  h = set(h, /<div data-signup="list"><\/div>/, `<div data-signup="list">${footSignup()}</div>`);
  h = set(h, /<div data-foot="contact"><\/div>/, `<div data-foot="contact">${footContact()}</div>`);
  h = set(h, /<div data-foot="links"><\/div>/, `<div data-foot="links">${footLinks()}</div>`);
  return h;
}

const pageFiles = () => {
  let dist = path.resolve('dist');
  return {
    name: 'norstow-page-files',
    configResolved(config) { dist = path.resolve(config.root, config.build.outDir); },
    closeBundle() {
      const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
      const pages = allPages();
      for (const r of pages) {
        // the archive index sits inside its folder (transmissions/index.html) because entries live in that folder too
        const file = r.path === '/' ? 'index.html' : r.view === 'transmissions' ? 'transmissions/index.html' : `${r.path.slice(1)}.html`;
        fs.mkdirSync(path.dirname(path.join(dist, file)), { recursive: true });
        fs.writeFileSync(path.join(dist, file), pageHtml(shell, r));
      }
      // GitHub Pages answers unknown addresses with this file and a real 404 status
      fs.writeFileSync(path.join(dist, '404.html'), pageHtml(shell, resolve('/__missing__')));
      const today = new Date().toISOString().slice(0, 10);
      const urls = pages.filter((r) => !meta(r).noindex).map((r) => `  <url><loc>${pageUrl(r)}</loc><lastmod>${today}</lastmod></url>`);
      fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
    },
  };
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const txTest = process.env.VITE_TRANSMISSIONS_TEST || env.VITE_TRANSMISSIONS_TEST;
  if (txTest) useTestData({ transmissions: JSON.parse(txTest) }); // local tests only
  return {
    base: '/',
    plugins: [pageFiles()],
    build: { outDir: 'dist', assetsInlineLimit: 0, target: 'es2022' },
  };
});
