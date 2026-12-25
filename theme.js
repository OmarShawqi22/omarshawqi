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

    // the ink pictures are fetched and decoded before they are needed, so the first switch does not wait for them
    const inks = [];
    const warm = () => {
        if (inks.length || reduced || !document.startViewTransition) return;
        ['ink-mask', 'ink-glow'].forEach(n => { const i = new Image(); i.src = `/images/ink/${n}.webp`; i.decode().catch(() => {}); inks.push(i); });
    };
    btn.addEventListener('pointerenter', warm, { once: true });
    btn.addEventListener('focus', warm, { once: true });
    window.addEventListener('load', () => setTimeout(warm, 2500), { once: true });

    let current = null; // the switch now running; a new click cuts it short and starts from there
    btn.addEventListener('click', () => {
        if (reduced || !document.startViewTransition) {
            flip();
            requestAnimationFrame(() => requestAnimationFrame(() => doc.classList.remove('theme-switching')));
            return;
        }
        const r = btn.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        const size = Math.ceil(reach / 0.25); // the ink is solid out to 25% of the mask
        document.querySelectorAll('.ink-glow').forEach(g => g.remove());
        const glow = document.createElement('div');
        glow.className = 'ink-glow';
        glow.setAttribute('aria-hidden', 'true');
        window.dispatchEvent(new Event('inkstart')); // the 3D scene rests while the ink spreads
        const vt = document.startViewTransition(() => {
            doc.style.setProperty('--ink-x', `${x}px`);
            doc.style.setProperty('--ink-y', `${y}px`);
            doc.style.setProperty('--ink-s', `${size}px`);
            doc.style.setProperty('--ink-k', size / 700); // the glow is a 700px picture scaled up by the graphics card
            doc.classList.add('ink-switch');
            flip();
            document.body.appendChild(glow);
        });
        current = vt;
        vt.finished.finally(() => {
            glow.remove();
            if (current !== vt) return;
            current = null;
            doc.classList.remove('ink-switch', 'theme-switching');
            window.dispatchEvent(new Event('inkend'));
        });
    });
    // The browser holds every press while a transition plays. Pressing anywhere ends it at once,
    // and the press is handed to whatever is under the pointer, so nothing feels stuck.
    let cut = false;
    window.addEventListener('pointerdown', () => { cut = !!current; if (cut) current.skipTransition(); }, true);
    window.addEventListener('click', e => {
        if (!cut || !e.isTrusted) return;
        cut = false;
        if (e.target !== doc && e.target !== document.body) return; // it already reached a real element
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const hit = el && el.closest('a, button, input, textarea, select, label, summary');
        if (hit) { hit.focus({ preventScroll: true }); hit.click(); }
    }, true);
    sync();
})();
