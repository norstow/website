import './site.css';
import './pages.css';
import { CAMPAIGN, PRODUCTS } from './data.js';
import { KIT_FORMS, resolve, render, meta, sizeTable, useTestData, footLinks, footContact, footSignup, cleanPath } from './views.js';

// local test data only; never set in the deployed build
if (import.meta.env.VITE_CAMPAIGN_TEST) Object.assign(CAMPAIGN, JSON.parse(import.meta.env.VITE_CAMPAIGN_TEST));
if (import.meta.env.VITE_TRANSMISSIONS_TEST) useTestData({ transmissions: JSON.parse(import.meta.env.VITE_TRANSMISSIONS_TEST) });

// analytics (Umami, cookieless). Does nothing unless the Umami script is on the page.
const track = (name, data) => { try { window.umami?.track(name, data); } catch { /* blocked or not loaded */ } };

// Campaign cut: ads link to norstow.com/?cut=clean and that visitor keeps the clean cut for the rest of their visit.
// A missing clean cut never falls back to the original film: the still shows instead.
{
  const cut = new URLSearchParams(location.search).get('cut');
  try { if (cut === 'clean') sessionStorage.setItem('norstow-cut', 'clean'); else if (cut === 'film') sessionStorage.removeItem('norstow-cut'); } catch { /* storage off */ }
}
const cutName = () => { try { return sessionStorage.getItem('norstow-cut') === 'clean' ? 'clean' : 'film'; } catch { return 'film'; } };
const campaignCut = () => CAMPAIGN[cutName()] || null;
const filmKey = (cut) => (cut ? cut.desktop || cut.mobile : 'none');

const header = document.getElementById('top');
const main = document.getElementById('main');
let current = resolve(location.pathname);
const setHeader = () => header.classList.toggle('solid', current.view !== 'home' || window.scrollY > 24);
window.addEventListener('scroll', setHeader, { passive: true });

// a reload starts at the top of the page, not wherever the browser last was
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

let filmWatch = null;
function initFilm() {
  const v = main.querySelector('video.film'); const cut = campaignCut(); if (!v || !cut) return;
  const btn = main.querySelector('.film-toggle'); const hero = main.querySelector('.lights');
  const small = matchMedia('(max-width: 820px)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData === true;
  let userPaused = still; // reduced motion or data saver: show the poster, play only on request
  const show = (playing) => { btn.textContent = playing ? 'Pause' : 'Play'; btn.setAttribute('aria-label', playing ? 'Pause the film' : 'Play the film'); };
  v.src = (small && cut.mobile) || cut.desktop || cut.mobile;
  v.addEventListener('play', () => show(true)); v.addEventListener('pause', () => show(false));
  v.addEventListener('error', () => { hero.classList.add('film-failed'); btn.hidden = true; }, { once: true });
  btn.addEventListener('click', () => { if (v.paused) { userPaused = false; v.play().catch(() => {}); } else { userPaused = true; v.pause(); } });
  show(false); btn.hidden = false;
  if (!userPaused) { v.preload = 'auto'; v.play().catch(() => show(false)); }
  filmWatch = new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); else if (!userPaused) v.play().catch(() => {}); });
  filmWatch.observe(v);
}

const viewKey = (r) => (r.param ? `${r.view}:${r.param}` : r.view);

function route() {
  current = resolve(location.pathname);
  filmWatch?.disconnect(); filmWatch = null;
  const cut = campaignCut();
  // The page's HTML already holds this page (written at build time). Keep it, so nothing redraws or re-animates,
  // unless this visitor needs a different campaign cut than the one written in (or it's the local dev server).
  const prerendered = main.dataset.view === viewKey(current)
    && (current.view !== 'home' || main.querySelector('.lights')?.dataset.film === filmKey(cut));
  if (!prerendered) { main.innerHTML = render(current, { cut }); main.dataset.view = viewKey(current); }
  if (current.view === 'home') initFilm();
  document.title = meta(current).title;
  const section = current.view === 'tee' || current.view === 'hoodie' ? 'shop' : current.view; // product pages sit under Shop
  document.querySelectorAll('.top nav a').forEach((a) => {
    if (a.getAttribute('href') === `/${section}`) a.setAttribute('aria-current', current.view === section ? 'page' : 'true'); else a.removeAttribute('aria-current');
  });
  const units = main.querySelector('.units');
  units?.addEventListener('click', (e) => {
    const u = e.target.closest('button')?.dataset.unit; if (!u) return;
    for (const b of units.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.unit === u));
    main.querySelector('.chart-box').innerHTML = sizeTable(PRODUCTS[current.view].chart, u);
  });
  setHeader();
}

// old #links (norstow.com/#tee) move to their clean address
{
  const legacy = location.hash.slice(1);
  if (legacy && legacy !== 'main' && resolve(`/${legacy === 'home' ? '' : legacy}`).view === legacy) history.replaceState(null, '', legacy === 'home' ? '/' : `/${legacy}`);
  else if (cleanPath(location.pathname) !== location.pathname && resolve(location.pathname).view !== 'notfound') history.replaceState(null, '', cleanPath(location.pathname) + location.search + location.hash);
}

