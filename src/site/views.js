// Page content as plain HTML strings. No browser APIs here: the build uses these same functions to write every
// page's content into its HTML file (so search engines, link previews and visitors without JavaScript see the
// real page), and the browser uses them to switch pages without a reload.
import { SITE, PRODUCTS, DROPS, TRANSMISSIONS, SHOP_INFO, CAMPAIGN } from './data.js';

let TX = TRANSMISSIONS; // replaced only by local tests (see useTestData)
export const useTestData = ({ transmissions } = {}) => { if (transmissions) TX = transmissions; };
export const transmissions = () => TX;

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad3 = (n) => String(n).padStart(3, '0');
export const dropLabel = (d) => `Drop ${pad3(d.number)}`;
export const txLabel = (t) => `Transmission ${pad3(t.number)}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
const money = (p) => (p.price == null ? '' : `$${Number.isInteger(p.price) ? p.price : p.price.toFixed(2)}`);

// the drop a product belongs to, and the drop the homepage leads with (newest that isn't archived)
const dropOf = (slug) => DROPS.find((d) => d.products.includes(slug));
export const currentDrop = () => [...DROPS].reverse().find((d) => d.status !== 'archived') || DROPS[DROPS.length - 1];
const dropWhen = (d) => (d.status === 'live' ? 'Out now' : d.releaseDate ? `Releases ${longDate(d.releaseDate)}` : '');

const NOGRAB = 'draggable="false" oncontextmenu="return false"';
const frac = (v) => { const w = Math.floor(v), f = v - w; return `${w}${{ 0.25: '¼', 0.5: '½', 0.75: '¾' }[f] || ''}`; };

// The backlit look is baked into still images (tools/bake_light.py), so phones never draw it with live blur.
// The hoodie image is its outline only: nothing of the design is in it.
const LIT = {
  tee: { img: 'tee-lit', w: 1400, h: 1491, glow: 'tee-glow', gw: 700, gh: 723 },
  hoodie: { img: 'hoodie-shadow', w: 1400, h: 1623, glow: 'hoodie-glow', gw: 700, gh: 757 },
};
const frame = (p, sizes, eager = false) => {
  const k = LIT[p.render];
  return `<div class="frame frame-${p.render}"><div class="frame-glow" aria-hidden="true"></div><div class="frame-item">
    <img class="fglow" src="/images/${k.glow}.webp" width="${k.gw}" height="${k.gh}" alt="" aria-hidden="true" decoding="async" ${NOGRAB}>
    <img class="garment" src="/images/${k.img}-1400.webp" srcset="/images/${k.img}-800.webp 800w, /images/${k.img}-1400.webp 1400w" sizes="${sizes}" width="${k.w}" height="${k.h}" alt="${esc(p.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" ${NOGRAB}>
  </div></div>`;
};

// real product photographs, when they exist: a swipeable strip on phones, a stack on desktop
const gallery = (p) => `<div class="gallery" role="region" aria-label="${esc(p.name)} photos" tabindex="0">${p.photos.map((ph, i) => `<figure class="shot">
    <img src="${ph.src}-1600.webp" srcset="${ph.src}-800.webp 800w, ${ph.src}-1600.webp 1600w" sizes="(max-width: 820px) 86vw, 56vw" width="${ph.w}" height="${ph.h}" alt="${esc(ph.alt)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async">
    ${ph.label ? `<figcaption class="label muted">${esc(ph.label)}</figcaption>` : ''}</figure>`).join('')}</div>`;
const media = (p, sizes, eager) => (p.photos.length ? gallery(p) : frame(p, sizes, eager));

// shop cards
const cardSub = (p) => ({ upcoming: `${p.colorway} · Notify me`, available: p.colorway, 'sold-out': `${p.colorway} · Sold out`, unrevealed: 'Be the first to see it' }[p.status] || '');
const card = (p, sizes, hx = 'h3') => `<a class="print" href="/${p.slug}">
  ${media(p, sizes)}
  <span class="spine label" aria-hidden="true">${esc(p.status === 'unrevealed' ? 'Not yet' : p.colorway)}</span>
  <div class="print-cap"><${hx} class="serif">${esc(p.name)}</${hx}><span class="price">${p.status === 'unrevealed' ? '<em>Not yet.</em>' : money(p)}</span><span class="label muted">${esc(cardSub(p))}</span></div></a>`;
const CARD_SIZES = ['(max-width: 820px) 80vw, 36vw', '(max-width: 820px) 74vw, 33vw'];
const prints = (d, hx = 'h3') => `<div class="prints">${d.products.map((s, i) => card(PRODUCTS[s], CARD_SIZES[i % 2], hx)).join('')}</div>`;

// email signups (Kit). One form per product plus the general list, so Kit shows where each signup came from.
// Without JavaScript the form still posts straight to Kit.
export const KIT_FORMS = { tee: '10293345', hoodie: '10293352', list: '10294857' };
export const signup = (kind, { sizes = null, button = 'Notify me' } = {}) => `<form class="signup" data-kind="${kind}" action="https://app.kit.com/forms/${KIT_FORMS[kind]}/subscriptions" method="post" novalidate>
  ${sizes ? `<fieldset class="sizes"><legend class="label muted">Size <span class="opt">optional</span></legend><div class="size-row" role="radiogroup" aria-label="Size">${sizes.map((sz) =>
    `<button type="button" class="size" role="radio" aria-checked="false" data-size="${sz}">${sz}</button>`).join('')}</div></fieldset>` : ''}
  <label class="label muted" for="email-${kind}">Email</label>
  <div class="signup-row"><input id="email-${kind}" name="email_address" type="email" autocomplete="email" inputmode="email" required placeholder="you@example.com"><button class="btn label" type="submit">${button}</button></div>
  <p class="signup-note">Only emails about Norstow. Unsubscribe anytime. <a href="/privacy">Privacy</a></p>
  <p class="signup-status serif" role="status" aria-live="polite"></p>
