(() => {
  const L = document.getElementById("loader");
  if (!L) return;
  const wm = L.querySelector("#wm");
  const dot = L.querySelector("#dot");
  const cv = L.querySelector("#fx");
  const ctx = cv.getContext("2d");
  const TEXT = "Subham Design", FS = 2.1, SPEED = 2.5;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms / SPEED));
  const E = {
    out: (t) => 1 - (1 - t) ** 3,
    io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    in: (t) => t * t,
    back: (t) => 1 + 2.9 * (t - 1) ** 3 + 1.9 * (t - 1) ** 2,
  };
  const anim = (ms, fn) =>
    new Promise((r) => {
      const s = performance.now();
      const f = (n) => {
        const t = Math.min(1, ((n - s) * SPEED) / ms);
        fn(t);
        t < 1 ? requestAnimationFrame(f) : r();
      };
      requestAnimationFrame(f);
    });
  const frame = () => new Promise(requestAnimationFrame);
  let running = false;

  async function run() {
    if (running) return;
    running = true;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      L.classList.add("out");
      running = false;
      return;
    }
    L.classList.remove("out");
    wm.innerHTML = "";
    dot.className = "";
    dot.style.opacity = 0;
    dot.style.removeProperty("--lx");
    const W = innerWidth,
      H = innerHeight,
      dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    await Promise.race([
      document.fonts.load("800 48px Inter"),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
    await wait(500);

    const fs = parseFloat(getComputedStyle(wm).fontSize),
      ff = getComputedStyle(wm).fontFamily,
      D = dot.offsetWidth;
    const pose = (x, y, sx = 1, sy = sx) => {
      dot.style.transform = `translate(${x - D / 2}px,${y - D / 2}px) scale(${sx},${sy})`;
    };

    // build the wordmark (the i is dotless; the dot is its own element)
    const cs = [...TEXT].map((ch) => {
      const s = document.createElement("span");
      s.className = "c" + (ch === " " ? " sp" : "");
      s.textContent = ch === " " ? "" : ch === "i" ? "\u0131" : ch;
      wm.appendChild(s);
      return s;
    });
    const pd = document.createElement("span");
    pd.style.cssText = `flex:none;width:0;transition:width ${1 / SPEED}s cubic-bezier(.65,0,.35,1)`;
    wm.appendChild(pd);
    const bm = document.createElement("span");
    bm.style.cssText = "flex:none;width:0;height:0";
    wm.appendChild(bm);
    const baseY = bm.getBoundingClientRect().bottom;
    const ir = cs[10].getBoundingClientRect(),
      cx = ir.left + ir.width / 2,
      cy = baseY - 0.72 * fs;

    // 1. typing
    await wait(350);
    for (let i = 0; i < cs.length; i++) {
      await wait(55 + Math.random() * 60);
      cs[i].classList.add("on");
      if (i === 10) {
        dot.style.opacity = 1;
        anim(480, (t) => {
          const e = E.back(t);
          pose(cx, cy - (1 - E.out(t)) * fs * 0.5, e, e);
        });
      }
    }
    await wait(350);

    // 2. the dot wakes up as a face and blinks
    const faceY = cy - 0.12 * fs;
    dot.classList.add("face");
    await anim(550, (t) => {
      const e = E.back(t),
        s = 1 + (FS - 1) * e;
      pose(cx, cy - 0.12 * fs * e, s, s);
    });
    const blink = async () => {
      dot.classList.add("blink");
      await wait(110);
      dot.classList.remove("blink");
      await wait(160);
    };
    await wait(350);
    await blink();
    await wait(220);
    await blink();
    await blink();
    dot.style.setProperty("--lx", ".12em");
    await wait(550);
    dot.style.setProperty("--lx", "-.12em");
    await wait(450);
    dot.style.setProperty("--lx", "0em");
    await wait(250);

    // 3. squash, then jump
    await anim(240, (t) => {
      const e = E.out(t);
      pose(
        cx,
        faceY + ((FS * D) / 2) * 0.28 * e,
        FS * (1 + 0.2 * e),
        FS * (1 - 0.28 * e)
      );
    });
    const hx = cx + fs * 0.3,
      hy = Math.max(baseY - 1.4 * fs, (FS * D) / 2 + 24);
    await anim(650, (t) => {
      const e = E.out(t),
        k = 1 - t;
      pose(
        cx + (hx - cx) * e,
        faceY + (hy - faceY) * e,
        FS * (1 - 0.12 * k),
        FS * (1 + 0.25 * k)
      );
    });

    // dot hovers while the snap happens
    const cur = { x: hx, y: hy };
    let hov = true;
    const hoverP = (async () => {
      const s = performance.now();
      while (hov) {
        cur.y = hy + Math.sin((performance.now() - s) / 280) * 6;
        pose(hx, cur.y, FS);
        await frame();
      }
    })();
    dot.style.setProperty("--lx", ".12em");

    // 4. Thanos snap: every letter except S and D turns to dust
    const targets = cs.filter((_, i) => i !== 0 && i !== 7);
    const rects = targets.map((c) => c.getBoundingClientRect());
    const off = document.createElement("canvas"),
      o = off.getContext("2d", { willReadFrequently: true });
    const P = [];
    targets.forEach((c, i) => {
      if (!c.textContent) return;
      const r = rects[i],
        w = Math.ceil(r.width) + 10,
        h = Math.ceil(fs * 1.2),
        by = h * 0.82;
      off.width = w;
      off.height = h;
      o.clearRect(0, 0, w, h);
      o.font = `800 ${fs}px ${ff}`;
      o.fillStyle = "#fff";
      o.fillText(c.textContent, 5, by);
      const d = o.getImageData(0, 0, w, h).data;
      for (let y = 0; y < h; y += 2)
        for (let x = 0; x < w; x += 2)
          if (d[(y * w + x) * 4 + 3] > 110)
            P.push({
              x: r.left - 5 + x,
              y: baseY - by + y,
              d: i * 85 + Math.random() * 180 + (x / w) * 60,
              vx: 0.5 + Math.random() * 1.6,
              vy: -(0.2 + Math.random() * 1.3),
              s: 2 + Math.random() * 1.2,
              ph: Math.random() * 6.28,
              life: 1100 + Math.random() * 1300,
            });
      setTimeout(() => {
        c.style.transition = `opacity ${0.45 / SPEED}s`;
        c.style.opacity = 0;
      }, (i * 85 + 60) / SPEED);
    });
    const dust = new Promise((res) => {
      const t0 = performance.now();
      const f = (n) => {
        const t = (n - t0) * SPEED;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "#fff";
        let alive = 0;
        for (const p of P) {
          const a = t - p.d;
          if (a < 0) {
            alive++;
            continue;
          }
          const k = a / p.life;
          if (k >= 1) continue;
          alive++;
          const m = a * 0.05 + k * k * 140;
          ctx.globalAlpha = 1 - k ** 1.5;
          const s = p.s * (1 - k * 0.4);
          ctx.fillRect(
            p.x + p.vx * m,
            p.y + p.vy * m + Math.sin(p.ph + a * 0.004) * 6 * k,
            s,
            s
          );
        }
        ctx.globalAlpha = 1;
        if (alive) requestAnimationFrame(f);
        else {
          ctx.clearRect(0, 0, W, H);
          res();
        }
      };
      requestAnimationFrame(f);
    });

    // layout: the dusted letters collapse so S and D meet, and room opens for the dot
    const lay = (async () => {
      await wait(1550);
      targets.forEach((c) => {
        c.style.width = c.offsetWidth + "px";
      });
      void wm.offsetWidth;
      targets.forEach((c) => {
        c.style.transition = `width ${1 / SPEED}s cubic-bezier(.65,0,.35,1)`;
        c.style.width = "0px";
      });
      pd.style.width = D * 1.25 + "px";
      await wait(1100);
    })();
    await lay;
    hov = false;
    await hoverP;

    // 5. the dot lands after the D and becomes the period
    const getTx = () => pd.getBoundingClientRect().left + D * 0.55,
      ty = baseY - D / 2,
      sx0 = cur.x,
      sy0 = cur.y;
    await anim(780, (t) => {
      const tx = getTx(),
        e = E.io(t);
      if (t > 0.55) dot.classList.remove("face");
      pose(
        sx0 + (tx - sx0) * e,
        sy0 + (ty - sy0) * E.in(t) - Math.sin(Math.PI * t) * fs * 0.28,
        FS + (1 - FS) * e
      );
    });
    await anim(300, (t) => {
      const tx = getTx(),
        q = Math.sin(Math.PI * t) * 0.3;
      pose(tx, ty + (D / 2) * q, 1 + q * 0.6, 1 - q);
    });
    await dust;
    await wait(800);

    // 6. lift the loader
    L.classList.add("out");
    await wait(1100);
    running = false;
  }

  run();
})();

