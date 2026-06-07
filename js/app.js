/* ============================================================
   UT SCHOOL — app.js
   Lenis smooth scroll + GSAP + canvas frame scrubbing
   ============================================================ */

gsap.registerPlugin(ScrollTrigger);

/* ---------- Footer year (all pages) ---------- */
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- Lenis smooth scroll (all pages) ---------- */
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- Header tint on scroll ---------- */
const header = document.querySelector(".site-header");

/* ============================================================
   HOME PAGE — full scroll-driven experience
   ============================================================ */
const canvas = document.getElementById("canvas");

if (canvas) {
  const ctx = canvas.getContext("2d");
  const FRAME_COUNT = 240;
  const FRAME_SPEED = 2.0;        // product animation finishes ~55% scroll
  const IMAGE_SCALE = 0.86;       // padded-cover sweet spot
  const framePath = (i) =>
    `frames/frame_${String(i + 1).padStart(4, "0")}.webp`;

  const frames = new Array(FRAME_COUNT);
  let currentFrame = 0;
  let bgColor = "#1c1714";

  /* ----- Canvas sizing (devicePixelRatio aware) ----- */
  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    drawFrame(currentFrame);
  }

  /* ----- Sample bg colour from frame corners ----- */
  function sampleBgColor(img) {
    try {
      const s = document.createElement("canvas");
      s.width = 8; s.height = 8;
      const sctx = s.getContext("2d");
      sctx.drawImage(img, 0, 0, 8, 8);
      const d = sctx.getImageData(0, 0, 8, 8).data;
      let r = 0, g = 0, b = 0, n = 0;
      // average the four corner-ish pixels
      [0, 7, 56, 63].forEach((p) => {
        r += d[p * 4]; g += d[p * 4 + 1]; b += d[p * 4 + 2]; n++;
      });
      bgColor = `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`;
    } catch (e) { /* CORS-safe local serve only */ }
  }

  /* ----- Draw a frame in padded-cover mode ----- */
  function drawFrame(index) {
    const img = frames[index];
    const cw = canvas.width, ch = canvas.height;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, cw, ch);
    if (!img || !img.complete) return;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
    const dw = iw * scale, dh = ih * scale;
    const dx = (cw - dw) / 2, dy = (ch - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  /* ----- Two-phase preloader ----- */
  const loader = document.getElementById("loader");
  const bar = document.getElementById("loader-bar");
  const percent = document.getElementById("loader-percent");
  let loaded = 0;

  function bumpProgress() {
    loaded++;
    const pct = Math.round((loaded / FRAME_COUNT) * 100);
    if (bar) bar.style.width = pct + "%";
    if (percent) percent.textContent = pct + "%";
    if (loaded === FRAME_COUNT) finishLoad();
  }

  function loadFrame(i, onload) {
    const img = new Image();
    img.onload = () => {
      if (i === 0) sampleBgColor(img);
      if (i % 20 === 0) sampleBgColor(img);
      if (onload) onload();
    };
    img.onerror = () => { if (onload) onload(); };
    img.src = framePath(i);
    frames[i] = img;
  }

  function finishLoad() {
    sizeCanvas();
    drawFrame(0);
    if (loader) loader.classList.add("hidden");
    ScrollTrigger.refresh();
  }

  // Phase 1: first 10 frames fast, then draw + start background load
  let firstBatch = 0;
  const FIRST = 10;
  for (let i = 0; i < FIRST; i++) {
    loadFrame(i, () => {
      bumpProgress();
      firstBatch++;
      if (firstBatch === FIRST) {
        drawFrame(0);
        // Phase 2: remaining frames in background
        for (let j = FIRST; j < FRAME_COUNT; j++) loadFrame(j, bumpProgress);
      }
    });
  }

  window.addEventListener("resize", sizeCanvas);
  sizeCanvas();

  /* ----- Frame-to-scroll binding ----- */
  const scrollContainer = document.getElementById("scroll-container");
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
      const index = Math.min(Math.floor(accelerated * FRAME_COUNT), FRAME_COUNT - 1);
      if (index !== currentFrame) {
        currentFrame = index;
        requestAnimationFrame(() => drawFrame(currentFrame));
      }
    },
  });

  /* ----- Circle-wipe hero reveal ----- */
  const heroSection = document.getElementById("hero");
  const canvasWrap = document.getElementById("canvas-wrap");
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      heroSection.style.opacity = Math.max(0, 1 - p * 14);
      heroSection.style.pointerEvents = p > 0.05 ? "none" : "auto";
      const wipe = Math.min(1, Math.max(0, (p - 0.008) / 0.06));
      const radius = wipe * 80;
      canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
      // header switches to light text once canvas is visible
      if (header) header.classList.toggle("on-dark", p > 0.05);
    },
  });

  /* ----- Hero text intro ----- */
  gsap.from(".hero-heading span", {
    y: 80, opacity: 0, stagger: 0.06, duration: 1, ease: "power4.out", delay: 0.3,
  });
  gsap.from([".hero-standalone .section-label", ".hero-tagline", ".hero-meta", ".hero-cta", ".hero-services", ".scroll-indicator"], {
    y: 30, opacity: 0, stagger: 0.1, duration: 0.85, ease: "power3.out", delay: 0.55,
  });

  /* ----- Section animation system ----- */
  function setupSectionAnimation(section) {
    const type = section.dataset.animation;
    const persist = section.dataset.persist === "true";
    const enter = parseFloat(section.dataset.enter) / 100;
    const leave = parseFloat(section.dataset.leave) / 100;
    const children = section.querySelectorAll(
      ".section-label, .section-heading, .section-body, .section-list li, .section-note, .cta-row, .stat"
    );

    // place section vertically at midpoint of its range.
    // top is a % of the 900vh scroll container, so sections spread across the
    // whole scroll (NOT crammed at the top — that was hiding all the text).
    const mid = (enter + leave) / 2;
    section.style.top = mid * 100 + "%";

    const tl = gsap.timeline({ paused: true });
    switch (type) {
      case "fade-up":
        tl.from(children, { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out" });
        break;
      case "slide-left":
        tl.from(children, { x: -80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
        break;
      case "slide-right":
        tl.from(children, { x: 80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
        break;
      case "scale-up":
        tl.from(children, { scale: 0.85, opacity: 0, stagger: 0.12, duration: 1.0, ease: "power2.out" });
        break;
      case "rotate-in":
        tl.from(children, { y: 40, rotation: 3, opacity: 0, stagger: 0.1, duration: 0.9, ease: "power3.out" });
        break;
      case "stagger-up":
        tl.from(children, { y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: "power3.out" });
        break;
      case "clip-reveal":
        tl.from(children, { clipPath: "inset(100% 0 0 0)", opacity: 0, stagger: 0.15, duration: 1.2, ease: "power4.inOut" });
        break;
      default:
        tl.from(children, { y: 40, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out" });
    }

    let played = false;
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        const inRange = p >= enter - 0.05 && p <= leave + 0.05;
        if (inRange && !played) { tl.play(); played = true; }
        else if (!inRange && played && !persist) { tl.reverse(); played = false; }
        // fade the whole section in/out of its window
        let op = 1;
        const fade = 0.04;
        if (p < enter - fade) op = 0;
        else if (p < enter) op = (p - (enter - fade)) / fade;
        else if (p <= leave) op = 1;
        else if (!persist && p <= leave + fade) op = 1 - (p - leave) / fade;
        else if (!persist) op = 0;
        section.style.opacity = op;
      },
    });
  }
  document.querySelectorAll(".scroll-section").forEach(setupSectionAnimation);

  /* ----- Counter animations (fire when stats enter their scroll window) ----- */
  const statsSection = document.querySelector(".section-stats");
  if (statsSection) {
    const enter = parseFloat(statsSection.dataset.enter) / 100;
    let counted = false;
    ScrollTrigger.create({
      trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: true,
      onUpdate: (self) => {
        if (self.progress >= enter && !counted) {
          counted = true;
          document.querySelectorAll(".stat-number").forEach((el) => {
            const target = parseFloat(el.dataset.value);
            const decimals = parseInt(el.dataset.decimals || "0", 10);
            gsap.fromTo(el, { innerText: 0 }, {
              innerText: target, duration: 1.8, ease: "power1.out",
              snap: { innerText: decimals === 0 ? 1 : 0.01 },
              onUpdate: function () {
                const v = parseFloat(el.innerText.replace(/,/g, ""));
                el.innerText = decimals === 0
                  ? Math.round(v).toLocaleString("en-IN")
                  : v.toFixed(decimals);
              },
            });
          });
        } else if (self.progress < enter - 0.02) {
          counted = false;
        }
      },
    });
  }

  /* ----- Marquee ----- */
  document.querySelectorAll(".marquee-wrap").forEach((el) => {
    const speed = parseFloat(el.dataset.scrollSpeed) || -25;
    gsap.to(el.querySelector(".marquee-text"), {
      xPercent: speed, ease: "none",
      scrollTrigger: { trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: true },
    });
    ScrollTrigger.create({
      trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        el.style.opacity = (p > 0.1 && p < 0.92) ? 1 : 0;
      },
    });
  });

  /* ----- Dark overlay (during stats) ----- */
  (function initDarkOverlay() {
    const overlay = document.getElementById("dark-overlay");
    if (!overlay) return;
    const stats = document.querySelector(".section-stats");
    const enter = parseFloat(stats.dataset.enter) / 100;
    const leave = parseFloat(stats.dataset.leave) / 100;
    const fade = 0.04;
    ScrollTrigger.create({
      trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        let o = 0;
        if (p >= enter - fade && p < enter) o = ((p - (enter - fade)) / fade) * 0.9;
        else if (p >= enter && p <= leave) o = 0.9;
        else if (p > leave && p <= leave + fade) o = 0.9 * (1 - (p - leave) / fade);
        overlay.style.opacity = o;
      },
    });
  })();

} else {
  /* ============================================================
     INNER PAGES — header tint + scroll reveals
     ============================================================ */
  function updateHeader() {
    if (header) header.classList.toggle("on-dark", window.scrollY < 40 ? false : false);
  }
  updateHeader();

  // staggered reveal for any .reveal element
  gsap.utils.toArray(".reveal").forEach((el) => {
    gsap.to(el, {
      opacity: 1, y: 0, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play none none none" },
    });
  });

  // grouped stagger for grids
  gsap.utils.toArray("[data-stagger]").forEach((group) => {
    const items = group.children;
    gsap.from(items, {
      opacity: 0, y: 40, duration: 0.8, stagger: 0.1, ease: "power3.out",
      scrollTrigger: { trigger: group, start: "top 82%", toggleActions: "play none none none" },
    });
  });

  // inner-page counters
  document.querySelectorAll(".stat-number").forEach((el) => {
    const target = parseFloat(el.dataset.value);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    gsap.fromTo(el, { innerText: 0 }, {
      innerText: target, duration: 2, ease: "power1.out",
      snap: { innerText: decimals === 0 ? 1 : 0.01 },
      scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play none none none" },
      onUpdate: function () {
        const v = parseFloat(String(el.innerText).replace(/,/g, ""));
        el.innerText = decimals === 0 ? Math.round(v).toLocaleString("en-IN") : v.toFixed(decimals);
      },
    });
  });

  // simple looping strip marquee
  document.querySelectorAll(".strip-text").forEach((el) => {
    gsap.to(el, { xPercent: -50, repeat: -1, duration: 18, ease: "none" });
  });
}

/* ---------- WhatsApp-compose contact form (any page) ---------- */
const waForm = document.getElementById("wa-form");
if (waForm) {
  const WA_NUMBER = "919800000000"; // TODO: replace with real UT School Amritsar WhatsApp number
  waForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(waForm);
    const name = (fd.get("name") || "").toString().trim();
    const interest = (fd.get("interest") || "").toString().trim();
    const phone = (fd.get("phone") || "").toString().trim();
    const message = (fd.get("message") || "").toString().trim();
    const text =
      `Hi UT School Amritsar! 👋%0A%0A` +
      `*Name:* ${encodeURIComponent(name)}%0A` +
      `*Interested in:* ${encodeURIComponent(interest)}%0A` +
      `*Phone:* ${encodeURIComponent(phone)}%0A` +
      `*Message:* ${encodeURIComponent(message)}`;
    window.open(`https://wa.me/${WA_NUMBER}?text=${text}`, "_blank");
  });
}
