/* The page background: a sea of square tiles in real 3D (plain WebGL 2, no library).
   The tiles rise and fall in slow waves, light runs along some rows, the ones under the pointer
   lift up, and a press sends a ring outwards. Scrolling travels over them.
   One small canvas replaces the old grid, glow, orbs and stars; those stay as the fallback
   for browsers without WebGL 2 (html.bg3d-on hides them, see refresh.css).
   Every frame is worked out from the time alone. It rests while the tab is hidden and while the theme changes. */
(function () {
    const root = document.documentElement, bg = document.querySelector(".bg-animation");
    if (!bg || !window.WebGL2RenderingContext) return;
    const canvas = document.createElement("canvas");
    canvas.className = "bg3d"; canvas.setAttribute("aria-hidden", "true");
    root.classList.add("has-bg3d"); // tells motion.js and script.js not to start the old background

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = matchMedia("(pointer: coarse)").matches;

    const VS = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;   // corner of the tile: x, z in 0..1, y 1 = top, 0 = foot
    layout(location=1) in vec3 aFace;  // uv on the face, and which face (0 top, 1 left, 2 right)
    layout(location=2) in vec2 aCell;
    uniform vec2 uShift, uBase, uMouse; uniform vec4 uCam; uniform vec3 uView; uniform float uTime, uLift; uniform vec3 uRing[3];
    out vec2 vUv; flat out float vFace; out float vH, vGlow, vFar, vDrop; flat out float vRnd;
    float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
    float runner(float row, float along) {
        float r = hash(row + 3.7); if (r < 0.84) return 0.0;
        float d = mod(uTime * (2.4 + 3.2 * hash(row * 1.7)) + r * 400.0, 64.0) - mod(along, 64.0);
        return d > 0.0 ? exp(-d * 0.42) : exp(d * 3.0);
    }
    void main() {
        vec2 id = aCell + uBase, w = id + 0.5; float t = uTime;
        float h = 0.44 * sin(w.x * 0.36 + t * 0.52) + 0.38 * sin(w.y * 0.31 - t * 0.41) + 0.26 * sin((w.x + w.y) * 0.19 + t * 0.3);
        vRnd = hash(id.x * 1.31 + id.y * 7.77); h += (vRnd - 0.5) * 0.16;
        float glow = max(runner(id.y, id.x), runner(id.x + 91.0, id.y));
        vec2 at = aCell - uShift + 0.5; vec2 m = at - uMouse; float near = exp(-dot(m, m) / 5.0) * uLift;
        h += near * 0.95 + glow * 0.16;
        for (int i = 0; i < 3; i++) { float a = uRing[i].z, d = length(at - uRing[i].xy) - a * 8.0; float k = exp(-d * d / 1.6) * exp(-a * 1.3); h += k * 0.9; glow += k * 0.55; }
        vec2 g = at + (aPos.xz - 0.5) * 0.965;
        float y = aPos.y > 0.5 ? h : h - 2.4;
        vec3 p = vec3((g.x - g.y) * 0.70710678, y, (g.x + g.y) * 0.70710678);
        float d = uCam.x - (p.y * uCam.y + p.z * uCam.z);
        gl_Position = vec4(p.x * uView.x, (p.y * uCam.z - p.z * uCam.y) * uView.y, (d - uView.z * 0.5) / (uView.z * 1.6) * d, d);
        vUv = aFace.xy; vFace = aFace.z; vH = h; vGlow = min(glow + near * 0.55, 1.0); vFar = d / uCam.x; vDrop = 1.0 - aPos.y;
    }`;
    const FS = `#version 300 es
    precision highp float;
    in vec2 vUv; flat in float vFace; in float vH, vGlow, vFar, vDrop; flat in float vRnd;
    uniform float uLight, uTime; uniform vec2 uRes; out vec4 o;
    void main() {
        vec2 s = gl_FragCoord.xy / uRes; float k = clamp(vH * 0.5 + 0.5, 0.0, 1.0);
        float drift = 0.5 + 0.5 * sin(s.x * 2.6 - s.y * 1.9 + uTime * 0.13);
        vec2 fw = fwidth(vUv), e = min(vUv, 1.0 - vUv) / max(fw, vec2(1e-4)); float line = 1.0 - smoothstep(0.35, 1.7, min(e.x, e.y));
        float sheen = pow(max(0.0, sin(s.x * 3.0 + s.y * 2.2 - uTime * 0.32 + vRnd * 0.5)), 14.0);
        vec3 c;
        if (uLight > 0.5) {
            vec3 sky = mix(vec3(0.80, 0.915, 1.0), vec3(0.895, 0.89, 1.0), drift);
            vec3 far = mix(vec3(0.83, 0.93, 1.0), vec3(0.90, 0.90, 1.0), drift);
            if (vFace < 0.5) { c = mix(sky, vec3(0.985, 0.995, 1.0), 0.12 + 0.70 * k); c = mix(c, vec3(1.0), sheen * 0.6); c = mix(c, vec3(0.42, 0.76, 0.96), line * 0.40); c = mix(c, vec3(0.56, 0.86, 1.0), vGlow * 0.60); }
            else { c = mix(sky, vec3(0.63, 0.835, 0.98), vFace < 1.5 ? 0.40 : 0.70); c = mix(c, vec3(0.70, 0.80, 0.99), drift * 0.35); c = mix(c, sky, smoothstep(0.0, 0.7, vDrop) * 0.5); c = mix(c, vec3(0.22, 0.70, 0.97), vGlow * 0.6 * (1.0 - vDrop)); }
            c = mix(c, far, smoothstep(1.12, 1.95, vFar) * 0.85);
        } else {
            vec3 cy = vec3(0.22, 0.74, 0.97), vi = vec3(0.42, 0.36, 1.0), tint = mix(cy, vi, drift * 0.75);
            if (vFace < 0.5) { c = mix(vec3(0.010, 0.026, 0.075), vec3(0.030, 0.088, 0.205), k * k); c += tint * sheen * 0.10; c += tint * line * (0.12 + 0.12 * k); c += mix(cy, vec3(0.6, 0.9, 1.0), vGlow) * vGlow * 0.23; }
            else { c = mix(vec3(0.004, 0.012, 0.040), tint * 0.17, (vFace < 1.5 ? 0.55 : 0.95) * (1.0 - smoothstep(0.0, 0.55, vDrop))); c += cy * vGlow * 0.42 * (1.0 - smoothstep(0.0, 0.5, vDrop)); }
            c = mix(c, vec3(0.008, 0.024, 0.090), smoothstep(1.05, 1.8, vFar) * 0.9);
        }
        o = vec4(c, 1.0);
    }`;
    let gl, prog, parts, cells, vao, U, count = 0, W = 1, H = 1, D = 10, scale = 1, light = 0;
    const F = 1 / Math.tan(0.30), PITCH = 0.94, sp = Math.sin(PITCH), cp = Math.cos(PITCH), S2 = Math.SQRT1_2;

    function mesh() {
        // top, and the two sides that face the camera
        const q = (f, a, b, c, d) => [a, b, c, a, c, d].map((p, i) => [...p, ...[[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]][i], f]).flat();
        cells = gl.createBuffer(); vao = gl.createVertexArray();
        const v = new Float32Array([
            ...q(0, [0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]),
            ...q(1, [0, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]),
            ...q(2, [1, 1, 1], [1, 1, 0], [1, 0, 0], [1, 0, 1])]);
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
        gl.bindBuffer(gl.ARRAY_BUFFER, cells);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(2, 1);
    }
    /* the place on the tiles under a point of the screen (-1..1) */
    const ground = (nx, ny) => {
        const z = ny * D / (ny * cp - F * sp), x = nx * (W / H) * (D - z * cp) / F;
        return [(x + z) * S2, (z - x) * S2];
    };
    function size() {
        W = bg.clientWidth || innerWidth; H = bg.clientHeight || innerHeight;
        const dpr = Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.25) * scale;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        D = H * F / (2 * (W < 700 ? 56 : 78)); // how many pixels one tile takes in the middle of the screen
        // only the tiles that can be seen
        const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => ground(...p)), list = [];
        const lo = [0, 1].map(k => Math.floor(Math.min(...c.map(p => p[k]))) - 3), hi = [0, 1].map(k => Math.ceil(Math.max(...c.map(p => p[k]))) + 3);
        const half = z => (W / H) * (D - z * cp) / F + 2.2, z0 = (c[2][0] + c[2][1]) * S2 - 2.4, z1 = (c[0][0] + c[0][1]) * S2 + 4;
        // front rows first, so hidden pixels are never coloured
        for (let s = hi[0] + hi[1]; s >= lo[0] + lo[1]; s--) for (let i = lo[0]; i <= hi[0]; i++) {
            const j = s - i; if (j < lo[1] || j > hi[1]) continue;
            const z = (i + j + 1) * S2, x = (i - j) * S2; if (z > z0 && z < z1 && Math.abs(x) < half(z)) list.push(i, j);
        }
        count = list.length / 2; gl.bindBuffer(gl.ARRAY_BUFFER, cells); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
    }

    const m = { x: 0, y: 0, tx: 0, ty: 0, on: 0, want: 0 }, rings = [0, 1, 2].map(() => ({ x: 0, y: 0, at: -99 })); let nextRing = 0, travel = 0;
    function draw(t) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        const o = travel * S2, base = Math.floor(o), g = ground(m.x, m.y);
        gl.clearColor(...(light ? [0.86, 0.93, 1] : [0.008, 0.024, 0.09]), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
        gl.useProgram(prog); gl.bindVertexArray(vao);
        gl.uniform2f(U.uShift, o - base, o - base); gl.uniform2f(U.uBase, base, base); gl.uniform2f(U.uMouse, g[0], g[1]); gl.uniform1f(U.uLift, m.on);
        gl.uniform4f(U.uCam, D, sp, cp, 0); gl.uniform3f(U.uView, F * H / W, F, D); gl.uniform1f(U.uTime, t); gl.uniform1f(U.uLight, light); gl.uniform2f(U.uRes, canvas.width, canvas.height);
        gl.uniform3fv(U["uRing[0]"], rings.flatMap(r => [r.x, r.y, Math.min(t - r.at, 20)]));
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, count);
    }

    let clock = 20, last = 0, raf = 0, running = false, resting = false, gap = touch ? 31 : 15, slow = 0, seen = 0, sum = 0;
    const step = now => {
        raf = requestAnimationFrame(step);
        const dt = now - last; if (dt < gap) return;
        last = now; clock += Math.min(dt, 60) / 1000;
        // a device that keeps falling behind (four slow spells in a row, not one busy moment) gets fewer pixels, then fewer frames
        if (dt < 250 && (sum += dt, ++seen === 45)) {
            slow = sum / seen > gap + 13 ? slow + 1 : 0; seen = sum = 0;
            if (slow === 4) { slow = 0; if (scale > 0.6) { scale *= 0.8; size(); } else gap = 48; }
        }
        const k = 1 - Math.exp(-dt / 110); m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; m.on += (m.want - m.on) * k * 0.6;
        travel += (scrollY / 420 - travel) * (1 - Math.exp(-dt / 90)); draw(clock);
    };
    const sync = () => {
        const want = !still && !resting && !document.hidden;
        if (want && !running) { running = true; last = performance.now(); seen = sum = 0; raf = requestAnimationFrame(step); }
        else if (!want && running) { running = false; cancelAnimationFrame(raf); }
    };
    const theme = () => { light = root.dataset.theme === "light" ? 1 : 0; draw(clock); };

    function start() {
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn("bg3d:", gl.getProgramInfoLog(prog), ...parts.map(s => gl.getShaderInfoLog(s))); root.classList.remove("has-bg3d"); return; }
        U = {}; for (let i = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(prog, i).name; U[n] = gl.getUniformLocation(prog, n); }
        mesh(); size(); travel = scrollY / 420; theme(); bg.appendChild(canvas);
        requestAnimationFrame(() => { canvas.classList.add("is-on"); setTimeout(() => root.classList.add("bg3d-on"), 900); });
        new ResizeObserver(() => { if (bg.clientWidth !== W || bg.clientHeight !== H) { size(); draw(clock); } }).observe(bg);
        addEventListener("themechange", theme);
        addEventListener("inkstart", () => { resting = true; sync(); }); addEventListener("inkend", () => { resting = false; sync(); });
        document.addEventListener("visibilitychange", sync);
        const at = e => [e.clientX / W * 2 - 1, 1 - e.clientY / H * 2];
        if (!touch) {
            addEventListener("pointermove", e => { [m.tx, m.ty] = at(e); if (!m.want) { m.x = m.tx; m.y = m.ty; } m.want = 1; }, { passive: true });
            document.addEventListener("pointerleave", () => { m.want = 0; });
        }
        addEventListener("pointerdown", e => { const p = ground(...at(e)), r = rings[nextRing++ % 3]; r.x = p[0]; r.y = p[1]; r.at = clock; }, { passive: true });
        canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); resting = true; sync(); canvas.remove(); root.classList.remove("bg3d-on"); });
        canvas.still = (t, x, y) => { resting = true; sync(); clock = t; if (x != null) { m.x = x; m.y = y; m.on = 1; } else m.on = 0; travel = scrollY / 420; draw(t); }; // used by the tests to look at one moment
        sync();
    }
    /* On a first visit the browser needs a second or two to build the drawing program. It does that on the side:
       the page is painted first, and we only look now and then whether it is ready (asking too early would freeze the page). */
    function prepare() {
        gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "low-power" });
        if (!gl) { root.classList.remove("has-bg3d"); return; }
        const side = gl.getExtension("KHR_parallel_shader_compile");
        prog = gl.createProgram();
        parts = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].map(([type, src]) => {
            const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); return s;
        });
        gl.linkProgram(prog);
        const look = () => !side || gl.getProgramParameter(prog, side.COMPLETION_STATUS_KHR) ? start() : setTimeout(look, 80);
        setTimeout(look, 80);
    }
    const soon = window.requestIdleCallback || (f => setTimeout(f, 60));
    // "first-contentful-paint" is the moment the words are really on the screen
    let begun = false; const go = () => { if (!begun) { begun = true; setTimeout(() => soon(prepare, { timeout: 800 }), 120); } };
    try { new PerformanceObserver((l, o) => { if (l.getEntriesByName("first-contentful-paint").length) { o.disconnect(); go(); } }).observe({ type: "paint", buffered: true }); } catch (e) { /* the timer below covers it */ }
    addEventListener("load", () => setTimeout(go, 3000), { once: true });
})();