document.addEventListener("DOMContentLoaded", () => {
  // Typewriter rotating headline animation (adapted from eewcoaching.vercel.app)
  const typewriterElement = document.querySelector(".typewriter-text");
  if (typewriterElement) {
    const words = [
      "Can Actually Read.",
      "Trust & Parse.",
      "Load Fast on Mobile.",
      "Convert Visitors.",
    ];
    let wordIndex = 0;
    let charIndex = words[0].length;
    let isDeleting = true;

    const typeSpeed = 70;
    const deleteSpeed = 40;
    const pauseEnd = 1700;
    const pauseStart = 280;

    function typeEffect() {
      const currentWord = words[wordIndex];

      if (isDeleting) {
        charIndex--;
        typewriterElement.textContent = currentWord.substring(0, charIndex);
      } else {
        charIndex++;
        typewriterElement.textContent = currentWord.substring(0, charIndex);
      }

      let delay = isDeleting ? deleteSpeed : typeSpeed;

      if (!isDeleting && charIndex === currentWord.length) {
        delay = pauseEnd;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        wordIndex = (wordIndex + 1) % words.length;
        delay = pauseStart;
      }

      setTimeout(typeEffect, delay);
    }

    // Start smoothly after displaying the initial full phrase briefly
    setTimeout(typeEffect, pauseEnd);
  }

  // Mobile navigation toggle
  const navToggle = document.querySelector("[data-nav-toggle]");
  const mobileMenu = document.querySelector("[data-mobile-menu]");
  if (navToggle && mobileMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!isOpen));
      navToggle.classList.toggle("is-open", !isOpen);
      mobileMenu.hidden = isOpen;
    });

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.classList.remove("is-open");
        mobileMenu.hidden = true;
      });
    });
  }

  // Smooth anchor scrolling for sections
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = link.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  // Section 2 interactive 4-card Calendly-style spotlight deck
  const spotlightDecks = document.querySelectorAll("[data-spotlight-deck]");
  if (spotlightDecks.length > 0) {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");

    spotlightDecks.forEach((spotlightDeck) => {
      const cards = Array.from(spotlightDeck.querySelectorAll("[data-spotlight-card]"));
      let lastDesktopCard = cards.find((c) => c.classList.contains("is-active")) || cards[0];

      function activateCard(targetCard) {
        lastDesktopCard = targetCard;
        cards.forEach((card) => {
          const isCurrent = card === targetCard;
          card.classList.toggle("is-active", isCurrent);
          card.setAttribute("aria-expanded", String(isCurrent));
        });
      }

      function setMobileCardOpen(card, open) {
        card.classList.toggle("is-active", open);
        card.setAttribute("aria-expanded", String(open));
      }

      function handleCardActivate(card) {
        if (desktopQuery.matches) {
          activateCard(card);
        } else {
          setMobileCardOpen(card, !card.classList.contains("is-active"));
        }
      }

      cards.forEach((card) => {
        card.addEventListener("mouseenter", () => {
          if (desktopQuery.matches) {
            activateCard(card);
          }
        });

        card.addEventListener("focus", () => {
          if (desktopQuery.matches) {
            activateCard(card);
          } else {
            setMobileCardOpen(card, true);
          }
        });

        card.addEventListener("click", () => handleCardActivate(card));
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleCardActivate(card);
          }
        });
      });

      // On mobile (< 1024px), auto-open each box smoothly as the user scrolls down
      let mobileObserver = null;
      function setupMobileScrollObserver() {
        if (mobileObserver) {
          mobileObserver.disconnect();
          mobileObserver = null;
        }
        if (desktopQuery.matches) {
          activateCard(lastDesktopCard);
          return;
        }
        if (!("IntersectionObserver" in window)) {
          cards.forEach((card) => setMobileCardOpen(card, true));
          return;
        }

        mobileObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!desktopQuery.matches && entry.isIntersecting) {
                setMobileCardOpen(entry.target, true);
                mobileObserver.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.22, rootMargin: "0px 0px -12% 0px" }
        );

        cards.forEach((card) => {
          if (!card.classList.contains("is-active")) {
            mobileObserver.observe(card);
          }
        });
      }

      setupMobileScrollObserver();
      if (desktopQuery.addEventListener) {
        desktopQuery.addEventListener("change", setupMobileScrollObserver);
      } else if (desktopQuery.addListener) {
        desktopQuery.addListener(setupMobileScrollObserver);
      }
    });
  }

  // Section 2B: Meet Subham — Click-to-Play Inline YouTube / Loom Embed
  const ytStage = document.querySelector("[data-yt-player]");
  if (ytStage) {
    const thumbSrc = (ytStage.getAttribute("data-thumb-src") || "").trim();
    const videoSrc = (ytStage.getAttribute("data-video-src") || "").trim();
    const rawYoutube = (ytStage.getAttribute("data-youtube-id") || "").trim();
    const playTrigger = ytStage.querySelector("[data-yt-play]");
    const initialMarkup = ytStage.innerHTML;

    function extractYoutubeId(input) {
      if (!input) return "";
      const match = input.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
      return match ? match[1] : input;
    }

    function hydrateThumb(imgUrl) {
      if (!imgUrl || !playTrigger) return;
      const existingCover = playTrigger.querySelector("[data-yt-cover]");
      if (existingCover) existingCover.hidden = true;
      if (!playTrigger.querySelector(".meet-thumb-img")) {
        const img = document.createElement("img");
        img.src = imgUrl;
        img.alt = "Subham Kumar — 2:40 live website walkthrough showing sub-second load, calendar booking, and Google Sheets sync";
        img.className = "meet-thumb-img";
        img.loading = "lazy";
        const scrim = document.createElement("div");
        scrim.className = "meet-thumb-scrim";
        scrim.setAttribute("aria-hidden", "true");
        const overlayBtn = document.createElement("span");
        overlayBtn.className = "meet-play-btn meet-play-btn--overlay";
        overlayBtn.setAttribute("aria-hidden", "true");
        overlayBtn.innerHTML =
          '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.5 6.2v11.6c0 .8.9 1.3 1.6.9l9.4-5.8c.7-.4.7-1.4 0-1.8l-9.4-5.8c-.7-.4-1.6.1-1.6.9z" /></svg>';
        playTrigger.prepend(scrim);
        playTrigger.prepend(img);
        playTrigger.appendChild(overlayBtn);
      }
    }

    hydrateThumb(thumbSrc);

    ytStage.addEventListener("click", (e) => {
      const resetBtn = e.target.closest("[data-yt-reset]");
      const meetCard = ytStage.closest(".meet-card");
      if (resetBtn) {
        if (meetCard) meetCard.classList.remove("is-playing");
        ytStage.innerHTML = initialMarkup;
        hydrateThumb(thumbSrc);
        return;
      }

      const btn = e.target.closest("[data-yt-play]");
      if (!btn) return;

      if (videoSrc) {
        if (meetCard) meetCard.classList.add("is-playing");
        const video = document.createElement("video");
        video.src = videoSrc;
        video.controls = true;
        video.autoplay = true;
        video.playsInline = true;
        video.preload = "auto";
        ytStage.innerHTML = "";
        ytStage.appendChild(video);
        video.play().catch(() => {});
        return;
      }

      const videoId = extractYoutubeId(rawYoutube);
      if (videoId) {
        if (meetCard) meetCard.classList.add("is-playing");
        const iframe = document.createElement("iframe");
        iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&cc_load_policy=0`;
        iframe.title = "Meet Subham Kumar — 2:40 Intro Video";
        iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
        iframe.allowFullscreen = true;
        ytStage.innerHTML = "";
        ytStage.appendChild(iframe);
      } else {
        ytStage.innerHTML = `
          <div class="meet-pending">
            <strong>2:40 Loom YouTube Video Ready to Link</strong>
            <p>Add your YouTube video URL/ID to <code>data-youtube-id</code> and portrait image to <code>data-thumb-src</code> — visitors will watch your Loom inline with zero slowdown.</p>
            <button type="button" class="meet-pending__reset" data-yt-reset>Back to Preview</button>
          </div>
        `;
      }
    });
  }

  // Section 3: Stacked Work Deck Up/Down Slide Showcase
  const showcaseRoot = document.querySelector("[data-work-showcase]");
  if (showcaseRoot) {
    const WORK_PILL_ICONS = {
      booking: {
        tone: "work-pill__icon--orange",
        svg: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12" rx="2.5" /><path d="M3 8h14" /></svg>',
      },
      email: {
        tone: "work-pill__icon--blue",
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2.5" /><path d="m21.5 7-9.5 6-9.5-6" /></svg>',
      },
      meet: {
        tone: "work-pill__icon--brand",
        svg: '<svg viewBox="0 0 24 24" fill="none"><path d="M15 8.5V6a1.5 1.5 0 00-1.5-1.5h-8A1.5 1.5 0 004 6v12a1.5 1.5 0 001.5 1.5h8A1.5 1.5 0 0015 18v-2.5l4.2 3.4a.5.5 0 00.8-.4V5.5a.5.5 0 00-.8-.4L15 8.5z" fill="#00AC47"/><path d="M15 12v3.5l4.2 3.4a.5.5 0 00.8-.4V12h-5z" fill="#00832D"/><path d="M4 18a1.5 1.5 0 001.5 1.5H10V15H4v3z" fill="#0066DA"/><path d="M4 6v3h6V4.5H5.5A1.5 1.5 0 004 6z" fill="#EA4335"/><path d="M4 9h6v6H4V9z" fill="#FFBA00"/></svg>',
      },
      sheets: {
        tone: "work-pill__icon--sheets",
        svg: '<svg viewBox="0 0 24 24" fill="none"><path d="M6 2.5h8.5L19 7v14.5a1.5 1.5 0 01-1.5 1.5H6a1.5 1.5 0 01-1.5-1.5v-17A1.5 1.5 0 016 2.5z" fill="#0F9D58"/><path d="M14.5 2.5V7H19l-4.5-4.5z" fill="#0B8043"/><rect x="7.5" y="10.5" width="9" height="7" rx="0.6" stroke="#FFFFFF" stroke-width="1.3"/><path d="M7.5 14h9M12 10.5v7" stroke="#FFFFFF" stroke-width="1.3"/></svg>',
      },
      mobile: {
        tone: "work-pill__icon--purple",
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M11 18h2" /></svg>',
      },
      serviceSite: {
        tone: "work-pill__icon--orange",
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M11 18h2" /></svg>',
      },
      maps: {
        tone: "work-pill__icon--brand",
        svg: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2.5a6.5 6.5 0 00-6.5 6.5c0 4.6 6.5 12.5 6.5 12.5S18.5 13.6 18.5 9A6.5 6.5 0 0012 2.5z" fill="#EA4335"/><path d="M12 2.5a6.5 6.5 0 016.5 6.5c0 1.4-.6 3-1.4 4.5L12 9V2.5z" fill="#4285F4"/><path d="M12 9l-5.1 4.5C7.9 15.6 12 21.5 12 21.5V9z" fill="#34A853"/><path d="M12 9l5.1 4.5A16 16 0 0112 21.5V9z" fill="#FBBC04"/><circle cx="12" cy="9" r="2.4" fill="#FFFFFF"/></svg>',
      },
      whatsapp: {
        tone: "work-pill__icon--whatsapp",
        svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.51 2 2 6.46 2 11.96c0 1.95.56 3.76 1.53 5.3L2 22l4.88-1.48a10.02 10.02 0 0 0 5.16 1.41C17.57 21.93 22 17.46 22 11.96 22 6.46 17.57 2 12.04 2zm5.58 14.07c-.24.66-1.36 1.26-1.88 1.33-.48.07-1.08.1-1.75-.11-.4-.13-.92-.3-1.58-.59-2.77-1.19-4.58-3.98-4.72-4.16-.14-.18-1.13-1.5-1.13-2.86 0-1.36.71-2.03.96-2.3.25-.27.55-.34.73-.34.18 0 .37 0 .53.01.17.01.4-.07.63.48.24.57.82 1.99.89 2.13.07.15.12.32.02.51-.09.18-.14.3-.28.46-.14.17-.3.37-.43.5-.14.14-.29.29-.12.57.16.28.73 1.2 1.57 1.95 1.08.96 1.99 1.26 2.27 1.4.28.14.44.12.6-.07.17-.18.7-.81.89-1.09.18-.28.37-.23.62-.14.25.09 1.61.76 1.88.9.28.14.46.21.53.32.07.11.07.66-.17 1.32z" /></svg>',
      },
    };

    const WORK_PROJECTS = [
      {
        title: "Axim Technologies",
        desc: "Enterprise B2B staffing & consulting website built with 24/7 appointment booking and automatic email reminders.",
        url: "https://aximdigitech.com/",
        pills: [
          { label: "24/7 Online Booking", icon: "booking" },
          { label: "Auto Email Reminders", icon: "email" },
          { label: "Google Meet / Zoom Links", icon: "meet" },
        ],
        grad: "radial-gradient(ellipse 95% 95% at 8% 96%, #FDBA74 0%, rgba(253, 186, 116, 0) 64%), radial-gradient(ellipse 92% 92% at 94% 94%, #D9F99D 0%, rgba(217, 249, 157, 0) 64%), linear-gradient(180deg, #FFFFFF 0%, #FFFBEB 100%)",
      },
      {
        title: "Snuggly Tales",
        desc: "Booking form website where every appointment request links straight to Google Sheets in real time.",
        url: "https://petcare.subhamdesign.online/",
        pills: [
          { label: "Smart Booking Form", icon: "booking" },
          { label: "Live Google Sheets Sync", icon: "sheets" },
          { label: "Mobile-Friendly Design", icon: "mobile" },
        ],
        grad: "radial-gradient(ellipse 95% 95% at 8% 96%, #F9A8D4 0%, rgba(249, 168, 212, 0) 64%), radial-gradient(ellipse 92% 92% at 94% 94%, #C4B5FD 0%, rgba(196, 181, 253, 0) 64%), linear-gradient(180deg, #FFFFFF 0%, #FDF2F8 100%)",
      },
      {
        title: "Proactive Power",
        desc: "Mobile-first service site featuring clean local search structure, 1-click Google Maps navigation, and direct WhatsApp integration.",
        url: "https://proactiveindia.co/",
        pills: [
          { label: "Mobile-First Service Site", icon: "serviceSite" },
          { label: "1-Click Google Maps", icon: "maps" },
          { label: "WhatsApp Integration", icon: "whatsapp" },
        ],
        grad: "radial-gradient(ellipse 95% 95% at 8% 96%, #7DD3FC 0%, rgba(125, 211, 252, 0) 64%), radial-gradient(ellipse 92% 92% at 94% 94%, #99F6E4 0%, rgba(153, 246, 228, 0) 64%), linear-gradient(180deg, #FFFFFF 0%, #F0FDFA 100%)",
      },
    ];

    const slides = Array.from(showcaseRoot.querySelectorAll("[data-work-slide]"));
    const echoTop = showcaseRoot.querySelector('[data-work-echo="top"]');
    const echoBottom = showcaseRoot.querySelector('[data-work-echo="bottom"]');
    const dots = Array.from(showcaseRoot.querySelectorAll("[data-work-dot]"));
    const prevBtn = showcaseRoot.querySelector("[data-work-prev]");
    const nextBtn = showcaseRoot.querySelector("[data-work-next]");
    const metaEl = showcaseRoot.querySelector("[data-work-meta]");
    const pillsWrap = showcaseRoot.querySelector("[data-work-pills]");
    const titleEl = showcaseRoot.querySelector("[data-work-title]");
    const descEl = showcaseRoot.querySelector("[data-work-desc]");
    const linkEl = showcaseRoot.querySelector("[data-work-link]");
    const indexEl = showcaseRoot.querySelector("[data-work-index]");
    const arcEl = showcaseRoot.querySelector("[data-work-arc]");
    const pillSpans = Array.from(showcaseRoot.querySelectorAll("[data-work-pill]"));
    const pillIcons = Array.from(showcaseRoot.querySelectorAll("[data-work-icon]"));

    const CIRCUMFERENCE = 182.2;
    let currentWork = 0;

    function renderWork(index) {
      const total = slides.length;
      currentWork = ((index % total) + total) % total;
      const prevIdx = (currentWork - 1 + total) % total;
      const nextIdx = (currentWork + 1) % total;

      slides.forEach((slide, i) => {
        slide.classList.remove("is-active", "is-prev", "is-next");
        if (i === currentWork) slide.classList.add("is-active");
        else if (i === prevIdx) slide.classList.add("is-prev");
        else if (i === nextIdx) slide.classList.add("is-next");
      });

      if (echoTop && WORK_PROJECTS[nextIdx]) {
        echoTop.style.setProperty("--echo-grad", WORK_PROJECTS[nextIdx].grad);
      }
      if (echoBottom && WORK_PROJECTS[prevIdx]) {
        echoBottom.style.setProperty("--echo-grad", WORK_PROJECTS[prevIdx].grad);
      }

      dots.forEach((dot, i) => {
        dot.classList.toggle("is-active", i === currentWork);
        dot.setAttribute("aria-selected", String(i === currentWork));
      });

      const item = WORK_PROJECTS[currentWork];
      if (!item) return;

      if (metaEl) metaEl.classList.add("is-switching");
      if (pillsWrap) pillsWrap.classList.add("is-switching");

      window.setTimeout(() => {
        if (titleEl) titleEl.textContent = item.title;
        if (descEl) descEl.textContent = item.desc;
        if (linkEl) linkEl.href = item.url;
        if (indexEl) indexEl.textContent = String(currentWork + 1);
        if (arcEl) {
          const offset = CIRCUMFERENCE * (1 - (currentWork + 1) / total);
          arcEl.style.strokeDashoffset = offset.toFixed(1);
        }
        pillSpans.forEach((span, idx) => {
          const pillData = item.pills[idx];
          if (!pillData) return;
          span.textContent = pillData.label;
          const iconEl = pillIcons[idx];
          const iconSpec = WORK_PILL_ICONS[pillData.icon];
          if (iconEl && iconSpec) {
            iconEl.className = `work-pill__icon ${iconSpec.tone}`;
            iconEl.innerHTML = iconSpec.svg;
          }
        });
        if (metaEl) metaEl.classList.remove("is-switching");
        if (pillsWrap) pillsWrap.classList.remove("is-switching");
      }, 110);
    }

    if (prevBtn) prevBtn.addEventListener("click", () => renderWork(currentWork - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => renderWork(currentWork + 1));
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const idx = Number(dot.getAttribute("data-work-dot") || 0);
        renderWork(idx);
      });
    });

    slides.forEach((slide, i) => {
      slide.addEventListener("click", () => {
        if (i !== currentWork) renderWork(i);
      });
    });

    renderWork(0);
  }

  // Section 4: Animated FAQ Accordion
  const faqRoot = document.querySelector("[data-faq-accordion]");
  if (faqRoot) {
    const items = Array.from(faqRoot.querySelectorAll(".faq-item"));
    items.forEach((item) => {
      const trigger = item.querySelector(".faq-item__trigger");
      const panel = item.querySelector(".faq-item__panel");
      if (!trigger || !panel) return;

      trigger.addEventListener("click", () => {
        const willOpen = !item.classList.contains("is-open");
        items.forEach((other) => {
          const otherTrigger = other.querySelector(".faq-item__trigger");
          const otherPanel = other.querySelector(".faq-item__panel");
          other.classList.remove("is-open");
          if (otherTrigger) otherTrigger.setAttribute("aria-expanded", "false");
          if (otherPanel) otherPanel.setAttribute("aria-hidden", "true");
        });

        if (willOpen) {
          item.classList.add("is-open");
          trigger.setAttribute("aria-expanded", "true");
          panel.setAttribute("aria-hidden", "false");
        }
      });
    });
  }

  // Helper: start simulator only when scrolled into view, pause/reset when offscreen
  function observeSimulator(el, startFn, stopFn) {
    if (!("IntersectionObserver" in window)) {
      startFn();
      return;
    }
    let active = false;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !active) {
            active = true;
            startFn();
          } else if (!entry.isIntersecting && active) {
            active = false;
            stopFn();
          }
        });
      },
      { threshold: 0.35 }
    );
    io.observe(el);
  }

  // Section 2: Lightweight ChatGPT "Sorry, I can't access..." Typed Reply Loop
  const chatSim = document.querySelector("[data-chatgpt-sim]");
  if (chatSim) {
    const inputEl = chatSim.querySelector("[data-sim-input]");
    const replyEl = chatSim.querySelector("[data-sim-reply]");
    const promptText = "Tell me about apexdentalcare.com. Can I contact them?";
    const replyText =
      "I’m sorry, I couldn’t access or read any details on apexdentalcare.com";
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      if (replyEl) replyEl.textContent = replyText;
      chatSim.classList.add("is-thread", "is-error", "is-reply-done");
    } else {
      let timerId = null;

      function resetChatSim() {
        clearTimeout(timerId);
        chatSim.classList.remove("is-thread", "is-thinking", "is-error", "is-reply-done", "is-sending", "is-typing");
        if (replyEl) replyEl.textContent = "";
        if (inputEl) {
          inputEl.textContent = "Ask ChatGPT";
          inputEl.classList.add("chatgpt-sim__placeholder");
        }
      }

      function runSimCycle() {
        resetChatSim();
        chatSim.classList.add("is-typing");
        if (inputEl) {
          inputEl.textContent = "";
          inputEl.classList.remove("chatgpt-sim__placeholder");
        }

        let i = 0;
        function typeNext() {
          if (i < promptText.length) {
            i++;
            if (inputEl) inputEl.textContent = promptText.slice(0, i);
            timerId = setTimeout(typeNext, 32);
          } else {
            chatSim.classList.remove("is-typing");
            chatSim.classList.add("is-sending");
            timerId = setTimeout(() => {
              chatSim.classList.remove("is-sending");
              if (inputEl) {
                inputEl.textContent = "Ask ChatGPT";
                inputEl.classList.add("chatgpt-sim__placeholder");
              }
              chatSim.classList.add("is-thread", "is-thinking");

              timerId = setTimeout(() => {
                chatSim.classList.remove("is-thinking");
                chatSim.classList.add("is-error");

                let r = 0;
                function typeReply() {
                  if (r < replyText.length) {
                    r += 2;
                    if (replyEl) replyEl.textContent = replyText.slice(0, r);
                    timerId = setTimeout(typeReply, 26);
                  } else {
                    if (replyEl) replyEl.textContent = replyText;
                    chatSim.classList.add("is-reply-done");
                    timerId = setTimeout(runSimCycle, 3200);
                  }
                }
                typeReply();
              }, 1000);
            }, 340);
          }
        }

        timerId = setTimeout(typeNext, 450);
      }

      observeSimulator(chatSim, runSimCycle, resetChatSim);
      window.addEventListener("beforeunload", resetChatSim);
    }
  }

  // Section 2 Part 2: Google Search -> 5s Buffering Loop
  const googleSim = document.querySelector("[data-google-sim]");
  if (googleSim) {
    const gInput = googleSim.querySelector("[data-gsim-input]");
    const gTimer = googleSim.querySelector("[data-gsim-timer]");
    const domainText = "apexdentalcare.com";
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      googleSim.classList.add("is-loading");
      if (gTimer) gTimer.textContent = "5.4s";
    } else {
      let gTimerId = null;
      let gIntervalId = null;

      function resetGoogleSim() {
        clearTimeout(gTimerId);
        clearInterval(gIntervalId);
        googleSim.classList.remove("is-loading", "is-typing");
        if (gInput) {
          gInput.textContent = "Ask Google";
          gInput.classList.add("google-sim__placeholder");
        }
      }

      function runGoogleCycle() {
        resetGoogleSim();
        googleSim.classList.add("is-typing");
        if (gInput) {
          gInput.textContent = "";
          gInput.classList.remove("google-sim__placeholder");
        }

        let i = 0;
        function typeDomain() {
          if (i < domainText.length) {
            i++;
            if (gInput) gInput.textContent = domainText.slice(0, i);
            gTimerId = setTimeout(typeDomain, 55);
          } else {
            googleSim.classList.remove("is-typing");
            gTimerId = setTimeout(() => {
              googleSim.classList.add("is-loading");
              const start = Date.now();
              if (gTimer) gTimer.textContent = "0.0s";
              gIntervalId = setInterval(() => {
                const sec = ((Date.now() - start) / 1000).toFixed(1);
                if (gTimer) gTimer.textContent = `${sec}s`;
              }, 100);

              gTimerId = setTimeout(() => {
                clearInterval(gIntervalId);
                runGoogleCycle();
              }, 5000);
            }, 450);
          }
        }

        gTimerId = setTimeout(typeDomain, 450);
      }

      observeSimulator(googleSim, runGoogleCycle, resetGoogleSim);
      window.addEventListener("beforeunload", resetGoogleSim);
    }
  }

  // Section 2 Part 3: White SaaS Contact Form + Mouse Cursor Click & Type Loop
  const formSim = document.querySelector("[data-form-sim]");
  if (formSim) {
    const fName = formSim.querySelector("[data-fsim-name]");
    const fEmail = formSim.querySelector("[data-fsim-email]");
    const fPhone = formSim.querySelector("[data-fsim-phone]");
    const fNote = formSim.querySelector("[data-fsim-note]");
    const fBtn = formSim.querySelector("[data-fsim-btn]");
    const fBtnText = formSim.querySelector("[data-fsim-btn-text]");
    const pointer = formSim.querySelector("[data-fsim-pointer]");
    const boxes = {
      name: formSim.querySelector('[data-fsim-box="name"]'),
      email: formSim.querySelector('[data-fsim-box="email"]'),
      phone: formSim.querySelector('[data-fsim-box="phone"]'),
      note: formSim.querySelector('[data-fsim-box="note"]'),
    };
    const cursors = {
      name: formSim.querySelector('[data-fsim-cursor="name"]'),
      email: formSim.querySelector('[data-fsim-cursor="email"]'),
      phone: formSim.querySelector('[data-fsim-cursor="phone"]'),
      note: formSim.querySelector('[data-fsim-cursor="note"]'),
    };
    const noteText = "Need a fast website for our business.";
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function setPlaceholder(el, text, isPlaceholder) {
      if (!el) return;
      el.textContent = text;
      el.classList.toggle("form-sim__placeholder", isPlaceholder);
    }

    function setActiveField(key) {
      Object.entries(cursors).forEach(([k, c]) => {
        if (c) c.classList.toggle("is-active", k === key);
      });
      Object.entries(boxes).forEach(([k, b]) => {
        if (b) b.classList.toggle("is-focused", k === key);
      });
    }

    function movePointerTo(targetEl, done) {
      if (!pointer || !targetEl) {
        done();
        return;
      }
      const simRect = formSim.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      const x = targetRect.left - simRect.left + targetRect.width * 0.55;
      const y = targetRect.top - simRect.top + targetRect.height * 0.55;
      pointer.classList.add("is-visible");
      pointer.style.left = `${x}px`;
      pointer.style.top = `${y}px`;
      fTimerId = setTimeout(() => {
        pointer.classList.add("is-clicking");
        fTimerId = setTimeout(() => {
          pointer.classList.remove("is-clicking");
          done();
        }, 200);
      }, 420);
    }

    if (prefersReduced) {
      setPlaceholder(fName, "Subham Kumar", false);
      setPlaceholder(fEmail, "hi@subhamdesign.online", false);
      setPlaceholder(fPhone, "+91 98204 61739", false);
      setPlaceholder(fNote, noteText, false);
      formSim.classList.add("is-broken");
    } else {
      var fTimerId = null;

      function resetFormSim() {
        clearTimeout(fTimerId);
        formSim.classList.remove("is-submitting", "is-broken");
        setActiveField(null);
        if (pointer) {
          pointer.classList.remove("is-visible", "is-clicking");
          pointer.style.left = "80%";
          pointer.style.top = "24px";
        }
        setPlaceholder(fName, "Your name", true);
        setPlaceholder(fEmail, "you@company.com", true);
        setPlaceholder(fPhone, "+91 98204 00000", true);
        setPlaceholder(fNote, "Write a short note…", true);
        if (fBtnText) fBtnText.textContent = "Submit";
      }

      function typeField(el, key, text, speed, done) {
        movePointerTo(boxes[key], () => {
          setActiveField(key);
          setPlaceholder(el, "", false);
          let idx = 0;
          function tick() {
            if (idx < text.length) {
              idx++;
              if (el) el.textContent = text.slice(0, idx);
              fTimerId = setTimeout(tick, speed);
            } else {
              done();
            }
          }
          tick();
        });
      }

      function runFormCycle() {
        resetFormSim();

        fTimerId = setTimeout(() => {
          typeField(fName, "name", "Subham Kumar", 40, () => {
            typeField(fEmail, "email", "hi@subhamdesign.online", 32, () => {
              typeField(fPhone, "phone", "+91 98204 61739", 34, () => {
                typeField(fNote, "note", noteText, 30, () => {
                  setActiveField(null);
                  movePointerTo(fBtn, () => {
                    if (pointer) pointer.classList.remove("is-visible");
                    formSim.classList.add("is-submitting");
                    if (fBtnText) fBtnText.textContent = "Sending…";
                    fTimerId = setTimeout(() => {
                      formSim.classList.remove("is-submitting");
                      formSim.classList.add("is-broken");
                      fTimerId = setTimeout(runFormCycle, 2800);
                    }, 600);
                  });
                });
              });
            });
          });
        }, 350);
      }

      observeSimulator(formSim, runFormCycle, resetFormSim);
      window.addEventListener("beforeunload", resetFormSim);
    }
  }

  // Section 3: AI Tool Tiles slide-from-top on scroll
  const aiDemoLogos = document.querySelector("[data-aidemo-logos]");
  if (aiDemoLogos) {
    observeSimulator(
      aiDemoLogos,
      () => aiDemoLogos.classList.add("is-in"),
      () => aiDemoLogos.classList.remove("is-in")
    );
  }

  // Section 3: White Half-Phone ChatGPT Live Demo (Centered Search -> Dock to Bottom -> Stream -> Loop)
  const aiDemoSim = document.querySelector("[data-aidemo-sim]");
  if (aiDemoSim) {
    const dInput = aiDemoSim.querySelector("[data-aidemo-input]");
    const dIntro = aiDemoSim.querySelector("[data-aidemo-intro]");
    const dLi2 = aiDemoSim.querySelector("[data-aidemo-li2]");
    const dB2 = aiDemoSim.querySelector("[data-aidemo-b2]");
    const dContact = aiDemoSim.querySelector("[data-aidemo-contact]");
    const dSocials = aiDemoSim.querySelector("[data-aidemo-socials]");
    const dPrompt2 = aiDemoSim.querySelector("[data-aidemo-prompt2]");
    const dIntro2 = aiDemoSim.querySelector("[data-aidemo-intro2]");
    const dBookLink = aiDemoSim.querySelector("[data-aidemo-booklink]");
    const dBookDot = aiDemoSim.querySelector("[data-aidemo-bookdot]");
    const dBody = aiDemoSim.querySelector(".macbook-chatgpt__body");
    const dComposer = aiDemoSim.querySelector("[data-aidemo-composer]");
    const dSend = aiDemoSim.querySelector("[data-aidemo-send]");
    const dPointer = aiDemoSim.querySelector("[data-aidemo-pointer]");

    const queryText = "Tell me about subhamdesign.online.";
    const introText =
      "Subham Design (subhamdesign.online) builds fast, custom-coded websites structured so AI tools can read your services, contact details, and booking link accurately.";
    const b2Text = "You can reach Subham directly at";
    const query2Text = "I would like to schedule a call with them.";
    const intro2Text = "Sure, here is their ";
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      if (dIntro) dIntro.textContent = introText;
      if (dLi2) dLi2.classList.add("is-visible");
      if (dB2) dB2.textContent = b2Text;
      if (dContact) dContact.classList.add("is-visible");
      if (dSocials) dSocials.classList.add("is-visible");
      if (dIntro2) dIntro2.textContent = intro2Text;
      if (dBookLink) dBookLink.classList.add("is-visible");
      if (dBookDot) dBookDot.classList.add("is-visible");
      aiDemoSim.classList.add("is-docked", "is-prompt", "is-answered");
      if (dPrompt2) aiDemoSim.classList.add("is-prompt2", "is-answered2");
    } else {
      let dTimerId = null;

      function resetAiDemo() {
        clearTimeout(dTimerId);
        aiDemoSim.classList.remove(
          "is-docked",
          "is-typing",
          "is-prompt",
          "is-thinking",
          "is-answered",
          "is-prompt2",
          "is-thinking2",
          "is-answered2"
        );
        if (dComposer) dComposer.classList.remove("is-focused");
        if (dPointer) {
          dPointer.classList.remove("is-visible", "is-clicking");
          dPointer.style.left = "82%";
          dPointer.style.top = "28px";
        }
        if (dInput) {
          dInput.textContent = "Ask anything";
          dInput.classList.add("macbook-chatgpt__placeholder");
        }
        if (dIntro) dIntro.textContent = "";
        if (dB2) dB2.textContent = "";
        if (dLi2) dLi2.classList.remove("is-visible");
        if (dContact) dContact.classList.remove("is-visible");
        if (dSocials) dSocials.classList.remove("is-visible");
        if (dIntro2) dIntro2.textContent = "";
        if (dBookLink) dBookLink.classList.remove("is-visible");
        if (dBookDot) dBookDot.classList.remove("is-visible");
        if (dBody) dBody.scrollTop = 0;
      }

      function moveDemoPointerTo(targetEl, xRatio, done) {
        if (!dPointer || !targetEl) {
          done();
          return;
        }
        const simRect = aiDemoSim.getBoundingClientRect();
        const tRect = targetEl.getBoundingClientRect();
        const x = tRect.left - simRect.left + tRect.width * xRatio;
        const y = tRect.top - simRect.top + tRect.height * 0.55;
        dPointer.classList.add("is-visible");
        dPointer.style.left = `${x}px`;
        dPointer.style.top = `${y}px`;
        dTimerId = setTimeout(() => {
          dPointer.classList.add("is-clicking");
          dTimerId = setTimeout(() => {
            dPointer.classList.remove("is-clicking");
            done();
          }, 200);
        }, 440);
      }

      function streamText(el, text, speed, step, done) {
        let idx = 0;
        function tick() {
          if (idx < text.length) {
            idx = Math.min(idx + step, text.length);
            if (el) el.textContent = text.slice(0, idx);
            dTimerId = setTimeout(tick, speed);
          } else {
            done();
          }
        }
        tick();
      }

      function runAiDemo() {
        resetAiDemo();

        // Wait briefly for composer to sit in middle, then move mouse cursor to click it
        dTimerId = setTimeout(() => {
          moveDemoPointerTo(dComposer, 0.35, () => {
            if (dComposer) dComposer.classList.add("is-focused");
            aiDemoSim.classList.add("is-typing");
            if (dInput) {
              dInput.textContent = "";
              dInput.classList.remove("macbook-chatgpt__placeholder");
            }

            streamText(dInput, queryText, 38, 1, () => {
              aiDemoSim.classList.remove("is-typing");
              moveDemoPointerTo(dSend, 0.5, () => {
                if (dPointer) dPointer.classList.remove("is-visible");
                if (dComposer) dComposer.classList.remove("is-focused");
                if (dInput) {
                  dInput.textContent = "Ask anything";
                  dInput.classList.add("macbook-chatgpt__placeholder");
                }
                // Smoothly slide search bar to bottom, then show prompt & streamed reply
                aiDemoSim.classList.add("is-docked");
                dTimerId = setTimeout(() => {
                  aiDemoSim.classList.add("is-prompt", "is-thinking");
                  dTimerId = setTimeout(() => {
                    aiDemoSim.classList.remove("is-thinking");
                    aiDemoSim.classList.add("is-answered");
                    streamText(dIntro, introText, 24, 2, () => {
                      if (dLi2) dLi2.classList.add("is-visible");
                      streamText(dB2, b2Text, 24, 2, () => {
                        if (dContact) dContact.classList.add("is-visible");
                        dTimerId = setTimeout(() => {
                          if (dSocials) dSocials.classList.add("is-visible");
                          if (!dPrompt2) {
                            dTimerId = setTimeout(runAiDemo, 3200);
                            return;
                          }
                          dTimerId = setTimeout(() => {
                            if (dComposer) dComposer.classList.add("is-focused");
                            aiDemoSim.classList.add("is-typing");
                            if (dInput) {
                              dInput.textContent = "";
                              dInput.classList.remove("macbook-chatgpt__placeholder");
                            }
                            streamText(dInput, query2Text, 34, 1, () => {
                              aiDemoSim.classList.remove("is-typing");
                              moveDemoPointerTo(dSend, 0.5, () => {
                                if (dPointer) dPointer.classList.remove("is-visible");
                                if (dComposer) dComposer.classList.remove("is-focused");
                                if (dInput) {
                                  dInput.textContent = "Ask anything";
                                  dInput.classList.add("macbook-chatgpt__placeholder");
                                }
                                aiDemoSim.classList.add("is-prompt2", "is-thinking2");
                                if (dBody) dBody.scrollTop = dBody.scrollHeight;
                                dTimerId = setTimeout(() => {
                                  aiDemoSim.classList.remove("is-thinking2");
                                  aiDemoSim.classList.add("is-answered2");
                                  if (dBody) dBody.scrollTop = dBody.scrollHeight;
                                  streamText(dIntro2, intro2Text, 24, 2, () => {
                                    if (dBookLink) dBookLink.classList.add("is-visible");
                                    if (dBookDot) dBookDot.classList.add("is-visible");
                                    if (dBody) dBody.scrollTop = dBody.scrollHeight;
                                    dTimerId = setTimeout(runAiDemo, 3400);
                                  });
                                }, 650);
                              });
                            });
                          }, 700);
                        }, 180);
                      });
                    });
                  }, 750);
                }, 460);
              });
            });
          });
        }, 450);
      }

      observeSimulator(aiDemoSim, runAiDemo, resetAiDemo);
      window.addEventListener("beforeunload", resetAiDemo);
    }
  }

  // Section 3 Timeline Simulators (01-05)
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function moveCardPointer(container, pointerEl, targetEl, setTimer, done) {
    if (!pointerEl || !targetEl) {
      done();
      return;
    }
    const cRect = container.getBoundingClientRect();
    const tRect = targetEl.getBoundingClientRect();
    pointerEl.classList.add("is-visible");
    pointerEl.style.left = `${tRect.left - cRect.left + tRect.width * 0.55}px`;
    pointerEl.style.top = `${tRect.top - cRect.top + tRect.height * 0.55}px`;
    setTimer(setTimeout(() => {
      pointerEl.classList.add("is-clicking");
      setTimer(setTimeout(() => {
        pointerEl.classList.remove("is-clicking");
        done();
      }, 160));
    }, 420));
  }

  // 01: <1s Mobile-First Speed (Section 2 Google UI -> Axim Technologies Image)
  const solSpeed = document.querySelector("[data-sol-speed]");
  if (solSpeed) {
    const input = solSpeed.querySelector("[data-sol-speed-input]");
    const domain = "https://aximdigitech.com/";
    let tId = null;

    function resetSpeed() {
      clearTimeout(tId);
      solSpeed.classList.remove("is-loaded", "is-typing");
      if (input) {
        input.textContent = "Ask Google";
        input.classList.add("google-sim__placeholder");
      }
    }

    function runSpeed() {
      resetSpeed();
      solSpeed.classList.add("is-typing");
      if (input) {
        input.textContent = "";
        input.classList.remove("google-sim__placeholder");
      }
      let i = 0;
      function typeNext() {
        if (i < domain.length) {
          i++;
          if (input) input.textContent = domain.slice(0, i);
          tId = setTimeout(typeNext, 44);
        } else {
          solSpeed.classList.remove("is-typing");
          tId = setTimeout(() => {
            solSpeed.classList.add("is-loaded");
            tId = setTimeout(runSpeed, 3600);
          }, 260);
        }
      }
      tId = setTimeout(typeNext, 400);
    }

    if (prefersReducedMotion) {
      if (input) input.textContent = domain;
      solSpeed.classList.add("is-loaded");
    } else {
      observeSimulator(solSpeed, runSpeed, resetSpeed);
    }
  }

  // 02: Fast Forms -> Green Submit -> Google Sheets (Exact Section 2 Form UI)
  const solSheets = document.querySelector("[data-sol-sheets]");
  if (solSheets) {
    const pointer = solSheets.querySelector("[data-sol-sheets-pointer]");
    const nameEl = solSheets.querySelector("[data-sol-sheets-name]");
    const emailEl = solSheets.querySelector("[data-sol-sheets-email]");
    const phoneEl = solSheets.querySelector("[data-sol-sheets-phone]");
    const noteEl = solSheets.querySelector("[data-sol-sheets-note]");
    const btn = solSheets.querySelector("[data-sol-sheets-btn]");
    const btnText = solSheets.querySelector("[data-sol-sheets-btn-text]");
    const boxes = {
      name: solSheets.querySelector('[data-sol-sheets-box="name"]'),
      email: solSheets.querySelector('[data-sol-sheets-box="email"]'),
      phone: solSheets.querySelector('[data-sol-sheets-box="phone"]'),
      note: solSheets.querySelector('[data-sol-sheets-box="note"]'),
    };
    const cursors = {
      name: solSheets.querySelector('[data-sol-sheets-cursor="name"]'),
      email: solSheets.querySelector('[data-sol-sheets-cursor="email"]'),
      phone: solSheets.querySelector('[data-sol-sheets-cursor="phone"]'),
      note: solSheets.querySelector('[data-sol-sheets-cursor="note"]'),
    };
    let tId = null;

    function setSheetsField(el, text, isPlaceholder) {
      if (!el) return;
      el.textContent = text;
      el.classList.toggle("form-sim__placeholder", isPlaceholder);
    }

    function setSheetsActive(key) {
      Object.entries(cursors).forEach(([k, c]) => {
        if (c) c.classList.toggle("is-active", k === key);
      });
      Object.entries(boxes).forEach(([k, b]) => {
        if (b) b.classList.toggle("is-focused", k === key);
      });
    }

    function resetSheets() {
      clearTimeout(tId);
      solSheets.classList.remove("is-submitted", "is-sheet-open");
      setSheetsActive(null);
      if (pointer) pointer.classList.remove("is-visible", "is-clicking");
      setSheetsField(nameEl, "Your name", true);
      setSheetsField(emailEl, "you@company.com", true);
      setSheetsField(phoneEl, "+91 98204 00000", true);
      setSheetsField(noteEl, "Write a short note\u2026", true);
      if (btnText) btnText.textContent = "Submit";
    }

    function typeSheetsField(el, text, speed, done) {
      if (!el) {
        done();
        return;
      }
      el.textContent = "";
      el.classList.remove("form-sim__placeholder");
      let i = 0;
      function nextChar() {
        if (i < text.length) {
          i++;
          el.textContent = text.slice(0, i);
          tId = setTimeout(nextChar, speed);
        } else {
          done();
        }
      }
      nextChar();
    }

    function runSheets() {
      resetSheets();
      tId = setTimeout(() => {
        moveCardPointer(solSheets, pointer, boxes.name, (id) => { tId = id; }, () => {
          setSheetsActive("name");
          typeSheetsField(nameEl, "Subham Kumar", 36, () => {
            moveCardPointer(solSheets, pointer, boxes.email, (id) => { tId = id; }, () => {
              setSheetsActive("email");
              typeSheetsField(emailEl, "hi@subhamdesign.online", 28, () => {
                moveCardPointer(solSheets, pointer, boxes.phone, (id) => { tId = id; }, () => {
                  setSheetsActive("phone");
                  typeSheetsField(phoneEl, "+91 98204 61739", 28, () => {
                    moveCardPointer(solSheets, pointer, boxes.note, (id) => { tId = id; }, () => {
                      setSheetsActive("note");
                      typeSheetsField(noteEl, "Need a fast website for our business.", 24, () => {
                        setSheetsActive(null);
                        moveCardPointer(solSheets, pointer, btn, (id) => { tId = id; }, () => {
                          if (pointer) pointer.classList.remove("is-visible");
                          solSheets.classList.add("is-submitted");
                          if (btnText) btnText.textContent = "\u2713 Submitted!";
                          tId = setTimeout(() => {
                            solSheets.classList.add("is-sheet-open");
                            tId = setTimeout(runSheets, 3800);
                          }, 550);
                        });
                      });
                    });
                  });
                });
              });
            });
          });
        });
      }, 420);
    }

    if (prefersReducedMotion) {
      solSheets.classList.add("is-submitted", "is-sheet-open");
    } else {
      observeSimulator(solSheets, runSheets, resetSheets);
    }
  }

  // 03: Cal.com 3-Column Booking -> All Disappears -> 2 iPhone Notifications
  const solBooking = document.querySelector("[data-sol-booking]");
  if (solBooking) {
    const pointer = solBooking.querySelector("[data-sol-book-pointer]");
    const dateEl = solBooking.querySelector("[data-sol-book-date]");
    const dayLabel = solBooking.querySelector("[data-sol-book-daylabel]");
    const timeEl = solBooking.querySelector("[data-sol-book-time]");
    const btn = solBooking.querySelector("[data-sol-book-btn]");
    const toast1 = solBooking.querySelector("[data-sol-book-toast1]");
    const toast2 = solBooking.querySelector("[data-sol-book-toast2]");
    let tId = null;

    function resetBooking() {
      clearTimeout(tId);
      solBooking.classList.remove("is-date-picked", "is-time-picked", "is-booked");
      if (pointer) pointer.classList.remove("is-visible", "is-clicking");
      if (dayLabel) dayLabel.innerHTML = "Tue <span>15th</span>";
      if (btn) btn.textContent = "Submit";
      if (toast1) toast1.classList.remove("is-shown");
      if (toast2) toast2.classList.remove("is-shown");
    }

    function runBooking() {
      resetBooking();
      tId = setTimeout(() => {
        moveCardPointer(solBooking, pointer, dateEl, (id) => { tId = id; }, () => {
          solBooking.classList.add("is-date-picked");
          if (dayLabel) dayLabel.innerHTML = "Wed <span>16th</span>";
          moveCardPointer(solBooking, pointer, timeEl, (id) => { tId = id; }, () => {
            solBooking.classList.add("is-time-picked");
            moveCardPointer(solBooking, pointer, btn, (id) => { tId = id; }, () => {
              if (pointer) pointer.classList.remove("is-visible");
              solBooking.classList.add("is-booked");
              tId = setTimeout(() => {
                if (toast1) toast1.classList.add("is-shown");
                tId = setTimeout(() => {
                  if (toast2) toast2.classList.add("is-shown");
                  tId = setTimeout(runBooking, 3600);
                }, 420);
              }, 340);
            });
          });
        });
      }, 450);
    }

    if (prefersReducedMotion) {
      solBooking.classList.add("is-date-picked", "is-time-picked", "is-booked");
      if (toast1) toast1.classList.add("is-shown");
      if (toast2) toast2.classList.add("is-shown");
    } else {
      observeSimulator(solBooking, runBooking, resetBooking);
    }
  }

  // 04: Free Lifetime Hosting Toggle -> Remove All -> Confetti + Free Hosting For Life
  const solHosting = document.querySelector("[data-sol-hosting]");
  if (solHosting) {
    const pointer = solHosting.querySelector("[data-sol-host-pointer]");
    const btn = solHosting.querySelector("[data-sol-host-btn]");
    let tId = null;

    function resetHosting() {
      clearTimeout(tId);
      solHosting.classList.remove("is-toggled", "is-enabled");
      if (pointer) pointer.classList.remove("is-visible", "is-clicking");
      if (btn) btn.setAttribute("aria-checked", "false");
    }

    function activateHosting() {
      solHosting.classList.add("is-toggled");
      if (btn) btn.setAttribute("aria-checked", "true");
      tId = setTimeout(() => {
        solHosting.classList.add("is-enabled");
      }, 320);
    }

    function runHosting() {
      resetHosting();
      tId = setTimeout(() => {
        moveCardPointer(solHosting, pointer, btn, (id) => { tId = id; }, () => {
          if (pointer) pointer.classList.remove("is-visible");
          activateHosting();
          tId = setTimeout(runHosting, 4000);
        });
      }, 650);
    }

    if (btn) {
      btn.addEventListener("click", () => {
        clearTimeout(tId);
        solHosting.classList.remove("is-toggled", "is-enabled");
        void solHosting.offsetWidth;
        activateHosting();
      });
    }

    if (prefersReducedMotion) {
      solHosting.classList.add("is-toggled", "is-enabled");
      if (btn) btn.setAttribute("aria-checked", "true");
    } else {
      observeSimulator(solHosting, runHosting, resetHosting);
    }
  }

  // =========================================================================
  // SOLUTIONS PAGE: 12 WORKING INTERACTIVE & ANIMATED MINI UIs ([data-sol-ui])
  // =========================================================================
  const solWidgets = document.querySelectorAll("[data-sol-ui]");
  if (solWidgets.length) {
    // 01. AI Search Cite
    const aiCite = document.querySelector('[data-sol-ui="ai-cite"]');
    if (aiCite) {
      const promptEl = aiCite.querySelector("[data-cite-prompt]");
      const ansEl = aiCite.querySelector("[data-cite-answer]");
      const text = "Best web agency for fast AEO sites?";
      let i = 0;
      const runCite = () => {
        i = 0;
        if (ansEl) ansEl.classList.add("is-hidden");
        const step = () => {
          if (i <= text.length) {
            if (promptEl) promptEl.textContent = text.slice(0, i);
            i++;
            setTimeout(step, 38);
          } else if (ansEl) {
            ansEl.classList.remove("is-hidden");
            setTimeout(runCite, 3200);
          }
        };
        step();
      };
      runCite();
    }

    // 02 & 03. Row Cyclers (Schema + Crawl)
    ["schema", "crawl"].forEach((key) => {
      const box = document.querySelector(`[data-sol-ui="${key}"]`);
      if (!box) return;
      const rows = Array.from(box.querySelectorAll(".sol-ui__row"));
      let idx = 0;
      setInterval(() => {
        rows.forEach((r, j) => r.classList.toggle("is-on", j === idx));
        idx = (idx + 1) % rows.length;
      }, 1400);
    });

    // 04. OG Link Preview
    const ogBox = document.querySelector('[data-sol-ui="og"]');
    if (ogBox) {
      const urlEl = ogBox.querySelector("[data-og-url]");
      const cardEl = ogBox.querySelector("[data-og-card]");
      const urls = ["https://subhamdesign.online", "https://subhamdesign.online/solutions"];
      let u = 0;
      setInterval(() => {
        u = (u + 1) % urls.length;
        if (cardEl) cardEl.classList.add("is-pulse");
        setTimeout(() => {
          if (urlEl) urlEl.textContent = urls[u];
          if (cardEl) cardEl.classList.remove("is-pulse");
        }, 240);
      }, 3000);
    }

    // 05. Mobile Speed Score
    const speedBox = document.querySelector('[data-sol-ui="speed"]');
    if (speedBox) {
      const scoreEl = speedBox.querySelector("[data-speed-score]");
      const timeEl = speedBox.querySelector("[data-speed-time]");
      const states = [
        { s: "99", t: "0.6s" },
        { s: "100", t: "0.5s" },
        { s: "99", t: "0.7s" },
      ];
      let si = 0;
      setInterval(() => {
        si = (si + 1) % states.length;
        if (scoreEl) scoreEl.textContent = states[si].s;
        if (timeEl) timeEl.textContent = states[si].t;
      }, 2200);
    }

    // 06. Asset Pipeline (CLS)
    const clsBox = document.querySelector('[data-sol-ui="cls"]');
    if (clsBox) {
      const bar = clsBox.querySelector("[data-cls-bar]");
      let full = true;
      setInterval(() => {
        full = !full;
        if (bar) bar.style.width = full ? "100%" : "28%";
      }, 1800);
    }

    // 07. GitHub Deploy
    const gitBox = document.querySelector('[data-sol-ui="git"]');
    if (gitBox) {
      const outEl = gitBox.querySelector("[data-git-out]");
      const msgs = ["✓ Deployed in 3.2s", "✓ Live on Edge · 100% Owned"];
      let gi = 0;
      setInterval(() => {
        gi = (gi + 1) % msgs.length;
        if (outEl) outEl.textContent = msgs[gi];
      }, 2500);
    }

    // 08. Google Sheets Live Row
    const sheetsBox = document.querySelector('[data-sol-ui="sheets"]');
    if (sheetsBox) {
      const row = sheetsBox.querySelector("[data-sheets-new]");
      const leads = [
        ["Sarah K.", "sarah@us.io", "New"],
        ["Rohan V.", "rohan@blr.in", "Synced"],
        ["Elena M.", "elena@uk.co", "Replied"],
      ];
      let li = 0;
      setInterval(() => {
        li = (li + 1) % leads.length;
        if (!row) return;
        const cells = row.querySelectorAll("span");
        if (cells.length === 3) {
          cells[0].textContent = leads[li][0];
          cells[1].textContent = leads[li][1];
          cells[2].textContent = leads[li][2];
        }
      }, 2400);
    }

    // 09. Cal.com Interactive Slots
    const calBox = document.querySelector('[data-sol-ui="cal"]');
    if (calBox) {
      const slots = Array.from(calBox.querySelectorAll(".sol-ui__slot"));
      const confirmEl = calBox.querySelector("[data-cal-confirm] span");
      let ci = 0;
      const selectSlot = (idx) => {
        slots.forEach((s, j) => s.classList.toggle("is-active", j === idx));
        if (confirmEl && slots[idx]) {
          confirmEl.textContent = `✓ ${slots[idx].textContent} · Meet Link Sent`;
        }
      };
      slots.forEach((s, idx) => s.addEventListener("click", () => { ci = idx; selectSlot(idx); }));
      setInterval(() => {
        ci = (ci + 1) % slots.length;
        selectSlot(ci);
      }, 2400);
    }

    // 10. Dual-Market Switcher
    const dualBox = document.querySelector('[data-sol-ui="dual"]');
    if (dualBox) {
      const tabs = Array.from(dualBox.querySelectorAll("[data-dual-tab]"));
      const panel = dualBox.querySelector("[data-dual-panel]");
      const data = {
        global: ["Cal.com + Direct Email", "Timezone-aware booking + Meet link"],
        india: ["1-Click WhatsApp + Maps", "Instant WhatsApp chat + local pin"],
      };
      const setDual = (mode) => {
        tabs.forEach((t) => t.classList.toggle("is-active", t.dataset.dualTab === mode));
        if (panel && data[mode]) {
          panel.querySelector("strong").textContent = data[mode][0];
          panel.querySelector("span").textContent = data[mode][1];
        }
      };
      let current = "global";
      tabs.forEach((t) => t.addEventListener("click", () => { current = t.dataset.dualTab; setDual(current); }));
      setInterval(() => {
        current = current === "global" ? "india" : "global";
        setDual(current);
      }, 2800);
    }

    // 11. Mobile Menu Demo
    const mobBox = document.querySelector('[data-sol-ui="mobile"]');
    if (mobBox) {
      const toggle = mobBox.querySelector("[data-mob-toggle]");
      const drawer = mobBox.querySelector("[data-mob-drawer]");
      if (toggle && drawer) {
        toggle.addEventListener("click", () => drawer.classList.toggle("is-open"));
        setInterval(() => drawer.classList.toggle("is-open"), 2600);
      }
    }

    // 12. Edge Network Nodes
    const edgeBox = document.querySelector('[data-sol-ui="edge"]');
    if (edgeBox) {
      const nodes = Array.from(edgeBox.querySelectorAll(".sol-ui__node"));
      let ei = 0;
      setInterval(() => {
        ei = (ei + 1) % nodes.length;
        nodes.forEach((n, j) => n.classList.toggle("is-active", j === ei));
      }, 2000);
    }
  }

    // 13. Solutions Page Image Before/After Slider (5.0 MB Slow -> 50 KB Fast)
    const imgSim = document.querySelector("[data-sol-img-compress]");
    if (imgSim) {
      const iCompare = imgSim.querySelector("[data-img-compare]");
      const iRange = imgSim.querySelector("[data-img-range]");

      const applyPos = (pos, animate = true) => {
        if (iCompare) {
          iCompare.classList.toggle("is-animating", animate);
          iCompare.style.setProperty("--pos", `${pos}%`);
        }
        if (iRange) iRange.value = String(pos);
      };

      let userInteracting = false;
      let resumeTimer = null;
      if (iRange) {
        iRange.addEventListener("input", () => {
          userInteracting = true;
          clearTimeout(resumeTimer);
          applyPos(Number(iRange.value), false);
          resumeTimer = setTimeout(() => {
            userInteracting = false;
          }, 4000);
        });
      }

      if (prefersReducedMotion) {
        applyPos(12, false);
      } else {
        let timer = null;
        const cycle = () => {
          if (userInteracting) {
            timer = setTimeout(cycle, 1000);
            return;
          }
          // Show 5.0 MB slow state for 1s, then slide across to 50 KB fast
          applyPos(85, true);
          timer = setTimeout(() => {
            if (!userInteracting) applyPos(12, true);
            timer = setTimeout(cycle, 2600);
          }, 1100);
        };
        cycle();
      }
    }

    // 14. Solutions Page Gmail Compose Typing (no Send click, zip attached)
    const gmailBox = document.querySelector("[data-sol-gmail]");
    if (gmailBox) {
      const typedEl = gmailBox.querySelector("[data-gmail-typed]");
      const attachEl = gmailBox.querySelector("[data-gmail-attach]");
      const msg = "Hi, your website is live. Here is your entire code as an attachment. Thank you! 🚀";

      if (prefersReducedMotion) {
        if (typedEl) typedEl.textContent = msg;
        if (attachEl) attachEl.classList.add("is-visible");
      } else {
        const runGmail = () => {
          if (typedEl) typedEl.textContent = "";
          if (attachEl) attachEl.classList.remove("is-visible");
          let i = 0;
          const step = () => {
            if (i < msg.length) {
              i++;
              if (typedEl) typedEl.textContent = msg.slice(0, i);
              setTimeout(step, 34);
            } else {
              if (attachEl) attachEl.classList.add("is-visible");
              setTimeout(runGmail, 3200);
            }
          };
          setTimeout(step, 350);
        };
        runGmail();
      }
    }

    // 15. Solutions Page Laptop -> Phone Responsive Toggle
    const respBox = document.querySelector("[data-sol-responsive]");
    if (respBox) {
      const pDesktop = respBox.querySelector('[data-resp-pill="desktop"]');
      const pMobile = respBox.querySelector('[data-resp-pill="mobile"]');
      const setMobile = (isMob) => {
        respBox.classList.toggle("is-mobile", isMob);
        if (pDesktop) pDesktop.classList.toggle("is-active", !isMob);
        if (pMobile) pMobile.classList.toggle("is-active", isMob);
      };
      if (prefersReducedMotion) {
        setMobile(true);
      } else {
        let isMob = false;
        setMobile(false);
        setInterval(() => {
          isMob = !isMob;
          setMobile(isMob);
        }, 2400);
      }
    }

    // 16. Solutions Page Click-to-Chat WhatsApp Simulator
    const waBox = document.querySelector("[data-sol-wa]");
    if (waBox) {
      const wBtn = waBox.querySelector("[data-wa-btn]");
      const wPtr = waBox.querySelector("[data-wa-pointer]");
      const wInput = waBox.querySelector("[data-wa-input]");
      const wOut = waBox.querySelector("[data-wa-out]");
      const prefill = "Hi Subham Design, I'd like a free homepage preview!";

      if (prefersReducedMotion) {
        waBox.classList.add("is-open");
        if (wInput) wInput.textContent = prefill;
        if (wOut) wOut.classList.add("is-visible");
      } else {
        const runWa = () => {
          waBox.classList.remove("is-open");
          if (wOut) wOut.classList.remove("is-visible");
          if (wInput) wInput.textContent = prefill;
          if (wPtr) {
            wPtr.classList.remove("is-visible", "is-clicking");
            wPtr.style.left = "82%";
            wPtr.style.top = "20px";
          }
          setTimeout(() => {
            if (wPtr && wBtn) {
              const bRect = waBox.getBoundingClientRect();
              const tRect = wBtn.getBoundingClientRect();
              wPtr.classList.add("is-visible");
              wPtr.style.left = `${tRect.left - bRect.left + tRect.width * 0.52}px`;
              wPtr.style.top = `${tRect.top - bRect.top + tRect.height * 0.55}px`;
            }
            setTimeout(() => {
              if (wPtr) wPtr.classList.add("is-clicking");
              setTimeout(() => {
                if (wPtr) wPtr.classList.remove("is-visible", "is-clicking");
                waBox.classList.add("is-open");
                setTimeout(() => {
                  if (wOut) wOut.classList.add("is-visible");
                  setTimeout(runWa, 2800);
                }, 700);
              }, 220);
            }, 460);
          }, 800);
        };
        runWa();
      }
    }

    // 17. Solutions Page Custom Design 3-Showcase Switcher
    const customBox = document.querySelector("[data-sol-custom]");
    if (customBox) {
      const cTabs = Array.from(customBox.querySelectorAll("[data-custom-tab]"));
      const cImgs = Array.from(customBox.querySelectorAll("[data-custom-img]"));
      const showIdx = (idx) => {
        cTabs.forEach((t, j) => t.classList.toggle("is-active", j === idx));
        cImgs.forEach((im, j) => im.classList.toggle("is-active", j === idx));
      };
      if (!prefersReducedMotion && cImgs.length > 1) {
        let ci = 0;
        showIdx(0);
        setInterval(() => {
          ci = (ci + 1) % cImgs.length;
          showIdx(ci);
        }, 2200);
      }
    }
});
