/* The spinning drum, the breathing headline, the film players and the small extras of /motion/. No library. */
(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const light = !!(navigator.connection && navigator.connection.saveData);
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const root = document.documentElement;
    const FILMS = ["lavish", "topchef", "mehal", "binbajash", "honey", "himma", "abubakr", "orafdev-3d"];

    /* ---------- headline ----------
       English: every letter has its own width, and the line always keeps its length.
       Arabic: the joins between letters stretch (kashida); what one join gains the other gives back. Only transforms, so it is cheap. */
    const h1 = $("h1");
    let lines = [], px = -1, near = 0;
    const head = () => {
        lines = $$("h1 > span").map(s => {
            if (!s.querySelector(".k")) {
                const L = [...s.textContent].map(c => { const i = document.createElement("i"); i.textContent = c; if (c === " ") i.className = "sp"; return i; });
                s.replaceChildren(...L); return { L };
            }
            const [a, m, b] = [s.children[1], s.children[2], s.children[3]]; return { a, m, b, w: a.offsetWidth };
        });
    };
    head(); document.fonts?.ready.then(head); addEventListener("resize", head);
    const touch = matchMedia("(pointer: coarse)").matches; let beat = 0;
    const type = t => {
        beat++;
        for (let r = 0; r < lines.length; r++) {
            const l = lines[r];
            if (l.a) {
                const d = clamp(.62 * Math.sin(t * 1.15 + r * 1.9) + near * (px - .5) * 1.1, -.72, .72);
                l.a.style.transform = `scaleX(${(1 + d).toFixed(4)})`; l.m.style.transform = `translateX(${(-l.w * d).toFixed(2)}px)`; l.b.style.transform = `translateX(${(-l.w * d).toFixed(2)}px) scaleX(${(1 - d).toFixed(4)})`;
                continue;
            }
            if (touch && beat % 4 !== r * 2) continue; // re-drawing letters is the costly part: a phone does one line at a time
            const L = l.L, n = L.length, w = []; let sum = 0;
            for (let i = 0; i < n; i++) {
                const x = (i + .5) / n, wave = Math.sin(x * 5.2 - t * 1.15 + r * 1.9), pull = near * Math.exp(-Math.pow((x - px) / .17, 2)) * 2.4;
                w[i] = Math.exp((wave + pull) * .55); sum += w[i];
            }
            for (let i = 0; i < n; i++) L[i].style.fontVariationSettings = `"wdth" ${clamp(96 * w[i] * n / sum, 52, 150).toFixed(1)}, "wght" 900`;
        }
    };

    /* ---------- drum: one video holds all eight films, one draw puts them on a turning cylinder ---------- */
    const box = $("[data-drum]"), canvas = $("canvas", box), label = $(".now b"); let front = -1;
    const N = 16, GAP = .055, W = .5625, R = N * (W + GAP) / (2 * Math.PI), STEP = 2 * Math.PI / N, HALF = STEP * W / (W + GAP) / 2;
    const go = i => { const s = document.getElementById(FILMS[i]); s.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); };
    const flat = () => { const d = document.createElement("div"); d.className = "flat"; for (const id of FILMS.slice(0, 5)) { const im = new Image(); im.src = `/motion/films/${id}.webp`; im.alt = ""; d.append(im); } canvas.replaceWith(d); $(".now").remove(); };

    const drum = async () => {
        const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
        if (!gl) return flat();
        const VS = `#version 300 es
        layout(location=0) in vec3 a; uniform mat4 P; uniform float rot, flip; uniform vec3 cam; // a = angle, y, film
        uniform float tilt; out vec2 uv; flat out float id; out float face, h; out vec3 N, V;
        void main(){
            float an = a.x + rot; uv = vec2(fract((a.x + ${HALF.toFixed(6)}) / ${STEP.toFixed(6)}) * ${(STEP / (2 * HALF)).toFixed(6)}, .5 - a.y); id = a.z;
            vec3 p = vec3(sin(an)*${R.toFixed(5)}, a.y, cos(an)*${R.toFixed(5)}); N = vec3(sin(an), 0., cos(an));
            if (flip > .5) p.y = -1.05 - p.y;
            h = p.y; vec3 w = p - cam; V = -w; face = dot(N, normalize(V));
            float c = cos(tilt), s = sin(tilt); gl_Position = P * vec4(w.x, w.y*c - w.z*s, w.y*s + w.z*c, 1.);
        }`;
        const FS = `#version 300 es
        precision highp float; in vec2 uv; flat in float id; in float face, h; in vec3 N, V; out vec4 o;
        uniform sampler2D T; uniform float speed, flip, up; uniform vec3 fog;
        vec3 film(vec2 q){ q = clamp(q, vec2(.004), vec2(.996)); return texture(T, (vec2(mod(id, 4.), floor(id / 4.)) + q) / vec2(4., 2.)).rgb; }
        void main(){
            vec2 q = uv; bool back = face < 0.; vec3 c = vec3(0.);
            for (int i = -2; i <= 2; i++) c += film(q + vec2(float(i) * speed, 0.)); c /= 5.;
            vec2 d = abs(q - .5) * vec2(.5625, 1.) - vec2(.28125, .5) + .045; float e = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .045;
            float aa = fwidth(e) + .0006, m = 1. - smoothstep(-aa, 0., e);
            vec3 r = reflect(-normalize(V), normalize(N)); float g = exp(-pow((r.x * .8 + r.y * .6 - .34) / .1, 2.));
            c += vec3(1.) * g * .13 + vec3(1., .95, 1.) * smoothstep(-.016, -.004, e) * .32;
            c *= mix(.72, 1.04, smoothstep(.1, .95, abs(face)));
            float a = m;
            if (back) { c = mix(c * .55, fog, .62); a *= .9; }
            if (flip > .5) { a *= smoothstep(-1.02, -.52, h) * .26; if (back) a = 0.; }
            a *= up; o = vec4(c * a, a);
        }`;
        const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h; };
        const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
        // let the graphics driver build it in the background, so the page never waits for it
        const par = gl.getExtension("KHR_parallel_shader_compile"); let tries = 0;
        while (par && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR) && tries++ < 200) await new Promise(r => setTimeout(r, 25));
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return flat(); }
        gl.useProgram(pr); const U = {}; for (const n of ["P", "rot", "flip", "cam", "tilt", "speed", "up", "fog"]) U[n] = gl.getUniformLocation(pr, n);
        const v = [], S = 14;
        for (let k = 0; k < N; k++) for (let s = 0; s < S; s++) {
            const a0 = k * STEP - HALF + 2 * HALF * s / S, a1 = k * STEP - HALF + 2 * HALF * (s + 1) / S, f = k % 8, A = s ? a0 : a0 + 1e-5, B = s < S - 1 ? a1 : a1 - 1e-5;
            v.push(A, -.5, f, B, -.5, f, B, .5, f, A, -.5, f, B, .5, f, A, .5, f);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
        gl.uniform3f(U.fog, .788, .741, 1);

        let w = 0, h = 0, cz = 0, cy = .34, tilt = 0, foc = 0, rot = 0, vel = 0, up = 0, ready = false, seen = true, drag = null, last = 0, dead = false;
        const size = () => {
            const b = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75); w = b.width; h = b.height; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); gl.viewport(0, 0, canvas.width, canvas.height);
            // the front film takes a fixed share of the height; the camera stays close so the ring bends strongly
            const dist = 2.5, tall = w < 700 ? .74 : .78; cz = R + dist; tilt = Math.atan2(cy + .1, dist) * .8; foc = tall * 2 * dist;
            const as = w / h, n = .3, f = 14; gl.uniformMatrix4fv(U.P, false, [foc / as, 0, 0, 0, 0, foc, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); gl.uniform3f(U.cam, 0, cy, cz); gl.uniform1f(U.tilt, tilt);
        };
        // which film is under the pointer: a ray against the cylinder
        const hit = e => {
            const b = canvas.getBoundingClientRect(), nx = ((e.clientX - b.left) / b.width * 2 - 1) * (w / h) / foc, ny = (1 - (e.clientY - b.top) / b.height * 2) / foc, c = Math.cos(tilt), s = Math.sin(tilt);
            const dx = nx, dy = ny * c - s, dz = -ny * s - c, A = dx * dx + dz * dz, B = dz * cz, C = cz * cz - R * R, D = B * B - A * C; if (D < 0) return -1;
            const t = (-B - Math.sqrt(D)) / A, y = cy + dy * t; if (Math.abs(y) > .5) return -1;
            const k = Math.round((Math.atan2(dx * t, cz + dz * t) - rot) / STEP); return ((k % 8) + 8) % 8;
        };
        const draw = () => {
            gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U.rot, rot); gl.uniform1f(U.speed, clamp(vel * .012, -.05, .05)); gl.uniform1f(U.up, up);
            gl.uniform1f(U.flip, 1); gl.cullFace(gl.FRONT); gl.drawArrays(gl.TRIANGLES, 0, v.length / 3);
            gl.uniform1f(U.flip, 0); gl.cullFace(gl.FRONT); gl.drawArrays(gl.TRIANGLES, 0, v.length / 3); gl.cullFace(gl.BACK); gl.drawArrays(gl.TRIANGLES, 0, v.length / 3);
            const f = ((Math.round(-rot / STEP) % 8) + 8) % 8; if (f !== front) { front = f; label.textContent = document.getElementById(FILMS[f]).dataset.name; }
        };
        const put = src => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
        const vid = document.createElement("video"); vid.muted = vid.loop = vid.playsInline = true; vid.preload = "auto";
        let fresh = false; const tick = () => { fresh = true; vid.requestVideoFrameCallback(tick); };
        const idle = .17;
        const frame = now => {
            if (!seen || dead) { last = 0; return; }
            const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
            if (ready) {
                up = Math.min(1, up + dt * 1.6);
                if (!drag) { vel += (-idle - vel) * (1 - Math.exp(-dt * 1.7)); rot += vel * dt; }
                if (vid.requestVideoFrameCallback ? fresh : vid.readyState > 1 && !vid.paused) { fresh = false; put(vid); }
                draw();
            }
            type(now / 1000); requestAnimationFrame(frame);
        };
        const wake = () => { if (!reduce) requestAnimationFrame(frame); else if (ready) { up = 1; draw(); } };
        const still = new Image(); still.onload = () => {
            put(still); ready = true; size();
            if (reduce) { up = 1; rot = -STEP * .0; draw(); return; }
            vel = -5.2; // it arrives spinning and settles
            if (!light) { const start = () => { vid.src = "/motion/drum.mp4"; vid.play().then(() => vid.requestVideoFrameCallback && tick()).catch(() => { }); }; document.readyState === "complete" ? start() : addEventListener("load", start, { once: true }); }
        }; still.onerror = flat; still.src = "/motion/drum.webp";

        size(); new ResizeObserver(() => { size(); if (reduce && ready) draw(); }).observe(box);
        new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen) { if (vid.src && !reduce) vid.play().catch(() => { }); if (!was) wake(); } else vid.pause(); }).observe($(".hero"));
        canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); dead = true; flat(); });

        box.addEventListener("pointerdown", e => { if (e.button) return; drag = { x: e.clientX, x0: e.clientX, y0: e.clientY, t: e.timeStamp, moved: 0 }; });
        addEventListener("pointermove", e => {
            if (!drag) return; const dx = e.clientX - drag.x, dt = Math.max(1, e.timeStamp - drag.t) / 1000; drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x0));
            const da = dx * 2.5 / (foc * h / 2) / R; rot += da; vel = clamp(vel * .6 + da / dt * .4, -9, 9); drag.x = e.clientX; drag.t = e.timeStamp; if (drag.moved > 6 && !box.hasPointerCapture(e.pointerId)) try { box.setPointerCapture(e.pointerId); } catch { } if (reduce) draw();
        }, { passive: true });
        const end = e => { if (!drag) return; const m = drag.moved, my = Math.abs(e.clientY - drag.y0); drag = null; if (e.type === "pointerup" && m < 7 && my < 7) { const i = hit(e); if (i >= 0 && box.contains(e.target)) go(i); } };
        addEventListener("pointerup", end); addEventListener("pointercancel", end);
        box.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && !drag) box.classList.toggle("hot", hit(e) >= 0); });
        let sy = scrollY; addEventListener("scroll", () => { if (seen && !drag) vel -= clamp((scrollY - sy) * .012, -1.2, 1.2); sy = scrollY; }, { passive: true });
        wake();
    };
    h1.addEventListener("pointermove", e => { if (e.pointerType === "mouse") { const b = h1.getBoundingClientRect(); px = (e.clientX - b.left) / b.width; near = 1; } });
    h1.addEventListener("pointerleave", () => { near = 0; });
    // the words come first: starting the graphics card can take half a second in a freshly opened browser
    let begun = false; const begin = () => { if (!begun) { begun = true; setTimeout(drum, 30); } };
    try { new PerformanceObserver(l => { if (l.getEntriesByName("first-contentful-paint").length) begin(); }).observe({ type: "paint", buffered: true }); } catch { begin(); }
    setTimeout(begin, 2500);

    /* ---------- films ---------- */
    const players = $$(".screen").map(fig => {
        const v = $("video", fig), big = $(".big", fig), txt = $("span", big), sec = fig.closest("section"), marks = $$(".strip button", sec).map(b => [+b.dataset.t, $("i", b)]), dur = +fig.dataset.dur;
        const p = { v, big, loud: false, held: false };
        const isFull = () => document.fullscreenElement === v || document.webkitFullscreenElement === v || v.webkitDisplayingFullscreen;
        const paint = () => { const W = document.body.dataset; txt.textContent = !p.loud ? W.sound : v.paused ? W.play : W.pause; $("path", big).setAttribute("d", p.loud && !v.paused ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M7 4.5v15l12.5-7.5z"); };
        const bar = () => { const t = v.currentTime; marks.forEach(([a, i], k) => { const b = k + 1 < marks.length ? marks[k + 1][0] : dur; i.style.setProperty("--p", clamp((t - a) / (b - a)).toFixed(3)); }); };
        p.hush = () => { if (p.loud) { p.loud = false; v.muted = true; paint(); } };
        const loud = at => { players.forEach(o => { if (o !== p) { o.hush(); o.v.pause(); } }); if (!p.loud) { p.loud = true; v.muted = false; if (at === undefined) v.currentTime = 0; } p.held = false; v.play().catch(() => { }); };
        const press = () => { if (p.loud && !v.paused) { p.held = true; v.pause(); } else loud(p.loud ? v.currentTime : undefined); };
        big.addEventListener("click", press);
        // a press on the film fills the screen, with sound; leaving it brings the page back as it was.
        // Some browsers refuse (the ones inside Instagram and other apps), so there the film fills the page itself.
        const small = $(".full", fig), hold = $(".holder", fig);
        const fill = on => { hold.classList.toggle("fill", on); root.classList.toggle("still", on); v.controls = on; if (on) { history.pushState({ film: 1 }, ""); small.focus({ preventScroll: true }); } paint(); };
        p.shut = () => { if (hold.classList.contains("fill")) { fill(false); return true; } };
        const grow = () => {
            if (isFull() || hold.classList.contains("fill")) return;
            if (!p.loud || v.paused) loud(p.loud ? v.currentTime : undefined);
            const ask = v.requestFullscreen || v.webkitRequestFullscreen;
            if (ask) { v.controls = true; const r = ask.call(v); r?.catch?.(() => fill(true)); }
            else if (v.webkitEnterFullscreen && v.readyState) { try { v.webkitEnterFullscreen(); } catch { fill(true); } }
            else fill(true);
        };
        const back = () => { if (!isFull() && !hold.classList.contains("fill")) { v.controls = false; paint(); } };
        v.addEventListener("click", grow); small.addEventListener("click", () => { hold.classList.contains("fill") ? history.back() : grow(); });
        for (const n of ["fullscreenchange", "webkitfullscreenchange", "webkitendfullscreen"]) v.addEventListener(n, back);
        for (const b of $$(".strip button", sec)) b.addEventListener("click", () => { const t = +b.dataset.t, seek = () => { v.currentTime = t; bar(); }; v.readyState ? seek() : v.addEventListener("loadedmetadata", seek, { once: true }); loud(t); });
        for (const n of ["play", "pause", "volumechange"]) v.addEventListener(n, paint);
        v.addEventListener("timeupdate", bar); v.addEventListener("ended", () => { p.hush(); if (!reduce) { v.currentTime = 0; v.play().catch(() => { }); } });
        p.paint = paint; paint(); return p;
    });
    // the film in view plays silently; leaving it stops it
    const seeFilm = new IntersectionObserver(L => L.forEach(e => {
        const p = players.find(q => q.v === e.target), other = players.some(o => o !== p && o.loud && !o.v.paused);
        if (document.fullscreenElement || root.classList.contains("still")) return;
        if (e.intersectionRatio > .55) { if (!reduce && !light && !p.held && !other && p.v.paused) p.v.play().catch(() => { }); }
        else if (e.intersectionRatio < .2) { p.v.pause(); p.hush(); p.held = false; }
    }), { threshold: [0, .19, .2, .56, .8] });
    players.forEach(p => seeFilm.observe(p.v));

    /* ---------- Kivo's eye follows the pointer ---------- */
    const eye = $(".pupil");
    if (eye) {
        const svg = eye.ownerSVGElement; let ex = 0, ey = 0;
        const look = e => { const b = svg.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return; const cx = b.left + b.width * .826, cy = b.top + b.height * .58, dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160) * 15; ex = dx / d * k - 11; ey = dy / d * k + 9; eye.style.transform = `translate(${ex.toFixed(1)}px,${ey.toFixed(1)}px)`; };
        eye.style.transition = "transform .18s ease-out"; addEventListener("pointermove", look, { passive: true }); addEventListener("pointerdown", look, { passive: true });
    }

    // the phone's back button and Escape leave the big film
    addEventListener("popstate", () => players.some(p => p.shut()));
    addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("still")) history.back(); });

    /* ---------- the other language, in place: no reload, the reader stays on the same spot and the film keeps playing ---------- */
    const NAMES = ["aria-label", "alt", "href", "lang", "hreflang", "dir", "data-name", "data-play", "data-pause", "data-sound"], pages = {};
    const page = u => pages[u] ||= fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(t => new DOMParser().parseFromString(t, "text/html")).catch(e => { delete pages[u]; throw e; });
    const swap = doc => {
        const y = innerHeight * .4, at = scrollY < 60 ? null : $$("header.hero, .index, .about, .film, .concept, .piece, .services, .steps, footer").find(s => { const b = s.getBoundingClientRect(); return b.top <= y && b.bottom > y; });
        const b0 = at?.getBoundingClientRect(), part = at && (y - b0.top) / b0.height;
        const A = $$("[data-i]"), B = $$("[data-i]", doc); A.forEach((n, i) => { if (n.innerHTML !== B[i].innerHTML) n.innerHTML = B[i].innerHTML; });
        const C = $$("[data-a]"), D = $$("[data-a]", doc); C.forEach((n, i) => { for (const k of NAMES) if (D[i].hasAttribute(k)) n.setAttribute(k, D[i].getAttribute(k)); });
        root.lang = doc.documentElement.lang; root.dir = doc.documentElement.dir; document.title = doc.title;
        head(); front = -1; if (reduce) label.textContent = ""; players.forEach(p => p.paint());
        if (at) { const b = at.getBoundingClientRect(); scrollTo({ top: scrollY + b.top + part * b.height - y, behavior: "instant" }); }
        dispatchEvent(new Event("languagechanged"));
    };
    let busy = false;
    const turn = async (e, a) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); if (busy) return; busy = true; const u = a.getAttribute("href");
        try {
            const doc = await page(u), en = doc.documentElement.lang === "en";
            await Promise.race([Promise.all([document.fonts.load(en ? '900 40px "Anybody"' : '900 40px "Alexandria"', en ? "brands" : "علامتك"), document.fonts.load('400 16px "Alexandria"', en ? "brands" : "علامتك")]), new Promise(r => setTimeout(r, 1200))]);
            if (document.startViewTransition && !reduce) await document.startViewTransition(() => swap(doc)).finished; else swap(doc);
            history.replaceState(null, "", u);
        } catch { location.href = u; }
        busy = false;
    };
    for (const a of $$("[data-lang]")) { a.addEventListener("click", e => turn(e, a)); for (const n of ["pointerenter", "touchstart", "focus"]) a.addEventListener(n, () => page(a.getAttribute("href")).catch(() => { }), { passive: true }); }

    /* ---------- enlarge a poster ---------- */
    const zoom = $(".zoom"), zi = $("img", zoom);
    $$(".sheet").forEach(b => b.addEventListener("click", () => { zi.src = b.dataset.full; zi.alt = $("img", b).alt; zoom.showModal(); }));
    zoom.addEventListener("click", () => zoom.close());
})();