// Links are ordinary page loads: every page is a complete HTML file, and in-place page switching makes
// iOS 26 Safari drop the header colour behind the status bar (content shows through above the header).
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href="#main"]'); if (!a) return; // skip link: no # in the address
  e.preventDefault(); main.focus();
});

// size choice (optional) and signup submit
document.addEventListener('click', (e) => {
  const b = e.target.closest('.signup .size'); if (!b) return;
  const on = b.getAttribute('aria-checked') !== 'true';
  for (const x of b.parentElement.querySelectorAll('.size')) x.setAttribute('aria-checked', 'false');
  b.setAttribute('aria-checked', String(on));
});
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('form.signup'); if (!f) return;
  e.preventDefault();
  const status = f.querySelector('.signup-status'); const input = f.querySelector('input[type=email]'); const btn = f.querySelector('button[type=submit]');
  const email = input.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status.textContent = 'Enter a full email address.'; input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
  input.removeAttribute('aria-invalid');
  const kind = f.dataset.kind; const id = KIT_FORMS[kind];
  if (!id) { status.textContent = 'Signups open shortly.'; return; }
  btn.disabled = true; status.textContent = 'One moment.';
  const body = new FormData(); body.append('email_address', email);
  const size = f.querySelector('.size[aria-checked="true"]')?.dataset.size; if (size) body.append('fields[size]', size);
  // Kit answers the same way for new and existing addresses (it never reveals who is on the list), so the message covers both.
  const done = () => { f.classList.add('done'); status.textContent = 'Check your inbox to confirm. Already on the list? Nothing more to do.'; track('signup', { form: kind }); };
  const retry = (msg = "That didn't go through. Try again in a moment.") => { status.textContent = msg; btn.disabled = false; };
  try {
    const r = await fetch(`https://app.kit.com/forms/${id}/subscriptions`, { method: 'POST', body, headers: { Accept: 'application/json' } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error(j.error || r.status);
    if (j.status === 'success') return done();
    // Kit holds back signups that look automated (often several in a row) and asks for a quick human check.
    if (j.status === 'quarantined' && j.url) {
      status.textContent = 'One more step.';
      return humanCheck(j.url, btn).then((ok) => (ok ? done() : retry('Signup not finished. Try again when ready.')));
    }
    throw new Error(j.status || 'failed');
  } catch (err) {
    track('signup-error', { form: kind });
    retry();
  }
});

// Kit's human check, shown in a frame the way Kit's own form script does: it posts "ckjs:guard:confirmed" when passed.
function humanCheck(url, returnFocus) {
  return new Promise((resolveCheck) => {
    let origin; try { origin = new URL(url).origin; } catch { return resolveCheck(false); }
    const wrap = document.createElement('div');
    wrap.className = 'guard'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', 'Confirm you are human');
    wrap.innerHTML = `<div class="guard-panel"><div class="guard-head"><p class="label">One more step</p><button type="button" class="guard-close label" aria-label="Close">Close</button></div>
      <iframe title="Human check" src="${url.replace(/"/g, '&quot;')}"></iframe>
      <p class="guard-alt">Not loading? <a href="${url.replace(/"/g, '&quot;')}" target="_blank" rel="noopener">Open the check in a new tab</a>.</p></div>`;
    const frame = wrap.querySelector('iframe');
    const finish = (ok) => { window.removeEventListener('message', onMsg); document.removeEventListener('keydown', onKey); wrap.remove(); document.documentElement.classList.remove('guard-open'); returnFocus?.focus(); resolveCheck(ok); };
    const onMsg = (ev) => {
      if (ev.origin !== origin || !ev.data || typeof ev.data !== 'object') return;
      if (ev.data.name === 'ckjs:guard:confirmed') finish(true);
      else if (ev.data.name === 'ckjs:guard:size' && Number(ev.data.height) > 0) frame.style.height = `${Math.min(Number(ev.data.height), window.innerHeight - 160)}px`;
    };
    const onKey = (ev) => { if (ev.key === 'Escape') finish(false); };
    wrap.addEventListener('click', (ev) => { if (ev.target === wrap || ev.target.closest('.guard-close')) finish(false); });
    window.addEventListener('message', onMsg); document.addEventListener('keydown', onKey);
    document.documentElement.classList.add('guard-open'); document.body.append(wrap); wrap.querySelector('.guard-close').focus();
  });
}

// footer pieces are written in at build time; fill them in when they aren't (local dev server)
const fill = (sel, html) => { const el = document.querySelector(sel); if (el && !el.children.length) el.innerHTML = html; };
fill('[data-signup="list"]', footSignup());
fill('[data-foot="links"]', footLinks());
fill('[data-foot="contact"]', footContact());

route();
window.scrollTo(0, 0);