</form>`;

export const sizeTable = (chart, unit) => {
  const f = (v) => (unit === 'cm' ? (v * 2.54).toFixed(1) : frac(v));
  return `<table class="chart"><thead><tr><th scope="col">Size</th><th scope="col">Body length</th><th scope="col">Chest, flat</th></tr></thead>
    <tbody>${chart.map(([s, l, c]) => `<tr><th scope="row">${s}</th><td>${f(l)} ${unit}</td><td>${f(c)} ${unit}</td></tr>`).join('')}</tbody></table>`;
};

const crumbs = (p) => { const d = dropOf(p.slug); return `<p class="crumbs label"><a href="/shop">Shop</a> <span class="muted">/ ${d ? `${dropLabel(d)} / ` : ''}${esc(p.name)}</span></p>`; };

// what a product page offers depends on its status
const buyBlock = (p) => {
  const d = dropOf(p.slug);
  if (p.status === 'available' && p.buyUrl) return `<a class="btn label buy" href="${esc(p.buyUrl)}" data-umami-event="buy-click" data-umami-event-product="${p.slug}">Buy</a>`;
  const line = p.status === 'sold-out' ? 'Sold out. Get an email if it comes back.'
    : d && d.releaseDate && d.status !== 'live' ? `${dropLabel(d)} opens ${longDate(d.releaseDate)}. Get an email when it does.`
    : `Get an email when ${d ? dropLabel(d) : 'it'} opens.`;
  return `<div class="notify"><p class="notify-line">${line}</p>${signup(p.slug, { sizes: p.sizes })}</div>`;
};
const policyBlock = (p) => (SHOP_INFO.shipping || SHOP_INFO.returns
  ? `<details><summary class="label">Shipping and returns</summary>${p.shippingTime ? `<p><strong>${esc(p.shippingTime)}</strong></p>` : ''}${SHOP_INFO.shipping ? `<p>${esc(SHOP_INFO.shipping)}</p>` : ''}${SHOP_INFO.returns ? `<p>${esc(SHOP_INFO.returns)}</p>` : ''}${SHOP_INFO.damaged ? `<p>${esc(SHOP_INFO.damaged)}</p>` : ''}${SHOP_INFO.missing ? `<p>${esc(SHOP_INFO.missing)} <a href="mailto:${esc(SITE.contact)}">${esc(SITE.contact)}</a>.</p>` : ''}</details>` : '');

const productPage = (p) => {
  if (p.status === 'unrevealed') return `<section class="pdp"><div class="wrap pdp-grid">
    <div class="media-one">${frame(p, '(max-width: 820px) 74vw, 42vw', true)}</div>
    <aside class="info">
      ${crumbs(p)}
      <h1 class="display">Not yet.</h1>
      <p class="label muted">${esc(p.name)}</p>
      <p class="lead serif">Be the first to see it.</p>
      ${signup(p.slug, { button: 'Tell me first' })}
    </aside>
  </div></section>`;
  return `<section class="pdp"><div class="wrap pdp-grid">
    <div class="media-one${p.photos.length ? ' has-gallery' : ''}">${media(p, '(max-width: 820px) 80vw, 46vw', true)}</div>
    <aside class="info">
      ${crumbs(p)}
      <h1 class="serif">${esc(p.name)}</h1>
      <p class="label muted">${esc(p.colorway)}</p>
      <div class="meta"><span class="price">${money(p)}</span></div>
      <p class="desc">${esc(p.description)}</p>
      ${buyBlock(p)}
      <div>
        <details open><summary class="label">Fabric and fit</summary><ul>${p.details.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>
        ${p.print ? `<details><summary class="label">Print</summary><p>${esc(p.print)}</p></details>` : ''}
        ${p.chart ? `<details><summary class="label">Size chart</summary>
          <div class="units" role="group" aria-label="Units"><button type="button" data-unit="in" aria-pressed="true">Inches</button><button type="button" data-unit="cm" aria-pressed="false">cm</button></div>
          <div class="chart-box">${sizeTable(p.chart, 'in')}</div>
          ${p.model ? `<p class="fit-model">Model is ${esc(p.model.height)}, ${esc(p.model.weight)}, wearing ${esc(p.model.size)}.</p>` : ''}
          <p class="small">Garment measurements, laid flat. Body length: from the high point of the shoulder to the hem, at the back. Chest: straight across, 1 inch below the armholes.</p></details>` : ''}
        ${policyBlock(p)}
      </div>
    </aside>
  </div></section>`;
};

const dropHead = (d, tag = 'h2') => {
  const when = dropWhen(d);
  return `<div class="wall-head"><${tag} class="label" id="drop-${pad3(d.number)}">${dropLabel(d)}${d.name ? ` · ${esc(d.name)}` : ''}</${tag}><p class="small">${[when, d.summary].filter(Boolean).map(esc).join(' · ')}</p></div>
    ${d.description ? `<p class="drop-desc serif">${esc(d.description)}</p>` : ''}`;
};

// hero: campaign film when it exists, otherwise the backlit tee
const hero = (cut) => {
  const d = currentDrop();
  const visual = cut
    ? `<div class="film-wrap"><video class="film" muted playsinline loop preload="none" ${cut.poster ? `poster="${cut.poster}"` : ''} aria-hidden="true"></video><div class="film-shade" aria-hidden="true"></div></div>
    <button type="button" class="film-toggle label" hidden>Pause</button>`
    : `<div class="backlight" aria-hidden="true"></div>
    <div class="tee">
      <img class="tglow" src="/images/tee-glow-hero.webp" width="960" height="992" alt="" aria-hidden="true" decoding="async" ${NOGRAB}>
      <img class="tdark" src="/images/tee-dark-800.webp" width="800" height="852" alt="" aria-hidden="true" decoding="async" ${NOGRAB}>
      <a class="tee-link" href="/tee" aria-label="View the Heavyweight Tee"><img class="tlit" src="/images/tee-hero-1400.webp" srcset="/images/tee-hero-800.webp 800w, /images/tee-hero-1400.webp 1400w"
        sizes="(max-width: 820px) 92vw, 52vw" width="1400" height="1491" alt="The Norstow heavyweight tee in washed black, backlit" fetchpriority="high" decoding="async" ${NOGRAB}></a>
    </div>`;
  return `<section class="lights${cut ? ' has-film' : ''}" aria-label="Norstow" data-film="${cut ? esc(cut.desktop || cut.mobile) : 'none'}">
    ${visual}
    <div class="lights-copy">
      <p class="label hero-kicker">Norstow clothing · ${dropLabel(d)}</p>
      <h1 class="display say">Say less.</h1>
      <div class="say-row">
        <p class="say-sub serif">Nothing to prove. No one to impress.</p>
        <a class="btn label hero-cta" href="/shop" data-umami-event="hero-shop">Shop ${dropLabel(d)}</a>
      </div>
    </div>
  </section>`;
};

const filmBlock = (f, label) => `<video class="tx-film" controls playsinline preload="none" ${f.poster ? `poster="${f.poster}"` : ''} width="${f.w || 1920}" height="${f.h || 1080}" aria-label="${esc(label)}"><source src="${f.src}" type="video/mp4"></video>`;
const photoBlock = (ph) => `<figure class="tx-photo"><img src="${ph.src}" width="${ph.w}" height="${ph.h}" alt="${esc(ph.alt)}" loading="lazy" decoding="async"></figure>`;
const txCover = (t) => (t.film?.poster || t.photos?.[0]?.src || null);

const VIEWS = {
  home: ({ cut = CAMPAIGN.film } = {}) => {
    const d = currentDrop();
    return `
  ${hero(cut)}
  <section class="wall" aria-labelledby="drop-${pad3(d.number)}">
    <div class="wall-ghost display" aria-hidden="true">${dropLabel(d)}</div>
    <div class="wrap">
      ${dropHead(d)}
      ${prints(d)}
    </div>
  </section>
  <section class="statement" aria-label="About Norstow">
    <div class="wrap statement-grid">
      <img class="statement-mark" src="/images/n-concrete-mark-240.webp" srcset="/images/n-concrete-mark-120.webp 120w, /images/n-concrete-mark-240.webp 240w" sizes="76px" width="240" height="268" alt="" loading="lazy" decoding="async">
      <div>
        <p class="statement-text serif">Norstow exists without a face. Built around the idea that clothing can communicate more than the person wearing it.</p>
        <p class="statement-tag display">No personalities. No explanations.</p>
      </div>
    </div>
  </section>`;
  },

  shop: () => {
    const shown = [...DROPS].reverse(); // newest first
    if (shown.length === 1) {
      const d = shown[0];
      return `<section class="pdp"><div class="wrap">
    <div class="wall-head"><h1 class="label" id="drop-${pad3(d.number)}">Shop · ${dropLabel(d)}${d.name ? ` · ${esc(d.name)}` : ''}</h1><p class="small">${[dropWhen(d), d.summary].filter(Boolean).map(esc).join(' · ')}</p></div>
    ${d.description ? `<p class="drop-desc serif">${esc(d.description)}</p>` : ''}
    ${prints(d, 'h2')}
  </div></section>`;
    }
    return `<section class="pdp"><div class="wrap"><h1 class="label shop-h">Shop</h1>
    ${shown.map((d) => `<section class="drop" aria-labelledby="drop-${pad3(d.number)}">${dropHead(d)}${prints(d)}</section>`).join('')}
  </div></section>`;
  },

  tee: () => productPage(PRODUCTS.tee),
  hoodie: () => productPage(PRODUCTS.hoodie),

  about: () => `<section class="about"><div class="wrap about-grid">
    <figure class="mono-panel">
      <img src="/images/n-concrete-1000.webp" srcset="/images/n-concrete-600.webp 600w, /images/n-concrete-1000.webp 1000w" sizes="(max-width: 820px) 92vw, 40vw"
        width="1000" height="1000" alt="The Norstow N" fetchpriority="high" decoding="async">
    </figure>
    <div class="about-copy">
      <h1 class="display">Recognized. Never known.</h1>
      <div class="about-text">
        <p class="lead">Norstow was built on the idea that presence does not require explanation. An identity does not need a face, and clothing does not need a personality behind it.</p>
        <p>We create understated garments for those who have nothing to prove. Clean by design. Unconventional by nature.</p>
        <p>The clothing speaks for itself.</p>
        <p class="display about-sign">Say less.</p>
      </div>
    </div>
  </div></section>`,

  privacy: () => `<section class="about"><div class="wrap prose-page">
    <h1 class="display">Privacy</h1>
    <div class="prose">
      <p>When you join the Norstow email list, we keep your email address and, if you pick one, your size.</p>
      <p>We use them only to email you about Norstow: new drops, releases and news. We don't sell or share them.</p>
      <p>The list is held for us by Kit (kit.com), our email provider. You confirm your address before you're added, and every email has an unsubscribe link. Use it and you won't hear from us again.</p>
      ${SITE.umamiId
        ? '<p>We count visits with Umami (umami.is), which doesn\'t use cookies and doesn\'t collect personal information: it records pages viewed, where visits come from, and device type, in aggregate.</p>'
        : '<p>This site doesn\'t use tracking cookies or analytics.</p>'}
      <p>Questions, or want your details deleted? Email <a href="mailto:${SITE.contact}">${SITE.contact}</a>.</p>
      <p class="small">Last updated December 9, 2026.</p>
    </div>
  </div></section>`,

  confirmed: () => `<section class="about"><div class="wrap prose-page">
    <h1 class="display">You're in.</h1>
    <p class="lead serif">First access to new drops and transmissions. We'll write when there's something to say.</p>
    <p style="margin-top:28px"><a class="btn ghost label" href="/shop">Shop ${dropLabel(currentDrop())}</a></p>
  </div></section>`,

  notfound: () => `<section class="about lost"><div class="wrap">
    <p class="label muted">404</p>
    <h1 class="display notfound-h">Remain unknown.</h1>
    <p class="lead serif" style="margin-top:24px">You're somewhere you weren't meant to be.</p>
    <p style="margin-top:32px"><a class="btn label" href="/">Return home</a></p>
  </div></section>`,

  transmissions: () => `<section class="tx-index"><div class="wrap">
    <div class="wall-head"><h1 class="label">Transmissions</h1><p class="small">${TX.length} on record</p></div>
    <ol class="tx-list" reversed>${[...TX].reverse().map((t) => { const c = txCover(t); return `<li><a class="tx-card" href="/transmissions/${pad3(t.number)}">
      ${c ? `<span class="tx-cover"><img src="${c}" alt="" loading="lazy" decoding="async"></span>` : ''}
      <span class="label muted">${txLabel(t)}</span><span class="tx-title display">${esc(t.title)}</span><time class="small muted" datetime="${t.date}">${longDate(t.date)}</time></a></li>`; }).join('')}</ol>
  </div></section>`,

  transmission: (n) => {
    const t = TX.find((x) => pad3(x.number) === n);
    return `<article class="tx"><div class="wrap">
    <p class="crumbs label"><a href="/transmissions/">Transmissions</a> <span class="muted">/ ${pad3(t.number)}</span></p>
    <header class="tx-head"><p class="label muted">${txLabel(t)}</p><h1 class="display">${esc(t.title)}</h1><time class="small muted" datetime="${t.date}">${longDate(t.date)}</time></header>
    ${t.film ? filmBlock(t.film, `${txLabel(t)}: ${t.title}`) : ''}
    ${t.text ? `<p class="tx-text serif">${esc(t.text)}</p>` : ''}
    ${t.photos?.length ? `<div class="tx-photos">${t.photos.map(photoBlock).join('')}</div>` : ''}
  </div></article>`;
  },
};

// address -> page. The archive only exists once it has something in it.
const STATIC = { '/': 'home', '/shop': 'shop', '/tee': 'tee', '/hoodie': 'hoodie', '/about': 'about', '/privacy': 'privacy', '/confirmed': 'confirmed' };
export const cleanPath = (p) => (p.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/+$/, '') || '/');
export function resolve(pathname) {
  const p = cleanPath(pathname);
  if (STATIC[p]) return { view: STATIC[p], param: null, path: p };
  if (TX.length && p === '/transmissions') return { view: 'transmissions', param: null, path: p };
  const m = p.match(/^\/transmissions\/(\d{3})$/);
  if (m && TX.some((t) => pad3(t.number) === m[1])) return { view: 'transmission', param: m[1], path: p };
  return { view: 'notfound', param: null, path: p };
}
export const render = ({ view, param }, ctx) => (view === 'transmission' ? VIEWS.transmission(param) : VIEWS[view](ctx));

// every address that gets its own HTML file at build time
export const allPages = () => [
  ...Object.keys(STATIC).map((p) => resolve(p)),
  ...(TX.length ? [resolve('/transmissions'), ...TX.map((t) => resolve(`/transmissions/${pad3(t.number)}`))] : []),
];

// titles, descriptions, link previews and structured data for each page
const abs = (p) => `${SITE.url}${p}`;
export function meta({ view, param, path }) {
  const d = currentDrop();
  const tee = PRODUCTS.tee;
  const base = { image: '/images/og.jpg', imageAlt: 'The Norstow tee in washed black, lit from behind, beside the words SAY LESS.', noindex: false, jsonld: null };
  const crumbs = (name, p) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Norstow', item: abs('/') }, { '@type': 'ListItem', position: 2, name: 'Shop', item: abs('/shop') }, { '@type': 'ListItem', position: 3, name, item: abs(p) }] });
  const offer = (p) => (p.price == null || p.status === 'unrevealed' ? null : {
    '@type': 'Offer', price: p.price.toFixed(2), priceCurrency: p.currency, url: abs(`/${p.slug}`),
    // not on sale yet reads as OutOfStock; it switches to InStock the day the status is 'available'
    availability: `https://schema.org/${p.status === 'available' ? 'InStock' : p.status === 'sold-out' ? 'SoldOut' : 'OutOfStock'}`,
    ...(p.status === 'upcoming' && dropOf(p.slug)?.releaseDate ? { availabilityStarts: dropOf(p.slug).releaseDate } : {}),
    ...(SHOP_INFO.returnsAccepted === false ? { hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: SHOP_INFO.shipsTo[0], returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted' } } : {}),
  });
  const M = {
    home: { title: 'NORSTOW — SAY LESS.', description: 'Norstow is an independent clothing label built around anonymity, individuality and understated design. No face. No noise. Say less.',
      jsonld: { '@context': 'https://schema.org', '@graph': [
        { '@type': 'Organization', '@id': abs('/#org'), name: 'Norstow', url: abs('/'), logo: abs('/icons/icon-512.png'), sameAs: [SITE.instagram] },
        { '@type': 'WebSite', '@id': abs('/#site'), name: 'Norstow', url: abs('/'), publisher: { '@id': abs('/#org') } }] } },
    shop: { title: `Shop ${dropLabel(d)} — Norstow`, description: `${dropLabel(d)} from Norstow: the heavyweight tee in washed black, and the hoodie. Not yet.` },
    tee: { title: `${tee.name}, ${tee.colorway} — Norstow`, description: `The Norstow heavyweight tee. Washed black, white wordmark, custom printed interior neck tag with size. ${money(tee)}. ${dropLabel(dropOf('tee'))}.`,
      image: '/images/og-tee.jpg', imageAlt: 'The Norstow heavyweight tee in washed black, lit from behind',
      jsonld: [{ '@context': 'https://schema.org', '@type': 'Product', name: `Norstow ${tee.name}`, color: tee.colorway, brand: { '@type': 'Brand', name: 'Norstow' },
        description: tee.description, url: abs('/tee'), image: [abs(tee.photos[0] ? `${tee.photos[0].src}-1600.webp` : '/images/tee-lit-1400.webp')],
        ...(offer(tee) ? { offers: offer(tee) } : {}) }, crumbs(tee.name, '/tee')] },
    hoodie: { title: 'Hoodie — Norstow', description: `The Norstow hoodie. ${dropLabel(dropOf('hoodie'))}. Not yet. Be the first to see it.`, jsonld: crumbs('Hoodie', '/hoodie') },
    about: { title: 'About — Norstow', description: 'Norstow exists without a face. The clothing speaks for itself. Say less.' },
    privacy: { title: 'Privacy — Norstow', description: 'What Norstow keeps when you join the email list, and how to remove it.' },
    confirmed: { title: "You're in — Norstow", description: 'You are on the Norstow list. First access to new drops and transmissions.', noindex: true },
    notfound: { title: '404 — Remain unknown. Norstow', description: "You're somewhere you weren't meant to be.", noindex: true },
    transmissions: { title: 'Transmissions — Norstow', description: 'Transmissions from Norstow. Films, photographs and drop announcements.' },
  };
  if (view === 'transmission') {
    const t = TX.find((x) => pad3(x.number) === param);
    const c = txCover(t);
    return { ...base, title: `${txLabel(t)}: ${t.title} — Norstow`, description: t.text || `${txLabel(t)} from Norstow.`, ...(c ? { image: c, imageAlt: t.title } : {}), path };
  }
  return { ...base, ...M[view], path };
}

// footer links: the archive link appears by itself once there is something in it
export const footLinks = () => `<p class="label muted">Norstow</p><a href="/shop">Shop</a>${TX.length ? '<a href="/transmissions/">Transmissions</a>' : ''}<a href="/about">About</a><a href="/privacy">Privacy</a>`;
export const footContact = () => `<p class="label muted">Contact</p><a href="mailto:${SITE.contact}" data-umami-event="email-click">${SITE.contact}</a><a href="${SITE.instagram}" rel="me noopener" target="_blank" data-umami-event="instagram-click">Instagram <span class="muted">${SITE.instagramHandle}</span></a>`;
export const footSignup = () => signup('list', { button: 'Get access' });
