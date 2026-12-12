document.addEventListener("DOMContentLoaded", async () => {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const anime = window.anime;
  const audio = window.exhibitionAudio;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  // Initialize creative frameless 3D iPhone
  const iphoneCtrl = window.initCreativeIphone ? await window.initCreativeIphone() : null;

  /* =========================================================================
     1. PEEKING EYE CURSOR + LIVE COORDINATES + CLICK BLINK
     ========================================================================= */
  const eyeCursor = document.getElementById("eye-cursor");
  const eyeVisual = document.querySelector(".eye-cursor-visual");
  const cursorTag = document.getElementById("cursor-tag");
  const coordsHud = document.getElementById("hud-coords");
  const supportsHoverCursor = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (supportsHoverCursor && eyeCursor) {
    document.body.classList.add("has-eye-cursor");
  }

  let pointerX = window.innerWidth * 0.5;
  let pointerY = window.innerHeight * 0.5;
  let pointerSpeed = 0;
  let lastPointerX = pointerX;
  let lastPointerY = pointerY;

  window.addEventListener("pointermove", (e) => {
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    pointerSpeed = Math.min(45, Math.hypot(dx, dy));
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    pointerX = e.clientX;
    pointerY = e.clientY;

    if (eyeCursor && supportsHoverCursor) {
      eyeCursor.style.left = `${e.clientX}px`;
      eyeCursor.style.top = `${e.clientY}px`;
      if (eyeVisual) {
        const tilt = Math.max(-8, Math.min(8, dx * 0.45));
        eyeVisual.style.transform = `rotate(${tilt.toFixed(1)}deg)`;
      }
    }

    if (coordsHud) {
      const px = String(Math.round(e.clientX)).padStart(4, "0");
      const py = String(Math.round(e.clientY)).padStart(4, "0");
      coordsHud.textContent = `X:${px} Y:${py}`;
    }

    if (iphoneCtrl) {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      iphoneCtrl.setPointerParallax(nx, ny);
    }
  });

  // Eye cursor blinks/squints on every click + plays click.wav on interactive clicks
  window.addEventListener("pointerdown", () => {
    if (eyeVisual && anime && !reducedMotion) {
      anime.remove(eyeVisual);
      anime({
        targets: eyeVisual,
        scaleY: [1, 0.14, 1.08, 1],
        duration: 190,
        easing: "easeOutQuad",
      });
    }
  });

  document.querySelectorAll("[data-cursor]").forEach((el) => {
    el.addEventListener("pointerenter", () => {
      if (!eyeCursor || !cursorTag) return;
      cursorTag.textContent = el.getAttribute("data-cursor") || "[PEEK]";
      if (
        el.classList.contains("accent-btn") ||
        el.classList.contains("redact-word") ||
        el.classList.contains("action-btn") ||
        el.classList.contains("sdg-source-link")
      ) {
        eyeCursor.classList.add("is-accent");
      }
    });
    el.addEventListener("pointerleave", () => {
      if (!eyeCursor || !cursorTag) return;
      cursorTag.textContent = "[PEEK]";
      eyeCursor.classList.remove("is-accent");
    });
  });

  // Play uploaded click.wav on all button clicks
  document.addEventListener("click", (e) => {
    if (e.target.closest("button") && audio) {
      audio.playClick();
    }
  });

  /* =========================================================================
     2. VRTL WRLD-INSPIRED PIXEL-GRID WIPE TRANSITION
     ========================================================================= */
  const wipeContainer = document.getElementById("pixel-wipe");
  const pixelBlocks = [];
  if (wipeContainer) {
    for (let i = 0; i < 96; i++) {
      const block = document.createElement("div");
      block.className = "pixel-block" + (i % 7 === 0 ? " is-red" : "");
      wipeContainer.appendChild(block);
      pixelBlocks.push(block);
    }
  }

  function runPixelWipe(onMidpoint) {
    if (!gsap || pixelBlocks.length === 0 || reducedMotion) {
      if (onMidpoint) onMidpoint();
      return;
    }
    const tl = gsap.timeline();
    tl.to(pixelBlocks, {
      scale: 1.03,
      opacity: 1,
      duration: 0.16,
      stagger: { amount: 0.14, from: "random" },
      ease: "steps(3)",
      onComplete: () => {
        if (onMidpoint) onMidpoint();
      },
    }).to(pixelBlocks, {
      scale: 0,
      opacity: 0,
      duration: 0.18,
      delay: 0.05,
      stagger: { amount: 0.16, from: "random" },
      ease: "steps(3)",
    });
  }

  function jumpToSection(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    runPixelWipe(() => {
      const y = target.getBoundingClientRect().top + window.scrollY - 42;
      window.scrollTo({ top: y, behavior: "instant" });
    });
  }

  document.querySelectorAll(".nav-jump").forEach((btn) => {
    btn.addEventListener("click", () => jumpToSection(btn.dataset.target));
  });

  const enterBtn = document.getElementById("enter-exhibit-btn");
  if (enterBtn) {
    enterBtn.addEventListener("click", () => jumpToSection("#exhibit-article"));
  }

  /* =========================================================================
     3. POPMOUTH STICKER ANIMATION & SCROLL CHOREOGRAPHY
        (Borders stay 100% solid; only inner .scroll-img animates)
     ========================================================================= */
  if (anime && !reducedMotion) {
    document.querySelectorAll(".mouth-shake").forEach((img, idx) => {
      anime({
        targets: img,
        translateX: () => anime.random(-3, 3),
        translateY: () => anime.random(-2, 2),
        rotate: () => anime.random(-2.5, 2.5),
        duration: 280 + (idx % 4) * 75,
        delay: idx * 45,
        direction: "alternate",
        loop: true,
        easing: "easeInOutSine",
      });
    });
  }

  // Hover frequency slicing + tone on Exhibit 03 Mouth cells (NOT redactable)
  document.querySelectorAll(".mouth-cell").forEach((cell) => {
    const img = cell.querySelector("img");
    const freq = Number(cell.dataset.freq || 440);
    cell.addEventListener("pointerenter", () => {
      if (audio) audio.playFrequency(freq);
      if (anime && img && !reducedMotion) {
        anime({
          targets: img,
          clipPath: [
            "inset(0% 0% 0% 0%)",
            "inset(22% 0% 12% 0%)",
            "inset(6% 0% 34% 0%)",
            "inset(32% 0% 8% 0%)",
            "inset(0% 0% 0% 0%)",
          ],
          duration: 280,
          easing: "steps(4)",
        });
      }
    });
    cell.addEventListener("click", () => {
      if (audio) {
        audio.playClick();
        audio.playFrequency(freq);
      }
    });
  });

  if (gsap && ScrollTrigger) {
    // Scroll Progress Bar
    ScrollTrigger.create({
      trigger: ".exhibition-shell",
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        const bar = document.getElementById("hud-scroll-bar");
        if (bar) bar.style.width = `${Math.round(self.progress * 100)}%`;
      },
    });

    // Choreographed 3D iPhone rotation driven by Exhibit 02 scroll position
    if (iphoneCtrl) {
      ScrollTrigger.create({
        trigger: "#exhibit-suppression",
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => iphoneCtrl.setScrollProgress(self.progress),
      });
    }

    // Active Exhibit HUD tracking
    document.querySelectorAll(".act").forEach((section) => {
      ScrollTrigger.create({
        trigger: section,
        start: "top 45%",
        end: "bottom 45%",
        onToggle: (self) => {
          if (!self.isActive) return;
          const label = section.dataset.exhibit || "EXHIBITION";
          const hudExhibit = document.getElementById("hud-active-exhibit");
          if (hudExhibit) hudExhibit.textContent = label;
          const id = `#${section.id}`;
          document.querySelectorAll(".nav-jump").forEach((btn) => {
            btn.classList.toggle("is-active", btn.dataset.target === id);
          });
        },
      });
    });

    // Scroll-linked appear/disappear on ONLY the inner .scroll-img (preserving grid borders!)
    if (!reducedMotion) {
      document.querySelectorAll(".scroll-img").forEach((img, idx) => {
        gsap.fromTo(
          img,
          { opacity: 0, scale: 0.9 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.3,
            delay: (idx % 5) * 0.03,
            ease: "power2.out",
            scrollTrigger: {
              trigger: img.parentElement,
              start: "top 95%",
              end: "bottom 5%",
              toggleActions: "play reverse play reverse",
            },
          }
        );
      });
    }
  }

  /* =========================================================================
     4. EXHIBIT 01: RESETTABLE WORD REDACTION
        Hover = Peek | Click = Toggle Blackout Bar On/Off | Reset = Restore All
     ========================================================================= */
  const hudRedactPct = document.getElementById("hud-redact-pct");
  const declassifiedCountEl = document.getElementById("declassified-count");
  const redactWords = Array.from(document.querySelectorAll(".redact-word"));

  function updateRedactionTelemetry() {
    const totalWords = redactWords.length;
    const revealedWords = redactWords.filter((w) => w.classList.contains("is-revealed")).length;

    if (declassifiedCountEl) {
      declassifiedCountEl.textContent = `${String(revealedWords).padStart(2, "0")} / ${String(
        totalWords
      ).padStart(2, "0")}`;
    }

    const stillRedacted = totalWords - revealedWords;
    const pct = totalWords ? Math.round((stillRedacted / totalWords) * 100) : 0;
    if (hudRedactPct) hudRedactPct.textContent = `${pct}%`;
  }

  function bindResettableRedaction(el) {
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
    el.setAttribute("aria-pressed", "false");

    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      if (!el.classList.contains("is-revealed")) {
        el.classList.add("is-peeking");
      }
    });

    el.addEventListener("pointerleave", () => {
      el.classList.remove("is-peeking");
    });

    const toggleBar = () => {
      const next = !el.classList.contains("is-revealed");
      el.classList.toggle("is-revealed", next);
      el.classList.remove("is-peeking");
      el.setAttribute("aria-pressed", String(next));
      if (audio) audio.playClick();
      if (anime && !reducedMotion) {
        anime({
          targets: el,
          translateX: [-2, 2, 0],
          duration: 130,
          easing: "steps(3)",
        });
      }
      updateRedactionTelemetry();
    };

    el.addEventListener("click", toggleBar);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleBar();
      }
    });
  }

  redactWords.forEach(bindResettableRedaction);

  function setAllWords(revealed) {
    redactWords.forEach((w) => {
      w.classList.toggle("is-revealed", revealed);
      w.classList.remove("is-peeking");
      w.setAttribute("aria-pressed", String(revealed));
    });
    if (anime && !reducedMotion) {
      anime({
        targets: ".redact-word",
        translateY: revealed ? [-2, 0] : [2, 0],
        delay: anime.stagger(14),
        duration: 160,
        easing: "steps(3)",
      });
    }
    updateRedactionTelemetry();
  }

  const unredactAllBtn = document.getElementById("unredact-all-btn");
  const resetRedactBtn = document.getElementById("reset-redact-btn");

  if (unredactAllBtn) {
    unredactAllBtn.addEventListener("click", () => setAllWords(true));
  }

  if (resetRedactBtn) {
    resetRedactBtn.addEventListener("click", () => setAllWords(false));
  }

  /* =========================================================================
     5. EXHIBIT 02: ALGORITHMIC KEYWORD BLACKLIST + PIXEL MOSAIC
     ========================================================================= */
  const mosaicCanvas = document.getElementById("feed-mosaic-canvas");
  const feedRange = document.getElementById("feed-suppress-range");
  const feedValEl = document.getElementById("feed-suppress-val");
  const feedReachEl = document.getElementById("feed-reach-label");
  const shadowbanBtn = document.getElementById("trigger-shadowban-btn");
  const keywordInput = document.getElementById("keyword-filter-input");
  const clearKeywordsBtn = document.getElementById("clear-keywords-btn");
  const feedItems = Array.from(document.querySelectorAll(".feed-item"));
  const flaggedCountLabel = document.getElementById("flagged-count-label");

  let suppressionPct = 45;

  function drawMosaic() {
    if (!mosaicCanvas) return;
    const parent = mosaicCanvas.parentElement;
    const w = (mosaicCanvas.width = parent.clientWidth || 480);
    const h = (mosaicCanvas.height = parent.clientHeight || 520);
    const ctx = mosaicCanvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    const norm = suppressionPct / 100;
    if (norm < 0.05) return;

    const blockSize = Math.max(16, Math.round(44 - norm * 22));
    const cols = Math.ceil(w / blockSize);
    const rows = Math.ceil(h / blockSize);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const nx = c / cols - 0.5;
        const ny = r / rows - 0.5;
        const dist = Math.hypot(nx, ny);
        const prob = norm * 0.6 * (1.1 - dist);
        if (Math.random() < prob) {
          ctx.fillStyle = Math.random() < 0.2 ? "#d62828" : "#121212";
          ctx.globalAlpha = 0.14 + norm * 0.35;
          ctx.fillRect(c * blockSize, r * blockSize, blockSize - 1, blockSize - 1);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function setSuppression(val) {
    suppressionPct = val;
    if (feedValEl) feedValEl.textContent = `${val}%`;
    if (feedReachEl) {
      const state = val > 75 ? "SHADOWBAN ENFORCED" : val > 20 ? "FILTER ACTIVE" : "SIGNAL CLEAR";
      feedReachEl.textContent = `ORGANIC REACH: ${100 - val}% // ${state}`;
    }
    drawMosaic();
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function applyKeywordFilter() {
    const raw = keywordInput ? keywordInput.value : "";
    const terms = raw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

    let flagged = 0;
    feedItems.forEach((item) => {
      const text = item.dataset.text || "";
      const bodyEl = item.querySelector(".item-body");
      const statusEl = item.querySelector(".item-status");
      if (!bodyEl || !statusEl) return;

      if (terms.length === 0) {
        item.classList.remove("is-flagged");
        bodyEl.textContent = text;
        statusEl.textContent = "[VISIBLE]";
        return;
      }

      const regex = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "gi");
      const hasMatch = regex.test(text);
      if (hasMatch) {
        flagged++;
        item.classList.add("is-flagged");
        bodyEl.innerHTML = text.replace(regex, (m) => `<span class="flagged-token">${"█".repeat(m.length)}</span>`);
        statusEl.textContent = "[THROTTLED]";
      } else {
        item.classList.remove("is-flagged");
        bodyEl.textContent = text;
        statusEl.textContent = "[VISIBLE]";
      }
    });

    if (flaggedCountLabel) {
      flaggedCountLabel.textContent = `FLAGGED: ${String(flagged).padStart(2, "0")} / ${String(
        feedItems.length
      ).padStart(2, "0")}`;
    }
  }

  if (feedRange) {
    setSuppression(Number(feedRange.value));
    feedRange.addEventListener("input", (e) => setSuppression(Number(e.target.value)));
  }

  if (keywordInput) {
    applyKeywordFilter();
    keywordInput.addEventListener("input", applyKeywordFilter);
  }

  if (clearKeywordsBtn && keywordInput) {
    clearKeywordsBtn.addEventListener("click", () => {
      keywordInput.value = "";
      applyKeywordFilter();
    });
  }

  if (shadowbanBtn) {
    shadowbanBtn.addEventListener("click", () => {
      if (feedRange) feedRange.value = 94;
      setSuppression(94);
      if (iphoneCtrl) iphoneCtrl.pulseSuppression();
      if (anime && !reducedMotion) {
        anime({
          targets: "#feed-dispatch-list",
          translateX: [-4, 4, -2, 2, 0],
          duration: 220,
          easing: "steps(4)",
        });
      }
    });
  }

  if (!reducedMotion) {
    setInterval(() => {
      if (suppressionPct > 12) drawMosaic();
    }, 600);
  }

  /* =========================================================================
     6. WAVEFORM CANVASES (HERO + EXHIBIT 03 OSCILLOSCOPE)
     ========================================================================= */
  const heroWaveCanvas = document.getElementById("hero-wave-canvas");
  const freqCanvas = document.getElementById("freq-canvas");
  const freqClipRange = document.getElementById("freq-clip-range");
  const freqClipVal = document.getElementById("freq-clip-val");
  const freqDbReadout = document.getElementById("freq-db-readout");
  let clipNorm = 0.25;

  function updateClippingUI(val) {
    clipNorm = val / 100;
    if (freqClipVal) freqClipVal.textContent = `${val}%`;
    if (audio) audio.setClipLevel(clipNorm);
    const db = (-2 - clipNorm * 40).toFixed(1);
    if (freqDbReadout) {
      freqDbReadout.textContent = `SIGNAL: ${db} dB // ${
        clipNorm > 0.7 ? "CLIPPED_SILENCE" : "MODULATED"
      }`;
    }
  }

  if (freqClipRange) {
    updateClippingUI(Number(freqClipRange.value));
    freqClipRange.addEventListener("input", (e) => updateClippingUI(Number(e.target.value)));
  }

  let wavePhase = 0;
  function animateWaveforms() {
    wavePhase += 0.05;
    pointerSpeed *= 0.9;

    if (heroWaveCanvas) {
      const parent = heroWaveCanvas.parentElement;
      const w = (heroWaveCanvas.width = parent.clientWidth || 800);
      const h = (heroWaveCanvas.height = parent.clientHeight || 500);
      const ctx = heroWaveCanvas.getContext("2d");
      ctx.clearRect(0, 0, w, h);

      const lines = 7;
      for (let l = 0; l < lines; l++) {
        const baseY = (h / (lines + 1)) * (l + 1);
        ctx.beginPath();
        ctx.strokeStyle = l === 3 ? "#d62828" : "rgba(18,18,18,0.26)";
        ctx.lineWidth = l === 3 ? 1.5 : 1;
        for (let x = 0; x <= w; x += 14) {
          const distToMouse = Math.abs(x - pointerX);
          const prox = Math.max(0, 1 - distToMouse / 260);
          const amp = 4 + pointerSpeed * 1.15 * prox;
          const y = baseY + Math.sin(x * 0.018 + wavePhase + l) * amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    if (freqCanvas) {
      const parent = freqCanvas.parentElement;
      const w = (freqCanvas.width = parent.clientWidth || 800);
      const h = (freqCanvas.height = parent.clientHeight || 130);
      const ctx = freqCanvas.getContext("2d");
      ctx.clearRect(0, 0, w, h);

      const midY = h * 0.56;
      const maxAmp = h * 0.34;
      const ceiling = maxAmp * (1 - clipNorm * 0.88);

      ctx.beginPath();
      ctx.strokeStyle = "#121212";
      ctx.lineWidth = 1.5;
      for (let x = 0; x <= w; x += 4) {
        const raw =
          Math.sin(x * 0.03 + wavePhase * 1.6) * maxAmp * 0.65 +
          Math.sin(x * 0.085 - wavePhase * 2.1) * maxAmp * 0.35;
        const clipped = Math.max(-ceiling, Math.min(ceiling, raw));
        const y = midY + clipped;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = "#d62828";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, midY - ceiling);
      ctx.lineTo(w, midY - ceiling);
      ctx.moveTo(0, midY + ceiling);
      ctx.lineTo(w, midY + ceiling);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (!reducedMotion) {
      requestAnimationFrame(animateWaveforms);
    }
  }
  animateWaveforms();

  /* =========================================================================
     7. AUDIO TOGGLE, MODAL, & MASTER CONTROLS
     ========================================================================= */
  const audioBtn = document.getElementById("audio-toggle");
  if (audioBtn && audio) {
    audioBtn.addEventListener("click", () => {
      const on = audio.toggle();
      audioBtn.textContent = on ? "[AUDIO: ON]" : "[AUDIO: OFF]";
      audioBtn.classList.toggle("accent-btn", on);
      audioBtn.classList.toggle("is-active", on);
    });
  }

  const sdgModal = document.getElementById("sdg-modal");
  const sdgBtn = document.getElementById("sdg-brief-btn");
  const sdgClose = document.getElementById("sdg-modal-close");

  function setSdgModal(open) {
    if (!sdgModal) return;
    sdgModal.classList.toggle("is-open", open);
    sdgModal.setAttribute("aria-hidden", String(!open));
  }
  if (sdgBtn) sdgBtn.addEventListener("click", () => setSdgModal(true));
  if (sdgClose) sdgClose.addEventListener("click", () => setSdgModal(false));
  if (sdgModal) {
    sdgModal.addEventListener("click", (e) => {
      if (e.target === sdgModal) setSdgModal(false);
    });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setSdgModal(false);
    }
  });

  const masterUnredactBtn = document.getElementById("master-unredact-btn");
  const masterResetBtn = document.getElementById("master-reset-btn");

  if (masterUnredactBtn) {
    masterUnredactBtn.addEventListener("click", () => {
      runPixelWipe(() => {
        setAllWords(true);
        if (feedRange) {
          feedRange.value = 0;
          setSuppression(0);
        }
        if (freqClipRange) {
          freqClipRange.value = 0;
          updateClippingUI(0);
        }
      });
    });
  }

  if (masterResetBtn) {
    masterResetBtn.addEventListener("click", () => {
      runPixelWipe(() => {
        setAllWords(false);
        if (feedRange) {
          feedRange.value = 45;
          setSuppression(45);
        }
        if (freqClipRange) {
          freqClipRange.value = 25;
          updateClippingUI(25);
        }
        if (keywordInput) {
          keywordInput.value = "protest, truth, leak";
          applyKeywordFilter();
        }
      });
    });
  }

  updateRedactionTelemetry();
});
