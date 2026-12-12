// Norstow theme: header, size chart units, size picker, email signups (Kit), the first-visit offer.
(() => {
  document.documentElement.classList.add('js');
  const cfg = (() => { try { return JSON.parse(document.getElementById('norstow-config').textContent); } catch { return {}; } })();
  const forms = cfg.forms || {};
  const offerCfg = cfg.offer || {};

  // analytics (Umami, cookieless). Does nothing unless the Umami script is on the page.
  const track = (name, data) => { try { window.umami?.track(name, data); } catch { /* blocked or not loaded */ } };
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } },
  };

  // header: see-through over the homepage hero until you scroll
  const header = document.getElementById('top');
  if (header && header.hasAttribute('data-home')) {
    const set = () => header.classList.toggle('solid', window.scrollY > 24);
    window.addEventListener('scroll', set, { passive: true }); set();
  }

  // skip link: no # in the address
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#main"]'); if (!a) return;
    e.preventDefault(); document.getElementById('main')?.focus();
  });

  // size chart: inches or cm
  const frac = (v) => { const w = Math.floor(v), f = Math.round((v - w) * 100) / 100; return `${w}${{ 0.25: '¼', 0.5: '½', 0.75: '¾' }[f] || (f ? String(f).slice(1) : '')}`; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.units button'); if (!b) return;
    const u = b.dataset.unit; const box = b.closest('details') || document;
    for (const x of b.parentElement.querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b));
    for (const td of box.querySelectorAll('td[data-in]')) {
      const v = Number(td.dataset.in);
      td.textContent = u === 'cm' ? `${(v * 2.54).toFixed(1)} cm` : `${frac(v)} in`;
    }
  });

  // optional size on email forms
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.signup .size'); if (!b) return;
    const on = b.getAttribute('aria-checked') !== 'true';
    for (const x of b.parentElement.querySelectorAll('.size')) x.setAttribute('aria-checked', 'false');
    b.setAttribute('aria-checked', String(on));
  });

  // size picker on a product that's on sale
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.buy-form .size'); if (!b || b.disabled) return;
    const f = b.closest('form');
    for (const x of f.querySelectorAll('.size')) x.setAttribute('aria-checked', String(x === b));
    f.querySelector('input[name="id"]').value = b.dataset.variant;
    const btn = f.querySelector('button[type="submit"]'); btn.disabled = false; btn.textContent = 'Add to cart';
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('.buy-form'); if (!f) return;
    const id = f.querySelector('input[name="id"]');
    if (!id.value) { e.preventDefault(); return; }
    track('add-to-cart', { size: f.querySelector('.size[aria-checked="true"]')?.textContent || '' });
  });

  // cart: quantity steppers update the cart right away
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.qty button'); if (!b) return;
    const input = b.parentElement.querySelector('input');
    input.value = Math.max(0, (Number(input.value) || 0) + Number(b.dataset.step));
    const f = b.closest('form'); const u = f.querySelector('.cart-update'); f.requestSubmit ? f.requestSubmit(u) : u.click();
  });
  document.addEventListener('change', (e) => {
    const input = e.target.closest('.qty input'); if (!input) return;
    const f = input.closest('form'); const u = f.querySelector('.cart-update'); f.requestSubmit ? f.requestSubmit(u) : u.click();
  });

  // copy the code
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const code = b.dataset.copy;
    try { await navigator.clipboard.writeText(code); b.textContent = 'Copied'; setTimeout(() => { b.textContent = code; }, 1600); track('offer-copy'); } catch { /* clipboard off: the code is on screen */ }
  });

  // password page: reopen the password box after a wrong password
  const pwErr = document.querySelector('.pw-form .signup-status'); if (pwErr) pwErr.closest('details').open = true;

  // email signup (Kit)
  document.addEventListener('submit', async (e) => {
    const f = e.target.closest('form.signup[data-kind]'); if (!f) return;
    e.preventDefault();
    const status = f.querySelector('.signup-status'); const input = f.querySelector('input[type=email]'); const btn = f.querySelector('button[type=submit]');
    const email = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status.textContent = 'Enter a full email address.'; input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
    input.removeAttribute('aria-invalid');
    const kind = f.dataset.kind; const id = forms[kind];
    if (!id) { status.textContent = 'Signups open shortly.'; return; }
    btn.disabled = true; status.textContent = 'One moment.';
    const body = new FormData(); body.append('email_address', email);
    const size = f.querySelector('.size[aria-checked="true"]')?.dataset.size; if (size) body.append('fields[size]', size);
    // Kit answers the same way for new and existing addresses (it never reveals who is on the list), so the message covers both.
    const done = () => {
      f.classList.add('done');
      const inOffer = f.closest('.offer');
      status.textContent = inOffer ? 'Check your inbox to confirm.' : 'Check your inbox to confirm. Already on the list? Nothing more to do.';
      if (kind === 'list') store.set('norstow-offer', 'joined');
      if (inOffer) { const c = inOffer.querySelector('.offer-code'); if (c) c.hidden = false; }
      track('signup', { form: inOffer ? 'offer' : kind });
    };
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
    } catch {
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
      const finish = (ok) => { window.removeEventListener('message', onMsg); document.removeEventListener('keydown', onKey, true); wrap.remove(); document.documentElement.classList.remove('guard-open'); returnFocus?.focus(); resolveCheck(ok); };
      const onMsg = (ev) => {
        if (ev.origin !== origin || !ev.data || typeof ev.data !== 'object') return;
        if (ev.data.name === 'ckjs:guard:confirmed') finish(true);
        else if (ev.data.name === 'ckjs:guard:size' && Number(ev.data.height) > 0) frame.style.height = `${Math.min(Number(ev.data.height), window.innerHeight - 160)}px`;
      };
      const onKey = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); finish(false); } };
      wrap.addEventListener('click', (ev) => { if (ev.target === wrap || ev.target.closest('.guard-close')) finish(false); });
      window.addEventListener('message', onMsg); document.addEventListener('keydown', onKey, true);
      document.documentElement.classList.add('guard-open'); document.body.append(wrap); wrap.querySelector('.guard-close').focus();
    });
  }

  // First-visit offer: once per browser, a few seconds in. ?offer in the address shows it again (for testing).
  const offer = document.querySelector('.offer');
  const forced = new URLSearchParams(location.search).has('offer');
  const quietPage = ['cart', 'password', '404'].includes(cfg.template) || (cfg.template === 'page' && (cfg.suffix === 'confirmed' || cfg.page === 'confirmed'));
  if (offer && offerCfg.on && (forced || (!quietPage && !store.get('norstow-offer')))) {
    let lastFocus = null;
    const close = () => {
      offer.classList.remove('on'); document.documentElement.classList.remove('offer-open');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => { offer.hidden = true; }, 350);
      lastFocus?.focus?.();
    };
    const onKey = (e) => { if (e.key === 'Escape' && !document.documentElement.classList.contains('guard-open')) close(); };
    const open = () => {
      if (document.documentElement.classList.contains('guard-open')) return;
      lastFocus = document.activeElement;
      offer.hidden = false; document.documentElement.classList.add('offer-open');
      requestAnimationFrame(() => requestAnimationFrame(() => offer.classList.add('on')));
      offer.querySelector('.offer-close').focus({ preventScroll: true });
      document.addEventListener('keydown', onKey);
      if (!store.get('norstow-offer')) store.set('norstow-offer', 'seen');
      track('offer-open');
    };
    offer.addEventListener('click', (e) => { if (e.target === offer || e.target.closest('.offer-close')) close(); });
    // keep keyboard focus inside the offer while it's open
    offer.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const items = [...offer.querySelectorAll('button:not([disabled]), input, a[href]')].filter((x) => x.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    setTimeout(open, forced ? 300 : Math.max(0, Number(offerCfg.delay) || 0) * 1000);
  }
})();
