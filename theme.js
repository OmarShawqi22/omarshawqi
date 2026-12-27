/* Dark / light theme switch.
   Computers: the new theme spreads out from the toggle like ink in water, with a glowing rim
   (View Transitions), the same effect as orafdev.tech.
   Phones, tablets and browsers without View Transitions: a sky rises over the page with the sun or
   the moon, the colours change behind it, and it lifts away. Only transforms move, so the graphics
   card does all the work and the slow part (recolouring the page) is never seen.
   Reduced-motion users get an instant switch. The saved choice is applied in <head> before the page paints. */
(function () {
    const doc = document.documentElement;
    const tx = s => (window.AR_TEXT && AR_TEXT[s]) || s;
    const btn = document.querySelector('[data-theme-toggle]');
    if (!btn) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const meta = document.querySelector('meta[name="theme-color"]');
    const small = window.matchMedia('(pointer: coarse), (max-width: 900px)');
    const useInk = () => !!document.startViewTransition && !small.matches;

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
        if (inks.length || reduced || !useInk()) return;
        ['ink-mask', 'ink-glow'].forEach(n => { const i = new Image(); i.src = `/images/ink/${n}.webp`; i.decode().catch(() => {}); inks.push(i); });
    };
    btn.addEventListener('pointerenter', warm, { once: true });
    btn.addEventListener('focus', warm, { once: true });
    window.addEventListener('load', () => setTimeout(warm, 2500), { once: true });

    /* ---- the sky (phones) ---- */
    const RAYS = Array.from({ length: 12 }, (_, i) => `<path d="M100 14v20" transform="rotate(${i * 30} 100 100)"/>`).join('');
    const SUN = `<svg viewBox="0 0 200 200" aria-hidden="true"><g stroke="#f59e0b" stroke-width="7" stroke-linecap="round">${RAYS}</g><circle cx="100" cy="100" r="50" fill="#fbbf24"/><circle cx="100" cy="100" r="40" fill="#fcd34d"/></svg>`;
    const MOON = '<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M126 36a70 70 0 1 0 38 92 56 56 0 0 1-38-92z" fill="#dbeafe"/><g fill="#a9c8ee"><circle cx="72" cy="92" r="9"/><circle cx="94" cy="134" r="12"/><circle cx="64" cy="124" r="5"/></g></svg>';
    const frames = n => new Promise(done => { const f = () => n-- ? requestAnimationFrame(f) : done(); f(); });
    let busy = false;
    const sky = async () => {
        if (busy) return;
        busy = true;
        const day = doc.dataset.theme !== 'light';
        const el = document.createElement('div');
        el.className = 'sky ' + (day ? 'sky--day' : 'sky--night');
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = `<div class="sky-orb">${day ? SUN : MOON}</div>`;
        window.dispatchEvent(new Event('inkstart')); // the 3D scene and the stars rest
        try {
            document.body.appendChild(el);
            // the orb takes longer than the sky, so something still moves while the page recolours behind it
            el.firstChild.animate([{ transform: 'translateY(45vh) rotate(-70deg) scale(.5)' }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'backwards' });
            await el.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3, .6, .3, 1)', fill: 'both' }).finished;
            flip();
            await frames(2);
            doc.classList.remove('theme-switching');
            await frames(2);
            await new Promise(r => setTimeout(r, 160)); // a beat to see the sun or the moon
            await el.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], { duration: 460, easing: 'cubic-bezier(.6, 0, .5, 1)', fill: 'both' }).finished;
        } finally {
            el.remove();
            busy = false;
            window.dispatchEvent(new Event('inkend'));
        }
    };

    let current = null; // the switch now running; a new click cuts it short and starts from there
    btn.addEventListener('click', () => {
        if (!reduced && !useInk() && btn.animate) { sky(); return; }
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
