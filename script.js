/* =====================================================
   Omar Shawqi — Portfolio  |  script.js
   ===================================================== */

/* ── LANGUAGE ──
   The pages in ar/ load ar/text.js first; tx() then gives the Arabic text. Everything else stays shared.
   After changing a text here, run: python tools/build_ar.py */
const tx = s => (window.AR_TEXT && AR_TEXT[s]) || s;
const RTL = document.documentElement.dir === "rtl";
const BASE = RTL ? "../" : "";
document.querySelectorAll("[data-lang-link]").forEach(a => a.addEventListener("click", () => { a.hash = location.hash; }));

/* ── HAMBURGER MENU ── */
(function () {
    const hamburger = document.getElementById("hamburger");
    const navMenu   = document.getElementById("nav-menu") || document.querySelector(".nav-links");
    if (!hamburger || !navMenu) return;

    hamburger.addEventListener("click", function (e) {
        e.stopPropagation();
        hamburger.classList.toggle("open");
        navMenu.classList.toggle("open");
        hamburger.setAttribute("aria-expanded", navMenu.classList.contains("open"));
        document.body.style.overflow = navMenu.classList.contains("open") ? "hidden" : "";
    });

    navMenu.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            hamburger.classList.remove("open");
            hamburger.setAttribute("aria-expanded", "false");
            navMenu.classList.remove("open");
            document.body.style.overflow = "";
        });
    });

    document.addEventListener("click", function (e) {
        if (!navMenu.contains(e.target) && !hamburger.contains(e.target)) {
            hamburger.classList.remove("open");
            hamburger.setAttribute("aria-expanded", "false");
            navMenu.classList.remove("open");
            document.body.style.overflow = "";
        }
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && navMenu.classList.contains("open")) { hamburger.click(); hamburger.focus(); }
    });
})();

/* ── HERO TYPING ── */
(function () {
    const el = document.getElementById("typing-text");
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const phrases = ["Omar Shawqi", "a digital marketer", "a web developer", "founder of ORAFDEV", "a CS student at AIU"].map(tx);
    let p = 0, n = phrases[0].length, deleting = true;

    function step() {
        n += deleting ? -1 : 1;
        el.textContent = phrases[p].slice(0, n);
        let wait = deleting ? 45 : 95;
        if (deleting && n === 0) { deleting = false; p = (p + 1) % phrases.length; wait = 250; }
        else if (!deleting && n === phrases[p].length) { deleting = true; wait = p === 0 ? 4000 : 2200; }
        setTimeout(step, wait);
    }
    setTimeout(step, 3500);
})();

/* ── CONTACT FORM ──
   Nothing is sent from this page: it opens WhatsApp or the visitor's email app
   with the message filled in. The address comes from the mailto link on the page. */
(function () {
    const waBtn   = document.getElementById("sendBtn");
    const mailBtn = document.getElementById("sendEmailBtn");
    if (!waBtn || !mailBtn) return;
    const fields = ["name", "email", "subject", "message"].map(id => document.getElementById(id));

    fields.forEach(f => f.addEventListener("input", () => f.removeAttribute("aria-invalid")));

    /* WhatsApp needs only the message; an email also needs an address to reply to */
    function read(needs) {
        const bad = fields.filter(f => (needs.includes(f.id) && !f.value.trim())
            || (f.id === "email" && f.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim())));
        fields.forEach(f => f.toggleAttribute("aria-invalid", false));
        if (bad.length) {
            bad.forEach(f => f.setAttribute("aria-invalid", "true"));
            bad[0].focus();
            showStatus("error", bad.length === 1 && bad[0].id === "email" && bad[0].value.trim()
                ? tx("Check your email address. It should look like name@example.com.")
                : tx("Fill in the highlighted fields, then send again."));
            return null;
        }
        const [name, email, subject, message] = fields.map(f => f.value.trim());
        return { subject, body: [message, [name, email].filter(Boolean).join("\n")].filter(Boolean).join("\n\n") };
    }

    waBtn.addEventListener("click", () => {
        const d = read(["message"]);
        if (!d) return;
        const url = "https://wa.me/967772291980?text=" + encodeURIComponent([d.subject, d.body].filter(Boolean).join("\n\n"));
        const win = window.open(url, "_blank");
        if (win) win.opener = null; else window.location.href = url;
        showStatus("success", tx("Your message is ready in WhatsApp. Press send there."));
    });

    mailBtn.addEventListener("click", () => {
        const d = read(["email", "message"]);
        if (!d) return;
        window.location.href = document.querySelector('a[href^="mailto:"]').href
            + "?subject=" + encodeURIComponent(d.subject || tx("Message from omarshawqi.dev")) + "&body=" + encodeURIComponent(d.body);
        showStatus("success", tx("Your message is ready in your email app. Press send there."));
    });
})();

