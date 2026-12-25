/* Dark / light theme switch.
   The new theme spreads out from the toggle like ink in water, with a glowing rim (View Transitions),
   the same effect as orafdev.tech. Browsers without View Transitions, and reduced-motion users,
   get an instant switch. The saved choice is applied in <head> before the page paints. */
(function () {
    const doc = document.documentElement;
    const tx = s => (window.AR_TEXT && AR_TEXT[s]) || s;
    const btn = document.querySelector('[data-theme-toggle]');
    if (!btn) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const meta = document.querySelector('meta[name="theme-color"]');

    const sync = () => {
        const light = doc.dataset.theme === 'light';
        btn.setAttribute('aria-label', light ? tx("Switch to dark mode") : tx("Switch to light mode"));
        btn.setAttribute('aria-pressed', String(light));
        if (meta) meta.content = light ? '#f2f7fd' : '#020617';
    };
    const flip = () => {
        doc.classList.add('theme-switching');
        doc.dataset.theme = doc.dataset.theme === 'light' ? 'dark' : 'light';
        try { localStorage.setItem('omar-theme', doc.dataset.theme); } catch (e) {}
        sync();
        window.dispatchEvent(new CustomEvent('themechange', { detail: doc.dataset.theme }));
    };

    btn.addEventListener('click', () => {
        if (reduced || !document.startViewTransition) {
            flip();
            requestAnimationFrame(() => requestAnimationFrame(() => doc.classList.remove('theme-switching')));
            return;
        }
        const r = btn.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        doc.style.setProperty('--ink-x', `${x}px`);
        doc.style.setProperty('--ink-y', `${y}px`);
        doc.style.setProperty('--ink-s', `${Math.ceil(reach / 0.25)}px`); // the ink is solid out to 25% of the mask
        doc.classList.add('ink-switch');
        const glow = document.createElement('div');
        glow.className = 'ink-glow';
        glow.setAttribute('aria-hidden', 'true');
        const vt = document.startViewTransition(() => { flip(); document.body.appendChild(glow); });
        vt.ready.then(() => glow.classList.add('is-on')).catch(() => {});
        vt.finished.finally(() => { glow.remove(); doc.classList.remove('ink-switch', 'theme-switching'); });
    });
    sync();
})();
