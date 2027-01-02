/* Framain Motion: the opening logo, the ring of films, the breathing headline, the players and the timeline. No library. */
(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const light = !!(navigator.connection && navigator.connection.saveData);
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const root = document.documentElement;
    const FILMS = ["corewell", "khutwa", "hamami", "lavish", "rowad", "topchef", "alttor", "mehal", "binbajash", "honey", "himma", "abubakr"];
    const M = FILMS.length, REEL = innerWidth > 860 ? "/motion/drum-wide" : "/motion/drum-small"; // same films, a lighter file for small screens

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
            for (let i = 0; i < n; i++) L[i].style.fontVariationSettings = `"HEXP" ${clamp(34 * w[i] * n / sum - 4, 0, 100).toFixed(1)}, "wght" 700`;
        }
    };

    /* ---------- ring: one video holds all the films, one draw stands them on a level turning ring ---------- */
    const box = $("[data-drum]"), canvas = $("canvas", box), label = $(".now b"); let front = -1;
    const GAP = .055, W = .5625; let N = 0, R = 1, STEP = 1, HALF = .5; // how many films stand on the ring follows the shape of the screen
    const go = i => { const s = document.getElementById(FILMS[i]); s.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); };
    const flat = () => { const d = document.createElement("div"); d.className = "flat"; for (const id of FILMS.slice(0, 5)) { const im = new Image(); im.src = `/motion/films/${id}.webp`; im.alt = ""; d.append(im); } canvas.replaceWith(d); $(".now").remove(); };

    const drum = async () => {
        const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
        if (!gl) return flat();
        const VS = `#version 300 es
        layout(location=0) in vec3 a; uniform mat4 P; uniform float rot; uniform vec3 cam, G; // a = angle, y, film (-1 = the shadow on the floor); G = radius, step, half a film
        out vec2 uv; flat out float id; out float face; out vec3 N, V;
        void main(){
            float an = a.x + rot; uv = vec2(fract((a.x + G.z) / G.y) * G.y / (2. * G.z), .5 - a.y); id = a.z;
            N = vec3(sin(an), 0., cos(an)); vec3 p = N * G.x; p.y = a.y;
            if (id < 0.) p = vec3(N.x * (G.x + a.y * .2), -.515, N.z * (G.x + a.y * .2));
            V = cam - p; face = dot(N, normalize(V)); gl_Position = P * vec4(p - cam, 1.);
        }`;
        const FS = `#version 300 es
        precision highp float; in vec2 uv; flat in float id; in float face; in vec3 N, V; out vec4 o;
        uniform sampler2D T; uniform float speed, up; uniform vec3 fog, cam, G;
        vec3 film(vec2 q){ q = clamp(q, vec2(.004), vec2(.996)); return texture(T, (vec2(mod(id, ${M / 2}.), floor(id / ${M / 2}.)) + q) / vec2(${M / 2}., 2.)).rgb; }
        void main(){
            float far = clamp((length(V.xz) - cam.z + G.x) / (2. * G.x), 0., 1.); // 0 = the front film, 1 = the far side
            if (id < 0.) { float s = (uv.y - .5) * 2.6; o = vec4(.10, .07, .04, 1.) * exp(-s * s) * mix(.34, .1, far) * up; return; }
            vec2 q = uv; if (face < 0.) q.x = 1. - q.x; /* the far side shows its films the right way round */ vec3 c = vec3(0.);
            for (int i = -2; i <= 2; i++) c += film(q + vec2(float(i) * speed, 0.)); c /= 5.;
            vec2 d = abs(q - .5) * vec2(.5625, 1.) - vec2(.28125, .5) + .045; float e = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .045;
            float aa = fwidth(e) + .0006, m = 1. - smoothstep(-aa, 0., e);
            vec3 r = reflect(-normalize(V), normalize(N)); float g = exp(-pow((r.x * .8 + r.y * .6 - .34) / .1, 2.));
            c += vec3(1.) * g * .13 + vec3(1., .97, .92) * smoothstep(-.016, -.004, e) * .32;
            c *= mix(.72, 1.04, smoothstep(.1, .95, abs(face)));
            c = mix(c, fog, smoothstep(.12, 1., far) * .42); // depth: films sink softly into the page colour as they go round
            float a = m * up; o = vec4(c * a, a);
        }`;
        const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h; };
        const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
        // let the graphics driver build it in the background, so the page never waits for it
        const par = gl.getExtension("KHR_parallel_shader_compile"); let tries = 0;
        while (par && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR) && tries++ < 200) await new Promise(r => setTimeout(r, 25));
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return flat(); }
        gl.useProgram(pr); const U = {}; for (const n of ["P", "rot", "cam", "G", "speed", "up", "fog"]) U[n] = gl.getUniformLocation(pr, n);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        let films = 0, floor = 0;
        const stand = n => {
            N = n; R = N * (W + GAP) / (2 * Math.PI); STEP = 2 * Math.PI / N; HALF = STEP * W / (W + GAP) / 2; const v = [], S = 10;
            for (let k = 0; k < N; k++) for (let s = 0; s < S; s++) {
                const a0 = k * STEP - HALF + 2 * HALF * s / S, a1 = k * STEP - HALF + 2 * HALF * (s + 1) / S, f = k % M, A = s ? a0 : a0 + 1e-5, B = s < S - 1 ? a1 : a1 - 1e-5;
                v.push(A, -.5, f, B, -.5, f, B, .5, f, A, -.5, f, B, .5, f, A, .5, f);
            }
            films = v.length / 3;
            for (let i = 0; i < 160; i++) { const A = i / 160 * 6.283186, B = (i + 1) / 160 * 6.283186; v.push(A, -1, -1, B, -1, -1, B, 1, -1, A, -1, -1, B, 1, -1, A, 1, -1); }
            floor = v.length / 3 - films; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.uniform3f(U.G, R, STEP, HALF);
        };
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
        gl.uniform3f(U.fog, ...getComputedStyle(root).getPropertyValue("--ground").match(/\w\w/g).map(x => parseInt(x, 16) / 255));

        let w = 0, h = 0, foc = 0, shift = 0, dist = 2.6, cy = .8, my = 0, ty = 0, rot = 0, vel = 0, up = 0, ready = false, mouse = null, seen = true, drag = null, last = 0, dead = false;
        const size = () => {
            const b = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75); w = b.width; h = b.height; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); gl.viewport(0, 0, canvas.width, canvas.height);
            look();
        };
        // The camera looks straight ahead from a little above, so the ring lies level and every film stands upright.
        // Wide screens get more films on a bigger ring, narrow ones fewer and closer.
        const look = () => {
            const as = w / h, k = as > 2.4 ? 4 : as > 1.5 ? 3 : 2; if (N !== M * k) stand(M * k);
            dist = [2.3, 2.5, 2.6][k - 2]; const base = .52 * (dist + R) / R; cy = base + my * .07; // at this height the far films stand just above the front ones
            const hi = (.5 - base) / (dist + 2 * R), lo = (-.5 - base) / (dist - .08), n = .3, f = 24;
            foc = Math.min(1.9 / (hi - lo), 1.7 * as * dist); shift = foc * (hi + lo) / 2;
            gl.uniformMatrix4fv(U.P, false, [foc / as, 0, 0, 0, 0, foc, 0, 0, 0, shift, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); gl.uniform3f(U.cam, 0, cy, R + dist);
        };
        // which film is under the pointer: a ray against the cylinder
        const hit = e => {
            const b = canvas.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width * 2 - 1) * (w / h) / foc, y = (1 - (e.clientY - b.top) / b.height * 2 + shift) / foc;
            const z = R + dist, A = x * x + 1, D = z * z - A * (z * z - R * R); if (D < 0) return -1;
            for (const g of [-1, 1]) { // the near side first, then the far side seen over it
                const t = (z + g * Math.sqrt(D)) / A; if (Math.abs(cy + y * t) > .5) continue;
                const k = Math.round((Math.atan2(x * t, z - t) - rot) / STEP); return ((k % M) + M) % M;
            }
            return -1;
        };
        const draw = () => {
            gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U.rot, rot); gl.uniform1f(U.speed, clamp(vel * .012, -.05, .05)); gl.uniform1f(U.up, up);
            gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, films, floor); gl.enable(gl.CULL_FACE);
            for (const side of [gl.FRONT, gl.BACK]) { gl.cullFace(side); gl.drawArrays(gl.TRIANGLES, 0, films); }
            // the film under the mouse is the one named, otherwise the one in front
            const over = mouse && !drag ? hit(mouse) : -1, f = over >= 0 ? over : ((Math.round(-rot / STEP) % M) + M) % M;
            if (f !== front) { front = f; label.textContent = document.getElementById(FILMS[f]).dataset.name; }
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
                if (Math.abs(ty - my) > .002) { my += (ty - my) * (1 - Math.exp(-dt * 3)); look(); }
                draw();
            }
            type(now / 1000); requestAnimationFrame(frame);
        };
        const wake = () => { if (!reduce) requestAnimationFrame(frame); else if (ready) { up = 1; draw(); } };
        const still = new Image(); still.onload = () => {
            put(still); ready = true; size();
            if (reduce) { up = 1; rot = -STEP * .0; draw(); return; }
            vel = -5.2; // it arrives spinning and settles
            if (!light) { const start = () => { vid.src = REEL + ".mp4"; vid.play().then(() => vid.requestVideoFrameCallback && tick()).catch(() => { }); }; document.readyState === "complete" ? start() : addEventListener("load", start, { once: true }); }
        }; still.onerror = flat; still.src = REEL + ".webp";

        size(); new ResizeObserver(() => { size(); if (reduce && ready) draw(); }).observe(box);
        new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen) { if (vid.src && !reduce) vid.play().catch(() => { }); if (!was) wake(); } else vid.pause(); }).observe($(".hero"));
        canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); dead = true; flat(); });

        box.addEventListener("pointerdown", e => { if (e.button) return; drag = { x: e.clientX, x0: e.clientX, y0: e.clientY, t: e.timeStamp, moved: 0 }; });
        addEventListener("pointermove", e => {
            if (!drag) return; const dx = e.clientX - drag.x, dt = Math.max(1, e.timeStamp - drag.t) / 1000; drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x0));
            const da = dx * dist / (foc * h / 2) / R; rot += da; vel = clamp(vel * .6 + da / dt * .4, -9, 9); drag.x = e.clientX; drag.t = e.timeStamp; if (drag.moved > 6 && !box.hasPointerCapture(e.pointerId)) try { box.setPointerCapture(e.pointerId); } catch { } if (reduce) draw();
        }, { passive: true });
        const end = e => { if (!drag) return; const m = drag.moved, my = Math.abs(e.clientY - drag.y0); drag = null; if (mouse) mouse = e; if (e.type === "pointerup" && m < 7 && my < 7) { const i = hit(e); if (i >= 0 && box.contains(e.target)) go(i); } };
        addEventListener("pointerup", end); addEventListener("pointercancel", end);
        box.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && !drag) { mouse = e; box.classList.toggle("hot", hit(e) >= 0); } }); box.addEventListener("pointerleave", () => { mouse = null; });
        if (!reduce) $(".hero").addEventListener("pointermove", e => { if (e.pointerType === "mouse") ty = e.clientY / innerHeight * 2 - 1; }, { passive: true }); // the view opens a little with the mouse, the ring stays level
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

    // the phone's back button and Escape leave the big film
    addEventListener("popstate", () => players.some(p => p.shut()));
    addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("still")) history.back(); });

    /* ---------- the way back floats in once the opening is gone, and leaves when the last section brings its own ---------- */
    // on small screens it steps aside while the reader scrolls down and returns on the way up, so it never sits on a client's name
    const float = $(".float"), ends = new Set([$(".hero")]); let down = false, y1 = scrollY;
    const show = () => float.classList.toggle("on", !ends.size && !(down && innerWidth <= 860));
    addEventListener("scroll", () => { if (Math.abs(scrollY - y1) > 8) { down = scrollY > y1; y1 = scrollY; show(); } }, { passive: true });
    const edge = new IntersectionObserver(L => { L.forEach(e => ends[e.isIntersecting ? "add" : "delete"](e.target)); show(); });
    edge.observe($(".hero")); edge.observe($("footer"));

    /* ---------- the other language, in place: no reload, the reader stays on the same spot and the film keeps playing ---------- */
    const NAMES = ["aria-label", "alt", "href", "lang", "hreflang", "dir", "data-name", "data-play", "data-pause", "data-sound"], pages = {};
    const page = u => pages[u] ||= fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(t => new DOMParser().parseFromString(t, "text/html")).catch(e => { delete pages[u]; throw e; });
    const swap = doc => {
        const y = innerHeight * .4, at = scrollY < 60 ? null : $$("header.hero, .index, .film, .concept, .services, .steps, footer").find(s => { const b = s.getBoundingClientRect(); return b.top <= y && b.bottom > y; });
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
            await Promise.race([Promise.all([document.fonts.load('700 40px "Readex Pro"', "brands علامتك")]), new Promise(r => setTimeout(r, 1200))]);
            if (document.startViewTransition && !reduce) await document.startViewTransition(() => swap(doc)).finished; else swap(doc);
            history.replaceState(null, "", u);
        } catch { location.href = u; }
        busy = false;
    };
    for (const a of $$("[data-lang]")) { a.addEventListener("click", e => turn(e, a)); for (const n of ["pointerenter", "touchstart", "focus"]) a.addEventListener(n, () => page(a.getAttribute("href")).catch(() => { }), { passive: true }); }

    /* ---------- opening: once the logo is built it flies to its place in the menu ---------- */
    if (root.classList.contains("opening") && performance.now() < 3300) {
        const op = $(".opener"); op.style.animation = "none"; const lg = $(".lg", op), home = $(".brand .lg"); let gone = false;
        const leave = () => {
            if (gone) return; gone = true; try { sessionStorage.framain = 1; } catch { }
            const a = lg.getBoundingClientRect(), b = home.getBoundingClientRect(), ease = "cubic-bezier(.7, 0, .15, 1)";
            lg.animate([{ transform: "none" }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${b.width / a.width})` }], { duration: 620, easing: ease, fill: "forwards" });
            op.style.pointerEvents = "none"; op.animate([{ backgroundColor: "#f6f1e9" }, { backgroundColor: "#f6f1e900" }], { duration: 420, delay: 160, fill: "both" });
            for (const [i, e] of [h1, $(".drum"), $(".intro")].entries()) e.animate([{ opacity: 0, transform: "translateY(34px)" }, { opacity: 1, transform: "none" }], { duration: 620, delay: 180 + i * 90, easing: "cubic-bezier(.2, .9, .2, 1)", fill: "backwards" });
            setTimeout(() => { root.classList.remove("opening"); op.remove(); }, 640);
        };
        setTimeout(leave, Math.max(300, 1750 - performance.now()));
        for (const n of ["click", "wheel", "touchstart", "keydown"]) addEventListener(n, leave, { once: true, passive: true });
    } else { root.classList.remove("opening"); $(".opener").remove(); }

    /* ---------- the timeline: the keyframe on the top edge, the five steps, the frame round the film in view, the mark at the end ---------- */
    const line = $(".line"), ol = $(".steps ol"), li = $$("li", ol); let due = false;
    const run = () => {
        due = false; const top = scrollY, max = root.scrollHeight - innerHeight; line.style.setProperty("--at", clamp(top / max).toFixed(4));
        const b = ol.getBoundingClientRect(); if (b.top > innerHeight || b.bottom < 0) return;
        const tall = innerWidth <= 860, p = reduce ? 1 : clamp((innerHeight * (tall ? .72 : .82) - b.top) / (tall ? b.height : innerHeight * .5)); ol.style.setProperty("--p", p.toFixed(4));
        li.forEach((n, i) => { const at = tall ? (n.getBoundingClientRect().top - b.top) / b.height : i / li.length; n.classList.toggle("on", p > at + .004); });
    };
    const ask = () => { if (!due) { due = true; requestAnimationFrame(run); } };
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); run();
    const live = new IntersectionObserver(L => L.forEach(e => e.target.classList.toggle("live", e.isIntersecting)), { rootMargin: "-25% 0px -25% 0px" }); $$(".film").forEach(f => live.observe(f));
    const end = $("footer .mk"); new IntersectionObserver(([e]) => end.classList.toggle("on", e.isIntersecting), { threshold: .5 }).observe(end);
})();