function showStatus(type, msg) {
    const status = document.getElementById("formStatus");
    if (!status) return;
    status.className = "form-status " + type;
    status.innerHTML = msg;
    status.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setTimeout(() => { status.className = "form-status"; status.innerHTML = ""; }, 12000);
}

/* ── BACKGROUND ORBS ── */
window.addEventListener("load", function () {
    injectBgOrbs();
});

function injectBgOrbs() {
    const bg = document.querySelector(".bg-animation");
    if (!bg || document.documentElement.classList.contains("has-bg3d")) return; // bg3d.js draws the background

    // Soft orbs. The stops include the softness a live blur used to add (tools/bake_glow.py).
    const soft = (rgb, alpha, peak) => [[0, 1], [15, .88], [30, .59], [45, .29], [60, .1], [75, .02], [100, 0]]
        .map(([p, k]) => `rgba(${rgb},${(alpha * peak * k).toFixed(4)}) ${p}%`).join(",");
    const add = o => {
        const el = document.createElement("div");
        const pad = (o.size - o.w) / 2;
        el.style.cssText = `position:absolute;width:${o.size}px;height:${o.size}px;left:${o.left};top:${o.top};
            margin:-${pad}px 0 0 -${pad}px;background:radial-gradient(circle closest-side,${soft(o.rgb, o.alpha, o.peak)});
            animation:${o.anim} ${o.dur} ease-in-out infinite alternate;pointer-events:none;will-change:transform;`;
        bg.appendChild(el);
    };

    const isMobile = window.matchMedia("(hover: none) and (pointer: coarse)").matches || window.innerWidth <= 768;
    (isMobile ? [
        { w: 300, size: 500, rgb: "91,140,255", alpha: .10, peak: .653, left: "0", top: "0", anim: "orbFloat2", dur: "25s" }
    ] : [
        { w: 500, size: 900, rgb: "91,140,255", alpha: .13, peak: .584, left: "-10%", top: "45%", anim: "orbFloat2", dur: "22s" },
        { w: 380, size: 730, rgb: "139,92,246", alpha: .09, peak: .524, left: "28%",  top: "62%", anim: "orbFloat3", dur: "28s" },
        { w: 320, size: 720, rgb: "91,140,255", alpha: .07, peak: .384, left: "55%",  top: "15%", anim: "orbFloat1", dur: "20s" },
        { w: 250, size: 550, rgb: "45,212,191", alpha: .06, peak: .403, left: "78%",  top: "68%", anim: "orbFloat2", dur: "26s" }
    ]).forEach(add);
}


/* =====================================================
   CERTIFICATES — data, cards, filter, viewer
   Edit the array below to add / update certificates.
   image  → scan shown in the viewer (optional)
   verify → issuer's verification page (optional)
   A certificate needs at least one of the two.
   ===================================================== */
