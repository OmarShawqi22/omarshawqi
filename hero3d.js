/* The home page hero: three real projects as solid screens inside a glossy ring, lit like a studio shot.
   Plain WebGL 2, no library. The projects come from the buttons in .hm-picks, so the content stays in the HTML.
   Without WebGL (or on a computer with no graphics card) a still picture takes its place. */
(() => {
    const stage = document.querySelector("[data-stage]");
    const canvas = stage && stage.querySelector("canvas");
    if (!canvas) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const picks = [...stage.querySelectorAll(".hm-picks button")];
    const visit = stage.querySelector(".hm-visit");
    // on the Arabic page the words sit on the right, so the whole arrangement is mirrored (the screens themselves are not)
    const rtl = document.documentElement.dir === "rtl", F = rtl ? -1 : 1;
    const fail = () => {
        if (!canvas.isConnected) return;
        const im = new Image(); im.className = "hm-still"; im.alt = rtl ? "ORAFDEV وBazario وNext Stack" : "ORAFDEV, Bazario and Next Stack on three screens"; im.src = (rtl ? "../" : "") + "images/work/hero-still.webp";
        stage.classList.add("no-gl"); canvas.replaceWith(im);
    };

    /* ---------- small matrix kit (column-major) ---------- */
    const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
    const model = (p, rx, ry, rz, s) => {
        const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
        return new Float32Array([c * e * s, (a * f + b * d * e) * s, (b * f - a * d * e) * s, 0, -c * f * s, (a * e - b * d * f) * s, (b * e + a * d * f) * s, 0, d * s, -b * c * s, a * c * s, 0, p[0], p[1], p[2], 1]);
    };
    const mix = (a, b, k) => a + (b - a) * k;
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const out = k => 1 - Math.pow(1 - clamp(k), 4);
    const inOut = k => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };

    /* ---------- shaders ---------- */
    const ENV = `
    // a small photo studio: night sky, one large soft light up left, a thin strip light, a violet kick from below
    vec3 studio(vec3 r){
        vec3 c = mix(vec3(.012,.03,.09), vec3(.03,.16,.34), smoothstep(-.7,.9,r.y));
        c += vec3(.75,.93,1.) * smoothstep(.72,.97, dot(r, normalize(vec3(-.55,.62,.56)))) * 1.5;
        c += vec3(.35,.78,1.) * exp(-pow((r.x*.85 + r.y*.5 - .42)/.07, 2.)) * smoothstep(-.3,.5,r.z) * 1.1;
        c += vec3(.42,.2,1.) * smoothstep(.35,1., dot(r, normalize(vec3(.6,-.7,.35)))) * .9;
        return c;
    }`;
    const SLAB_V = `#version 300 es
    layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 t;
    uniform mat4 M, VP; out vec3 W, N; out vec3 T; out vec3 L;
    void main(){ vec4 w = M*vec4(p,1.); W = w.xyz; N = mat3(M)*n; T = t; L = p; gl_Position = VP*w; }`;
    const SLAB_F = `#version 300 es
    precision highp float; in vec3 W, N; in vec3 T; in vec3 L; out vec4 o;
    uniform sampler2D S; uniform vec3 eye, tint; uniform float on, dim, sweep, light; ${ENV}
    void main(){
        vec3 n = normalize(N), v = normalize(eye - W), r = reflect(-v, n); float f = pow(1. - max(dot(n,v),0.), 4.);
        vec3 env = studio(r), c;
        if (T.z > .5) {
            c = texture(S, T.xy).rgb;
            // until the sweep of light has passed, the screen is a blueprint
            vec2 g = abs(fract(T.xy*vec2(16.,10.)) - .5); float wire = smoothstep(.47,.5,max(g.x,g.y));
            vec3 blue = vec3(.01,.035,.1) + vec3(.1,.55,.9)*wire*.55;
            float e = on*1.3 - .15 - (T.x*.85 + T.y*.15);
            c = mix(blue, c, smoothstep(0.,.012,e));
            c += vec3(.55,.9,1.) * exp(-pow(e/.035,2.)) * step(.001,on) * step(on,.999);
            c += env * (.035 + f*.35);
            c += vec3(.8,.93,1.) * .13 * exp(-pow((T.x + T.y*.35 - sweep)/.09, 2.));
            c *= dim;
        } else {
            c = vec3(.025,.05,.115) * (1. + light*1.2) + env*(.55 + f*.6) + tint * (.12 + .42*max(n.y*.5+.5,0.)) * T.x;
            c *= mix(dim, 1., .5);
        }
        o = vec4(c, 1.);
    }`;
    // one flat grid, bent into a ring
    const TUBE_V = `#version 300 es
    layout(location=0) in vec2 g; uniform mat4 M, VP; uniform vec2 R;
    out vec3 W, N; out float U;
    void main(){
        float a = g.y*6.2831853; U = g.x; vec3 p, n;
        float u = g.x*6.2831853; vec3 d = vec3(cos(u), sin(u), 0.);
        n = d*cos(a) + vec3(0,0,1)*sin(a); p = d*R.x + n*R.y; n = mat3(M)*n; W = (M*vec4(p,1.)).xyz;
        N = n; gl_Position = VP*vec4(W,1.);
    }`;
    const TUBE_F = `#version 300 es
    precision highp float; in vec3 W, N; in float U; out vec4 o;
    uniform vec3 eye; uniform float mode, draw, time, alpha, light; ${ENV}
    vec3 brand(float u){ // the ORAFDEV ring: cyan, blue, violet and back
        float k = abs(fract(u + .12)*2. - 1.); return mix(mix(vec3(0.,.73,1.), vec3(.13,.32,1.), smoothstep(0.,.55,k)), vec3(.43,.14,1.), smoothstep(.5,1.,k)); }
    void main(){
        if (U > draw) discard;
        vec3 n = normalize(N), v = normalize(eye - W); float nv = max(dot(n,v),0.);
        float head = draw < 1. ? exp(-pow((draw-U)/.02,2.)) : 0.;
        if (mode < .5) { // glossy ring
            float d = max(dot(n, normalize(vec3(-.4,.75,.55))),0.);
            vec3 c = brand(U)*(.2 + .75*d) + studio(reflect(-v,n))*(.5 + .8*pow(1.-nv,3.)) + brand(U)*pow(1.-nv,2.)*.7;
            float run = fract(U - time*.07); c += vec3(.6,.92,1.) * (exp(-pow((run-.5)/.03,2.))*.9 + head*2.);
            o = vec4(c, 1.)*alpha;
        } else if (mode < 1.5) { // its glow: brightest where the shell faces us
            float g = pow(nv, 3.)*alpha*(1. + head*2.); o = vec4(brand(U)*g, g*light);
        } else { // hairline rings, with a pulse of light travelling along
            float run = fract(U*2. - time*.05); float p = exp(-pow((run-.5)/.05,2.));
            vec3 c = mix(vec3(.2,.42,1.), vec3(.45,.9,1.), p); float a = alpha*(.45 + p*.9 + head); a = min(a,1.); o = vec4(c*a, a);
        }
    }`;
    const SHADE_V = `#version 300 es
    layout(location=0) in vec2 g; uniform mat4 M, VP; uniform vec2 H; out vec2 Q;
    void main(){ Q = (g*2.-1.)*(H+.9); gl_Position = VP*M*vec4(Q + vec2(.05,-.22), -.45, 1.); }`;
    const SHADE_F = `#version 300 es
    precision highp float; in vec2 Q; uniform vec2 H; uniform float alpha; out vec4 o;
    void main(){ vec2 q = abs(Q) - H + .25; float d = length(max(q,0.)) + min(max(q.x,q.y),0.) - .25; o = vec4(vec3(0.,.012,.05), 1.)*pow(1. - smoothstep(-.35,.85,d), 2.)*alpha; }`;

    async function init() {
        // the first paint of the page comes before the scene
        await new Promise(r => { const go = () => setTimeout(r, 30); document.readyState === "complete" ? go() : addEventListener("load", go, { once: true }); setTimeout(r, 2500); });
        const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
        if (!gl) return fail();
        const info = gl.getExtension("WEBGL_debug_renderer_info");
        if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))) return fail();

        // set up in small steps with a rest between them, so the page keeps answering taps
        const rest = () => new Promise(r => setTimeout(r));
        const build = (vs, fs) => {
            const p = gl.createProgram();
            [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([k, src]) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); });
            gl.linkProgram(p); return p;
        };
        const par = gl.getExtension("KHR_parallel_shader_compile");
        const ready = async p => {
            for (let i = 0; par && i < 150 && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR); i++) await new Promise(r => setTimeout(r, 16));
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "shader");
            const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
            await rest(); return { p, u };
        };
        const built = [[SLAB_V, SLAB_F], [TUBE_V, TUBE_F], [SHADE_V, SHADE_F]].map(s => build(...s)); await rest();
        const slabP = await ready(built[0]), tubeP = await ready(built[1]), shadeP = await ready(built[2]);

        const mesh = (data, idx, layout) => {
            const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
            const stride = layout.reduce((a, b) => a + b) * 4; let off = 0;
            layout.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); off += n * 4; });
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
            gl.bindVertexArray(null); return { vao, n: idx.length };
        };
        // a solid screen: flat front, a bevel that catches the light, sides and back
        const slab = (w, h, r, d, b) => {
            const v = [], ix = [], N = 9, ring = [];
            [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => { for (let i = 0; i <= N; i++) { const a = (q + i / N) * Math.PI / 2; ring.push([sx * (w / 2 - r), sy * (h / 2 - r), Math.cos(a), Math.sin(a)]); } });
            const K = ring.length, s = Math.SQRT1_2;
            const loop = (rad, z, nz, part) => { const at = v.length / 9; ring.forEach(([cx, cy, nx, ny]) => { const x = cx + nx * rad, y = cy + ny * rad, k = nz === 1 ? 0 : nz === 0 ? 1 : s; v.push(x, y, z, nx * k, ny * k, nz, part[1] ? x / w + 0.5 : part[0], part[1] ? 0.5 - y / h : 0, part[1]); }); return at; };
            const strip = (a, c) => { for (let i = 0; i < K; i++) { const j = (i + 1) % K; ix.push(a + i, c + i, c + j, a + i, c + j, a + j); } };
            const f = loop(r - b, d / 2, 1, [0, 1]); for (let i = 1; i < K - 1; i++) ix.push(f, f + i, f + i + 1);
            strip(loop(r - b, d / 2, s, [1, 0]), loop(r, d / 2 - b, s, [1, 0]));
            strip(loop(r, d / 2 - b, 0, [0.35, 0]), loop(r, -d / 2, 0, [0.35, 0]));
            const k = loop(r, -d / 2, -1, [0, 0]); for (let i = 1; i < K - 1; i++) ix.push(k, k + i + 1, k + i);
            return mesh(v, ix, [3, 3, 3]);
        };
        const grid = (() => { const v = [], ix = [], A = 180, B = 18; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { v.push(i / A, j / B); if (i < A && j < B) { const k = i * (B + 1) + j; ix.push(k, k + B + 1, k + 1, k + 1, k + B + 1, k + B + 2); } } return mesh(v, ix, [2]); })();
        const quad = mesh([0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 2, 1, 3], [2]);

        /* ---------- the three projects ---------- */
        const SIZE = { desktop: { w: 4.6, h: 2.82, r: 0.17, mesh: slab(4.6, 2.82, 0.17, 0.17, 0.035) }, phone: { w: 1.5, h: 3.08, r: 0.24, mesh: slab(1.5, 3.08, 0.24, 0.17, 0.04) } };
        const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
        const load = async src => { const im = new Image(); im.src = src; await im.decode(); return im; };
        const texture = (im, kind, name) => {
            const { w, h } = SIZE[kind], small = innerWidth < 760, px = kind === "phone" ? (small ? 320 : 420) : small ? 240 : 320, c = document.createElement("canvas"), g = c.getContext("2d");
            c.width = w * px; c.height = h * px; g.fillStyle = "#070d20"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high";
            const m = kind === "phone" ? 0.055 * px : 0, bar = kind === "phone" ? 0 : 0.235 * px, W = c.width - m * 2, H = c.height - bar - m * 2;
            const k = Math.max(W / im.width, H / im.height);
            g.save(); if (m) { g.beginPath(); g.roundRect(m, m, W, H, 0.2 * px); g.clip(); }
            g.drawImage(im, (im.width - W / k) / 2, 0, W / k, H / k, m, m + bar, W, H); g.restore();
            if (bar) {
                g.fillStyle = "#0c1730"; g.fillRect(0, 0, c.width, bar);
                ["#ff5f57", "#febc2e", "#28c840"].forEach((f, i) => { g.fillStyle = f; g.beginPath(); g.arc(bar * (0.72 + i * 0.42), bar / 2, bar * 0.125, 0, 7); g.fill(); });
                g.fillStyle = "rgba(148,190,255,.13)"; g.beginPath(); g.roundRect(c.width * 0.33, bar * 0.2, c.width * 0.34, bar * 0.6, bar * 0.3); g.fill();
                g.fillStyle = "#b9cbea"; g.font = `500 ${bar * 0.36}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, c.width / 2, bar * 0.52);
            }
            const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
            return t;
        };
        const TINT = [[0, 0.62, 1], [0.35, 0.6, 1], [0.5, 0.28, 1]];
        const screens = await Promise.all(picks.map(async (b, i) => ({ ...b.dataset, i, size: SIZE[b.dataset.kind], tint: TINT[i], im: await load(b.dataset.src), slot: i, from: i, at: -9, phase: i * 1.7, quad: null })));
        for (const s of screens) { await rest(); s.tex = texture(s.im, s.kind, s.name); s.im = null; }

        // where each place in the ring is: middle, up behind, low in front. [x, y, z, rotX, rotY, rotZ, scale desktop, scale phone, brightness]
        const SLOTS = [[-0.3, 0.08, 0.55, 0.05, 0.3, -0.015, 1.12, 1.36, 1], [1.95, 2.2, -1.7, -0.05, -0.34, 0.03, 0.76, 0.86, 0.85], [2.3, -1.2, 2.75, 0.03, -0.4, -0.035, 0.45, 0.72, 1]].map(s => s.map((v, i) => i === 0 || i === 4 || i === 5 ? v * F : v));

        /* ---------- layout, pointer, theme ---------- */
        let vw = 1, vh = 1, fit = 1, light = 0;
        const eye = [0, 0, 14], tan = Math.tan(0.297);
        const resize = () => {
            const dpr = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 2 : 1.75); vw = canvas.clientWidth; vh = canvas.clientHeight;
            canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr); fit = Math.min(1, vw / vh / 1.02); if (!running) draw(clock);
        };
        const m = { x: 0, y: 0, tx: 0, ty: 0 };
        const theme = () => { light = document.documentElement.dataset.theme === "light" ? 1 : 0; if (!running) draw(clock); };

        /* ---------- one frame, worked out from the time alone ---------- */
        const lerpSlot = (s, k) => { const a = SLOTS[s.from], b = SLOTS[s.slot], c = s.kind === "phone" ? 7 : 6; const p = a.map((v, i) => mix(v, b[i], k)); if (s.kind === "phone") p[0] += 0.75 * F * mix(s.from === 0, s.slot === 0, k); p[6] = mix(a[c], b[c], k); const arc = Math.sin(k * Math.PI); if (s.from !== s.slot) { p[2] += arc * (s.slot === 0 ? 1.5 : -1.9); p[1] += arc * (s.slot === 0 ? -0.5 : 0.5); p[4] += arc * (s.slot === 0 ? -0.5 : 0.7); } return p; };
        let clock = 0;
        function draw(t) {
            gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            const asp = vw / vh, n = 1, f = 40;
            const P = new Float32Array([1 / (tan * asp), 0, 0, 0, 0, 1 / tan, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
            const swayX = mix(0.5, 0, out(t / 2.6));
            const world = model([-0.4 * F * fit, -0.12, -eye[2]], m.y * 0.1, m.x * 0.2 - swayX * F, 0, fit);
            const VP = mul(P, world);
            const inv = [0, 0, 0]; { const d = [0.4 * F * fit, 0.12, eye[2]]; for (let i = 0; i < 3; i++) inv[i] = (world[i * 4] * d[0] + world[i * 4 + 1] * d[1] + world[i * 4 + 2] * d[2]) / (fit * fit); }

            // screens fly in along a spiral, one after another
            const items = screens.map(s => {
                const k = inOut((t - s.at) / 1.1), p = lerpSlot(s, k), e = out((t - 0.15 - s.i * 0.16) / 1.5), q = 1 - e, ang = q * 2.6 + s.i * 2.1;
                const y = p[1] + Math.sin(t * 0.6 + s.phase) * 0.07;
                const pos = [mix(Math.cos(ang) * 4.5, p[0], e), mix(Math.sin(ang) * 3.2, y, e), p[2] + q * 5];
                return { s, p, pos, e, M: model(pos, p[3] + q * 1.1 + Math.sin(t * 0.43 + s.phase) * 0.018, p[4] + q * 2.4 + Math.cos(t * 0.37 + s.phase) * 0.028, p[5] - q * 0.7, p[6] * mix(0.25, 1, e)), on: inOut((t - 1.15 - s.i * 0.2) / 0.95) };
            }).sort((a, b) => a.pos[2] - b.pos[2]);

            const ringM = model([0.35 * F, 0.05, -0.1], 0.3 + Math.sin(t * 0.23) * 0.05, -0.62 * F + Math.cos(t * 0.19) * 0.06, t * 0.1 + 2.3, 1);
            const backM = model([0.35 * F, 0.05, -2.6], 0.12, -0.3 * F, -t * 0.04, 1), rd = inOut((t - 0.1) / 1.9);
            const tube = () => { gl.useProgram(tubeP.p); gl.uniformMatrix4fv(tubeP.u.VP, false, VP); gl.uniform3fv(tubeP.u.eye, inv); gl.uniform1f(tubeP.u.time, t); gl.bindVertexArray(grid.vao); };
            const ring = (M, R, r, mode, alpha, d, lt) => { gl.uniformMatrix4fv(tubeP.u.M, false, M); gl.uniform2f(tubeP.u.R, R, r); gl.uniform1f(tubeP.u.mode, mode); gl.uniform1f(tubeP.u.alpha, alpha); gl.uniform1f(tubeP.u.draw, d); gl.uniform1f(tubeP.u.light, lt || 0); gl.drawElements(gl.TRIANGLES, grid.n, gl.UNSIGNED_SHORT, 0); };

            tube(); ring(backM, 3.9, 0.011, 3, 0.75, rd * 1.001); ring(backM, 3.05, 0.009, 3, 0.55, rd * 1.001);
            gl.enable(gl.CULL_FACE); ring(ringM, 3.32, 0.115, 0, 1, rd * 1.001); gl.disable(gl.CULL_FACE);

            for (const o of items) {
                gl.useProgram(shadeP.p); gl.depthMask(false); gl.uniformMatrix4fv(shadeP.u.VP, false, VP); gl.uniformMatrix4fv(shadeP.u.M, false, o.M); gl.uniform2f(shadeP.u.H, o.s.size.w / 2, o.s.size.h / 2); gl.uniform1f(shadeP.u.alpha, o.e * (light ? 0.3 : 0.62)); gl.bindVertexArray(quad.vao); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); gl.depthMask(true);
                gl.useProgram(slabP.p); gl.uniformMatrix4fv(slabP.u.VP, false, VP); gl.uniformMatrix4fv(slabP.u.M, false, o.M); gl.uniform3fv(slabP.u.eye, inv); gl.uniform3fv(slabP.u.tint, o.s.tint);
                gl.uniform1f(slabP.u.on, o.on); gl.uniform1f(slabP.u.dim, mix(1, o.p[8], o.e)); gl.uniform1f(slabP.u.light, light); gl.uniform1f(slabP.u.sweep, ((t * 0.16 + o.s.phase * 0.3) % 1) * 5 - 1);
                gl.bindTexture(gl.TEXTURE_2D, o.s.tex); gl.bindVertexArray(o.s.size.mesh.vao); gl.drawElements(gl.TRIANGLES, o.s.size.mesh.n, gl.UNSIGNED_SHORT, 0);
                // its corners on the page, for the pointer
                const X = mul(VP, o.M), w = o.s.size.w / 2, h = o.s.size.h / 2;
                o.s.z = o.pos[2]; o.s.quad = [[-w, h], [w, h], [w, -h], [-w, -h]].map(([x, y]) => { const q = X[3] * x + X[7] * y + X[15]; return [((X[0] * x + X[4] * y + X[12]) / q * 0.5 + 0.5) * vw, (0.5 - (X[1] * x + X[5] * y + X[13]) / q * 0.5) * vh]; });
            }
            // the ring's glow goes on last and never hides anything
            tube(); gl.depthMask(false); gl.enable(gl.CULL_FACE); ring(ringM, 3.32, 0.42, 1, light ? 0.2 : 0.3, rd * 1.001, light); gl.disable(gl.CULL_FACE); gl.depthMask(true);
            gl.bindVertexArray(null);
        }

        /* ---------- choosing a project ---------- */
        let front = 0;
        const choose = i => {
            if (i === front || clock - screens[i].at < 0.9) return;
            const a = screens[front], b = screens[i]; [a, b].forEach(s => { s.from = s.slot; s.at = reduce ? -9 : clock; }); a.slot = b.slot; b.slot = 0;
            front = i; picks.forEach((p, k) => p.setAttribute("aria-pressed", k === i));
            visit.href = b.url; visit.querySelector("span").textContent = b.name; if (!running) draw(clock);
        };
        picks.forEach((b, i) => b.addEventListener("click", () => choose(i)));
        const hit = e => {
            const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
            return screens.filter(s => s.quad && s.quad.every((a, i) => { const b = s.quad[(i + 1) % 4]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0; })).sort((a, b) => b.z - a.z)[0];
        };
        canvas.addEventListener("click", e => { const s = hit(e); if (s) s.i === front ? visit.click() : choose(s.i); });
        if (fine && !reduce) {
            const zone = stage.closest("section");
            zone.addEventListener("pointermove", e => { m.tx = e.clientX / innerWidth * 2 - 1; m.ty = e.clientY / innerHeight * 2 - 1; canvas.style.cursor = e.target === canvas && hit(e) ? "pointer" : ""; }, { passive: true });
            zone.addEventListener("pointerleave", () => { m.tx = m.ty = 0; });
        }

        /* ---------- run only while someone can see it ---------- */
        let running = false, raf = 0, last = 0, seen = true, ink = false;
        const step = now => {
            clock += Math.min((now - last) / 1000, 0.05); last = now;
            if (!fine) { m.tx = Math.sin(clock * 0.4) * 0.6; m.ty = Math.cos(clock * 0.31) * 0.4; }
            m.x += (m.tx - m.x) * 0.05; m.y += (m.ty - m.y) * 0.05; draw(clock); raf = requestAnimationFrame(step);
        };
        const sync = () => { const want = seen && !ink && !document.hidden && !reduce; if (want && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(step); } else if (!want && running) { running = false; cancelAnimationFrame(raf); } };
        canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); running = false; cancelAnimationFrame(raf); fail(); });
        await rest(); if (reduce) clock = 30;
        resize(); theme(); stage.classList.add("gl-on");
        new ResizeObserver(resize).observe(canvas); addEventListener("themechange", theme);
        addEventListener("inkstart", () => { ink = true; sync(); }); addEventListener("inkend", () => { ink = false; sync(); });
        new IntersectionObserver(e => { seen = e[0].isIntersecting; sync(); }).observe(canvas); document.addEventListener("visibilitychange", sync); sync();
        canvas.still = (t, x = 0, y = 0) => { running = false; cancelAnimationFrame(raf); seen = false; clock = t; m.x = x; m.y = y; draw(t); }; // used by the tests to look at one moment
    }
    init().catch(e => { console.warn("hero3d:", e.message); fail(); });
})();
