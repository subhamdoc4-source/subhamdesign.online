document.addEventListener("DOMContentLoaded", () => {
  // Typewriter rotating headline animation (adapted from eewcoaching.vercel.app)
  const typewriterElement = document.querySelector(".typewriter-text");
  if (typewriterElement) {
    const words = [
      "Qualified Leads.",
      "More Quotes.",
      "Booked Calls.",
      "Sub-Second Speed.",
      "Paying Clients.",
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
});