(function certifications() {
    const grid = document.getElementById("cert-grid");
    if (!grid) return;

    const certsData = [
        /* ── Newest first: the academic award, then NVIDIA ── */
        { category: "academic", skill: "Academics", logo: "aiu", name: "Dean's List", org: "Albukhary International University", year: "2025/2026",
          desc: "Academic excellence in Semester 2, awarded by the School of Computing and Informatics.",
          image: "certificates/aiu-deans-list.jpg" },
        { category: "technology", skill: "Generative AI", logo: "nvidia", name: "AI for All: From Basics to GenAI Practice", org: "NVIDIA", year: "2026",
          desc: "NVIDIA's course on AI, from the basics to working with generative AI.",
          image: "certificates/nvidia-ai-for-all.jpg" },
        /* ── Technology ── */
        { category: "technology", skill: "AI fluency", logo: "claude", name: "Claude 101", org: "Anthropic · Claude Academy", year: "2026",
          desc: "Anthropic's course completion badge on working effectively with Claude for everyday tasks.",
          image: "certificates/claude-101.jpg", verify: "https://academy.claude.com/verify/b5fd2d094f3e8c731bdc0d353be3d606" },
        { category: "technology", skill: "AI fundamentals", logo: "google", name: "Introduction to AI", org: "Google · Coursera", year: "2026",
          desc: "Google's foundational course on artificial intelligence and how it is used in everyday work.",
          image: "certificates/google-intro-to-ai.jpg", verify: "https://coursera.org/verify/T8UUZX3IT0LW" },
        { category: "technology", skill: "AI productivity", logo: "google", name: "Maximize Productivity With AI Tools", org: "Google · Coursera", year: "2026",
          desc: "Using AI tools to work faster and more effectively.",
          image: "certificates/google-ai-productivity.jpg", verify: "https://coursera.org/verify/77D750PG24YM" },
        { category: "technology", skill: "AI automation", logo: "coursera", name: "Claude Cowork, Skills and Plugins for Workflow Automation", org: "Dr. Ryan Ahmed · Coursera", year: "2026",
          desc: "Automating workflows with Claude Cowork, Skills, and plugins.",
          image: "certificates/claude-cowork-automation.jpg", verify: "https://coursera.org/verify/WDPDMFI589UO" },
        { category: "technology", skill: "Web development", logo: "jhu", name: "HTML, CSS, and JavaScript for Web Developers", org: "Johns Hopkins University · Coursera", year: "2025",
          desc: "Front-end fundamentals for building web pages with HTML, CSS, and JavaScript.",
          verify: "https://coursera.org/verify/HDDPVY1H7BAQ" },
        { category: "technology", skill: "AI fundamentals", logo: "helsinki", name: "Elements of AI", org: "University of Helsinki & MinnaLearn", year: "2023",
          desc: "A 2 ECTS-credit online course introducing the core ideas and methods behind artificial intelligence.",
          image: "certificates/elements-of-ai.webp", verify: "https://certificates.mooc.fi/validate/yid06540yfl" },
        { category: "technology", skill: "AI strategy", logo: "deeplearning", name: "AI For Everyone", org: "DeepLearning.AI · Coursera", year: "2023",
          desc: "Andrew Ng's non-technical course on what AI can do and how organisations put it to work (Arabic edition).",
          image: "certificates/ai-for-everyone.jpg", verify: "https://coursera.org/verify/AB5LYS8RSVNR" },
        { category: "technology", skill: "Digital literacy", logo: "icdl", name: "International Computer Driving License (ICDL v6)", org: "New Horizons Learning Centers", year: "2023",
          desc: "70-hour international computer skills program, completed with an Excellent grade (97%).",
          image: "certificates/icdl.jpg" },
        { category: "technology", skill: "Front-end", logo: "thirdeye", name: "Beginner Programming Camp", org: "Third Eye Academic", year: "2023–2024",
          desc: "Hands-on programming training covering HTML, CSS, and JavaScript foundations.",
          image: "certificates/programming-camp.jpg" },

        /* ── Data ── */
        { category: "data", skill: "Data analytics", logo: "google", name: "Foundations: Data, Data, Everywhere", org: "Google · Coursera", year: "2026",
          desc: "The first course of Google's Data Analytics program, covering the fundamentals of data analysis.",
          image: "certificates/google-data-foundations.jpg", verify: "https://coursera.org/verify/TTPBP2X5R7HU" },
        { category: "data", skill: "Spreadsheets", logo: "microsoft", name: "Work Smarter with Microsoft Excel", org: "Microsoft · Coursera", year: "2023",
          desc: "Using Excel to organise, calculate, and analyse data more efficiently.",
          image: "certificates/excel-microsoft.jpg", verify: "https://coursera.org/verify/JHPTBDTLMZKX" },
        { category: "data", skill: "Data analysis", logo: "unicef", name: "Data Analysis", org: "UNICEF · Agora", year: "2026",
          desc: "UNICEF learning module on data analysis, issued by the Global Cluster Coordination Unit.",
          image: "certificates/unicef-data-analysis.jpg" },

        /* ── Design & marketing ── */
        { category: "design", skill: "Visual design", logo: "canva", name: "Canva Design Essentials Pt. 1: Core Tools & Layouts", org: "Skillshare · Coursera", year: "2025",
          desc: "Core Canva tools and layout principles for producing clean visual content.",
          image: "certificates/canva-design.jpg", verify: "https://coursera.org/verify/AHFVTMW0G4BW" },
        { category: "design", skill: "Digital marketing", logo: "google", name: "Digital Marketing Basics", org: "Google Skills · IAB Europe", year: "2023",
          desc: "Google's introduction to the fundamentals of online marketing." },

        /* ── Business & growth ── */
        { category: "business", skill: "Career strategy", logo: "wharton", name: "Success", org: "Wharton, University of Pennsylvania · Coursera", year: "2023",
          desc: "Professor Richard Shell's course on defining and pursuing personal and professional success.",
          image: "certificates/wharton-success.jpg", verify: "https://coursera.org/verify/YX8FCU4PBZ45" },
        { category: "business", skill: "Self-learning", logo: "coursera", name: "Learning How to Learn", org: "Deep Teaching Solutions · Coursera", year: "2023",
          desc: "Barbara Oakley and Terry Sejnowski's techniques for mastering difficult subjects.",
          image: "certificates/learning-how-to-learn.jpg", verify: "https://coursera.org/verify/FXDSGECZYBWK" },

        /* ── Languages ── */
        { category: "language", skill: "English", logo: "ielts", name: "IELTS Academic", org: "British Council · IDP · Cambridge English", year: "2026",
          desc: "International English language test, Academic module.",
          label: "IELTS Academic · 2026" },

        /* ── Community ── */
        { category: "community", skill: "Leadership", logo: "aiu", name: "Certificate of Appreciation", org: "Yemeni Students Union · AIU", year: "2025",
          desc: "Recognition for contributions to the Yemeni Students Union at Albukhary International University during the 2024–2025 term.",
          image: "certificates/aiu-yemeni-students-union.jpg" },
        { category: "community", skill: "Humanitarian", logo: "unicef", name: "UNICEF Training Programs", org: "UNICEF · Community & Child Protection", year: "2023",
          desc: "Training on community engagement, child protection systems, and emergency humanitarian awareness.",
          image: "certificates/unicef-child-protection.jpg" },
        { category: "community", skill: "Crisis support", logo: "jhu", name: "Psychological First Aid", org: "Johns Hopkins University · Coursera", year: "2023",
          desc: "Supporting people affected by emergencies and disasters with psychological first aid.",
          image: "certificates/psychological-first-aid.jpg", verify: "https://coursera.org/verify/D2XTR68LC7TW" }
    ];

    /* Issuer marks shown on each card (official marks where they are simple, brand-colour monograms otherwise) */
    const LOGOS = {
        nvidia: `<svg viewBox="0 0 48 48" class="mono"><rect x="3" y="3" width="42" height="42" rx="10" fill="#76B900"/><text x="24" y="27.4" text-anchor="middle" font-size="9.4" font-weight="700" letter-spacing="0" fill="#0b1400">NVIDIA</text></svg>`,
        claude: `<svg viewBox="0 0 24 24"><path fill="#D97757" d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z"/></svg>`,
        google: `<svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`,
        coursera: `<svg viewBox="0 0 24 24"><path fill="#0056D2" d="M11.374 23.977c-4.183-.21-8.006-2.626-9.959-6.347-2.097-3.858-1.871-8.864.732-12.454C4.748 1.338 9.497-.698 14.281.23c4.583.857 8.351 4.494 9.358 8.911 1.122 4.344-.423 9.173-3.925 12.04-2.289 1.953-5.295 2.956-8.34 2.797zm7.705-8.05a588.737 588.737 0 0 0-3.171-1.887c-.903 1.483-2.885 2.248-4.57 1.665-2.024-.639-3.394-2.987-2.488-5.134.801-2.009 2.79-2.707 4.357-2.464a4.19 4.19 0 0 1 2.623 1.669c1.077-.631 2.128-1.218 3.173-1.855-2.03-3.118-6.151-4.294-9.656-2.754-3.13 1.423-4.89 4.68-4.388 7.919.54 3.598 3.73 6.486 7.716 6.404a7.664 7.664 0 0 0 6.404-3.563z"/></svg>`,
        microsoft: `<svg viewBox="0 0 48 48"><rect x="2" y="2" width="21" height="21" fill="#F25022"/><rect x="25" y="2" width="21" height="21" fill="#7FBA00"/><rect x="2" y="25" width="21" height="21" fill="#00A4EF"/><rect x="25" y="25" width="21" height="21" fill="#FFB900"/></svg>`,
        canva: `<svg viewBox="0 0 24 24"><defs><linearGradient id="lg-canva" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#00C4CC"/><stop offset=".55" stop-color="#5A32FA"/><stop offset="1" stop-color="#7D2AE8"/></linearGradient></defs><path fill="url(#lg-canva)" d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zM6.962 7.68c.754 0 1.337.549 1.405 1.2.069.583-.171 1.097-.822 1.406-.343.171-.48.172-.549.069-.034-.069 0-.137.069-.206.617-.514.617-.926.548-1.508-.034-.378-.308-.618-.583-.618-1.2 0-2.914 2.674-2.674 4.629.103.754.549 1.646 1.509 1.646.308 0 .65-.103.96-.24.5-.264.799-.47 1.097-.8-.073-.885.704-2.046 1.851-2.046.515 0 .926.205.96.583.068.514-.377.582-.514.582s-.378-.034-.378-.17c-.034-.138.309-.07.275-.378-.035-.206-.24-.274-.446-.274-.72 0-1.131.994-1.029 1.611.035.275.172.549.447.549.205 0 .514-.31.617-.755.068-.308.343-.514.583-.514.102 0 .17.034.205.171v.138c-.034.137-.137.548-.102.651 0 .069.034.171.17.171.092 0 .436-.18.777-.459.117-.59.253-1.298.253-1.357.034-.24.137-.48.617-.48.103 0 .171.034.205.171v.138l-.136.617c.445-.583 1.097-.994 1.508-.994.172 0 .309.102.309.274 0 .103 0 .274-.069.446-.137.377-.309.96-.412 1.474 0 .137.035.274.207.274.171 0 .685-.206 1.096-.754l.007-.004c-.002-.068-.007-.134-.007-.202 0-.411.035-.754.104-.994.068-.274.411-.514.617-.514.103 0 .205.069.205.171 0 .035 0 .103-.034.137-.137.446-.24.857-.24 1.269 0 .24.034.582.102.788 0 .034.035.069.07.069.068 0 .548-.445.89-1.028-.308-.206-.48-.549-.48-.96 0-.72.446-1.097.858-1.097.343 0 .617.24.617.72 0 .308-.103.65-.274.96h.102a.77.77 0 0 0 .584-.24.293.293 0 0 1 .134-.117c.335-.425.83-.74 1.41-.74.48 0 .924.205.959.582.068.515-.378.618-.515.618l-.002-.002c-.138 0-.377-.035-.377-.172 0-.137.309-.068.274-.376-.034-.206-.24-.275-.446-.275-.686 0-1.13.891-1.028 1.611.034.275.171.583.445.583.206 0 .515-.308.652-.754.068-.274.343-.514.583-.514.103 0 .17.034.205.171 0 .069 0 .206-.137.652-.17.308-.171.48-.137.617.034.274.171.48.309.583.034.034.068.102.068.102 0 .069-.034.138-.137.138-.034 0-.068 0-.103-.035-.514-.205-.72-.548-.789-.891-.205.24-.445.377-.72.377-.445 0-.89-.411-.96-.926a1.609 1.609 0 0 1 .075-.649c-.203.13-.422.203-.623.203h-.17c-.447.652-.927 1.098-1.27 1.303a.896.896 0 0 1-.377.104c-.068 0-.171-.035-.205-.104-.095-.152-.156-.392-.193-.667-.481.527-1.145.805-1.453.805-.343 0-.548-.206-.582-.55v-.376c.102-.754.377-1.2.377-1.337a.074.074 0 0 0-.069-.07c-.24 0-1.028.824-1.166 1.373l-.103.445c-.068.309-.377.515-.582.515-.103 0-.172-.035-.206-.172v-.137l.046-.233c-.435.31-.87.508-1.075.508-.308 0-.48-.172-.514-.412-.206.274-.445.412-.754.412-.352 0-.696-.24-.862-.593-.244.275-.523.553-.852.764-.48.309-1.028.549-1.68.549-.582 0-1.097-.309-1.371-.583-.412-.377-.651-.96-.686-1.509-.205-1.68.823-3.84 2.4-4.8.378-.205.755-.343 1.132-.343zm9.77 3.291c-.104 0-.172.172-.172.343 0 .274.137.583.309.755a1.74 1.74 0 0 0 .102-.583c0-.343-.137-.515-.24-.515z"/></svg>`,
        jhu: `<svg viewBox="0 0 48 48" class="mono"><path d="M24 2 43 8v14c0 12-8.2 20.6-19 24C13.2 42.6 5 34 5 22V8Z" fill="#002D72"/><text x="24" y="28.5" text-anchor="middle" font-size="12.5" font-weight="700" letter-spacing="0.3" fill="#fff">JHU</text></svg>`,
        wharton: `<svg viewBox="0 0 48 48" class="mono serif"><path d="M24 2 43 8v14c0 12-8.2 20.6-19 24C13.2 42.6 5 34 5 22V8Z" fill="#011F5B"/><text x="24" y="31.6" text-anchor="middle" font-size="21" font-weight="700" letter-spacing="0" fill="#fff">W</text><path d="M13 36.5h22" stroke="#990000" stroke-width="2.4" stroke-linecap="round"/></svg>`,
        helsinki: `<svg viewBox="0 0 48 48" class="mono"><circle cx="24" cy="24" r="22" fill="#111111"/><text x="24" y="29.4" text-anchor="middle" font-size="15" font-weight="700" letter-spacing="0" fill="#fff">UH</text><circle cx="24" cy="24" r="18.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/></svg>`,
        deeplearning: `<svg viewBox="0 0 48 48" class="mono"><circle cx="24" cy="24" r="22" fill="#F65B66"/><text x="24" y="29.8" text-anchor="middle" font-size="16" font-weight="700" letter-spacing="0" fill="#fff">DL</text></svg>`,
        icdl: `<svg viewBox="0 0 48 48" class="mono"><rect x="3" y="3" width="42" height="42" rx="10" fill="#00843D"/><text x="24" y="28.1" text-anchor="middle" font-size="11.5" font-weight="700" letter-spacing="0.2" fill="#fff">ICDL</text></svg>`,
        ielts: `<svg viewBox="0 0 48 48" class="mono"><rect x="3" y="3" width="42" height="42" rx="10" fill="#E4002B"/><text x="24" y="27.6" text-anchor="middle" font-size="10" font-weight="700" letter-spacing="0.1" fill="#fff">IELTS</text></svg>`,
        aiu: `<svg viewBox="0 0 48 48" class="mono"><path d="M24 2 43 8v14c0 12-8.2 20.6-19 24C13.2 42.6 5 34 5 22V8Z" fill="#0B5D3B"/><text x="24" y="28.7" text-anchor="middle" font-size="13" font-weight="700" letter-spacing="0.3" fill="#F2C94C">AIU</text></svg>`,
        unicef: `<img src="${BASE}images/logos/unicef-mark.svg" alt="" loading="lazy" decoding="async">`,
        thirdeye: `<img src="${BASE}images/logos/third-eye-mark.png" alt="" loading="lazy" decoding="async">`,
    };
    const FULL_LOGOS = new Set([]);
    const LABELS = { academic: "Academic award", technology: "Technology", data: "Data", design: "Design & marketing", business: "Business", language: "Languages", community: "Community" };
    const ICONS  = { academic: "fa-graduation-cap", technology: "fa-microchip", data: "fa-chart-column", design: "fa-pen-nib", business: "fa-briefcase", language: "fa-language", community: "fa-hand-holding-heart" };

    const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" };
    const esc = s => String(s).replace(/[&<>"]/g, ch => ENTITIES[ch]);
    const seal = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8.5 13.8L7 22l5-3 5 3-1.5-8.2"/></svg>`;

    /* Drawn certificate face for credentials that only live on the issuer's site */
    const face = c => `
        <div class="cert-face cert-face--lg">
            <span class="cert-face-seal">${seal}</span>
            <span class="cert-face-of">${esc(c.label || tx("Certificate of completion"))}</span>
            <strong class="cert-face-name">${esc(c.name)}</strong>
            <span class="cert-face-org">${esc(c.org)} · ${esc(c.year)}</span>
        </div>`;

    /* the wording in the page's language, and files found from its folder */
    certsData.forEach(c => {
        ["skill", "name", "org", "year", "desc", "label"].forEach(k => { if (c[k]) c[k] = tx(c[k]); });
        if (c.image) c.image = BASE + c.image;
    });
    for (const k in LABELS) LABELS[k] = tx(LABELS[k]);

    let visible = certsData.slice();

    /* Only the first few cards show until the visitor asks for the rest */
    const FIRST = 6;
    const more = document.getElementById("cert-more");
    const moreBtn = document.getElementById("cert-more-btn");
    let expanded = false;

    function render(list) {
        visible = list;
        const canFold = list.length > FIRST;
        const shown = canFold && !expanded ? list.slice(0, FIRST) : list;
        more.hidden = !canFold;
        moreBtn.textContent = expanded ? tx("Show fewer") : tx("Show all {n} certificates").replace("{n}", list.length);
        moreBtn.setAttribute("aria-expanded", expanded);
        grid.innerHTML = shown.map((c, i) => `
            <article class="cert-card o-spot" style="--i:${i}">
                <div class="cert-card-top">
                    ${LOGOS[c.logo]
                        ? `<span class="cert-card-logo${FULL_LOGOS.has(c.logo) ? " cert-card-logo--full" : ""}" aria-hidden="true">${LOGOS[c.logo]}</span>`
                        : `<span class="cert-card-icon" aria-hidden="true"><i class="fas ${ICONS[c.category]}"></i></span>`}
                    <span class="cert-card-cat">${LABELS[c.category]}</span>
                    <span class="cert-card-year">${esc(c.year)}</span>
                </div>
                <h3>${esc(c.name)}</h3>
                <p class="cert-card-org">${esc(c.org)}</p>
                <p class="cert-card-desc">${esc(c.desc)}</p>
                <div class="cert-card-foot">
                    <span class="cert-card-skill">${esc(c.skill)}</span>
                    <button type="button" class="cert-card-btn" data-index="${i}">
                        ${tx("View Certificate")} <i class="fas fa-arrow-right" aria-hidden="true"></i>
                    </button>
                </div>
            </article>
        `).join("");

        grid.classList.remove("is-in");
        requestAnimationFrame(() => requestAnimationFrame(() => grid.classList.add("is-in")));
    }

    render(certsData);

    moreBtn.addEventListener("click", () => {
        expanded = !expanded;
        render(visible);
        if (!expanded) document.getElementById("certifications").scrollIntoView();
    });

    grid.addEventListener("click", e => {
        const btn = e.target.closest(".cert-card-btn");
        if (btn) open(+btn.dataset.index, btn);
    });

    document.querySelectorAll(".o-filter[data-cert-filter]").forEach(btn => {
        btn.addEventListener("click", () => {
            const f = btn.dataset.certFilter;
            render(f === "all" ? certsData : certsData.filter(c => c.category === f));
        });
    });

    /* ── Viewer ── */
    const modal = document.getElementById("cert-modal");
    if (!modal) return;
    const stage = document.getElementById("cert-modal-stage");
    const title = document.getElementById("cert-modal-title");
    const org   = document.getElementById("cert-modal-org");
    const count = document.getElementById("cert-modal-count");
    const link  = document.getElementById("cert-modal-link");
    const prev  = document.getElementById("cert-prev");
    const next  = document.getElementById("cert-next");
    let current = 0;
    let opener = null;

    function fill(i) {
        current = (i + visible.length) % visible.length;
        const c = visible[current];
        title.textContent = c.name;
        org.textContent = `${c.org} · ${c.year}`;
        count.textContent = `${current + 1} / ${visible.length}`;

        if (c.image) {
            stage.innerHTML = `<img src="${c.image}" alt="${tx("Certificate:")} ${esc(c.name)}" class="cv-modal-img">`;
            stage.querySelector("img").addEventListener("click", () => stage.classList.toggle("is-zoomed"));
        } else {
            stage.innerHTML = face(c);
        }

        link.hidden = !(c.verify || c.image);
        link.href = c.verify || c.image || "#";
        link.innerHTML = c.verify
            ? `<i class="fas fa-shield-halved"></i> ${tx("Verify credential")}`
            : `<i class="fas fa-up-right-from-square"></i> ${tx("Open full size")}`;

        stage.classList.remove("is-zoomed", "is-swap");
        void stage.offsetWidth;
        stage.classList.add("is-swap");
        prev.hidden = next.hidden = visible.length < 2;
    }

    function open(i, from) {
        opener = from || null;
        fill(i);
        modal.hidden = false;
        document.body.style.overflow = "hidden";
        requestAnimationFrame(() => modal.classList.add("is-open"));
        modal.querySelector(".cv-modal-close").focus({ preventScroll: true });
    }

    function close() {
        if (modal.hidden) return;
        modal.classList.remove("is-open");
        document.body.style.overflow = "";
        setTimeout(() => { modal.hidden = true; stage.innerHTML = ""; }, 320);
        if (opener) opener.focus({ preventScroll: true });
    }

    modal.querySelectorAll("[data-close]").forEach(el => el.addEventListener("click", close));
    prev.addEventListener("click", () => fill(current - 1));
    next.addEventListener("click", () => fill(current + 1));

    document.addEventListener("keydown", e => {
        if (modal.hidden) return;
        if (e.key === "Escape") close();
        if (e.key === "ArrowLeft") fill(current + (RTL ? 1 : -1));
        if (e.key === "ArrowRight") fill(current + (RTL ? -1 : 1));
        if (e.key === "Tab") {
            const f = [...modal.querySelectorAll("button:not([hidden]), a[href]")];
            const first = f[0], last = f[f.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    });

    /* Swipe between certificates on touch screens */
    let x0 = null;
    stage.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", e => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 50 && !stage.classList.contains("is-zoomed")) fill(current + ((dx < 0) !== RTL ? 1 : -1));
        x0 = null;
    });
})();

/* =====================================================
   REELS (home): silent loops while on screen, full reel with sound in a window
   ===================================================== */
(function () {
    const reels = document.querySelectorAll(".rl");
    if (!reels.length) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.connection || {}).saveData;

    /* nothing is downloaded until the visitor reaches the reels */
    if (!calm && "IntersectionObserver" in window) {
        const io = new IntersectionObserver(entries => entries.forEach(e => {
            const v = e.target;
            if (e.isIntersecting) {
                if (!v.src) v.src = v.dataset.src;
                v.play().catch(() => {});
            } else if (v.src) v.pause();
        }), { threshold: 0.35 });
        reels.forEach(r => io.observe(r.querySelector("video")));
    }

    const box = document.createElement("dialog");
    if (!box.showModal) return; /* old browsers: the link opens the video file */
    box.className = "rl-box";
    box.innerHTML = `<video controls playsinline></video><button type="button" class="cv-modal-close" aria-label="${tx("Close video")}"><i class="fas fa-xmark" aria-hidden="true"></i></button>`;
    document.body.append(box);
    const player = box.querySelector("video");
    reels.forEach(r => r.addEventListener("click", e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        box.setAttribute("aria-label", r.getAttribute("aria-label"));
        player.poster = r.querySelector("video").poster;
        player.src = r.href;
        box.showModal();
        player.play().catch(() => {});
    }));
    box.addEventListener("click", e => { if (e.target === box || e.target.closest("button")) box.close(); });
    box.addEventListener("close", () => { player.pause(); player.removeAttribute("src"); player.load(); });
})();
